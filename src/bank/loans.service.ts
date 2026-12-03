import { BadRequestException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { zonesOf } from '../auth/zones';
import { Cron } from '@nestjs/schedule';
import { Prisma, type Runner } from '@prisma/client';
import { Client } from 'discord.js';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { type Tone, voice } from '../discord/voice';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { DEFAULT_TZ, periodAt } from '../shared/downtime';
import { reminderKey, reminderStage, standing } from '../shared/loans';
import type { LoanCounterInput, LoanPoolInput, LoanPoolView, LoanRepayInput, LoanRequestInput, LoanView, Me, RunnerCard, RunnerLoansView } from '../shared/schemas';
import { BankService, eb } from './bank.service';

type Actor = Pick<Me, 'id' | 'isAdmin'> & { name?: string };

const LOAN_INCLUDE = {
    account: { include: { holders: { include: { runner: true }, orderBy: { addedAt: 'asc' } }, pool: true } },
    borrower: true,
    entries: { orderBy: { createdAt: 'asc' } },
} as const satisfies Prisma.LoanInclude;
type LoanRow = Prisma.LoanGetPayload<{ include: typeof LOAN_INCLUDE }>;

const card = (r: Runner): RunnerCard => ({
    id: r.id,
    slug: r.slug,
    handle: r.handle,
    role: r.role,
    extraRoles: stringList(r.extraRoles),
    ranks: rankMap(r.roleRanks),
    imageId: r.imageId,
    tagline: r.tagline,
    ownerId: r.ownerId,
    status: r.status,
});
const n = (name: string) => `**${name.replace(/\*/g, '')}**`;
const owedOf = (loan: Pick<LoanRow, 'entries'>) => loan.entries.reduce((sum, e) => sum + e.amount, 0);
const termsText = (t: { fee: number; interest: number; interestStyle: string; termMonths: number; repayment: string }) =>
    `${t.fee ? `${t.fee}% up front, ` : ''}${t.interest}% a month${t.interest ? (t.interestStyle === 'simple' ? ' (simple)' : ' (compounding)') : ''}, ${t.termMonths} month${t.termMonths === 1 ? '' : 's'}, ${t.repayment === 'monthly' ? 'paid back monthly' : 'all due at the end'}`;
/** The interest a month adds: on everything owed when it compounds, on what's left of the loan itself when it's simple (payments clear fees and interest first). */
export const monthlyInterest = (loan: { amount: number; interest: number; interestStyle: string }, owed: number) =>
    Math.round(((loan.interestStyle === 'simple' ? Math.min(loan.amount, owed) : owed) * loan.interest) / 100);

/**
 * Loans between runners. An account lends (its pool, with its holders' terms); a runner asks it
 * for a loan, and its holders approve it (the money moves), send it back with new terms for the
 * borrower to say yes or no to, or decline it. Loans up to the pool's no-asking limit go through
 * on their own when the money's there. Borrowers pay back by hand, from any of their accounts.
 * Interest goes on at noon on the 1st, on the borrower's clock, compounding; reminders go a week
 * before each payment and on the day, and both sides hear when one's late. Every step is a Discord
 * DM and a DEADLINE message, naming the characters.
 */
@Injectable()
export class LoansService {
    private readonly logger = new Logger(LoansService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        private readonly notify: NotifyService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() @Inject(Client) private readonly client?: Client,
    ) {}

    // Reading

    /** The runner's loans, either side, and the accounts they could borrow from. Their player and admins. */
    async forRunner(user: Actor, runnerId: string, now = Date.now()): Promise<RunnerLoansView> {
        const runner = await this.mine(user, runnerId);
        const rows = await this.prisma.loan.findMany({
            where: { OR: [{ borrowerId: runnerId }, { account: { holders: { some: { runnerId } } } }] },
            include: LOAN_INCLUDE,
            orderBy: { createdAt: 'desc' },
        });
        const zones = await zonesOf(this.prisma, rows.map((l) => l.borrower.ownerId));
        const pools = await this.prisma.loanPool.findMany({
            where: { open: true, account: { closedAt: null, holders: { none: { runnerId } } } },
            include: { account: { include: { holders: { include: { runner: true }, orderBy: { addedAt: 'asc' } } } } },
        });
        const balances = await Promise.all(pools.map((p) => this.bank.balance(p.accountId)));
        return {
            loans: rows.map((l) => this.view(l, l.borrowerId === runnerId ? 'borrower' : 'lender', zones.get(l.borrower.ownerId ?? '') ?? DEFAULT_TZ, now)),
            pools: runner.status !== 'active' ? [] : pools.map((p, i): LoanPoolView => ({
                accountId: p.accountId,
                name: p.account.name,
                holders: p.account.holders.map((h) => card(h.runner)),
                fee: p.fee,
                interest: p.interest,
                interestStyle: p.interestStyle,
                termMonths: p.termMonths,
                repayment: p.repayment,
                max: p.max,
                autoMax: p.autoMax,
                note: p.note,
                available: Math.max(0, Math.min(p.max, balances[i])),
            })),
        };
    }

    // Lending

    /** Sets an account lending, with its terms, or (null) stops it. Stopping declines what's still being asked for. A holder's player. */
    async setPool(user: Actor, accountId: string, runnerId: string, pool: LoanPoolInput | null): Promise<void> {
        const holder = await this.prisma.bankHolder.findUnique({ where: { accountId_runnerId: { accountId, runnerId } }, include: { runner: true, account: true } });
        if (!holder || holder.account.closedAt) throw new NotFoundException('No such account.');
        if (!user.isAdmin && holder.runner.ownerId !== user.id) throw new ForbiddenException();
        const declined = await this.prisma.$transaction(async (tx) => {
            if (pool) {
                await tx.loanPool.upsert({ where: { accountId }, create: { accountId, ...pool, open: true }, update: { ...pool, open: true } });
                return [];
            }
            await tx.loanPool.updateMany({ where: { accountId }, data: { open: false } });
            const pending = await tx.loan.findMany({ where: { accountId, status: { in: ['requested', 'countered'] } }, include: LOAN_INCLUDE });
            await tx.loan.updateMany({ where: { id: { in: pending.map((l) => l.id) } }, data: { status: 'declined', decidedAt: new Date() } });
            return pending;
        });
        for (const l of declined) this.tell(l, 'borrower', `${n(holder.account.name)} stopped lending, so ${n(l.borrower.handle)}'s request for ${eb(l.amount)} is off.`, 'quiet', user.id);
        await this.refresh(accountId);
    }

    // Borrowing

    /**
     * One of the player's runners asks an account for a loan, on its terms. Up to the pool's
     * no-asking limit it goes through now, if the account has the money; otherwise its holders answer.
     */
    async request(user: Actor, input: LoanRequestInput): Promise<{ status: 'active' | 'requested' }> {
        const borrower = await this.mine(user, input.runnerId);
        if (borrower.status !== 'active') throw new BadRequestException(`${borrower.handle} is ${borrower.status}.`);
        if (!(await this.prisma.bankHolder.count({ where: { runnerId: borrower.id, primary: true, account: { closedAt: null } } }))) throw new BadRequestException(`${borrower.handle} needs a bank account to borrow.`);
        const pool = await this.prisma.loanPool.findUnique({ where: { accountId: input.accountId }, include: { account: { include: { holders: true } } } });
        if (!pool || !pool.open || pool.account.closedAt) throw new NotFoundException("That account isn't lending.");
        if (pool.account.holders.some((h) => h.runnerId === borrower.id)) throw new BadRequestException(`${borrower.handle} holds ${pool.account.name}: move the money instead.`);
        if (input.amount > pool.max) throw new BadRequestException(`${pool.account.name} lends ${eb(pool.max)} at most.`);
        let loan: LoanRow;
        try {
            loan = await this.prisma.loan.create({
                data: { accountId: pool.accountId, borrowerId: borrower.id, amount: input.amount, fee: pool.fee, interest: pool.interest, interestStyle: pool.interestStyle, termMonths: pool.termMonths, repayment: pool.repayment, note: input.note },
                include: LOAN_INCLUDE,
            });
        } catch (err) {
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new BadRequestException(`${borrower.handle} has already asked ${pool.account.name}. Wait for an answer, or take it back.`);
            throw err;
        }
        if (pool.autoMax !== null && input.amount <= pool.autoMax) {
            const lender = pool.account.holders[0]?.runnerId ?? null;
            try {
                await this.prisma.$transaction((tx) => this.fund(tx, loan.id, ['requested'], lender, user));
                const done = await this.loan(loan.id);
                this.tell(done, 'borrower', `${eb(done.amount)} loan for ${n(borrower.handle)} from ${n(done.account.name)}: through without asking. ${termsText(done)}.`, 'good', user.id);
                this.tell(done, 'lender', `${n(borrower.handle)} borrowed ${eb(done.amount)} from ${n(done.account.name)}, under the no-asking limit.${done.note ? ` For: ${done.note}` : ''}`, 'info', user.id);
                await this.refresh(done.accountId, [user.id]);
                return { status: 'active' };
            } catch (err) {
                // Not enough in it: it waits for an answer like any other
                if (!(err instanceof BadRequestException)) throw err;
            }
        }
        this.tell(loan, 'lender', `${n(borrower.handle)} asks ${n(loan.account.name)} for a ${eb(loan.amount)} loan${loan.note ? `: ${loan.note}` : ''}. ${termsText(loan)}. Approve it, send new terms or decline on the board.`, 'act', user.id);
        await this.refresh(loan.accountId, [user.id]);
        return { status: 'requested' };
    }

    /** A holder of the lending account says yes: the money moves now. */
    async approve(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        const lender = await this.lenderOf(user, loan, runnerId);
        if (loan.status !== 'requested') throw new BadRequestException(this.gone(loan));
        await this.prisma.$transaction((tx) => this.fund(tx, loan.id, ['requested'], lender.id, user));
        this.tell(loan, 'borrower', `Loan approved for ${n(loan.borrower.handle)}: ${eb(loan.amount)} from ${n(loan.account.name)}, in their primary account. ${termsText(loan)}.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** A holder sends it back with new terms; the borrower says yes or no. */
    async counter(user: Actor, loanId: string, input: LoanCounterInput): Promise<void> {
        const loan = await this.loan(loanId);
        const lender = await this.lenderOf(user, loan, input.runnerId);
        if (loan.status !== 'requested' && loan.status !== 'countered') throw new BadRequestException(this.gone(loan));
        const { count } = await this.prisma.loan.updateMany({
            where: { id: loan.id, status: loan.status },
            data: { status: 'countered', amount: input.amount, fee: input.fee, interest: input.interest, interestStyle: input.interestStyle, termMonths: input.termMonths, repayment: input.repayment, counterNote: input.note || null, lenderRunnerId: lender.id },
        });
        if (!count) throw new BadRequestException('Someone else answered it first.');
        this.tell(loan, 'borrower', `${n(loan.account.name)} sent back new terms for ${n(loan.borrower.handle)}'s loan: ${eb(input.amount)}, ${termsText(input)}.${input.note ? ` "${input.note}"` : ''} Say yes or no on the board.`, 'act', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** The borrower says yes to the lender's new terms: the money moves now. */
    async accept(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        this.borrowerOf(user, loan, runnerId);
        if (loan.status !== 'countered') throw new BadRequestException(this.gone(loan));
        await this.prisma.$transaction((tx) => this.fund(tx, loan.id, ['countered'], loan.lenderRunnerId, user));
        this.tell(loan, 'lender', `${n(loan.borrower.handle)} took ${n(loan.account.name)}'s terms: ${eb(loan.amount)} lent, ${termsText(loan)}.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** No to a loan being asked for: the lender to a request, the borrower to new terms. The borrower taking their own request back cancels it. */
    async decline(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        if (loan.status !== 'requested' && loan.status !== 'countered') throw new BadRequestException(this.gone(loan));
        const borrowing = runnerId === loan.borrowerId;
        if (borrowing) this.borrowerOf(user, loan, runnerId);
        else await this.lenderOf(user, loan, runnerId);
        const status = borrowing && loan.status === 'requested' ? 'cancelled' : 'declined';
        const { count } = await this.prisma.loan.updateMany({ where: { id: loan.id, status: loan.status }, data: { status, decidedAt: new Date() } });
        if (!count) throw new BadRequestException('Someone else answered it first.');
        if (borrowing) {
            this.tell(loan, 'lender', status === 'cancelled' ? `${n(loan.borrower.handle)} took back their request to ${n(loan.account.name)}.` : `${n(loan.borrower.handle)} said no to ${n(loan.account.name)}'s terms.`, 'quiet', user.id);
        } else {
            this.tell(loan, 'borrower', `${n(loan.account.name)} declined ${n(loan.borrower.handle)}'s request for ${eb(loan.amount)}.`, 'bad', user.id);
        }
        await this.refresh(loan.accountId, [user.id]);
    }

    /**
     * The borrower pays some back from one of their accounts: into the lending account, or the
     * lender's primary if it's closed since. Paying it all off closes the loan.
     */
    async repay(user: Actor, loanId: string, input: LoanRepayInput): Promise<void> {
        const loan = await this.loan(loanId);
        this.borrowerOf(user, loan, input.runnerId);
        if (loan.status !== 'active') throw new BadRequestException(this.gone(loan));
        const from = await this.bank.payingFrom(user, loan.borrowerId, input.accountId);
        if (!from) throw new BadRequestException('Pick which account it comes out of.');
        const { owed, to } = await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id }, include: { entries: true, account: true } });
            if (now.status !== 'active') throw new BadRequestException(this.gone(now));
            const owed = owedOf(now);
            if (input.amount > owed) throw new BadRequestException(`${loan.borrower.handle} owes ${eb(owed)}.`);
            const who = { runnerId: loan.borrowerId, byName: loan.borrower.handle, byUserId: user.id };
            await this.bank.debit(tx, from.id, input.amount, { kind: 'repayment', note: `Paying back ${now.account.name}'s loan`, ...who });
            let to: string | null = null;
            if (!now.account.closedAt) {
                await tx.bankEntry.create({ data: { accountId: now.accountId, amount: input.amount, kind: 'repayment', note: `${loan.borrower.handle} paying back their loan`, ...who } });
                to = now.account.name;
            } else {
                // Closed since: to the primary of the holder who agreed it, as long as they still bank
                to = now.lenderRunnerId ? ((await this.bank.depositPrimary(tx, now.lenderRunnerId, input.amount, { kind: 'repayment', note: `${loan.borrower.handle} paying back ${now.account.name}'s loan`, ...who }))?.name ?? null) : null;
                if (!to) throw new BadRequestException(`${now.account.name} is closed and whoever lent from it doesn't bank any more, so there's nowhere to pay it back to. The lender can forgive it, or ask an admin.`);
            }
            await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'repayment', amount: -input.amount, accountId: from.id, byUserId: user.id } });
            if (input.amount === owed) await tx.loan.update({ where: { id: loan.id }, data: { status: 'repaid' } });
            return { owed: owed - input.amount, to };
        });
        this.tell(
            loan,
            'lender',
            owed ? `${n(loan.borrower.handle)} paid ${eb(input.amount)} back to ${n(to ?? loan.account.name)}. ${eb(owed)} still owed.` : `${n(loan.borrower.handle)} paid off ${n(loan.account.name)}'s loan: ${eb(input.amount)}, nothing left owed.`,
            'good',
            user.id,
        );
        await this.refresh(loan.accountId, [user.id], [from.id]);
    }

    /** A holder of the lending account lets the borrower off what's left. */
    async forgive(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        await this.lenderOf(user, loan, runnerId);
        if (loan.status !== 'active') throw new BadRequestException(this.gone(loan));
        const left = await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id }, include: { entries: true } });
            if (now.status !== 'active') throw new BadRequestException(this.gone(now));
            const owed = owedOf(now);
            if (owed > 0) await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'forgiven', amount: -owed, byUserId: user.id } });
            await tx.loan.update({ where: { id: loan.id }, data: { status: 'forgiven' } });
            return owed;
        });
        this.tell(loan, 'borrower', `${n(loan.account.name)} let ${n(loan.borrower.handle)} off the rest of their loan: ${eb(left)} forgiven.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    // Each month and each due date

    /** Interest at noon on the 1st and reminders around due dates, on borrowers' clocks, so it's checked often. Waits for Discord. */
    @Cron('*/5 * * * *')
    async tick() {
        if (this.client && !this.client.isReady()) return;
        try {
            await this.run();
        } catch (err) {
            this.logger.error(`Loans check failed: ${err}`);
        }
    }

    /**
     * Each active loan: interest once its borrower's month turns over (a percent of what's owed,
     * rounded, so it compounds; none while they're retired or dead), then the next payment's
     * reminder if one's due: a week before and on the day to the borrower, late to both sides.
     * Each goes once, and after a gap only the latest.
     */
    async run(now = Date.now()) {
        const loans = await this.prisma.loan.findMany({ where: { status: 'active' }, include: LOAN_INCLUDE });
        const zones = await zonesOf(this.prisma, loans.map((l) => l.borrower.ownerId));
        for (const loan of loans) {
            const tz = zones.get(loan.borrower.ownerId ?? '') ?? DEFAULT_TZ;
            const period = periodAt(now, tz);
            if (loan.interestFor && period > loan.interestFor) {
                await this.prisma.$transaction(async (tx) => {
                    const { count } = await tx.loan.updateMany({ where: { id: loan.id, status: 'active', interestFor: loan.interestFor }, data: { interestFor: period } });
                    if (!count || !loan.interest || loan.borrower.status !== 'active') return;
                    const { _sum } = await tx.loanEntry.aggregate({ where: { loanId: loan.id }, _sum: { amount: true } });
                    const add = monthlyInterest(loan, _sum.amount ?? 0);
                    if (add > 0) await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'interest', amount: add, period } });
                });
            }
            const fresh = await this.loan(loan.id);
            if (fresh.status !== 'active' || !fresh.startedAt) continue;
            const { next } = standing(this.facts(fresh, tz), now);
            const stage = reminderStage(next, now);
            if (!next || !stage) continue;
            const key = reminderKey(next.n, stage);
            if (fresh.reminded && key <= fresh.reminded) continue;
            const { count } = await this.prisma.loan.updateMany({ where: { id: fresh.id, reminded: fresh.reminded }, data: { reminded: key } });
            if (!count) continue;
            const payment = `${eb(next.amount)} on ${n(fresh.account.name)}'s loan to ${n(fresh.borrower.handle)}`;
            if (stage === 'week') this.tell(fresh, 'borrower', `A payment of ${payment} is due in a week. Pay it from the bank page.`, 'info');
            else if (stage === 'day') this.tell(fresh, 'borrower', `A payment of ${payment} is due today. Pay it from the bank page.`, 'act');
            else this.tell(fresh, 'both', `Late: a payment of ${payment} was due and hasn't been paid.`, 'bad');
        }
    }

    // Inside

    /**
     * Moves the money for a loan being agreed to, in the caller's transaction: out of the lending
     * account (only what's there; one at a time, so two approvals can't both take it) into the
     * borrower's primary, and the loan starts.
     */
    private async fund(tx: Tx, loanId: string, from: ('requested' | 'countered')[], lenderRunnerId: string | null, user: Actor) {
        await this.lockLoan(tx, loanId);
        const loan = await tx.loan.findUniqueOrThrow({ where: { id: loanId }, include: { account: true, borrower: true } });
        if (!from.includes(loan.status as 'requested' | 'countered')) throw new BadRequestException(this.gone(loan));
        const lender = lenderRunnerId ? await tx.runner.findUnique({ where: { id: lenderRunnerId } }) : null;
        await this.bank.debit(tx, loan.accountId, loan.amount, { kind: 'loan', note: `Loan to ${loan.borrower.handle}${loan.note ? `: ${loan.note}` : ''}`, runnerId: lender?.id ?? null, byName: lender?.handle ?? user.name ?? null, byUserId: user.id });
        const banked = await this.bank.depositPrimary(tx, loan.borrowerId, loan.amount, { kind: 'loan', note: `Loan from ${loan.account.name}`, runnerId: loan.borrowerId, byName: lender?.handle ?? null, byUserId: user.id });
        if (!banked) throw new BadRequestException(`${loan.borrower.handle} needs a bank account to borrow.`);
        await tx.loanEntry.create({ data: { loanId, kind: 'principal', amount: loan.amount, byUserId: user.id } });
        // The fee is owed on top from the start
        const fee = Math.round((loan.amount * loan.fee) / 100);
        if (fee > 0) await tx.loanEntry.create({ data: { loanId, kind: 'fee', amount: fee, byUserId: user.id } });
        const tz = (await zonesOf(tx, [loan.borrower.ownerId])).get(loan.borrower.ownerId ?? '') ?? DEFAULT_TZ;
        const now = Date.now();
        await tx.loan.update({ where: { id: loanId }, data: { status: 'active', startedAt: new Date(now), decidedAt: new Date(now), lenderRunnerId, interestFor: periodAt(now, tz) } });
    }

    private facts(loan: LoanRow, tz: string) {
        return {
            amount: loan.amount,
            termMonths: loan.termMonths,
            repayment: loan.repayment,
            startedAt: loan.startedAt?.getTime() ?? 0,
            tz,
            // The fee falls due like interest added the moment it started: with the first payment, or at the end
            interest: loan.entries.filter((e) => e.kind === 'interest' || e.kind === 'fee').map((e) => ({ amount: e.amount, at: e.createdAt.getTime() })),
            repaid: -loan.entries.filter((e) => e.kind === 'repayment').reduce((sum, e) => sum + e.amount, 0),
            owed: owedOf(loan),
        };
    }

    private view(loan: LoanRow, side: 'borrower' | 'lender', tz: string, now: number): LoanView {
        const facts = this.facts(loan, tz);
        const st = loan.status === 'active' && loan.startedAt ? standing(facts, now) : { dueDates: loan.startedAt ? standing({ ...facts, owed: 0 }, now).dueDates : [], next: null, overdue: false };
        return {
            id: loan.id,
            status: loan.status,
            side,
            account: { id: loan.accountId, name: loan.account.name, holders: loan.account.holders.map((h) => card(h.runner)) },
            borrower: card(loan.borrower),
            amount: loan.amount,
            fee: loan.fee,
            interest: loan.interest,
            interestStyle: loan.interestStyle,
            termMonths: loan.termMonths,
            repayment: loan.repayment,
            note: loan.note,
            counterNote: loan.counterNote,
            owed: facts.owed,
            repaid: facts.repaid,
            startedAt: loan.startedAt?.getTime() ?? null,
            createdAt: loan.createdAt.getTime(),
            dueDates: st.dueDates,
            next: st.next,
            overdue: st.overdue,
            turn: loan.status === 'requested' ? 'lender' : loan.status === 'countered' ? 'borrower' : null,
            entries: loan.entries.map((e) => ({ kind: e.kind, amount: e.amount, at: e.createdAt.getTime() })),
        };
    }

    /**
     * A DM and a DEADLINE message to one side or both: the borrower's player, and the players of
     * the lending account's active holders. Each links to their own runner's bank page.
     */
    private tell(loan: LoanRow, to: 'borrower' | 'lender' | 'both', text: string, tone: Tone, by?: string) {
        const targets = new Map<string, string>();
        if (to !== 'lender' && loan.borrower.ownerId) targets.set(loan.borrower.ownerId, loan.borrower.slug);
        if (to !== 'borrower') for (const h of loan.account.holders) if (h.runner.ownerId && h.runner.status === 'active' && !targets.has(h.runner.ownerId)) targets.set(h.runner.ownerId, h.runner.slug);
        // Nobody hears about what they did themselves
        if (by) targets.delete(by);
        for (const [userId, slug] of targets) {
            this.notify.fire('loans', [userId], linked(voice.loan(text, tone), 'Open on board', `${config.PUBLIC_URL}/runners/${slug}/bank`));
            void this.chats?.system(userId, text).catch((err) => this.logger.warn(`Couldn't send a loan notice: ${err}`));
        }
    }

    /** Tells the bank pages of everyone on the lending account, the borrower, and any other accounts it touched. */
    private async refresh(accountId: string, alsoUserIds: string[] = [], alsoAccounts: string[] = []) {
        const loans = await this.prisma.loan.findMany({ where: { accountId }, select: { borrower: { select: { ownerId: true } } } });
        await this.bank.tellHolders([accountId, ...alsoAccounts], [...alsoUserIds, ...loans.map((l) => l.borrower.ownerId)]);
    }

    private async loan(id: string): Promise<LoanRow> {
        const loan = await this.prisma.loan.findUnique({ where: { id }, include: LOAN_INCLUDE });
        if (!loan) throw new NotFoundException('No such loan.');
        return loan;
    }

    private async lockLoan(tx: Tx, id: string) {
        await tx.$queryRaw`SELECT id FROM loans WHERE id = ${id}::uuid FOR UPDATE`;
    }

    /** One of the player's runners (any, for admins). */
    private async mine(user: Actor, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || (!user.isAdmin && runner.ownerId !== user.id)) throw new NotFoundException('No such runner.');
        return runner;
    }

    /** The acting runner holds the lending account, and is the player's. */
    private async lenderOf(user: Actor, loan: LoanRow, runnerId: string): Promise<Runner> {
        const holder = loan.account.holders.find((h) => h.runnerId === runnerId);
        if (!holder || (!user.isAdmin && holder.runner.ownerId !== user.id)) throw new ForbiddenException(`Only ${loan.account.name}'s holders answer for it.`);
        return holder.runner;
    }

    /** The acting runner is the borrower, and is the player's. */
    private borrowerOf(user: Actor, loan: LoanRow, runnerId: string) {
        if (runnerId !== loan.borrowerId || (!user.isAdmin && loan.borrower.ownerId !== user.id)) throw new ForbiddenException(`Only ${loan.borrower.handle}'s player answers for them.`);
    }

    private gone(loan: { status: string }) {
        return `That loan is ${loan.status} now.`;
    }
}
