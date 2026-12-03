import { fromWallTime, wallTime } from './time';

/** How long after a due date a payment still counts as on time */
export const LOAN_GRACE = 24 * 3_600_000;
/** How long before a due date the first reminder goes */
export const LOAN_REMIND_AHEAD = 7 * 24 * 3_600_000;

/**
 * The `n`th monthly due date of a loan that started at `start`: noon on the same day of the
 * month on the borrower's clock, or the month's last day when it's shorter (31 January, then 28
 * or 29 February, then 31 March).
 */
export function dueAt(start: number, n: number, tz: string): number {
    const w = wallTime(start, tz);
    const months = w.year * 12 + (w.month - 1) + n;
    const year = Math.floor(months / 12);
    const month = (months % 12) + 1;
    const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return fromWallTime({ year, month, day: Math.min(w.day, last), hour: 12, minute: 0 }, tz);
}

export interface LoanFacts {
    amount: number;
    termMonths: number;
    repayment: 'monthly' | 'end';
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
 * Where a loan stands. Monthly: by each due date, that many equal parts of the principal (the
 * last taking the odd eddies) and all interest added before it should be paid back, so paying
 * early lowers the later ones. End: everything by the last due date. Interest added after the
 * last due date is due straight away.
 */
export function standing(f: LoanFacts, now: number): LoanStanding {
    const dueDates = Array.from({ length: f.termMonths }, (_, i) => dueAt(f.startedAt, i + 1, f.tz));
    if (f.owed <= 0) return { dueDates, next: null, overdue: false };
    const interestBefore = (at: number) => f.interest.filter((i) => i.at < at).reduce((sum, i) => sum + i.amount, 0);
    for (const [i, at] of dueDates.entries()) {
        const n = i + 1;
        const last = n === f.termMonths;
        const principal = f.repayment === 'end' ? (last ? f.amount : 0) : Math.floor((f.amount * n) / f.termMonths);
        const target = principal + (f.repayment === 'end' && !last ? 0 : interestBefore(at));
        const amount = Math.min(f.owed, target - f.repaid);
        if (amount > 0) return { dueDates, next: { n, at, amount }, overdue: now > at + LOAN_GRACE };
    }
    // Everything scheduled is paid, but interest came after the last due date
    const at = dueDates[dueDates.length - 1];
    return { dueDates, next: { n: f.termMonths, at, amount: f.owed }, overdue: now > at + LOAN_GRACE };
}

/** Which reminder a loan's next payment is at: a week before, on the day, or overdue. Null before all of those. */
export function reminderStage(next: LoanStanding['next'], now: number): 'week' | 'day' | 'overdue' | null {
    if (!next) return null;
    if (now > next.at + LOAN_GRACE) return 'overdue';
    if (now >= next.at) return 'day';
    if (now >= next.at - LOAN_REMIND_AHEAD) return 'week';
    return null;
}

/** A reminder's key, which sorts in the order they're sent: "03:2" for the third payment's day-of reminder. */
export const reminderKey = (n: number, stage: 'week' | 'day' | 'overdue') => `${String(n).padStart(2, '0')}:${stage === 'week' ? 1 : stage === 'day' ? 2 : 3}`;
