import type { RentShareMode } from '../shared/schemas';

/** A member's share as set: a percent of the rent (0-100), a fixed amount, or an even part of what the others leave. */
export interface RentShareRule {
    runnerId: string;
    mode: RentShareMode;
    value: number | null;
}

/** What fixed amounts and percents take of the rent, before the "rest" shares split what's left. */
const claimed = (rent: number, shares: RentShareRule[]) =>
    shares.reduce((sum, s) => sum + (s.mode === 'fixed' ? (s.value ?? 0) : s.mode === 'percent' ? Math.floor((rent * (s.value ?? 0)) / 100) : 0), 0);

/** Why these shares don't work for this rent, or null when they do. */
export function rentSharesProblem(rent: number, shares: RentShareRule[]): string | null {
    if (new Set(shares.map((s) => s.runnerId)).size !== shares.length) return 'Each runner can only have one share.';
    if (shares.some((s) => s.mode === 'percent' && (s.value === null || s.value > 100))) return 'A percent share needs a percent from 0 to 100.';
    if (shares.some((s) => s.mode === 'fixed' && s.value === null)) return 'A fixed share needs an amount.';
    const taken = claimed(rent, shares);
    if (taken > rent) return `The fixed and percent shares come to ${taken.toLocaleString('en-GB')}eb, more than the ${rent.toLocaleString('en-GB')}eb rent.`;
    return null;
}

/**
 * Each share's part of the rent: fixed amounts as set, percents of the rent (rounded down), then
 * what's left split evenly between the "rest" shares (rounded down, the odd eddies to the first of
 * them). With no "rest" shares, whatever the others leave comes out of the unassigned money.
 * Fixed amounts and percents past the rent are cut down so the parts never add up to more.
 */
export function shareDues(rent: number, shares: RentShareRule[]): Map<string, number> {
    const dues = new Map<string, number>();
    let left = Math.max(0, rent);
    for (const s of shares) {
        if (s.mode === 'rest') continue;
        const want = s.mode === 'fixed' ? (s.value ?? 0) : Math.floor((rent * (s.value ?? 0)) / 100);
        const due = Math.min(Math.max(0, want), left);
        dues.set(s.runnerId, due);
        left -= due;
    }
    const rest = shares.filter((s) => s.mode === 'rest');
    if (rest.length) {
        const each = Math.floor(left / rest.length);
        const odd = left - each * rest.length;
        rest.forEach((s, i) => dues.set(s.runnerId, each + (i === 0 ? odd : 0)));
    }
    return dues;
}

/** One share after a month's rent came out of it. */
export interface ShareCharged {
    runnerId: string;
    handle: string;
    /** Their runner's page, for links */
    slug: string;
    /** Their player, while the runner's active */
    ownerId: string | null;
    /** Its part of the rent */
    part: number;
    before: number;
    after: number;
}

/**
 * What a rent payment out of the rent account left: each share after its part, and what's owed.
 * The rent goes through whenever the account holds all of it, so a share that comes up short is
 * covered by money in the account that's someone else's: credit in other shares, or the
 * unassigned money. `owed` is how much (shares below nothing, and unassigned money below
 * nothing): until it's paid in, the account holds that much less than the credit in it.
 */
export function rentCharged(shares: Omit<ShareCharged, 'after'>[], unassignedBefore: number, rest: number) {
    const charged: ShareCharged[] = shares.map((s) => ({ ...s, after: s.before - s.part }));
    const unassigned = unassignedBefore - rest;
    const owed = charged.reduce((sum, s) => sum + Math.max(0, -s.after), 0) + Math.max(0, -unassigned);
    return { shares: charged, unassigned, owed };
}

/** What's owed in a rent account (shares below nothing, unassigned money below nothing): credit in it covers that much. */
export const rentOwed = (balances: number[], unassigned: number) => balances.reduce((sum, b) => sum + Math.max(0, -b), 0) + Math.max(0, -unassigned);
