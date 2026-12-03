// Wills: what a runner's money comes to for each bequest when they die. Fixed sums first, in the
// order they're listed, as far as the money goes; then percentages of what's left, each rounded
// down. Whatever isn't left to anyone (or can't be paid) stays in their accounts.

/** The most bequests one will can have */
export const MAX_BEQUESTS = 10;
/** The longest a will's notes can be */
export const MAX_WILL_NOTE = 2000;

export interface Bequest {
    kind: 'fixed' | 'percent';
    /** Eddies for a fixed sum, a whole percent for a share */
    amount: number;
    /** Whether the heir can take it (a runner who still banks, a crew). One that can't gets nothing, and what it would have had stays. */
    ok?: boolean;
}

/** What each bequest gets out of `estate`, in order. */
export function readWill(estate: number, bequests: Bequest[]): number[] {
    let left = Math.max(0, estate);
    const paid = bequests.map((b) => {
        if (b.kind !== 'fixed') return 0;
        const part = Math.min(b.amount, left);
        left -= part;
        return b.ok === false ? 0 : part;
    });
    const rest = left;
    return paid.map((p, i) => {
        const b = bequests[i];
        if (b.kind !== 'percent') return p;
        return b.ok === false ? 0 : Math.floor((rest * b.amount) / 100);
    });
}
