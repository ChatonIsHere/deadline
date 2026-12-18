import { z } from 'zod';

// Rewards admins give by hand (grants), and coupons in the news that players claim. Both give
// the same things, through the same ledgers: IP to runners who track it, eddies into the
// primary account of runners who bank (only told, for those who don't), DT onto this month's,
// and HQ IP to crews.

/** Who a grant goes to: one runner, a crew (its HQ IP, and its members), or everyone (every active runner and every crew). */
export const GRANT_TARGETS = ['runner', 'crew', 'everyone'] as const;
export type GrantTarget = (typeof GRANT_TARGETS)[number];

/** A crew's eddies: to each member, or once into the crew's accounts (its income split divides it). */
export const CREW_EB = ['members', 'account'] as const;
export type CrewEb = (typeof CREW_EB)[number];

/** DT in one grant or coupon. */
export const MAX_REWARD_DT = 100;
export const MAX_REWARD_NOTE = 200;

const amount = z.number().int().min(1).nullable().default(null);

/** What a grant or coupon gives. Each one optional; at least one is checked by grantProblem / couponProblem. */
export interface Gives {
    ip: number | null;
    eb: number | null;
    dt: number | null;
    hqIp: number | null;
}

export const grantInput = z.object({
    to: z.enum(GRANT_TARGETS),
    runnerId: z.uuid().nullable().default(null),
    crewId: z.uuid().nullable().default(null),
    crewEb: z.enum(CREW_EB).default('members'),
    ip: amount,
    eb: amount,
    dt: amount.refine((n) => n === null || n <= MAX_REWARD_DT, `DT can be ${MAX_REWARD_DT} at most.`),
    hqIp: amount,
    /** Shown to the players it reaches */
    note: z.string().trim().min(1, 'Say what it is for.').max(MAX_REWARD_NOTE),
});
export type GrantInput = z.infer<typeof grantInput>;

/** What's wrong with a grant before it goes out, or null. */
export function grantProblem(g: Pick<GrantInput, 'to' | 'runnerId' | 'crewId'> & Gives): string | null {
    if (g.to === 'runner' && !g.runnerId) return 'Pick the runner.';
    if (g.to === 'crew' && !g.crewId) return 'Pick the crew.';
    if (g.to === 'runner' && g.hqIp) return 'HQ IP goes to crews. Pick a crew or everyone.';
    if (!g.ip && !g.eb && !g.dt && !g.hqIp) return 'Give something: IP, eddies, DT or HQ IP.';
    return null;
}

/** "+50 IP, 1,000eb, +2 DT, +5 HQ IP" */
export function givesText(g: Gives): string {
    const parts: string[] = [];
    if (g.ip) parts.push(`+${g.ip} IP`);
    if (g.eb) parts.push(`${g.eb.toLocaleString('en-GB')}eb`);
    if (g.dt) parts.push(`+${g.dt} DT`);
    if (g.hqIp) parts.push(`+${g.hqIp} HQ IP`);
    return parts.join(', ');
}

/** A grant as the admins' list shows it. */
export interface GrantView extends Gives {
    id: string;
    target: GrantTarget;
    /** "@vex", "Static Wolves", "Everyone" */
    label: string;
    crewEb: CrewEb | null;
    note: string;
    runners: number;
    crews: number;
    by: string;
    at: number;
}

/** What a grant reached, for the admin who sent it. */
export interface GrantResult {
    runners: number;
    crews: number;
    /** Runners whose eddies weren't banked (they don't bank): their players were told to add it by hand */
    unbanked: string[];
    /** Runners not tracking IP yet: nothing recorded */
    untracked: string[];
}

// Coupons

/**
 * player: once per player, to the one runner they pick. runner: once per player, to every
 * active runner they have. crew: once per crew, by one of its founders, for HQ IP.
 */
export const COUPON_SCOPES = ['player', 'runner', 'crew'] as const;
export type CouponScope = (typeof COUPON_SCOPES)[number];
export const MAX_COUPONS = 4;

export const couponInput = z.object({
    /** A coupon already on the article keeps its claims */
    id: z.uuid().nullable().default(null),
    title: z.string().trim().min(1, 'A coupon needs a title.').max(60),
    text: z.string().trim().max(200).default(''),
    scope: z.enum(COUPON_SCOPES),
    ip: amount,
    eb: amount,
    dt: amount.refine((n) => n === null || n <= MAX_REWARD_DT, `DT can be ${MAX_REWARD_DT} at most.`),
    hqIp: amount,
    /** Unix ms. Claims stop after it */
    endsAt: z.number().int().nullable().default(null),
    maxClaims: z.number().int().min(1).max(10_000).nullable().default(null),
    open: z.boolean().default(true),
});
export type CouponInput = z.infer<typeof couponInput>;

/** What's wrong with a coupon, or null. A crew's gives HQ IP and nothing else; a player's or runner's anything but. */
export function couponProblem(c: Pick<CouponInput, 'scope' | 'title'> & Gives): string | null {
    const name = c.title ? `"${c.title}"` : 'A coupon';
    if (c.scope === 'crew') {
        if (!c.hqIp) return `${name} is for crews: give it HQ IP.`;
        if (c.ip || c.eb || c.dt) return `${name} is for crews, which only get HQ IP.`;
        return null;
    }
    if (c.hqIp) return `${name} gives HQ IP: make it a crew's coupon.`;
    if (!c.ip && !c.eb && !c.dt) return `${name} gives nothing: add IP, eddies or DT.`;
    return null;
}

/** open: it can be claimed. ended: past its end date. full: every claim taken. off: an admin stopped it. draft: the article isn't out. */
export type CouponState = 'open' | 'ended' | 'full' | 'off' | 'draft';

export function couponState(c: { endsAt: number | null; maxClaims: number | null; open: boolean }, claims: number, published: boolean, now = Date.now()): CouponState {
    if (!published) return 'draft';
    if (!c.open) return 'off';
    if (c.endsAt !== null && now > c.endsAt) return 'ended';
    if (c.maxClaims !== null && claims >= c.maxClaims) return 'full';
    return 'open';
}

export interface CouponView extends CouponInput {
    id: string;
    state: CouponState;
    claims: number;
    /** Claims left, with a limit */
    left: number | null;
    /** What the signed in player got from it: who it went to ("@vex", "Static Wolves") */
    mine: string[];
    /** Crew coupons: the crews the signed in player founds that haven't claimed it */
    crews: { id: string; name: string }[];
    /** Admins: who claimed it, newest first */
    claimants?: { label: string; at: number }[];
}

export const claimInput = z.object({
    /** A player's coupon: the runner it goes to */
    runnerId: z.uuid().nullable().default(null),
    /** A crew's: the crew */
    crewId: z.uuid().nullable().default(null),
});
export type ClaimInput = z.infer<typeof claimInput>;

/** Who claims a coupon, said on it */
export const SCOPE_TEXT: Record<CouponScope, string> = {
    player: 'one per player',
    runner: 'every runner you play',
    crew: 'one per crew, for a founder',
};
