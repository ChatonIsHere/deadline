import { z } from 'zod';
import { prose } from './mentions';

// A crew's projects: what it wants done, costed, voted on and worked through. "Plan" in code, since
// CrewProject is what a Rockerboy works on in the Studio. One vote a runner: a player with two in the
// crew votes as each.

/** In the vote; to be done; turned down; finished; or given up after it was approved */
export type PlanStatus = 'voting' | 'approved' | 'declined' | 'done' | 'dropped';

export const MAX_PLAN_ITEMS = 40;
/** Most a crew can have in the vote or to do at once */
export const MAX_OPEN_PLANS = 30;
/** For one cost, all of it */
export const MAX_PLAN_COST = 10_000_000;
export const MAX_PLAN_QUANTITY = 999;

const text = (max: number) => z.string().trim().min(1, 'Required').max(max);
const cost = z.number().int().min(0).max(MAX_PLAN_COST);

export const planInput = z.object({
    name: text(80),
    description: prose(2000).default(''),
    items: z
        .array(
            z
                .object({ name: text(80), /** Why it's needed */ reason: z.string().trim().max(300).default(''), /** For one */ cost, quantity: z.number().int().min(1).max(MAX_PLAN_QUANTITY).default(1) })
                .refine((i) => i.cost * i.quantity <= MAX_PLAN_COST, `One cost can come to ${MAX_PLAN_COST.toLocaleString('en-GB')}eb at most.`),
        )
        .min(1, 'Add at least one cost.')
        .max(MAX_PLAN_ITEMS),
});
export type PlanInput = z.infer<typeof planInput>;
export const planNewInput = planInput.extend({ runnerId: z.uuid() });
export type PlanNewInput = z.infer<typeof planNewInput>;
/** `version`: the one they read, so a vote can't land on something changed since */
export const planVoteInput = z.object({ runnerId: z.uuid(), yes: z.boolean(), version: z.number().int() });
export type PlanVoteInput = z.infer<typeof planVoteInput>;
/** Open projects, the one this runner wants first at the top */
export const planOrderInput = z.object({ runnerId: z.uuid(), plans: z.array(z.uuid()).max(MAX_OPEN_PLANS * 2) });
export type PlanOrderInput = z.infer<typeof planOrderInput>;
export const planAccountInput = z.object({ accountId: z.uuid().nullable() });
export const planFirstInput = z.object({ first: z.boolean() });
/** Founders, whatever the vote says */
export const planDecideInput = z.object({ to: z.enum(['approved', 'declined', 'dropped']) });
export type PlanDecideInput = z.infer<typeof planDecideInput>;
/** Checking a cost off: what it came to, and whether that comes out of the projects account */
export const planCheckInput = z.object({ paid: cost, fromAccount: z.boolean() });
export type PlanCheckInput = z.infer<typeof planCheckInput>;

export interface PlanItemView {
    id: string;
    name: string;
    reason: string;
    /** For one */
    cost: number;
    quantity: number;
    /** Checked off: when, by whom, what they all came to, and the account it came out of (null: no money moved on the board) */
    done: { at: number; by: string; paid: number; account: string | null } | null;
}

export interface PlanView {
    id: string;
    name: string;
    description: string;
    status: PlanStatus;
    version: number;
    /** Who put it forward, and whether that's you */
    by: string;
    mine: boolean;
    at: number;
    decidedAt: number | null;
    /** The founder or admin who decided it over the vote. Null: the vote did */
    decidedBy: string | null;
    closedAt: number | null;
    /** A founder put it ahead of the crew's order */
    first: boolean;
    items: PlanItemView[];
    /** Runners, by name. `waiting` is who hasn't voted, while it's in the vote */
    votes: { yes: string[]; no: string[]; waiting: string[] };
    /** What each of your runners who can vote voted, by ID */
    myVotes: Record<string, boolean>;
}

export interface PlansView {
    /** The crew account costs are paid from. `balance` is null when you can't see what's in it */
    account: { id: string; name: string; balance: number | null } | null;
    /** Your active runners in the crew: each has a vote */
    mine: { id: string; name: string }[];
    /** How many votes there are, and how many for it one needs */
    voters: number;
    needed: number;
    /** In the vote (oldest first), then approved in the order to do them, then what's over (newest first) */
    plans: PlanView[];
    /** The order each of your runners picked, by ID, if they have */
    myOrders: Record<string, string[]>;
    /** How many runners have picked an order */
    orders: number;
}

/** Votes for it a project needs: 75% of every runner who can vote, rounded up */
export const votesNeeded = (voters: number) => Math.ceil((voters * 3) / 4);

/** Settled as soon as it can't go the other way, so nobody waits on votes that wouldn't change it. */
export function voteOutcome(voters: number, yes: number, no: number): 'approved' | 'declined' | null {
    if (!voters) return null;
    const needed = votesNeeded(voters);
    if (yes >= needed) return 'approved';
    return voters - no < needed ? 'declined' : null;
}

export const isOpenPlan = (status: PlanStatus) => status === 'voting' || status === 'approved';

type Costed = { cost: number; quantity: number };
export const planTotal = (items: Costed[]) => items.reduce((sum, i) => sum + i.cost * i.quantity, 0);

/** "3× Automated Turret", or just its name for one */
export const planItemName = (i: { name: string; quantity: number }) => (i.quantity > 1 ? `${i.quantity}× ${i.name}` : i.name);

/** How far along it is, 0 to 100: by cost, or by how many when none of it costs anything. 100 only when everything's checked off. */
export function planProgress(items: (Costed & { done: unknown })[]): number {
    const done = items.filter((i) => i.done);
    if (done.length === items.length) return items.length ? 100 : 0;
    const total = planTotal(items);
    return Math.min(99, Math.floor(((total ? planTotal(done) : done.length) / (total || items.length)) * 100));
}

/**
 * The crew's order: each runner's list gives a project its place, and the best average place goes
 * first. One a runner hasn't placed counts as the average of the places left on their list. Ties,
 * and nobody having picked, go to what was approved first (the order `ids` come in).
 */
export function planOrder(ids: string[], lists: string[][]): string[] {
    const counted = lists.map((l) => l.filter((id, i) => ids.includes(id) && l.indexOf(id) === i)).filter((l) => l.length);
    const score = new Map(ids.map((id) => [id, counted.reduce((sum, l) => sum + (l.includes(id) ? l.indexOf(id) + 1 : (l.length + 1 + ids.length) / 2), 0)]));
    return [...ids].sort((a, b) => score.get(a)! - score.get(b)! || ids.indexOf(a) - ids.indexOf(b));
}
