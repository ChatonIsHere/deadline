import type { RentShareMode } from '@shared/schemas';

export interface ShareRow {
    mode: RentShareMode;
    /** A percent or eb; ignored for "rest" */
    value: number | null;
}

/**
 * Each share's part of the rent, as the server works it out: fixed amounts first, then percents
 * of the rent (rounded down), then what's left split evenly between the "rest" shares (rounded
 * down, the odd eddies to the first). `over` when the fixed and percent parts come to more than
 * the rent; `unassigned` is what no one covers (no "rest" shares and the parts short of the rent),
 * which comes out of the rent account's unassigned money.
 */
export function shareDues(rent: number, rows: ShareRow[]): { dues: number[]; over: boolean; unassigned: number } {
    const dues = rows.map((r) => (r.mode === 'fixed' ? (r.value ?? 0) : r.mode === 'percent' ? Math.floor((rent * (r.value ?? 0)) / 100) : 0));
    const set = dues.reduce((sum, d) => sum + d, 0);
    const left = rent - set;
    if (left < 0) return { dues, over: true, unassigned: 0 };
    const rest = rows.flatMap((r, i) => (r.mode === 'rest' ? [i] : []));
    if (!rest.length) return { dues, over: false, unassigned: left };
    const each = Math.floor(left / rest.length);
    rest.forEach((i, n) => (dues[i] = each + (n === 0 ? left - each * rest.length : 0)));
    return { dues, over: false, unassigned: 0 };
}
