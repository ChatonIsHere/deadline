import { fromWallTime, wallTime } from './time';

/** How long after a due date a payment still counts as on time */
export const LOAN_GRACE = 24 * 3_600_000;
/** How long before a due date the first reminder goes */
export const LOAN_REMIND_AHEAD = 24 * 3_600_000;
const WEEK = 7 * 24 * 3_600_000;

/**
 * The `n`th weekly due date of a loan that started at `start`: noon on the borrower's clock, on
 * the same day of the week, `n` weeks on. Interest is added at each one too.
 */
export function dueAt(start: number, n: number, tz: string): number {
    const w = wallTime(start, tz);
    const d = new Date(Date.UTC(w.year, w.month - 1, w.day + 7 * n));
    return fromWallTime({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: 12, minute: 0 }, tz);
}

/** How many of a loan's weeks have turned over by `now` (each at noon on its due day): the weeks of interest it should have had. */
export function weeksPassed(start: number, now: number, tz: string): number {
    let k = Math.max(0, Math.floor((now - start) / WEEK) - 1);
    while (dueAt(start, k + 1, tz) <= now) k++;
    return k;
}

export interface LoanFacts {
    amount: number;
    termWeeks: number;
    repayment: 'weekly' | 'end';
    /** Unix ms */
    startedAt: number;
    /** The borrower's time zone */
    tz: string;
    /** Interest added, and when (Unix ms) */
    interest: { amount: number; at: number }[];
    /** Paid back so far */
    repaid: number;
    /** Still owed: principal and interest, less repayments and anything forgiven */
    owed: number;
}

export interface LoanStanding {
    /** Each due date, Unix ms */
    dueDates: number[];
    /** The earliest payment not yet made: which due date (from 1), when, and how much. Null when nothing is owed. */
    next: { n: number; at: number; amount: number } | null;
    /** The next payment is more than a day late */
    overdue: boolean;
}

/**
 * Where a loan stands. Weekly: by each due date, that many equal parts of the principal (the
 * last taking the odd eddies) and all interest added before it should be paid back, so paying
 * early lowers the later ones. End: everything by the last due date. Interest added after the
 * last due date is due straight away.
 */
export function standing(f: LoanFacts, now: number): LoanStanding {
    const dueDates = Array.from({ length: f.termWeeks }, (_, i) => dueAt(f.startedAt, i + 1, f.tz));
    if (f.owed <= 0) return { dueDates, next: null, overdue: false };
    const interestBefore = (at: number) => f.interest.filter((i) => i.at < at).reduce((sum, i) => sum + i.amount, 0);
    for (const [i, at] of dueDates.entries()) {
        const n = i + 1;
        const last = n === f.termWeeks;
        const principal = f.repayment === 'end' ? (last ? f.amount : 0) : Math.floor((f.amount * n) / f.termWeeks);
        const target = principal + (f.repayment === 'end' && !last ? 0 : interestBefore(at));
        const amount = Math.min(f.owed, target - f.repaid);
        if (amount > 0) return { dueDates, next: { n, at, amount }, overdue: now > at + LOAN_GRACE };
    }
    // Everything scheduled is paid, but interest came after the last due date
    const at = dueDates[dueDates.length - 1];
    return { dueDates, next: { n: f.termWeeks, at, amount: f.owed }, overdue: now > at + LOAN_GRACE };
}

/** Which reminder a loan's next payment is at: the day before, on the day, or overdue. Null before all of those. */
export function reminderStage(next: LoanStanding['next'], now: number): 'soon' | 'day' | 'overdue' | null {
    if (!next) return null;
    if (now > next.at + LOAN_GRACE) return 'overdue';
    if (now >= next.at) return 'day';
    if (now >= next.at - LOAN_REMIND_AHEAD) return 'soon';
    return null;
}

/** A reminder's key, which sorts in the order they're sent: "03:2" for the third payment's day-of reminder. */
export const reminderKey = (n: number, stage: 'soon' | 'day' | 'overdue') => `${String(n).padStart(3, '0')}:${stage === 'soon' ? 1 : stage === 'day' ? 2 : 3}`;
