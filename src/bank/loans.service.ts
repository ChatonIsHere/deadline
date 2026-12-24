import { atHandle } from '../shared/slug';
import { BadRequestException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { zonesOf } from '../auth/zones';
import { Cron } from '@nestjs/schedule';
import { Prisma, type Runner } from '@prisma/client';
import { Client } from 'discord.js';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { type Tone, voice } from '../discord/voice';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { DEFAULT_TZ } from '../shared/downtime';
import { reminderKey, reminderStage, standing, weeksPassed } from '../shared/loans';
import type { DepositRefundInput, LoanAcceptInput, LoanCounterInput, LoanTerms, LoanPoolInput, LoanPoolView, LoanRepayInput, LoanRequestInput, LoanTowardsInput, LoanView, Me, NoticeTone, PlanAcceptInput, PlanCallOffInput, PlanOfferInput, RunnerLoansView } from '../shared/schemas';
import { BankService, toCard } from './bank.service';
import { eb } from '../shared/money';

type Actor = Pick<Me, 'id' | 'isAdmin'> & { name?: string };

const NEW_TERMS = 'The lender just changed the terms. Read them again before you say yes.';
const sameTerms = (a: LoanTerms, b: LoanTerms) => (['amount', 'fee', 'interest', 'interestStyle', 'termWeeks', 'repayment'] as const).every((k) => a[k] === b[k]);

const LOAN_INCLUDE = {
    account: { include: { holders: { include: { runner: true }, orderBy: { addedAt: 'asc' } }, pool: true } },
    borrower: true,
    entries: { orderBy: { createdAt: 'asc' } },
} as const satisfies Prisma.LoanInclude;
type LoanRow = Prisma.LoanGetPayload<{ include: typeof LOAN_INCLUDE }>;

/** The most a loan can grow to. Interest on one nobody pays stops there, short of what the database can hold. */
export const MAX_OWED = 2_000_000_000;

const n = (name: string) => `**${name.replace(/\*/g, '')}**`;
/** A loan notice's colour in chats: waiting on you and news cyan, good green, bad red, the rest yellow. */
const NOTICE_TONE: Record<Tone, NoticeTone> = { act: 'cyan', info: 'cyan', good: 'green', bad: 'red', quiet: 'yellow' };
const owedOf = (loan: Pick<LoanRow, 'entries'>) => loan.entries.reduce((sum, e) => sum + e.amount, 0);
/** A plan's fee is a week's interest owed from the start (the seller ticks it), so it says so. */
const termsText = (t: { kind?: string; fee: number; interest: number; interestStyle: string; termWeeks: number; repayment: string }) =>
    `${t.fee ? (t.kind === 'plan' ? 'interest from the start, ' : `${t.fee}% up front, `) : ''}${t.interest}% a week${t.interest ? (t.interestStyle === 'simple' ? ' (simple)' : ' (compounding)') : ''}, ${t.termWeeks} week${t.termWeeks === 1 ? '' : 's'}, ${t.repayment === 'weekly' ? 'paid back weekly' : 'all due at the end'}`;
/** What a loan lends, or a plan leaves to pay after its deposit */
const financed = (loan: { amount: number; deposit: number }) => loan.amount - loan.deposit;
const planText = (p: { kind?: string; amount: number; deposit: number; onDelivery: boolean; fee: number; interest: number; interestStyle: string; termWeeks: number; repayment: string }) =>
    `${eb(p.amount)}${p.deposit ? ` (${eb(p.deposit)} down)` : ''}, ${termsText(p)}${p.onDelivery ? ', starting once delivered' : ''}`;
/** The interest a week adds: on everything owed when it compounds, on what's left of the loan itself when it's simple (payments clear fees and interest first). */
export const weeklyInterest = (loan: { amount: number; interest: number; interestStyle: string }, owed: number) =>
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

    /** Every loan and plan being paid off, from the borrower's side, for the admins' Bills page (BillsService checks who's asking). */
    async active(now = Date.now()): Promise<{ loan: LoanView; ownerId: string | null }[]> {
        const rows = await this.prisma.loan.findMany({ where: { status: 'active' }, include: LOAN_INCLUDE, orderBy: { createdAt: 'desc' } });
        const zones = await zonesOf(this.prisma, rows.map((l) => l.borrower.ownerId));
        return rows.map((l) => ({ loan: this.view(l, 'borrower', zones.get(l.borrower.ownerId ?? '') ?? DEFAULT_TZ, now), ownerId: l.borrower.ownerId }));
    }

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
                holders: p.account.holders.map((h) => toCard(h.runner)),
                fee: p.fee,
                interest: p.interest,
                interestStyle: p.interestStyle,
                termWeeks: p.termWeeks,
                repayment: p.repayment,
                max: p.max,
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
            // Not one agreed to since: its money has moved
            const off: LoanRow[] = [];
            for (const l of pending) {
                const { count } = await tx.loan.updateMany({ where: { id: l.id, status: { in: ['requested', 'countered'] } }, data: { status: 'declined', decidedAt: new Date() } });
                if (count) off.push(l);
            }
            return off;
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
                data: { accountId: pool.accountId, borrowerId: borrower.id, amount: input.amount, fee: pool.fee, interest: pool.interest, interestStyle: pool.interestStyle, termWeeks: pool.termWeeks, repayment: pool.repayment, note: input.note },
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
        // No terms the borrower couldn't take: what's offered has to be in the account
        const balance = await this.bank.balance(loan.accountId);
        if (input.amount > balance) throw new BadRequestException(`${loan.account.name} has ${eb(balance)}: top it up or offer less.`);
        const { count } = await this.prisma.loan.updateMany({
            where: { id: loan.id, status: loan.status },
            data: { status: 'countered', amount: input.amount, fee: input.fee, interest: input.interest, interestStyle: input.interestStyle, termWeeks: input.termWeeks, repayment: input.repayment, counterNote: input.note || null, lenderRunnerId: lender.id },
        });
        if (!count) throw new BadRequestException('Someone else answered it first.');
        this.tell(loan, 'borrower', `${n(loan.account.name)} sent back new terms for ${n(loan.borrower.handle)}'s loan: ${eb(input.amount)}, ${termsText(input)}.${input.note ? ` "${input.note}"` : ''} Say yes or no on the board.`, 'act', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** The borrower says yes to the lender's new terms: the money moves now. */
    async accept(user: Actor, loanId: string, { runnerId, terms }: LoanAcceptInput): Promise<void> {
        const loan = await this.loan(loanId);
        this.borrowerOf(user, loan, runnerId);
        if (loan.status !== 'countered') throw new BadRequestException(this.gone(loan));
        if (terms && !sameTerms(terms, loan)) throw new BadRequestException(NEW_TERMS);
        // The account has run short since the terms were sent: the lender hears, the borrower doesn't see its balance
        if ((await this.bank.balance(loan.accountId)) < loan.amount) {
            this.tell(loan, 'lender', `${n(loan.borrower.handle)} tried to take ${n(loan.account.name)}'s terms for ${eb(loan.amount)}, but there isn't that much in it. Top it up, or send new terms.`, 'act', user.id);
            throw new BadRequestException(`${loan.account.name} doesn't have that much in it right now. They've been told.`);
        }
        await this.prisma.$transaction((tx) => this.fund(tx, loan.id, ['countered'], loan.lenderRunnerId, user, loan));
        this.tell(loan, 'lender', `${n(loan.borrower.handle)} took ${n(loan.account.name)}'s terms: ${eb(loan.amount)} lent, ${termsText(loan)}.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /**
     * No to a loan being asked for: the lender to a request, the borrower to new terms. The borrower
     * taking their own request back cancels it. A plan offered: the buyer declines it, or the seller
     * takes it back (cancelled).
     */
    async decline(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        if (loan.status !== 'requested' && loan.status !== 'countered' && loan.status !== 'offered') throw new BadRequestException(this.gone(loan));
        const borrowing = runnerId === loan.borrowerId;
        if (borrowing) this.borrowerOf(user, loan, runnerId);
        else await this.lenderOf(user, loan, runnerId);
        const status = loan.status === 'offered' ? (borrowing ? 'declined' : 'cancelled') : borrowing && loan.status === 'requested' ? 'cancelled' : 'declined';
        const { count } = await this.prisma.loan.updateMany({ where: { id: loan.id, status: loan.status }, data: { status, decidedAt: new Date() } });
        if (!count) throw new BadRequestException('Someone else answered it first.');
        if (loan.kind === 'plan') {
            if (borrowing) this.tell(loan, 'lender', `${n(loan.borrower.handle)} declined the payment plan for "${loan.note}".`, 'quiet', user.id);
            else this.tell(loan, 'borrower', `The payment plan offered to ${n(loan.borrower.handle)} for "${loan.note}" was taken back.`, 'quiet', user.id);
        } else if (borrowing) {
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
            const who = { runnerId: loan.borrowerId, byName: atHandle(loan.borrower), byUserId: user.id };
            await this.bank.debit(tx, from.id, input.amount, { kind: 'repayment', note: now.kind === 'plan' ? `Payment plan: ${now.note}` : `Paying back ${now.account.name}'s loan`, ...who });
            let to: string | null = null;
            if (!now.account.closedAt) {
                await tx.bankEntry.create({ data: { accountId: now.accountId, amount: input.amount, kind: 'repayment', note: now.kind === 'plan' ? `${loan.borrower.handle}'s payment plan: ${now.note}` : `${loan.borrower.handle} paying back their loan`, ...who } });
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

    /**
     * The lender counts money the borrower sent them in a chat as a payment (as much of it as is
     * still owed). It landed in the lender's primary; if the loan's account is another, it moves
     * there, as a payment would have gone. Once per transfer.
     */
    async towards(user: Actor, loanId: string, input: LoanTowardsInput): Promise<void> {
        const loan = await this.loan(loanId);
        const lender = await this.lenderOf(user, loan, input.runnerId);
        if (loan.status !== 'active') throw new BadRequestException(this.gone(loan));
        const transfer = await this.prisma.bankTransfer.findUnique({ where: { id: input.transferId } });
        if (!transfer || transfer.toRunnerId !== lender.id || transfer.fromRunnerId !== loan.borrowerId) throw new BadRequestException(`That isn't money ${loan.borrower.handle} sent ${lender.handle}.`);
        if (!transfer.toAccountId) throw new BadRequestException("That money didn't go into an account.");
        if (transfer.loanId) throw new BadRequestException("It's counted as a payment already.");
        const { paid, owed } = await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id }, include: { entries: true, account: true } });
            if (now.status !== 'active') throw new BadRequestException(this.gone(now));
            const { count } = await tx.bankTransfer.updateMany({ where: { id: transfer.id, loanId: null }, data: { loanId: loan.id } });
            if (!count) throw new BadRequestException("It's counted as a payment already.");
            const owed = owedOf(now);
            const paid = Math.min(transfer.amount, owed);
            // Into the loan's account, as a payment would have gone (a closed one's payments go to a holder's primary anyway)
            if (transfer.toAccountId !== now.accountId && !now.account.closedAt) {
                // They were a holder when it landed. They have to be one still for it to move on
                if (!(await tx.bankHolder.count({ where: { accountId: transfer.toAccountId!, runnerId: lender.id } }))) throw new BadRequestException(`${lender.handle} doesn't hold the account that money went into any more.`);
                const who = { runnerId: lender.id, byName: atHandle(lender), byUserId: user.id };
                await this.bank.debit(tx, transfer.toAccountId!, paid, { kind: 'repayment', note: `${loan.borrower.handle}'s payment, sent in a chat, to ${now.account.name}`, ...who });
                await tx.bankEntry.create({ data: { accountId: now.accountId, amount: paid, kind: 'repayment', note: now.kind === 'plan' ? `${loan.borrower.handle}'s payment plan: ${now.note}` : `${loan.borrower.handle} paying back their loan`, ...who } });
            }
            await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'repayment', amount: -paid, accountId: transfer.fromAccountId, byUserId: user.id } });
            if (paid === owed) await tx.loan.update({ where: { id: loan.id }, data: { status: 'repaid' } });
            return { paid, owed: owed - paid };
        });
        const what = loan.kind === 'plan' ? `the payment plan for "${loan.note}"` : `${n(loan.account.name)}'s loan`;
        this.tell(loan, 'borrower', `${n(lender.handle)} counted ${eb(paid)} of what ${n(loan.borrower.handle)} sent as a payment on ${what}. ${owed ? `${eb(owed)} still owed.` : 'Nothing left owed.'}`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id], [transfer.toAccountId]);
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

    // Payment plans

    /**
     * A seller offers a buyer a payment plan: paying for something over time, into an account the
     * seller holds. Nothing moves until the buyer agrees, and then only the deposit.
     */
    async offerPlan(user: Actor, input: PlanOfferInput): Promise<void> {
        const holder = await this.prisma.bankHolder.findUnique({ where: { accountId_runnerId: { accountId: input.accountId, runnerId: input.runnerId } }, include: { runner: true, account: { include: { holders: true } } } });
        if (!holder || holder.account.closedAt) throw new NotFoundException('No such account.');
        if (!user.isAdmin && holder.runner.ownerId !== user.id) throw new ForbiddenException();
        if (holder.runner.status !== 'active') throw new BadRequestException(`${holder.runner.handle} is ${holder.runner.status}.`);
        const buyer = await this.prisma.runner.findUnique({ where: { id: input.buyerId } });
        if (!buyer || buyer.status !== 'active') throw new BadRequestException('Pick an active runner to sell to.');
        if (holder.account.holders.some((h) => h.runnerId === buyer.id)) throw new BadRequestException(`${buyer.handle} holds ${holder.account.name} too.`);
        if (!(await this.bank.banks(buyer.id))) throw new BadRequestException(`${buyer.handle} needs a bank account to pay on a plan.`);
        const loan = await this.prisma.loan.create({
            data: {
                kind: 'plan',
                status: 'offered',
                accountId: input.accountId,
                borrowerId: buyer.id,
                lenderRunnerId: holder.runnerId,
                amount: input.amount,
                deposit: input.deposit,
                fee: input.fee,
                interest: input.interest,
                interestStyle: input.interestStyle,
                termWeeks: input.termWeeks,
                repayment: input.repayment,
                onDelivery: input.onDelivery,
                note: input.note,
            },
            include: LOAN_INCLUDE,
        });
        this.tell(loan, 'borrower', `${n(holder.runner.handle)} offers ${n(buyer.handle)} a payment plan for "${loan.note}": ${planText(loan)}. Accept or decline it on the board.`, 'act', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /**
     * The buyer agrees to a plan: the deposit moves (into the seller's account, or the seller's
     * primary if it's closed since) and it starts, or with onDelivery waits for the seller to deliver.
     */
    async acceptPlan(user: Actor, loanId: string, input: PlanAcceptInput): Promise<void> {
        const loan = await this.loan(loanId);
        this.borrowerOf(user, loan, input.runnerId);
        if (loan.status !== 'offered') throw new BadRequestException(this.gone(loan));
        const from = loan.deposit ? await this.bank.payingFrom(user, loan.borrowerId, input.accountId) : null;
        if (loan.deposit && !from) throw new BadRequestException(`${loan.borrower.handle} needs a bank account to pay the deposit.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id }, include: { account: true, borrower: true } });
            if (now.status !== 'offered') throw new BadRequestException(this.gone(now));
            if (from) {
                const who = { runnerId: loan.borrowerId, byName: atHandle(loan.borrower), byUserId: user.id };
                await this.bank.debit(tx, from.id, loan.deposit, { kind: 'repayment', note: `Deposit: ${loan.note}`, ...who });
                if (!now.account.closedAt) await tx.bankEntry.create({ data: { accountId: now.accountId, amount: loan.deposit, kind: 'repayment', note: `${loan.borrower.handle}'s deposit: ${loan.note}`, ...who } });
                else if (!now.lenderRunnerId || !(await this.bank.depositPrimary(tx, now.lenderRunnerId, loan.deposit, { kind: 'repayment', note: `${loan.borrower.handle}'s deposit: ${loan.note}`, ...who })))
                    throw new BadRequestException(`${now.account.name} is closed, so there's nowhere for the deposit to go.`);
            }
            if (now.onDelivery) await tx.loan.update({ where: { id: loan.id }, data: { status: 'building', decidedAt: new Date() } });
            else await this.begin(tx, now, user);
        });
        const what = `${n(loan.borrower.handle)} took the payment plan for "${loan.note}"${loan.deposit ? `, ${eb(loan.deposit)} down` : ''}.`;
        this.tell(loan, 'lender', loan.onDelivery ? `${what} It starts once you mark it delivered.` : `${what} Payments start now.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id], from ? [from.id] : []);
    }

    /** The seller says it's delivered: the plan starts, the first payment a week from now. */
    async deliver(user: Actor, loanId: string, runnerId: string): Promise<void> {
        const loan = await this.loan(loanId);
        await this.lenderOf(user, loan, runnerId);
        if (loan.status !== 'building') throw new BadRequestException(this.gone(loan));
        await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id }, include: { borrower: true } });
            if (now.status !== 'building') throw new BadRequestException(this.gone(now));
            await this.begin(tx, now, user, { deliveredAt: new Date() });
        });
        this.tell(loan, 'borrower', `Delivered: "${loan.note}". ${n(loan.borrower.handle)}'s payment plan starts now, ${eb(financed(loan))} to pay, ${termsText(loan)}.`, 'good', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /**
     * Either side calls off a plan before delivery, saying why: nothing more is owed. The seller
     * says then how much of the deposit goes back (none keeps it); when the buyer calls it off, the
     * seller says afterwards (refundDeposit), and until they do it's kept.
     */
    async callOff(user: Actor, loanId: string, input: PlanCallOffInput): Promise<void> {
        const loan = await this.loan(loanId);
        const buying = input.runnerId === loan.borrowerId;
        if (buying) this.borrowerOf(user, loan, input.runnerId);
        else await this.lenderOf(user, loan, input.runnerId);
        if (loan.status !== 'building') throw new BadRequestException(loan.status === 'active' ? "It's delivered: it can't be called off now. The seller can forgive what's left." : this.gone(loan));
        if (!buying && input.refund > loan.deposit) throw new BadRequestException(`The deposit was ${eb(loan.deposit)}.`);
        const refunded = await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.loan.updateMany({ where: { id: loan.id, status: 'building' }, data: { status: 'calledOff', callOffNote: input.note, calledOffBy: buying ? 'borrower' : 'lender', decidedAt: new Date() } });
            if (!count) throw new BadRequestException('Someone else got there first.');
            if (buying || !loan.deposit) return null;
            return this.refund(tx, user, loan, input.runnerId, input.refund, input.accountId);
        });
        const what = `The payment plan for "${loan.note}" is called off`;
        if (buying) this.tell(loan, 'lender', `${what} by ${n(loan.borrower.handle)}: "${input.note}". Nothing more is owed.${loan.deposit ? ` Say on the board whether the ${eb(loan.deposit)} deposit goes back; until then it's kept.` : ''}`, loan.deposit ? 'act' : 'bad', user.id);
        else this.tell(loan, 'borrower', `${what}: "${input.note}". ${n(loan.borrower.handle)} owes nothing more.${loan.deposit ? ` ${this.depositWord(loan.deposit, refunded ?? 0)}` : ''}`, 'bad', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** The seller decides on the deposit of a plan the buyer called off: how much goes back to the buyer's primary (0 keeps it). Once. */
    async refundDeposit(user: Actor, loanId: string, input: DepositRefundInput): Promise<void> {
        const loan = await this.loan(loanId);
        await this.lenderOf(user, loan, input.runnerId);
        if (loan.status !== 'calledOff' || !loan.deposit || loan.depositRefunded !== null) throw new BadRequestException('There is no deposit to decide on.');
        if (input.amount > loan.deposit) throw new BadRequestException(`The deposit was ${eb(loan.deposit)}.`);
        await this.prisma.$transaction(async (tx) => {
            await this.lockLoan(tx, loan.id);
            const now = await tx.loan.findUniqueOrThrow({ where: { id: loan.id } });
            if (now.depositRefunded !== null) throw new BadRequestException('The deposit is decided already.');
            await this.refund(tx, user, loan, input.runnerId, input.amount, input.accountId);
        });
        this.tell(loan, 'borrower', `On the called-off plan for "${loan.note}": ${this.depositWord(loan.deposit, input.amount)}`, input.amount ? 'good' : 'quiet', user.id);
        await this.refresh(loan.accountId, [user.id]);
    }

    /** Records how much of a called-off plan's deposit goes back, and moves it: from one of the seller's accounts into the buyer's primary. */
    private async refund(tx: Tx, user: Actor, loan: LoanRow, sellerId: string, amount: number, accountId: string | null): Promise<number> {
        await tx.loan.update({ where: { id: loan.id }, data: { depositRefunded: amount } });
        if (!amount) return 0;
        const seller = loan.account.holders.find((h) => h.runnerId === sellerId)!.runner;
        const from = await this.bank.payingFrom(user, sellerId, accountId ?? loan.accountId, tx);
        if (!from) throw new BadRequestException('Pick which account it comes out of.');
        const who = { runnerId: sellerId, byName: atHandle(seller), byUserId: user.id };
        await this.bank.debit(tx, from.id, amount, { kind: 'repayment', note: `Deposit back to ${loan.borrower.handle}: ${loan.note}`, ...who });
        const banked = await this.bank.depositPrimary(tx, loan.borrowerId, amount, { kind: 'repayment', note: `Deposit back: ${loan.note}`, ...who });
        if (!banked) throw new BadRequestException(`${loan.borrower.handle} doesn't bank any more, so there's nowhere to send it.`);
        return amount;
    }

    private depositWord(deposit: number, refunded: number) {
        return refunded === 0 ? `The seller keeps the ${eb(deposit)} deposit.` : refunded === deposit ? `The ${eb(deposit)} deposit is back in their primary account.` : `${eb(refunded)} of the ${eb(deposit)} deposit is back in their primary account.`;
    }

    // Each week and each due date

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
     * Each active loan: interest each week it has run, at noon on the borrower's clock on the day
     * of the week it started (a percent of what's owed, rounded, so it compounds; none while they're
     * retired or dead; weeks missed while the board was down all added), then the next payment's
     * reminder if one's due: the day before and on the day to the borrower, late to both sides.
     * Each goes once, and after a gap only the latest.
     */
    async run(now = Date.now()) {
        const loans = await this.prisma.loan.findMany({ where: { status: 'active' }, include: LOAN_INCLUDE });
        const zones = await zonesOf(this.prisma, loans.map((l) => l.borrower.ownerId));
        for (const loan of loans) {
            // One that can't be worked out doesn't hold up everyone else's
            await this.tend(loan, zones.get(loan.borrower.ownerId ?? '') ?? DEFAULT_TZ, now).catch((err) => this.logger.error(`Loan ${loan.id} failed its check: ${err}`));
        }
    }

    private async tend(loan: LoanRow, tz: string, now: number) {
        const weeks = loan.startedAt ? weeksPassed(loan.startedAt.getTime(), now, tz) : 0;
        if (weeks > loan.interestWeeks) {
            await this.prisma.$transaction(async (tx) => {
                const { count } = await tx.loan.updateMany({ where: { id: loan.id, status: 'active', interestWeeks: loan.interestWeeks }, data: { interestWeeks: weeks } });
                if (!count || !loan.interest || loan.borrower.status !== 'active') return;
                const { _sum } = await tx.loanEntry.aggregate({ where: { loanId: loan.id }, _sum: { amount: true } });
                let owed = _sum.amount ?? 0;
                for (let week = loan.interestWeeks + 1; week <= weeks; week++) {
                    const add = Math.min(weeklyInterest({ ...loan, amount: financed(loan) }, owed), MAX_OWED - owed);
                    if (add <= 0) continue;
                    await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'interest', amount: add, period: `w${String(week).padStart(3, '0')}` } });
                    owed += add;
                }
            });
        }
        const fresh = await this.loan(loan.id);
        if (fresh.status !== 'active' || !fresh.startedAt) return;
        const { next } = standing(this.facts(fresh, tz), now);
        const stage = reminderStage(next, now);
        if (!next || !stage) return;
        const key = reminderKey(next.n, stage);
        if (fresh.reminded && key <= fresh.reminded) return;
        const { count } = await this.prisma.loan.updateMany({ where: { id: fresh.id, reminded: fresh.reminded }, data: { reminded: key } });
        if (!count) return;
        const payment = `${eb(next.amount)} on ${n(fresh.account.name)}'s loan to ${n(fresh.borrower.handle)}`;
        if (stage === 'soon') this.tell(fresh, 'borrower', `A payment of ${payment} is due tomorrow. Pay it from the bank page.`, 'info');
        else if (stage === 'day') this.tell(fresh, 'borrower', `A payment of ${payment} is due today. Pay it from the bank page.`, 'act');
        else this.tell(fresh, 'both', `Late: a payment of ${payment} was due and hasn't been paid.`, 'bad');
    }

    // Inside

    /**
     * Moves the money for a loan being agreed to, in the caller's transaction: out of the lending
     * account (only what's there; one at a time, so two approvals can't both take it) into the
     * borrower's primary, and the loan starts.
     */
    private async fund(tx: Tx, loanId: string, from: ('requested' | 'countered')[], lenderRunnerId: string | null, user: Actor, seen?: LoanTerms) {
        await this.lockLoan(tx, loanId);
        const loan = await tx.loan.findUniqueOrThrow({ where: { id: loanId }, include: { account: true, borrower: true } });
        if (!from.includes(loan.status as 'requested' | 'countered')) throw new BadRequestException(this.gone(loan));
        if (seen && !sameTerms(seen, loan)) throw new BadRequestException(NEW_TERMS);
        const lender = lenderRunnerId ? await tx.runner.findUnique({ where: { id: lenderRunnerId } }) : null;
        await this.bank.debit(tx, loan.accountId, loan.amount, { kind: 'loan', note: `Loan to ${atHandle(loan.borrower)}${loan.note ? `: ${loan.note}` : ''}`, runnerId: lender?.id ?? null, byName: (lender ? atHandle(lender) : null) ?? user.name ?? null, byUserId: user.id });
        const banked = await this.bank.depositPrimary(tx, loan.borrowerId, loan.amount, { kind: 'loan', note: `Loan from ${loan.account.name}`, runnerId: loan.borrowerId, byName: (lender ? atHandle(lender) : null) ?? null, byUserId: user.id });
        if (!banked) throw new BadRequestException(`${loan.borrower.handle} needs a bank account to borrow.`);
        await this.begin(tx, loan, user, { lenderRunnerId });
    }

    /**
     * A loan or plan starts, in the caller's transaction: what's lent (a plan: its price less the
     * deposit) is owed, with any fee on top, and the due dates and interest run from now.
     */
    private async begin(tx: Tx, loan: { id: string; amount: number; deposit: number; fee: number; borrower: Runner }, user: Actor, data: Prisma.LoanUncheckedUpdateInput = {}) {
        const principal = financed(loan);
        await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'principal', amount: principal, byUserId: user.id } });
        // The fee is owed on top from the start
        const fee = Math.round((principal * loan.fee) / 100);
        if (fee > 0) await tx.loanEntry.create({ data: { loanId: loan.id, kind: 'fee', amount: fee, byUserId: user.id } });
        const now = new Date();
        await tx.loan.update({ where: { id: loan.id }, data: { decidedAt: now, ...data, status: 'active', startedAt: now, interestWeeks: 0 } });
    }

    private facts(loan: LoanRow, tz: string) {
        return {
            amount: financed(loan),
            termWeeks: loan.termWeeks,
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
            kind: loan.kind,
            deposit: loan.deposit,
            onDelivery: loan.onDelivery,
            deliveredAt: loan.deliveredAt?.getTime() ?? null,
            callOffNote: loan.callOffNote,
            calledOffBy: loan.calledOffBy === 'borrower' || loan.calledOffBy === 'lender' ? loan.calledOffBy : null,
            depositRefunded: loan.depositRefunded,
            account: { id: loan.accountId, name: loan.account.name, holders: loan.account.holders.map((h) => toCard(h.runner)) },
            borrower: toCard(loan.borrower),
            amount: loan.amount,
            fee: loan.fee,
            interest: loan.interest,
            interestStyle: loan.interestStyle,
            termWeeks: loan.termWeeks,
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
            turn:
                loan.status === 'requested' ? 'lender'
                : loan.status === 'countered' || loan.status === 'offered' ? 'borrower'
                : loan.status === 'calledOff' && loan.deposit > 0 && loan.depositRefunded === null ? 'lender'
                : null,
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
            const notice = {
                icon: loan.kind === 'plan' ? '🧾' : '🏦',
                title: loan.kind === 'plan' ? `Payment plan: "${loan.note}"` : `Loan: ${eb(loan.amount)} from ${loan.account.name}`,
                lines: [text],
                fields: [],
                tone: NOTICE_TONE[tone],
                link: { label: 'Open banking', path: `/runners/${slug}/bank` },
            };
            void this.chats?.system(userId, '', [], notice).catch((err) => this.logger.warn(`Couldn't send a loan notice: ${err}`));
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

    private gone(loan: { status: string; kind?: string }) {
        const word: Record<string, string> = { calledOff: 'called off', building: 'waiting on delivery', cancelled: 'taken back' };
        return `That ${loan.kind === 'plan' ? 'payment plan' : 'loan'} is ${word[loan.status] ?? loan.status} now.`;
    }
}
