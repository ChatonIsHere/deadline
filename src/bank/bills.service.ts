import { BadRequestException, ForbiddenException, Injectable, Optional } from '@nestjs/common';
import { hqRent } from '../crews/rent';
import { MembersService } from '../discord/members.service';
import { PrismaService } from '../prisma/prisma.service';
import { monthlyParts } from '../runners/living';
import { DiscountsService } from '../settings/discounts.service';
import { BILL_STATUSES, type BillRow, type BillsView } from '../shared/bills';
import { periodAt, rentStarted } from '../shared/downtime';
import type { Me } from '../shared/schemas';
import { addMonths, daysUnpaid, GRACE_DAYS } from '../shared/subscriptions';
import { NIGHT_CITY_TZ } from '../shared/time';
import { BankService } from './bank.service';
import { owedOf, rentAccountsOf, rentHeld } from './rent-account';
import { LoansService } from './loans.service';
import { eb } from '../shared/money';

type Row = Omit<BillRow, 'id' | 'from'> & { from?: string };

/**
 * Every runner's and crew's bills for a month, for admins: living costs, HQ rent, and loans and
 * payment plans being paid off. Next month's (the one it opens on) are what they'd be now, with
 * what's there to pay them, and whatever's still unpaid from before. It only reads: bills are paid on the bank pages.
 */
@Injectable()
export class BillsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        private readonly loans: LoansService,
        @Optional() private readonly members?: MembersService,
        @Optional() private readonly discounts?: DiscountsService,
    ) {}

    async view(user: Pick<Me, 'isAdmin'>, wanted?: string, now = Date.now()): Promise<BillsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        if (wanted && !/^\d{4}-(0[1-9]|1[0-2])$/.test(wanted)) throw new BadRequestException("That isn't a month.");
        const current = periodAt(now, NIGHT_CITY_TZ);
        const next = addMonths(current, 1);
        const month = wanted ?? next;
        const [entries, payments] = await Promise.all([
            this.prisma.downtimeEntry.findMany({ where: { kind: 'monthly', rent: { gt: 0 } }, distinct: ['month'], select: { month: true } }),
            this.prisma.crewRentPayment.findMany({ distinct: ['period'], select: { period: true } }),
        ]);
        const months = [...new Set([next, current, ...entries.map((e) => e.month), ...payments.map((p) => p.period)])].sort().reverse();
        const rows = [...(await this.living(month, current, now)), ...(await this.crewRent(month, current)), ...(month >= current ? await this.lending(now) : [])];
        // This month's HQ rent can still be paid, so it's there beside next month's until it is
        if (month > current) rows.push(...(await this.crewRent(current, current)).filter((r) => r.status === 'unpaid').map((r) => ({ ...r, from: current })));
        rows.sort((a, b) => BILL_STATUSES.indexOf(a.status) - BILL_STATUSES.indexOf(b.status) || a.who.name.localeCompare(b.who.name));
        return { month, current, months, rows: rows.map((r, i) => ({ ...r, from: r.from ?? null, id: `${r.kind}:${r.who.slug}:${i}` })) };
    }

    private player(ownerId: string | null) {
        return ownerId && this.members ? this.members.member(ownerId).name : null;
    }

    /** Runners' living costs: what their month start billed, and what it will for those whose month hasn't come yet. */
    private async living(month: string, current: string, now: number): Promise<Row[]> {
        const billed = await this.prisma.downtimeEntry.findMany({
            // Next month's, with what's owed from before it
            where: { kind: 'monthly', OR: [{ month }, ...(month > current ? [{ month: { lt: month }, billed: true, paidAt: null }] : [])] },
            include: { runner: true },
        });
        const rows: Row[] = billed
            .filter((e) => (e.rent ?? 0) > 0)
            .map((e) => {
                const late = e.billed && !e.paidAt && daysUnpaid(e.createdAt.getTime(), now) >= GRACE_DAYS;
                return {
                    who: { kind: 'runners', name: e.runner.handle, slug: e.runner.slug },
                    player: this.player(e.runner.ownerId),
                    kind: 'living',
                    detail: e.subscriptions ? `${eb(e.subscriptions)} of it subscriptions` : null,
                    due: e.rent!,
                    paid: e.rent! - owedOf(e).total,
                    status: !e.billed ? 'settled' : e.paidAt ? 'paid' : late ? 'late' : 'unpaid',
                    note: e.billed ? null : 'By hand',
                    ...(e.month !== month && { from: e.month }),
                };
            });
        if (month < current) return rows;

        const have = new Set(billed.filter((e) => e.month === month).map((e) => e.runnerId));
        const coming = (await this.prisma.runner.findMany({ where: { ownerId: { not: null }, status: 'active', downtimeGrantedFor: { lt: month } }, orderBy: { handle: 'asc' } })).filter((r) => !have.has(r.id));
        const [parts, rents, holders] = await Promise.all([
            monthlyParts(this.prisma, this.discounts, coming),
            rentAccountsOf(this.prisma, coming.map((r) => r.id)),
            this.prisma.bankHolder.findMany({ where: { runnerId: { in: coming.map((r) => r.id) }, account: { closedAt: null }, OR: [{ bills: true }, { primary: true }] }, include: { account: true } }),
        ]);
        const left = await this.balances(holders.map((h) => h.accountId));
        const inRent = new Map(await Promise.all([...new Map([...rents.values()].map((a) => [a.id, a])).values()].map(async (a) => [a.id, await rentHeld(this.prisma, a)] as const)));
        for (const r of coming) {
            const { home, landlordId, rest } = parts.get(r.id) ?? { home: 0, landlordId: null, rest: 0 };
            const due = home + rest;
            if (due <= 0) continue;
            const base = { who: { kind: 'runners' as const, name: r.handle, slug: r.slug }, player: this.player(r.ownerId), kind: 'living' as const, detail: null, due };
            // The account they pay bills from first, then their primary, as the month start does it
            const mine = holders.filter((h) => h.runnerId === r.id).sort((a, b) => Number(b.bills) - Number(a.bills));
            if (!mine.length) {
                rows.push({ ...base, paid: null, status: 'byHand', note: null });
                continue;
            }
            const rentAccount = rents.get(r.id);
            if (home > 0 && (rentAccount || landlordId)) {
                // The rent on its own: out of their money in the rent account, or their primary
                const from: string[] = [];
                const short: string[] = [];
                let paid = 0;
                const pay = (amount: number, accounts: typeof mine) => {
                    const h = accounts.find((x) => left.get(x.accountId)! >= amount);
                    if (!h) return void short.push(...accounts.map((x) => x.account.name));
                    left.set(h.accountId, left.get(h.accountId)! - amount);
                    paid += amount;
                    from.push(h.account.name);
                };
                const theirs = rentAccount ? (inRent.get(rentAccount.id)?.get(r.id) ?? 0) : 0;
                if (rentAccount && theirs >= home) {
                    paid += home;
                    from.push(rentAccount.name);
                } else pay(home, rentAccount ? mine.slice(-1) : mine);
                if (rest > 0) pay(rest, mine);
                const names = [...new Set(paid === due ? from : short)];
                rows.push({ ...base, paid, status: paid === due ? 'covered' : 'short', note: paid === due ? `From ${names.join(' and ')}` : `Not enough in ${names.join(' or ')}${rentAccount && theirs < home ? `. Has ${eb(theirs)} of ${eb(home)} rent in ${rentAccount.name}` : ''}` });
                continue;
            }
            const covers = mine.find((h) => left.get(h.accountId)! >= due);
            const from = covers ?? mine.reduce((most, h) => (left.get(h.accountId)! > left.get(most.accountId)! ? h : most));
            const has = Math.max(0, left.get(from.accountId)!);
            // Spoken for: a shared account can't cover two runners with the same money
            if (covers) left.set(covers.accountId, has - due);
            rows.push({ ...base, paid: Math.min(has, due), status: covers ? 'covered' : 'short', note: covers ? `From ${from.account.name}` : `${from.account.name} has ${eb(has)}` });
        }
        return rows;
    }

    private async balances(ids: string[]): Promise<Map<string, number>> {
        const accountIds = [...new Set(ids)];
        const sums = await this.prisma.bankEntry.groupBy({ by: ['accountId'], where: { accountId: { in: accountIds } }, _sum: { amount: true } });
        return new Map(accountIds.map((id) => [id, sums.find((s) => s.accountId === id)?._sum.amount ?? 0]));
    }

    /** Crews' rent: their HQ and any other places. What a past month's unpaid rent was isn't kept, so those only show when they were paid. */
    private async crewRent(month: string, current: string): Promise<Row[]> {
        const crews = await this.prisma.crew.findMany({ include: { improvements: true, rentPayments: { where: { period: month } } }, orderBy: { name: 'asc' } });
        const shares = month > current ? await this.bank.rentShares(crews.map((c) => c.id)) : new Map<string, never>();
        const rows: Row[] = [];
        for (const c of crews) {
            const base = { who: { kind: 'crews' as const, name: c.name, slug: c.slug }, player: null, kind: 'rent' as const, detail: c.hqName || null };
            const paid = c.rentPayments[0];
            if (paid) {
                rows.push({ ...base, due: paid.amount, paid: paid.amount, status: 'paid', note: null });
                continue;
            }
            const { due } = hqRent(c, c.improvements, this.discounts?.crewRent(c.id) ?? 0);
            if (month < current || due <= 0 || !rentStarted(c.rentFrom, month)) continue;
            const account = await this.bank.crewAccount(this.prisma, c.id, null, 'bills');
            const has = Math.max(0, await this.bank.crewBalance(account.id));
            const note = has >= due ? `From ${account.name}` : `${account.name} has ${eb(has)}`;
            if (month === current) {
                rows.push({ ...base, due, paid: 0, status: 'unpaid', note: `${account.name} has ${eb(has)}` });
                continue;
            }
            rows.push({ ...base, due, paid: Math.min(has, due), status: has >= due ? 'covered' : 'short', note });
            for (const s of shares.get(c.id)?.shares ?? []) {
                if (s.due <= 0) continue;
                rows.push({
                    who: { kind: 'runners', name: s.runner.handle, slug: s.runner.slug },
                    player: this.player(s.runner.ownerId),
                    kind: 'share',
                    detail: `${s.room ? `${s.room}, ` : ''}${c.name}`,
                    due: s.due,
                    paid: Math.min(Math.max(0, s.balance), s.due),
                    status: s.balance >= s.due ? 'covered' : 'short',
                    note: s.balance < 0 ? `Owes ${eb(-s.balance)} from before` : null,
                });
            }
        }
        return rows;
    }

    /** Loans and payment plans still being paid off, whatever month they started. */
    private async lending(now: number): Promise<Row[]> {
        return (await this.loans.active(now)).map(({ loan, ownerId }) => ({
            who: { kind: 'runners', name: loan.borrower.handle, slug: loan.borrower.slug },
            player: this.player(ownerId),
            kind: loan.kind,
            detail: `To ${loan.account.name}`,
            due: loan.repaid + loan.owed,
            paid: loan.repaid,
            status: loan.overdue ? 'late' : 'paying',
            note: loan.next ? `${eb(loan.next.amount)} due ${new Date(loan.next.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}` : null,
        }));
    }
}
