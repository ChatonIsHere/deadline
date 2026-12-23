/**
 * paid: all of it. unpaid: due, and not paid. late: unpaid past the week's grace, or a loan
 * payment more than a day late. byHand: next month's, for a runner with no bank account. settled:
 * a month that started while they had none, so it was theirs to pay by hand. paying: a loan or
 * payment plan, up to date. covered and short: next month's, and whether the money for it is there now.
 */
export const BILL_STATUSES = ['late', 'unpaid', 'short', 'paying', 'byHand', 'covered', 'settled', 'paid'] as const;
export type BillStatus = (typeof BILL_STATUSES)[number];

export interface BillRow {
    id: string;
    who: { kind: 'runners' | 'crews'; name: string; slug: string };
    /** The runner's player */
    player: string | null;
    /** living: a runner's rent, lifestyle and subscriptions. rent: a crew's HQ. share: a member's part of it */
    kind: 'living' | 'rent' | 'share' | 'loan' | 'plan';
    /** What it is, when the kind doesn't say it all: a loan's lender, a share's crew */
    detail: string | null;
    due: number;
    /** Paid so far, or put by for next month's. Null when the board can't tell */
    paid: number | null;
    status: BillStatus;
    /** Unpaid from an earlier month than the one shown: which, "2026-12" */
    from: string | null;
    /** "Main has 200eb", "250eb due 30 Dec" */
    note: string | null;
}

export interface BillsView {
    /** The month shown, "2026-12" */
    month: string;
    /** Night City's month now. A later one hasn't come out yet */
    current: string;
    /** Every month there is something for, newest first */
    months: string[];
    rows: BillRow[];
}
