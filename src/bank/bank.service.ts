import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { type BankEntryKind, Prisma, type Runner } from '@prisma/client';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { LiveService } from '../live/live.service';
import { stringList } from '../prisma/json';
import { type Db, PrismaService } from '../prisma/prisma.service';
import {
    type AdjustInput,
    type BankAccountChoice,
    type BankAccountView,
    type FixerTakings,
    MAX_ACCOUNTS,
    MAX_HOLDERS,
    type Me,
    type OpenAccountInput,
    type OwedBill,
    type RunnerCard,
    type RunnerBankView,
    type SpendInput,
} from '../shared/schemas';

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
}

/** Entries shown per account */
const HISTORY = 50;
/** Things spent on before, suggested in the spend box */
const SPENT_ON = 30;

/** A runner as cards show them. The same as gigs.service's toCard, kept here so this file doesn't import the gigs (which import chats, which import this). */
const toCard = (r: Runner): RunnerCard => ({
    id: r.id,
    slug: r.slug,
    handle: r.handle,
    role: r.role,
    extraRoles: stringList(r.extraRoles),
    imageId: r.imageId,
    tagline: r.tagline,
    ownerId: r.ownerId,
    status: r.status,
});

export const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/**
 * Months of living costs a runner who banks hasn't paid, oldest first: the month start's primary
 * account didn't cover them. A skipped month owes nothing.
 */
export async function owedBills(db: Db, runnerId: string): Promise<OwedBill[]> {
    const rows = await db.downtimeEntry.findMany({ where: { runnerId, kind: 'monthly', billed: true, paidAt: null, rent: { gt: 0 } }, orderBy: { month: 'asc' } });
    return rows.map((r) => ({ month: r.month, amount: r.rent ?? 0 }));
}

const ACCOUNT_INCLUDE = {
    holders: { include: { runner: true }, orderBy: { addedAt: 'asc' } },
    invites: { include: { runner: true }, orderBy: { createdAt: 'asc' } },
} as const satisfies Prisma.BankAccountInclude;
type AccountRow = Prisma.BankAccountGetPayload<{ include: typeof ACCOUNT_INCLUDE }>;

/**
 * Runners' bank accounts. Optional: a runner is in once it holds an account, and nothing about
 * money changes on its profile otherwise. An account can be shared, and every holder has the
 * same say. Each runner has one primary account, where gig pay and money sent to them goes.
 * Money only comes in as the opening balance, gig pay, money sent in a chat, out of a crew
 * fund, or an admin's correction. Balances are the sum of the entries, and every change that
 * takes money out locks the account first, so two can't both see enough in it.
 */
@Injectable()
export class BankService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly live: LiveService,
        private readonly notify: NotifyService,
    ) {}

    // Reading

    /** A runner's accounts, invites and crew funds. Their player and admins. */
    async forRunner(user: Actor, runnerId: string): Promise<RunnerBankView> {
        const runner = await this.runner(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new NotFoundException('No such runner.');
        const [held, invites, crews, owed] = await Promise.all([
            this.prisma.bankHolder.findMany({ where: { runnerId }, include: { account: { include: ACCOUNT_INCLUDE } }, orderBy: { addedAt: 'asc' } }),
            this.prisma.bankInvite.findMany({ where: { runnerId, account: { closedAt: null } }, include: { account: { include: ACCOUNT_INCLUDE } }, orderBy: { createdAt: 'asc' } }),
            this.prisma.crewMember.findMany({ where: { runnerId }, include: { crew: { select: { id: true, slug: true, name: true } } } }),
            owedBills(this.prisma, runnerId),
        ]);
        const accountIds = held.map((h) => h.accountId);
        const [balances, entries, spent, funds] = await Promise.all([
            this.balances(accountIds),
            accountIds.length
                ? this.prisma.$queryRaw<{ id: string; account_id: string; amount: number; kind: BankEntryKind; note: string | null; by_name: string | null; created_at: Date }[]>`
                    SELECT id, account_id, amount, kind, note, by_name, created_at FROM (
                        SELECT *, row_number() OVER (PARTITION BY account_id ORDER BY created_at DESC, id DESC) AS n
                        FROM bank_entries WHERE account_id = ANY(${accountIds}::uuid[])
                    ) e WHERE n <= ${HISTORY} ORDER BY created_at DESC, id DESC`
                : [],
            accountIds.length
                ? this.prisma.$queryRaw<{ account_id: string; note: string }[]>`
                    SELECT account_id, note FROM (
                        SELECT account_id, note, max(created_at) AS at FROM bank_entries
                        WHERE account_id = ANY(${accountIds}::uuid[]) AND kind = 'spend' AND note IS NOT NULL
                        GROUP BY account_id, note
                    ) s ORDER BY at DESC`
                : [],
            crews.length ? this.prisma.crewFundEntry.groupBy({ by: ['crewId'], where: { crewId: { in: crews.map((c) => c.crewId) } }, _sum: { amount: true } }) : [],
        ]);
        const fundBy = new Map(funds.map((f) => [f.crewId, f._sum.amount ?? 0]));
        const accounts: BankAccountView[] = held
            .sort((a, b) => Number(!!a.account.closedAt) - Number(!!b.account.closedAt) || Number(b.primary) - Number(a.primary) || a.addedAt.getTime() - b.addedAt.getTime())
            .map((h) => ({
                id: h.accountId,
                name: h.account.name,
                balance: balances.get(h.accountId) ?? 0,
                closed: !!h.account.closedAt,
                primary: h.primary,
                holders: h.account.holders.map((x) => toCard(x.runner)),
                invited: h.account.invites.map((i) => toCard(i.runner)),
                entries: entries.filter((e) => e.account_id === h.accountId).map((e) => ({ id: e.id, amount: e.amount, kind: e.kind, note: e.note, by: e.by_name, at: e.created_at.getTime() })),
                spentOn: spent.filter((s) => s.account_id === h.accountId).slice(0, SPENT_ON).map((s) => s.note),
            }));
        return {
            runner: toCard(runner),
            accounts,
            invites: invites.map((i) => ({ accountId: i.accountId, name: i.account.name, by: i.invitedByName, holders: i.account.holders.map((x) => toCard(x.runner)), at: i.createdAt.getTime() })),
            crewFunds: crews.map((c) => ({ crewId: c.crew.id, slug: c.crew.slug, name: c.crew.name, balance: fundBy.get(c.crewId) ?? 0 })).sort((a, b) => a.name.localeCompare(b.name)),
            owed,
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

    /** Opens an account for one of the player's active runners, with what's in it to start. The runner's first is their primary. */
    async open(user: Actor, input: OpenAccountInput): Promise<RunnerBankView> {
        const runner = await this.runner(input.runnerId);
        this.ownRunner(user, runner);
        await this.prisma.$transaction(async (tx) => {
            await this.lockRunner(tx, runner.id);
            const open = await tx.bankHolder.count({ where: { runnerId: runner.id, account: { closedAt: null } } });
            if (open >= MAX_ACCOUNTS) throw new BadRequestException(`A runner can hold ${MAX_ACCOUNTS} accounts at most.`);
            const account = await tx.bankAccount.create({ data: { name: input.name, holders: { create: { runnerId: runner.id, primary: open === 0 } } } });
            await tx.bankEntry.create({ data: { accountId: account.id, amount: input.opening, kind: 'opening', runnerId: runner.id, byName: runner.handle, byUserId: user.id } });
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
            await tx.bankHolder.updateMany({ where: { runnerId, primary: true }, data: { primary: false } });
            await tx.bankHolder.update({ where: { accountId_runnerId: { accountId, runnerId } }, data: { primary: true } });
        });
        this.tell([runner.ownerId]);
        return this.forRunner(user, runnerId);
    }

    /**
     * Takes one of the player's runners off a shared account. The last holder can't leave money
     * behind: they spend or send it, then close the account (leaving an empty one closes it).
     */
    async leave(user: Actor, accountId: string, runnerId: string): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, runnerId, { closedOk: true });
        await this.prisma.$transaction(async (tx) => {
            await this.lockAccount(tx, accountId);
            const others = await tx.bankHolder.count({ where: { accountId, runnerId: { not: runnerId } } });
            if (!others && !account.closedAt) {
                const balance = await this.balance(accountId, tx);
                if (balance) throw new BadRequestException(`${account.name} still has ${eb(balance)}, and nobody else holds it. Spend or send it first.`);
                await tx.bankAccount.update({ where: { id: accountId }, data: { closedAt: new Date() } });
            }
            await tx.bankHolder.delete({ where: { accountId_runnerId: { accountId, runnerId } } });
            await this.promote(tx, runnerId);
        });
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, runnerId);
    }

    /** Closes an empty account. Its history stays with its holders; it takes no more money. */
    async close(user: Actor, accountId: string, runnerId: string): Promise<RunnerBankView> {
        const { account } = await this.holder(user, accountId, runnerId);
        await this.prisma.$transaction(async (tx) => {
            await this.lockAccount(tx, accountId);
            const balance = await this.balance(accountId, tx);
            if (balance) throw new BadRequestException(`${account.name} has ${eb(balance)}. Only an empty account can close.`);
            await tx.bankAccount.update({ where: { id: accountId }, data: { closedAt: new Date() } });
            await tx.bankInvite.deleteMany({ where: { accountId } });
            await tx.bankHolder.updateMany({ where: { accountId }, data: { primary: false } });
            for (const h of account.holders) await this.promote(tx, h.runnerId);
        });
        this.tell(account.holders.map((h) => h.runner.ownerId));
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
            await tx.bankHolder.create({ data: { accountId, runnerId, primary: open === 0 } });
        });
        this.tell([runner.ownerId, ...invite.account.holders.map((h) => h.runner.ownerId)]);
        return this.forRunner(user, runnerId);
    }

    /** Money out, and what for. Only what's in it. */
    async spend(user: Actor, accountId: string, input: SpendInput): Promise<RunnerBankView> {
        const { account, runner } = await this.holder(user, accountId, input.asRunnerId);
        await this.prisma.$transaction((tx) => this.debit(tx, accountId, input.amount, { kind: 'spend', note: input.note, runnerId: runner.id, byName: runner.handle, byUserId: user.id }));
        this.tell(account.holders.map((h) => h.runner.ownerId));
        return this.forRunner(user, input.asRunnerId);
    }

    /** Admins: money in or out, and why. Can't take it below nothing. */
    async adjust(user: Actor, accountId: string, input: AdjustInput, runnerId: string): Promise<RunnerBankView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const account = await this.account(accountId);
        if (account.closedAt) throw new BadRequestException(`${account.name} is closed.`);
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
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`bank:${accountId}`}))`;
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
        if (amount <= 0) return null;
        const primary = await tx.bankHolder.findFirst({ where: { runnerId, primary: true, account: { closedAt: null } }, include: { account: true } });
        if (!primary) return null;
        await tx.bankEntry.create({ data: { accountId: primary.accountId, amount, ...entry } });
        return { id: primary.accountId, name: primary.account.name };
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
        const holders = accountIds.length ? await this.prisma.bankHolder.findMany({ where: { accountId: { in: accountIds } }, select: { runner: { select: { ownerId: true } } } }) : [];
        this.tell([...alsoUserIds, ...holders.map((h) => h.runner.ownerId)]);
    }

    /** Money landed in someone's account from somewhere else: they hear, if they want to. */
    told(runner: Pick<Runner, 'ownerId' | 'handle' | 'slug'>, amount: number, account: string, from: string, note: string, by?: string) {
        if (!runner.ownerId || runner.ownerId === by) return;
        this.notify.fire('bank', [runner.ownerId], linked(voice.bankIn(runner.handle, eb(amount), account, from, note), 'Open on board', `${config.PUBLIC_URL}/runners/${runner.slug}/bank`));
    }

    // Inside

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
