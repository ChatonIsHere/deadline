import type { MoneyRange, MoneySeries, MoneySeriesAccount } from '../shared/schemas';
import { fromWallTime, wallTime } from '../shared/time';

const DAY = 86_400_000;

/** Money in or out of one account, as the series reads it */
export interface SeriesEntry {
    accountId: string;
    amount: number;
    at: Date;
}

/** The calendar day an instant falls on, on a clock in `tz`, as that day's UTC midnight (so days step by DAY) */
export const dayOf = (ms: number, tz: string) => {
    const w = wallTime(ms, tz);
    return Date.UTC(w.year, w.month - 1, w.day);
};

/** When a day (a UTC midnight from dayOf) starts on a clock in `tz` */
export const dayStart = (day: number, tz: string) => {
    const d = new Date(day);
    return fromWallTime({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: 0, minute: 0 }, tz);
};

/** The first day a range shows, as a UTC midnight: the last N days, today included. Null for all of it, which starts at the first entry. */
export function firstDay(range: MoneyRange, tz: string, now: number): number | null {
    return range === 'all' ? null : dayOf(now, tz) - (Number(range) - 1) * DAY;
}

/**
 * Each account's balance at the end of every day from `from` to today, on a clock in `tz`: what
 * it held before the range (`opening`), plus everything in or out of it by that day's end, so
 * every point is exactly the sum of the ledger up to then. `entries` are the range's, oldest
 * first. Closed accounts that held nothing and moved nothing in the range are left out.
 */
export function balanceSeries(accounts: MoneySeriesAccount[], opening: Map<string, number>, entries: SeriesEntry[], from: number, tz: string, now: number): MoneySeries {
    const index = new Map(accounts.map((a, i) => [a.id, i]));
    const running = accounts.map((a) => opening.get(a.id) ?? 0);
    const moved = new Set(entries.map((e) => e.accountId));
    const days: { day: string; balances: number[] }[] = [];
    let next = 0;
    for (let day = from, today = dayOf(now, tz); day <= today; day += DAY) {
        const end = dayStart(day + DAY, tz);
        for (; next < entries.length && entries[next].at.getTime() < end; next++) {
            const i = index.get(entries[next].accountId);
            if (i !== undefined) running[i] += entries[next].amount;
        }
        days.push({ day: new Date(day).toISOString().slice(0, 10), balances: [...running] });
    }
    const kept = accounts.flatMap((a, i) => (!a.closed || moved.has(a.id) || days.some((d) => d.balances[i] !== 0) ? [i] : []));
    return {
        accounts: kept.map((i) => accounts[i]),
        days: days.map((d) => {
            const balances = kept.map((i) => d.balances[i]);
            return { day: d.day, total: balances.reduce((sum, n) => sum + n, 0), balances };
        }),
    };
}
