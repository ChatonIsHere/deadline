import { z } from 'zod';
import { type Danger, dangerInput } from './gig-danger';
import type { FamilyView } from './motorpool';
import type { CutNow } from './admin-cut';
import { CREW_LIVING, CUSTOM_LIMITS, CUSTOM_LIVING, ROOM_LIVING, SHARED_LIVING, type Discount, LIFESTYLES, LIVING, type LivingChoice, type Totals, type PlaceGives } from './downtime';
import { HQ_PLACES, type ImprovementKey, MAX_HQ_BEDS } from './hq';
import type { ChatEmoji, ChatSticker } from './chat-text';
import { MAX_CYBERWARE, MAX_HUMANITY, MAX_HUMANITY_LOSS } from './humanity';
import { bandPay, DICE_NOTATION, HUMANITY_LOSS_DICE, ROLL_USES, type RollUse } from './dice';
import { INCIDENTS, MONTHLY_EFFECTS } from './humanity-effects';
import { MAX_IP } from './ip';
import { prose } from './mentions';
import { ALL_FILES, ESTATE_DOES, GIFT_KINDS, type GiftKind, isFiles, MAX_BEQUESTS, MAX_GIFTS, MAX_WILL_NOTE, runnerOnly, type WillHeir, type WillOutcome } from './will';
import { MAX_ART } from './images';
import { type ChatFile, chatFileInput, MAX_CHAT_FILES } from './files';
import type { NeuroportView } from './neuroport';
import type { Filled, Spaces } from './parking';
import type { RentedView } from './rented-parking';
import { MAX_VEHICLE_PHOTOS, VEHICLE_TYPES, type VehicleType } from './vehicles';
import { isTimeZone, WEEK_HOURS } from './time';
import { HANDLE, HANDLE_RULES, RESERVED_SLUGS } from './slug';
import { couponInput, type CouponView, MAX_COUPONS } from './rewards';

// Shared by the server (request validation) and the client (forms).

/** Parts of the board that refresh live: each is the first part of the web app's query keys. */
export const LIVE_TOPICS = ['gigs', 'runners', 'fixers', 'crews', 'library', 'settings', 'availability', 'news', 'activities', 'discounts', 'files', 'compendium', 'inventions', 'projects', 'rewards', 'properties'] as const;
export type LiveTopic = (typeof LIVE_TOPICS)[number];
/**
 * What changed, as the live connection says it. `topics`: everything under them. `lists`: the
 * topic's lists and other queries that aren't one record's. `records`: one runner, gig or crew
 * by ID, and everything under it (its HQ, history...), however the page keyed it (slug or ID).
 */
export interface LiveChange {
    topics: LiveTopic[];
    lists: LiveTopic[];
    records: [LiveTopic, string][];
}

export const GIG_STATUSES = ['draft', 'pending', 'open', 'closed', 'completed', 'cancelled', 'rejected'] as const;
export type GigStatus = (typeof GIG_STATUSES)[number];

/** Live gigs are posted and not finished: open, or with sign-ups locked. */
export const LIVE_STATUSES: GigStatus[] = ['open', 'closed'];
export const isLive = (status: GigStatus) => LIVE_STATUSES.includes(status);

/** interested: no session time yet. awaiting: asked to confirm a time. confirmed: coming. */
export const RUNNER_STATES = ['interested', 'awaiting', 'confirmed'] as const;
export type RunnerState = (typeof RUNNER_STATES)[number];

/** active: takes gigs. retired: on a break, can come back. dead: gone for good, with an obituary. */
export const RUNNER_STATUSES = ['active', 'retired', 'dead'] as const;
export type RunnerStatus = (typeof RUNNER_STATUSES)[number];

/** Cyberpunk RED's core roles. Admins can change the list in Settings. */
export const CORE_ROLES = ['Rockerboy', 'Solo', 'Netrunner', 'Tech', 'Medtech', 'Media', 'Exec', 'Lawman', 'Fixer', 'Nomad'];
/** The role that makes a runner a fixer (if their player has the Discord fixer role). */
export const FIXER_ROLE = 'Fixer';

/** A crew's ranks, highest first. Whoever holds the first (Founder unless renamed) runs the crew. */
export const DEFAULT_RANKS = ['Founder', 'Member'];

/** Statuses an admin can move a posted gig to. Completing has its own form (completeInput). */
export const SET_STATUSES = ['open', 'closed', 'cancelled'] as const;

export const MAX_SLOTS = 20;

const text = (max: number) => z.string().trim().min(1, 'Required').max(max);
/** Required text on one line: line breaks become spaces. For list items in the Discord post. */
const oneLine = (max: number) =>
    prose(max)
        .refine((s) => !!s, 'Required')
        .transform((s) => s.replace(/\s*\n+\s*/g, ' '));
/** Optional text that can mention records: blank becomes null. */
const optionalProse = (max: number) =>
    prose(max)
        .nullable()
        .transform((s) => s || null);
/** Optional text: blank becomes null. */
const optionalText = (max: number) =>
    z
        .string()
        .trim()
        .max(max)
        .nullable()
        .transform((s) => s || null);
/** Whole-number columns stop at about 2.1 billion. The server's own ceilings (MAX_PAY, MAX_IP) are lower. */
export const MAX_AMOUNT = 2_000_000_000;
const optionalAmount = z.number().int().min(0).max(MAX_AMOUNT).nullable();
/** A record's ID: a UUID. */
const id = z.uuid();

const objectiveRows = z
    // `each`: paid for each time it's done ("x for each y"), not once on completion.
    // `hidden`: players see "not disclosed" until the gig begins.
    .array(
        z
            .object({ text: oneLine(150), bonus: z.number().int().min(1).max(MAX_AMOUNT).nullable(), each: z.boolean(), hidden: z.boolean() })
            .refine((o) => !o.each || o.bonus, 'A per-each objective needs a bonus'),
    )
    .max(8);
const slotRows = z
    // A count of 0 means no limit on that group
    .array(z.object({ crewId: id.nullable(), count: z.number().int().min(0, 'Set how many slots, or 0 for unlimited') }))
    .min(1, 'Add at least one slot')
    .refine((groups) => groups.reduce((sum, g) => sum + g.count, 0) <= MAX_SLOTS, `${MAX_SLOTS} slots max`);

export const gigInput = z.object({
    name: text(100),
    /** Admins can type any name. Fixers' gigs use their fixer character, so this is ignored. */
    fixerName: z.string().trim().max(60),
    /** A fixer character. Required for fixers, optional for admins (who can type a name instead). */
    fixerRunnerId: id.nullable(),
    location: text(100),
    type: z.string().trim().max(40).nullable(),
    /** The brief: everything about the job. It's the post's description, which Discord caps at 4096. */
    brief: prose(4000).refine((s) => !!s, 'Required'),
    /** What the crew has to do to get paid: one or more parts, one line each, with one payout. */
    primaryObjective: z.array(oneLine(150)).min(1, 'Add the primary objective').max(8),
    /** What the primary objective pays. */
    pay: z.number({ error: 'Set the pay' }).int().min(1, 'Set the pay').max(MAX_AMOUNT),
    /** The pay is one pot divided between the runners, rather than this much each. */
    splitPay: z.boolean().default(false),
    /** Easy, Typical or Dangerous (shared/gig-danger.ts), if they say. */
    danger: dangerInput,
    imageId: id.nullable(),
    objectives: objectiveRows,
    slots: slotRows,
});
export type GigInput = z.infer<typeof gigInput>;

/** A gig being worked on. Only the name is needed; the rest is checked against gigInput when it's sent. */
export const gigDraftInput = z.object({
    name: text(100),
    fixerName: z.string().trim().max(60),
    fixerRunnerId: id.nullable(),
    location: z.string().trim().max(100),
    type: z.string().trim().max(40).nullable(),
    brief: prose(4000),
    primaryObjective: z.array(prose(150)).max(8),
    pay: z.number().int().min(0).max(MAX_AMOUNT),
    splitPay: z.boolean().default(false),
    danger: dangerInput,
    imageId: id.nullable(),
    objectives: z.array(z.object({ text: prose(150), bonus: z.number().int().min(1).max(MAX_AMOUNT).nullable(), each: z.boolean(), hidden: z.boolean() })).max(8),
    slots: z
        .array(z.object({ crewId: id.nullable(), count: z.number().int().min(0) }))
        .refine((groups) => groups.reduce((sum, g) => sum + g.count, 0) <= MAX_SLOTS, `${MAX_SLOTS} slots max`),
});
export type GigDraftInput = z.infer<typeof gigDraftInput>;
export type SlotGroup = GigInput['slots'][number];

export const statusInput = z.object({ status: z.enum(SET_STATUSES) });
export type StatusInput = z.infer<typeof statusInput>;

/**
 * An admin wrapping up a gig. Crew rewards go to everyone on it, runner rewards on top. HQ IP
 * goes to the crews that were there (see GigCrew), into each crew's pool.
 */
/** A player fixer's cut of their completed gigs when an admin hasn't set one: percent of the crew's pay. */
export const DEFAULT_FIXER_CUT = 10;

/**
 * A player fixer's cut, in whole percent of everything the crew is paid (pay each × runners, or
 * the pot). Per-runner extras don't count. It's on top: nobody's pay comes down for it.
 */
export const fixerCutOf = (percent: number, crewPay: number) => Math.round((crewPay * percent) / 100);

export const fixerCutInput = z.object({ percent: z.number().int().min(0).max(100) });
export type FixerCutInput = z.infer<typeof fixerCutInput>;

export const completeInput = z.object({
    summary: optionalProse(2000),
    eb: optionalAmount,
    ip: optionalAmount,
    text: optionalText(200),
    runners: z.array(z.object({ runnerId: id, eb: optionalAmount, ip: optionalAmount, text: optionalText(200) })),
    crews: z.array(z.object({ crewId: id, hqIp: z.number().int().min(1).max(MAX_AMOUNT) })).default([]),
    /** A player fixer's cut, in percent (see fixerCutOf). Left out: nothing. Ignored for NPC fixers. */
    fixerCut: z.number().int().min(0).max(100).nullable().default(null),
    /** How hard it turned out to be. Left out: as it was posted. */
    danger: dangerInput,
    /** The crew got through it without a single Round of combat */
    noCombat: z.boolean().optional(),
    /** A team of an Operation: it didn't pull off its part */
    failed: z.boolean().optional(),
    /** A team of an Operation: its money goes out now, not when every team is done */
    payNow: z.boolean().optional(),
});
export type CompleteInput = z.infer<typeof completeInput>;

// Operations: a gig several teams run, each with its own slots, session, objectives and debrief

export const MAX_TEAMS = 8;
/** What teams are called until someone names them */
export const TEAM_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel'];
/** Suggestions for an Operation's conditions. Anything can be typed. */
export const CONDITIONS = ['No comms', 'Zero NET', 'Hard time limit', 'No Trauma Team', 'No weapons in', 'No casualties', 'Corp territory', 'Bring your own ride'];

export const operationInput = z.object({
    conditions: z.array(text(40)).max(8),
    /** Who can sign up. Admins can put anyone on. */
    minIp: z.number().int().min(1).max(MAX_AMOUNT).nullable(),
    needRoles: z.array(text(40)).max(12),
    inviteOnly: z.boolean(),
    /** On top of the pay when every team pulls it off: each, or into the pot */
    allBonus: z.number().int().min(1).max(MAX_AMOUNT).nullable(),
    hideDebriefs: z.boolean(),
});
export type OperationInput = z.infer<typeof operationInput>;

export const teamInput = z.object({
    name: text(30),
    /** This team's part of the job */
    brief: prose(2000),
    /** Hazard pay, on top of what the Operation pays */
    pay: z.number().int().min(0).max(MAX_AMOUNT),
    objectives: objectiveRows,
    slots: slotRows,
});
export type TeamInput = z.infer<typeof teamInput>;

export const intelInput = z.object({
    title: text(80),
    text: prose(4000),
    imageId: id.nullable(),
    /** One team, or null for all of them */
    teamId: id.nullable(),
});
export type IntelInput = z.infer<typeof intelInput>;

/** The end of an Operation: what the main objective pays, to whom, and the teams' held pay goes out with it. */
export const finishInput = z.object({
    summary: optionalProse(2000),
    /** To each runner paid, or the pot between them */
    eb: optionalAmount,
    ip: optionalAmount,
    text: optionalText(200),
    /** The teams that share in it */
    teamIds: z.array(id).max(MAX_TEAMS),
    fixerCut: z.number().int().min(0).max(100).nullable().default(null),
});
export type FinishInput = z.infer<typeof finishInput>;

export const ratingInput = z.object({ stars: z.number().int().min(1).max(5), comment: optionalProse(300).default(null) });
export type RatingInput = z.infer<typeof ratingInput>;

/** Signing up. A player with one runner can leave it out. */
export const joinInput = z.object({ runnerId: id.optional() });
export const runnerRefInput = z.object({ runnerId: id });

const customLiving = z.object({
    name: text(60),
    dtMonth: z.number().int().min(0).max(CUSTOM_LIMITS.dtMonth),
    dtGig: z.number().int().min(0).max(CUSTOM_LIMITS.dtGig),
    rent: z.number().int().min(0).max(CUSTOM_LIMITS.rent),
    humanity: z.number().int().min(CUSTOM_LIMITS.minHumanity).max(CUSTOM_LIMITS.maxHumanity),
    parking: z.number().int().min(0).max(CUSTOM_LIMITS.parking).default(0),
    bedrooms: z.number().int().min(1).max(CUSTOM_LIMITS.bedrooms).optional(),
});

/** Where and how they live, which sets their downtime. See shared/downtime.ts. */
const livingFields = {
    /** ROOM_LIVING only keeps the HQ room they're in, SHARED_LIVING the bedroom at someone's place: moving into either is accepting its offer */
    living: z.enum([...LIVING.map((l) => l.key), CUSTOM_LIVING, CREW_LIVING, ROOM_LIVING, SHARED_LIVING]).nullable().default(null),
    lifestyle: z.enum(LIFESTYLES.map((l) => l.key)).nullable().default(null),
    customLiving: customLiving.nullable().default(null),
    /** With living "crew": the crew accommodation they're claiming. */
    crewHomeId: id.nullable().default(null),
    /** Living or sleeping in a vehicle: which. Left out, the one they're in, or the first that's fit. */
    vehicleId: id.nullable().optional(),
};
type LivingFields = { living: string | null; customLiving: unknown; crewHomeId: string | null };
const customFilled = (r: LivingFields) => r.living !== CUSTOM_LIVING || !!r.customLiving;
const crewPicked = (r: LivingFields) => r.living !== CREW_LIVING || !!r.crewHomeId;

/** A handle as typed: lowercased, then it has to fit HANDLE. */
const handleText = z
    .string()
    .trim()
    .toLowerCase()
    .regex(HANDLE, `A handle is ${HANDLE_RULES}.`)
    .refine((s) => !RESERVED_SLUGS.includes(s), "That handle's a word the site already uses.");

export const runnerInput = z.object({
    /** Their alias: the name shown. One of a kind, and can change. (Called "handle" from before handles were fixed.) */
    handle: text(40),
    /** Their handle (link and @name): required when making a runner, and ignored after, as it never changes. */
    slug: handleText.optional(),
    /** The main one, shown as their profession */
    role: text(30),
    /** The rest, in order */
    extraRoles: z.array(text(30)).max(9),
    /** All of them in the order their player put them, the main one among them (see orderedRoles) */
    roleOrder: z.array(text(30)).max(10).optional(),
    /** A rank, 1 to 10, for any of their roles: 1 for one not given. Roles they don't have are dropped. */
    roleRanks: z.record(z.string().max(30), z.number().int().min(1).max(10)).default({}),
    imageId: id.nullable(),
    /** Their gallery, first shown first. Any shape. */
    artIds: z
        .array(id)
        .max(MAX_ART, `${MAX_ART} pictures max`)
        .transform((ids) => [...new Set(ids)])
        .default([]),
    /** One line under their name. */
    tagline: optionalText(120).default(null),
    /** About the character. Markdown. */
    bio: optionalProse(2000),
    // Fixer profile, shown when the runner counts as a fixer
    /** The name they go by as a fixer, if not their handle. One of a kind, like handles. */
    fixerAlias: optionalText(40),
    officeLocation: optionalText(100),
    specialties: optionalText(150),
    contact: optionalText(150),
    ...livingFields,
    /** A new runner's first home: the property template they rent, in place of `living`. Ignored after. */
    templateId: id.nullable().optional(),
    /** Admins only: who plays this runner. null makes an NPC fixer. Left out means the person saving it (new) or no change (edit). */
    ownerId: z
        .string()
        .regex(/^\d+$/)
        .nullable()
        .optional(),
})
    .refine(customFilled, { path: ['customLiving'], message: 'Fill in the custom place' })
    .refine(crewPicked, { path: ['crewHomeId'], message: 'Pick the crew accommodation' });
export type RunnerInput = z.infer<typeof runnerInput>;

/** Picking or confirming the handle of a runner made before handles were fixed: once. */
export const handleInput = z.object({ slug: handleText });
export type HandleInput = z.infer<typeof handleInput>;

/** A runner of yours whose handle hasn't been picked or confirmed yet: today's link, offered as the handle. */
export interface HandleToSet {
    id: string;
    /** Their alias */
    handle: string;
    /** Their link today */
    slug: string;
    imageId: string | null;
}

/** Whether a handle is free, as it's typed: why not, if it isn't. */
export interface HandleCheck {
    free: boolean;
    reason: string | null;
}

/** Changing only where and how a runner lives, from their downtime page. */
export const livingInput = z
    .object(livingFields)
    .refine(customFilled, { path: ['customLiving'], message: 'Fill in the custom place' })
    .refine(crewPicked, { path: ['crewHomeId'], message: 'Pick the crew accommodation' });
export type LivingInput = z.infer<typeof livingInput>;

/** Recording downtime spent, or an admin adding some. */
export const downtimeInput = z.object({ amount: z.number().int().min(1).max(999), note: text(200), /** Spent on this activity from the list */ activityId: id.optional() });
export type DowntimeInput = z.infer<typeof downtimeInput>;

/** One-tap hustle: which hustle, from the runner's activities */
export const hustleInput = z.object({ activityId: id });
export type HustleInput = z.infer<typeof hustleInput>;

/**
 * What a one-tap hustle did, step by step. The DT is always spent; a step after it that couldn't
 * be done is null, `problem` says why, and the log keeps that step's button (Roll, or Bank).
 */
export interface HustleResult {
    dt: number;
    /** What Quinn rolled */
    roll: { total: number; result: string; posted: boolean } | null;
    /** What the roll paid: 0 for nothing */
    pay: number | null;
    /** Where the pay went */
    banked: { account: string; amount: number } | null;
    problem: string | null;
}

/** Setting or correcting a runner's Humanity, their starting Humanity (EMP × 10) and how many pieces of cyberware they have: the maximum is the start less 2 a piece. */
export const humanitySetInput = z.object({
    current: z.number().int().min(0).max(MAX_HUMANITY),
    base: z.number().int().min(1).max(MAX_HUMANITY),
    /** Left out: as it was */
    cyberware: z.number().int().min(0).max(MAX_CYBERWARE).optional(),
    /** Counting borgware (4 off the maximum a piece). Left out: as it was. Off clears the count. */
    borgwareOn: z.boolean().optional(),
    /** Left out: as it was */
    borgware: z.number().int().min(0).max(MAX_CYBERWARE).optional(),
    /** What chrome takes off the maximum, set by hand; null: counted from the pieces. Left out: as it was. */
    chromeLoss: z.number().int().min(0).max(MAX_HUMANITY).nullable().optional(),
});
export type HumanitySetInput = z.infer<typeof humanitySetInput>;

/** A piece of cyberware going in: the Humanity Loss rolled (or the fixed number) comes off Humanity, and 2 off the maximum. */
/** A piece going in: 2 off the maximum, and any Humanity Loss rolled for it off Humanity (left out, none: the + on the card records that separately). */
export const cyberwareInstallInput = z.object({
    humanityLoss: z.number().int().min(0).max(MAX_HUMANITY_LOSS).default(0),
    note: z.string().trim().max(200).default(''),
    borg: z.boolean().default(false),
    /** Roll with Quinn: the Humanity Loss dice to roll for it, in place of humanityLoss */
    roll: z.enum(HUMANITY_LOSS_DICE).optional(),
    /** humanityLoss is the printed number taken instead of rolling (character creation, a full-body conversion) */
    fixed: z.boolean().optional(),
});
export type CyberwareInstallInput = z.infer<typeof cyberwareInstallInput>;
/** A piece coming out: 2 back on the maximum. */
export const cyberwareRemoveInput = z.object({ note: z.string().trim().max(200).default(''), borg: z.boolean().default(false) });
export type CyberwareRemoveInput = z.infer<typeof cyberwareRemoveInput>;

/** A Humanity change recorded by hand: lost to cyberware, gained in therapy... */
export const humanityChangeInput = z.object({ amount: z.number().int().min(-MAX_HUMANITY).max(MAX_HUMANITY).refine((n) => n !== 0, 'A change of 0 changes nothing.'), note: text(200) });
export type HumanityChangeInput = z.infer<typeof humanityChangeInput>;

/**
 * Setting a runner's Improvement Points. Their player does it once, to start tracking: what they
 * have now, which is all they've earned so far as far as the board knows. After that only admins
 * correct it, and can set what they've earned too.
 */
export const ipSetInput = z
    .object({ current: z.number().int().min(0).max(MAX_IP), earned: z.number().int().min(0).max(MAX_IP).optional() })
    .refine((v) => v.earned === undefined || v.current <= v.earned, { message: "They can't have more than they've earned.", path: ['current'] });
export type IpSetInput = z.infer<typeof ipSetInput>;

/** Spending IP: on anything, with what it was for, or on raising a role's rank by one (its cost worked out). */
export const ipSpendInput = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('spend'), amount: z.number().int().min(1).max(MAX_IP), note: text(200) }),
    /** Up to `rank` (any above what it is now; the next one if not given). A role with no rank yet: any rank, bought outright. */
    z.object({ kind: z.literal('role'), role: z.string().trim().min(1).max(40), rank: z.number().int().min(1).max(10).optional() }),
]);
export type IpSpendInput = z.infer<typeof ipSpendInput>;

/** What a crew Morale Boost's Humanity roll came to. */
export const humanityRestoreInput = z.object({ amount: z.number().int().min(1).max(6) });

/** A d6 total from the Mission Kit's tables: up to 3d6 for an incident, more for a month's effects together. */
const d6Total = z.number().int().min(0).max(6 * 40);

/**
 * An incident from the Mission Kit's table: what its dice came to, or `roll` for Quinn to roll
 * them (their own player, with Roll with Quinn on). A note to add to what the table says.
 */
export const humanityIncidentInput = z
    .object({ effect: z.enum(INCIDENTS.map((e) => e.key) as [string, ...string[]]), amount: d6Total.optional(), roll: z.boolean().optional(), note: z.string().trim().max(200).optional() })
    .refine((v) => v.roll || v.amount !== undefined, { message: 'Say what the dice came to, or roll with Quinn.', path: ['amount'] });
export type HumanityIncidentInput = z.infer<typeof humanityIncidentInput>;

/**
 * The month's Long Term Environmental Effects: which apply (none is fine), and what the Loss and
 * Gain dice came to, or `roll` for Quinn to roll them. The good life is counted, not ticked.
 */
export const humanityEnvironmentInput = z.object({
    effects: z.array(z.enum(MONTHLY_EFFECTS.map((e) => e.key) as [string, ...string[]])).max(MONTHLY_EFFECTS.length).refine((keys) => new Set(keys).size === keys.length, 'Each effect once.'),
    loss: d6Total.optional(),
    gain: d6Total.optional(),
    roll: z.boolean().optional(),
});
export type HumanityEnvironmentInput = z.infer<typeof humanityEnvironmentInput>;

/** Retiring a runner, killing them off (with an obituary), or bringing a retired one back. */
export const retireInput = z.discriminatedUnion('status', [
    z.object({ status: z.literal('active') }),
    z.object({ status: z.literal('retired') }),
    z.object({ status: z.literal('dead'), obituary: optionalProse(4000) }),
]);
export type RetireInput = z.infer<typeof retireInput>;

export const newCrewInput = z.object({
    /** One of a kind: it's the crew's link (/crews/static-wolves). */
    name: text(50),
    tagline: z.string().trim().max(120),
    /** The runner founding it. Your own, or anyone's for admins. */
    runnerId: id,
});
export type NewCrewInput = z.infer<typeof newCrewInput>;

export const crewInput = z.object({
    name: text(50),
    tagline: z.string().trim().max(120),
    /** The crew's logo: a square picture. */
    imageId: id.nullable().default(null),
    /**
     * Highest first. The first is the founder rank. `was` is a rank's name before this edit
     * (null for a new one), so renaming a rank keeps its runners in it.
     */
    ranks: z
        .array(z.object({ name: text(30), was: z.string().nullable() }))
        .min(2, 'Keep at least two ranks')
        .max(10)
        .refine((ranks) => new Set(ranks.map((r) => r.name.toLowerCase())).size === ranks.length, 'Rank names must differ'),
});
export type CrewInput = z.infer<typeof crewInput>;

export const rankInput = z.object({ rank: text(30) });

/** A crew logo to show in another of the frames (0 to 5, see shared/frame.ts). */
export const frameInput = z.object({ imageId: id, variant: z.number().int().min(0).max(5) });
export type FrameInput = z.infer<typeof frameInput>;

/** Most a session can run, start to estimated end. */
export const MAX_SESSION_HOURS = 24;

/**
 * Unix ms, or null to clear the session time. `sessionEndAt` is when it should finish: after the
 * start and within a day of it. Clearing the time clears the end too.
 */
export const sessionInput = z
    .object({ sessionAt: z.number().int().positive().nullable(), sessionEndAt: z.number().int().positive().nullable().default(null) })
    .refine((s) => s.sessionEndAt === null || (s.sessionAt !== null && s.sessionEndAt > s.sessionAt), 'The session has to end after it starts.')
    .refine((s) => s.sessionEndAt === null || s.sessionAt === null || s.sessionEndAt - s.sessionAt <= MAX_SESSION_HOURS * 3_600_000, `Sessions can run ${MAX_SESSION_HOURS} hours at most.`);
export type SessionInput = z.infer<typeof sessionInput>;

/** When a draft posts by itself (Unix ms), or null to stop that. Admins only. */
export const scheduleInput = z.object({ postAt: z.number().int().positive().nullable() });

/** A timezone name the runtime knows, e.g. "Europe/London". */
const timezone = z.string().max(64).refine(isTimeZone, 'Unknown timezone');

/**
 * Notifications people choose to get by DM. Gig news always goes in the gig's thread; these
 * are copies for the people it's about. Confirm requests always come and aren't listed.
 *
 * gigUpdates: your place on a gig (moved up from the reserves, put on or taken off by an
 * admin, dropped for not confirming, the gig cancelled or its time cleared). payouts: your cut
 * after a gig. downtime: DT and what's due each month. crewInvites: invites to a crew. crewRent:
 * founders, when their crew's HQ rent is due. bank: money into your runners' accounts, and
 * invites to share one. loans: every step of a loan, either side, and reminders when payments are due.
 * fixerApprovals, fixerRatings: gigs you put out. approvals: admins, gigs and
 * compendium entries waiting for sign-off. compendium: the answer to an entry you sent in.
 * unpaidRent: admins, at each month start, runners' living costs and crews' HQ rent that didn't come out.
 * Nobody is told about things they did themselves.
 */
export const NOTIFY_KINDS = ['gigUpdates', 'payouts', 'downtime', 'crewInvites', 'crewRent', 'bank', 'loans', 'fixerApprovals', 'fixerRatings', 'compendium', 'approvals', 'unpaidRent'] as const;
export type NotifyKind = (typeof NOTIFY_KINDS)[number];

/** New gig heads-ups: none, every gig, gigs with slots for your crews, or gigs from fixers you pick. */
export const NEW_GIG_SCOPES = ['off', 'all', 'crews', 'fixers'] as const;
export type NewGigScope = (typeof NEW_GIG_SCOPES)[number];

export type NotifySettings = Record<NotifyKind, boolean> & {
    newGigs: NewGigScope;
    /** Fixer characters (runner IDs) to hear about, when newGigs is "fixers". */
    newGigFixers: string[];
};

export const NOTIFY_DEFAULTS: NotifySettings = {
    gigUpdates: true,
    payouts: true,
    downtime: true,
    crewInvites: true,
    crewRent: true,
    bank: true,
    loans: true,
    fixerApprovals: true,
    fixerRatings: true,
    compendium: true,
    approvals: true,
    unpaidRent: true,
    newGigs: 'off',
    newGigFixers: [],
};

/** Only what's sent changes. */
export const notifyInput = z
    .object({
        ...(Object.fromEntries(NOTIFY_KINDS.map((k) => [k, z.boolean()])) as Record<NotifyKind, z.ZodBoolean>),
        newGigs: z.enum(NEW_GIG_SCOPES),
        newGigFixers: z.array(id).max(50),
    })
    .partial();

/** Something pinned to the Navigation page: where it goes, what it says, and the palette's tag for it */
export const pinInput = z.object({
    to: z.string().max(300).regex(/^\/[^\s]*$/, 'Not a page on the board.'),
    label: z.string().trim().min(1).max(120),
    tag: z.string().trim().max(12),
});
export type Pin = z.infer<typeof pinInput>;

/** Everyone's Navigation page until they change it: the quick reference and the compendium (the channels have their own bar) */
export const DEFAULT_PINS: Pin[] = [
    { to: '/reference', label: 'Quick reference', tag: 'RULES' },
    { to: '/compendium', label: 'Compendium', tag: 'BOOKS' },
];

/** A compendium entry someone pinned: its table and its id there, "weapons/militech-avenger" */
export const compendiumPinInput = z.string().max(160).regex(/^[a-z0-9-]+\/[a-z0-9-]+$/, 'Not a compendium entry.');

/** The code a signed in page gave the sidebar, for its own session */
export const panelSessionInput = z.object({ code: z.string().min(16).max(64) });
export type PanelSessionInput = z.infer<typeof panelSessionInput>;

/** Only what's sent changes. */
export const prefsInput = z
    .object({
        reminders: z.boolean(),
        notify: notifyInput,
        /** Bot owner only: use the board as a normal player, admin powers hidden. */
        playerView: z.boolean(),
        timezone,
        /** Lists keep loading as they scroll, in place of page buttons */
        infiniteScroll: z.boolean(),
        /** A GIF button by the chat's message box */
        gifs: z.boolean(),
        /** One-tap hustle: a hustle spent, rolled by Quinn and banked in one go (needs Roll with Quinn) */
        oneTapHustle: z.boolean(),
        /** The Navigation page's pins, in order: the whole list each time */
        pins: z.array(pinInput).max(60),
        /** What's pinned in the compendium, every table's together: the whole list each time */
        compendiumPins: z.array(compendiumPinInput).max(500, 'That is 500 pins: take some out first.'),
    })
    .partial();
export type PrefsInput = z.infer<typeof prefsInput>;

export interface Prefs {
    reminders: boolean;
    notify: NotifySettings;
    playerView: boolean;
    timezone: string | null;
    infiniteScroll: boolean;
    gifs: boolean;
    /** Roll with Quinn (switched through PUT /api/dice, which tells Dox Box) */
    quinnDice: boolean;
    /** One-tap hustle: a hustle spent, rolled by Quinn and banked in one go (needs Roll with Quinn) */
    oneTapHustle: boolean;
    /** The Navigation page's pins, in order */
    pins: Pin[];
    /** What's pinned in the compendium, every table's together ("kind/id") */
    compendiumPins: string[];
}

/** Where a player is in the walkthrough. Not done: it runs on their next visit, from `step` if they'd started. */
export interface TourState {
    step: string | null;
    done: boolean;
}
/** Moving through the walkthrough: the step they're on, and done when they finish or skip it. */
export const tourInput = z.object({
    step: z
        .string()
        .regex(/^[a-z0-9-]{1,40}$/)
        .nullable()
        .optional(),
    done: z.boolean().optional(),
});
export type TourInput = z.infer<typeof tourInput>;

/** The end of first-time setup. They need a runner first (admins can skip that). */
export const setupInput = z.object({ timezone, reminders: z.boolean() });
export type SetupInput = z.infer<typeof setupInput>;

/** The hours of the week someone can usually play, on their own clock. See shared/time.ts. */
export const availabilityInput = z.object({
    hours: z
        .array(z.number().int().min(0).max(WEEK_HOURS - 1))
        .max(WEEK_HOURS)
        .transform((hours) => [...new Set(hours)].sort((a, b) => a - b)),
});

export interface MyAvailability {
    /** Null until they pick one */
    timezone: string | null;
    hours: number[];
}

/** For the admins' heatmap: everyone who can sign in, with their week and crews. */
export interface PlayerAvailability {
    member: Member;
    /** Null if they haven't set a timezone, so their hours can't be placed */
    timezone: string | null;
    hours: number[];
    /** Crews any of their runners are in */
    crewIds: string[];
}

/** Which crew's slots to open to anyone. */
export const openSlotsInput = z.object({ crewId: id });

export const regionInput = z.object({
    name: text(40),
    district: z.string().trim().max(40).nullable(),
});
export type RegionInput = z.infer<typeof regionInput>;

/** A picture on another site, for the board to keep a copy of */
export const imageLinkInput = z.object({ url: z.string().trim().min(1).max(2000) });
export type ImageLinkInput = z.infer<typeof imageLinkInput>;

export interface RegionView {
    id: string;
    name: string;
    district: string | null;
    /** Library image IDs. See shared/images.ts for the URLs. */
    images: string[];
}

export interface LibraryView {
    regions: RegionView[];
    /** General pool image IDs, used when a region has none. */
    pool: string[];
}

const snowflake = z.string().regex(/^\d+$/).nullable();

export const settingsInput = z.object({
    guildId: snowflake,
    forumId: snowflake,
    adminRoleId: snowflake,
    fixerRoleId: snowflake,
    edgerunnerRoleId: snowflake,
    reminderHours: z.number().int().min(1).max(72),
    confirmHours: z.number().int().min(1).max(168),
    runnerRoles: z.array(text(30)).min(1).max(30),
    /** How many live gigs a player can be signed up to, across all their runners. 0 is no limit. */
    maxSignups: z.number().int().min(0).max(50),
    /** Text channel where each chat gets a private thread */
    dmChannelId: snowflake,
    /** Category whose channels and threads are in character: what players type there is reposted as their character */
    icCategoryId: snowflake,
    /** Text or announcement channel published news stories are posted to */
    newsChannelId: snowflake,
    /** Hours a breaking news story stays in the ticker after it's published. 0 is until it's unticked. */
    breakingHours: z.number().int().min(0).max(720),
});
export type Settings = z.infer<typeof settingsInput>;

/** The add-on books (the table's homebrew) turned on, by id. Everyone reads it; admins change it. */
export const addonsInput = z.object({ enabled: z.array(z.string().max(60)).max(50) });
export type AddonsView = z.infer<typeof addonsInput>;

/** The bot's Discord profile. About me is the app's description (400 characters max). */
export const botProfileInput = z.object({
    about: z.string().trim().max(400),
    bannerImageId: id.nullable(),
});
export type BotProfileInput = z.infer<typeof botProfileInput>;
export interface BotProfile {
    about: string;
    bannerUrl: string | null;
}

// API responses

export interface Member {
    id: string;
    name: string;
    avatar: string | null;
}

export interface Me extends Member {
    /** Owns the Discord application. Can pick the server. */
    isOwner: boolean;
    isAdmin: boolean;
    isFixer: boolean;
    isEdgerunner: boolean;
    /** The owner has player view on: isAdmin is off until they turn it off on the Me page. */
    playerView?: boolean;
    /** Their timezone, or null to use the browser's */
    timezone: string | null;
    /** Hasn't finished first-time setup yet */
    needsSetup: boolean;
}

/** A runner as shown in lists and slots. */
export interface RunnerCard {
    id: string;
    /** The runner's link, made from the handle. */
    slug: string;
    handle: string;
    role: string;
    extraRoles: string[];
    /** All their roles in their player's order, role (the main one) among them */
    roles: string[];
    /** Each role's rank, 1 to 10, for those that have one: { "Solo": 6 } */
    ranks: Record<string, number>;
    imageId: string | null;
    tagline: string | null;
    /** The player. Null for NPC fixers. */
    ownerId: string | null;
    status: RunnerStatus;
}

export interface RunnerSummary extends RunnerCard {
    owner: Member | null;
    /** Their player is on the server with the edgerunner role, so they can be put on gigs. */
    canTakeGigs: boolean;
    /** Has the Fixer role and is an NPC or played by someone with the Discord fixer role. */
    isFixer: boolean;
    /** Unix ms. When they retired or died. */
    retiredAt: number | null;
    /** What they go by as a fixer: the alias, or the handle without one. */
    fixerName: string;
    /** The fixer profile's link: from the alias, or the handle without one. */
    fixerSlug: string;
}

export interface FixerSummary extends RunnerSummary {
    officeLocation: string | null;
    specialties: string | null;
    rating: Rating;
    gigCount: number;
    /** When their latest gig was posted or played (whichever is later), or null with none. */
    lastGigAt: number | null;
}

export interface Rating {
    /** Average stars, or null with no ratings yet. */
    average: number | null;
    count: number;
}

export interface GigLink {
    id: string;
    ref: string;
    name: string;
    status: GigStatus;
    sessionAt: number | null;
    imageId: string | null;
}

export interface RunnerView extends RunnerSummary {
    /** Their gallery, first shown first. */
    artIds: string[];
    fixerAlias: string | null;
    officeLocation: string | null;
    specialties: string | null;
    contact: string | null;
    bio: string | null;
    /** Dead runners only. Markdown. */
    obituary: string | null;
    /** The crews they're in, with their logo and this runner's rank in each. */
    crews: { id: string; slug: string; name: string; imageId: string | null; rank: string }[];
    /** Gigs this runner went on (or is signed up for). */
    gigs: GigLink[];
    /** Gigs this runner was the fixer for. */
    fixerGigs: GigLink[];
    rating: Rating;
    /** Fixers only: the latest ratings, newest first. */
    reviews: Review[];
    /** Only for their player and admins. Null for anyone else, and for NPCs. */
    downtime: DowntimeView | null;
    /** Their Humanity. Only for their player and admins, like downtime. */
    humanity: HumanityView | null;
    /** Where they park, for their Vehicles tab: spaces (null when nobody's said) and how many vehicles they have. Only for their player and admins, like downtime. */
    garage: { parking: number | null; vehicles: number } | null;
    /** Their Neuroport's NET Architecture. Only for their player and admins, like downtime. */
    neuroport: NeuroportView | null;
    /** Their Improvement Points. Only for their player and admins, like downtime. */
    ip: IpView | null;
    /** Their will, read out for everyone once they're dead (and it has anything in it). */
    will: WillView | null;
    /** Player fixers, for admins only: their usual cut of a completed gig, in percent. */
    fixerCut: number | null;
}

/**
 * What a month's start paid and asked for. `restore`: the Humanity roll a crew Morale Boost
 * gave them to make. `first`: a new runner's first month, only its rent. `bill`: when they
 * banked then, what was due went through the bank, and `paidFrom` is the account it came out
 * of (null until it's paid).
 */
/** Who sees a downtime activity: everyone, the players in some crews, or some players */
export const ACTIVITY_AUDIENCES = ['everyone', 'crews', 'players'] as const;
export type ActivityAudience = (typeof ACTIVITY_AUDIENCES)[number];
/** A downtime activity, as admins make and edit them */
export const activityInput = z
    .object({
        name: text(60),
        description: prose(500).default(''),
        dt: z.number().int().min(1).max(999),
        /** What the downtime log says, filled in for the player to change */
        note: text(200),
        /** Only runners with this role see it */
        role: z.string().trim().max(30).nullable().default(null),
        /** What it gives by rank in the role: 1-4, 5-7, 8-10 */
        bands: z.object({ low: optionalText(200).default(null), mid: optionalText(200).default(null), high: optionalText(200).default(null) }).default({ low: null, mid: null, high: null }),
        audience: z.enum(ACTIVITY_AUDIENCES).default('everyone'),
        crewIds: z.array(id).max(50).default([]),
        playerIds: z.array(z.string().min(1).max(30)).max(100).default([]),
        /** Roll with Quinn: what it rolls ("1d6"), and what the roll does */
        dice: z.string().trim().toLowerCase().regex(DICE_NOTATION, 'Dice like 1d6, 2d6 or 1d10+2.').nullable().default(null),
        rollUse: z.enum(ROLL_USES).default('none'),
    })
    .transform((a) => (a.dice ? a : { ...a, rollUse: 'none' as const }))
    .refine((a) => a.rollUse !== 'pay' || [a.bands.low, a.bands.mid, a.bands.high].some((b) => bandPay(b)), 'Pay from the roll needs a band with the pay for each face, like 1: 200eb, 2: 0eb.')
    .refine((a) => a.audience !== 'crews' || a.crewIds.length > 0, 'Pick at least one crew.')
    .refine((a) => a.audience !== 'players' || a.playerIds.length > 0, 'Pick at least one player.');
export type ActivityInput = z.infer<typeof activityInput>;
export const activityOrderInput = z.object({ ids: z.array(id).max(500) });
export interface DowntimeActivityView {
    id: string;
    name: string;
    description: string;
    dt: number;
    note: string;
    role: string | null;
    bands: { low: string | null; mid: string | null; high: string | null };
    audience: ActivityAudience;
    crewIds: string[];
    playerIds: string[];
    builtIn: boolean;
    dice: string | null;
    rollUse: RollUse;
}
/** An activity a runner can pick, with what their rank in its role gives */
export interface RunnerActivity {
    id: string;
    name: string;
    description: string;
    dt: number;
    note: string;
    role: string | null;
    /** Their rank in the role; null when it's set for no role or they have no rank in it */
    rank: number | null;
    /** What that rank gives (its band), when the activity has one */
    band: string | null;
    /** What it gives goes by rank in its role, and they have none set */
    needsRank: boolean;
    /** Roll with Quinn: what it rolls, and what for */
    dice: string | null;
    rollUse: RollUse;
}

/** Found resources: the lifestyle (key) a runner came by for next month, or null to take it back */
export const foundInput = z.object({ lifestyle: z.string().max(40).nullable() });
export type FoundInput = z.infer<typeof foundInput>;

export interface DowntimeStart {
    dt: number;
    due: number;
    humanity: number;
    skipped: boolean;
    restore: string | null;
    moraleSaved: number;
    first: boolean;
    /** Found resources: the lifestyle (key) it used, with no lifestyle cost */
    found: string | null;
    bill: { paidFrom: string | null } | null;
}

export type DowntimeEntryView = {
    id: string;
    amount: number;
    kind: 'monthly' | 'gig' | 'spend' | 'admin';
    note: string | null;
    at: number;
    /** Spent on an activity that rolls: the roll to make with Quinn, then what it came to */
    roll?: { dice: string; use: RollUse; total: number | null; result: string | null; pay: number | null; humanity: number | null; banked: boolean };
};

/** One past month's downtime, from the runner's log: how it started, what came and went, what was left when it ended. */
export interface DowntimeMonthView {
    month: string;
    start: DowntimeStart | null;
    /** DT left when the month ended (it doesn't carry over) */
    balance: number;
    /** Newest first */
    entries: DowntimeEntryView[];
}

/** "2026-11", as a month and year */
export const DOWNTIME_MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

export interface DowntimeView extends LivingChoice {
    /** The DT month it is for their player, "2026-11". */
    month: string;
    /** The crew accommodation they've claimed, when living is "crew" */
    crewHomeId: string | null;
    /** Found resources waiting for the next month start: the lifestyle (key) they came by */
    found: string | null;
    /** Nowhere to live yet: their first month is still to come (free in a cube hotel, see FREE_START) */
    starting: boolean;
    /** What their current living situation and lifestyle add up to, less their discount. */
    totals: Totals;
    /** Percent off their rent and lifestyle, from an admin */
    discount: Discount;
    /** A crew of theirs has Morale Boost: MORALE_SAVING off their lifestyle each month */
    morale: boolean;
    balance: number;
    /** What this month's start paid and asked for, once it has. */
    thisMonth: DowntimeStart | null;
    /** Months of living costs still to pay from the bank, oldest first */
    owed: OwedBill[];
    canSkip: boolean;
    /** This month's, newest first. */
    entries: DowntimeEntryView[];
    /** The latest few entries in their log, whatever month they're in, newest first, with the month */
    recent: (DowntimeEntryView & { month: string })[];
    /** Earlier months in their log, newest first, for looking back (see DowntimeMonthView) */
    pastMonths: string[];
    /** What they can pick to spend DT on, in the admins' order */
    activities: RunnerActivity[];
    /** DEADLINE's cut so far this month, for the one runner who gets it */
    cut: CutNow | null;
}

export type IpKind = 'set' | 'gig' | 'spend' | 'role' | 'correct' | 'grant';
export interface IpView {
    /** To spend. Null until their player sets it. */
    current: number | null;
    /** All earned since tracking started, as set then plus gigs since */
    earned: number | null;
    /** The latest changes, newest first */
    entries: { id: string; amount: number; kind: IpKind; note: string | null; gig: { id: string; name: string } | null; at: number }[];
}

export interface HumanityView {
    /** Null until their player sets it */
    current: number | null;
    max: number | null;
    /** What living and lifestyle change it by each month, applied at the month start */
    monthly: number;
    /** This month's crew Morale Boost roll to make and record, until it is */
    restore: { dice: string; max: number } | null;
    /** What this month's crew roll came to, once recorded */
    restored: number | null;
    /** This month's living change, when the month started before Humanity was tracked and it hasn't been applied */
    pending: number | null;
    /** Starting Humanity (EMP × 10): the maximum before chrome. `max` is this less 2 for each piece of cyberware. */
    base: number | null;
    /** Pieces of cyberware in them (the character sheet has the list) */
    cyberware: number;
    /** Pieces of borgware: 4 off the maximum each. Only counted with borgwareOn. */
    borgware: number;
    borgwareOn: boolean;
    /** What chrome takes off the maximum, set by hand; null: counted from the pieces */
    chromeLoss: number | null;
    /** The latest three changes, newest first */
    entries: { id: string; amount: number; kind: 'monthly' | 'crew' | 'change' | 'set' | 'cyberware' | 'incident' | 'environment'; note: string | null; at: number }[];
    /** There are older ones, in the history (GET /api/runners/:id/humanity/history) */
    more: boolean;
    /** The month just gone, "2026-12", while its Long Term Environmental Effects are still to tick (see HumanityDue); null otherwise */
    effectsDue: string | null;
    /** The effects the board can tick for that month, to check */
    effectsSuggested: string[];
}

/**
 * One of the signed in player's runners whose Long Term Environmental Effects for the month just
 * gone are still to do: this month has started for them (and isn't skipped or their first), their
 * Humanity is tracked (at its maximum too, for the Loss), and they haven't been done yet.
 */
export interface HumanityDue {
    id: string;
    handle: string;
    slug: string;
    imageId: string | null;
    current: number;
    max: number;
    /** The DT month, "2027-01", whose start asks */
    month: string;
    /** The month just gone that they're about, "2026-12" */
    about: string;
    /** The effects the board can tick for them, to check */
    suggested: string[];
}

export interface Review {
    stars: number;
    comment: string | null;
    gig: { id: string; ref: string; name: string };
    /** The runner the rater had on the gig. */
    by: RunnerCard | null;
    /** Unix ms. Missing on ratings from before comments. */
    at: number | null;
}

export interface SlotView {
    id: string;
    crew: { id: string; name: string } | null;
    runner: RunnerCard | null;
    state: RunnerState;
    /** Unix ms. When an awaiting runner gets dropped if they haven't confirmed. */
    confirmBy: number | null;
    /** Part of a group with no limit. */
    unlimited: boolean;
}

export interface Rewards {
    eb: number | null;
    ip: number | null;
    text: string | null;
}

/** Something an Operation's runners have to go on */
export interface IntelView {
    id: string;
    title: string;
    text: string;
    imageId: string | null;
    /** Who it's for: one team, or null for all */
    teamId: string | null;
}

/** What a gig has when it's an Operation */
export interface OperationView {
    /** Each one a gig of its own, with `team` set */
    teams: GigView[];
    conditions: string[];
    minIp: number | null;
    needRoles: string[];
    inviteOnly: boolean;
    allBonus: number | null;
    hideDebriefs: boolean;
    debriefsShown: boolean;
    /** What the one looking can see: theirs, once they're on a team */
    intel: IntelView[];
}

/** What a gig has when it's a team on an Operation */
export interface TeamView {
    operation: { id: string; ref: string; name: string };
    name: string;
    /** Played, and didn't pull it off */
    failed: boolean;
    /** Its money waits for the other teams */
    payHeld: boolean;
    /** Finished, with its debrief kept from whoever's looking until the end */
    sealed: boolean;
}

export interface GigView {
    /** Set on an Operation. Its slots and reserves are every team's. */
    operation?: OperationView | null;
    /** Set on one of its teams. `pay` is hazard pay, and `brief` the team's own part. */
    team?: TeamView | null;
    id: string;
    /** The gig's link: UUID start and name (see shared/slug.ts). */
    ref: string;
    name: string;
    /** The fixer's name: their character's handle, or what an admin typed. */
    fixerName: string;
    fixerRunnerId: string | null;
    fixerImageId: string | null;
    /** The fixer character's player, if they have one. */
    fixerId: string | null;
    location: string;
    type: string | null;
    /** What the primary objective pays. */
    pay: number;
    /** The pay is one pot divided between the runners, rather than this much each. */
    splitPay: boolean;
    /** Easy, Typical or Dangerous, if whoever posted it said. */
    danger: Danger | null;
    /** Set at the debrief: no combat on it. */
    noCombat: boolean;
    brief: string;
    /** One or more parts. */
    primaryObjective: string[];
    imageId: string | null;
    /**
     * `each`: the bonus is paid for each time it's done. `hidden`: the setting, kept from
     * players until the gig begins. `secret`: still kept from them right now. Players get a
     * secret one with no text or bonus; admins and the gig's fixer get the details.
     */
    objectives: { text: string; bonus: number | null; each: boolean; hidden: boolean; secret: boolean }[];
    slots: SlotView[];
    /** Waiting for a slot, in order. */
    reserves: RunnerCard[];
    /** Unix ms. */
    sessionAt: number | null;
    /** Unix ms. Roughly when the session finishes, if the admin said. */
    sessionEndAt: number | null;
    /** A draft scheduled to post by itself: when (Unix ms) and the admin it posts as. */
    scheduled: { at: number; by: Member } | null;
    status: GigStatus;
    createdBy: Member;
    threadUrl: string | null;
    createdAt: number;
    /** Set once completed. */
    summary: string | null;
    /** On a gig with overall pay, `eb` is the whole pot. `hqIp`: from before HQ IP went to crews. */
    crewRewards: (Rewards & { hqIp: number | null }) | null;
    /** HQ IP each crew got from the gig. */
    crewHqIp: { crew: { id: string; slug: string; name: string; imageId: string | null }; hqIp: number }[];
    /** `share`: their cut of the pot, on a gig with overall pay. The rest is extra, on top. */
    runnerRewards: (Rewards & { hqIp: number | null; share: number | null; runner: RunnerCard })[];
    /** Whether the signed in player had a runner on this finished gig and can rate its fixer. */
    canRate: boolean;
    /** The signed in player's rating of the fixer for this gig. */
    myRating: { stars: number; comment: string | null } | null;
    /** Admins, on a live gig with a player fixer: the fixer's usual cut in percent, for the debrief. Null otherwise. */
    fixerCutDefault: number | null;
    /** Once completed, what the player fixer got on top. Only for admins and the fixer's player. */
    fixerCut: { percent: number; eb: number } | null;
}

export interface Option {
    id: string;
    name: string;
    color?: string;
}

/** What a server offers for the settings page. */
export interface GuildOptions {
    forums: Option[];
    roles: Option[];
    /** Text channels, for the chats' threads */
    textChannels: Option[];
    /** Text and announcement channels, for the news */
    newsChannels: Option[];
    /** Categories, for the in-character one */
    categories: Option[];
}

export interface SettingsView {
    settings: Settings;
    /** Live gigs per player when settings.maxSignups is 0 (MAX_SIGNUPS on the server). 0 is no limit. */
    defaultMaxSignups: number;
    guilds: Option[];
    /** Forums and roles of the chosen server, if there is one. */
    options: GuildOptions | null;
    /** Adds the bot to a server with the permissions it needs. */
    inviteUrl: string;
}

export interface CrewMember extends RunnerCard {
    rank: string;
}

/** A line in a crew's HQ IP record: earned on a gig (positive) or spent (negative). */
export interface CrewHqEntry {
    id: string;
    amount: number;
    gig: { ref: string; name: string } | null;
    /** What it was spent on. */
    note: string | null;
    /** Who gave or spent it. */
    by: string | null;
    at: number;
}

/** A crew spending HQ IP (negative), or an admin adding some (positive). */
export const hqInput = z.object({
    amount: z
        .number()
        .int()
        .min(-MAX_AMOUNT)
        .max(MAX_AMOUNT)
        .refine((n) => n !== 0, 'Enter an amount'),
    note: text(200),
});
export type HqInput = z.infer<typeof hqInput>;

/** A crew that was on a gig, for HQ IP at the debrief: it had a crew slot, or one of its runners went. */
export interface GigCrew {
    id: string;
    slug: string;
    name: string;
    imageId: string | null;
    /** Its runners who were on the gig. */
    runners: RunnerCard[];
}

export interface CrewView {
    id: string;
    /** The crew's link, made from the name. */
    slug: string;
    name: string;
    tagline: string;
    imageId: string | null;
    /** Highest first. The first is the founder rank. */
    ranks: string[];
    /** Highest rank first. */
    members: CrewMember[];
    /** Known and trusted runners who aren't members. */
    allies: RunnerCard[];
    /** Runners asked to join who haven't answered yet. */
    invites: RunnerCard[];
    /** Posted gigs with slots for the crew, newest first. */
    gigs: GigLink[];
    /** HQ IP the crew has to spend. */
    hqIp: number;
    /** The latest of what it earned and spent, newest first. */
    hqLog: CrewHqEntry[];
    /** A rank that looks after the HQ along with the founders: the inventory's rooms and containers, the vehicles and the lockup. */
    inventoryRank: string | null;
    /** The HQ has rent due this Night City month and it isn't marked paid */
    rentOverdue: boolean;
}

/** The most of one thing a container can hold. */
export const MAX_ITEM_QUANTITY = 99_999;

/** Something kept in a container (shared/inventory.ts). */
export interface CrewItem {
    id: string;
    name: string;
    quantity: number;
    description: string;
    /** Who last changed it. */
    by: string | null;
    at: number;
}

/** Putting something in a container, or changing it. Adding a name and description it already has adds to that. */
export const crewItemInput = z.object({
    name: text(80),
    quantity: z.number().int().min(1, 'At least one').max(MAX_ITEM_QUANTITY, `${MAX_ITEM_QUANTITY.toLocaleString('en-GB')} at most`),
    description: prose(500).default(''),
});
export type CrewItemInput = z.infer<typeof crewItemInput>;

/** Taking some out (negative) or putting more in. */
export const crewItemCountInput = z.object({
    by: z
        .number()
        .int()
        .min(-MAX_ITEM_QUANTITY)
        .max(MAX_ITEM_QUANTITY)
        .refine((n) => n !== 0, 'Enter an amount'),
});

/** The rank that looks after the HQ with the founders, or null for founders only. */
export const inventoryRankInput = z.object({ rank: z.string().trim().max(30).nullable() });

// Crew HQ (shared/hq.ts)

export interface CrewImprovementView {
    key: ImprovementKey;
    upgrades: number;
    imageId: string | null;
    note: string;
    /** The room of the HQ it's in. Null: about the whole place (needsRoom), or waiting for a room */
    roomId: string | null;
    lost: boolean;
    at: number;
}

export interface CrewHomeView {
    id: string;
    /** A living table key */
    living: string;
    /** Eb paid for it, installing and upgrading */
    paid: number;
    claimedBy: RunnerCard[];
    by: string | null;
}

export interface VehicleView {
    id: string;
    /** The model */
    name: string;
    /** Its type: "Compact Groundcar"; empty where nobody's said and the model isn't a book one */
    category: string;
    nickname: string;
    upgrades: string[];
    /** Those of them a Nomad got through Moto */
    motoUpgrades: string[];
    note: string;
    type: VehicleType;
    sdp: number | null;
    sp: number | null;
    /** Seats, driver's included: as set, or the book model's */
    seats: number | null;
    /** MOVE in combat */
    combatSpeed: number | null;
    /** Top speed in mph */
    topSpeed: number | null;
    /** Pictures, first shown first */
    photos: string[];
    /** The Garage's groundcar: can't be removed */
    garage: boolean;
    /** A Nomad's Family Vehicle, and where it is */
    family: FamilyView | null;
    /** A runner's, kept on the street */
    street: boolean;
    /** A runner's, in a space they rent for it */
    rented: RentedView | null;
    by: string | null;
    at: number;
}

/** A crew's or a runner's vehicles, and the spaces for them. */
export interface GarageView {
    /** Null when nobody's said how many there are */
    parking: number | null;
    /** Vehicles in those spaces: all of them, with those of whoever shares them */
    used: number;
    /** Those spaces by what they're for (src/shared/parking.ts), and how many of each are taken */
    spaces: (Spaces & Filled)[];
    /** The vehicles listed here that don't fit in any that's left */
    out: string[];
    /** The place's own: what they were said to be for (null: any vehicle), the number it comes with, and whether the one asking can say. A runner's in an HQ are the crew's to say */
    own: { set: Spaces[] | null; number: number | null; canSet: boolean };
    /** A runner's, when they live in a crew's HQ: the crew whose spaces they share */
    hq: { id: string; slug: string; name: string } | null;
    vehicles: VehicleView[];
    /** A runner's, living or sleeping in one of them: which, and how (a LIVING key) */
    home: { vehicleId: string; living: string } | null;
    /** A crew's: what the runners living in its HQ keep there */
    residents: { runner: RunnerCard; vehicles: VehicleView[] }[];
    /** Whether the one asking can change them */
    canKeep: boolean;
}

export interface CrewHqView {
    name: string;
    location: string;
    description: string;
    /** An HQ_PLACES key (the living table or a listed property), "custom", or null for none picked */
    living: string | null;
    customRent: number | null;
    customBeds: number | null;
    customParking: number | null;
    /** Bought outright: no rent of its own */
    owned: boolean;
    /** Rent on the crew's other properties, in `rent` with it */
    otherRent: number;
    /** What living in one of its rooms gives. Null: nothing said */
    gives: PlaceGives | null;
    imageId: string | null;
    /** Monthly rent before and after Rent Reduction and the admins' discount (a percent) */
    rent: { base: number; due: number; discount: number };
    /** Beds, with Rent Reduction's Upgrades. Null when the place has none to count. */
    beds: number | null;
    /** The place's, and its accommodation's */
    parking: number | null;
    /** The Night City month it is, whether its rent is paid, and the last payments */
    rentMonth: string;
    rentPaid: boolean;
    /** The first month its rent is owed, the month after it was given rent ("2027-01"). Null: owed from the start */
    rentFrom: string | null;
    payments: { period: string; amount: number; by: string | null; at: number }[];
    /** The crew's money: everything in its accounts, and the latest in and out of any, newest first */
    fund: { balance: number; entries: { id: string; amount: number; note: string | null; by: string | null; account: string; at: number }[] };
    /** The crew's open accounts, primary first: all of them for founders and admins, the ones shown to members for everyone else */
    accounts: CrewAccountView[];
    /**
     * Rent shares, while the rent account isn't the primary: who covers what part of the rent and
     * how much of the rent account is theirs. Founders and admins see everyone's, members their own.
     */
    shares: CrewRentShareView[];
    /** Founders and admins: money in the rent account that's no one's share (put in untagged, or left by someone who left) */
    unassigned: number;
    /** Founders and admins: how money coming in to the crew as a whole is divided between its accounts (members: empty) */
    income: CrewIncomeView;
    improvements: CrewImprovementView[];
    homes: CrewHomeView[];
    vehicles: VehicleView[];
    prisoners: { id: string; name: string; note: string; since: number }[];
    practices: { runner: RunnerCard; skills: string[]; at: number }[];
    projects: { id: string; runner: RunnerCard; name: string; weeks: number; at: number }[];
}

export const hqDetailsInput = z.object({
    name: z.string().trim().max(80).default(''),
    location: z.string().trim().max(120).default(''),
    description: prose(2000).default(''),
    living: z.enum([...HQ_PLACES.map((l) => l.key), CUSTOM_LIVING]).nullable().default(null),
    customRent: z.number().int().min(0).max(CUSTOM_LIMITS.rent).nullable().default(null),
    customBeds: z.number().int().min(0).max(MAX_HQ_BEDS).nullable().default(null),
    customParking: z.number().int().min(0).max(50).nullable().default(null),
    imageId: id.nullable().default(null),
});
export type HqDetailsInput = z.infer<typeof hqDetailsInput>;

/** Buying an Improvement (level 0) or its next Upgrade (1, 2...). The level guards against buying twice. */
export const buyInput = z.object({ level: z.number().int().min(0).max(50), note: z.string().trim().max(200).optional(), /** The room it goes in. None: the board picks the best */ roomId: id.optional() });
export type BuyInput = z.infer<typeof buyInput>;

export const improvementInput = z.object({ imageId: id.nullable().optional(), note: z.string().trim().max(200).optional(), lost: z.boolean().optional() });
export type ImprovementInput = z.infer<typeof improvementInput>;

export const homeInput = z.object({ living: z.enum(LIVING.filter((l) => l.price > 0).map((l) => l.key)) });

/** A vehicle, as its owner writes it. */
export const vehicleInput = z.object({
    name: text(80),
    /** Its type: "Compact Groundcar", "Superbike" (the Garage's stays a Compact Groundcar) */
    category: z.string().trim().max(60).default(''),
    nickname: z.string().trim().max(60).default(''),
    upgrades: z.array(text(80)).max(20).default([]),
    /** Those of them a Nomad got through Moto: only on a Family Vehicle */
    motoUpgrades: z.array(text(80)).max(20).optional(),
    note: prose(500).default(''),
    type: z.enum(VEHICLE_TYPES).default('land'),
    sdp: z.number().int().min(0).max(1000).nullable().default(null),
    sp: z.number().int().min(0).max(100).nullable().default(null),
    /** Seats, driver's included */
    seats: z.number().int().min(0).max(1000).nullable().default(null),
    combatSpeed: z.number().int().min(0).max(500).nullable().default(null),
    topSpeed: z.number().int().min(0).max(5000).nullable().default(null),
    photoIds: z.array(id).max(MAX_VEHICLE_PHOTOS).default([]),
    /** A Nomad's Family Vehicle, lent by the Family Motorpool */
    family: z.boolean().default(false),
});
export type VehicleInput = z.infer<typeof vehicleInput>;

/** Most a member can put in the crew fund at once. */
export const MAX_FUND_DONATION = 10_000_000;

/** Putting money in one of the crew's accounts (none: its primary), as one of the player's runners in the crew. A runner with bank accounts pays from one of them. */
/** Putting money in the crew: into the account picked, or with none, the crew as a whole (its income split divides it) */
export const fundInput = z.object({ runnerId: id, amount: z.number().int().min(1).max(MAX_FUND_DONATION), accountId: id.nullable().default(null), crewAccountId: id.nullable().default(null) });
export type FundInput = z.input<typeof fundInput>;

/** A founder taking money out of one of the crew's accounts (none: its primary), and what for. With a runner, it goes into their primary bank account. */
export const fundWithdrawInput = z.object({
    amount: z.number().int().min(1).max(MAX_FUND_DONATION),
    note: text(120),
    toRunnerId: id.nullable().default(null),
    crewAccountId: id.nullable().default(null),
    /** Out of the rent account while it has shares: whose share it comes out of (null: the unassigned money) */
    shareRunnerId: id.nullable().default(null),
});
export type FundWithdrawInput = z.input<typeof fundWithdrawInput>;

/** Paying this month's rent: out of one of the crew's accounts (fromFund: its bills one), out of a founder's bank account, or (none) marked paid. */
export const rentInput = z.object({ fromFund: z.boolean().default(false), crewAccountId: id.nullable().default(null), accountId: id.nullable().default(null) });
export type RentInput = z.input<typeof rentInput>;

/** Accounts one crew can have open */
export const MAX_CREW_ACCOUNTS = 10;
/** What an account is saving up to */
/** The most an account's goal can be */
export const MAX_GOAL = 100_000_000;
const goal = z.number().int().min(1).max(MAX_GOAL);
/** A founder opening another account for the crew */
export const crewAccountInput = z.object({ name: text(40), goal: goal.nullable().default(null) });
/** A founder changing one of the crew's accounts: its name, its goal (null takes it off), or making it the primary or bills one */
export const crewAccountPatch = z.object({
    name: text(40).optional(),
    goal: goal.nullable().optional(),
    primary: z.literal(true).optional(),
    bills: z.literal(true).optional(),
    /** Members see it: in the crew's HQ, their bank page and the pay split picker */
    shown: z.boolean().optional(),
    /** What each member may take out of it a week (null: members can't). Only on a shown account. */
    memberLimit: z.number().int().min(1).max(MAX_FUND_DONATION).nullable().optional(),
});
export type CrewAccountPatch = z.infer<typeof crewAccountPatch>;
/** A founder moving money between two of the crew's accounts */
export const crewMoveInput = z.object({
    from: id,
    to: id,
    amount: z.number().int().min(1).max(MAX_FUND_DONATION),
    note: z.string().trim().max(200).default(''),
    /** Out of the rent account while it has shares: whose share it comes out of (null: the unassigned money) */
    shareRunnerId: id.nullable().default(null),
});
export type CrewMoveInput = z.input<typeof crewMoveInput>;

export interface CrewAccountView {
    id: string;
    name: string;
    balance: number;
    /** Eb it's saving up to */
    goal: number | null;
    /** Where the goal comes from: the HQ's rent (the account the rent comes out of, if it isn't the primary), or its own */
    goalFrom: 'rent' | 'own';
    /** What the crew's income split leaves goes here */
    primary: boolean;
    /** HQ rent comes out of it */
    bills: boolean;
    /** Members see it on their bank tab, in Transfer and on the crew page. Founders see every account on the crew page, and on their bank tab the shown ones and those they pin. */
    shown: boolean;
    /** The founder viewing keeps it on their own bank tab and in its Transfer dialog, though it isn't shown (only meaningful while it isn't) */
    pinned: boolean;
    /** What each member may take out of it a week; null: members can't */
    memberLimit: number | null;
    /** For a member who isn't a founder: what they can still take out this week (the limit less the last 7 days'). Null: they can't. */
    memberLeft: number | null;
}

/** How a member's part of the HQ rent is worked out: a percent of it, a fixed amount, or an even split of what the others leave */
export const RENT_SHARE_MODES = ['percent', 'fixed', 'rest'] as const;
export type RentShareMode = (typeof RENT_SHARE_MODES)[number];
/** Most shares a crew's rent splits into */
export const MAX_RENT_SHARES = 30;

/** A runner's player moving into an HQ room offered to them, or saying no */
export const roomAnswerInput = z.object({ runnerId: id });
export type RoomAnswerInput = z.infer<typeof roomAnswerInput>;

/** Longest HQ room name */
export const MAX_ROOM_NAME = 40;

/**
 * Founders setting who covers what part of the HQ rent. An empty list takes the shares off. With
 * `room`, a share is a room in the HQ: `runnerId` is who it's for (offered to them until they move
 * in; none: empty). Without, a plain share for a member living elsewhere: `runnerId` pays it.
 * `id` keeps a share or room that's there already.
 */
export const rentSharesInput = z.object({
    shares: z
        .array(
            z
                .object({
                    id: id.optional(),
                    room: z.string().trim().min(1, 'Name the room').max(MAX_ROOM_NAME).nullable().default(null),
                    runnerId: id.nullable(),
                    mode: z.enum(RENT_SHARE_MODES),
                    value: z.number().int().min(0).max(MAX_FUND_DONATION).nullable().default(null),
                })
                .refine((s) => s.room !== null || s.runnerId !== null, { path: ['runnerId'], message: 'Pick who pays the share' }),
        )
        .max(MAX_RENT_SHARES),
});
export type RentSharesInput = z.input<typeof rentSharesInput>;

/**
 * One share of the HQ rent: their part this month and what of the rent account is theirs (below
 * 0: they owe). A room has a name, and can be empty (no runner: its part comes out of the
 * unassigned money) or offered to a runner who hasn't moved in.
 */
export interface CrewRentShareView {
    id: string;
    /** A room's name. None: a plain share */
    room: string | null;
    /** Who pays it: a room's resident, or someone it's offered to who's paying it already. None: an empty room */
    runner: RunnerCard | null;
    /** A room: whether its runner lives there (their living is the room) */
    resident: boolean;
    /** A room offered to this runner, who hasn't moved in yet */
    offeredTo: RunnerCard | null;
    mode: RentShareMode;
    value: number | null;
    /** Their part of the rent, at the rent as it is now */
    due: number;
    /** Put in less what rent and withdrawals took: carries over; negative means they owe */
    balance: number;
    /**
     * Owed in the rent account altogether (shares below nothing, and unassigned money below
     * nothing): rent goes through on whatever the account holds, so until it's paid in, that much
     * of the credit in it is covering for the shares that came up short.
     */
    owed: number;
}

// Admins' discounts on living costs: a percent off rent and off lifestyle

const percent = z.number().int().min(0).max(100);
export const discountValue = z.object({ rent: percent, lifestyle: percent });
/** Everyone's discount, or one player's or crew's (null takes theirs off, so everyone's applies again) */
export const discountInput = z.object({
    target: z.discriminatedUnion('kind', [z.object({ kind: z.literal('everyone') }), z.object({ kind: z.literal('player'), id: z.string().regex(/^\d+$/) }), z.object({ kind: z.literal('crew'), id })]),
    discount: discountValue.nullable(),
});
export type DiscountInput = z.infer<typeof discountInput>;

/** Every discount, for the admins' page. Players and crews with none of their own have null. */
export interface DiscountsView {
    everyone: Discount;
    players: { member: Member; discount: Discount | null }[];
    crews: { id: string; slug: string; name: string; discount: Discount | null }[];
}

// Banking: optional, per runner. A runner is in once it holds an account.

/** Most an account opens with, one spend, or one transfer */
export const MAX_BANK_AMOUNT = 100_000_000;
export const MAX_BANK_NOTE = 200;
export const MAX_ACCOUNT_NAME = 40;
/** Accounts one runner can hold, one colour each in the pay split bar. Runners who had more before keep them, but can't open or accept another. */
export const MAX_ACCOUNTS = 7;
/** Runners sharing one account */
export const MAX_HOLDERS = 10;

export const BANK_ENTRY_KINDS = ['opening', 'gig', 'transferIn', 'transferOut', 'spend', 'crewDonation', 'crewWithdrawal', 'rent', 'admin', 'bills', 'loan', 'repayment', 'inheritance', 'downtime', 'income', 'reward'] as const;
export type BankEntryKind = (typeof BANK_ENTRY_KINDS)[number];

const bankAmount = z.number().int().min(1).max(MAX_BANK_AMOUNT);

/** Opening an account. Only a runner's first opens with money in it. */
export const openAccountInput = z.object({ runnerId: id, name: text(MAX_ACCOUNT_NAME), opening: z.number().int().min(0).max(MAX_BANK_AMOUNT) });
export type OpenAccountInput = z.infer<typeof openAccountInput>;
export const renameAccountInput = z.object({ name: text(MAX_ACCOUNT_NAME) });
/** One of the player's runners holding the account (admins: any holder) */
export const holderInput = z.object({ runnerId: id });
/** A holder setting what the account is saving up to, or (null) taking it off */
export const goalInput = z.object({ runnerId: id, goal: goal.nullable() });
/** Whether the runner's living costs come out of this account at the month start (off: their primary pays) */
/** Which account is primary and which pays the bills (null: the primary does), set together */
export const bankRolesInput = z.object({ primary: id, bills: id.nullable() });
export type BankRolesInput = z.infer<typeof bankRolesInput>;
/** Places one runner's gig pay can be split between, besides their primary account */
export const MAX_SPLITS = 10;
const splitTarget = z.object({ kind: z.enum(['account', 'contribute', 'share', 'rent']), id });
/**
 * Where a part of a runner's gig pay goes: one of their own accounts (`account`, its ID), a crew
 * they're in as a whole (`contribute`, the crew's ID: its income split divides it between the
 * crew's accounts), their own rent share (`share`, the crew's rent account's ID), or their own
 * share in the rent account of the place they live in (`rent`, its ID).
 */
export type SplitTarget = z.infer<typeof splitTarget>;
/**
 * Where a runner's gig pay goes besides their primary: `priority` accounts fill to their goals in
 * order first, then `splits` take whole percents of what's left. The primary gets the rest.
 */
export const paySplitsInput = z
    .object({
        priority: z.array(splitTarget).max(MAX_SPLITS).default([]),
        splits: z
            .array(z.object({ to: splitTarget, percent: z.number().int().min(1).max(100) }))
            .max(MAX_SPLITS)
            .refine((s) => s.reduce((sum, x) => sum + x.percent, 0) <= 100, 'The shares come to more than 100%.'),
    })
    .refine((x) => x.priority.length + x.splits.length <= MAX_SPLITS, `${MAX_SPLITS} accounts at most.`)
    .refine((x) => {
        const ids = [...x.priority.map((t) => t.id), ...x.splits.map((s) => s.to.id)];
        return new Set(ids).size === ids.length;
    }, 'Each account once.');
/** A runner's pay split as the service takes it: `priority` can be left out (none) */
export type PaySplitsInput = { runnerId: string } & z.input<typeof paySplitsInput>;
/** A share of gig pay */
export interface PaySplitView {
    to: SplitTarget;
    percent: number;
}

/**
 * How money coming in to the crew as a whole is divided between its accounts: gig pay runners
 * split to the crew, contributions from the bank page, money sent to the crew, money put in
 * without picking an account, and wills leaving it money without naming an account. `priority`
 * accounts (crew account IDs) fill to their goals in order first (the rent account's goal is the
 * rent), then `splits` take whole percents of what's left. The primary gets the rest, and can't be
 * in either. Into the rent account, it counts toward the rent share of the runner whose money it
 * is, if they have one there.
 */
export const crewIncomeInput = z
    .object({
        priority: z.array(id).max(MAX_SPLITS).default([]),
        splits: z
            .array(z.object({ accountId: id, percent: z.number().int().min(1).max(100) }))
            .max(MAX_SPLITS)
            .refine((s) => s.reduce((sum, x) => sum + x.percent, 0) <= 100, 'The splits come to more than 100%.'),
    })
    .refine((x) => {
        const ids = [...x.priority, ...x.splits.map((s) => s.accountId)];
        return new Set(ids).size === ids.length;
    }, 'Each account once.');
export type CrewIncomeInput = z.input<typeof crewIncomeInput>;
export interface CrewIncomeView {
    priority: string[];
    splits: { accountId: string; percent: number }[];
}

/** A founder keeping a crew account on their own bank tab, or taking it off */
export const crewAccountPinInput = z.object({ pinned: z.boolean() });
// Loans between runners

/** The longest a loan or payment plan runs: two years */
export const MAX_LOAN_WEEKS = 104;
export const LOAN_REPAYMENTS = ['weekly', 'end'] as const;
export type LoanRepayment = (typeof LOAN_REPAYMENTS)[number];
/** compound: interest a week on everything owed. simple: on what's left of the loan itself. */
export const LOAN_INTEREST_STYLES = ['compound', 'simple'] as const;
export type LoanInterestStyle = (typeof LOAN_INTEREST_STYLES)[number];
/** A loan's terms: a fee when it starts and interest a week (whole percents, the interest compounding or simple), weeks, and how it's paid back */
const loanTerms = {
    fee: z.number().int().min(0).max(100).default(0),
    interest: z.number().int().min(0).max(100),
    interestStyle: z.enum(LOAN_INTEREST_STYLES).default('compound'),
    termWeeks: z.number().int().min(1).max(MAX_LOAN_WEEKS),
    repayment: z.enum(LOAN_REPAYMENTS),
};
/** An account lending: the lender's terms, the most one loan can be, and up to what loans go through without asking */
export const loanPoolInput = z
    .object({
        ...loanTerms,
        max: z.number().int().min(1).max(MAX_BANK_AMOUNT),
        autoMax: z.number().int().min(1).max(MAX_BANK_AMOUNT).nullable().default(null),
        note: z.string().trim().max(200).default(''),
    })
    .refine((p) => p.autoMax === null || p.autoMax <= p.max, 'Without asking can be at most the most a loan can be.');
export type LoanPoolInput = z.infer<typeof loanPoolInput>;
export const loanPoolSave = z.object({ runnerId: id, pool: loanPoolInput.nullable() });
export type LoanPoolSave = z.infer<typeof loanPoolSave>;
/** Asking an account for a loan, as one of the player's runners */
export const loanRequestInput = z.object({ runnerId: id, accountId: id, amount: z.number().int().min(1).max(MAX_BANK_AMOUNT), note: z.string().trim().max(MAX_BANK_NOTE).default('') });
export type LoanRequestInput = z.infer<typeof loanRequestInput>;
/** The lender's new terms, sent back for the borrower to say yes to */
export const loanCounterInput = z.object({ runnerId: id, amount: z.number().int().min(1).max(MAX_BANK_AMOUNT), ...loanTerms, note: z.string().trim().max(200).default('') });
export type LoanCounterInput = z.infer<typeof loanCounterInput>;
/** Which of the player's runners is acting: the borrower, or a holder of the lending account */
export const loanActInput = z.object({ runnerId: id });
export type LoanActInput = z.infer<typeof loanActInput>;
const agreedTerms = z.object({ amount: z.number().int(), fee: z.number().int(), interest: z.number().int(), interestStyle: z.enum(LOAN_INTEREST_STYLES), termWeeks: z.number().int(), repayment: z.enum(LOAN_REPAYMENTS) });
export type LoanTerms = Pick<z.infer<typeof agreedTerms>, 'amount' | 'fee' | 'interest' | 'termWeeks'> & { interestStyle: string; repayment: string };
/** Saying yes to a lender's terms: the ones on the screen, so terms changed meanwhile aren't agreed to unread */
export const loanAcceptInput = loanActInput.extend({ terms: agreedTerms.optional() });
export type LoanAcceptInput = z.infer<typeof loanAcceptInput>;
/** A lender counting money the borrower sent them in a chat as a payment on the loan */
export const loanTowardsInput = z.object({ runnerId: id, transferId: id });
export type LoanTowardsInput = z.infer<typeof loanTowardsInput>;
export const loanRepayInput = z.object({ runnerId: id, accountId: id, amount: z.number().int().min(1).max(MAX_BANK_AMOUNT) });
export type LoanRepayInput = z.infer<typeof loanRepayInput>;
/**
 * A payment plan: a seller (one of the player's runners, from an account they hold, which the
 * payments go to) offers a buyer something to pay for over time. No money changes hands at the
 * start but the deposit, out of the price, when the buyer agrees. With onDelivery it starts (due
 * dates, interest) only once the seller says it's delivered, and until then either side can call it off.
 */
export const planOfferInput = z
    .object({
        runnerId: id,
        accountId: id,
        buyerId: id,
        amount: z.number().int().min(1).max(MAX_BANK_AMOUNT),
        deposit: z.number().int().min(0).max(MAX_BANK_AMOUNT).default(0),
        ...loanTerms,
        onDelivery: z.boolean().default(false),
        note: z.string().trim().min(1, 'Say what it is for.').max(MAX_BANK_NOTE),
    })
    .refine((p) => p.deposit < p.amount, { message: 'The deposit has to be less than the price.', path: ['deposit'] });
export type PlanOfferInput = z.infer<typeof planOfferInput>;
/** The buyer agreeing to a plan: which of their accounts the deposit comes out of (none without one) */
export const planAcceptInput = z.object({ runnerId: id, accountId: id.nullable().default(null) });
export type PlanAcceptInput = z.infer<typeof planAcceptInput>;
/** Either side calling a plan off before delivery, saying why. The seller says how much of the deposit goes back (0 keeps it), and from which account. */
export const planCallOffInput = z.object({
    runnerId: id,
    note: z.string().trim().min(1, 'Say why.').max(200),
    refund: z.number().int().min(0).max(MAX_BANK_AMOUNT).default(0),
    accountId: id.nullable().default(null),
});
export type PlanCallOffInput = z.infer<typeof planCallOffInput>;
/** The seller deciding on the deposit of a plan the buyer called off: how much goes back (0 keeps it), from which account */
export const depositRefundInput = z.object({ runnerId: id, amount: z.number().int().min(0).max(MAX_BANK_AMOUNT), accountId: id.nullable().default(null) });
export type DepositRefundInput = z.infer<typeof depositRefundInput>;

export type LoanStatus = 'requested' | 'countered' | 'declined' | 'cancelled' | 'active' | 'repaid' | 'forgiven' | 'offered' | 'building' | 'calledOff';
/** An account that lends, as borrowers see it */
export interface LoanPoolView {
    accountId: string;
    name: string;
    holders: RunnerCard[];
    fee: number;
    interest: number;
    interestStyle: LoanInterestStyle;
    termWeeks: number;
    repayment: LoanRepayment;
    max: number;
    note: string;
    /** What it could lend now: its most, or what's in it if that's less */
    available: number;
}
export interface LoanView {
    id: string;
    status: LoanStatus;
    /** The runner looking at it is borrowing, or holds the lending account */
    side: 'borrower' | 'lender';
    /** A loan (money lent) or a payment plan (paying for something over time: borrower is the buyer, the account the seller's) */
    kind: 'loan' | 'plan';
    /** Plans: paid up front when agreed, out of the price (amount) */
    deposit: number;
    /** Plans: it starts once the seller says it's delivered */
    onDelivery: boolean;
    deliveredAt: number | null;
    /** Plans called off: why, and by which side */
    callOffNote: string | null;
    calledOffBy: 'borrower' | 'lender' | null;
    /** Plans called off: how much of the deposit went back (0: kept), null until the seller says */
    depositRefunded: number | null;
    account: { id: string; name: string; holders: RunnerCard[] };
    borrower: RunnerCard;
    amount: number;
    fee: number;
    interest: number;
    interestStyle: LoanInterestStyle;
    termWeeks: number;
    repayment: LoanRepayment;
    note: string;
    counterNote: string | null;
    owed: number;
    repaid: number;
    /** Unix ms */
    startedAt: number | null;
    createdAt: number;
    dueDates: number[];
    next: { n: number; at: number; amount: number } | null;
    overdue: boolean;
    /** Whose move it is: a request or new terms to answer, a plan offered, a called-off plan's deposit to decide on */
    turn: 'lender' | 'borrower' | null;
    entries: { kind: 'principal' | 'fee' | 'interest' | 'repayment' | 'forgiven'; amount: number; at: number }[];
}
/** A runner's loans, either side, and the accounts they could borrow from */
export interface RunnerLoansView {
    loans: LoanView[];
    pools: LoanPoolView[];
}

// Wills

/** A crew's: which of its accounts money goes in (none: its primary) */
const heirInput = z.object({ kind: z.enum(['runner', 'crew']), id, accountId: id.nullish() });
export type HeirInput = z.infer<typeof heirInput>;
const thingId = z.union([id, z.literal(ALL_FILES)]);
/** A runner's will: money to runners or crews (fixed sums first, in order, then percentages of what's left), belongings, who gets everything else (nobody picked: their crew), and notes */
export const willInput = z.object({
    note: prose(MAX_WILL_NOTE).default(''),
    bequests: z
        .array(
            z
                .object({
                    kind: z.enum(['fixed', 'percent']),
                    amount: z.number().int().min(1).max(MAX_BANK_AMOUNT),
                    heir: heirInput,
                    /** Who has it if they can't */
                    backup: heirInput.nullish(),
                })
                .refine((b) => b.kind !== 'percent' || b.amount <= 100, { message: 'A share is 100% at most.', path: ['amount'] }),
        )
        .max(MAX_BEQUESTS)
        .refine((bs) => bs.filter((b) => b.kind === 'percent').reduce((sum, b) => sum + b.amount, 0) <= 100, 'The shares come to more than 100%.'),
    gifts: z
        .array(
            z
                /** `erase`: files, deleted and not given */
                .object({ kind: z.enum(GIFT_KINDS), id: thingId, erase: z.boolean().default(false), heir: heirInput.nullish(), backup: heirInput.nullish() })
                .refine((g) => (g.erase ? isFiles(g.kind) && !g.heir : !!g.heir), 'Pick who gets each thing. Only files can be deleted.')
                .refine((g) => !runnerOnly(g.kind) || [g.heir, g.backup].every((h) => h?.kind !== 'crew'), 'Inventions and furnishings go to a runner.'),
        )
        .max(MAX_GIFTS)
        .refine((gs) => new Set(gs.map((g) => `${g.kind}:${g.id}`)).size === gs.length, "The same thing can't be left twice.")
        .default([]),
    rest: heirInput.nullish(),
});
export type WillInput = z.infer<typeof willInput>;
export type { WillHeir };
export interface WillView {
    note: string;
    /** No heir: whoever it was has been deleted since */
    bequests: { kind: 'fixed' | 'percent'; amount: number; heir: WillHeir | null; backup: WillHeir | null; paid: number | null }[];
    gifts: { kind: GiftKind; id: string; name: string; erase: boolean; heir: WillHeir | null; backup: WillHeir | null }[];
    /** Who gets everything else. Null: their crew */
    rest: WillHeir | null;
    /** Once it's been read: where everything went. Files only for their player and admins */
    outcome: WillOutcome[];
    /** Unix ms: they died, and an admin has to go through what they left */
    waitingAt: number | null;
    /** What their accounts held alone have in them now: what the will would share out. Only for their player and admins, while they live. */
    estate: number | null;
    /** Unix ms: when it was read (they died) */
    readAt: number | null;
}

/** An admin's word on everything someone left. `money`: what they had when it was looked at */
export const estateInput = z.object({
    money: z.number().int(),
    lines: z.array(z.object({ kind: z.enum(['money', ...GIFT_KINDS]), id: z.string().min(1).max(40), do: z.enum(ESTATE_DOES), to: heirInput.nullish() })).max(2000),
});
export type EstateInput = z.infer<typeof estateInput>;

/** A holder asking another runner to share the account */
export const bankInviteInput = z.object({ asRunnerId: id, runnerId: id });
/** Money out, and what for */
export const spendInput = z.object({ asRunnerId: id, amount: bankAmount, note: text(MAX_BANK_NOTE) });
export type SpendInput = z.infer<typeof spendInput>;

/** What money a player adds came from. Its label starts the entry's note ("Sold: a Very Heavy Pistol"). */
export const INCOME_TYPES = { sold: 'Sold', reward: 'Reward', found: 'Found', job: 'Paid for work', other: 'Other' } as const;
export type IncomeType = keyof typeof INCOME_TYPES;
export const incomeInput = z.object({ asRunnerId: id, amount: bankAmount, type: z.enum(Object.keys(INCOME_TYPES) as [IncomeType, ...IncomeType[]]), note: text(MAX_BANK_NOTE) });
export type IncomeInput = z.infer<typeof incomeInput>;
/** Admins: money in (positive) or out (negative), and why */
export const adjustInput = z.object({
    amount: z.number().int().min(-MAX_BANK_AMOUNT).max(MAX_BANK_AMOUNT).refine((n) => n !== 0, 'More than nothing.'),
    note: text(MAX_BANK_NOTE),
});
export type AdjustInput = z.infer<typeof adjustInput>;

/** The same for a crew's account. In the rent account while it has shares: whose it counts toward (null: the unassigned money) */
export const crewAdjustInput = adjustInput.extend({ shareRunnerId: id.nullable().default(null) });
export type CrewAdjustInput = z.input<typeof crewAdjustInput>;

/** Paying a month's living costs, which the month start couldn't take, from one of the runner's accounts */
export const payBillInput = z.object({ month: z.string().regex(/^\d{4}-\d{2}$/), accountId: id });
export type PayBillInput = z.infer<typeof payBillInput>;

/** A month of living costs a runner who banks hasn't paid: the account they come out of didn't cover them at the month start. */
export interface OwedBill {
    month: string;
    /** All that's still owed */
    amount: number;
    /** How much of it is the rent on their home, when that's paid apart from the rest (a rent account, or a landlord) */
    rent: number;
    /** When the month start billed it: a week on, it's a Death Save a day until it's paid */
    since: number;
}

/** Money sent with a chat message: how much, what for, and from which account when the sender banks. */
export const transferInput = z.object({ amount: bankAmount, note: text(MAX_BANK_NOTE), fromAccountId: id.nullable().default(null) });
export type TransferInput = z.infer<typeof transferInput>;

/** Asking for money in a chat: how much and what for. */
export const moneyRequestInput = z.object({ amount: bankAmount, note: text(MAX_BANK_NOTE) });
export type MoneyRequestInput = z.infer<typeof moneyRequestInput>;

/** Paying money asked for: from one of the runner's accounts (their primary if none), or from one of the crew's (its primary if none). */
export const payRequestInput = z.object({ accountId: id.nullable().default(null), crewAccountId: id.nullable().default(null) });
export type PayRequestInput = z.infer<typeof payRequestInput>;

/** Opening the rent account of a runner's home: a new one, or (accountId) one they hold turned into it, saying how much of what's in it is whose */
export const rentAccountInput = z.object({
    name: text(MAX_ACCOUNT_NAME),
    accountId: id.nullable().default(null),
    shares: z.array(z.object({ runnerId: id, amount: z.number().int().min(0).max(MAX_BANK_AMOUNT) })).max(MAX_HOLDERS).default([]),
});
export type RentAccountInput = z.input<typeof rentAccountInput>;
/** Paying into the rent account of the place they live in, from one of the runner's accounts. forId: whose share it counts toward (whoever has the place can pick anyone living there); none: their own */
export const payRentInput = z.object({ accountId: id, amount: bankAmount, forId: id.nullable().default(null) });
export type PayRentInput = z.input<typeof payRentInput>;

/** Asking for money from the bank page: of a runner or fixer (in your chat with them), or of one of your crews (in its chat). */
export const bankRequestInput = z.object({ to: z.object({ kind: z.enum(['runner', 'crew']), id }), amount: bankAmount, note: text(MAX_BANK_NOTE) });
export type BankRequestInput = z.infer<typeof bankRequestInput>;

/** One end of a move on the bank page: one of the runner's accounts, a crew account by ID, their rent share (the crew's rent account's ID), or (only to) a crew as a whole by the crew's ID, through its income split; or (`rent`) their own money in the rent account of the place they live in */
const bankEnd = z.object({ kind: z.enum(['account', 'crew', 'share', 'contribute', 'rent']), id });
/** Moving money between the runner's own accounts, into an account of a crew they're in, or (founders) out of one. The reference is optional. */
export const bankMoveInput = z.object({ from: bankEnd, to: bankEnd, amount: bankAmount, note: z.string().trim().max(MAX_BANK_NOTE).default('') });
export type BankMoveInput = z.infer<typeof bankMoveInput>;
/** Sending money from one of the runner's accounts to another runner, a fixer or a crew, with a payment reference both sides see */
export const bankSendInput = z.object({ accountId: id, to: z.object({ kind: z.enum(['runner', 'crew']), id }), amount: bankAmount, note: text(MAX_BANK_NOTE) });
export type BankSendInput = z.infer<typeof bankSendInput>;

/** Most history entries on one page */
export const MAX_HISTORY_PAGE = 30;
/** One page of a runner's bank history, newest first, narrowed down. With a crew account, that account's instead of the runner's. */
export const bankHistoryQuery = z.object({
    accountId: id.optional(),
    crewAccountId: id.optional(),
    /** Who or what the money was with: runner:<id>, crew:<id> or kind:<kind> (see BankParties) */
    with: z.string().max(80).optional(),
    q: z.string().trim().max(100).optional(),
    /** Unix ms, both ends included */
    from: z.coerce.number().int().optional(),
    to: z.coerce.number().int().optional(),
    page: z.coerce.number().int().min(1).default(1),
    size: z.coerce.number().int().min(5).max(MAX_HISTORY_PAGE).default(15),
});
export type BankHistoryQuery = z.infer<typeof bankHistoryQuery>;

export interface BankHistoryEntry {
    id: string;
    amount: number;
    /** 'fund' for a crew fund's own entries */
    kind: BankEntryKind | 'fund';
    note: string | null;
    by: string | null;
    /** The account's name ("Crew: account" for a crew's) */
    account: string;
    /** Unix ms */
    at: number;
}

export interface BankHistoryView {
    entries: BankHistoryEntry[];
    /** Entries matching, across every page */
    total: number;
    page: number;
    size: number;
}

/** How far back a money-over-time chart goes: the last 30, 90 or 365 days, or since the first entry */
export const MONEY_RANGES = ['30', '90', '365', 'all'] as const;
export type MoneyRange = (typeof MONEY_RANGES)[number];
export const moneySeriesQuery = z.object({
    range: z.enum(MONEY_RANGES).default('30'),
    /** Whose days: each point is a day's end on this clock */
    tz: timezone.default('UTC'),
});
export type MoneySeriesQuery = z.infer<typeof moneySeriesQuery>;

export interface MoneySeriesAccount {
    id: string;
    name: string;
    /** 0 to 6: its colour (ACCOUNT_COLOURS on the web): the runner's own for theirs, by order for a crew's */
    colour: number;
    closed: boolean;
}

export interface MoneySeriesDay {
    /** "2026-12-06", on the asked clock */
    day: string;
    /** Every account's balance at the day's end, added up */
    total: number;
    /** Each account's, in the order of `accounts` */
    balances: number[];
}

/** A runner's or crew's money at the end of each day, oldest first, ending today. */
export interface MoneySeries {
    accounts: MoneySeriesAccount[];
    days: MoneySeriesDay[];
}

/** Who and what a runner's money has been with, to narrow the history down by */
export interface BankParties {
    /** handle: their alias, slug: their handle */
    runners: { id: string; handle: string; slug: string }[];
    crews: { id: string; name: string }[];
    kinds: BankEntryKind[];
}

export interface BankAccountView {
    id: string;
    name: string;
    balance: number;
    closed: boolean;
    /** 0 to 6: its colour for this runner (ACCOUNT_COLOURS on the web) */
    colour: number;
    /** Whether it's this runner's primary account */
    primary: boolean;
    /** Whether this runner's living costs come out of it (none marked: the primary's) */
    bills: boolean;
    /** Eb it's saving up to: for an account someone pays living costs from, a month of them */
    goal: number | null;
    /** 'bills': the goal follows the living costs of whoever pays them from it, so it isn't set by hand */
    goalFrom: 'own' | 'bills';
    /** It lends: the terms its holders set. Kept when closed (open false) for loans already out. */
    pool: (LoanPoolInput & { open: boolean }) | null;
    holders: RunnerCard[];
    /** Runners asked to share it, still to say */
    invited: RunnerCard[];
    /** What's been spent on before, newest first, for suggestions */
    spentOn: string[];
}

/** The rent on the place a runner lives in, and its rent account, as someone living there sees it. */
export interface HomeRentView {
    /** Whoever has the place: its main renter, or its owner */
    host: RunnerCard;
    /** This runner has it: they run the account, and can pay in for the others */
    canManage: boolean;
    place: string;
    /** Bought: no rent of its own, and what the others are charged goes to the host */
    owned: boolean;
    /** What it comes to on the next 1st: everyone's shares together (without a rent account, a tenant's own) */
    due: number;
    /** The month that's for, "2027-01" */
    month: string;
    account: { id: string; name: string; balance: number; /** 0 to 6 */ colour: number } | null;
    /** Everyone living there, the host first. Without a rent account, a tenant sees only their own */
    people: {
        runner: RunnerCard;
        /** Their share a month, less any discount of theirs */
        due: number;
        /** What of the account is theirs */
        balance: number;
        /** Earlier months of it they still owe */
        owed: number;
    }[];
}

/** A runner's banking, for their player and admins. No accounts: they're not in. */
export interface RunnerBankView {
    runner: RunnerCard;
    accounts: BankAccountView[];
    /** Accounts other runners have asked this one to share */
    invites: { accountId: string; name: string; by: string; holders: RunnerCard[]; at: number }[];
    /**
     * The crews they're in, and the crew accounts on their bank tab: the shown ones, and for
     * founders also those they pin. Anyone contributes to the crew as a whole (`{ kind:
     * 'contribute', id: crewId }`: its income split divides it); members put money in a listed
     * account, founders take it out, members within a weekly limit.
     */
    crews: {
        crewId: string;
        slug: string;
        name: string;
        founder: boolean;
        accounts: CrewAccountView[];
        /** What the crew's income split's priority accounts still need to reach their goals: how much a priority `contribute` pay split takes. Null: the crew fills none first, so it takes nothing. */
        contributeRoom: number | null;
        /** Their share of the crew's HQ rent, if they have one: paid into (never out of) as `{ kind: 'share', id: crewAccountId }`, and a pay split target as `{ kind: 'share', id: crewAccountId }` */
        rentShare: { crewAccountId: string; balance: number; due: number; /** Owed in the rent account altogether (see CrewRentShareView.owed) */ owed: number } | null;
    }[];
    /** Accounts their gig pay fills to its goals, in this order, before the shares */
    priority: SplitTarget[];
    /** Shares of what's left of their gig pay, going somewhere other than their primary account */
    splits: PaySplitView[];
    /** The rent on the place they live in. Null: nowhere with rent */
    rent: HomeRentView | null;
    /** Months of living costs still to pay, oldest first */
    owed: OwedBill[];
    /** Who and what their money has been with, for narrowing the history down */
    parties: BankParties;
}

/** The player's runners' accounts in short, for pickers (sending money, the crew fund). */
export interface BankAccountChoice {
    id: string;
    name: string;
    balance: number;
    primary: boolean;
    runnerId: string;
}

/** Money sent to an NPC fixer, for admins on their profile. */
export interface FixerTakings {
    total: number;
    transfers: { id: string; amount: number; note: string; from: RunnerCard; chatId: string; at: number }[];
}

export const prisonerInput = z.object({ name: text(80), note: z.string().trim().max(300).default('') });
export const practiceInput = z.object({ runnerId: id, skills: z.array(z.string()).min(1).max(2) });
export const projectInput = z.object({ runnerId: id, name: text(80) });
export const runnerOnlyInput = z.object({ runnerId: id });

/** What a runner gets from their crews' HQs, for their profile. Their player and admins only. */
export interface RunnerHqPerks {
    crews: {
        crew: { id: string; slug: string; name: string };
        /** Benefits for anyone in the crew, or for this runner's roles */
        benefits: { improvement: string; upgraded: boolean; text: string }[];
        luck: number;
        rentPaid: boolean;
    }[];
    practice: { crew: string; skills: string[]; at: number } | null;
    projects: { crew: string; name: string; weeks: number }[];
    /** Crew accommodation they could claim on their Home page, with the one they have */
    homes: { id: string; crew: string; living: string; label: string; taken: number; occupants: number }[];
    /** HQ rooms offered to them, and the one they live in */
    rooms: RoomOffer[];
}

/** An HQ room as the runner offered it (or living in it) sees it. */
export interface RoomOffer {
    id: string;
    crew: { id: string; slug: string; name: string };
    room: string;
    /** What the HQ gives whoever lives there */
    place: PlaceGives;
    /** Its part of the HQ rent a month, at the rent now */
    due: number;
    /** They live there */
    resident: boolean;
}

/** A share of a runner's rent, for a bedroom they let: as a crew rent share (RENT_SHARE_MODES) */
const roomShare = {
    mode: z.enum(RENT_SHARE_MODES),
    value: z.number().int().min(0).max(1_000_000).nullable().default(null),
    /** Parking spaces that come with it, theirs alone; or `parkingShared`: they use the host's, with everyone else */
    parking: z.number().int().min(0).max(50).default(0),
    parkingShared: z.boolean().default(false),
};

/** A host offering a bedroom in their place to another runner, for a share of the rent */
export const roomOfferInput = z
    .object({ runnerId: id, name: z.string().trim().max(MAX_ROOM_NAME).default(''), ...roomShare })
    .refine((s) => s.mode === 'rest' || s.value !== null, { path: ['value'], message: 'Give the share an amount' })
    .refine((s) => s.mode !== 'percent' || (s.value ?? 0) <= 100, { path: ['value'], message: 'A percent goes up to 100' });
export type RoomOfferInput = z.input<typeof roomOfferInput>;

/** A host changing a bedroom's share (its tenant takes it or moves out) or its name */
export const roomShareInput = z
    .object({ name: z.string().trim().min(1, 'Name the room').max(MAX_ROOM_NAME), ...roomShare })
    .refine((s) => s.mode === 'rest' || s.value !== null, { path: ['value'], message: 'Give the share an amount' })
    .refine((s) => s.mode !== 'percent' || (s.value ?? 0) <= 100, { path: ['value'], message: 'A percent goes up to 100' });
export type RoomShareInput = z.input<typeof roomShareInput>;

/** A bedroom a runner lets in their place (shared/sharing.ts), as the host or its tenant sees it */
export interface LetRoomView {
    id: string;
    name: string;
    host: RunnerCard;
    /** Who lives there */
    tenant: RunnerCard | null;
    /** Offered to them, not moved in yet */
    offeredTo: RunnerCard | null;
    mode: RentShareMode;
    value: number | null;
    /** Parking that comes with it: so many spaces of their own, or the host's shared */
    parking: number;
    parkingShared: boolean;
    /** Its part of the rent a month, before anyone's discount */
    part: number;
    /** A new share the host asked for, waiting on the tenant: what it would be, and its part then */
    ask: { mode: RentShareMode; value: number | null; part: number } | null;
    /** The host moved since the tenant last said they'd stay: they come along, or move out */
    moved: boolean;
    /** The host's place, which the room gives */
    place: { label: string; dtMonth: number; dtGig: number; humanity: number; rent: number; /** Bought: the part is what the host charges for the room, and it goes to them */ owned: boolean };
}

/** A runner's shared living: the bedrooms they let in their place, and the ones they're in or offered. Their player and admins. */
export interface SharingView {
    /** Their own place, when it has bedrooms to let */
    home: {
        label: string;
        bedrooms: number;
        /** Its whole rent a month, before discounts */
        rent: number;
        /** What the tenants' shares leave them to pay, before their discount */
        part: number;
        /** Bought: no rent, but they can charge for rooms */
        owned: boolean;
        /** Its parking spaces */
        spaces: number;
        rooms: LetRoomView[];
    } | null;
    /** The bedroom they live in at someone else's place */
    room: LetRoomView | null;
    /** Bedrooms offered to them */
    offers: LetRoomView[];
}

/** A crew asking one of your runners to join. */
export interface CrewInvite {
    crew: { id: string; slug: string; name: string; tagline: string };
    runner: RunnerCard;
    invitedBy: Member;
    createdAt: number;
}

/**
 * A gig's pay: the primary objective alone, up to that plus every secondary bonus. Per-each
 * bonuses count once and make it open-ended (`open`: shown with a + after the top end).
 * Undisclosed objectives don't count (players can't know them) but make it open-ended too.
 */
type Paid = { pay: number; splitPay?: boolean; objectives: { bonus: number | null; each?: boolean; secret?: boolean }[] };
export const payRange = (gig: Paid & { operation?: { allBonus: number | null; teams: Paid[] } | null }): { min: number; max: number; open: boolean } => {
    // An Operation: what it pays, up to that with the bonus for every team and the best-paid team's own
    if (gig.operation) {
        const teams = gig.operation.teams.map((t) => payRange(t));
        const top = (pick: (r: { min: number; max: number }) => number, of: (...n: number[]) => number) => (teams.length ? of(...teams.map(pick)) : 0);
        return { min: gig.pay + top((t) => t.min, Math.min), max: gig.pay + (gig.operation.allBonus ?? 0) + top((t) => t.max, Math.max), open: teams.some((t) => t.open) };
    }
    const known = gig.objectives.filter((o) => !o.secret);
    return {
        min: gig.pay,
        max: gig.pay + known.reduce((sum, o) => sum + (o.bonus ?? 0), 0),
        open: known.some((o) => o.each && !!o.bonus) || gig.objectives.some((o) => o.secret),
    };
};

/** How many live gigs a player is signed up to, against the limit (0 is no limit). */
export interface MySignups {
    used: number;
    max: number;
}

/** How many finished gigs the board's list carries, and each page of older ones. */
export const OLD_GIGS_PAGE = 24;

/** A page of finished gigs (GET /api/gigs/old), and whether there are older ones still. */
export interface OldGigs {
    gigs: GigView[];
    more: boolean;
}

/** Undisclosed objectives come out when sign-ups lock and the job is on. */
export const objectivesRevealed = (status: GigStatus) => status === 'closed' || status === 'completed';

// Chats

/** system: notices from DEADLINE itself to one character, which nobody can reply to */
export const CHAT_KINDS = ['direct', 'group', 'crew', 'gig', 'system'] as const;
export type ChatKind = (typeof CHAT_KINDS)[number];
/** Discord's limit on a message */
export const MAX_MESSAGE = 2000;
export const MAX_CHAT_IMAGES = 4;
export const MAX_CHAT_RECIPIENTS = 10;
export const MAX_CHAT_NAME = 60;

/** Starting a chat as one of your characters (or, for admins, an NPC fixer). One recipient opens your direct chat with them. */
export const newChatInput = z.object({
    asRunnerId: id,
    recipientIds: z.array(id).min(1).max(MAX_CHAT_RECIPIENTS),
    name: optionalText(MAX_CHAT_NAME).default(null),
});
export type NewChatInput = z.infer<typeof newChatInput>;

/** What a card in a message can show: a gig, a runner, or a fixer's profile */
export const CHAT_CARD_KINDS = ['gig', 'runner', 'fixer', 'news'] as const;
export type ChatCardKind = (typeof CHAT_CARD_KINDS)[number];
export const MAX_CHAT_CARDS = 3;
/** A card attached to a message, by the gig's or runner's ID. Shown as it is now, not as it was. */
export const chatCardRef = z.object({ kind: z.enum(CHAT_CARD_KINDS), id });
export type ChatCardRef = z.infer<typeof chatCardRef>;
/** The page a card shows */
export const cardPath = (c: ChatCardRef) => (c.kind === 'news' ? `/news/${c.id}` : `/${c.kind}s/${c.id}`);

export const chatMessageInput = z
    .object({
        /** Null: an admin as themselves, out of character. No files or money. */
        asRunnerId: id.nullable(),
        body: z.string().trim().max(MAX_MESSAGE).default(''),
        imageIds: z.array(id).max(MAX_CHAT_IMAGES).default([]),
        /** One of the server's stickers (ChatExpressions) */
        stickerIds: z.array(z.string().regex(/^\d{15,25}$/)).max(1).default([]),
        cards: z.array(chatCardRef).max(MAX_CHAT_CARDS).default([]),
        /** Files from the player's characters' or crews', as copies or links, or new ones */
        files: z.array(chatFileInput).max(MAX_CHAT_FILES).default([]),
        /** Money sent with it. Direct chats only. */
        transfer: transferInput.nullable().default(null),
        /** Money asked for: of the other character in a direct chat, or of the crew in its chat */
        request: moneyRequestInput.nullable().default(null),
        /** Out of character: the player talking, not the character. No money. */
        ooc: z.boolean().optional(),
        /** A GIF from the GIF keyboard, by its GIPHY ID */
        gifId: z.string().regex(/^\w{1,40}$/).nullable().optional(),
    })
    .refine((m) => m.body || m.imageIds.length || m.stickerIds.length || m.cards.length || m.files.length || m.transfer || m.request || m.gifId, 'Say something.')
    .refine((m) => !(m.transfer && m.request), 'Send money or ask for it, not both.')
    .refine((m) => m.asRunnerId || m.ooc, 'Pick who is speaking.');
export type ChatMessageInput = z.infer<typeof chatMessageInput>;

/** A message's words, and on a money message what the money was for. */
export const editMessageInput = z.object({ body: z.string().trim().max(MAX_MESSAGE).default(''), note: text(MAX_BANK_NOTE).optional() });
export type EditMessageInput = z.infer<typeof editMessageInput>;
export const renameChatInput = z.object({ name: optionalText(MAX_CHAT_NAME) });
export const chatNotifyInput = z.object({ on: z.boolean() });

export const pushSubscriptionInput = z.object({
    endpoint: z.url().max(1000),
    keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});
export type PushSubscriptionInput = z.infer<typeof pushSubscriptionInput>;
export const pushEndpointInput = z.object({ endpoint: z.string().max(1000) });

/** A character in a chat. */
export interface ChatRunner {
    id: string;
    slug: string;
    handle: string;
    imageId: string | null;
    status: RunnerStatus;
    ownerId: string | null;
    /** An NPC fixer, played by the GMs */
    isNpc: boolean;
    /** The fixer profile's link, for NPCs */
    fixerSlug: string | null;
}

export interface ChatSummary {
    id: string;
    kind: ChatKind;
    /**
     * Its address on the web, from the viewer's side: /messages/crew/static-wolves,
     * /messages/gig/3f2a9c1b-overzealous-squanch, /messages/group/1a2b3c4d-night-shift,
     * /messages/cass/gato (yours first), /messages/deadline. /messages/<id> also works.
     */
    path: string;
    title: string;
    /** A group's own name, if it has one */
    name: string | null;
    /** The crew's logo or the gig's picture. Direct and group chats show their characters instead. */
    imageId: string | null;
    crewId: string | null;
    gigId: string | null;
    /** Direct chats: the other character, from the viewer's side */
    directWith: string | null;
    members: ChatRunner[];
    last: { handle: string; body: string; at: number } | null;
    /** Unix ms */
    lastMessageAt: number;
    unread: number;
    /** An admin overseeing a gig chat they've not spoken in: it doesn't count as unread or pop up for them */
    watching: boolean;
    /** Characters the viewer can send as here. Empty when they can only read. */
    speakable: string[];
    /**
     * Direct and group chats: the handles of the viewer's characters in it, so a player with
     * several can tell which one a chat is with (Gato to Sho, Gato to Shira). Empty when they've
     * only the one character, or it's another kind of chat.
     */
    as: string[];
    readOnly: boolean;
    archived: boolean;
    /** The viewer gets push notifications for it */
    notify: boolean;
    /** The chat's Discord thread */
    discordUrl: string | null;
    /** An admin reading players' own chat from All chats: they can read it, delete messages and join in as themselves, OOC */
    overseen: boolean;
    /** Players' own chat an admin joined by talking OOC in it. It's on their list like any other, and closing it takes them out again. */
    visiting: boolean;
    /** The viewer closed it. It comes back when someone says something. */
    closed: boolean;
}

export interface ChatMessageView {
    id: string;
    chatId: string;
    /** Only a name to show when no character sent it: a `system` message, or an admin talking OOC (`player`) */
    runner: { id: string; slug: string; handle: string; imageId: string | null; isNpc: boolean };
    /** From DEADLINE itself */
    system: boolean;
    /** Who wrote it: the player, or the admin speaking as an NPC or fixer */
    sentBy: string;
    /** Text, with custom emoji, character mentions and links in it (shared/chat-text.ts) */
    body: string;
    imageIds: string[];
    stickers: ChatSticker[];
    cards: ChatCardRef[];
    /** Files sent with it. What they say is loaded when one's opened. */
    files: ChatFile[];
    /** Money sent with it */
    transfer: ChatTransferView | null;
    /** Money in or out of a crew's account */
    money: ChatMoneyView | null;
    /** Money asked for */
    request: ChatRequestView | null;
    /** Something they asked a Fixer to buy for them */
    purchase: ChatPurchaseView | null;
    /** What the board posts about something that happened (crew HQ, rent, loans, wills, pay), shown as an embed */
    notice: ChatNoticeView | null;
    /** Unix ms */
    createdAt: number;
    editedAt: number | null;
    deleted: boolean;
    /** Out of character: the player talking. The web hides these once they're a day old, until you ask to see them (OOC_HIDE_MS). */
    ooc: boolean;
    /** OOC messages: the player who wrote it (their Discord name and picture), shown in place of the character */
    player: { name: string; avatar: string | null } | null;
    gif: ChatGif | null;
}

/** OOC messages older than this are tucked away on the web. */
export const OOC_HIDE_MS = 24 * 60 * 60_000;

/** Money sent in a chat. Which accounts isn't said, only whether the money moved on each side. */
export interface ChatTransferView {
    id: string;
    amount: number;
    note: string;
    fromRunnerId: string;
    to: { id: string; handle: string };
    /** The recipient lent to the sender (or sold them something on a plan) and counted it as a payment on that */
    loanId: string | null;
    /** It came out of one of the sender's accounts (or an NPC fixer sent it) */
    tracked: boolean;
    /** It went into the recipient's primary account */
    deposited: boolean;
}

/** Money asked for in a chat, and where it's got to. */
export interface ChatRequestView {
    id: string;
    amount: number;
    note: string;
    status: 'open' | 'paid' | 'declined' | 'cancelled';
    /** Asked of this character (a direct chat), or of the crew (its chat) */
    to: { id: string; handle: string; ownerId: string | null } | null;
    crew: { id: string; name: string } | null;
}

/** Something the message's sender asked a Fixer to buy for them with their discount (shared/fixer-buying.ts). */
export interface ChatPurchaseView {
    id: string;
    /** The full price */
    amount: number;
    note: string;
    /** 'paid': bought, by the Fixer or (no `deal`) by the buyer at the full price after a no */
    status: ChatRequestView['status'];
    /** The buyer's player. An admin may have asked for them. */
    buyerOwnerId: string | null;
    /** `deal`: the discount their Operator Rank gets them now, in percent */
    fixer: { id: string; handle: string; ownerId: string | null; deal: number };
    /** Once the Fixer bought it: their discount in percent, and how much of it in eb went back to the buyer and stayed with the Fixer */
    deal: { discount: number; back: number; kept: number } | null;
}

/** Money put in or taken out of a crew's account, as the crew chat shows it. Names only. */
export interface ChatMoneyView {
    amount: number;
    /** Where it came from, when not the character saying it: "Crew fund" */
    from: string | null;
    /** Where it went: "Crew fund", or the runner given it */
    to: string | null;
    note: string;
    /** The crew account, and what was in it after */
    balance: { account: string; amount: number } | null;
}

export const NOTICE_TONES = ['yellow', 'cyan', 'green', 'red'] as const;
export type NoticeTone = (typeof NOTICE_TONES)[number];

/**
 * Something that happened, as the board posts it in a chat: a card on the web and an embed on
 * Discord. Plain text, but for **bold** in its lines (no mentions or links).
 */
export interface ChatNoticeView {
    /** An emoji before the title */
    icon: string;
    title: string;
    /** Sentences under the title */
    lines: string[];
    /** Short label and value pairs, side by side */
    fields: { name: string; value: string }[];
    /** Yellow: done; cyan: to know; green: good news; red: something lost or owed */
    tone: NoticeTone;
    /** A page on the board to open: "/crews/blackout/bank" */
    link: { label: string; path: string } | null;
}

/** The Discord server's own emoji and stickers, for the web's pickers. */
export interface ChatExpressions {
    emojis: ChatEmoji[];
    stickers: ChatSticker[];
    /** The board has a GIPHY key, so the GIF keyboard works (for players who turn it on) */
    gifs?: boolean;
}

/** A GIF from GIPHY, as a message keeps it */
export interface ChatGif {
    id: string;
    title: string;
    url: string;
    width: number;
    height: number;
}
/** A page of the GIF keyboard: each with a smaller picture for the grid. `next`: the offset for more. */
export interface GifResults {
    results: (ChatGif & { preview: ChatGif })[];
    next: number | null;
}
export const giphyKeyInput = z.object({ key: z.string().trim().max(100).nullable() });

/** Roll with Quinn on or off for them */
export const diceSwitchInput = z.object({ on: z.boolean() });
/** A roll from a reference page: dice notation and what it's for */
export const diceRollInput = z.object({ dice: z.string().trim().toLowerCase().regex(DICE_NOTATION, 'Dice like 2d6 or 1d10.'), description: z.string().trim().max(100).default('') });
export type DiceRollInput = z.infer<typeof diceRollInput>;
/** The Dox Box campaign Roll with Quinn files rolls under, or null for none */
export const quinnCampaignInput = z.object({ campaignId: z.uuid().nullable() });

/** A card for a link to a runner, fixer, crew or gig in a message. What Discord's preview of the link shows. */
export interface ChatLinkCard {
    path: string;
    title: string;
    description: string;
    image: string | null;
}

export interface ChatMessagePage {
    messages: ChatMessageView[];
    /** Pass as `before` for older ones. Null at the start of the chat. */
    before: string | null;
}

/** Over the live socket, to the chat's people: something changed, with the new or edited message if there is one. */
export interface ChatEvent {
    chatId: string;
    message?: ChatMessageView;
    /** For the toast and notification: the chat's title and who said it */
    title?: string;
}

export interface TypingEvent {
    chatId: string;
    runnerId: string;
    handle: string;
}

// Night City Today, the in-game news site. Admins write the articles.

/** The paper's sections, in its nav's order. An article lights up its own. */
export const NEWS_SECTIONS = ['gossip', 'opinion', 'weather', 'tech', 'lifestyle', 'local', 'business', 'world'] as const;
export type NewsSection = (typeof NEWS_SECTIONS)[number];

/** box: a panel with a black title bar. alert: a red one. quote: a pull quote, whose title is who said it. */
export const NEWS_BOX_STYLES = ['box', 'alert', 'quote'] as const;
export type NewsBoxStyle = (typeof NEWS_BOX_STYLES)[number];
export const MAX_NEWS_BOXES = 6;

/** The tabloid's footer strip when an article doesn't set one. */
export const DEFAULT_SLOGAN = 'Stay informed. Stay safe. Stay connected.';

const newsBoxInput = z.object({
    style: z.enum(NEWS_BOX_STYLES),
    title: z.string().trim().max(80),
    body: prose(2000),
    imageId: id.nullable().default(null),
});

export const newsInput = z.object({
    headline: text(120),
    subheadline: z.string().trim().max(240),
    /** Parts split by |, shown as a strip under the subheadline */
    tagline: z.string().trim().max(200),
    section: z.enum(NEWS_SECTIONS),
    /** The kicker over the headline: "Crime & Security" */
    desk: z.string().trim().max(60),
    byline: z.string().trim().max(60),
    /** Markdown */
    body: prose(12000),
    imageId: id.nullable().default(null),
    imageCaption: z.string().trim().max(240),
    slogan: z.string().trim().max(80),
    breaking: z.boolean(),
    /** Off keeps it a draft only admins see */
    published: z.boolean(),
    boxes: z.array(newsBoxInput).max(MAX_NEWS_BOXES),
    /** Under the story, for players to claim (src/shared/rewards.ts) */
    coupons: z.array(couponInput).max(MAX_COUPONS).default([]),
});
export type NewsInput = z.infer<typeof newsInput>;
export type NewsBoxInput = z.infer<typeof newsBoxInput>;

/** An article in a list: no body or boxes. */
export interface NewsSummary {
    id: string;
    /** Its link: /news/<ref> */
    ref: string;
    headline: string;
    subheadline: string;
    section: NewsSection;
    desk: string;
    byline: string;
    imageId: string | null;
    breaking: boolean;
    /** Breaking, published, and not yet past the ticker's time limit (Settings) */
    inTicker: boolean;
    published: boolean;
    /** Unix ms. Null for a draft. */
    publishedAt: number | null;
    updatedAt: number;
    /** The start of the body, as plain text */
    excerpt: string;
}

export interface NewsArticleView extends NewsSummary {
    tagline: string;
    body: string;
    imageCaption: string;
    slogan: string;
    boxes: NewsBoxInput[];
    coupons: CouponView[];
    /** Admins: whether it's posted in Discord */
    onDiscord?: boolean;
}
