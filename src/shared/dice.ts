// Roll with Quinn: for players who switch it on, the board rolls through Quinn (the Dox Box dice
// bot) instead of telling them what to roll. Quinn files the roll under the board's Dox Box
// campaign and posts it to its channels, for players in that campaign. Everyone else, and anyone
// whose roll fails, rolls themselves and records it as before.

/** Humanity Loss dice for a piece of chrome (Core Rulebook p. 108; "1d6/2" is half a d6, rounded up). */
export const HUMANITY_LOSS_DICE = ['1d6/2', '1d6', '2d6', '3d6', '4d6'] as const;
export type HumanityLossDice = (typeof HUMANITY_LOSS_DICE)[number];

/**
 * Dice the board can ask Quinn for: "2d6", "1d10+2", "d6", "1d6/2" (half, rounded up). Plain
 * notation only, so an admin's activity or a reference page can't send anything stranger.
 */
export const DICE_NOTATION = /^(\d{1,2})?d(4|6|8|10|12|20|100)([+-]\d{1,3})?(\/2)?$/;

/** Dice notation inside text, for the reference pages' click-to-roll chips */
export const DICE_IN_TEXT = /\b\d{0,2}d(?:4|6|8|10|12|20|100)(?:[+-]\d{1,3})?(?:\/2)?(?![\w/])/g;

/**
 * Board notation as Quinn's roller writes it: "1d6/2" is ceil(1d6/2), "best of 2d6" keeps the
 * higher, "d6" is 1d6.
 */
export function quinnExpression(dice: string): string {
    const d = dice.trim();
    if (d === 'best of 2d6') return '2d6kh1';
    const half = d.endsWith('/2');
    const base = (half ? d.slice(0, -2) : d).replace(/^d/, '1d');
    return half ? `ceil(${base}/2)` : base;
}

/**
 * A hustle band's pay by face: "Roll 1d6: 1: 200eb, 2: 0eb, 3: 1,000eb" as {1: 200, 2: 0, 3: 1000}.
 * Null when it names no pay.
 */
export function bandPay(text: string | null): Record<number, number> | null {
    if (!text) return null;
    const pay: Record<number, number> = {};
    for (const m of text.matchAll(/\b(\d{1,2})\s*:\s*([\d,]+)\s*eb\b/gi)) pay[Number(m[1])] = Number(m[2].replace(/,/g, ''));
    return Object.keys(pay).length ? pay : null;
}

/**
 * A hustle's pay from the faces rolled. A crew's Morale Boost at 6 rolls twice and takes the
 * better; at 8 it rolls twice and gets both (CP:R p. 381).
 */
export function hustlePay(faces: number[], pay: Record<number, number>, morale: number | null): number {
    const each = faces.map((f) => pay[f] ?? 0);
    if (each.length < 2) return each[0] ?? 0;
    if ((morale ?? 0) >= 8) return each[0] + each[1];
    return Math.max(each[0], each[1]);
}

/** Whether a crew Morale Boost makes a hustle roll twice */
export const hustleTwice = (morale: number | null) => (morale ?? 0) >= 6;

/**
 * A Check's d10: a 10 rolls another and adds it, a 1 rolls another and takes it off (Core p. 129).
 * `!b` is Quinn's notation for exploding both ways, once.
 */
export const CHECK_DIE = '1d10!b';

/** "+14", "-2", or nothing for 0 */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? String(n) : '');

/**
 * Several Check d10s rolled at once ("4d10!b"), each with its extra die: Quinn gives the extra
 * right after the 10 or 1 that rolled it, one taken off as a negative.
 */
export function checkDice(faces: number[]): number[] {
    const out: number[] = [];
    for (let n = 0; n < faces.length; n++) out.push(faces[n] === 10 || faces[n] === 1 ? faces[n] + (faces[++n] ?? 0) : faces[n]);
    return out;
}

/** What Quinn rolled */
export interface QuinnRoll {
    /** As the board asked: "2d6" */
    dice: string;
    total: number;
    /** The roller's breakdown: "[3, 5]" */
    result: string;
    /** Each die, in the order rolled */
    faces: number[];
    /** Quinn posted it to the campaign's channels */
    posted: boolean;
}

/** An activity's roll from the log: what Quinn rolled, a hustle's pay (0 for nothing), and where it went. Not banked: they don't bank, so it's on their sheet. */
export interface EntryRolled extends QuinnRoll {
    pay: number | null;
    banked: { account: string; amount: number } | null;
}

/** Whether Roll with Quinn is set up, and on for them. Asked by every page that rolls. */
export interface DiceStatus {
    /** The board has the Dox Box secret */
    available: boolean;
    /** They switched it on */
    on: boolean;
}

/** Their Dox Box side, for the Me page */
export interface DiceAccount {
    exists: boolean;
    accepted: boolean;
    linked: boolean;
    /** In the board's Dox Box campaign, so Quinn posts their rolls there */
    member: boolean;
    /** Where to accept the Dox Box terms; it comes back to the Me page */
    consentUrl: string;
    /** An admin has picked the campaign */
    campaign: boolean;
}

/** What the admins' settings show about it */
export interface QuinnSettingsView {
    available: boolean;
    campaignId: string | null;
    /** The campaign's name and its channels with notifications on, as Dox Box says; null if it couldn't */
    campaign: { name: string; channels: number } | null;
}

/** What an activity's roll is for */
export const ROLL_USES = ['none', 'humanity', 'pay'] as const;
export type RollUse = (typeof ROLL_USES)[number];

/** An activity's roll on a downtime entry: set when DT is spent on it, filled in once rolled */
export interface EntryRoll {
    dice: string;
    use: RollUse;
    /** The band for their rank when they spent it, for pay */
    band: string | null;
    total?: number;
    result?: string;
    faces?: number[];
    /** Pay from the band, for a hustle */
    pay?: number | null;
    /** The Humanity it gave back, after the maximum */
    humanity?: number | null;
}
