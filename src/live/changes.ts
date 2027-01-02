import type { LiveTopic } from '../shared/schemas';

/** One database write, as the Prisma extension sees it: what it was asked and what came back. */
export interface Write {
    operation: string;
    args: unknown;
    result: unknown;
}

/** What a write changed for open pages. See LiveChange in shared/schemas.ts. */
export interface Change {
    topics: LiveTopic[];
    lists: LiveTopic[];
    records: [LiveTopic, string][];
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v) && !(v instanceof Date);

/** Prisma's nested writes: a write to one table that also writes others the extension never sees. */
const NESTED = new Set(['create', 'createMany', 'connect', 'connectOrCreate', 'update', 'updateMany', 'upsert', 'delete', 'deleteMany', 'disconnect', 'set']);

/** The data a write sets, as a list of rows (createMany has several; upsert might create or update). */
function dataOf(w: Write): Obj[] {
    const args = isObj(w.args) ? w.args : {};
    const out: Obj[] = [];
    for (const key of ['data', 'create', 'update']) {
        const d = args[key];
        if (Array.isArray(d)) out.push(...d.filter(isObj));
        else if (isObj(d)) out.push(d);
    }
    return out;
}

/** The columns a write sets. */
const fieldsSet = (w: Write) => new Set(dataOf(w).flatMap((d) => Object.keys(d)));

/** Whether a write reaches into other tables through a relation (which the extension doesn't report on its own). */
const nests = (w: Write) => dataOf(w).some((d) => Object.values(d).some((v) => isObj(v) && Object.keys(v).some((k) => NESTED.has(k))));

/** A where clause's value for a column: itself, `equals`, `in`, or inside a compound key ({ crewId_runnerId: {...} }). */
function fromWhere(where: unknown, field: string): string[] | null {
    if (!isObj(where)) return null;
    const v = where[field];
    if (typeof v === 'string') return [v];
    if (isObj(v)) {
        if (typeof v.equals === 'string') return [v.equals];
        if (Array.isArray(v.in) && v.in.every((x) => typeof x === 'string')) return v.in as string[];
        return null;
    }
    for (const [key, inner] of Object.entries(where)) {
        if (key.includes('_') && isObj(inner) && typeof inner[field] === 'string') return [inner[field]];
    }
    return null;
}

/**
 * One column's values on the rows a write touched, or null when it can't tell. From the rows
 * that came back if they carry it (a delete returns the row as it was), else from what the
 * write named. Nulls (a slot with nobody in it) aren't listed.
 */
export function valuesOf(w: Write, field: string): string[] | null {
    const rows = Array.isArray(w.result) ? w.result : isObj(w.result) && !('count' in w.result && Object.keys(w.result).length === 1) ? [w.result] : null;
    if (rows?.length && rows.every((r) => isObj(r) && field in r)) {
        return rows.map((r) => (r as Obj)[field]).filter((v): v is string => typeof v === 'string');
    }
    const args = isObj(w.args) ? w.args : {};
    const where = fromWhere(args.where, field);
    if (where) return where;
    // A new row: what it was made with
    if (w.operation.startsWith('create')) {
        const data = dataOf(w);
        if (data.length && data.every((d) => field in d && (typeof d[field] === 'string' || d[field] === null))) {
            return data.map((d) => d[field]).filter((v): v is string => typeof v === 'string');
        }
    }
    return null;
}

const none = (): Change => ({ topics: [], lists: [], records: [] });

/**
 * The records a write belongs to: each a topic and the column holding its ID ('id', the row
 * itself). Null when any of them can't be told, so the whole topics refresh instead.
 */
function owners(w: Write, of: [LiveTopic, string][], lists: LiveTopic[] = [], topics: LiveTopic[] = []): Change | null {
    if (nests(w)) return null;
    const change: Change = { topics, lists, records: [] };
    for (const [topic, field] of of) {
        const ids = valuesOf(w, field);
        if (!ids) return null;
        for (const id of ids) change.records.push([topic, id]);
    }
    return change;
}

/** An update that only sets these columns (no nested writes), or not. */
const onlySets = (w: Write, allowed: ReadonlySet<string>) => w.operation.startsWith('update') && !nests(w) && [...fieldsSet(w)].every((f) => allowed.has(f));

/**
 * A runner's columns that only their own page shows (most only to their player): changing
 * these refreshes that runner and nothing else. Anything else (handle, picture, roles, status)
 * shows on cards across the board: gigs, crews, the fixer list.
 */
export const RUNNER_OWN = new Set([
    'bio',
    'living',
    'lifestyle',
    'customLiving',
    'parkingSpaces',
    'neuroportOn',
    'neuroport',
    'foundLifestyle',
    'downtimeGrantedFor',
    'downtimeWarnedFor',
    'lastGigMonth',
    'humanity',
    'humanityMax',
    'humanityBase',
    'cyberware',
    'borgware',
    'borgwareOn',
    'chromeLoss',
    'ip',
    'ipEarned',
    'willNote',
    'willReadAt',
    'willRestRunnerId',
    'willRestCrewId',
    'willOutcome',
    'contact',
    'fixerCut',
    'obituary',
]);
/** On the fixer list too, not on runner cards. */
const RUNNER_FIXER = new Set([...RUNNER_OWN, 'officeLocation', 'specialties']);

/** A gig's columns that only show on the gig itself (its page and its card): not its name, status, time, picture or fixer, which runner, fixer and crew pages list. */
export const GIG_OWN = new Set([
    'location',
    'type',
    'brief',
    'primaryObjective',
    'pay',
    'splitPay',
    'danger',
    'noCombat',
    'cardKey',
    'threadId',
    'overflowMessageIds',
    'sessionEndAt',
    'remindedDay',
    'remindedSoon',
    'postAt',
    'postBy',
    'summary',
    'rewardEb',
    'rewardIp',
    'rewardHqIp',
    'rewardText',
    'fixerCutPercent',
    'fixerCutEb',
    'completedAt',
    'paidAt',
    'conditions',
    'minIp',
    'needRoles',
    'inviteOnly',
    'allBonus',
    'hideDebriefs',
    'debriefsShown',
    'teamFailed',
]);

/** A crew's columns that only show on the crew (its page, card and HQ): not its name, link, logo or ranks, which runner pages and gigs show. */
const CREW_OWN = new Set(['tagline', 'inventoryRank', 'hqName', 'hqLocation', 'hqDescription', 'hqImageId', 'hqSpaces', 'rentRemindedFor', 'plansAccountId']);

interface Rule {
    /** What a write refreshes when it can't be pinned to records: whole topics. */
    topics: LiveTopic[];
    /** The records (and lists) it changed, or null to refresh `topics`. */
    pin?: (w: Write) => Change | null;
}

/** Which parts of the board show each table. Chats and the bank aren't here: they're private, and go to their own people (toUsers). */
const RULES: Record<string, Rule> = {
    Gig: {
        topics: ['gigs', 'runners', 'fixers', 'crews'],
        pin: (w) => (onlySets(w, GIG_OWN) ? owners(w, [['gigs', 'id']], ['gigs']) : null),
    },
    GigObjective: { topics: ['gigs'], pin: (w) => owners(w, [['gigs', 'gigId']], ['gigs']) },
    GigSlot: {
        topics: ['gigs', 'runners', 'crews'],
        // Moving a slot to someone else: who had it isn't known, so everyone's pages refresh
        pin: (w) => {
            if (w.operation.startsWith('update') && ['runnerId', 'crewId', 'gigId'].some((f) => fieldsSet(w).has(f))) return null;
            return owners(
                w,
                [
                    ['gigs', 'gigId'],
                    ['runners', 'runnerId'],
                    ['crews', 'crewId'],
                ],
                ['gigs'],
            );
        },
    },
    GigReserve: {
        topics: ['gigs', 'runners'],
        pin: (w) =>
            owners(
                w,
                [
                    ['gigs', 'gigId'],
                    ['runners', 'runnerId'],
                ],
                ['gigs'],
            ),
    },
    GigReward: {
        topics: ['gigs', 'runners'],
        pin: (w) =>
            owners(
                w,
                [
                    ['gigs', 'gigId'],
                    ['runners', 'runnerId'],
                ],
                ['gigs'],
            ),
    },
    GigIntel: { topics: ['gigs'], pin: (w) => owners(w, [['gigs', 'gigId']]) },
    // Asked for with the files: a folder deleted takes its record with it (['files', 'gig', id])
    GigRecord: { topics: ['files'] },
    FixerRating: { topics: ['gigs', 'fixers', 'runners'] },
    Runner: {
        topics: ['runners', 'fixers', 'gigs', 'crews'],
        pin: (w) => {
            if (onlySets(w, RUNNER_FIXER)) {
                const fixer = ['officeLocation', 'specialties'].some((f) => fieldsSet(w).has(f));
                const ids = valuesOf(w, 'id');
                // Every runner at once (the month's DT, say): only runner pages show what changed
                if (!ids) return { ...none(), topics: fixer ? ['runners', 'fixers'] : ['runners'] };
                return { topics: [], lists: fixer ? ['fixers'] : [], records: ids.map((id) => ['runners', id]) };
            }
            // A new runner shows in the lists, and nowhere else yet
            if (w.operation.startsWith('create') && !nests(w)) return { ...none(), topics: ['runners', 'fixers'] };
            return null;
        },
    },
    DowntimeEntry: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    HumanityEntry: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    IpEntry: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    WillBequest: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    WillGift: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    RunnerPhoto: { topics: ['runners', 'fixers'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    Crew: {
        topics: ['crews', 'runners', 'gigs'],
        pin: (w) => (onlySets(w, CREW_OWN) ? owners(w, [['crews', 'id']], ['crews']) : null),
    },
    CrewMember: { topics: ['crews', 'runners'], pin: crewAndRunner },
    CrewAlly: { topics: ['crews', 'runners'], pin: crewAndRunner },
    CrewInvite: { topics: ['crews', 'runners'], pin: crewAndRunner },
    CrewInviteDecline: { topics: ['crews', 'runners'], pin: crewAndRunner },
    CrewHqEntry: {
        topics: ['crews', 'gigs'],
        pin: (w) =>
            owners(
                w,
                [
                    ['crews', 'crewId'],
                    ['gigs', 'gigId'],
                ],
                ['crews'],
            ),
    },
    InventoryRoom: { topics: ['crews', 'runners'], pin: kept },
    InventoryContainer: { topics: ['crews', 'runners'], pin: kept },
    InventoryItem: { topics: ['crews', 'runners'], pin: kept },
    InventoryLog: { topics: ['crews', 'runners'], pin: kept },
    // What an Improvement gives shows on its members' downtime and HQ perks
    CrewImprovement: { topics: ['crews', 'runners'], pin: (w) => owners(w, [['crews', 'crewId']], [], ['runners']) },
    // Accommodation members can claim shows on their HQ perks
    CrewHome: { topics: ['crews', 'runners'], pin: (w) => owners(w, [['crews', 'crewId']], [], ['runners']) },
    Vehicle: {
        topics: ['crews', 'runners'],
        // A runner's may be parked at a crew's HQ, which the row doesn't say
        pin: (w) => {
            const change = filed(w);
            return change?.records.some(([topic]) => topic === 'runners') ? { ...change, topics: ['crews'] } : change;
        },
    },
    VehiclePhoto: { topics: ['crews', 'runners'] },
    CrewAccount: { topics: ['crews'], pin: crewOnly },
    CrewFundEntry: { topics: ['crews'], pin: crewOnly },
    // Keyed by its account, not the crew: refreshes crews as a whole (founders set them rarely)
    // Rooms offered and lived in show on the runner's Home page too
    CrewRentShare: { topics: ['crews', 'runners'] },
    // Host, tenant and whoever it's offered to: only runner pages show it
    RunnerRoom: { topics: ['runners'] },
    Furnishing: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    Subscription: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    ReputationEntry: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    // The admins' tab and Media runners' cards: few, and rarely written
    Rumour: { topics: ['runners'] },
    RumourHeard: { topics: ['runners'] },
    RumourCheck: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    TeamMember: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    NightMarket: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    Addiction: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    CriticalInjury: { topics: ['runners'], pin: (w) => owners(w, [['runners', 'runnerId']]) },
    // Keyed by its Team Member: only Execs' Lifestyle pages show it
    LoyaltyEntry: { topics: ['runners'] },
    CrewIncomeSplit: { topics: ['crews'], pin: crewOnly },
    // Shown on the crew's page; credits are keyed by achievement, so refresh crews as a whole
    CrewAchievement: { topics: ['crews'], pin: crewOnly },
    CrewAchievementRunner: { topics: ['crews'] },
    // A founder's own: their bank tab (the pin's own call tells them)
    CrewAccountPin: { topics: ['crews'] },
    CrewRentPayment: { topics: ['crews'], pin: (w) => owners(w, [['crews', 'crewId']], ['crews']) },
    CrewPrisoner: { topics: ['crews'], pin: crewOnly },
    CrewPractice: { topics: ['crews', 'runners'], pin: crewAndRunner },
    // Also on its runner's Projects tab
    CrewProject: { topics: ['crews', 'runners', 'projects'], pin: (w) => owners(w, [['crews', 'crewId'], ['runners', 'runnerId']], ['crews'], ['projects']) },
    CrewPlan: { topics: ['crews'], pin: crewOnly },
    CrewPlanItem: { topics: ['crews'], pin: crewOnly },
    CrewPlanVote: { topics: ['crews'], pin: crewOnly },
    CrewPlanOrder: { topics: ['crews'], pin: crewOnly },
    // A player's own designs aren't anyone else's business (their own save refreshes them)
    NetArchitecture: { topics: ['crews'], pin: crewOnly },
    // 'files' is the admins' list of everyone's
    StoredFile: { topics: ['crews', 'runners', 'files'], pin: filed },
    FileStorage: {
        topics: ['crews', 'runners', 'files'],
        pin: filed,
    },
    FileDriveAccess: { topics: ['crews'], pin: crewOnly },
    Image: { topics: ['library'] },
    Region: { topics: ['library'] },
    CompendiumEntry: { topics: ['compendium'] },
    // Only its player and admins see one: the list refetches, and says only what's theirs
    Invention: { topics: ['inventions'] },
    InventionEvent: { topics: ['inventions'] },
    // The same, and whoever's asked to help pay. An invention shows its projects
    Project: { topics: ['projects', 'inventions'] },
    ProjectCost: { topics: ['projects'] },
    ProjectPayment: { topics: ['projects', 'inventions'] },
    ProjectInvite: { topics: ['projects'] },
    ProjectEvent: { topics: ['projects', 'inventions'] },
    Settings: { topics: ['settings'] },
    UserPrefs: { topics: ['availability'] },
    NewsArticle: { topics: ['news'] },
    NewsBox: { topics: ['news'] },
    // What's left of a coupon shows on its article
    NewsCoupon: { topics: ['news', 'rewards'] },
    NewsCouponClaim: { topics: ['news', 'rewards'] },
    // Admins' record of what they gave
    Grant: { topics: ['rewards'] },
    // Costs and activities show on every runner's downtime
    CostDiscount: { topics: ['discounts', 'runners'] },
    AdminCut: { topics: ['activities', 'runners'] },
    PropertyTemplate: { topics: ['properties'] },
    LivingClassCost: { topics: ['properties'] },
    // A home shows on its tenants' pages too, and an HQ on its residents'
    Property: { topics: ['properties', 'runners', 'crews'] },
    AdminCutPayout: { topics: ['activities', 'runners'] },
    DowntimeActivity: { topics: ['activities', 'runners'] },
    DowntimeActivityCrew: { topics: ['activities', 'runners'] },
    DowntimeActivityPlayer: { topics: ['activities', 'runners'] },
};

/**
 * Tables no shared page shows, so a write to one refreshes nothing by itself: chats and the bank
 * tell their own people, and the rest is bookkeeping. A new table goes here or in RULES.
 */
export const NOT_LIVE = new Set([
    ...['BankAccount', 'BankEntry', 'BankHolder', 'BankInvite', 'BankTransfer', 'Loan', 'LoanEntry', 'LoanPool', 'MoneyRequest', 'FixerClient', 'FixerPurchase', 'PaySplit'],
    ...['Chat', 'ChatHidden', 'ChatMember', 'ChatMessage', 'ChatMessageFile', 'ChatMessageImage', 'ChatNotify', 'ChatRead', 'ChatStaff', 'ChatVoice', 'IcPost', 'IcVoice'],
    ...['PushSubscription', 'RunnerOldSlug', 'StaleObject'],
]);

function crewOnly(w: Write) {
    return owners(w, [['crews', 'crewId']]);
}
function kept(w: Write) {
    return owners(w, [
        ['crews', 'crewId'],
        ['runners', 'runnerId'],
    ]);
}
function filed(w: Write) {
    return owners(
        w,
        [
            ['crews', 'crewId'],
            ['runners', 'runnerId'],
        ],
        [],
        ['files'],
    );
}
function crewAndRunner(w: Write) {
    return owners(
        w,
        [
            ['crews', 'crewId'],
            ['runners', 'runnerId'],
        ],
        ['crews'],
    );
}

/** What a write to a table changed for open pages, or null if no page shows that table. */
export function whatChanged(model: string, w: Write): Change | null {
    const rule = RULES[model];
    if (!rule) return null;
    return rule.pin?.(w) ?? { ...none(), topics: rule.topics };
}
