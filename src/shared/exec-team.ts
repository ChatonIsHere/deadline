import { z } from 'zod';

// An Exec's Team Members (Core pp. 154–157). One at Rank 3, a second at 5, a third at 9. Each is
// built from their job's table (1d6 for the STAT row) and starts at Loyalty 1d6 + 1. Loyalty is
// capped at 10 between sessions, and a session in which they gained none costs 1. At 0 or below
// after a session they transfer or quit; HR sends a replacement at Loyalty 1 for 200eb.
// The board keeps the roster and Loyalty; the sheet keeps the rest.

export const EXEC_ROLE = 'Exec';
export const LOYALTY_CAP = 10;
export const HR_FEE = 200;
export const MAX_TEAM_NAME = 60;

/** Team Members an Exec has room for at a Rank */
export const teamSlots = (rank: number) => (rank >= 9 ? 3 : rank >= 5 ? 2 : rank >= 3 ? 1 : 0);

export const TEAM_STATS = ['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'MOVE', 'BODY', 'EMP'] as const;

export interface TeamJob {
    key: string;
    label: string;
    cover: string;
    does: string;
    /** The six STAT rows, by 1d6 */
    rows: number[][];
}

export const TEAM_JOBS: TeamJob[] = [
    {
        key: 'bodyguard',
        label: 'Company Bodyguard',
        cover: 'Escort, Personal Trainer',
        does: 'protects you when things get dangerous',
        rows: [
            [3, 7, 7, 4, 7, 6, 4, 8, 4],
            [5, 8, 6, 2, 7, 8, 4, 8, 2],
            [4, 8, 5, 3, 7, 8, 6, 6, 3],
            [4, 7, 8, 4, 7, 7, 4, 7, 2],
            [3, 8, 5, 2, 8, 7, 4, 6, 7],
            [5, 7, 7, 2, 7, 6, 5, 7, 4],
        ],
    },
    {
        key: 'covert',
        label: 'Company Covert Operative',
        cover: 'Personal Assistant, Stylist',
        does: 'keeps your hands clean',
        rows: [
            [4, 8, 5, 4, 6, 8, 5, 7, 3],
            [3, 8, 6, 2, 8, 6, 6, 6, 5],
            [6, 7, 5, 5, 7, 6, 3, 7, 4],
            [5, 6, 5, 3, 6, 8, 7, 6, 4],
            [3, 8, 4, 4, 8, 7, 4, 8, 4],
            [5, 8, 3, 7, 7, 8, 3, 6, 3],
        ],
    },
    {
        key: 'driver',
        label: 'Company Driver',
        cover: 'Valet, Personal Driver',
        does: "drives, pilots and maintains the Team's vehicles",
        rows: [
            [5, 8, 6, 4, 6, 5, 6, 5, 5],
            [5, 7, 7, 5, 5, 7, 4, 7, 3],
            [6, 8, 8, 4, 7, 4, 5, 6, 2],
            [8, 7, 4, 5, 4, 7, 5, 6, 4],
            [7, 8, 3, 5, 7, 6, 4, 6, 4],
            [6, 8, 6, 6, 8, 5, 3, 5, 3],
        ],
    },
    {
        key: 'netrunner',
        label: 'Company Netrunner',
        cover: 'I.T. Engineer, Research Specialist',
        does: 'netrunning and information gathering',
        rows: [
            [6, 7, 8, 7, 5, 4, 5, 5, 3],
            [7, 8, 4, 6, 8, 3, 4, 6, 4],
            [5, 6, 8, 8, 6, 6, 4, 4, 3],
            [7, 8, 5, 6, 4, 4, 6, 5, 5],
            [5, 8, 8, 5, 5, 3, 6, 4, 6],
            [8, 7, 6, 6, 4, 7, 4, 4, 4],
        ],
    },
    {
        key: 'technician',
        label: 'Company Technician',
        cover: 'I.T. Engineer, Intern',
        does: "repairs the Team's gear and weapons",
        rows: [
            [8, 8, 5, 7, 3, 4, 4, 5, 6],
            [8, 7, 6, 8, 3, 5, 5, 4, 4],
            [8, 6, 5, 8, 4, 3, 3, 7, 6],
            [8, 8, 5, 7, 4, 4, 4, 5, 5],
            [7, 7, 3, 7, 5, 3, 6, 6, 3],
            [7, 8, 5, 8, 6, 3, 3, 5, 5],
        ],
    },
];

export const jobOf = (key: string) => TEAM_JOBS.find((j) => j.key === key);

/** The book's ways to gain and lose Loyalty (Core p. 154) */
export const LOYALTY_CHANGES: { key: string; text: string; amount: number }[] = [
    { key: 'compliment', text: 'Complimented their work', amount: 1 },
    { key: 'bonus', text: 'A bonus or perk worth 200eb or more', amount: 4 },
    { key: 'support', text: 'Supported them against Management', amount: 4 },
    { key: 'cut', text: 'A 20% cut of the earnings for a job', amount: 6 },
    { key: 'pto', text: 'Paid time off for a whole session', amount: 6 },
    { key: 'risk', text: 'Risked physical harm for them', amount: 8 },
    { key: 'berate', text: 'Berated them or their work', amount: -2 },
    { key: 'ignore', text: 'Ignored their contribution, or forgot their birthday', amount: -4 },
    { key: 'broke-promise', text: "Didn't come through with a promised bonus or perk", amount: -6 },
    { key: 'under-the-bus', text: 'Threw them under the bus to Management', amount: -6 },
    { key: 'abandon', text: 'Abandoned them under fire', amount: -8 },
];

export const NO_GAIN_NOTE = 'A session with no Loyalty gained';

const name = z.string().trim().min(1, 'Name them').max(MAX_TEAM_NAME);
const d6 = z.number().int().min(1).max(6);

/** A new Team Member: their rolls typed in (1d6 for the row, 1d6 for Loyalty, +1), or none for Quinn */
export const teamMemberInput = z.object({
    name,
    job: z.string().refine((k) => !!jobOf(k), 'Pick their job'),
    cover: z.string().trim().max(60).default(''),
    row: d6.nullable().default(null),
    loyaltyRoll: d6.nullable().default(null),
    note: z.string().trim().max(300).default(''),
});
export type TeamMemberInput = z.input<typeof teamMemberInput>;

export const teamMemberEdit = z.object({ name, cover: z.string().trim().max(60).default(''), note: z.string().trim().max(300).default('') });
export type TeamMemberEdit = z.input<typeof teamMemberEdit>;

/** A change to their Loyalty: one of the book's, or one of the player's own with an amount */
export const loyaltyInput = z.object({
    change: z.string().max(40).nullable().default(null),
    amount: z.number().int().min(-20).max(20).nullable().default(null),
    note: z.string().trim().max(200).default(''),
    /** A bonus paid from this account (a bonus is 200eb or more) */
    accountId: z.uuid().nullable().default(null),
    paid: z.number().int().min(0).max(100_000).nullable().default(null),
});
export type LoyaltyInput = z.input<typeof loyaltyInput>;

/** Replacing one who's gone: HR's fee from an account, or paid already */
export const replaceInput = teamMemberInput.extend({ accountId: z.uuid().nullable().default(null) });
export type ReplaceInput = z.input<typeof replaceInput>;

export interface LoyaltyEntryView {
    id: string;
    amount: number;
    note: string;
    at: number;
}

export interface TeamMemberView {
    id: string;
    name: string;
    job: string;
    cover: string;
    row: number;
    stats: number[];
    loyalty: number;
    note: string;
    /** Left: transferred, quit or lost */
    gone: boolean;
    log: LoyaltyEntryView[];
}

export interface ExecTeamView {
    rank: number;
    slots: number;
    members: TeamMemberView[];
}
