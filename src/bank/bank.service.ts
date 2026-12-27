import { atHandle } from '../shared/slug';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { type BankEntryKind, type CrewAccount, Prisma, type Runner } from '@prisma/client';
import { z } from 'zod';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { LiveService } from '../live/live.service';
import { rankMap, stringList } from '../prisma/json';
import { type Db, PrismaService } from '../prisma/prisma.service';
import { hqRent } from '../crews/rent';
import { type RentShareRule, rentOwed, shareDues } from '../crews/rent-shares';
import { type MonthParts, monthlyParts } from '../runners/living';
import { homeOwners, asCustom } from '../runners/sharing';
import { livingFor, nextPeriod, periodAt } from '../shared/downtime';
import { zonesOf } from '../auth/zones';
import { closeRentAccount, depositPrimary, hostsOf, lockAccount, owedOf, rentAccountsOf, rentHeld, residentsOf } from './rent-account';
import { DiscountsService } from '../settings/discounts.service';
import { orderedRoles } from '../shared/roles';
import { splitGigPay } from '../shared/pay';
import { balanceSeries, dayOf, dayStart, firstDay, type SeriesEntry } from './series';
import {
    type AdjustInput,
    BANK_ENTRY_KINDS,
    type BankAccountChoice,
    type BankAccountView,
    type BankHistoryQuery,
    type BankHistoryView,
    type BankParties,
    type BankRolesInput,
    type CrewAccountView,
    type MoneySeries,
    type MoneySeriesAccount,
    type MoneySeriesQuery,
    type FixerTakings,
    MAX_ACCOUNTS,
    MAX_HOLDERS,
    type Me,
    type OpenAccountInput,
    type OwedBill,
    type PaySplitsInput,
    type PaySplitView,
    type RentShareMode,
    type SplitTarget,
    type RunnerCard,
    type RunnerBankView,
    type SpendInput,
    type HomeRentView,
    type PayRentInput,
    type RentAccountInput,
    rentAccountInput,
    type IncomeInput,
    INCOME_TYPES,
    MAX_BANK_NOTE,
} from '../shared/schemas';
import { eb } from '../shared/money';

type Tx = Prisma.TransactionClient;
export type Actor = Pick<Me, 'id' | 'isAdmin'> & { name?: string };

/** An entry's who and why, for money moving because of something else (a gig, a crew fund, a chat). */
export interface EntryFor {
    kind: BankEntryKind;
    note?: string | null;
    runnerId?: string | null;
    byName?: string | null;
    byUserId?: string | null;
    gigId?: string | null;
    crewId?: string | null;
    transferId?: string | null;
    /** In a rent account: whose share it counts toward */
    shareRunnerId?: string | null;
}

/** Things spent on before, suggested in the spend box */
const SPENT_ON = 30;

/** A runner as cards show them. The same as gigs.service's toCard, kept here so this file doesn't import the gigs (which import chats, which import this). Loans and wills use it too. */
export const toCard = (r: Runner): RunnerCard => ({
    id: r.id,
    slug: r.slug,
    handle: r.handle,
    role: r.role,
    extraRoles: stringList(r.extraRoles),
    roles: orderedRoles({ role: r.role, extraRoles: stringList(r.extraRoles), roleOrder: stringList(r.roleOrder) }),
    ranks: rankMap(r.roleRanks),
    imageId: r.imageId,
    tagline: r.tagline,
    ownerId: r.ownerId,
    status: r.status,
});


/** Who put money in a crew account or took it out, and what for. */
export interface CrewEntryFor {
    note?: string | null;
    runnerId?: string | null;
    byName?: string | null;
    byUserId?: string | null;
    /** In the rent account: whose rent share it counts toward (none: the unassigned money) */
    shareRunnerId?: string | null;
}

/** A crew's rent shares as they stand (see BankService.rentShares). */
export interface RentShareState {
    account: CrewAccountRef;
    /** The rent due a month now */
    rent: number;
    /** The shares someone pays (plain ones, and rooms with a runner) */
    shares: RentShareRow<Runner>[];
    /** Every share and room in order, empty rooms (no runner) too */
    rows: RentShareRow<Runner | null>[];
    /** Money in the rent account that's no one's share: put in untagged, or tagged to someone without a share now */
    unassigned: number;
    /** Owed in it: shares below nothing, and unassigned money below nothing (credit covers that much) */
    owed: number;
}

/** One share of the HQ rent as it stands. */
export interface RentShareRow<R> {
    id: string;
    /** An HQ room's name; none for a plain share */
    room: string | null;
    runner: R;
    /** A room: its runner lives there */
    resident: boolean;
    /** A room offered to someone who hasn't moved in yet */
    offeredTo: Runner | null;
    mode: RentShareMode;
    value: number | null;
    due: number;
    /** What of the rent account is its runner's (none for an empty room) */
    balance: number;
}

/** How far back a member's weekly limit on taking money out of a crew account looks */
export const MEMBER_LIMIT_WINDOW = 7 * 24 * 60 * 60 * 1000;

/** A crew account as other services use it. */
export interface CrewAccountRef {
    id: string;
    crewId: string;
    name: string;
}

/** What gig pay was split into: a line for the debrief, and who to tell. */
export interface GigDeposit {
    label: string;
    accountIds: string[];
    crewIds: string[];
}

/**
 * Months of living costs a runner who banks hasn't paid, oldest first: the account they pay
 * bills from didn't cover them at the month start. A skipped month owes nothing.
 */
export async function owedBills(db: Db, runnerId: string): Promise<OwedBill[]> {
    const rows = await db.downtimeEntry.findMany({ where: { runnerId, kind: 'monthly', billed: true, paidAt: null, rent: { gt: 0 } }, orderBy: { month: 'asc' } });
    return rows.map((r) => ({ month: r.month, amount: owedOf(r).total, rent: owedOf(r).rent, since: r.createdAt.getTime() }));
}

const uuid = z.uuid();

/** The history filter for who or what money was with: runner:<id> (money in a chat with them), crew:<id>, or kind:<kind>. Anything else narrows nothing. */
function withWhom(value: string | undefined): Prisma.BankEntryWhereInput {
    if (!value) return {};
    const [what, key] = [value.slice(0, value.indexOf(':')), value.slice(value.indexOf(':') + 1)];
    if (what === 'runner' && uuid.safeParse(key).success) return { transfer: { OR: [{ fromRunnerId: key }, { toRunnerId: key }] } };
    if (what === 'crew' && uuid.safeParse(key).success) return { crewId: key };
    if (what === 'kind' && (BANK_ENTRY_KINDS as readonly string[]).includes(key)) return { kind: key as BankEntryKind };
    return {};
}

const ACCOUNT_INCLUDE = {
    holders: { include: { runner: true }, orderBy: { addedAt: 'asc' } },
    invites: { include: { runner: true }, orderBy: { createdAt: 'asc' } },
    pool: true,
} as const satisfies Prisma.BankAccountInclude;
type AccountRow = Prisma.BankAccountGetPayload<{ include: typeof ACCOUNT_INCLUDE }>;

/**
 * Runners' bank accounts. Optional: a runner is in once it holds an account, and nothing about
 * money changes on its profile otherwise. An account can be shared, and every holder has the
 * same say. Each runner has one primary account, where gig pay (less any shares they split off)
 * and money sent to them goes, and may pick another to pay their living costs from.
 * Money only comes in as the opening balance, gig pay, money sent in a chat, out of a crew
 * fund, or an admin's correction. Balances are the sum of the entries, and every change that
 * takes money out locks the account first, so two can't both see enough in it. The rent account of
 * someone's home has no holders and works differently: see rent-account.ts.
 */
@Injectable()
export class BankService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly live: LiveService,
        private readonly notify: NotifyService,
        @Optional() private readonly discounts?: DiscountsService,
    ) {}

    // Reading

    /** A runner's accounts, invites and crew funds. Their player and admins. */
    async forRunner(user: Actor, runnerId: string): Promise<RunnerBankView> {
        const runner = await this.viewable(user, runnerId);
        const [held, invites, crews, owed, splits] = await Promise.all([
            this.prisma.bankHolder.findMany({ where: { runnerId }, include: { account: { include: ACCOUNT_INCLUDE } }, orderBy: { addedAt: 'asc' } }),
            this.prisma.bankInvite.findMany({ where: { runnerId, account: { closedAt: null } }, include: { account: { include: ACCOUNT_INCLUDE } }, orderBy: { createdAt: 'asc' } }),
            this.prisma.crewMember.findMany({ where: { runnerId }, include: { crew: { select: { id: true, slug: true, name: true, ranks: true } } } }),
            owedBills(this.prisma, runnerId),
            this.prisma.paySplit.findMany({ where: { runnerId }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
        ]);
        const accountIds = held.map((h) => h.accountId);
        const crewIds = crews.map((c) => c.crewId);
        const founderOf = new Set(crews.filter((c) => c.rank === stringList(c.crew.ranks)[0]).map((c) => c.crewId));
        const [rent, balances, parties, spent, allCrewAccounts, goals, shares] = await Promise.all([
            this.homeRentView(runner, held.filter((h) => !h.account.closedAt).map((h) => h.colour)),
            this.balances(accountIds),
            this.parties(runnerId, accountIds),
            accountIds.length
                ? this.prisma.$queryRaw<{ account_id: string; note: string }[]>`
                    SELECT account_id, note FROM (
                        SELECT account_id, note, max(created_at) AS at FROM bank_entries
                        WHERE account_id = ANY(${accountIds}::uuid[]) AND kind = 'spend' AND note IS NOT NULL
                        GROUP BY account_id, note
                    ) s ORDER BY at DESC`
                : [],
            this.crewAccountViews(crewIds),
            this.goals(held.filter((h) => !h.account.closedAt).map((h) => h.account)),
            this.rentShares(crewIds),
        ]);
        // The shown accounts, and for founders also those their player keeps on the bank tab; members take nothing out of a rent account with shares
        const allIds = [...allCrewAccounts.values()].flat().map((a) => a.id);
        const [pins, contributeRooms] = await Promise.all([
            runner.ownerId && allIds.length ? this.prisma.crewAccountPin.findMany({ where: { userId: runner.ownerId, crewAccountId: { in: allIds } }, select: { crewAccountId: true } }) : [],
            Promise.all(crewIds.map(async (id) => [id, await this.contributeRoom(this.prisma, id)] as const)).then((r) => new Map(r)),
        ]);
        const pinned = new Set(pins.map((p) => p.crewAccountId));
        const sharesIn = (crewId: string) => (shares.get(crewId)?.shares.length ? shares.get(crewId)!.account.id : null);
        const crewAccounts = new Map(
            [...allCrewAccounts].map(([crewId, list]) => [
                crewId,
                founderOf.has(crewId)
                    ? list.filter((a) => a.shown || pinned.has(a.id)).map((a) => ({ ...a, pinned: pinned.has(a.id) }))
                    : list.filter((a) => a.shown).map((a) => (a.id === sharesIn(crewId) ? { ...a, memberLimit: null } : a)),
            ]),
        );
        const limited = [...crewAccounts].flatMap(([crewId, list]) => (founderOf.has(crewId) ? [] : list.filter((a) => a.memberLimit !== null).map((a) => a.id)));
        const taken = runner.ownerId ? await this.takenThisWeek(runner.ownerId, limited) : new Map<string, number>();
        for (const [crewId, list] of crewAccounts)
            if (!founderOf.has(crewId)) for (const a of list) a.memberLeft = a.memberLimit === null ? null : Math.max(0, a.memberLimit - (taken.get(a.id) ?? 0));
        const rentShare = (crewId: string) => {
            const state = shares.get(crewId);
            const share = state?.shares.find((s) => s.runner.id === runnerId);
            return state && share ? { crewAccountId: state.account.id, balance: share.balance, due: share.due, owed: state.owed } : null;
        };
        const openHeld = new Set(held.filter((h) => !h.account.closedAt && !h.primary).map((h) => h.accountId));
        const shareIds = new Set(crewIds.flatMap((id) => rentShare(id)?.crewAccountId ?? []));
        const inCrews = new Set(crewIds);
        // Splits to accounts that went (closed, a rent share they don't have now, a crew they've left) come to the primary anyway
        const target = (s: { accountId: string | null; crewAccountId: string | null; crewId: string | null }): SplitTarget | null =>
            s.accountId && openHeld.has(s.accountId)
                ? { kind: 'account', id: s.accountId }
                : s.accountId && s.accountId === rent?.account?.id
                  ? { kind: 'rent', id: s.accountId }
                  : s.crewAccountId && shareIds.has(s.crewAccountId)
                  ? { kind: 'share', id: s.crewAccountId }
                  : s.crewId && inCrews.has(s.crewId)
                    ? { kind: 'contribute', id: s.crewId }
                    : null;
        const accounts: BankAccountView[] = held
            .sort((a, b) => Number(!!a.account.closedAt) - Number(!!b.account.closedAt) || Number(b.primary) - Number(a.primary) || a.addedAt.getTime() - b.addedAt.getTime())
            .map((h) => ({
                id: h.accountId,
                name: h.account.name,
                balance: balances.get(h.accountId) ?? 0,
                closed: !!h.account.closedAt,
                colour: h.colour,
                primary: h.primary,
                bills: h.bills && !h.account.closedAt,
                goal: goals.get(h.accountId)?.goal ?? h.account.goal,
                goalFrom: goals.get(h.accountId)?.bills ? 'bills' : 'own',
                holders: h.account.holders.map((x) => toCard(x.runner)),
                invited: h.account.invites.map((i) => toCard(i.runner)),
                spentOn: spent.filter((s) => s.account_id === h.accountId).slice(0, SPENT_ON).map((s) => s.note),
                pool: h.account.pool && !h.account.closedAt
                    ? { fee: h.account.pool.fee, interest: h.account.pool.interest, interestStyle: h.account.pool.interestStyle, termWeeks: h.account.pool.termWeeks, repayment: h.account.pool.repayment, max: h.account.pool.max, autoMax: h.account.pool.autoMax, note: h.account.pool.note, open: h.account.pool.open }
                    : null,
            }));
        return {
            runner: toCard(runner),
            accounts,
            invites: invites.map((i) => ({ accountId: i.accountId, name: i.account.name, by: i.invitedByName, holders: i.account.holders.map((x) => toCard(x.runner)), at: i.createdAt.getTime() })),
            crews: crews
                .map((c) => ({ crewId: c.crew.id, slug: c.crew.slug, name: c.crew.name, founder: founderOf.has(c.crewId), accounts: crewAccounts.get(c.crewId) ?? [], contributeRoom: contributeRooms.get(c.crewId) ?? null, rentShare: rentShare(c.crewId) }))
                .sort((a, b) => a.name.localeCompare(b.name)),
            priority: splits.filter((s) => s.kind === 'priority').flatMap((s) => target(s) ?? []),
            splits: splits.flatMap((s): PaySplitView[] => {
                const to = s.kind === 'percent' && s.percent ? target(s) : null;
                return to ? [{ to, percent: s.percent! }] : [];
            }),
            rent,
            owed,
            parties,
        };
    }

    /**
     * A page of the runner's money, newest first: every account they hold (closed ones too), or
     * one, narrowed by who or what it was with, words in it, and dates. With an account of a crew
     * they're in, that account's instead. Their player and admins.
     */
    async history(user: Actor, runnerId: string, q: BankHistoryQuery): Promise<BankHistoryView> {
        await this.viewable(user, runnerId);
        const page = { skip: (q.page - 1) * q.size, take: q.size };
        const createdAt = q.from !== undefined || q.to !== undefined ? { ...(q.from !== undefined && { gte: new Date(q.from) }), ...(q.to !== undefined && { lte: new Date(q.to) }) } : undefined;
        const words = q.q ? { OR: [{ note: { contains: q.q, mode: 'insensitive' as const } }, { byName: { contains: q.q, mode: 'insensitive' as const } }] } : {};
        const at = (d: Date) => d.getTime();

        if (q.crewAccountId) {
            const account = await this.prisma.crewAccount.findUnique({ where: { id: q.crewAccountId }, include: { crew: { select: { name: true } } } });
            const member = account && (await this.prisma.crewMember.findFirst({ where: { crewId: account.crewId, runnerId }, include: { crew: { select: { ranks: true } } } }));
            if (!account || !member) throw new NotFoundException('No such crew account.');
            // Members see the accounts shown to them, and in the rent account their own share's money
            const founder = member.rank === stringList(member.crew.ranks)[0];
            const share = !founder && !account.shown && (await this.shareIn(this.prisma, account.id, runnerId));
            if (!founder && !account.shown && !share) throw new NotFoundException('No such crew account.');
            const where: Prisma.CrewFundEntryWhereInput = { accountId: account.id, createdAt, ...words, ...(share && { shareRunnerId: runnerId }) };
            const [rows, total] = await Promise.all([this.prisma.crewFundEntry.findMany({ where, orderBy: [{ createdAt: 'desc' }, { seq: 'desc' }], ...page }), this.prisma.crewFundEntry.count({ where })]);
            const name = `${account.crew.name}: ${account.name}`;
            return { entries: rows.map((r) => ({ id: r.id, amount: r.amount, kind: 'fund', note: r.note, by: r.byName, account: name, at: at(r.createdAt) })), total, page: q.page, size: q.size };
        }

        let accountIds = (await this.prisma.bankHolder.findMany({ where: { runnerId }, select: { accountId: true } })).map((h) => h.accountId);
        // Their own money in rent accounts is theirs to see, wherever they've lived; everyone living somewhere sees what's gone in and out for the rent
        let whose: Prisma.BankEntryWhereInput = { OR: [{ accountId: { in: accountIds } }, { shareRunnerId: runnerId }] };
        if (q.accountId && q.accountId === (await rentAccountsOf(this.prisma, [runnerId])).get(runnerId)?.id) whose = { accountId: q.accountId, shareRunnerId: { not: null } };
        else if (q.accountId) {
            if (!accountIds.includes(q.accountId)) throw new NotFoundException('No such account.');
            accountIds = [q.accountId];
            whose = { accountId: q.accountId };
        }
        const where: Prisma.BankEntryWhereInput = { AND: [whose, words, withWhom(q.with)], createdAt };
        const [rows, total] = await Promise.all([
            this.prisma.bankEntry.findMany({ where, include: { account: { select: { name: true } } }, orderBy: [{ createdAt: 'desc' }, { seq: 'desc' }], ...page }),
            this.prisma.bankEntry.count({ where }),
        ]);
        return { entries: rows.map((e) => ({ id: e.id, amount: e.amount, kind: e.kind, note: e.note, by: e.byName, account: e.account.name, at: at(e.createdAt) })), total, page: q.page, size: q.size };
    }

    /**
     * The runner's money at the end of each day of a range: every account they hold (closed ones
     * that still moved or held money then too), and the total. Their player and admins.
     */
    async runnerSeries(user: Actor, runnerId: string, q: MoneySeriesQuery, now = Date.now()): Promise<MoneySeries> {
        await this.viewable(user, runnerId);
        const held = await this.prisma.bankHolder.findMany({ where: { runnerId }, include: { account: { select: { name: true, closedAt: true } } }, orderBy: { addedAt: 'asc' } });
        const accounts = held
            .sort((a, b) => Number(!!a.account.closedAt) - Number(!!b.account.closedAt) || Number(b.primary) - Number(a.primary))
            .map((h): MoneySeriesAccount => ({ id: h.accountId, name: h.account.name, colour: h.colour, closed: !!h.account.closedAt }));
        const ids = accounts.map((a) => a.id);
        return this.series(accounts, q, now, {
            opening: async (before) => (await this.prisma.bankEntry.groupBy({ by: ['accountId'], where: { accountId: { in: ids }, createdAt: { lt: before } }, _sum: { amount: true } })).map((r) => [r.accountId, r._sum.amount ?? 0]),
            entries: (since) => this.prisma.bankEntry.findMany({ where: { accountId: { in: ids }, ...(since !== null && { createdAt: { gte: since } }) }, select: { accountId: true, amount: true, createdAt: true }, orderBy: [{ createdAt: 'asc' }, { seq: 'asc' }] }),
        });
    }

    /**
     * The same for a crew's accounts, primary first. Its members' players and admins: whoever sees
     * inside its HQ.
     */
    async crewSeries(user: Actor, crewId: string, q: MoneySeriesQuery, now = Date.now()): Promise<MoneySeries> {
        const crew = await this.prisma.crew.findUnique({ where: { id: crewId }, select: { id: true } });
        if (!crew) throw new NotFoundException('No such crew.');
        const mine = user.isAdmin ? [] : await this.prisma.crewMember.findMany({ where: { crewId, runner: { ownerId: user.id } }, select: { rank: true, crew: { select: { ranks: true } } } });
        if (!user.isAdmin && !mine.length) throw new ForbiddenException('Only the crew can see inside its HQ.');
        // Members see the accounts shown to them, founders and admins every one
        const all = user.isAdmin || mine.some((m) => m.rank === stringList(m.crew.ranks)[0]);
        const rows = await this.prisma.crewAccount.findMany({ where: { crewId, ...(!all && { shown: true }) }, orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] });
        const accounts = rows
            .sort((a, b) => Number(!!a.closedAt) - Number(!!b.closedAt))
            .map((r, i): MoneySeriesAccount => ({ id: r.id, name: r.name, colour: i % 7, closed: !!r.closedAt }));
        const ids = accounts.map((a) => a.id);
        return this.series(accounts, q, now, {
            opening: async (before) => (await this.prisma.crewFundEntry.groupBy({ by: ['accountId'], where: { accountId: { in: ids }, createdAt: { lt: before } }, _sum: { amount: true } })).map((r) => [r.accountId, r._sum.amount ?? 0]),
            entries: (since) => this.prisma.crewFundEntry.findMany({ where: { accountId: { in: ids }, ...(since !== null && { createdAt: { gte: since } }) }, select: { accountId: true, amount: true, createdAt: true }, orderBy: [{ createdAt: 'asc' }, { seq: 'asc' }] }),
        });
    }

    /** What the range held before it and moved in it (two queries), worked out day by day (see balanceSeries). */
    private async series(
        accounts: MoneySeriesAccount[],
        q: MoneySeriesQuery,
        now: number,
        read: { opening: (before: Date) => Promise<[string, number][]>; entries: (since: Date | null) => Promise<{ accountId: string; amount: number; createdAt: Date }[]> },
    ): Promise<MoneySeries> {
        if (!accounts.length) return { accounts: [], days: [] };
        const first = firstDay(q.range, q.tz, now);
        const since = first === null ? null : new Date(dayStart(first, q.tz));
        const [opening, rows] = await Promise.all([since ? read.opening(since) : Promise.resolve([]), read.entries(since)]);
        const entries: SeriesEntry[] = rows.map((r) => ({ accountId: r.accountId, amount: r.amount, at: r.createdAt }));
        // All of it starts on the day of the first entry
        const from = first ?? (entries.length ? dayOf(entries[0].at.getTime(), q.tz) : dayOf(now, q.tz));
        return balanceSeries(accounts, new Map(opening), entries, from, q.tz, now);
    }

    /** Who and what the runner's accounts have had money with: runners and fixers through chats, crews, and the kinds of entry. */
    private async parties(runnerId: string, accountIds: string[]): Promise<BankParties> {
        if (!accountIds.length) return { runners: [], crews: [], kinds: [] };
        const [kinds, transfers, crewIds] = await Promise.all([
            this.prisma.bankEntry.groupBy({ by: ['kind'], where: { accountId: { in: accountIds } } }),
            this.prisma.bankTransfer.findMany({
                where: { OR: [{ fromAccountId: { in: accountIds } }, { toAccountId: { in: accountIds } }] },
                distinct: ['fromRunnerId', 'toRunnerId'],
                select: { from: { select: { id: true, handle: true, slug: true } }, to: { select: { id: true, handle: true, slug: true } } },
            }),
            this.prisma.bankEntry.findMany({ where: { accountId: { in: accountIds }, crewId: { not: null } }, distinct: ['crewId'], select: { crewId: true } }),
        ]);
        const runners = new Map<string, { handle: string; slug: string }>();
        for (const t of transfers) for (const r of [t.from, t.to]) if (r.id !== runnerId) runners.set(r.id, { handle: r.handle, slug: r.slug });
        const crews = await this.prisma.crew.findMany({ where: { id: { in: crewIds.map((c) => c.crewId!) } }, select: { id: true, name: true } });
        return {
            runners: [...runners].map(([id, r]) => ({ id, ...r })).sort((a, b) => a.handle.localeCompare(b.handle)),
            crews: crews.sort((a, b) => a.name.localeCompare(b.name)),
            kinds: BANK_ENTRY_KINDS.filter((k) => kinds.some((x) => x.kind === k)),
        };
    }

    /** The open accounts the player's active runners hold, for pickers. Admins get their own too, nothing more. */
    async choices(user: Actor): Promise<BankAccountChoice[]> {
        const held = await this.prisma.bankHolder.findMany({
            where: { runner: { ownerId: user.id, status: 'active' }, account: { closedAt: null } },
            include: { account: true },
            orderBy: [{ primary: 'desc' }, { addedAt: 'asc' }],
        });
        const balances = await this.balances(held.map((h) => h.accountId));
        return held.map((h) => ({ id: h.accountId, name: h.account.name, balance: balances.get(h.accountId) ?? 0, primary: h.primary, runnerId: h.runnerId }));
    }

    /** Money sent to an NPC fixer, newest first. Admins. */
    async takings(user: Actor, runnerId: string): Promise<FixerTakings> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.bankTransfer.findMany({ where: { toRunnerId: runnerId }, include: { from: true, message: { select: { chatId: true } } }, orderBy: { createdAt: 'desc' }, take: 100 });
        const total = (await this.prisma.bankTransfer.aggregate({ where: { toRunnerId: runnerId }, _sum: { amount: true } }))._sum.amount ?? 0;
        return { total, transfers: rows.map((t) => ({ id: t.id, amount: t.amount, note: t.note, from: toCard(t.from), chatId: t.message.chatId, at: t.createdAt.getTime() })) };
    }

    /** Whether a runner banks: it holds an open account. */
    async banks(runnerId: string, db: Db = this.prisma): Promise<boolean> {
        return !!(await db.bankHolder.findFirst({ where: { runnerId, account: { closedAt: null } }, select: { accountId: true } }));
    }

    async balance(accountId: string, db: Db = this.prisma): Promise<number> {
        return (await db.bankEntry.aggregate({ where: { accountId }, _sum: { amount: true } }))._sum.amount ?? 0;
    }

    private async balances(accountIds: string[]): Promise<Map<string, number>> {
        if (!accountIds.length) return new Map();
        const rows = await this.prisma.bankEntry.groupBy({ by: ['accountId'], where: { accountId: { in: accountIds } }, _sum: { amount: true } });
        return new Map(rows.map((r) => [r.accountId, r._sum.amount ?? 0]));
    }

    // Accounts

    /**
     * Opens an account for one of the player's active runners. Their first is their primary, and
     * opens with what they have to start (joining banking); later ones open empty, and money
     * moves in from their other accounts.
     */
    async open(user: Actor, input: OpenAccountInput): Promise<RunnerBankView> {
        const runner = await this.runner(input.runnerId);
        this.ownRunner(user, runner);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runner.id);
            const open = await tx.bankHolder.count({ where: { runnerId: runner.id, account: { closedAt: null } } });
            if (open >= MAX_ACCOUNTS) throw new BadRequestException(`A runner can hold ${MAX_ACCOUNTS} accounts at most.`);
            if (open && input.opening) throw new BadRequestException(`Only ${runner.handle}'s first account opens with money in it. Move some in from another account.`);
            const colour = await this.freeColour(tx, runner.id);
            const account = await tx.bankAccount.create({ data: { name: input.name, holders: { create: { runnerId: runner.id, primary: open === 0, colour } } } });
            if (!open) await tx.bankEntry.create({ data: { accountId: account.id, amount: input.opening, kind: 'opening', runnerId: runner.id, byName: atHandle(runner), byUserId: user.id } });
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runner.id);
    }

    async rename(user: Actor, accountId: string, name: string, runnerId: string): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, runnerId);
        await this.prisma.bankAccount.update({ where: { id: accountId }, data: { name } });
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, runnerId);
    }

    /** Makes it the runner's primary account, where their gig pay and money sent to them goes. */
    async setPrimary(user: Actor, accountId: string, runnerId: string): Promise<RunnerBankView> {
        const { runner } = await this.holder(user, accountId, runnerId);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runnerId);
            await this.makePrimary(tx, runnerId, accountId);
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runnerId);
    }

    /** Whether the runner's living costs come out of this account at the month start. Off: their primary pays them. */
    async setBills(user: Actor, accountId: string, runnerId: string, on: boolean): Promise<RunnerBankView> {
        const { runner } = await this.holder(user, accountId, runnerId);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runnerId);
            await this.billsFrom(tx, runnerId, on ? accountId : null);
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runnerId);
    }

    /**
     * Both at once, from the bottom of Manage accounts: which account is primary, and which pays
     * the bills (null, or the primary itself: the primary pays them).
     */
    async setRoles(user: Actor, runnerId: string, { primary, bills }: BankRolesInput): Promise<RunnerBankView> {
        const { runner } = await this.holder(user, primary, runnerId);
        if (bills && bills !== primary) await this.holder(user, bills, runnerId);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runnerId);
            await this.makePrimary(tx, runnerId, primary);
            await this.billsFrom(tx, runnerId, bills === primary ? null : bills);
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runnerId);
    }

    private async makePrimary(tx: Tx, runnerId: string, accountId: string) {
        const now = await tx.bankHolder.findUnique({ where: { accountId_runnerId: { accountId, runnerId } } });
        if (now?.primary) return;
        await tx.bankHolder.updateMany({ where: { runnerId, primary: true }, data: { primary: false } });
        await tx.bankHolder.update({ where: { accountId_runnerId: { accountId, runnerId } }, data: { primary: true } });
        // The primary gets what's left of gig pay, so a share of its own means nothing
        await tx.paySplit.deleteMany({ where: { runnerId, accountId } });
    }

    /** The account the runner's living costs come out of, or none (the primary pays). */
    private async billsFrom(tx: Tx, runnerId: string, accountId: string | null) {
        await tx.bankHolder.updateMany({ where: { runnerId, bills: true, ...(accountId && { accountId: { not: accountId } }) }, data: { bills: false } });
        if (accountId) await tx.bankHolder.update({ where: { accountId_runnerId: { accountId, runnerId } }, data: { bills: true } });
    }

    /** What the account is saving up to, shown on its card, for every holder. Null takes it off. */
    async setGoal(user: Actor, accountId: string, runnerId: string, goal: number | null): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, runnerId);
        await this.prisma.bankAccount.update({ where: { id: accountId }, data: { goal } });
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, runnerId);
    }

    /**
     * Where the runner's gig pay goes besides their primary account: other accounts of theirs and
     * accounts of crews they're in, filled to their goals in order first (each needs a goal), then
     * whole percents of what's left. The primary gets the rest.
     */
    async setSplits(user: Actor, { runnerId, priority = [], splits }: PaySplitsInput): Promise<RunnerBankView> {
        const runner = await this.runner(runnerId);
        this.ownRunner(user, runner);
        const held = await this.prisma.bankHolder.findMany({ where: { runnerId, account: { closedAt: null } }, include: { account: true } });
        const { crews, shares, rent } = await this.splitTargets(this.prisma, runnerId);
        const goals = await this.goals(held.map((h) => h.account));
        const check = (to: SplitTarget, first: boolean) => {
            if (to.kind === 'account') {
                const h = held.find((x) => x.accountId === to.id);
                if (!h) throw new BadRequestException(`${runner.handle} doesn't hold that account.`);
                if (h.primary) throw new BadRequestException('The primary account gets what the shares leave. Pick other accounts.');
                if (first && goals.get(h.accountId)?.goal == null) throw new BadRequestException(`${h.account.name} needs a goal to be filled first.`);
            } else if (to.kind === 'rent') {
                if (rent?.id !== to.id) throw new BadRequestException(`That isn't the rent account of where ${runner.handle} lives.`);
            } else if (to.kind === 'share') {
                if (!shares.some((x) => x.id === to.id)) throw new BadRequestException(`That isn't a rent share ${runner.handle} has.`);
            } else if (!crews.some((c) => c.crewId === to.id)) throw new BadRequestException(`${runner.handle} isn't in that crew.`);
        };
        priority.forEach((to) => check(to, true));
        splits.forEach((s) => check(s.to, false));
        const place = (to: SplitTarget) => (to.kind === 'account' || to.kind === 'rent' ? { accountId: to.id } : to.kind === 'share' ? { crewAccountId: to.id } : { crewId: to.id });
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runnerId);
            await tx.paySplit.deleteMany({ where: { runnerId } });
            const rows = [
                ...priority.map((to, position) => ({ runnerId, kind: 'priority' as const, position, percent: null, ...place(to) })),
                ...splits.map((s, position) => ({ runnerId, kind: 'percent' as const, position, percent: s.percent, ...place(s.to) })),
            ];
            if (rows.length) await tx.paySplit.createMany({ data: rows });
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runnerId);
    }

    /**
     * Where gig pay can go in a runner's crews: each crew they're in as a whole (its income split
     * divides it; `room` is what its priority accounts still need, null if it fills none first),
     * and their rent shares (the crew's rent account, their part of the rent as the goal, their
     * share of it as the balance). And the same in the rent account of the place they live in.
     */
    private async splitTargets(db: Db, runnerId: string) {
        const members = await db.crewMember.findMany({ where: { runnerId }, select: { crewId: true, crew: { select: { name: true } } } });
        const crewIds = members.map((c) => c.crewId);
        const [rooms, states] = await Promise.all([Promise.all(crewIds.map((id) => this.contributeRoom(db, id))), this.rentShares(crewIds, db)]);
        const crews = members.map((m, i) => ({ crewId: m.crewId, name: m.crew.name, room: rooms[i] }));
        const shares = [...states.values()].flatMap((state) => {
            const share = state.shares.find((s) => s.runner.id === runnerId);
            const crew = members.find((m) => m.crewId === state.account.crewId)!;
            return share ? [{ ...state.account, crew: crew.crew, goal: share.due, balance: share.balance }] : [];
        });
        const account = (await rentAccountsOf(db, [runnerId])).get(runnerId);
        const rent = account ? { id: account.id, name: account.name, goal: (await this.monthParts([runnerId], db)).get(runnerId)?.home ?? 0, balance: (await rentHeld(db, account)).get(runnerId) ?? 0 } : null;
        return { crews, shares, rent };
    }

    /**
     * What the crew's income split does with money coming in: its priority accounts with what each
     * still needs for its goal (null: no goal, so it takes nothing), its percent accounts with
     * theirs (null: no goal, no limit), and the primary that gets the rest. Only open accounts that
     * aren't the primary. With `lock`, inside a transaction, the priority accounts are locked
     * first, so two payments at once can't both fill the same room.
     */
    private async incomePlan(db: Db, crewId: string, lock = false) {
        const rows = await db.crewIncomeSplit.findMany({ where: { crewId, account: { closedAt: null, primary: false } }, include: { account: true }, orderBy: [{ position: 'asc' }, { id: 'asc' }] });
        const primary = await this.crewAccount(db, crewId, null);
        const goals = await this.crewGoals(rows.map((r) => r.account), db);
        const sized = [];
        for (const r of rows) {
            if (lock) await this.lockCrewAccount(db as Tx, r.account.id);
            const goal = goals.get(r.account.id)?.goal ?? null;
            sized.push({ account: r.account, kind: r.kind, percent: r.percent ?? 0, room: goal == null ? null : goal - (await this.crewBalance(r.account.id, db)) });
        }
        return { primary, priority: sized.filter((r) => r.kind === 'priority'), percent: sized.filter((r) => r.kind === 'percent' && r.percent > 0) };
    }

    /** What the crew's income split's priority accounts still need to reach their goals; null if it fills none first. */
    async contributeRoom(db: Db, crewId: string): Promise<number | null> {
        const plan = await this.incomePlan(db, crewId);
        return plan.priority.length ? plan.priority.reduce((sum, p) => sum + Math.max(0, p.room ?? 0), 0) : null;
    }

    /**
     * Money coming in to a crew as a whole, divided by its income split: the priority accounts
     * filled to their goals in order, then percents of what's left (each up to its goal), and the
     * primary the rest. Into the rent account, it counts toward the rent share of the runner
     * whose money it is, if they have one there. Inside the caller's transaction. What went where.
     */
    async creditCrewIncome(tx: Tx, crewId: string, amount: number, by: { runnerId?: string | null; byName: string | null; byUserId?: string | null; note?: string | null }): Promise<{ account: { id: string; name: string }; amount: number }[]> {
        if (amount <= 0) return [];
        const plan = await this.incomePlan(tx, crewId, true);
        const split = splitGigPay(
            amount,
            plan.priority.map((p) => p.room),
            plan.percent.map((p) => ({ percent: p.percent, room: p.room })),
        );
        const parts: { account: { id: string; name: string }; amount: number }[] = [];
        const credit = async (account: CrewAccount, part: number) => {
            if (part <= 0) return;
            const share = by.runnerId && account.bills && !account.primary && (await this.shareIn(tx, account.id, by.runnerId)) ? by.runnerId : null;
            await this.creditCrew(tx, account, part, { note: by.note ?? null, runnerId: by.runnerId ?? null, byName: by.byName, byUserId: by.byUserId ?? null, shareRunnerId: share });
            const same = parts.find((p) => p.account.id === account.id);
            if (same) same.amount += part;
            else parts.push({ account: { id: account.id, name: account.name }, amount: part });
        };
        for (const [i, p] of plan.priority.entries()) await credit(p.account, split.priority[i]);
        for (const [i, p] of plan.percent.entries()) await credit(p.account, split.shares[i]);
        await credit(plan.primary, split.primary);
        return parts;
    }

    /** The lowest colour none of the runner's open accounts has (the first again if they've somehow used all 7). */
    private async freeColour(tx: Tx, runnerId: string): Promise<number> {
        const used = new Set((await tx.bankHolder.findMany({ where: { runnerId, account: { closedAt: null } }, select: { colour: true } })).map((h) => h.colour));
        return [0, 1, 2, 3, 4, 5, 6].find((c) => !used.has(c)) ?? 0;
    }

    /**
     * The goal each account saves to: what gig pay fills it to, and where its pay split share
     * stops. An account someone pays their living costs from aims at a month of them (theirs
     * added up, as the month start would charge them now, less rent paid out of a rent account), worked out when read, so it follows
     * where and how they live, discounts and crew perks. Its own goal comes back when it stops.
     */
    private async goals(accounts: { id: string; goal: number | null }[], db: Db = this.prisma): Promise<Map<string, { goal: number | null; bills: boolean }>> {
        const ids = accounts.map((a) => a.id);
        const payers = ids.length ? await db.bankHolder.findMany({ where: { accountId: { in: ids }, bills: true, account: { closedAt: null }, runner: { status: 'active' } }, include: { runner: true } }) : [];
        const [dues, rents] = await Promise.all([monthlyParts(db, this.discounts, payers.map((p) => p.runner)), rentAccountsOf(db, payers.map((p) => p.runnerId))]);
        // The rent of somewhere with a rent account comes out of that instead
        const due = (id: string) => (dues.get(id)?.rest ?? 0) + (rents.has(id) ? 0 : (dues.get(id)?.home ?? 0));
        const bills = new Map<string, number>();
        for (const p of payers) bills.set(p.accountId, (bills.get(p.accountId) ?? 0) + due(p.runnerId));
        return new Map(accounts.map((a) => [a.id, bills.has(a.id) ? { goal: bills.get(a.id)!, bills: true } : { goal: a.goal, bills: false }]));
    }

    /**
     * Takes one of the player's runners off a shared account. An account always has a holder, so
     * the only one closes it instead; and a runner keeps at least one account unless an admin
     * takes them out of banking.
     */
    async leave(user: Actor, accountId: string, runnerId: string): Promise<RunnerBankView> {
        await this.removeHolder(user, accountId, runnerId, runnerId);
        return this.forRunner(user, runnerId);
    }

    /** A holder takes another runner off an account they share. Same rules as leaving. */
    async remove(user: Actor, accountId: string, asRunnerId: string, runnerId: string): Promise<RunnerBankView> {
        await this.removeHolder(user, accountId, asRunnerId, runnerId);
        return this.forRunner(user, asRunnerId);
    }

    private async removeHolder(user: Actor, accountId: string, asRunnerId: string, runnerId: string) {
        const { account } = await this.holder(user, accountId, asRunnerId);
        const gone = account.holders.find((h) => h.runnerId === runnerId);
        if (!gone) throw new NotFoundException(`That runner doesn't hold ${account.name}.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runnerId);
            await this.lockAccount(tx, accountId);
            const others = await tx.bankHolder.count({ where: { accountId, runnerId: { not: runnerId } } });
            if (!others) throw new BadRequestException(`${gone.runner.handle} is the only one holding ${account.name}. Close it instead.`);
            if (!user.isAdmin) await this.notLast(tx, gone.runner, accountId);
            await tx.bankHolder.delete({ where: { accountId_runnerId: { accountId, runnerId } } });
            await tx.paySplit.deleteMany({ where: { runnerId, accountId } });
            await this.promote(tx, runnerId);
        });
        this.tell(account.holders.map((h) => h.runner.ownerId));
    }

    /**
     * Closes an account. Its history stays with its holders; it takes no more money. Players close
     * only an empty account nobody else holds, and never a runner's last one. Admins close any:
     * what's left in it is written off, and closing a runner's last account takes them out of banking.
     */
    async close(user: Actor, accountId: string, runnerId: string): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, runnerId);
        const borrowers = await this.prisma.$transaction(async (tx) => {
            for (const h of account.holders) await this.lockRunner(tx, h.runnerId);
            await this.lockAccount(tx, accountId);
            const balance = await this.balance(accountId, tx);
            if (!user.isAdmin) {
                if (account.holders.length > 1) throw new BadRequestException(`Others hold ${account.name} too. Leave it instead.`);
                if (balance) throw new BadRequestException(`${account.name} has ${eb(balance)}. Only an empty account can close.`);
                await this.notLast(tx, account.holders[0].runner, accountId);
            } else if (balance) {
                await tx.bankEntry.create({ data: { accountId, amount: -balance, kind: 'admin', note: 'Written off when the account closed', byName: user.name ?? 'Admin', byUserId: user.id } });
            }
            await tx.bankAccount.update({ where: { id: accountId }, data: { closedAt: new Date() } });
            await tx.bankInvite.deleteMany({ where: { accountId } });
            await tx.bankHolder.updateMany({ where: { accountId }, data: { primary: false, bills: false } });
            await tx.paySplit.deleteMany({ where: { accountId } });
            // It stops lending; what was still being asked for is off, and payment plans offered from it are taken back.
            // Loans and plans out are still paid back, to the lender's primary
            await tx.loanPool.updateMany({ where: { accountId }, data: { open: false } });
            const pending = await tx.loan.findMany({ where: { accountId, status: { in: ['requested', 'countered', 'offered'] } }, select: { id: true, status: true, borrower: { select: { ownerId: true } } } });
            await tx.loan.updateMany({ where: { id: { in: pending.filter((l) => l.status !== 'offered').map((l) => l.id) } }, data: { status: 'declined', decidedAt: new Date() } });
            await tx.loan.updateMany({ where: { id: { in: pending.filter((l) => l.status === 'offered').map((l) => l.id) } }, data: { status: 'cancelled', decidedAt: new Date() } });
            for (const h of account.holders) await this.promote(tx, h.runnerId);
            return pending.map((l) => l.borrower.ownerId);
        });
        this.tell([...account.holders.map((h) => h.runner.ownerId), ...borrowers]);
        return this.forRunner(user, runnerId);
    }

    /** A holder asks another active runner to share the account. Their player says yes or no. */
    async invite(user: Actor, accountId: string, asRunnerId: string, runnerId: string): Promise<RunnerBankView> {
        const { account, runner: by } = await this.holder(user, accountId, asRunnerId);
        const runner = await this.runner(runnerId);
        if (!runner.ownerId) throw new BadRequestException("NPC fixers don't bank.");
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        if (account.holders.some((h) => h.runnerId === runnerId)) throw new ConflictException(`${runner.handle} already holds ${account.name}.`);
        if (account.invites.some((i) => i.runnerId === runnerId)) throw new ConflictException(`${runner.handle} has been asked already.`);
        if (account.holders.length + account.invites.length >= MAX_HOLDERS) throw new BadRequestException(`An account can have ${MAX_HOLDERS} holders at most.`);
        await this.prisma.bankInvite.create({ data: { accountId, runnerId, invitedByRunnerId: by.id, invitedByName: by.handle } });
        this.tell([runner.ownerId, ...account.holders.map((h) => h.runner.ownerId)]);
        if (runner.ownerId !== user.id) {
            this.notify.fire('bank', [runner.ownerId], linked(voice.bankInvite(by.handle, account.name, runner.handle), 'Open on board', `${config.PUBLIC_URL}/runners/${runner.slug}/bank`));
        }
        return this.forRunner(user, asRunnerId);
    }

    /** Takes back an invite, as a holder. */
    async uninvite(user: Actor, accountId: string, asRunnerId: string, runnerId: string): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, asRunnerId);
        await this.prisma.bankInvite.deleteMany({ where: { accountId, runnerId } });
        this.tell([...account.invites.map((i) => i.runner.ownerId), ...account.holders.map((h) => h.runner.ownerId)]);
        return this.forRunner(user, asRunnerId);
    }

    /** The invited runner's player says yes (the runner holds it now) or no. */
    async answer(user: Actor, accountId: string, runnerId: string, accept: boolean): Promise<RunnerBankView> {
        const runner = await this.runner(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const invite = await this.prisma.bankInvite.findUnique({ where: { accountId_runnerId: { accountId, runnerId } }, include: { account: { include: ACCOUNT_INCLUDE } } });
        if (!invite || invite.account.closedAt) throw new NotFoundException('That invite is gone.');
        await this.prisma.$transaction(async (tx) => {
            await tx.bankInvite.delete({ where: { accountId_runnerId: { accountId, runnerId } } });
            if (!accept) return;
            if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
            await this.lockRunner(tx, runnerId);
            const open = await tx.bankHolder.count({ where: { runnerId, account: { closedAt: null } } });
            if (open >= MAX_ACCOUNTS) throw new BadRequestException(`A runner can hold ${MAX_ACCOUNTS} accounts at most.`);
            await tx.bankHolder.create({ data: { accountId, runnerId, primary: open === 0, colour: await this.freeColour(tx, runnerId) } });
        });
        this.tell([runner.ownerId, ...invite.account.holders.map((h) => h.runner.ownerId)]);
        return this.forRunner(user, runnerId);
    }

    /** Money from one of the runner's accounts into another of theirs, with an optional reference. */
    async move(user: Actor, runnerId: string, fromId: string, toId: string, amount: number, note: string): Promise<void> {
        if (fromId === toId) throw new BadRequestException('Pick two different accounts.');
        const { account: from, runner } = await this.holder(user, fromId, runnerId);
        const { account: to } = await this.holder(user, toId, runnerId);
        const who = { runnerId: runner.id, byName: atHandle(runner), byUserId: user.id };
        const ref = note ? `: ${note}` : '';
        await this.prisma.$transaction(async (tx) => {
            await this.debit(tx, fromId, amount, { kind: 'transferOut', note: `To ${to.name}${ref}`, ...who });
            await tx.bankEntry.create({ data: { accountId: toId, amount, kind: 'transferIn', note: `From ${from.name}${ref}`, ...who } });
        });
        this.tell([...from.holders, ...to.holders].map((h) => h.runner.ownerId));
    }

    /** Money out, and what for. Only what's in it. */
    async spend(user: Actor, accountId: string, input: SpendInput): Promise<RunnerBankView> {
        const { account, runner } = await this.holder(user, accountId, input.asRunnerId);
        await this.prisma.$transaction((tx) => this.debit(tx, accountId, input.amount, { kind: 'spend', note: input.note, runnerId: runner.id, byName: atHandle(runner), byUserId: user.id }));
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, input.asRunnerId);
    }

    /** Money the player adds themselves (something sold, a reward, money found), and where from. */
    async income(user: Actor, accountId: string, input: IncomeInput): Promise<RunnerBankView> {
        const { account, runner } = await this.holder(user, accountId, input.asRunnerId);
        await this.prisma.bankEntry.create({ data: { accountId, amount: input.amount, kind: 'income', note: `${INCOME_TYPES[input.type]}: ${input.note}`.slice(0, MAX_BANK_NOTE), runnerId: runner.id, byName: atHandle(runner), byUserId: user.id } });
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, input.asRunnerId);
    }

    /**
     * Money from one of the player's runners to another of theirs, into its primary account. No
     * chat between them (a player can't message themselves), so it's straight account to account.
     */
    async sendOwn(user: Actor, runnerId: string, accountId: string, toRunnerId: string, amount: number, note: string): Promise<void> {
        if (runnerId === toRunnerId) throw new BadRequestException('Pick another runner. Between their own accounts, transfer instead.');
        const { account: from, runner } = await this.holder(user, accountId, runnerId);
        const to = await this.runner(toRunnerId);
        if (!to.ownerId || to.ownerId !== runner.ownerId) throw new BadRequestException(`${to.handle} isn't another of your runners.`);
        if (to.status !== 'active') throw new BadRequestException(`${to.handle} is ${to.status}.`);
        const who = { runnerId: runner.id, byName: atHandle(runner), byUserId: user.id };
        const into = await this.prisma.$transaction(async (tx) => {
            const primary = await tx.bankHolder.findFirst({ where: { runnerId: to.id, primary: true, account: { closedAt: null } }, include: { account: true } });
            if (!primary) throw new BadRequestException(`${to.handle} doesn't bank yet. Open an account on their banking page first.`);
            await this.debit(tx, accountId, amount, { kind: 'transferOut', note: `To ${atHandle(to)}: ${note}`.slice(0, MAX_BANK_NOTE), ...who });
            await tx.bankEntry.create({ data: { accountId: primary.accountId, amount, kind: 'transferIn', note: `From ${atHandle(runner)}: ${note}`.slice(0, MAX_BANK_NOTE), ...who } });
            return primary.accountId;
        });
        const holders = await this.prisma.bankHolder.findMany({ where: { accountId: into }, select: { runner: { select: { ownerId: true } } } });
        this.tell([...from.holders, ...holders].map((h) => h.runner.ownerId));
    }

    /** Admins: money in or out, and why. Can't take it below nothing. */
    async adjust(user: Actor, accountId: string, input: AdjustInput, runnerId: string): Promise<RunnerBankView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const account = await this.account(accountId);
        if (account.closedAt) throw new BadRequestException(`${account.name} is closed.`);
        if (account.rentForId) throw new BadRequestException(`${account.name} is a rent account: change what's in one of their own accounts, and pay in from there.`);
        const entry: EntryFor = { kind: 'admin', note: input.note, byName: user.name ?? 'Admin', byUserId: user.id };
        await this.prisma.$transaction(async (tx) => {
            if (input.amount < 0) await this.debit(tx, accountId, -input.amount, entry);
            else await tx.bankEntry.create({ data: { accountId, amount: input.amount, ...entry } });
        });
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, runnerId);
    }

    // For other services, inside their own transactions

    /** One change to an account at a time. */
    async lockAccount(tx: Tx, accountId: string) {
        await lockAccount(tx, accountId);
    }

    /** Takes money out, if it's there. What's left. */
    async debit(tx: Tx, accountId: string, amount: number, entry: EntryFor): Promise<number> {
        await this.lockAccount(tx, accountId);
        const account = await tx.bankAccount.findUniqueOrThrow({ where: { id: accountId } });
        if (account.closedAt) throw new BadRequestException(`${account.name} is closed.`);
        const balance = await this.balance(accountId, tx);
        if (balance < amount) throw new BadRequestException(`${account.name} has ${eb(balance)}.`);
        await tx.bankEntry.create({ data: { accountId, amount: -amount, ...entry } });
        return balance - amount;
    }

    /** Puts money in the runner's primary account. The account, or null when they don't bank (nothing changes). */
    async depositPrimary(tx: Tx, runnerId: string, amount: number, entry: EntryFor): Promise<{ id: string; name: string } | null> {
        return depositPrimary(tx, runnerId, amount, entry);
    }

    /**
     * A runner's gig pay, in the transaction that finishes the gig (PaySplit, splitGigPay): their
     * priority accounts filled to their goals in order, then their percentage shares of what's
     * left (none past its goal), and the rest into their primary. Splits to accounts that went
     * (closed, left, or a crew they're not in now) stay in the primary. A goal only stops gig pay:
     * money moved in by hand can go past it. Null when they don't bank (nothing changes).
     */
    async depositGig(tx: Tx, runner: Pick<Runner, 'id' | 'handle' | 'slug'>, pay: number, entry: EntryFor): Promise<GigDeposit | null> {
        if (pay <= 0) return null;
        const primary = await tx.bankHolder.findFirst({ where: { runnerId: runner.id, primary: true, account: { closedAt: null } }, include: { account: true } });
        if (!primary) return null;
        const { crews: inCrews, shares: myShares, rent } = await this.splitTargets(tx, runner.id);
        const found = await tx.paySplit.findMany({
            where: {
                runnerId: runner.id,
                OR: [
                    { account: { closedAt: null, holders: { some: { runnerId: runner.id } } }, accountId: { not: primary.accountId } },
                    ...(rent ? [{ accountId: rent.id }] : []),
                    { crewAccountId: { in: myShares.map((t) => t.id) } },
                    { crewId: { in: inCrews.map((c) => c.crewId) } },
                ],
            },
            include: { account: true },
            orderBy: [{ position: 'asc' }, { id: 'asc' }],
        });
        // Rent shares they don't have now (or crews they've left) keep their part in the primary
        const rows = found.map((r) => ({ ...r, share: r.crewAccountId ? myShares.find((t) => t.id === r.crewAccountId)! : null, crew: r.crewId ? inCrews.find((c) => c.crewId === r.crewId)! : null }));
        const goals = await this.goals(rows.flatMap((r) => (r.account ? [r.account] : [])), tx);
        const sized = await Promise.all(
            rows.map(async (r) => {
                // To a crew as a whole: in priority, what its income split's priority accounts still need; as a percent, no limit
                if (r.crew) return { ...r, goal: r.kind === 'priority' ? r.crew.room : null, room: r.kind === 'priority' ? r.crew.room : null };
                // Their share in the rent account of where they live fills up to their part of the rent
                if (rent && r.accountId === rent.id) return { ...r, goal: rent.goal, room: rent.goal - rent.balance };
                const goal = r.account ? (goals.get(r.account.id)?.goal ?? null) : (r.share?.goal ?? null);
                const balance = goal == null ? 0 : r.account ? await this.balance(r.account.id, tx) : r.share!.balance;
                return { ...r, goal, room: goal == null ? null : goal - balance };
            }),
        );
        const first = sized.filter((r) => r.kind === 'priority');
        const shares = sized.filter((r) => r.kind === 'percent' && r.percent);
        const split = splitGigPay(
            pay,
            first.map((r) => r.room),
            shares.map((r) => ({ percent: r.percent!, room: r.room })),
        );
        const rest = pay - split.priority.reduce((sum, a) => sum + a, 0);
        const what = entry.note ?? 'Gig pay';
        const parts: string[] = [];
        const accountIds = [primary.accountId];
        const crews = new Set<string>();
        const credit = async (r: (typeof sized)[number], amount: number, own: string, crew: string) => {
            if (amount <= 0) return;
            if (r.account) {
                await tx.bankEntry.create({ data: { ...entry, accountId: r.account.id, amount, note: `${what} (${own})`, ...(r.account.id === rent?.id && { shareRunnerId: runner.id }) } });
                accountIds.push(r.account.id);
                parts.push(`${r.account.name} (${eb(amount)})`);
            } else if (r.share) {
                await this.creditCrew(tx, r.share, amount, { note: `${atHandle(runner)}'s ${crew}`, runnerId: runner.id, byName: atHandle(runner), shareRunnerId: runner.id });
                crews.add(r.share.crewId);
                parts.push(`${r.share.crew.name}: rent share (${eb(amount)})`);
            } else if (r.crew) {
                const into = await this.creditCrewIncome(tx, r.crew.crewId, amount, { note: `${atHandle(runner)}'s ${crew}`, runnerId: runner.id, byName: atHandle(runner) });
                crews.add(r.crew.crewId);
                parts.push(`${r.crew.name} (${eb(amount)}${into.length > 1 ? `: ${into.map((p) => `${p.account.name} ${eb(p.amount)}`).join(', ')}` : into.length ? ` to ${into[0].account.name}` : ''})`);
            }
        };
        for (const [i, r] of first.entries()) await credit(r, split.priority[i], `towards its ${eb(r.goal ?? 0)} goal`, `${entry.note ?? 'gig pay'}, towards the goal`);
        for (const [i, r] of shares.entries()) {
            const amount = split.shares[i];
            const plain = Math.floor((rest * r.percent!) / 100);
            const how = amount < plain ? ', up to its goal' : amount > plain ? ', with what full accounts left' : '';
            await credit(r, amount, `${r.percent}% of ${eb(rest)}${how}`, `${r.percent}% of ${entry.note ?? 'gig pay'}${how}`);
        }
        if (split.primary > 0) await tx.bankEntry.create({ data: { ...entry, accountId: primary.accountId, amount: split.primary } });
        const label = parts.length ? [`${primary.account.name} (${eb(split.primary)})`, ...parts].join(', ') : primary.account.name;
        return { label, accountIds, crewIds: [...crews] };
    }

    // Crews' accounts. Founders run them (HqService); the money itself is here.

    /** One change to a crew account at a time, so two can't both see enough in it. */
    async lockCrewAccount(tx: Tx, accountId: string) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`crew-account:${accountId}`}))`;
    }

    async crewBalance(accountId: string, db: Db = this.prisma): Promise<number> {
        return (await db.crewFundEntry.aggregate({ where: { accountId }, _sum: { amount: true } }))._sum.amount ?? 0;
    }

    /** Everything in a crew's accounts. */
    async crewTotal(crewId: string, db: Db = this.prisma): Promise<number> {
        return (await db.crewFundEntry.aggregate({ where: { crewId }, _sum: { amount: true } }))._sum.amount ?? 0;
    }

    /** Each crew's open accounts, primary first then oldest. A crew with none gets its first (crews from before accounts). */
    async crewAccountViews(crewIds: string[], db: Db = this.prisma): Promise<Map<string, CrewAccountView[]>> {
        if (!crewIds.length) return new Map();
        let rows = await db.crewAccount.findMany({ where: { crewId: { in: crewIds }, closedAt: null }, orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] });
        const missing = crewIds.filter((id) => !rows.some((r) => r.crewId === id));
        if (missing.length) {
            for (const crewId of missing) await this.firstCrewAccount(db, crewId);
            rows = await db.crewAccount.findMany({ where: { crewId: { in: crewIds }, closedAt: null }, orderBy: [{ primary: 'desc' }, { createdAt: 'asc' }, { id: 'asc' }] });
        }
        const sums = await db.crewFundEntry.groupBy({ by: ['accountId'], where: { accountId: { in: rows.map((r) => r.id) } }, _sum: { amount: true } });
        const balance = new Map(sums.map((s) => [s.accountId, s._sum.amount ?? 0]));
        const goals = await this.crewGoals(rows, db);
        const views = new Map<string, CrewAccountView[]>();
        for (const r of rows) {
            const goal = goals.get(r.id)!;
            views.set(r.crewId, [...(views.get(r.crewId) ?? []), { id: r.id, name: r.name, balance: balance.get(r.id) ?? 0, goal: goal.goal, goalFrom: goal.rent ? 'rent' : 'own', primary: r.primary, bills: r.bills, shown: r.shown, pinned: false, memberLimit: r.memberLimit, memberLeft: null }]);
        }
        return views;
    }

    /**
     * The goal each crew account saves to. The one the HQ's rent comes out of saves up to the rent
     * (after Rent Reduction and the admins' discount), unless it's also the primary, where money
     * sent to the crew lands. Its own goal comes back when it stops paying the rent, like a
     * runner's bills account.
     */
    private async crewGoals(rows: { id: string; crewId: string; goal: number | null; primary: boolean; bills: boolean }[], db: Db = this.prisma): Promise<Map<string, { goal: number | null; rent: boolean }>> {
        const payers = rows.filter((r) => r.bills && !r.primary);
        const crews = payers.length
            ? await db.crew.findMany({ where: { id: { in: [...new Set(payers.map((r) => r.crewId))] } }, select: { id: true, hqLiving: true, hqRent: true, hqBeds: true, hqOwned: true, hqOtherRent: true, improvements: { select: { key: true } } } })
            : [];
        const rent = new Map(crews.map((c) => [c.id, hqRent(c, c.improvements, this.discounts?.crewRent(c.id) ?? 0).due]));
        return new Map(rows.map((r) => {
            const due = r.bills && !r.primary ? (rent.get(r.crewId) ?? 0) : 0;
            return [r.id, due > 0 ? { goal: due, rent: true } : { goal: r.goal, rent: false }];
        }));
    }

    /**
     * Each crew's rent shares, for crews whose rent account isn't the primary (shares only apply
     * there): each share with its part of the rent now and what of the account is theirs, and
     * what's no one's. The money comes from one query, whatever the crews.
     */
    async rentShares(crewIds: string[], db: Db = this.prisma): Promise<Map<string, RentShareState>> {
        if (!crewIds.length) return new Map();
        const accounts = await db.crewAccount.findMany({
            where: { crewId: { in: crewIds }, closedAt: null, bills: true, primary: false },
            include: { shares: { include: { runner: true, offeredTo: true, residents: { select: { id: true } } }, orderBy: [{ position: 'asc' }, { createdAt: 'asc' }] } },
        });
        if (!accounts.length) return new Map();
        const [crews, sums] = await Promise.all([
            db.crew.findMany({ where: { id: { in: accounts.map((a) => a.crewId) } }, select: { id: true, hqLiving: true, hqRent: true, hqBeds: true, hqOwned: true, hqOtherRent: true, improvements: { select: { key: true } } } }),
            db.crewFundEntry.groupBy({ by: ['accountId', 'shareRunnerId'], where: { accountId: { in: accounts.map((a) => a.id) } }, _sum: { amount: true } }),
        ]);
        const states = new Map<string, RentShareState>();
        for (const a of accounts) {
            const crew = crews.find((c) => c.id === a.crewId);
            const rent = crew ? hqRent(crew, crew.improvements, this.discounts?.crewRent(crew.id) ?? 0).due : 0;
            const rules: RentShareRule[] = a.shares.map((s) => ({ id: s.id, mode: s.mode as RentShareMode, value: s.value }));
            const dues = shareDues(rent, rules);
            const mine = sums.filter((s) => s.accountId === a.id);
            const tagged = (runnerId: string | null) => (runnerId ? (mine.find((s) => s.shareRunnerId === runnerId)?._sum.amount ?? 0) : 0);
            const total = mine.reduce((sum, s) => sum + (s._sum.amount ?? 0), 0);
            const rows = a.shares.map((s) => ({
                id: s.id,
                room: s.room,
                runner: s.runner,
                resident: !!s.runnerId && s.residents.some((r) => r.id === s.runnerId),
                offeredTo: s.offeredTo,
                mode: s.mode as RentShareMode,
                value: s.value,
                due: dues.get(s.id) ?? 0,
                balance: tagged(s.runnerId),
            }));
            const shares = rows.filter((s): s is RentShareRow<Runner> => !!s.runner);
            const unassigned = total - shares.reduce((sum, s) => sum + s.balance, 0);
            states.set(a.crewId, { account: a, rent, shares, rows, unassigned, owed: rentOwed(shares.map((s) => s.balance), unassigned) });
        }
        return states;
    }

    /**
     * What of a rent account is one runner's share (null: the unassigned money, everything not in
     * a current share). Inside the account's lock, to check money going out of it.
     */
    async shareBalance(db: Db, accountId: string, runnerId: string | null): Promise<number> {
        if (runnerId) return (await db.crewFundEntry.aggregate({ where: { accountId, shareRunnerId: runnerId }, _sum: { amount: true } }))._sum.amount ?? 0;
        const holders = (await db.crewRentShare.findMany({ where: { crewAccountId: accountId, runnerId: { not: null } }, select: { runnerId: true } })).flatMap((s) => (s.runnerId ? [s.runnerId] : []));
        const [total, shared] = await Promise.all([
            this.crewBalance(accountId, db),
            holders.length ? db.crewFundEntry.aggregate({ where: { accountId, shareRunnerId: { in: holders } }, _sum: { amount: true } }).then((r) => r._sum.amount ?? 0) : 0,
        ]);
        return total - shared;
    }

    /** Whether money out of this crew account comes out of a rent share: it's the rent account (not the primary) and has shares. */
    async hasShares(db: Db, account: { id: string; bills: boolean; primary: boolean }): Promise<boolean> {
        if (!account.bills || account.primary) return false;
        return (await db.crewRentShare.count({ where: { crewAccountId: account.id } })) > 0;
    }

    /** The runner's share in this account, if it's their crew's rent account and they have one there. */
    async shareIn(db: Db, accountId: string, runnerId: string): Promise<boolean> {
        const share = await db.crewRentShare.findUnique({ where: { crewAccountId_runnerId: { crewAccountId: accountId, runnerId } }, include: { account: { select: { bills: true, primary: true, closedAt: true } } } });
        return !!share && share.account.bills && !share.account.primary && !share.account.closedAt;
    }

    /** What a player has taken out of each of these crew accounts in the last week (positive), for members' weekly limits. */
    async takenThisWeek(userId: string, accountIds: string[], now = Date.now(), db: Db = this.prisma): Promise<Map<string, number>> {
        if (!accountIds.length) return new Map();
        const rows = await db.crewFundEntry.groupBy({ by: ['accountId'], where: { accountId: { in: accountIds }, byUserId: userId, amount: { lt: 0 }, createdAt: { gte: new Date(now - MEMBER_LIMIT_WINDOW) } }, _sum: { amount: true } });
        return new Map(rows.map((r) => [r.accountId, -(r._sum.amount ?? 0)]));
    }

    /**
     * One of a crew's open accounts: the one picked (it has to be the crew's), or else its
     * primary or bills one. Falls back to its oldest, and makes its first if it has none.
     */
    async crewAccount(db: Db, crewId: string, picked: string | null | undefined, role: 'primary' | 'bills' = 'primary'): Promise<CrewAccount> {
        if (picked) {
            const account = await db.crewAccount.findFirst({ where: { id: picked, crewId, closedAt: null } });
            if (!account) throw new BadRequestException("That isn't one of the crew's open accounts.");
            return account;
        }
        return (
            (await db.crewAccount.findFirst({ where: { crewId, closedAt: null, ...(role === 'bills' ? { bills: true } : { primary: true }) } })) ??
            (await db.crewAccount.findFirst({ where: { crewId, closedAt: null }, orderBy: { createdAt: 'asc' } })) ??
            (await this.firstCrewAccount(db, crewId))
        );
    }

    private firstCrewAccount(db: Db, crewId: string) {
        return db.crewAccount.create({ data: { crewId, name: 'Crew fund', primary: true, bills: true } });
    }

    /** Money into a crew account. */
    async creditCrew(tx: Tx, account: CrewAccountRef, amount: number, entry: CrewEntryFor) {
        if (await tx.crewAccount.count({ where: { id: account.id, closedAt: { not: null } } })) throw new BadRequestException(`${account.name} is closed.`);
        await tx.crewFundEntry.create({ data: { crewId: account.crewId, accountId: account.id, amount, ...entry } });
    }

    /** Money out of a crew account, if it's there. What's left. */
    async debitCrew(tx: Tx, account: CrewAccountRef, amount: number, entry: CrewEntryFor): Promise<number> {
        await this.lockCrewAccount(tx, account.id);
        const balance = await this.crewBalance(account.id, tx);
        if (balance < amount) throw new BadRequestException(`${account.name} has ${eb(balance)}.`);
        await tx.crewFundEntry.create({ data: { crewId: account.crewId, accountId: account.id, amount: -amount, ...entry } });
        return balance - amount;
    }

    /** Tells every member's player that their crew's accounts changed on their bank pages. */
    async tellCrews(crewIds: string[], alsoUserIds: (string | null | undefined)[] = []) {
        const members = crewIds.length ? await this.prisma.crewMember.findMany({ where: { crewId: { in: crewIds } }, select: { runner: { select: { ownerId: true } } } }) : [];
        this.tell([...alsoUserIds, ...members.map((m) => m.runner.ownerId)]);
    }

    /**
     * Checks the player can pay from an account as this runner: the runner is theirs (any, for
     * admins) and holds it, and it's open. Null when the runner doesn't bank and no account was
     * picked (their money isn't tracked). A runner who banks has to pick one.
     */
    async payingFrom(user: Actor, runnerId: string, accountId: string | null | undefined, db: Db = this.prisma): Promise<{ id: string; name: string } | null> {
        if (!accountId) {
            if (await this.banks(runnerId, db)) throw new BadRequestException('Pick which account it comes out of.');
            return null;
        }
        const holder = await db.bankHolder.findUnique({ where: { accountId_runnerId: { accountId, runnerId } }, include: { account: true, runner: true } });
        if (!holder || holder.account.closedAt) throw new BadRequestException("That runner doesn't hold that account.");
        if (!user.isAdmin && holder.runner.ownerId !== user.id) throw new ForbiddenException();
        return { id: accountId, name: holder.account.name };
    }

    /** Tells the players of the runners on an account their bank pages changed. */
    tell(userIds: (string | null | undefined)[]) {
        const ids = [...new Set(userIds.filter((id): id is string => !!id))];
        if (ids.length) this.live.toUsers(ids, 'bank', {});
    }

    /** Tells the players of everyone holding these accounts that their bank pages changed. */
    async tellHolders(accountIds: string[], alsoUserIds: (string | null | undefined)[] = []) {
        const [holders, rents] = accountIds.length
            ? await Promise.all([this.prisma.bankHolder.findMany({ where: { accountId: { in: accountIds } }, select: { runner: { select: { ownerId: true } } } }), this.prisma.bankAccount.findMany({ where: { id: { in: accountIds }, rentForId: { not: null } }, select: { rentForId: true } })])
            : [[], []];
        this.tell([...alsoUserIds, ...holders.map((h) => h.runner.ownerId)]);
        for (const r of rents) await this.tellHome(r.rentForId!);
    }

    /** Tells the players of everyone living in a runner's home (and anyone who just left it) that its rent changed. */
    async tellHome(hostId: string, also: (string | null)[] = []) {
        const ids = [...(await residentsOf(this.prisma, hostId)), ...also.filter((x) => x !== null)];
        this.tell((await this.prisma.runner.findMany({ where: { id: { in: ids } }, select: { ownerId: true } })).map((r) => r.ownerId));
    }

    // Rent accounts (rent-account.ts)

    /** What each runner's next month comes to, their home's rent apart from the rest. */
    async monthParts(runnerIds: string[], db: Db = this.prisma): Promise<Map<string, MonthParts>> {
        return monthlyParts(db, this.discounts, await db.runner.findMany({ where: { id: { in: runnerIds } } }));
    }

    /** The rent on where a runner lives: whose share is what, and what's in its rent account for each. `colours`: ones their own accounts have. */
    private async homeRentView(runner: Runner, colours: number[]): Promise<HomeRentView | null> {
        const hostId = (await hostsOf(this.prisma, [runner.id])).get(runner.id);
        if (!hostId) return null;
        const ids = await residentsOf(this.prisma, hostId);
        const [rows, parts, account, owners, unpaid] = await Promise.all([
            this.prisma.runner.findMany({ where: { id: { in: ids } } }),
            this.monthParts(ids),
            this.prisma.bankAccount.findFirst({ where: { rentForId: hostId, closedAt: null } }),
            homeOwners(this.prisma, [hostId]),
            this.prisma.downtimeEntry.findMany({ where: { runnerId: { in: ids }, kind: 'monthly', billed: true, paidAt: null, rentPart: { gt: 0 } } }),
        ]);
        const held = account ? await rentHeld(this.prisma, account) : new Map<string, number>();
        const canManage = hostId === runner.id;
        const people = ids
            .map((id) => ({ runner: toCard(rows.find((r) => r.id === id)!), due: parts.get(id)?.home ?? 0, balance: held.get(id) ?? 0, owed: unpaid.filter((e) => e.runnerId === id).reduce((sum, e) => sum + owedOf(e).rent, 0) }))
            .filter((p) => account || canManage || p.runner.id === runner.id);
        const due = people.reduce((sum, p) => sum + p.due, 0);
        if (!account && !due) return null;
        const host = rows.find((r) => r.id === hostId)!;
        const zone = runner.ownerId ? (await zonesOf(this.prisma, [runner.ownerId])).get(runner.ownerId)! : 'UTC';
        return {
            host: toCard(host),
            canManage,
            place: livingFor(host.living, asCustom(host.customLiving))?.label ?? '',
            owned: owners.has(hostId),
            due,
            month: nextPeriod(periodAt(Date.now(), zone)),
            account: account && { id: account.id, name: account.name, balance: [...held.values()].reduce((sum, b) => sum + b, 0), colour: [0, 1, 2, 3, 4, 5, 6].find((c) => !colours.includes(c)) ?? 0 },
            people,
        };
    }

    /**
     * Opens the rent account of a runner's home: a new, empty one, or one of theirs turned into it.
     * Then what's in it is shared out between the people living there as they say, and nobody holds
     * it any more: money only leaves it for each one's share, or back to whoever it belongs to.
     */
    async openRent(user: Actor, hostId: string, input: RentAccountInput): Promise<RunnerBankView> {
        const { name, accountId, shares } = rentAccountInput.parse(input);
        const host = await this.runner(hostId);
        this.ownRunner(user, host);
        const taken = accountId ? (await this.holder(user, accountId, hostId)).account : null;
        const tell = await this.prisma.$transaction(async (tx) => {
            // Shares and rooms change under this lock too (SharingService)
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${hostId}::uuid FOR UPDATE`;
            if ((await hostsOf(tx, [hostId])).get(hostId) !== hostId) throw new BadRequestException(`${host.handle} has no place of their own to pay rent on.`);
            if (await tx.bankAccount.count({ where: { rentForId: hostId } })) throw new BadRequestException(`${host.handle}'s place has a rent account already.`);
            if (!(await this.banks(hostId, tx))) throw new BadRequestException(`${host.handle} needs a bank account first.`);
            if (!taken) {
                await tx.bankAccount.create({ data: { name, rentForId: hostId } });
                return [];
            }
            for (const h of [...taken.holders].sort((a, b) => a.runnerId.localeCompare(b.runnerId))) await this.lockRunner(tx, h.runnerId);
            await this.lockAccount(tx, taken.id);
            const holders = await tx.bankHolder.findMany({ where: { accountId: taken.id }, include: { runner: true } });
            for (const h of holders) await this.notLast(tx, h.runner, taken.id);
            const residents = new Set(await residentsOf(tx, hostId));
            // Someone living elsewhere would lose what's theirs in it
            const outside = holders.find((h) => !residents.has(h.runnerId));
            if (outside) throw new BadRequestException(`${outside.runner.handle} holds ${taken.name} too, and doesn't live there. Take them off it first, or open a new account.`);
            if (await tx.loan.count({ where: { accountId: taken.id, status: { in: ['requested', 'countered', 'offered', 'building', 'active'] } } })) throw new BadRequestException(`${taken.name} has loans or payment plans going. Settle those first, or open a new account.`);
            if (await tx.loanPool.count({ where: { accountId: taken.id, open: true } })) throw new BadRequestException(`${taken.name} lends money. Turn that off first, or open a new account.`);
            if (shares.some((s) => !residents.has(s.runnerId)) || new Set(shares.map((s) => s.runnerId)).size !== shares.length) throw new BadRequestException('Share it out between the people living there.');
            for (const s of shares) if (s.amount && !(await this.banks(s.runnerId, tx))) throw new BadRequestException("Someone it's shared out to has no bank account. Leave them at nothing.");
            const balance = await this.balance(taken.id, tx);
            const out = shares.reduce((sum, s) => sum + s.amount, 0);
            if (out !== balance) throw new BadRequestException(`${taken.name} has ${eb(balance)}, and that shares out ${eb(out)}.`);
            const who = { runnerId: hostId, byName: atHandle(host), byUserId: user.id };
            if (balance) {
                await tx.bankEntry.create({ data: { accountId: taken.id, amount: -balance, kind: 'transferOut', note: 'Shared out when it became the rent account', ...who } });
                for (const s of shares) if (s.amount) await tx.bankEntry.create({ data: { accountId: taken.id, amount: s.amount, kind: 'transferIn', note: 'Theirs when it became the rent account', ...who, shareRunnerId: s.runnerId } });
            }
            await tx.bankHolder.deleteMany({ where: { accountId: taken.id } });
            await tx.bankInvite.deleteMany({ where: { accountId: taken.id } });
            // Gig pay sent there still goes there, for the people living there: it's their share now
            await tx.paySplit.deleteMany({ where: { accountId: taken.id, runnerId: { notIn: [...residents] } } });
            for (const h of holders) await this.promote(tx, h.runnerId);
            await tx.bankAccount.update({ where: { id: taken.id }, data: { name, goal: null, rentForId: hostId } });
            return holders.map((h) => h.runner.ownerId);
        });
        this.tell(tell);
        await this.tellHome(hostId);
        return this.forRunner(user, hostId);
    }

    async renameRent(user: Actor, hostId: string, name: string): Promise<RunnerBankView> {
        const { id } = await this.rentAccountOf(user, hostId);
        await this.prisma.bankAccount.update({ where: { id }, data: { name } });
        await this.tellHome(hostId);
        return this.forRunner(user, hostId);
    }

    /** Closes their home's rent account. Everyone gets back what's theirs, and rent comes out of their own accounts again. */
    async closeRent(user: Actor, hostId: string): Promise<RunnerBankView> {
        await this.rentAccountOf(user, hostId);
        await this.prisma.$transaction((tx) => closeRentAccount(tx, hostId));
        await this.tellHome(hostId);
        return this.forRunner(user, hostId);
    }

    /** Into the rent account of where the runner lives. It counts toward their own share, or, from whoever has the place, anyone's living there. */
    async payRent(user: Actor, runnerId: string, { accountId, amount, forId }: PayRentInput, note = ''): Promise<RunnerBankView> {
        const { account: from, runner } = await this.holder(user, accountId, runnerId);
        const whose = forId ?? runnerId;
        const hostId = await this.prisma.$transaction(async (tx) => {
            const rent = (await rentAccountsOf(tx, [runnerId])).get(runnerId);
            if (!rent) throw new BadRequestException(`Where ${runner.handle} lives has no rent account.`);
            if (whose !== runnerId) {
                if (rent.rentForId !== runnerId) throw new BadRequestException('Only whoever has the place can pay in for someone else.');
                if (!(await residentsOf(tx, runnerId)).includes(whose)) throw new BadRequestException("They don't live there.");
                if (!(await this.banks(whose, tx))) throw new BadRequestException("They have no bank account, so their rent isn't paid through the bank.");
            }
            const other = whose === runnerId ? null : await tx.runner.findUniqueOrThrow({ where: { id: whose } });
            const who = { runnerId, byName: atHandle(runner), byUserId: user.id };
            const why = `${other ? ` for ${atHandle(other)}` : ''}${note ? `: ${note}` : ''}`;
            for (const id of [from.id, rent.id].sort()) await this.lockAccount(tx, id);
            // It could have closed while this waited
            if (!(await tx.bankAccount.count({ where: { id: rent.id, closedAt: null } }))) throw new BadRequestException(`${rent.name} is closed.`);
            await this.debit(tx, from.id, amount, { kind: 'transferOut', note: `To ${rent.name}${why}`.slice(0, MAX_BANK_NOTE), ...who });
            await tx.bankEntry.create({ data: { accountId: rent.id, amount, kind: 'transferIn', note: `Paid in${why}`.slice(0, MAX_BANK_NOTE), ...who, shareRunnerId: whose } });
            return rent.rentForId!;
        });
        this.tell(from.holders.map((h) => h.runner.ownerId));
        await this.tellHome(hostId);
        return this.forRunner(user, runnerId);
    }

    /** The runner's own money back out of the rent account of where they live, into an account of theirs. */
    async takeRent(user: Actor, runnerId: string, accountId: string, amount: number, note = ''): Promise<void> {
        const { account: to, runner } = await this.holder(user, accountId, runnerId);
        const hostId = await this.prisma.$transaction(async (tx) => {
            const rent = (await rentAccountsOf(tx, [runnerId])).get(runnerId);
            if (!rent) throw new BadRequestException(`Where ${runner.handle} lives has no rent account.`);
            const who = { runnerId, byName: atHandle(runner), byUserId: user.id };
            const ref = note ? `: ${note}` : '';
            await this.debitRent(tx, rent, runnerId, amount, { kind: 'transferOut', note: `To ${to.name}${ref}`, ...who });
            await tx.bankEntry.create({ data: { accountId: to.id, amount, kind: 'transferIn', note: `From ${rent.name}${ref}`, ...who } });
            return rent.rentForId!;
        });
        this.tell(to.holders.map((h) => h.runner.ownerId));
        await this.tellHome(hostId);
    }

    /** Takes money out of a rent account that's this runner's, if they have it there. */
    async debitRent(tx: Tx, account: { id: string; name: string; rentForId: string | null }, runnerId: string, amount: number, entry: EntryFor) {
        await this.lockAccount(tx, account.id);
        const mine = (await rentHeld(tx, account)).get(runnerId) ?? 0;
        if (mine < amount) throw new BadRequestException(`${eb(Math.max(0, mine))} of ${account.name} is theirs.`);
        await this.debit(tx, account.id, amount, { ...entry, shareRunnerId: runnerId });
    }

    /** The rent account of a runner's own home, for their player (or an admin) to change */
    private async rentAccountOf(user: Actor, hostId: string) {
        this.ownRunner(user, await this.runner(hostId));
        const account = await this.prisma.bankAccount.findFirst({ where: { rentForId: hostId, closedAt: null } });
        if (!account) throw new NotFoundException('That place has no rent account.');
        return account;
    }

    /** Money landed in someone's account from somewhere else: they hear, if they want to. */
    told(runner: Pick<Runner, 'ownerId' | 'handle' | 'slug'>, amount: number, account: string, from: string, note: string, by?: string) {
        if (!runner.ownerId || runner.ownerId === by) return;
        this.notify.fire('bank', [runner.ownerId], linked(voice.bankIn(runner.handle, eb(amount), account, from, note), 'Open on board', `${config.PUBLIC_URL}/runners/${runner.slug}/bank`));
    }

    // Inside

    /** The runner, if the player can see its bank: their own, or any for admins. */
    private async viewable(user: Actor, runnerId: string): Promise<Runner> {
        const runner = await this.runner(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new NotFoundException('No such runner.');
        return runner;
    }

    /** Players can't take a runner's last open account away from it: only admins take a runner out of banking. */
    private async notLast(tx: Tx, runner: Runner, accountId: string) {
        const others = await tx.bankHolder.count({ where: { runnerId: runner.id, accountId: { not: accountId }, account: { closedAt: null } } });
        if (!others) throw new BadRequestException(`That's ${runner.handle}'s only account. Only an admin can take a runner out of banking.`);
    }

    /** A runner whose primary account went: their oldest open one takes over. */
    private async promote(tx: Tx, runnerId: string) {
        if (await tx.bankHolder.findFirst({ where: { runnerId, primary: true, account: { closedAt: null } } })) return;
        const next = await tx.bankHolder.findFirst({ where: { runnerId, account: { closedAt: null } }, orderBy: { addedAt: 'asc' } });
        if (next) await tx.bankHolder.update({ where: { accountId_runnerId: { accountId: next.accountId, runnerId } }, data: { primary: true } });
    }

    /** One change to a runner's set of accounts at a time, so the primary and the count stay right. */
    private async lockRunner(tx: Tx, runnerId: string) {
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`bank-runner:${runnerId}`}))`;
    }

    /** The account, held by this runner of the player's (any holder, for admins), with the runner active. */
    private async holder(user: Actor, accountId: string, runnerId: string, { closedOk = false } = {}): Promise<{ account: AccountRow; runner: Runner }> {
        const account = await this.account(accountId);
        const holder = account.holders.find((h) => h.runnerId === runnerId);
        if (!holder) throw new NotFoundException('No such account.');
        if (!user.isAdmin && holder.runner.ownerId !== user.id) throw new NotFoundException('No such account.');
        if (account.closedAt && !closedOk) throw new BadRequestException(`${account.name} is closed.`);
        if (holder.runner.status !== 'active' && !user.isAdmin) throw new BadRequestException(`${holder.runner.handle} is ${holder.runner.status}.`);
        return { account, runner: holder.runner };
    }

    private ownRunner(user: Actor, runner: Runner) {
        if (!runner.ownerId) throw new BadRequestException("NPC fixers don't bank.");
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
    }

    private async account(id: string): Promise<AccountRow> {
        const account = await this.prisma.bankAccount.findUnique({ where: { id }, include: ACCOUNT_INCLUDE });
        if (!account) throw new NotFoundException('No such account.');
        return account;
    }

    private async runner(id: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id } });
        if (!runner) throw new NotFoundException('No such runner.');
        return runner;
    }
}
