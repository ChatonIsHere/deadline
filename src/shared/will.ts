// Wills: what a runner's money comes to for each bequest when they die. Fixed sums first, in the
// order they're listed, as far as the money goes; then percentages of what's left, each rounded
// down. Belongings are left one at a time. Whatever isn't left to anyone, or can't go to whoever it
// was left to, goes to whoever gets everything else, or their crew. Nothing moves until an admin
// has been through it.

import type { RunnerCard } from './schemas';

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

/** What a will can leave besides money. "drive": all their files that aren't left some other way, whose ID is ALL_FILES. */
export const GIFT_KINDS = ['item', 'container', 'vehicle', 'property', 'furnishing', 'invention', 'file', 'storage', 'drive'] as const;
export type GiftKind = (typeof GIFT_KINDS)[number];
export const ALL_FILES = 'main';
/** The most belongings one will can name */
export const MAX_GIFTS = 60;

export const KIND_NAMES: Record<GiftKind | 'money', string> = {
    money: 'Money',
    item: 'Item',
    container: 'Container',
    vehicle: 'Vehicle',
    property: 'Property',
    furnishing: 'Furnishing',
    invention: 'Invention',
    file: 'File',
    storage: 'Storage',
    drive: 'Files',
};
/** Files can be deleted instead of left to anyone. Only their player and admins hear about them */
export const isFiles = (kind: GiftKind | 'money') => kind === 'file' || kind === 'storage' || kind === 'drive';
/** A crew can't have these: they're one runner's */
export const runnerOnly = (kind: GiftKind | 'money') => kind === 'furnishing' || kind === 'invention';
/** An invention is known, and money's in an account: neither can be lost */
export const canBeLost = (kind: GiftKind | 'money') => kind !== 'money' && kind !== 'invention';

/** Whoever gets something. A crew's `account` is the one picked for money; null means its primary (or the picked one closed). */
export type WillHeir = { kind: 'runner'; runner: RunnerCard } | { kind: 'crew'; crew: { id: string; slug: string; name: string; imageId: string | null }; account: { id: string; name: string } | null };
export const heirName = (h: WillHeir) => (h.kind === 'runner' ? h.runner.handle : h.crew.name);

/** Something a runner has that they can leave to someone */
export interface Belonging {
    kind: GiftKind;
    id: string;
    name: string;
    /** What's in it, where it is */
    detail: string;
}

/** What happens to one thing: it goes to `to`, stays with the one who died, or is lost (files: deleted) */
export const ESTATE_DOES = ['give', 'keep', 'lost'] as const;
export type EstateDo = (typeof ESTATE_DOES)[number];

/** One line of what someone left behind, for the admins to check */
export interface EstateLine extends Omit<Belonging, 'kind'> {
    kind: GiftKind | 'money';
    /** Money: how much */
    amount: number | null;
    do: EstateDo;
    to: WillHeir | null;
    /** The will says so, and not that it's part of everything else */
    written: boolean;
    /** Why it isn't going where the will says */
    why: string | null;
}

/** Someone who died, and everything they left */
export interface EstateView {
    runner: RunnerCard;
    note: string;
    /** Unix ms */
    waitingAt: number;
    lines: EstateLine[];
    /** All the money there is, to tell whether it's changed since */
    money: number;
}

/** Where one thing went, as it's kept */
export interface WillOutcome {
    kind: GiftKind | 'money';
    name: string;
    amount: number | null;
    do: EstateDo;
    /** Who got it, by the name they had */
    to: string | null;
}
