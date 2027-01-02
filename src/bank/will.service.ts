import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { FilesService } from '../files/files.service';
import { LibraryService } from '../library/library.service';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service';
import { closeProjects, refundProjects, type Returned } from '../projects/refund';
import { afterMove, checkVehicleHome } from '../properties/homes';
import type { FileOwner } from '../shared/files';
import { eb } from '../shared/money';
import type { ChatNoticeView, EstateInput, HeirInput, Me, WillHeir, WillInput, WillView } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { type Belonging, canBeLost, type EstateLine, type EstateView, type GiftKind, heirName, isFiles, readWill, runnerOnly, type WillOutcome } from '../shared/will';
import { type Actor, BankService, toCard } from './bank.service';
import { type Estate, estateOf, findGift, type Handing, handOut } from './estate';
import { giveBack, rentAccountsOf, rentHeld } from './rent-account';

const CREW = { select: { id: true, slug: true, name: true, imageId: true } } as const;
const HEIRS = { heirRunner: true, heirCrew: CREW, backupRunner: true, backupCrew: CREW } as const;
const WILL_INCLUDE = {
    bequests: { orderBy: { position: 'asc' }, include: { ...HEIRS, heirCrewAccount: { select: { id: true, name: true, closedAt: true } } } },
    willGifts: { orderBy: { position: 'asc' }, include: HEIRS },
    willRestRunner: true,
    willRestCrew: CREW,
} as const satisfies Prisma.RunnerInclude;
type WillRow = Prisma.RunnerGetPayload<{ include: typeof WILL_INCLUDE }>;
type CrewRef = { id: string; slug: string; name: string; imageId: string | null };

function toHeir(runner: Runner | null, crew: CrewRef | null, account?: { id: string; name: string; closedAt: Date | null } | null): WillHeir | null {
    if (runner) return { kind: 'runner', runner: toCard(runner) };
    return crew && { kind: 'crew', crew, account: account && !account.closedAt ? { id: account.id, name: account.name } : null };
}
const ownerOf = (h: WillHeir): FileOwner => (h.kind === 'runner' ? { kind: 'runners', id: h.runner.id } : { kind: 'crews', id: h.crew.id });
const columns = (h: HeirInput | null | undefined) => ({ runner: h?.kind === 'runner' ? h.id : null, crew: h?.kind === 'crew' ? h.id : null });
const n = (name: string) => `**${name.replace(/\*/g, '')}**`;
const keyOf = (l: { kind: string; id: string }) => `${l.kind}:${l.id}`;
/** The money that's part of everything else */
const REST = 'rest';
/** Lines about what someone got in one message, at most */
const TOLD = 8;

/** The open accounts a runner holds alone: what their will shares out. Shared ones stay with the others. */
async function ownAccounts(db: Db, runnerId: string) {
    const held = await db.bankHolder.findMany({
        where: { runnerId, account: { closedAt: null } },
        include: { account: { include: { _count: { select: { holders: true } } } } },
        orderBy: [{ primary: 'desc' }, { addedAt: 'asc' }],
    });
    return { own: held.filter((h) => h.account._count.holders === 1), shared: held.filter((h) => h.account._count.holders > 1) };
}

/** What someone left, line by line, and what it was worked out from */
interface Left {
    lines: EstateLine[];
    estate: Estate;
    funds: { id: string; left: number }[];
    money: number;
}

/**
 * Wills. A runner's player says who gets what when they die: money (fixed sums first, in order, then
 * percentages of what's left), belongings one by one (estate.ts), and who gets everything else. Each
 * goes to a runner or a crew, with someone else in case they can't have it. What can't go to either,
 * and what nobody's named for, goes with everything else; that's their crew's if they said nothing.
 *
 * When they die nothing moves: an admin goes through it all first, and can send things somewhere
 * else, leave them where they are or say they're lost. Then it's all handed out at once, they come
 * off accounts they shared, which stay with the others, and everyone sees it on their profile.
 *
 * What's left with them, or reaches them later (pay for a gig they died on), an admin hands out the
 * same way: sums that weren't paid in full first, then the percentages. Brought back by an admin,
 * they can change their will again; what went out stays out.
 */
@Injectable()
export class WillService {
    private readonly logger = new Logger(WillService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        /** These are left out in tests that don't need them */
        @Optional() private readonly files?: FilesService,
        @Optional() private readonly library?: LibraryService,
        @Optional() private readonly notify?: NotifyService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    // Writing it

    /** The will, with what it would share out now. Their player and admins. */
    async view(user: Actor, runnerId: string): Promise<WillView> {
        const runner = await this.row(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new NotFoundException('No such runner.');
        const { own } = await ownAccounts(this.prisma, runnerId);
        const balances = await Promise.all(own.map((h) => this.bank.balance(h.accountId)));
        // With what's theirs in the rent account of where they live, which comes back to them first
        const rent = own.length ? (await rentAccountsOf(this.prisma, [runnerId])).get(runnerId) : undefined;
        const paidIn = rent && own.some((h) => h.primary) ? ((await rentHeld(this.prisma, rent)).get(runnerId) ?? 0) : 0;
        return { ...willView(runner), estate: runner.willReadAt ? null : balances.reduce((sum, b) => sum + b, paidIn) };
    }

    /** What they have that they could leave to someone. Their player and admins. */
    async belongings(user: Actor, runnerId: string): Promise<Belonging[]> {
        const runner = await this.row(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new NotFoundException('No such runner.');
        return (await estateOf(this.prisma, runnerId)).things.filter((t) => t.kind !== 'container' || !t.inside).map(({ kind, id, name, detail }) => ({ kind, id, name, detail }));
    }

    /** Writes the will, in place of what it said. Their player or an admin, while they live and it hasn't been read. */
    async set(user: Actor, runnerId: string, input: WillInput): Promise<WillView> {
        const runner = await this.row(runnerId);
        if (!runner.ownerId) throw new BadRequestException('NPCs leave no will.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (runner.status === 'dead' || runner.willReadAt) throw new ConflictException(`${runner.handle}'s will has been read.`);
        await this.checkHeirs(runner, [...input.bequests, ...input.gifts].flatMap((b) => [b.heir, b.backup]).concat(input.rest));
        // Something they had when it was last saved and don't now stays in it, by the name it had
        const had = new Map(runner.willGifts.map((g) => [`${g.kind}:${g.targetId}`, g]));
        const estate = input.gifts.length ? await estateOf(this.prisma, runnerId) : null;
        const gifts = input.gifts.map((g) => {
            const before = had.get(keyOf(g));
            const thing = findGift(estate!, { kind: g.kind, targetId: g.id, name: before?.name ?? '' });
            if (!thing && !before) throw new BadRequestException("Something in it isn't theirs any more.");
            return { ...g, name: thing?.name ?? before!.name };
        });
        const rest = columns(input.rest);
        await this.prisma.$transaction(async (tx) => {
            await tx.runner.update({ where: { id: runnerId }, data: { willNote: input.note, willRestRunnerId: rest.runner, willRestCrewId: rest.crew } });
            await tx.willBequest.deleteMany({ where: { runnerId } });
            await tx.willGift.deleteMany({ where: { runnerId } });
            const who = (b: { heir?: HeirInput | null; backup?: HeirInput | null }) => ({ heirRunnerId: columns(b.heir).runner, heirCrewId: columns(b.heir).crew, backupRunnerId: columns(b.backup).runner, backupCrewId: columns(b.backup).crew });
            if (input.bequests.length) await tx.willBequest.createMany({ data: input.bequests.map((b, position) => ({ runnerId, position, kind: b.kind, amount: b.amount, ...who(b), heirCrewAccountId: b.heir.kind === 'crew' ? (b.heir.accountId ?? null) : null })) });
            if (gifts.length) await tx.willGift.createMany({ data: gifts.map((g, position) => ({ runnerId, position, kind: g.kind, targetId: g.id, name: g.name, erase: g.erase, ...who(g) })) });
        });
        return this.view(user, runnerId);
    }

    private async checkHeirs(runner: Runner, picked: (HeirInput | null | undefined)[]) {
        const all = picked.filter((h): h is HeirInput => !!h);
        const ids = (kind: HeirInput['kind']) => all.filter((h) => h.kind === kind).map((h) => h.id);
        const accountIds = all.flatMap((h) => (h.kind === 'crew' && h.accountId ? [h.accountId] : []));
        const [runners, crews, accounts] = await Promise.all([
            this.prisma.runner.findMany({ where: { id: { in: ids('runner') } } }),
            this.prisma.crew.findMany({ where: { id: { in: ids('crew') } }, select: { id: true } }),
            this.prisma.crewAccount.findMany({ where: { id: { in: accountIds }, closedAt: null }, select: { id: true, crewId: true } }),
        ]);
        for (const h of all) {
            if (h.kind === 'crew') {
                if (!crews.some((c) => c.id === h.id)) throw new BadRequestException('No such crew.');
                if (h.accountId && accounts.find((a) => a.id === h.accountId)?.crewId !== h.id) throw new BadRequestException("That isn't one of the crew's open accounts.");
                continue;
            }
            const heir = runners.find((r) => r.id === h.id);
            if (!heir?.ownerId) throw new BadRequestException('Things can only be left to player runners and crews.');
            if (heir.id === runner.id) throw new BadRequestException(`${runner.handle} can't leave anything to themselves.`);
            if (heir.status === 'dead') throw new BadRequestException(`${heir.handle} is dead.`);
        }
    }

    // When they die

    /**
     * They've just died: what they have waits for an admin. Once, until they're brought back. An NPC
     * leaves nothing, and someone with nothing has nobody waiting on them.
     */
    async hold(runnerId: string, by: Me) {
        let back: Returned[] = [];
        const runner = await this.prisma.$transaction(async (tx) => {
            const { ownerId } = await tx.runner.findUniqueOrThrow({ where: { id: runnerId }, select: { ownerId: true } });
            const now = new Date();
            const { count } = await tx.runner.updateMany({ where: { id: runnerId, willReadAt: null, willWaitingAt: null }, data: ownerId ? { willWaitingAt: now } : { willReadAt: now } });
            if (!count || !ownerId) return null;
            // What's theirs in the rent account of where they lived is theirs to leave
            const rent = (await rentAccountsOf(tx, [runnerId])).get(runnerId);
            if (rent) await giveBack(tx, rent, runnerId, 'they died');
            // And what they'd put into projects nobody's worked on yet
            back = await refundProjects(tx, this.bank, by, runnerId);
            return tx.runner.findUniqueOrThrow({ where: { id: runnerId }, include: WILL_INCLUDE });
        });
        if (!runner) return;
        await this.bank.tellHolders(back.flatMap((b) => (b.to ? [b.to.id] : [])), []);
        for (const b of back) if (b.ownerId && b.ownerId !== runner.ownerId && b.ownerId !== by.id) this.notify?.fire('bank', [b.ownerId], linked(voice.projectBack(b.by, eb(b.amount), b.title, b.to?.name ?? null), 'Open it', `${config.PUBLIC_URL}/projects/${b.projectId}`));
        const { lines } = await this.left(this.prisma, runner);
        if (!lines.length) return void (await this.finish(by, runnerId, { money: 0, lines: [] }));
        void this.notify?.toAdmins('approvals', linked(voice.willWaiting(runner.handle), 'Open wills', `${config.PUBLIC_URL}/admin/wills`)).catch((err) => this.logger.error(`Couldn't tell the admins about a will: ${err}`));
        this.say(runner.ownerId, { icon: '📜', title: `${runner.handle}'s will`, lines: [`What ${n(runner.handle)} left is with the admins. Once they've been through it, it goes where the will says.`], fields: [], tone: 'cyan', link: null });
    }

    /** Everyone whose things are waiting, longest first. Admins. */
    async waiting(user: Actor): Promise<EstateView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.runner.findMany({ where: { willWaitingAt: { not: null } }, include: WILL_INCLUDE, orderBy: { willWaitingAt: 'asc' } });
        return Promise.all(
            rows.map(async (r) => {
                const { lines, money } = await this.left(this.prisma, r);
                return { runner: toCard(r), note: r.willNote, waitingAt: r.willWaitingAt!.getTime(), lines, money };
            }),
        );
    }

    /** An admin hands out what someone dead still has, or has come by since. */
    async again(user: Actor, runnerId: string): Promise<EstateView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const runner = await this.row(runnerId);
        if (runner.status !== 'dead' || !runner.ownerId) throw new BadRequestException(`${runner.handle} isn't dead.`);
        if (!(await this.left(this.prisma, runner)).lines.length) throw new BadRequestException(`${runner.handle} has nothing left to hand out.`);
        await this.prisma.runner.updateMany({ where: { id: runnerId, willWaitingAt: null }, data: { willWaitingAt: new Date() } });
        return this.waiting(user);
    }

    /** An admin's been through it: everything goes where they say, all of it or none. */
    async settle(user: Me, runnerId: string, input: EstateInput): Promise<EstateView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        await this.finish(user, runnerId, input);
        return this.waiting(user);
    }

    /** An admin brought them back: their will can change again, and is read afresh if they die again. What went out stays out. */
    async reopen(runnerId: string) {
        await this.prisma.$transaction([
            this.prisma.runner.update({ where: { id: runnerId }, data: { willReadAt: null, willWaitingAt: null, willOutcome: [] } }),
            this.prisma.willBequest.updateMany({ where: { runnerId }, data: { paid: null } }),
        ]);
    }

    /** What they have, and where the will sends each thing as people are now. */
    private async left(db: Db, runner: WillRow): Promise<Left> {
        const [estate, { own }, member] = await Promise.all([
            estateOf(db, runner.id),
            ownAccounts(db, runner.id),
            // In several crews, the one that's been around longest
            db.crewMember.findFirst({ where: { runnerId: runner.id }, include: { crew: CREW }, orderBy: [{ crew: { createdAt: 'asc' } }, { crewId: 'asc' }] }),
        ]);
        const funds: Left['funds'] = [];
        for (const h of own) funds.push({ id: h.accountId, left: await this.bank.balance(h.accountId, db) });
        const money = funds.reduce((sum, f) => sum + Math.max(0, f.left), 0);

        const rest = [toHeir(runner.willRestRunner, runner.willRestCrew), toHeir(null, member?.crew ?? null)];
        /** The first of them who can have it, and why it isn't the one who was named */
        const settle = async (kind: GiftKind | 'money', named: (WillHeir | null)[]): Promise<Pick<EstateLine, 'do' | 'to' | 'why'>> => {
            let why: string | null = null;
            for (const h of [...named, ...rest]) {
                if (!h) continue;
                const not = await this.cantHave(db, kind, h, runner.id);
                if (!not) return { do: 'give', to: h, why };
                why ??= not;
            }
            return { do: 'keep', to: null, why };
        };

        const lines: EstateLine[] = [];
        // Sums already paid, from the last time, aren't paid again
        const owed = runner.bequests.map((b) => ({ kind: b.kind, amount: b.kind === 'fixed' ? Math.max(0, b.amount - (b.paid ?? 0)) : b.amount }));
        const parts = readWill(money, owed);
        for (const [i, b] of runner.bequests.entries()) {
            if (!parts[i]) continue;
            lines.push({ kind: 'money', id: b.id, name: b.kind === 'fixed' ? eb(b.amount) : `${b.amount}% of the rest`, detail: '', amount: parts[i], written: true, ...(await settle('money', [toHeir(b.heirRunner, b.heirCrew, b.heirCrewAccount), toHeir(b.backupRunner, b.backupCrew)])) });
        }
        const over = money - parts.reduce((sum, p) => sum + p, 0);
        if (over > 0) lines.push({ kind: 'money', id: REST, name: lines.length ? "Money that's left" : 'All their money', detail: '', amount: over, written: false, ...(await settle('money', [])) });

        const named = new Map<string, WillRow['willGifts'][number]>();
        for (const g of runner.willGifts) {
            const thing = findGift(estate, g);
            if (thing && !named.has(keyOf(thing))) named.set(keyOf(thing), g);
        }
        for (const t of estate.things) {
            const gift = named.get(keyOf(t));
            // What's in something goes with it, unless it's left to someone itself
            if (!gift && (t.inside || t.empty)) continue;
            // Its count is of all of them, the ones left on their own included
            const fewer = t.kind === 'drive' && estate.things.some((o) => o.inside === keyOf(t) && named.has(keyOf(o)));
            const line = { kind: t.kind, id: t.id, name: t.name, detail: fewer ? '' : t.detail, amount: null, written: !!gift };
            if (gift?.erase) lines.push({ ...line, do: 'lost', to: null, why: null });
            else lines.push({ ...line, ...(await settle(t.kind, gift ? [toHeir(gift.heirRunner, gift.heirCrew), toHeir(gift.backupRunner, gift.backupCrew)] : [])) });
        }
        return { lines, estate, funds, money };
    }

    /** Why someone can't have something, or null when they can: alive and active with a player, banking for money. */
    private async cantHave(db: Db, kind: GiftKind | 'money', h: WillHeir, deadId: string): Promise<string | null> {
        if (h.kind === 'crew') return runnerOnly(kind) ? `${h.crew.name} is a crew: it can only go to a runner.` : null;
        const r = h.runner;
        if (r.id === deadId || r.status !== 'active') return `${r.handle} is ${r.id === deadId ? 'dead' : r.status}.`;
        if (!r.ownerId) return `${r.handle} has no player.`;
        return kind === 'money' && !(await this.bank.banks(r.id, db)) ? `${r.handle} doesn't bank.` : null;
    }

    private async finish(user: Me, runnerId: string, input: EstateInput) {
        const done = await this.prisma.$transaction(
            async (tx) => {
                // Everyone it touches, always in the same order, so two at once don't wait on each other
                const heirs = input.lines.flatMap((l) => (l.to ? [l.to] : []));
                const ids = (kind: HeirInput['kind']) => [...new Set(heirs.filter((h) => h.kind === kind).map((h) => h.id))].sort();
                for (const id of ids('crew')) await tx.$queryRaw`SELECT id FROM crews WHERE id = ${id}::uuid FOR UPDATE`;
                for (const id of [...new Set([runnerId, ...ids('runner')])].sort()) await tx.$queryRaw`SELECT id FROM runners WHERE id = ${id}::uuid FOR UPDATE`;
                const runner = await tx.runner.findUnique({ where: { id: runnerId }, include: WILL_INCLUDE });
                if (!runner?.willWaitingAt) throw new ConflictException("That's been handed out already.");
                for (const h of (await ownAccounts(tx, runnerId)).own) await this.bank.lockAccount(tx, h.accountId);
                const { lines, estate, funds, money } = await this.left(tx, runner);
                const said = new Map(input.lines.map((l) => [keyOf(l), l]));
                if (money !== input.money || said.size !== lines.length || !lines.every((l) => said.has(keyOf(l)))) throw new ConflictException(`What ${runner.handle} left has changed. Look through it again.`);

                const [runners, crews, accounts] = await Promise.all([
                    tx.runner.findMany({ where: { id: { in: ids('runner') } } }),
                    tx.crew.findMany({ where: { id: { in: ids('crew') } }, ...CREW }),
                    tx.crewAccount.findMany({ where: { id: { in: heirs.flatMap((h) => h.accountId ?? []) }, closedAt: null } }),
                ]);
                const decided: (EstateLine & { to: WillHeir | null })[] = [];
                for (const l of lines) {
                    const word = said.get(keyOf(l))!;
                    if (word.do === 'lost' && !canBeLost(l.kind)) throw new BadRequestException(`${l.name} can't be lost.`);
                    if (word.do !== 'give') {
                        decided.push({ ...l, do: word.do, to: null });
                        continue;
                    }
                    const h = word.to;
                    const account = h?.accountId ? accounts.find((a) => a.id === h.accountId && a.crewId === h.id) : null;
                    const to = h && toHeir(h.kind === 'runner' ? (runners.find((r) => r.id === h.id) ?? null) : null, h.kind === 'crew' ? (crews.find((c) => c.id === h.id) ?? null) : null, account);
                    if (!to) throw new BadRequestException(`Pick who gets ${l.name}.`);
                    const not = await this.cantHave(tx, l.kind, to, runnerId);
                    if (not) throw new BadRequestException(`${l.name}: ${not}`);
                    decided.push({ ...l, do: 'give', to });
                }

                const handings: Handing[] = decided.flatMap((l) => (l.kind === 'money' ? [] : [{ thing: { kind: l.kind, id: l.id, name: l.name, detail: l.detail }, do: l.do, to: l.to && ownerOf(l.to) }]));
                const pictures = await handOut(tx, this.files, user, runner, estate, handings);
                for (const l of decided) if (l.kind === 'money' && l.to) await this.pay(tx, user, runner, funds, l.to, l.amount!);
                for (const b of runner.bequests) {
                    const l = decided.find((d) => d.kind === 'money' && d.id === b.id);
                    await tx.willBequest.update({ where: { id: b.id }, data: { paid: (b.paid ?? 0) + (l?.to ? l.amount! : 0) } });
                }
                // Shared accounts stay with the others who hold them
                const { shared } = await ownAccounts(tx, runnerId);
                for (const h of shared) await tx.bankHolder.delete({ where: { accountId_runnerId: { accountId: h.accountId, runnerId } } });
                await tx.paySplit.deleteMany({ where: { runnerId } });
                await closeProjects(tx, user, runnerId);
                const outcome: WillOutcome[] = decided.map((l) => ({ kind: l.kind, name: l.name, amount: l.amount, do: l.do, to: l.to && heirName(l.to) }));
                // What stayed the last time is in this one too
                const before = (runner.willOutcome as unknown as WillOutcome[]).filter((o) => o.do !== 'keep');
                await tx.runner.update({ where: { id: runnerId }, data: { willWaitingAt: null, willReadAt: new Date(), willOutcome: [...before, ...outcome] as unknown as Prisma.InputJsonValue } });
                return { runner, decided, pictures, accounts: [...shared.map((h) => h.accountId), ...funds.map((f) => f.id)] };
            },
            { maxWait: 10_000, timeout: 60_000 },
        );

        const { runner, decided } = done;
        const got = decided.filter((l) => l.to);
        const places = got.filter((l) => l.kind === 'property').flatMap((l) => (l.to?.kind === 'runner' ? [l.to.runner.id] : []));
        await checkVehicleHome(this.prisma, runnerId);
        await afterMove(this.prisma, [runnerId, ...places]);
        await this.library?.refreshUsage(done.pictures);
        const money = got.filter((l) => l.kind === 'money');
        await this.bank.tellHolders(done.accounts, [runner.ownerId, ...money.flatMap((l) => (l.to?.kind === 'runner' ? [l.to.runner.ownerId] : []))]);
        const crews = [...new Set(money.flatMap((l) => (l.to?.kind === 'crew' ? [l.to.crew.id] : [])))];
        if (crews.length) await this.bank.tellCrews(crews);
        this.announce(runner, decided, user.id);
    }

    /** Money out of their accounts, primary first, and into an heir's. */
    private async pay(tx: Tx, user: Actor, runner: Runner, funds: Left['funds'], heir: WillHeir, amount: number) {
        const who = { runnerId: runner.id, byName: atHandle(runner), byUserId: user.id };
        let owed = amount;
        for (const f of funds) {
            const take = Math.min(f.left, owed);
            if (take <= 0) continue;
            await this.bank.debit(tx, f.id, take, { kind: 'inheritance', note: `Left to ${heirName(heir)} in ${runner.handle}'s will`, ...who });
            f.left -= take;
            owed -= take;
        }
        const note = `From ${runner.handle}'s will`;
        if (heir.kind === 'runner') {
            await this.bank.depositPrimary(tx, heir.runner.id, amount, { kind: 'inheritance', note, ...who });
            return;
        }
        // The account they picked, if it's still open; else the crew as a whole, through its income split
        const picked = heir.account && (await tx.crewAccount.findFirst({ where: { id: heir.account.id, crewId: heir.crew.id, closedAt: null } }));
        if (picked) await this.bank.creditCrew(tx, picked, amount, { note, ...who });
        else await this.bank.creditCrewIncome(tx, heir.crew.id, amount, { note, byName: who.byName, byUserId: user.id });
    }

    /** What happened, by DEADLINE: to their player, every heir runner's player, and the crews' chats. */
    private announce(runner: WillRow, lines: EstateLine[], by: string) {
        const link = { label: 'Open their profile', path: `/runners/${runner.slug}` };
        const text = (l: EstateLine) => (l.kind === 'money' ? n(eb(l.amount!)) : n(l.name));
        const few = (all: string[]) => (all.length > TOLD ? [...all.slice(0, TOLD - 1), `And ${all.length - TOLD + 1} more.`] : all);
        if (lines.length || runner.willNote) {
            const went = lines.map((l) => `${text(l)}: ${l.to ? heirName(l.to) : l.do === 'lost' ? (isFiles(l.kind) ? 'deleted' : 'lost') : 'stays with them'}`);
            if (runner.ownerId !== by) this.say(runner.ownerId, { icon: '📜', title: `${runner.handle}'s will was read`, lines: few(went), fields: [], tone: 'yellow', link });
        }
        const heirs = new Map<string, { heir: WillHeir; got: EstateLine[] }>();
        for (const l of lines) {
            if (!l.to) continue;
            const key = keyOf(ownerOf(l.to));
            heirs.set(key, { heir: l.to, got: [...(heirs.get(key)?.got ?? []), l] });
        }
        for (const { heir, got } of heirs.values()) {
            const notice: ChatNoticeView = { icon: '📜', title: `${runner.handle} left ${heir.kind === 'crew' ? 'the crew' : heir.runner.handle} something`, lines: few(got.map(text)), fields: [], tone: 'green', link };
            if (heir.kind === 'crew') void this.chats?.announce(heir.crew.id, notice).catch((err) => this.logger.warn(`Couldn't send a will notice: ${err}`));
            else if (heir.runner.ownerId !== by) this.say(heir.runner.ownerId, notice);
        }
    }

    private say(userId: string | null, notice: ChatNoticeView) {
        if (userId) void this.chats?.system(userId, '', [], notice).catch((err) => this.logger.warn(`Couldn't send a will notice: ${err}`));
    }

    private async row(runnerId: string): Promise<WillRow> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId }, include: WILL_INCLUDE });
        if (!runner) throw new NotFoundException('No such runner.');
        return runner;
    }
}

/** A will as written (and, once read, where everything went). No estate: that's only for their player. */
export function willView(runner: WillRow): WillView {
    return {
        note: runner.willNote,
        bequests: runner.bequests.map((b) => ({ kind: b.kind, amount: b.amount, heir: toHeir(b.heirRunner, b.heirCrew, b.heirCrewAccount), backup: toHeir(b.backupRunner, b.backupCrew), paid: b.paid })),
        gifts: runner.willGifts.map((g) => ({ kind: g.kind as GiftKind, id: g.targetId, name: g.name, erase: g.erase, heir: toHeir(g.heirRunner, g.heirCrew), backup: toHeir(g.backupRunner, g.backupCrew) })),
        rest: toHeir(runner.willRestRunner, runner.willRestCrew),
        outcome: runner.willOutcome as unknown as WillOutcome[],
        estate: null,
        readAt: runner.willReadAt?.getTime() ?? null,
        waitingAt: runner.willWaitingAt?.getTime() ?? null,
    };
}

/** A dead runner's will, for their profile: once it's been read, when there's anything in it. What files they had is nobody else's business. */
export async function publicWill(db: Db, runnerId: string): Promise<WillView | null> {
    const runner = await db.runner.findUnique({ where: { id: runnerId }, include: WILL_INCLUDE });
    if (!runner || runner.status !== 'dead' || !runner.willReadAt) return null;
    const will = willView(runner);
    const outcome = will.outcome.filter((o) => !isFiles(o.kind) && o.do !== 'keep');
    return will.note || outcome.length || will.bequests.length ? { ...will, gifts: [], outcome, waitingAt: null } : null;
}
