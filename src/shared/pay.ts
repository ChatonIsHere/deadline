/**
 * An overall pay pot divided between `count` runners in whole eddies. Everyone gets the same,
 * and what's left over goes 1 each from the front of the list. Pass runners oldest first.
 */
export function splitPot(pot: number, count: number): number[] {
    if (count <= 0) return [];
    const base = Math.floor(pot / count);
    const left = pot - base * count;
    return Array.from({ length: count }, (_, i) => base + (i < left ? 1 : 0));
}

/** A percentage share of gig pay, and how much more its account can take (null: no limit). */
export interface PayShare {
    percent: number;
    room: number | null;
}

/** Gig pay as it splits: what each priority account and each share gets, and the primary's rest. */
export interface GigPaySplit {
    priority: number[];
    shares: number[];
    primary: number;
}

/**
 * How a runner's gig pay splits. First the priority accounts fill in order, each up to what its
 * goal still needs (`room`; null for no goal, which skips it). Then the percentage shares are of
 * what's left, each taking no more than its room; what a full account doesn't take is shared
 * over the other shares and the primary's own share, in proportion, round after round. Every
 * part is rounded down to the eddy and the primary takes the rest, so it adds up to the pay.
 * With no goals it's plain percentages of the pay.
 */
export function splitGigPay(pay: number, priority: (number | null)[], shares: PayShare[]): GigPaySplit {
    let left = Math.max(0, Math.floor(pay));
    const first = priority.map((room) => {
        const take = room == null ? 0 : Math.max(0, Math.min(left, Math.floor(room)));
        left -= take;
        return take;
    });
    const rest = left;
    const own = Math.max(0, 100 - shares.reduce((sum, s) => sum + s.percent, 0));
    const amounts: (number | null)[] = shares.map((s) => (s.percent > 0 ? null : 0));
    let pot = rest;
    for (;;) {
        const open = shares.flatMap((s, i) => (amounts[i] === null ? [i] : []));
        const weight = own + open.reduce((sum, i) => sum + shares[i].percent, 0);
        if (!open.length || weight <= 0) break;
        const full = open.filter((i) => shares[i].room != null && (pot * shares[i].percent) / weight > Math.max(0, shares[i].room!));
        if (!full.length) {
            for (const i of open) amounts[i] = (pot * shares[i].percent) / weight;
            break;
        }
        for (const i of full) {
            amounts[i] = Math.max(0, Math.floor(shares[i].room!));
            pot -= amounts[i]!;
        }
    }
    const parts = amounts.map((a) => Math.floor(a ?? 0));
    return { priority: first, shares: parts, primary: rest - parts.reduce((sum, a) => sum + a, 0) };
}
