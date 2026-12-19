import { z } from 'zod';

// Subscriptions: what a runner pays for every month or year besides where and how they live
// (Trauma Team, apps, an NCART pass, licences). They go on the month start's bill, so they're
// paid, owed or (in a month that can be skipped) handed back with it. Some are free with a good
// enough Lifestyle, or paid by an Exec's Corp, and stay on the list costing nothing.

export type SubscriptionPeriod = 'month' | 'year';

/** Core p. 377: a week to pay a month's living costs, then a Death Save every day until you do */
export const GRACE_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;
/** Days a bill has gone unpaid since the month start billed it */
export const daysUnpaid = (since: number, now = Date.now()) => Math.floor((now - since) / DAY);

export const MAX_SUBSCRIPTIONS = 30;
export const MAX_SUBSCRIPTION_COST = 1_000_000;

/** A compendium entry's unit as a period: "a month", "per month", "monthly subscription", "a year; ..." */
export function periodOfUnit(unit: string | undefined): SubscriptionPeriod | null {
    if (!unit) return null;
    if (/\bmonth|monthly/i.test(unit) && !/one-month|per stop/i.test(unit)) return 'month';
    if (/\ba year\b|yearly|annual/i.test(unit)) return 'year';
    return null;
}

/** Lifestyles, cheapest first, as LIFESTYLES has them (squalid is Kibble, low is Generic Prepak) */
const LIFESTYLE_ORDER = ['squalid', 'low', 'middle', 'high', 'upper'];

/** Entries a Lifestyle includes, from the cheapest that does: the NCART pass from Kibble, Elflines from Generic Prepak */
export const FREE_WITH: Record<string, { from: string; why: string }> = {
    'gear/ncart-monthly-pass': { from: 'squalid', why: 'free with a Kibble Lifestyle or better' },
    'gear/elflines-online-subscription': { from: 'low', why: 'in every Lifestyle from Generic Prepak up' },
};

/** Trauma Team the Corp pays for an Exec: Silver from Rank 6, Executive from Rank 8 */
export const EXEC_COVER: Record<string, number> = { 'gear/trauma-team-silver': 6, 'gear/trauma-team-executive': 8 };

export interface SubscriptionRow {
    id: string;
    entry: string | null;
    cost: number;
    period: string;
    covered: boolean;
    /** Yearly: the last month it's paid for, "2027-11" */
    paidThrough: string | null;
}

/** Why it costs nothing this month, or null when it's charged */
export function freeBecause(s: Pick<SubscriptionRow, 'entry' | 'covered'>, lifestyle: string | null, execRank: number): string | null {
    if (s.covered) return 'paid for by someone else';
    const free = s.entry ? FREE_WITH[s.entry] : undefined;
    if (free && lifestyle && LIFESTYLE_ORDER.indexOf(lifestyle) >= LIFESTYLE_ORDER.indexOf(free.from)) return free.why;
    const rank = s.entry ? EXEC_COVER[s.entry] : undefined;
    if (rank && execRank >= rank) return `paid by the Corp (Exec Rank ${rank}+)`;
    return null;
}

/** "2027-11" plus `n` months */
export function addMonths(month: string, n: number): string {
    const [y, m] = month.split('-').map(Number);
    const i = y * 12 + (m - 1) + n;
    return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
}

/** Charged at the month start of `period`: each monthly one, and each yearly one that's run out */
export function chargeable(s: SubscriptionRow, period: string): boolean {
    return s.period === 'month' || !s.paidThrough || s.paidThrough < period;
}

/** What a month start charges for them, and the yearly ones it renews */
export function subscriptionsDue(subs: SubscriptionRow[], period: string, lifestyle: string | null, execRank: number): { total: number; renewed: SubscriptionRow[] } {
    let total = 0;
    const renewed: SubscriptionRow[] = [];
    for (const s of subs) {
        if (freeBecause(s, lifestyle, execRank) || !chargeable(s, period)) continue;
        total += s.cost;
        if (s.period === 'year') renewed.push(s);
    }
    return { total, renewed };
}

/** A month start's record of the yearly ones it renewed: [{ id, was }] */
export function renewedOf(value: unknown): { id: string; was: string | null }[] {
    return Array.isArray(value) ? value.filter((v): v is { id: string; was: string | null } => !!v && typeof v === 'object' && typeof (v as { id?: unknown }).id === 'string') : [];
}

/** A month's cost of them, for the bills account's goal: yearly ones only in the month they're due */
export const monthlySubscriptions = (subs: SubscriptionRow[], next: string, lifestyle: string | null, execRank: number) => subscriptionsDue(subs, next, lifestyle, execRank).total;

export const subscriptionInput = z.object({
    /** Its compendium entry, "gear/trauma-team-silver", or none for one of their own */
    entry: z.string().max(120).nullable().default(null),
    name: z.string().trim().min(1, 'Name it').max(80),
    cost: z.number().int().min(0).max(MAX_SUBSCRIPTION_COST),
    period: z.enum(['month', 'year']),
    covered: z.boolean().default(false),
    note: z.string().trim().max(200).default(''),
});
export type SubscriptionInput = z.input<typeof subscriptionInput>;

export interface SubscriptionView {
    id: string;
    entry: string | null;
    name: string;
    cost: number;
    period: SubscriptionPeriod;
    covered: boolean;
    note: string;
    /** Why it's free this month, if it is */
    free: string | null;
    /** Yearly: the last month it's paid for */
    paidThrough: string | null;
}

export interface SubscriptionsView {
    subscriptions: SubscriptionView[];
    /** What next month's start adds to the bill */
    nextMonth: number;
}
