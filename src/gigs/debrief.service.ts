import { BadRequestException, ForbiddenException, Injectable, Logger, Optional } from '@nestjs/common';
import { creditGigIp } from '../runners/ip.service';
import { type Leaving, teamSessionEnd } from '../runners/exec-team.service';
import { HR_FEE } from '../shared/exec-team';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { debriefMessages, fixerCutMessage } from '../discord/gig-embed';
import { config } from '../config';
import { EmojiService } from '../discord/emoji.service';
import { GigPostService } from '../discord/gig-post.service';
import { linked, NotifyService } from '../discord/notify.service';
import { gigRef } from '../shared/slug';
import { type Said, voice } from '../discord/voice';
import { PrismaService } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { checkEb, checkIp } from '../limits';
import { discordText } from '../shared/mentions';
import { splitPot } from '../shared/pay';
import { type CompleteInput, fixerCutOf, type GigCrew, type GigView, type Me } from '../shared/schemas';
import { GigRecordsService, type SavedByItself } from './gig-records.service';
import { ACTIVE, GigsService, lockGig, toCard } from './gigs.service';
import { eb } from '../shared/money';

/** What one runner earned from a gig: the crew's rewards plus any of their own. */
export interface Payout {
    userId: string;
    handle: string;
    eb: number;
    ip: number;
    /** HQ IP the gig earned their crews, a line each: "Static Wolves +3". */
    hq: string[];
    extras: string[];
    /** Downtime from finishing the gig. */
    dt?: number;
    /** The bank account their pay went into, when they bank */
    banked?: string | null;
    runnerId?: string;
    /** Their records of the gig, when they're saved by themselves */
    records?: SavedByItself | null;
    /** A team's pay, waiting for the rest of the Operation */
    held?: boolean;
    /** Money that came after the gig itself: an Operation's, or a team's that waited */
    later?: boolean;
}

/** What the player fixer got on top, for their DM and their DEADLINE message. */
export interface FixerCut {
    userId: string;
    runnerId: string;
    handle: string;
    percent: number;
    eb: number;
    /** The bank account it went into, when they bank */
    banked: string | null;
}

/** The debrief as the form sends it. Tests leave the fixer's cut out. */
export type Debrief = Omit<CompleteInput, 'fixerCut'> & { fixerCut?: CompleteInput['fixerCut'] };

/** Wrapping up a gig: the GM's summary and rewards, payout DMs, and runners rating the fixer. */
@Injectable()
export class DebriefService {
    private readonly logger = new Logger(DebriefService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly gigs: GigsService,
        private readonly posts: GigPostService,
        private readonly notify: NotifyService,
        private readonly downtime: DowntimeService,
        private readonly emoji: EmojiService,
        @Optional() private readonly bank?: BankService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() private readonly records?: GigRecordsService,
    ) {}

    /** Completes the gig. Everyone in a slot gets the crew rewards, plus their own if given. */
    async complete(user: Me, id: string, input: Debrief): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const gig = await this.gigs.row(id);
        if (gig.operation) throw new BadRequestException('Debrief each team, then pay the Operation out.');
        if (!ACTIVE.includes(gig.status)) throw new BadRequestException('Only live gigs can be completed.');
        // A team's money waits for the others, unless the admin lets it go now. IP and downtime never wait
        const held = !!gig.operationId && !input.payNow;
        checkEb(input.eb, 'the crew pay');
        checkIp(input.ip, 'the crew IP');
        for (const r of input.runners) {
            checkEb(r.eb, 'a runner reward');
            checkIp(r.ip, 'runner IP');
        }
        for (const c of input.crews) checkIp(c.hqIp, 'HQ IP');

        const slots = (await this.prisma.gigSlot.findMany({ where: { gigId: id }, include: { runner: true } })).filter((s) => s.userId && s.runnerId);
        const onGig = new Set(slots.map((s) => s.runnerId!));
        if (input.runners.some((r) => !onGig.has(r.runnerId))) throw new BadRequestException('Runner rewards can only go to runners on the gig.');
        const crews = await this.crewsOn(id);
        const hq = new Map(input.crews.map((c) => [c.crewId, c.hqIp]));
        if ([...hq.keys()].some((crewId) => !crews.some((c) => c.id === crewId))) throw new BadRequestException('HQ IP can only go to crews that were on the gig.');

        // Overall pay: everyone's cut of the pot, with the odd eddies going to the oldest characters
        const shares = new Map<string, number>();
        if (gig.splitPay) {
            const oldestFirst = [...slots].sort((a, b) => a.runner!.createdAt.getTime() - b.runner!.createdAt.getTime() || a.runnerId!.localeCompare(b.runnerId!));
            const cuts = splitPot(input.eb ?? 0, oldestFirst.length);
            oldestFirst.forEach((s, i) => shares.set(s.runnerId!, cuts[i]));
        }

        // A player fixer's cut: a percent of everything the crew is paid, on top of it. NPC fixers' takings aren't kept.
        const fixer = gig.fixerRunnerId ? await this.prisma.runner.findUnique({ where: { id: gig.fixerRunnerId } }) : null;
        const crewPay = gig.splitPay ? (input.eb ?? 0) : (input.eb ?? 0) * slots.length;
        // An Operation's cut is of everything it pays, at the end
        const percent = fixer?.ownerId && !gig.operationId && input.fixerCut ? input.fixerCut : null;
        const cut: FixerCut | null =
            fixer?.ownerId && percent ? { userId: fixer.ownerId, runnerId: fixer.id, handle: fixer.fixerAlias ?? fixer.handle, percent, eb: fixerCutOf(percent, crewPay), banked: null } : null;

        const banked = new Map<string, string>();
        const leaving: Leaving[] = [];
        const touched = { accounts: [] as string[], crews: [] as string[] };
        const dt = await this.prisma.$transaction(async (tx) => {
            if (gig.operationId) {
                await lockGig(tx, gig.operationId);
                if (!ACTIVE.includes((await tx.gig.findUniqueOrThrow({ where: { id: gig.operationId } })).status)) throw new BadRequestException('Its Operation is over.');
            }
            // Two debriefs sent at once, or one as the gig's cancelled: only the first counts
            const { count } = await tx.gig.updateMany({
                where: { id, status: { in: ACTIVE } },
                data: {
                    status: 'completed',
                    completedAt: new Date(),
                    paidAt: held ? null : new Date(),
                    teamFailed: !!gig.operationId && !!input.failed,
                    summary: input.summary,
                    rewardEb: gig.splitPay && !slots.length ? null : input.eb,
                    rewardIp: input.ip,
                    rewardHqIp: null,
                    rewardText: input.text,
                    fixerCutPercent: cut?.percent ?? null,
                    fixerCutEb: cut?.eb ?? null,
                    danger: input.danger,
                    noCombat: input.noCombat ?? false,
                },
            });
            if (!count) throw new BadRequestException('Only live gigs can be completed.');
            // Someone joined or left while it was being filled in: what was split isn't who was there
            const there = await tx.gigSlot.findMany({ where: { gigId: id, runnerId: { not: null } }, select: { runnerId: true } });
            if (there.length !== slots.length || there.some((s) => !slots.some((x) => x.runnerId === s.runnerId))) throw new BadRequestException('The crew on this gig just changed. Check who was there and send it again.');
            await tx.gigReward.deleteMany({ where: { gigId: id } });
            // Nobody is waiting for a slot on a finished gig
            await this.gigs.clearReserves([id], tx);
            if (hq.size) {
                await tx.crewHqEntry.createMany({ data: [...hq].map(([crewId, amount]) => ({ crewId, amount, gigId: id, byUserId: user.id, byName: user.name })) });
                // Practice at a crew's Training Area lasts until the crew next earns IP
                await tx.crewPractice.deleteMany({ where: { crewId: { in: [...hq.keys()] } } });
            }
            const extras = input.runners.filter((r) => r.eb || r.ip || r.text);
            // A cut of nothing isn't worth a line
            const rows = new Map(extras.map((r) => [r.runnerId, { gigId: id, ...r, share: shares.get(r.runnerId) || null }]));
            for (const [runnerId, share] of shares) {
                if (share && !rows.has(runnerId)) rows.set(runnerId, { gigId: id, runnerId, eb: null, ip: null, text: null, share });
            }
            if (rows.size) await tx.gigReward.createMany({ data: [...rows.values()] });
            // Runners tracking their IP get the crew's and their own
            await creditGigIp(tx, { id, name: gig.name }, new Map(slots.map((s) => [s.runnerId!, (input.ip ?? 0) + (input.runners.find((r) => r.runnerId === s.runnerId)?.ip ?? 0)])), user.id);
            // Runners who bank get their pay in their primary account, less shares they split off
            if (this.bank && !held) {
                for (const s of slots) {
                    const own = input.runners.find((r) => r.runnerId === s.runnerId)?.eb ?? 0;
                    const pay = (gig.splitPay ? (shares.get(s.runnerId!) ?? 0) : (input.eb ?? 0)) + own;
                    const paid = await this.bank.depositGig(tx, s.runner!, pay, { kind: 'gig', note: gig.name, gigId: id, byName: user.name, byUserId: user.id });
                    if (!paid) continue;
                    banked.set(s.runnerId!, paid.label);
                    touched.accounts.push(...paid.accountIds);
                    touched.crews.push(...paid.crewIds);
                }
            }
            // The fixer's cut goes where their gig pay would, if they bank
            if (this.bank && cut && cut.eb > 0 && fixer) {
                const paid = await this.bank.depositGig(tx, fixer, cut.eb, { kind: 'gig', note: `Fixer's cut: ${gig.name}`, gigId: id, byName: user.name, byUserId: user.id });
                if (paid) {
                    cut.banked = paid.label;
                    touched.accounts.push(...paid.accountIds);
                    touched.crews.push(...paid.crewIds);
                }
            }
            // The session's end for Execs' Team Members: no Loyalty gained costs 1, then it's capped
            leaving.push(...(await teamSessionEnd(tx, slots.map((s) => s.runner!), id)));
            return this.downtime.forGig(tx, slots.map((s) => s.runner!), gig.name);
        });
        for (const l of leaving) {
            void this.chats
                ?.system(l.ownerId, '', [{ kind: 'gig', id }], { icon: '📉', title: `${l.handle}: ${l.name} is done`, lines: [`loyalty at 0 or below after a session: they complain to HR and transfer, or quit. HR sends a replacement at loyalty 1 for ${HR_FEE}eb.`], fields: [], tone: 'red', link: { label: 'Open the team', path: `/runners/${l.slug}/downtime` } })
                .catch((err) => this.logger.error(`Couldn't tell ${l.handle} about ${l.name}: ${err}`));
        }
        if ((banked.size || cut?.banked) && this.bank) {
            await this.bank.tellHolders(touched.accounts, [...slots.filter((s) => banked.has(s.runnerId!)).map((s) => s.runner!.ownerId), cut?.banked ? cut.userId : null]);
            if (touched.crews.length) await this.bank.tellCrews([...new Set(touched.crews)]);
        }

        const view = await this.gigs.view(id);
        // The gig's done whatever becomes of anyone's records of it
        const saved = (await this.records?.saveThemselves(view, slots.map((s) => s.runner!)).catch((err) => void this.logger.error(`Couldn't save records of ${gig.name}: ${err}`))) ?? new Map<string, SavedByItself>();
        // Each runner hears what their crews got
        const hqLines = (runnerId: string) => crews.filter((c) => hq.has(c.id) && c.runners.some((r) => r.id === runnerId)).map((c) => `${c.name} +${hq.get(c.id)}`);
        const payouts = slots.map((s) => ({ ...payoutFor(view, s.userId!, s.runnerId!), hq: hqLines(s.runnerId!), dt: dt.get(s.runnerId!) ?? 0, banked: banked.get(s.runnerId!) ?? null, runnerId: s.runnerId!, records: saved.get(s.runnerId!) ?? null, held }));
        // Kept with the team: the thread only hears that they're back
        const operation = gig.operationId ? await this.gigs.row(gig.operationId) : null;
        const keptBack = !!operation?.hideDebriefs && !operation.debriefsShown;
        this.gigs.post(id, {
            note: keptBack ? voice.teamBack() : (done, emoji) => debriefMessages(done, emoji, config.PUBLIC_URL),
            after: (latest) => this.posts.sendPayouts(latest, payouts),
        });
        if (cut && cut.eb > 0) this.tellFixer(view, cut);
        return this.gigs.view(id, user);
    }

    /** The player fixer hears what they got: a DM (if they take payout DMs) and a message from DEADLINE. Only their money and that the job's done. */
    tellFixer(gig: GigView, cut: FixerCut) {
        this.notify.fire('payouts', [cut.userId], () => Promise.resolve(fixerCutMessage(gig, cut, this.emoji.get, config.PUBLIC_URL)));
        // One chat for all their characters, so it says which one, as the DM does
        const notice = {
            icon: '💼',
            title: `Fixer's cut: ${gig.name}`,
            lines: [`Gig closed. **${cut.handle}**'s cut is ${cut.percent}% of the crew's pay.`],
            fields: [{ name: 'Cut', value: eb(cut.eb) }, ...(cut.banked ? [{ name: 'Deposited to', value: cut.banked }] : [])],
            tone: 'green' as const,
            link: null,
        };
        void this.chats?.system(cut.userId, '', [{ kind: 'gig', id: gig.id }], notice).catch((err) => this.logger.error(`Couldn't tell ${cut.handle} about their cut: ${err}`));
    }

    /** The crews that were on a gig, for the debrief to give HQ IP to. Admins only. */
    async crews(user: Me, id: string): Promise<GigCrew[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        await this.gigs.row(id);
        return this.crewsOn(id);
    }

    /** Crews with a slot on the gig, and crews any runner on it is in. Each with its runners who went. */
    private async crewsOn(id: string): Promise<GigCrew[]> {
        const slots = await this.prisma.gigSlot.findMany({ where: { gigId: id }, select: { crewId: true, runnerId: true, userId: true } });
        const runnerIds = slots.flatMap((s) => (s.userId && s.runnerId ? [s.runnerId] : []));
        const rows = await this.prisma.crew.findMany({
            where: { OR: [{ id: { in: slots.flatMap((s) => (s.crewId ? [s.crewId] : [])) } }, { members: { some: { runnerId: { in: runnerIds } } } }] },
            include: { members: { where: { runnerId: { in: runnerIds } }, include: { runner: true } } },
            orderBy: { name: 'asc' },
        });
        return rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name, imageId: c.imageId, runners: c.members.map((m) => toCard(m.runner)).sort((a, b) => a.handle.localeCompare(b.handle)) }));
    }

    /**
     * A player who had a runner on the gig reviews it: 1 to 5 stars for the gig and its fixer,
     * with an optional comment, shown on the fixer's profile. Any of their finished gigs, however
     * old. That includes the fixer's own player when they went as a runner. Can be
     * changed later. Leaving `comment` out keeps the one already there.
     */
    async rate(userId: string, id: string, stars: number, comment?: string | null): Promise<Said> {
        const gig = await this.gigs.row(id);
        if (gig.status !== 'completed' || !gig.fixerRunnerId) throw new BadRequestException("that gig has no fixer to review.");
        const wasOn = await this.prisma.gigSlot.findFirst({ where: { gigId: id, userId } });
        if (!wasOn) throw new BadRequestException('only runners on the gig can review it.');

        const set = { stars, ratedAt: new Date(), ...(comment !== undefined && { comment }) };
        await this.prisma.fixerRating.upsert({ where: { gigId_userId: { gigId: id, userId } }, create: { gigId: id, userId, ...set }, update: set });
        const fixerId = gig.fixerId;
        if (fixerId && fixerId !== userId) {
            // Discord saves the stars, then asks for a note: wait a minute so the fixer gets one message
            this.notify.later(`rating:${id}:${userId}`, 60_000, async () => {
                const rating = await this.prisma.fixerRating.findUnique({ where: { gigId_userId: { gigId: id, userId } } });
                if (!rating) return;
                const by = (await this.prisma.gigSlot.findFirst({ where: { gigId: id, userId }, include: { runner: true } }))?.runner?.handle ?? 'A runner';
                await this.notify.send('fixerRatings', [fixerId], linked(voice.ratingIn(gig.name, by, rating.stars, rating.comment && discordText(rating.comment, config.PUBLIC_URL, 1024), this.emoji.get), 'Open on board', `${config.PUBLIC_URL}/gigs/${gigRef(gig)}`));
            });
        }
        return voice.rated(stars, this.emoji.get);
    }

    /** The player's rating for a gig, for prefilling the comment box. */
    myRating(userId: string, id: string) {
        return this.prisma.fixerRating.findUnique({ where: { gigId_userId: { gigId: id, userId } } });
    }
}

/** Adds a runner's own rewards to the crew's. */
export function payoutFor(gig: GigView, userId: string, runnerId: string): Payout {
    const crew = gig.crewRewards;
    const own = gig.runnerRewards.find((r) => r.runner.id === runnerId);
    const handle = gig.slots.find((s) => s.runner?.id === runnerId)?.runner?.handle ?? 'Runner';
    return {
        userId,
        handle,
        eb: (gig.splitPay ? (own?.share ?? 0) : (crew?.eb ?? 0)) + (own?.eb ?? 0),
        ip: (crew?.ip ?? 0) + (own?.ip ?? 0),
        hq: [],
        extras: [crew?.text, own?.text].filter((t): t is string => !!t),
    };
}
