import { CUT_ACTIVITY } from '../shared/admin-cut';
import { atHandle } from '../shared/slug';
import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { zonesOf } from '../auth/zones';
import { Cron } from '@nestjs/schedule';
import { type DowntimeEntry, Prisma, type Runner } from '@prisma/client';
import { Client } from 'discord.js';
import { BankService, owedBills } from '../bank/bank.service';
import { type MonthPayment, owedOf, paymentsOf, rentAccountsOf, rentHeld } from '../bank/rent-account';
import { config } from '../config';
import { unpaidRentMessage, type UnpaidRent } from '../discord/crew-messages';
import { EmojiService } from '../discord/emoji.service';
import { type LeftoverLine, monthEndMessage, type MonthlyLine, monthlyMessage } from '../discord/gig-embed';
import { NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import type { Db, Tx } from '../prisma/prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { perksFor, perksOf, type RunnerPerks } from '../crews/hq-perks';
import { type Discount, FREE_START, hasLiving, homeRent, LIFESTYLES, NO_DISCOUNT, periodAt, periodName, previousPeriod, signed, totals } from '../shared/downtime';
import { DiscountsService } from '../settings/discounts.service';
import { moraleRestore } from '../shared/hq';
import { applyHumanity, chromeRoom, humanityMaxFrom, MAX_CYBERWARE, restoreMax, shiftLoss } from '../shared/humanity';
import { EFFECTS_FROM, fitsDice, type HumanityEffect, incidentOf, monthlyDice, suggestedEffects } from '../shared/humanity-effects';
import { bandPay, type EntryRoll, type EntryRolled, hustlePay, hustleTwice, type QuinnRoll } from '../shared/dice';
import { type DiceRoller, QuinnService } from '../dice/quinn.service';
import { activitiesFor } from './activities.service';
import { AdminCutService, checkCutSpend, cutActivity, cutFor } from './admin-cut.service';
import { countedHome, type MovedHome } from '../properties/homes';
import { choiceOf, discountsOf, monthlyDue } from './living';
import { rankMap, stringList } from '../prisma/json';
import { addMonths, daysUnpaid, GRACE_DAYS, renewedOf, subscriptionsDue } from '../shared/subscriptions';
import type { CyberwareInstallInput, CyberwareRemoveInput, DowntimeEntryView, DowntimeInput, DowntimeMonthView, DowntimeStart, DowntimeView, HumanityChangeInput, HumanityDue, HumanityEnvironmentInput, HumanityIncidentInput, HumanitySetInput, HumanityView, HustleResult, Me, PayBillInput } from '../shared/schemas';

/** How many of the latest log entries (any month) the downtime card shows. */
const RECENT_ENTRIES = 3;

/** How long before the month turns over players are warned about DT they haven't used. */
const WARN_AHEAD = 24 * 3_600_000;

/** A month's living costs, as the bank shows them. */
const billNote = (month: string, first = false) => `${first ? "First month's rent" : 'Living costs'}, ${periodName(month)}`;

/** A month's bill: the rent on their home (and the runner it goes to, when they own the place), and everything else */
interface Due {
    home: number;
    landlordId: string | null;
    rest: number;
}
type Billed = NonNullable<MonthlyLine['bill']> & Pick<Prisma.DowntimeEntryUncheckedCreateInput, 'rentPart' | 'landlordId' | 'payments'>;

/** What a month start's entry says about its bill */
const billData = (bill: Billed | null) => ({
    billed: !!bill,
    paidAccountId: bill?.paid ? bill.accountId : null,
    paidAt: bill?.paid ? new Date() : null,
    ...(bill && { rentPart: bill.rentPart, landlordId: bill.landlordId, payments: bill.payments }),
});

/** A lifestyle's name, "High class", from its key. */
const lifestyleLabel = (key: string | null) => (key ? (LIFESTYLES.find((l) => l.key === key)?.label ?? key) : null);

/** A log line as the web shows it. */
const entryView = (e: DowntimeEntry): DowntimeEntryView => {
    const roll = entryRoll(e.roll);
    return {
        id: e.id,
        amount: e.amount,
        kind: e.kind,
        note: e.first ? "First month's rent" : e.note,
        at: e.createdAt.getTime(),
        ...(roll && { roll: { dice: roll.dice, use: roll.use, total: roll.total ?? null, result: roll.result ?? null, pay: roll.pay ?? null, humanity: roll.humanity ?? null, banked: !!e.bankedAt } }),
    };
};

/** An entry's activity roll, as stored */
const entryRoll = (value: DowntimeEntry['roll']): EntryRoll | null => (value && typeof value === 'object' && !Array.isArray(value) && typeof (value as { dice?: unknown }).dice === 'string' ? (value as unknown as EntryRoll) : null);

/** What the DT and Humanity panels both need, worked out once for a runner's profile */
type PanelContext = { month: string; perks: RunnerPerks };

/**
 * Downtime: what characters earn from where and how they live, on completing a gig and at the
 * start of each month, and what they've spent. A month's balance is just its entries added up,
 * so it resets on its own and the old log stays.
 */
@Injectable()
export class DowntimeService {
    private readonly logger = new Logger(DowntimeService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly notify: NotifyService,
        private readonly emoji: EmojiService,
        @Inject(Client) private readonly client: Client,
        private readonly bank: BankService,
        @Optional() private readonly discounts?: DiscountsService,
        /** Roll with Quinn, for players who switch it on */
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
        @Optional() private readonly cut?: AdminCutService,
    ) {}

    /** The rent of a runner's home, or who's in on it, changed: everyone's bank and Home pages catch up. `also`: anyone who just left */
    rentChanged(hostId: string, also: (string | null)[] = []) {
        return this.bank.tellHome(hostId, also);
    }

    /** Each runner's discount on its living costs, from its player's and its crews' (see DiscountsService). */
    private discountsOf(db: Db, runners: Pick<Runner, 'id' | 'ownerId'>[]): Promise<Map<string, Discount>> {
        return discountsOf(db, this.discounts, runners);
    }

    /** Months turn over at noon local, so it's checked often. Waits for Discord, or the pings would be lost. */
    @Cron('*/5 * * * *')
    async tick() {
        if (!this.client.isReady()) return;
        // DEADLINE's cut first, so it's there for the month's living costs
        try {
            await this.cut?.pay();
        } catch (err) {
            this.logger.error(`DEADLINE's cut failed: ${err}`);
        }
        try {
            await this.run();
        } catch (err) {
            this.logger.error(`Month start failed: ${err}`);
        }
        try {
            await this.warn();
        } catch (err) {
            this.logger.error(`Month end warning failed: ${err}`);
        }
    }

    /** Each player's timezone, or the default for anyone who hasn't set one. */
    private async period(db: Db, userId: string, now: number): Promise<string> {
        return periodAt(now, (await zonesOf(db, [userId])).get(userId)!);
    }

    /** Which DT month a new character's payments start from: their first comes the month after. */
    startMonth(userId: string, now = Date.now()): Promise<string> {
        return this.period(this.prisma, userId, now);
    }

    /**
     * A new runner's first month, once they have somewhere to live (their month is set to start
     * from this one). Free in a cube hotel. Anywhere else, that place's rent (less any discount) is
     * due now: out of the account they pay bills from when they bank and it covers it, owed until
     * paid if it doesn't. Lifestyle starts with the next month, as does DT.
     */
    async startFirstMonth(r: Runner) {
        if (!r.ownerId || !r.downtimeGrantedFor || r.living === FREE_START) return;
        // A cube whose numbers an admin changed is still one
        if (await this.prisma.property.count({ where: { runnerId: r.id, home: true, key: FREE_START } })) return;
        const month = r.downtimeGrantedFor;
        const choice = choiceOf(r, perksFor(await perksOf(this.prisma, [r]), r.id));
        const discount = (await this.discountsOf(this.prisma, [r])).get(r.id) ?? NO_DISCOUNT;
        const { rent } = totals(choice, discount);
        if (!rent) return;
        const home = homeRent(choice, discount);
        const bill = await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${r.id}::uuid FOR UPDATE`;
            if (await tx.downtimeEntry.count({ where: { runnerId: r.id, month, kind: 'monthly' } })) return null;
            const bill = await this.billFor(tx, r, month, { home: home.amount, landlordId: home.landlordId, rest: rent - home.amount }, billNote(month, true));
            await tx.downtimeEntry.create({
                data: { runnerId: r.id, month, amount: 0, kind: 'monthly', rent, humanity: 0, first: true, ...billData(bill) },
            });
            return bill;
        });
        if (bill) await this.bank.tellHolders(bill.accountIds, [r.ownerId]);
    }

    /**
     * Pays every character whose month has turned over, and pings their players. Safe to run
     * again: a character is moved on to the new month in the same step that pays them.
     */
    async run(now = Date.now()) {
        const runners = await this.prisma.runner.findMany({ where: { ownerId: { not: null }, downtimeGrantedFor: { not: null } }, orderBy: { handle: 'asc' } });
        const zones = await zonesOf(this.prisma, [...new Set(runners.map((r) => r.ownerId!))]);
        const lines = new Map<string, { period: string; lines: MonthlyLine[] }>();
        const due = runners.filter((r) => periodAt(now, zones.get(r.ownerId!)!) > r.downtimeGrantedFor!);
        const perks = await perksOf(this.prisma, due);
        const discounts = await this.discountsOf(this.prisma, due);
        const unpaid: UnpaidRent[] = [];

        for (const r of due) {
            const period = periodAt(now, zones.get(r.ownerId!)!);
            // Only ever forward, so changing timezone can't pay a month twice
            if (period <= r.downtimeGrantedFor!) continue;
            const line = await this.grant(r, period, perksFor(perks, r.id), discounts.get(r.id) ?? NO_DISCOUNT);
            if (!line) continue;
            const group = lines.get(r.ownerId!) ?? { period, lines: [] };
            group.lines.push(line);
            lines.set(r.ownerId!, group);
            if (line.bill && !line.bill.paid) unpaid.push({ name: r.handle, kind: 'runner', due: line.bill.owed, period, why: `Not enough in ${line.bill.account}`, path: `/runners/${r.slug}/bank` });
        }

        for (const [userId, group] of lines) {
            await this.notify.send('downtime', [userId], monthlyMessage(group.period, group.lines, this.emoji.get, config.PUBLIC_URL)).catch((err) => this.logger.error(`Couldn't ping ${userId}: ${err}`));
        }
        // Bank pages that changed: money out, or a bill to pay
        const billed = [...lines.entries()].filter(([, g]) => g.lines.some((l) => l.bill));
        if (billed.length) {
            const accounts = billed.flatMap(([, g]) => g.lines.flatMap((l) => l.bill?.accountIds ?? []));
            await this.bank.tellHolders([...new Set(accounts)], billed.map(([userId]) => userId));
        }
        // Admins hear about bills that didn't come out (the table's rule for now: a warning, no penalty)
        if (unpaid.length) await this.notify.toAdmins('unpaidRent', unpaidRentMessage(unpaid, config.PUBLIC_URL)).catch((err) => this.logger.error(`Couldn't tell the admins about unpaid rent: ${err}`));
    }

    /**
     * The day before a player's month turns over (noon on the last day, their clock), pings them
     * about any character with DT left, since it doesn't carry over. Once a month per character.
     */
    async warn(now = Date.now()) {
        const runners = await this.prisma.runner.findMany({ where: { ownerId: { not: null }, status: 'active', downtimeGrantedFor: { not: null } }, orderBy: { handle: 'asc' } });
        const zones = await zonesOf(this.prisma, [...new Set(runners.map((r) => r.ownerId!))]);
        const lines = new Map<string, { period: string; lines: LeftoverLine[] }>();

        for (const r of runners) {
            const tz = zones.get(r.ownerId!)!;
            const period = periodAt(now, tz);
            // Not within a day of the turnover yet, or already warned this month
            if (periodAt(now + WARN_AHEAD, tz) === period || (r.downtimeWarnedFor && r.downtimeWarnedFor >= period)) continue;
            const { count } = await this.prisma.runner.updateMany({ where: { id: r.id, downtimeWarnedFor: r.downtimeWarnedFor }, data: { downtimeWarnedFor: period } });
            if (!count) continue;
            const { _sum } = await this.prisma.downtimeEntry.aggregate({ where: { runnerId: r.id, month: period }, _sum: { amount: true } });
            const balance = _sum.amount ?? 0;
            if (balance <= 0) continue;
            const group = lines.get(r.ownerId!) ?? { period, lines: [] };
            group.lines.push({ handle: r.handle, balance });
            lines.set(r.ownerId!, group);
        }

        for (const [userId, group] of lines) {
            await this.notify.send('downtime', [userId], monthEndMessage(group.period, group.lines, config.PUBLIC_URL)).catch((err) => this.logger.error(`Couldn't ping ${userId}: ${err}`));
        }
    }

    /**
     * One character's month. Retired and flatlined characters just move on, so coming back pays
     * nothing extra. Admins' discounts come off first; then a crew's Morale Boost takes 50eb off
     * their Lifestyle and, once Upgraded, rolls the Humanity they restore.
     */
    private grant(before: Runner, period: string, perks: RunnerPerks, discount: Discount): Promise<MonthlyLine | null> {
        return this.prisma.$transaction(async (tx) => {
            const { count } = await tx.runner.updateMany({ where: { id: before.id, downtimeGrantedFor: before.downtimeGrantedFor }, data: { downtimeGrantedFor: period } });
            if (!count) return null;
            // The runner as they are now, not when the run started: moved, or on found resources since, it counts
            const r = await tx.runner.findUniqueOrThrow({ where: { id: before.id } });
            const found = r.foundLifestyle;
            const choice = choiceOf(r, perks, found);
            if (r.status !== 'active' || !hasLiving(choice)) return null;
            const t = totals(choice, discount);
            const { dtMonth, humanity } = t;
            const living = monthlyDue(t, perks.morale);
            const { moraleSaved } = living;
            // Subscriptions go on the same bill: paid, owed or handed back for a skip with it
            const subs = subscriptionsDue(await tx.subscription.findMany({ where: { runnerId: r.id } }), period, found ?? choice.lifestyle ?? null, rankMap(r.roleRanks).Exec ?? 0);
            const due = living.due + subs.total;
            for (const s of subs.renewed) await tx.subscription.update({ where: { id: s.id }, data: { paidThrough: addMonths(period, 11) } });
            // The board doesn't roll dice: it says what to roll, and the player rolls it (or Quinn does, rollRestore)
            const restore = perks.morale === null ? null : moraleRestore(perks.morale);
            const skippable = r.lastGigMonth !== previousPeriod(period);
            // A runner who banks pays it from their bills account, or their primary when that's short
            const home = homeRent(choice, discount);
            const bill = due > 0 ? await this.billFor(tx, r, period, { home: home.amount, landlordId: home.landlordId, rest: due - home.amount }, billNote(period)) : null;
            await tx.downtimeEntry.create({
                data: {
                    runnerId: r.id,
                    month: period,
                    amount: dtMonth,
                    kind: 'monthly',
                    rent: due,
                    subscriptions: subs.total || null,
                    renewed: subs.renewed.length ? subs.renewed.map((x) => ({ id: x.id, was: x.paidThrough })) : undefined,
                    humanity,
                    // Moving before the month's out changes it from this
                    home: { ...countedHome(choice) },
                    skippable,
                    moraleSaved: moraleSaved || null,
                    restoreDice: restore,
                    found,
                    ...billData(bill),
                },
            });
            // Found resources last the one month
            if (found) await tx.runner.update({ where: { id: r.id }, data: { foundLifestyle: null } });
            // Tracked Humanity moves with where and how they live, never past their maximum
            let humanityNow: MonthlyLine['humanityNow'] = null;
            if (r.humanity !== null && r.humanityMax !== null) {
                const next = humanity ? await this.applyMonthly(tx, r.id, r.humanity, r.humanityMax, humanity, period) : r.humanity;
                humanityNow = { current: next, max: r.humanityMax };
            }
            return { runnerId: r.id, handle: r.handle, dt: dtMonth, due, subscriptions: subs.total, humanity, skippable, period, moraleSaved, restore, humanityNow, bill, found: lifestyleLabel(found) };
        });
    }

    /**
     * A month's living costs, for a runner who banks: out of the account they pay bills from if it
     * covers them, otherwise out of their primary if that does (the table's rule). Never part of it,
     * and nothing comes out of their other accounts: if neither covers it, they're owed until paid
     * from the bank page. Null when they don't bank, and nothing changes for them.
     *
     * The rent on their home is paid apart from the rest in two cases. Where the place has a rent
     * account, it comes out of their own money there, never anyone else's, or else their primary.
     * Where a runner owns the place, it goes into that runner's primary once it's paid.
     */
    private async billFor(tx: Tx, r: Runner, period: string, { home, landlordId, rest }: Due, note: string): Promise<Billed | null> {
        const due = home + rest;
        const open = { runnerId: r.id, account: { closedAt: null } };
        const [bills, primary] = await Promise.all([
            tx.bankHolder.findFirst({ where: { ...open, bills: true }, include: { account: true } }),
            tx.bankHolder.findFirst({ where: { ...open, primary: true }, include: { account: true } }),
        ]);
        const tries = [bills, primary].filter((h, i, all): h is NonNullable<typeof h> => !!h && all.findIndex((o) => o?.accountId === h.accountId) === i);
        if (!tries.length) return null;
        const rentAccount = home > 0 ? (await rentAccountsOf(tx, [r.id])).get(r.id) : undefined;
        // Locked in a fixed order, so two bills sharing accounts never wait on each other
        for (const id of [...tries.map((h) => h.accountId), ...(rentAccount ? [rentAccount.id] : [])].sort()) await this.bank.lockAccount(tx, id);
        const own = tries.map((h) => ({ id: h.accountId, name: h.account.name }));
        if (home > 0 && (rentAccount || landlordId)) {
            const who = { runnerId: r.id, byName: atHandle(r) };
            const payments: MonthPayment[] = [];
            const paidFrom: string[] = [];
            const short: string[] = [];
            const accountIds: string[] = [];
            const pay = async (part: MonthPayment['part'], amount: number, from: typeof own, what: string) => {
                for (const a of from) {
                    if ((await this.bank.balance(a.id, tx)) < amount) continue;
                    await this.bank.debit(tx, a.id, amount, { kind: 'bills', note: what, ...who });
                    payments.push({ part, accountId: a.id, amount });
                    paidFrom.push(a.name);
                    return;
                }
                short.push(...from.map((a) => a.name));
            };
            const rentNote = `Rent, ${periodName(period)}`;
            if (rentAccount && ((await rentHeld(tx, rentAccount)).get(r.id) ?? 0) >= home) {
                await this.bank.debitRent(tx, rentAccount, r.id, home, { kind: 'bills', note: rentNote, ...who });
                payments.push({ part: 'rent', accountId: rentAccount.id, amount: home });
                paidFrom.push(rentAccount.name);
            } else {
                if (rentAccount) short.push(`their share of ${rentAccount.name}`);
                await pay('rent', home, rentAccount ? own.slice(-1) : own, rentNote);
            }
            if (landlordId && payments.length) accountIds.push(...(await this.payLandlord(tx, r, landlordId, home, period)));
            if (rest > 0) await pay('living', rest, own, note);
            const owed = due - payments.reduce((sum, p) => sum + p.amount, 0);
            return {
                accountId: payments.at(-1)?.accountId ?? own[0].id,
                account: owed ? [...new Set(short.filter((s) => !paidFrom.includes(s)))].join(' or ') : [...new Set(paidFrom)].join(' and '),
                paid: !owed,
                owed,
                accountIds: [...accountIds, ...payments.map((p) => p.accountId)],
                rentPart: home,
                landlordId,
                payments: payments as unknown as Prisma.InputJsonValue,
            };
        }
        for (const h of tries) {
            if ((await this.bank.balance(h.accountId, tx)) < due) continue;
            await this.bank.debit(tx, h.accountId, due, { kind: 'bills', note, runnerId: r.id, byName: atHandle(r) });
            return { accountId: h.accountId, account: h.account.name, paid: true, owed: 0, accountIds: [h.accountId] };
        }
        return { accountId: tries[0].accountId, account: tries.map((h) => h.account.name).join(' or '), paid: false, owed: due, accountIds: [] };
    }

    /** Rent on a room in a place another runner owns goes to them. The account it went into (none if they don't bank). */
    private async payLandlord(tx: Tx, r: Runner, landlordId: string, amount: number, period: string): Promise<string[]> {
        const into = await this.bank.depositPrimary(tx, landlordId, amount, { kind: 'rent', note: `Rent from ${r.handle}, ${periodName(period)}`, runnerId: r.id, byName: atHandle(r) });
        return into ? [into.id] : [];
    }

    /**
     * Pays a month's living costs that the month start couldn't, from one of the runner's
     * accounts. Their player or an admin. Earlier months stay owed until they're paid. From the
     * rent account of where they live, only the rent, out of their own money there.
     */
    async payBill(user: Me, runnerId: string, { month, accountId }: PayBillInput, now = Date.now()) {
        const paidFrom = await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly', billed: true } });
            if (!monthly?.rent) throw new BadRequestException(`Nothing to pay for ${periodName(month)}.`);
            if (monthly.paidAt) throw new ConflictException(`${periodName(month)} is paid already.`);
            const left = owedOf(monthly);
            const who = { runnerId, byName: atHandle(runner), byUserId: user.id };
            if (monthly.rentPart) {
                const rentAccount = (await rentAccountsOf(tx, [runnerId])).get(runnerId);
                const payments = [...paymentsOf(monthly.payments)];
                const told: string[] = [];
                if (rentAccount?.id === accountId) {
                    if (!left.rent) throw new BadRequestException(`The rent for ${periodName(month)} is paid. The rest comes out of another account.`);
                    await this.bank.debitRent(tx, rentAccount, runnerId, left.rent, { kind: 'bills', note: `Rent, ${periodName(month)}`, ...who });
                    payments.push({ part: 'rent', accountId, amount: left.rent });
                    left.living = -left.living;
                } else {
                    const account = await this.bank.payingFrom(user, runnerId, accountId, tx);
                    if (!account) throw new BadRequestException('Pick which account it comes out of.');
                    await this.bank.debit(tx, account.id, left.total, { kind: 'bills', note: left.living ? billNote(month, monthly.first) : `Rent, ${periodName(month)}`, ...who });
                    if (left.rent) payments.push({ part: 'rent', accountId, amount: left.rent });
                    if (left.living) payments.push({ part: 'living', accountId, amount: left.living });
                }
                if (left.rent && monthly.landlordId) told.push(...(await this.payLandlord(tx, runner, monthly.landlordId, left.rent, month)));
                const settled = left.living >= 0;
                await tx.downtimeEntry.update({ where: { id: monthly.id }, data: { payments: payments as unknown as Prisma.InputJsonValue, ...(settled && { paidAccountId: accountId, paidAt: new Date(now) }) } });
                return [accountId, ...told];
            }
            const account = await this.bank.payingFrom(user, runnerId, accountId, tx);
            if (!account) throw new BadRequestException('Pick which account it comes out of.');
            await this.bank.debit(tx, account.id, monthly.rent, { kind: 'bills', note: billNote(month, monthly.first), ...who });
            await tx.downtimeEntry.update({ where: { id: monthly.id }, data: { paidAccountId: account.id, paidAt: new Date(now) } });
            return [account.id];
        });
        await this.bank.tellHolders(paidFrom, [user.id]);
    }

    /** DT for finishing a gig, in the transaction that completes it. Counts as having played that month. */
    async forGig(tx: Tx, runners: Runner[], gigName: string, now = Date.now()): Promise<Map<string, number>> {
        const zones = await zonesOf(tx, [...new Set(runners.flatMap((r) => (r.ownerId ? [r.ownerId] : [])))]);
        const earned = new Map<string, number>();
        const perks = await perksOf(tx, runners);
        for (const r of runners) {
            if (!r.ownerId) continue;
            const month = periodAt(now, zones.get(r.ownerId)!);
            await tx.runner.update({ where: { id: r.id }, data: { lastGigMonth: month } });
            // A month on found resources earns gig DT at that lifestyle
            const found = (await tx.downtimeEntry.findFirst({ where: { runnerId: r.id, month, kind: 'monthly' }, select: { found: true } }))?.found ?? null;
            const { dtGig } = totals(choiceOf(r, perksFor(perks, r.id), found));
            if (!dtGig) continue;
            await tx.downtimeEntry.create({ data: { runnerId: r.id, month, amount: dtGig, kind: 'gig', note: gigName } });
            earned.set(r.id, dtGig);
        }
        return earned;
    }

    /**
     * Both private panels on a runner's profile (DT and Humanity), sharing what they both need
     * (their month, their crew's perks). Only call for their player or an admin.
     */
    async panels(r: Runner, now = Date.now()): Promise<{ downtime: DowntimeView; humanity: HumanityView }> {
        const shared = await this.panelContext(r, now);
        const [downtime, humanity] = await Promise.all([this.view(r, now, shared), this.humanityView(r, now, shared)]);
        return { downtime, humanity };
    }

    /** What both panels need: the runner's DT month and their crew's perks. */
    private async panelContext(r: Runner, now: number): Promise<PanelContext> {
        const [month, perks] = await Promise.all([this.period(this.prisma, r.ownerId!, now), perksOf(this.prisma, [r])]);
        return { month, perks: perksFor(perks, r.id) };
    }

    /** The private panel on a runner's profile. Only call for their player or an admin. */
    async view(r: Runner, now = Date.now(), shared?: PanelContext): Promise<DowntimeView> {
        const { month, perks } = shared ?? (await this.panelContext(r, now));
        const [entries, discounts, past, owed, recent, activities, cutWork, cut] = await Promise.all([
            this.prisma.downtimeEntry.findMany({ where: { runnerId: r.id, month }, orderBy: { createdAt: 'desc' } }),
            this.discountsOf(this.prisma, [r]),
            this.prisma.downtimeEntry.groupBy({ by: ['month'], where: { runnerId: r.id, month: { lt: month } }, orderBy: { month: 'desc' } }),
            owedBills(this.prisma, r.id),
            this.prisma.downtimeEntry.findMany({ where: { runnerId: r.id }, orderBy: { createdAt: 'desc' }, take: RECENT_ENTRIES }),
            activitiesFor(this.prisma, r),
            cutActivity(this.prisma, r.id),
            zonesOf(this.prisma, [r.ownerId]).then((zones) => cutFor(this.prisma, r.id, month, zones.get(r.ownerId!)!, now)),
        ]);
        const monthly = entries.find((e) => e.kind === 'monthly');
        const choice = choiceOf(r, perks);
        const discount = discounts.get(r.id) ?? NO_DISCOUNT;
        return {
            month,
            ...choice,
            crewHomeId: r.crewHomeId,
            found: r.foundLifestyle,
            starting: !r.downtimeGrantedFor,
            totals: totals(choice, discount),
            discount,
            morale: perks.morale !== null,
            balance: entries.reduce((sum, e) => sum + e.amount, 0),
            thisMonth: await this.start(monthly),
            owed,
            canSkip: !!monthly?.skippable && !entries.some((e) => e.kind === 'spend'),
            entries: entries.map(entryView),
            recent: recent.map((e) => ({ ...entryView(e), month: e.month })),
            pastMonths: past.map((p) => p.month),
            activities: cutWork ? [cutWork, ...activities] : activities,
            cut,
        };
    }

    /**
     * Found resources: a lifestyle the runner came by. The next month start gives its DT and
     * Humanity and charges no lifestyle (rent as usual), then it's gone. Null takes it back.
     */
    async setFound(user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, lifestyle: string | null): Promise<void> {
        if (lifestyle && !LIFESTYLES.some((l) => l.key === lifestyle)) throw new BadRequestException('No such lifestyle.');
        const runner = await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
            const runner = await tx.runner.findUnique({ where: { id: runnerId } });
            if (!runner) throw new NotFoundException('No such runner.');
            if (!runner.ownerId) throw new BadRequestException('NPCs have no downtime.');
            if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
            await tx.runner.update({ where: { id: runnerId }, data: { foundLifestyle: lifestyle } });
            return runner;
        });
        // The bills account's goal drops the lifestyle while it's pending
        this.bank.tell([runner.ownerId]);
    }

    /** An earlier month from the runner's log, for looking back. Their player or an admin. */
    async month(user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, month: string): Promise<DowntimeMonthView> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no downtime.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const entries = await this.prisma.downtimeEntry.findMany({ where: { runnerId, month }, orderBy: { createdAt: 'desc' } });
        return {
            month,
            start: await this.start(entries.find((e) => e.kind === 'monthly')),
            balance: entries.reduce((sum, e) => sum + e.amount, 0),
            entries: entries.map(entryView),
        };
    }

    /** What a month's start paid and asked for, from its entry. */
    private async start(monthly: DowntimeEntry | undefined): Promise<DowntimeStart | null> {
        if (!monthly) return null;
        const paidIds = monthly.paidAt ? [...new Set([...paymentsOf(monthly.payments).map((p) => p.accountId), ...(monthly.paidAccountId ? [monthly.paidAccountId] : [])])] : [];
        const names = paidIds.length ? await this.prisma.bankAccount.findMany({ where: { id: { in: paidIds } }, select: { id: true, name: true } }) : [];
        const paidFrom = paidIds.length ? paidIds.map((id) => names.find((n) => n.id === id)?.name ?? 'an account').join(' and ') : null;
        return {
            dt: monthly.amount,
            due: monthly.rent ?? 0,
            humanity: monthly.humanity ?? 0,
            skipped: !!monthly.note,
            restore: monthly.restoreDice,
            moraleSaved: monthly.moraleSaved ?? 0,
            first: monthly.first,
            found: monthly.found,
            bill: monthly.billed && monthly.rent ? { paidFrom } : null,
        };
    }

    /** The runner, if `user` may touch their DT, with the row locked and the current month's balance. */
    private async open(tx: Tx, user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, now: number) {
        await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
        const runner = await tx.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no downtime.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const month = await this.period(tx, runner.ownerId, now);
        const { _sum } = await tx.downtimeEntry.aggregate({ where: { runnerId, month }, _sum: { amount: true } });
        return { runner, month, balance: _sum.amount ?? 0 };
    }

    /** A player recording what they spent DT on. Their player or an admin. Can't go below 0. */
    async spend(user: Me, runnerId: string, input: DowntimeInput, now = Date.now()) {
        await this.spent(user, runnerId, input, now);
    }

    /** spend(), giving back the log entry it made */
    private spent(user: Me, runnerId: string, { amount, note, activityId }: DowntimeInput, now: number): Promise<string> {
        return this.prisma.$transaction(async (tx) => {
            const { runner, month, balance } = await this.open(tx, user, runnerId, now);
            if (amount > balance) throw new BadRequestException(voice.notEnoughDt(balance));
            // On an activity from the list: one they can pick, and the roll it makes, for Roll with Quinn
            const onCut = activityId === CUT_ACTIVITY;
            const activity = onCut ? await cutActivity(tx, runnerId) : activityId ? (await activitiesFor(tx, runner)).find((a) => a.id === activityId) : null;
            if (activityId && !activity) throw new BadRequestException('No such activity.');
            if (onCut) await checkCutSpend(tx, runnerId, month, amount);
            const roll: EntryRoll | null = activity?.dice ? { dice: activity.dice, use: activity.rollUse, band: activity.band } : null;
            const entry = await tx.downtimeEntry.create({ data: { runnerId, month, amount: -amount, kind: 'spend', note, activityId: onCut ? null : (activity?.id ?? null), adminCut: onCut, ...(roll && { roll: roll as object }), createdBy: user.id } });
            return entry.id;
        });
    }

    /**
     * Spending DT as part of something else's write (inventing, say), in its transaction: this
     * month's, by their player or an admin, never below 0.
     */
    async spendWithin(tx: Tx, user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, amount: number, note: string, now = Date.now()) {
        const { month, balance } = await this.open(tx, user, runnerId, now);
        if (amount > balance) throw new BadRequestException(voice.notEnoughDt(balance));
        await tx.downtimeEntry.create({ data: { runnerId, month, amount: -amount, kind: 'spend', note, createdBy: user.id } });
    }

    /**
     * Adding DT as part of something else's write (a grant, a coupon), in its transaction: onto
     * this month's, for the runner's player or an admin.
     */
    async addWithin(tx: Tx, user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, amount: number, note: string, now = Date.now()) {
        const { month } = await this.open(tx, user, runnerId, now);
        await tx.downtimeEntry.create({ data: { runnerId, month, amount, kind: 'admin', note, createdBy: user.id } });
    }

    /** Admins adding DT by hand. */
    async add(user: Me, runnerId: string, { amount, note }: DowntimeInput, now = Date.now()) {
        if (!user.isAdmin) throw new ForbiddenException();
        await this.prisma.$transaction(async (tx) => {
            const { month } = await this.open(tx, user, runnerId, now);
            await tx.downtimeEntry.create({ data: { runnerId, month, amount, kind: 'admin', note, createdBy: user.id } });
        });
    }

    /**
     * Skipping a month after not playing the one before: no DT from it, nothing due (but the rent
     * on a room in a place another runner owns, which is theirs). `forMonth`
     * is the month a DM's button was for, so an old button can't skip a new month.
     */
    async skip(user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string, forMonth?: string, now = Date.now()): Promise<{ handle: string; month: string }> {
        const done = await this.prisma.$transaction(async (tx) => {
            const { runner, month } = await this.open(tx, user, runnerId, now);
            if (forMonth && forMonth !== month) throw new BadRequestException(voice.dtMonthOver);
            const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly', skippable: true } });
            if (!monthly) throw new BadRequestException(voice.dtNothingToSkip);
            if (await tx.downtimeEntry.count({ where: { runnerId, month, kind: 'spend' } })) throw new BadRequestException(voice.dtAlreadySpent);
            // Rent that goes to another runner is still theirs
            const kept = monthly.landlordId ? (monthly.rentPart ?? 0) : 0;
            const payments = paymentsOf(monthly.payments);
            const keptPaid = payments.filter((p) => kept && p.part === 'rent');
            await tx.downtimeEntry.update({
                where: { id: monthly.id },
                data: { amount: 0, rent: kept, subscriptions: null, renewed: Prisma.DbNull, humanity: 0, restore: null, restoreDice: null, moraleSaved: null, found: null, skippable: false, home: Prisma.JsonNull, rentPart: kept || null, payments: keptPaid.length ? (keptPaid as unknown as Prisma.InputJsonValue) : Prisma.DbNull, paidAccountId: keptPaid[0]?.accountId ?? null, paidAt: keptPaid.length ? (monthly.paidAt ?? new Date(now)) : null, note: 'Skipped: no game last month', createdBy: user.id },
            });
            // Moves since the 1st changed it too: what they changed for gigs stays
            for (const e of await tx.downtimeEntry.findMany({ where: { runnerId, month, kind: 'admin', home: { not: Prisma.AnyNull } } })) {
                const { gigs } = e.home as unknown as MovedHome;
                if (gigs) await tx.downtimeEntry.update({ where: { id: e.id }, data: { amount: gigs, home: { month: 0, gigs } } });
                else await tx.downtimeEntry.delete({ where: { id: e.id } });
            }
            // Yearly subscriptions it renewed are back to what they were paid through
            for (const x of renewedOf(monthly.renewed)) await tx.subscription.updateMany({ where: { id: x.id, runnerId }, data: { paidThrough: x.was } });
            // Found resources it used come back for next month, unless they've found others since
            if (monthly.found && !runner.foundLifestyle) await tx.runner.update({ where: { id: runnerId }, data: { foundLifestyle: monthly.found } });
            // Living costs already paid for it come back: to the account they came from while it's open, or the primary one
            const refunded: string[] = [];
            const paid = monthly.rentPart ? payments.filter((p) => !keptPaid.includes(p)) : monthly.paidAccountId && monthly.rent ? [{ part: 'living' as const, accountId: monthly.paidAccountId, amount: monthly.rent }] : [];
            const rentAccount = paid.length ? (await rentAccountsOf(tx, [runnerId])).get(runnerId) : undefined;
            for (const p of paid) {
                const entry = { kind: 'bills' as const, note: `${billNote(month)}, back for skipping`, runnerId, byName: atHandle(runner), byUserId: user.id };
                const from = await tx.bankAccount.findUnique({ where: { id: p.accountId } });
                // Into a rent account only while they live there, as their own money
                if (from && !from.closedAt && (!from.rentForId || from.id === rentAccount?.id)) {
                    await tx.bankEntry.create({ data: { accountId: from.id, amount: p.amount, ...entry, ...(from.rentForId && { shareRunnerId: runnerId }) } });
                    refunded.push(from.id);
                } else {
                    const into = await this.bank.depositPrimary(tx, runnerId, p.amount, entry);
                    if (into) refunded.push(into.id);
                }
            }
            // The month's Humanity change, any crew roll recorded and its long term effects go with it
            const changes = await tx.humanityEntry.findMany({ where: { runnerId, month, kind: { in: ['monthly', 'crew', 'environment'] } } });
            if (changes.length && runner.humanity !== null && runner.humanityMax !== null) {
                const undone = applyHumanity(runner.humanity, runner.humanityMax, -changes.reduce((sum, c) => sum + c.amount, 0));
                await tx.runner.update({ where: { id: runnerId }, data: { humanity: undone } });
                await tx.humanityEntry.deleteMany({ where: { id: { in: changes.map((c) => c.id) } } });
            }
            return { handle: runner.handle, month, ownerId: runner.ownerId, refunded };
        });
        // A bill to pay is gone, or money came back
        await this.bank.tellHolders(done.refunded, [done.ownerId]);
        return { handle: done.handle, month: done.month };
    }

    // Humanity: their player sets it and records changes; living moves it each month

    /** Their Humanity panel. Only call for their player or an admin. */
    async humanityView(r: Runner, now = Date.now(), shared?: PanelContext): Promise<HumanityView> {
        const { month, perks } = shared ?? (await this.panelContext(r, now));
        const [monthly, entries, applied, effectsDone] = await Promise.all([
            this.prisma.downtimeEntry.findFirst({ where: { runnerId: r.id, month, kind: 'monthly' } }),
            // The latest three; the rest are in the history (humanityHistory)
            this.prisma.humanityEntry.findMany({ where: { runnerId: r.id, kind: { not: 'cyberware' } }, orderBy: { createdAt: 'desc' }, take: 4 }),
            this.prisma.humanityEntry.count({ where: { runnerId: r.id, month, kind: 'monthly' } }),
            this.prisma.humanityEntry.count({ where: { runnerId: r.id, month, kind: 'environment' } }),
        ]);
        const choice = choiceOf(r, perks);
        const dice = monthly?.restoreDice ?? null;
        return {
            current: r.humanity,
            max: r.humanityMax,
            base: r.humanityBase,
            cyberware: r.cyberware,
            borgware: r.borgware,
            borgwareOn: r.borgwareOn,
            chromeLoss: r.chromeLoss,
            monthly: totals(choice).humanity,
            restore: dice && monthly?.restore === null ? { dice, max: restoreMax(dice) } : null,
            restored: monthly?.restore ?? null,
            pending: r.humanity !== null && monthly && !monthly.note && monthly.humanity && !applied ? monthly.humanity : null,
            entries: entries.slice(0, 3).map(humanityEntryView),
            more: entries.length > 3,
            effectsDue: effectsDue(r, monthly, !!effectsDone) ? previousPeriod(month) : null,
            effectsSuggested: effectsDue(r, monthly, !!effectsDone) ? await this.suggested(r, month, now) : [],
        };
    }

    /** The player's runners whose long term effects for this month are still to tick (see HumanityDue), for the window that asks. */
    async humanityDue(userId: string, now = Date.now()): Promise<HumanityDue[]> {
        const runners = await this.prisma.runner.findMany({ where: { ownerId: userId, status: 'active', humanity: { not: null }, humanityMax: { not: null } }, orderBy: { createdAt: 'asc' } });
        if (!runners.length) return [];
        const month = await this.period(this.prisma, userId, now);
        const ids = runners.map((r) => r.id);
        const [monthlies, done] = await Promise.all([
            this.prisma.downtimeEntry.findMany({ where: { runnerId: { in: ids }, month, kind: 'monthly' } }),
            this.prisma.humanityEntry.findMany({ where: { runnerId: { in: ids }, month, kind: 'environment' }, select: { runnerId: true } }),
        ]);
        const due = runners
            .filter((r) => effectsDue(r, monthlies.find((m) => m.runnerId === r.id), done.some((d) => d.runnerId === r.id)))
            .map(async (r) => ({ id: r.id, handle: r.handle, slug: r.slug, imageId: r.imageId, current: r.humanity!, max: r.humanityMax!, month, about: previousPeriod(month), suggested: await this.suggested(r, month, now) }));
        return Promise.all(due);
    }

    /** The long term effects the board can tick for the month just gone (shared/humanity-effects.ts suggestedEffects) */
    private async suggested(r: Runner, month: string, now: number): Promise<string[]> {
        const about = previousPeriod(month);
        const [gone, spends] = await Promise.all([
            this.prisma.downtimeEntry.findFirst({ where: { runnerId: r.id, month: about, kind: 'monthly' } }),
            this.prisma.downtimeEntry.count({ where: { runnerId: r.id, month: about, kind: 'spend' } }),
        ]);
        const late = gone?.billed && gone.rent && !gone.note ? daysUnpaid(gone.createdAt.getTime(), gone.paidAt?.getTime() ?? now) >= GRACE_DAYS : false;
        // Open at some point in that month: had before this one started, and not treated before it began
        const started = await this.prisma.downtimeEntry.findFirst({ where: { runnerId: r.id, month, kind: 'monthly' }, select: { createdAt: true } });
        const injured = gone
            ? !!(await this.prisma.criticalInjury.findFirst({ where: { runnerId: r.id, createdAt: { lt: started?.createdAt ?? new Date(now) }, OR: [{ treatedAt: null }, { treatedAt: { gte: gone.createdAt } }] }, select: { id: true } }))
            : false;
        return suggestedEffects({ lifestyle: r.foundLifestyle ?? r.lifestyle, living: r.living, roles: [r.role, ...stringList(r.extraRoles)], starved: !!late, noActivities: !!gone && !gone.note && !spends, injured });
    }

    /** Every change to their Humanity, newest first, for the history window. Their player or an admin. */
    async humanityHistory(user: Pick<Me, 'id' | 'isAdmin'>, runnerId: string): Promise<HumanityView['entries']> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId }, select: { ownerId: true } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no Humanity.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        // Cyberware going in and out isn't history: the card shows how many pieces there are now
        const entries = await this.prisma.humanityEntry.findMany({ where: { runnerId, kind: { not: 'cyberware' } }, orderBy: { createdAt: 'desc' }, take: 500 });
        return entries.map(humanityEntryView);
    }

    /**
     * A month's living and lifestyle change, applied and recorded. Recorded even when the maximum
     * leaves nothing to add, so it's never applied twice. Their Humanity after it.
     */
    private async applyMonthly(tx: Tx, runnerId: string, current: number, max: number, change: number, month: string): Promise<number> {
        const next = applyHumanity(current, max, change);
        if (next !== current) await tx.runner.update({ where: { id: runnerId }, data: { humanity: next } });
        await tx.humanityEntry.create({ data: { runnerId, amount: next - current, kind: 'monthly', month, note: next - current === change ? 'Living and lifestyle' : `Living and lifestyle (${signed(change)}, kept to the maximum)` } });
        return next;
    }

    /**
     * This month's living and lifestyle change, for a runner whose Humanity wasn't tracked when the
     * month started. Once a month: refused if the month start applied it, or this already did.
     */
    async applyMonthHumanity(user: Me, runnerId: string, now = Date.now()) {
        await this.monthHumanity(user, runnerId, now, (tx, runner, change, month) => this.applyMonthly(tx, runnerId, runner.humanity!, runner.humanityMax!, change, month));
    }

    /**
     * Leaves this month's living change out, for a runner whose Humanity as set already counts it:
     * a line of 0 in the history saying so, and it isn't asked about again this month.
     */
    async dismissMonthHumanity(user: Me, runnerId: string, now = Date.now()) {
        await this.monthHumanity(user, runnerId, now, (tx, _runner, change, month) =>
            tx.humanityEntry.create({ data: { runnerId, amount: 0, kind: 'monthly', month, note: `Living and lifestyle (${signed(change)}) left out: already counted`, createdBy: user.id } }),
        );
    }

    /** This month's living change still to apply or leave out, once a month. */
    private async monthHumanity(user: Me, runnerId: string, now: number, then: (tx: Tx, runner: Runner, change: number, month: string) => Promise<unknown>) {
        await this.prisma.$transaction(async (tx) => {
            const { runner, month } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
            const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly' } });
            if (!monthly || monthly.note || !monthly.humanity) throw new BadRequestException('No living change to apply this month.');
            if (await tx.humanityEntry.count({ where: { runnerId, month, kind: 'monthly' } })) throw new ConflictException("This month's living change is already applied or left out.");
            await then(tx, runner, monthly.humanity, month);
        });
    }

    /**
     * Their player (or an admin) setting or correcting Humanity, their starting Humanity (EMP × 10)
     * and how many pieces of cyberware they have. The maximum is the start less 2 a piece.
     */
    async setHumanity(user: Me, runnerId: string, input: HumanitySetInput, now = Date.now()) {
        await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            const { current, base } = input;
            const cyberware = input.cyberware ?? runner.cyberware;
            const borgwareOn = input.borgwareOn ?? runner.borgwareOn;
            const borgware = borgwareOn ? (input.borgware ?? runner.borgware) : 0;
            const manual = input.chromeLoss === undefined ? runner.chromeLoss : input.chromeLoss;
            if (chromeRoom(base, cyberware, borgware, manual) < 0) throw new BadRequestException(`That much chrome takes more than ${base} Humanity.`);
            const max = humanityMaxFrom(base, cyberware, borgware, manual);
            if (current > max) throw new BadRequestException(`Humanity can't be above its maximum (${max}).`);
            if (runner.humanity === current && runner.humanityBase === base && runner.cyberware === cyberware && runner.borgware === borgware && runner.borgwareOn === borgwareOn && runner.chromeLoss === manual && runner.humanityMax === max) return;
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: current, humanityBase: base, cyberware, borgware, borgwareOn, chromeLoss: manual, humanityMax: max } });
            const pieces = (n: number, of: string) => `${n} piece${n === 1 ? '' : 's'} of ${of}`;
            const less = manual !== null ? `less ${manual} for chrome, set by hand` : [cyberware && pieces(cyberware, 'cyberware'), borgware && pieces(borgware, 'borgware')].filter(Boolean).join(' and ').replace(/^(.)/, 'less $1');
            const chrome = ` (original ${base}${less ? `, ${less}` : ''})`;
            await tx.humanityEntry.create({ data: { runnerId, amount: current - (runner.humanity ?? current), kind: 'set', note: `Set to ${current} of ${max}${chrome}`, createdBy: user.id } });
        });
    }

    // Cyberware: counted (the character sheet has the list), 2 off the maximum a piece. Not kept in
    // the history: the card shows how many there are now. Humanity Loss rolled for a piece is.

    /**
     * A piece going in: 2 off their maximum, and any Humanity Loss off their Humanity (a line in the
     * history). With `roll`, Quinn rolls the Humanity Loss first (Roll with Quinn), checked for room
     * before it rolls; what it rolled comes back.
     */
    async installCyberware(user: Me, runnerId: string, { humanityLoss: typed, note, borg, roll: dice, fixed }: CyberwareInstallInput, now = Date.now()): Promise<QuinnRoll | null> {
        let rolled: QuinnRoll | null = null;
        if (dice) {
            const runner = await this.rollerRunner(user, runnerId);
            if (runner.humanity === null || runner.humanityBase === null) throw new BadRequestException('Set their Humanity first.');
            if (borg && !runner.borgwareOn) throw new BadRequestException('Turn borgware on under Edit first.');
            if (chromeRoom(runner.humanityBase, runner.cyberware + (borg ? 0 : 1), runner.borgware + (borg ? 1 : 0), shiftLoss(runner.chromeLoss, !!borg, 1)) < 0) throw new BadRequestException('Their maximum Humanity has no room for another piece.');
            rolled = await this.dice!.roll(user.id, dice, `${runner.handle}: Humanity Loss for ${note || (borg ? 'borgware' : 'cyberware')}`);
        }
        const humanityLoss = rolled ? rolled.total : typed;
        const how = rolled ? ` (rolled on ${rolled.dice} with Quinn)` : fixed ? ' (the fixed number, not rolled)' : '';
        await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityBase === null) throw new BadRequestException('Set their Humanity first.');
            if (borg && !runner.borgwareOn) throw new BadRequestException('Turn borgware on under Edit first.');
            const [cyberware, borgware] = borg ? [runner.cyberware, runner.borgware + 1] : [runner.cyberware + 1, runner.borgware];
            if (Math.max(cyberware, borgware) > MAX_CYBERWARE) throw new BadRequestException(`${MAX_CYBERWARE} pieces at most.`);
            // Set by hand: moved by the piece's 2 or 4, which they can change for chrome that costs less
            const manual = shiftLoss(runner.chromeLoss, !!borg, 1);
            if (chromeRoom(runner.humanityBase, cyberware, borgware, manual) < 0) throw new BadRequestException('Their maximum Humanity has no room for another piece.');
            const max = humanityMaxFrom(runner.humanityBase, cyberware, borgware, manual);
            const next = applyHumanity(runner.humanity, max, -humanityLoss);
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: next, humanityMax: max, cyberware, borgware, chromeLoss: manual } });
            if (humanityLoss) await tx.humanityEntry.create({ data: { runnerId, amount: next - runner.humanity, kind: 'change', note: `${note || (borg ? 'Borgware' : 'Cyberware')}: ${humanityLoss} Humanity Loss${how}`, createdBy: user.id } });
        });
        return rolled;
    }

    /** A piece coming out: 2 back on their maximum. The Humanity it cost doesn't come back. */
    async removeCyberware(user: Me, runnerId: string, { borg }: CyberwareRemoveInput, now = Date.now()) {
        await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityBase === null) throw new BadRequestException('Set their Humanity first.');
            if (!(borg ? runner.borgware : runner.cyberware)) throw new BadRequestException(borg ? 'No borgware counted.' : 'No cyberware counted.');
            const [cyberware, borgware] = borg ? [runner.cyberware, runner.borgware - 1] : [runner.cyberware - 1, runner.borgware];
            const manual = shiftLoss(runner.chromeLoss, !!borg, -1);
            await tx.runner.update({ where: { id: runnerId }, data: { humanityMax: humanityMaxFrom(runner.humanityBase, cyberware, borgware, manual), cyberware, borgware, chromeLoss: manual } });
        });
    }

    /** A change recorded by hand, kept between 0 and the maximum. */
    async changeHumanity(user: Me, runnerId: string, { amount, note }: HumanityChangeInput, now = Date.now()) {
        await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
            const next = applyHumanity(runner.humanity, runner.humanityMax, amount);
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: next } });
            await tx.humanityEntry.create({ data: { runnerId, amount: next - runner.humanity, kind: 'change', note, createdBy: user.id } });
        });
    }

    // The Mission Kit's Humanity Loss and Gain: incidents as they happen, and each month's Long Term
    // Environmental Effects. The board says what to roll; the player rolls, or Quinn does.

    /**
     * An incident from the table: what its dice came to off their Humanity (a Loss) or onto it, up to
     * their maximum (a Gain). With `roll`, Quinn rolls the dice first, checked before it rolls; what it
     * rolled comes back. A day partying counts once a week, partying hard once a month.
     */
    async recordIncident(user: Me, runnerId: string, { effect, amount, roll, note }: HumanityIncidentInput, now = Date.now()): Promise<QuinnRoll | null> {
        const e = incidentOf(effect);
        if (!e) throw new BadRequestException('No such incident.');
        const dice = `${e.dice}d6`;
        let rolled: QuinnRoll | null = null;
        if (roll) {
            const runner = await this.rollerRunner(user, runnerId);
            if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
            await this.incidentLimit(this.prisma, runnerId, e, await this.period(this.prisma, runner.ownerId!, now), now);
            rolled = await this.dice!.roll(user.id, dice, `${runner.handle}: ${e.text}`);
        }
        const total = rolled ? rolled.total : amount!;
        if (!fitsDice(e.dice, total)) throw new BadRequestException(`${dice} can't come to ${total}.`);
        const extra = note?.trim();
        await this.prisma.$transaction(async (tx) => {
            const { runner, month } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
            await this.incidentLimit(tx, runnerId, e, month, now);
            const next = applyHumanity(runner.humanity, runner.humanityMax, e.side === 'loss' ? -total : total);
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: next } });
            await tx.humanityEntry.create({
                data: { runnerId, amount: next - runner.humanity, kind: 'incident', month, effects: [e.key], createdAt: new Date(now), note: `${e.text}${extra ? ` (${extra})` : ''}: rolled ${total} on ${dice}${rolled ? ' (Quinn)' : ''}`, createdBy: user.id },
            });
        });
        return rolled;
    }

    /** Refuses an incident that counts once a week or a month and already has. */
    private async incidentLimit(db: Db, runnerId: string, e: HumanityEffect, month: string, now: number) {
        if (!e.limit) return;
        const when = e.limit === 'week' ? { createdAt: { gt: new Date(now - 7 * 86_400_000) } } : { month };
        if (await db.humanityEntry.count({ where: { runnerId, kind: 'incident', effects: { has: e.key }, ...when } })) throw new ConflictException(`${e.text}: once a ${e.limit}, and it's counted already.`);
    }

    /**
     * This month's Long Term Environmental Effects, Loss and Gain together: what the Loss dice came to
     * off their Humanity and the Gain dice onto it, up to the maximum. None ticked is fine, and counts
     * as done. Once a month, once the month has started for them. With `roll`, Quinn rolls both: the
     * month is claimed first, so it's rolled once, and let go again if Quinn couldn't roll.
     */
    async recordEnvironment(user: Me, runnerId: string, { effects, loss, gain, roll }: HumanityEnvironmentInput, now = Date.now()): Promise<{ loss: QuinnRoll | null; gain: QuinnRoll | null; change: number }> {
        const dice = monthlyDice(effects);
        if (!roll) {
            if (!fitsDice(dice.loss, loss ?? 0)) throw new BadRequestException(`${dice.loss}d6 of Loss can't come to ${loss ?? 0}.`);
            if (!fitsDice(dice.gain, gain ?? 0)) throw new BadRequestException(`${dice.gain}d6 of Gain can't come to ${gain ?? 0}.`);
            const change = await this.prisma.$transaction(async (tx) => {
                const { runner, month } = await this.effectsMonth(tx, user, runnerId, now);
                return this.applyEnvironment(tx, runner, month, effects, dice, loss ?? 0, gain ?? 0, false, user.id);
            });
            return { loss: null, gain: null, change };
        }
        const roller = await this.rollerRunner(user, runnerId);
        const claim = await this.prisma.$transaction(async (tx) => {
            const { month } = await this.effectsMonth(tx, user, runnerId, now);
            return tx.humanityEntry.create({ data: { runnerId, amount: 0, kind: 'environment', month, effects, note: 'Long term effects: Quinn is rolling', createdBy: user.id } });
        });
        let lossRoll: QuinnRoll | null = null;
        let gainRoll: QuinnRoll | null = null;
        try {
            if (dice.loss) lossRoll = await this.dice!.roll(user.id, `${dice.loss}d6`, `${roller.handle}: long term effects, Humanity Loss`);
            if (dice.gain) gainRoll = await this.dice!.roll(user.id, `${dice.gain}d6`, `${roller.handle}: long term effects, Humanity Gain`);
        } catch (err) {
            await this.prisma.humanityEntry.delete({ where: { id: claim.id } });
            throw err;
        }
        const change = await this.prisma.$transaction(async (tx) => {
            const { runner } = await this.open(tx, user, runnerId, now);
            await tx.humanityEntry.delete({ where: { id: claim.id } });
            return this.applyEnvironment(tx, runner, claim.month!, effects, dice, lossRoll?.total ?? 0, gainRoll?.total ?? 0, true, user.id);
        });
        return { loss: lossRoll, gain: gainRoll, change };
    }

    /** The runner, locked, if this month's long term effects can be recorded for them now. */
    private async effectsMonth(tx: Tx, user: Me, runnerId: string, now: number) {
        const { runner, month } = await this.open(tx, user, runnerId, now);
        if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
        const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly' } });
        if (!monthly || monthly.first || monthly.note || month < EFFECTS_FROM) throw new BadRequestException('No long term effects to record this month.');
        if (await tx.humanityEntry.count({ where: { runnerId, month, kind: 'environment' } })) throw new ConflictException("This month's long term effects are already recorded.");
        return { runner, month };
    }

    /** The month's effects applied and written down. The change it made. */
    private async applyEnvironment(tx: Tx, runner: Runner, month: string, effects: string[], dice: ReturnType<typeof monthlyDice>, loss: number, gain: number, quinn: boolean, by: string): Promise<number> {
        const next = applyHumanity(runner.humanity!, runner.humanityMax!, gain - loss);
        if (next !== runner.humanity) await tx.runner.update({ where: { id: runner.id }, data: { humanity: next } });
        const parts = [dice.loss && `${loss} Loss on ${dice.loss}d6`, dice.gain && `${gain} Gain on ${dice.gain}d6${dice.goodLife ? ' (the good life included)' : ''}`].filter(Boolean);
        // About the month just gone
        const about = `Long term effects, ${periodName(previousPeriod(month))}`;
        const note = parts.length ? `${about}: rolled ${parts.join(' and ')}${quinn ? ' (Quinn)' : ''}` : `${about}: none`;
        await tx.humanityEntry.create({ data: { runnerId: runner.id, amount: next - runner.humanity!, kind: 'environment', month, effects, note, createdBy: by } });
        return next - runner.humanity!;
    }

    /** What this month's crew Morale Boost roll came to: once a month, up to their maximum. */
    async restoreHumanity(user: Me, runnerId: string, amount: number, now = Date.now(), how = '') {
        await this.prisma.$transaction(async (tx) => {
            const { runner, month } = await this.open(tx, user, runnerId, now);
            if (runner.humanity === null || runner.humanityMax === null) throw new BadRequestException('Set their Humanity first.');
            const monthly = await tx.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly' } });
            if (!monthly?.restoreDice) throw new BadRequestException('No crew Morale Boost roll this month.');
            if (monthly.restore !== null) throw new ConflictException(`This month's crew roll is already recorded: ${monthly.restore}.`);
            if (amount > restoreMax(monthly.restoreDice)) throw new BadRequestException(`${monthly.restoreDice} can't come to ${amount}.`);
            const next = applyHumanity(runner.humanity, runner.humanityMax, amount);
            await tx.downtimeEntry.update({ where: { id: monthly.id }, data: { restore: amount } });
            await tx.runner.update({ where: { id: runnerId }, data: { humanity: next } });
            await tx.humanityEntry.create({ data: { runnerId, amount: next - runner.humanity, kind: 'crew', month, note: `Crew Morale Boost: rolled ${amount} on ${monthly.restoreDice}${how}`, createdBy: user.id } });
        });
    }

    // Roll with Quinn: the board rolls for players who switch it on (QuinnService), and records
    // what it came to. Only their own player, since Quinn posts the roll in their name. Each roll is
    // claimed first (rolledAt), so it's made once however many times it's asked for.

    /** This month's crew Morale Boost roll, made by Quinn and recorded. */
    async rollRestore(user: Me, runnerId: string, now = Date.now()): Promise<QuinnRoll> {
        const runner = await this.rollerRunner(user, runnerId);
        const month = await this.period(this.prisma, runner.ownerId!, now);
        const monthly = await this.prisma.downtimeEntry.findFirst({ where: { runnerId, month, kind: 'monthly' } });
        if (!monthly?.restoreDice) throw new BadRequestException('No crew Morale Boost roll this month.');
        if (monthly.restore !== null) throw new ConflictException(`This month's crew roll is already recorded: ${monthly.restore}.`);
        const rolled = await this.claimed(monthly.id, () => this.dice!.roll(user.id, monthly.restoreDice!, `${runner.handle}: crew Morale Boost, Humanity back`));
        await this.restoreHumanity(user, runnerId, Math.min(rolled.total, restoreMax(monthly.restoreDice)), now, ' (Quinn)');
        return rolled;
    }

    /**
     * An activity's roll, made by Quinn: Humanity back (up to the maximum), or a hustle's pay from
     * the band for their rank (a crew Morale Boost at 6 rolls twice and takes the better; at 8, both),
     * straight into their primary account when they bank. One who doesn't keeps it on their sheet.
     */
    async rollEntry(user: Me, runnerId: string, entryId: string, now = Date.now()): Promise<EntryRolled> {
        const runner = await this.rollerRunner(user, runnerId);
        const entry = await this.prisma.downtimeEntry.findUnique({ where: { id: entryId } });
        if (!entry || entry.runnerId !== runnerId) throw new NotFoundException('No such log entry.');
        const plan = entryRoll(entry.roll);
        if (!plan) throw new BadRequestException('Nothing to roll for that.');
        if (plan.total !== undefined) throw new ConflictException(`Already rolled: ${plan.total}.`);
        const pay = plan.use === 'pay' ? bandPay(plan.band) : null;
        const morale = pay ? perksFor(await perksOf(this.prisma, [runner]), runner.id).morale : null;
        const dice = pay && plan.dice === '1d6' && hustleTwice(morale) ? '2d6' : plan.dice;
        const rolled = await this.claimed(entry.id, () => this.dice!.roll(user.id, dice, `${runner.handle}: ${entry.note ?? 'downtime'}`));
        let paid: number | null = null;
        let banked: EntryRolled['banked'] = null;
        await this.prisma.$transaction(async (tx) => {
            const { runner: locked } = await this.open(tx, user, runnerId, now);
            const done: EntryRoll = { ...plan, dice, total: rolled.total, result: rolled.result, faces: rolled.faces };
            if (pay) done.pay = hustlePay(dice === '2d6' ? rolled.faces : [rolled.total], pay, morale);
            if (plan.use === 'humanity' && locked.humanity !== null && locked.humanityMax !== null) {
                const next = applyHumanity(locked.humanity, locked.humanityMax, rolled.total);
                done.humanity = next - locked.humanity;
                await tx.runner.update({ where: { id: runnerId }, data: { humanity: next } });
                await tx.humanityEntry.create({ data: { runnerId, amount: done.humanity, kind: 'change', note: `${entry.note ?? 'Downtime'}: rolled ${rolled.total} on ${dice} (Quinn)`, createdBy: user.id } });
            }
            paid = done.pay ?? null;
            const into = done.pay ? await this.bank.depositPrimary(tx, runnerId, done.pay, { kind: 'downtime', note: entry.note, runnerId, byName: atHandle(locked), byUserId: user.id }) : null;
            if (into) banked = { account: into.name, amount: done.pay! };
            await tx.downtimeEntry.update({ where: { id: entry.id }, data: { roll: done as object, ...(banked && { bankedAt: new Date() }) } });
        });
        return { ...rolled, pay: paid, banked };
    }

    /** The pay an activity's roll came to, into their primary account, for a roll that didn't bank it (from before rolls banked, or before they banked). Once. */
    async bankEntry(user: Me, runnerId: string, entryId: string): Promise<{ account: string; amount: number }> {
        return this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM downtime_entries WHERE id = ${entryId}::uuid FOR UPDATE`;
            const entry = await tx.downtimeEntry.findUnique({ where: { id: entryId }, include: { runner: true } });
            if (!entry || entry.runnerId !== runnerId) throw new NotFoundException('No such log entry.');
            if (!user.isAdmin && entry.runner.ownerId !== user.id) throw new ForbiddenException();
            const pay = entryRoll(entry.roll)?.pay;
            if (!pay) throw new BadRequestException('No pay to bank for that.');
            if (entry.bankedAt) throw new ConflictException('Already banked.');
            const into = await this.bank.depositPrimary(tx, runnerId, pay, { kind: 'downtime', note: entry.note, runnerId, byName: atHandle(entry.runner), byUserId: user.id });
            if (!into) throw new BadRequestException(`${entry.runner.handle} has no bank account to put it in.`);
            await tx.downtimeEntry.update({ where: { id: entry.id }, data: { bankedAt: new Date() } });
            return { account: into.name, amount: pay };
        });
    }

    /**
     * One-tap hustle, for players who switch it on (with Roll with Quinn): a hustle spent, rolled
     * by Quinn and its pay banked (the roll banks it), in one go. Each step is the usual one with its own guards (the
     * DT checked under the runner's lock, the roll claimed, banked once), in order. The DT is the
     * only step that can refuse the lot; when a later one can't be done the earlier ones stand,
     * `problem` says so, and the log keeps that step's button.
     */
    async hustle(user: Me, runnerId: string, activityId: string, now = Date.now()): Promise<HustleResult> {
        const runner = await this.rollerRunner(user, runnerId);
        const prefs = await this.prisma.userPrefs.findUnique({ where: { userId: user.id }, select: { oneTapHustle: true, quinnDice: true } });
        if (!prefs?.oneTapHustle) throw new BadRequestException('One-tap hustle is off: switch it on on the Me page.');
        // Checked before any DT goes, so a board or player without Quinn doesn't spend for nothing
        if (!prefs.quinnDice || (this.dice as Partial<QuinnService>).available?.() === false) throw new BadRequestException('One-tap hustle needs Roll with Quinn on.');
        const activity = (await activitiesFor(this.prisma, runner)).find((a) => a.id === activityId);
        if (!activity) throw new BadRequestException('No such activity.');
        if (!activity.dice || activity.rollUse !== 'pay') throw new BadRequestException(`${activity.name} has no pay to roll for.`);
        if (activity.needsRank) throw new BadRequestException(`Set ${runner.handle}'s ${activity.role} rank first: the pay depends on it.`);
        if (!bandPay(activity.band)) throw new BadRequestException(`${activity.name} pays nothing at ${runner.handle}'s rank.`);

        const entryId = await this.spent(user, runnerId, { amount: activity.dt, note: activity.note || activity.name, activityId }, now);
        const result: HustleResult = { dt: activity.dt, roll: null, pay: null, banked: null, problem: null };
        const why = (err: unknown) => (err instanceof Error ? err.message.replace(/\.$/, '') : 'something went wrong');
        try {
            const rolled = await this.rollEntry(user, runnerId, entryId, now);
            result.roll = { total: rolled.total, result: rolled.result, posted: rolled.posted };
            result.pay = rolled.pay ?? 0;
            result.banked = rolled.banked;
        } catch (err) {
            this.logger.warn(`One-tap hustle: spent, but Quinn didn't roll: ${why(err)}`);
            return { ...result, problem: `${activity.dt} DT spent, but Quinn didn't roll (${why(err)}). roll it from the log.` };
        }
        return result;
    }

    /** The runner, for a roll with Quinn: their own player's, with Roll with Quinn on. */
    private async rollerRunner(user: Pick<Me, 'id'>, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (runner.ownerId !== user.id) throw new ForbiddenException('Only their player can roll for them with Quinn.');
        if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        return runner;
    }

    /** `roll()` once for a log entry: claimed first, and let go again if Quinn couldn't roll. */
    private async claimed(entryId: string, roll: () => Promise<QuinnRoll>): Promise<QuinnRoll> {
        const { count } = await this.prisma.downtimeEntry.updateMany({ where: { id: entryId, rolledAt: null }, data: { rolledAt: new Date() } });
        if (!count) throw new ConflictException('Quinn is already rolling that.');
        try {
            return await roll();
        } catch (err) {
            await this.prisma.downtimeEntry.update({ where: { id: entryId }, data: { rolledAt: null } });
            throw err;
        }
    }
}

/**
 * Whether a runner's long term effects for the month just gone are still to tick: active, Humanity
 * tracked (at its maximum too: there's Loss to count), this month started for them (not their first,
 * not skipped, from EFFECTS_FROM on), and not done.
 */
const effectsDue = (r: Runner, monthly: DowntimeEntry | null | undefined, done: boolean) =>
    r.status === 'active' && r.humanity !== null && r.humanityMax !== null && !!monthly && monthly.month >= EFFECTS_FROM && !monthly.first && !monthly.note && !done;

/** A change to a runner's Humanity, as the card and its history show it. Cyberware lines are left out before this. */
const humanityEntryView = (e: { id: string; amount: number; kind: string; note: string | null; createdAt: Date }): HumanityView['entries'][number] => ({
    id: e.id,
    amount: e.amount,
    kind: e.kind as HumanityView['entries'][number]['kind'],
    note: e.note,
    at: e.createdAt.getTime(),
});
