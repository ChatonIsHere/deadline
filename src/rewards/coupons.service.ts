import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { NewsPostService } from '../discord/news-post.service';
import { checkEb, checkIp } from '../limits';
import { stringList } from '../prisma/json';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { type ClaimInput, type CouponInput, couponProblem, couponState, type CouponState, type CouponView } from '../shared/rewards';
import type { Me } from '../shared/schemas';
import { atHandle, newsRef } from '../shared/slug';
import { crewLine, RewardsService, runnerLine, type RunnerGot } from './rewards.service';

const SHUT: Record<Exclude<CouponState, 'open'>, string> = {
    draft: "This story isn't out yet.",
    off: 'This coupon has been withdrawn.',
    ended: 'This coupon has expired.',
    full: 'Every one of these has been claimed.',
};

/**
 * Coupons under a news article: a player claims one once, for the runner they pick (player) or
 * for every runner they have (runner); a founder claims a crew's once for one of their crews.
 * Admins write them with the article, and can limit them by date, by number, or by hand.
 */
@Injectable()
export class CouponsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly rewards: RewardsService,
        private readonly posts: NewsPostService,
    ) {}

    /** Problems with coupons before an article saves. */
    check(coupons: CouponInput[]) {
        for (const c of coupons) {
            const problem = couponProblem(c);
            if (problem) throw new BadRequestException(problem);
            checkIp(c.ip, `${c.title}'s IP`);
            checkIp(c.hqIp, `${c.title}'s HQ IP`);
            checkEb(c.eb, `${c.title}'s eddies`);
        }
    }

    /** Writes an article's coupons as the editor left them, in the article's save. Those that stay keep their claims. */
    async sync(tx: Tx, articleId: string, coupons: CouponInput[]) {
        const existing = new Set((await tx.newsCoupon.findMany({ where: { articleId }, select: { id: true } })).map((c) => c.id));
        const kept = coupons.flatMap((c) => (c.id && existing.has(c.id) ? [c.id] : []));
        await tx.newsCoupon.deleteMany({ where: { articleId, id: { notIn: kept } } });
        for (const [position, c] of coupons.entries()) {
            const data = { position, title: c.title, text: c.text, scope: c.scope, ip: c.ip, eb: c.eb, dt: c.dt, hqIp: c.hqIp, endsAt: c.endsAt === null ? null : new Date(c.endsAt), maxClaims: c.maxClaims, open: c.open };
            if (c.id && existing.has(c.id)) await tx.newsCoupon.update({ where: { id: c.id }, data });
            else await tx.newsCoupon.create({ data: { articleId, ...data } });
        }
    }

    /** An article's coupons as the signed in player sees them: what's left, what they got, which of their crews can still claim. */
    async forArticle(user: Me, articleId: string, published: boolean, now = Date.now()): Promise<CouponView[]> {
        const rows = await this.prisma.newsCoupon.findMany({ where: { articleId }, orderBy: { position: 'asc' }, include: { claims: { orderBy: { createdAt: 'desc' } } } });
        if (!rows.length) return [];
        const crews = await this.crewsOf(user);
        const inCrew = new Set(crews.map((c) => c.id));
        return rows.map((row) => {
            const c = { endsAt: row.endsAt?.getTime() ?? null, maxClaims: row.maxClaims, open: row.open };
            const claims = row.claims.length;
            const claimedBy = new Set(row.claims.map((k) => k.key));
            const crew = row.scope === 'crew';
            return {
                id: row.id,
                title: row.title,
                text: row.text,
                scope: row.scope as CouponView['scope'],
                ip: row.ip,
                eb: row.eb,
                dt: row.dt,
                hqIp: row.hqIp,
                ...c,
                state: couponState(c, claims, published, now),
                claims,
                left: row.maxClaims === null ? null : Math.max(0, row.maxClaims - claims),
                mine: row.claims.filter((k) => (crew ? !!k.crewId && inCrew.has(k.crewId) : k.userId === user.id)).map((k) => k.label),
                crews: crew ? crews.filter((m) => m.founder && !claimedBy.has(`crew:${m.id}`)).map((m) => ({ id: m.id, name: m.name })) : [],
                ...(user.isAdmin && { claimants: row.claims.map((k) => ({ label: k.label, at: k.createdAt.getTime() })) }),
            };
        });
    }

    /**
     * Who a player can claim a coupon for, for its button in Discord: their active runners, or the
     * crews they found that haven't had it. None when it goes to every runner they have. Refused if they can't claim it.
     */
    async options(user: Me, couponId: string, now = Date.now()): Promise<{ scope: CouponView['scope']; options: { id: string; name: string }[] }> {
        const row = await this.prisma.newsCoupon.findUnique({ where: { id: couponId }, select: { articleId: true, article: { select: { publishedAt: true } } } });
        const coupon = row && (await this.forArticle(user, row.articleId, !!row.article.publishedAt, now)).find((c) => c.id === couponId);
        if (!coupon) throw new NotFoundException('No such coupon.');
        if (coupon.state !== 'open') {
            // Its post still offered it: it ended since
            this.posts.refresh(row.articleId);
            throw new BadRequestException(SHUT[coupon.state]);
        }
        const { scope } = coupon;
        if (scope === 'crew') {
            if (!coupon.crews.length) throw coupon.mine.length ? new BadRequestException('Already claimed.') : new ForbiddenException("Only a crew's founder can claim this.");
            return { scope, options: coupon.crews };
        }
        if (coupon.mine.length) throw new BadRequestException('Already claimed.');
        if (scope === 'runner') return { scope, options: [] };
        const runners = await this.prisma.runner.findMany({ where: { ownerId: user.id, status: 'active' }, select: { id: true, handle: true }, orderBy: { createdAt: 'asc' } });
        return { scope, options: runners.map((r) => ({ id: r.id, name: r.handle })) };
    }

    /** Claiming a coupon. What it gave, said back. */
    async claim(user: Me, couponId: string, input: ClaimInput, now = Date.now()): Promise<{ got: string }> {
        let limitedIn = null as string | null;
        let touched: { runners: RunnerGot[]; crewIds: string[] } = { runners: [], crewIds: [] };
        const got = await this.prisma
            .$transaction(async (tx) => {
                // One claim at a time on a coupon, so the last of a limited one goes once
                await tx.$queryRaw`SELECT id FROM news_coupons WHERE id = ${couponId}::uuid FOR UPDATE`;
                const coupon = await tx.newsCoupon.findUnique({ where: { id: couponId }, include: { article: { select: { publishedAt: true } }, _count: { select: { claims: true } } } });
                if (!coupon) throw new NotFoundException('No such coupon.');
                const state = couponState({ endsAt: coupon.endsAt?.getTime() ?? null, maxClaims: coupon.maxClaims, open: coupon.open }, coupon._count.claims, !!coupon.article.publishedAt, now);
                if (state !== 'open') throw new BadRequestException(SHUT[state]);
                // How many are left shows on Discord
                if (coupon.maxClaims !== null) limitedIn = coupon.articleId;
                const note = `Coupon: ${coupon.title}`;

                if (coupon.scope === 'crew') {
                    if (!input.crewId) throw new BadRequestException('Pick the crew.');
                    const crew = (await this.crewsOf(user, tx)).find((c) => c.id === input.crewId);
                    if (!crew?.founder) throw new ForbiddenException("Only one of the crew's founders can claim it.");
                    const done = await this.rewards.toCrew(tx, user, crew, { hqIp: coupon.hqIp, eb: null }, note);
                    const label = `${crew.name}: ${crewLine(done)}`;
                    await tx.newsCouponClaim.create({ data: { couponId, key: `crew:${crew.id}`, userId: user.id, crewId: crew.id, label } });
                    return label;
                }

                const gives = { ip: coupon.ip, eb: coupon.eb, dt: coupon.dt };
                const runners = await tx.runner.findMany({ where: { ownerId: user.id, status: 'active' }, select: { id: true, handle: true, slug: true, ownerId: true, ip: true }, orderBy: { createdAt: 'asc' } });
                if (!runners.length) throw new BadRequestException('You have no active runners to claim it for.');
                let to = runners;
                if (coupon.scope === 'player') {
                    if (!input.runnerId) throw new BadRequestException('Pick the runner it goes to.');
                    to = runners.filter((r) => r.id === input.runnerId);
                    if (!to.length) throw new BadRequestException("That isn't one of your active runners.");
                }
                const done: RunnerGot[] = [];
                for (const r of to) done.push(await this.rewards.toRunner(tx, user, r, gives, note, now));
                touched = { runners: done, crewIds: [] };
                const label = done.map((g) => `${atHandle(g.runner)}: ${runnerLine(g)}`).join('; ');
                await tx.newsCouponClaim.create({ data: { couponId, key: `user:${user.id}`, userId: user.id, label } });
                return label;
            })
            .catch((err) => {
                if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new BadRequestException('Already claimed.');
                throw err;
            });
        if (limitedIn) this.posts.refresh(limitedIn);
        await this.rewards.refreshBanks(touched.runners, touched.crewIds);
        return { got };
    }

    /** Every article's coupons, newest article first, with who claimed them. Admins only. */
    async all(user: Me): Promise<{ article: { id: string; ref: string; headline: string; published: boolean }; coupons: CouponView[] }[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const articles = await this.prisma.newsArticle.findMany({ where: { coupons: { some: {} } }, orderBy: [{ publishedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }], select: { id: true, headline: true, publishedAt: true } });
        return Promise.all(articles.map(async (a) => ({ article: { id: a.id, ref: newsRef(a), headline: a.headline, published: !!a.publishedAt }, coupons: await this.forArticle(user, a.id, !!a.publishedAt) })));
    }

    /** Admins stopping claims by hand, or opening them again, without editing the article. */
    async setOpen(user: Me, couponId: string, open: boolean) {
        if (!user.isAdmin) throw new ForbiddenException();
        const coupon = await this.prisma.newsCoupon.findUnique({ where: { id: couponId }, select: { articleId: true } });
        if (!coupon) throw new NotFoundException('No such coupon.');
        await this.prisma.newsCoupon.updateMany({ where: { id: couponId }, data: { open } });
        this.posts.refresh(coupon.articleId);
    }

    /** The crews a player has an active runner in, and whether one of them founds it. */
    private async crewsOf(user: Pick<Me, 'id'>, db: Tx | PrismaService = this.prisma) {
        const rows = await db.crewMember.findMany({ where: { runner: { ownerId: user.id, status: 'active' } }, select: { rank: true, crew: { select: { id: true, name: true, ranks: true } } } });
        const crews = new Map<string, { id: string; name: string; founder: boolean }>();
        for (const m of rows) {
            const founder = stringList(m.crew.ranks)[0] === m.rank;
            const had = crews.get(m.crew.id);
            crews.set(m.crew.id, { id: m.crew.id, name: m.crew.name, founder: founder || !!had?.founder });
        }
        return [...crews.values()].sort((a, b) => a.name.localeCompare(b.name));
    }
}
