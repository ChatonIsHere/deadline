import { z } from 'zod';
import { canManageCrew } from './permissions';
import { CORE_ROLES, type Me } from './schemas';

// Who can do what with something a crew keeps: the containers in its inventory and its files.
// Founders (the top rank) and admins can always do everything. Everyone else in the crew goes by
// the rules on it, and what their runners get from different rules adds up. Nobody outside gets any.

/** What a rule can let someone do. `manage` is changing the thing itself and its permissions, and everything else. */
export const GRANTS = ['see', 'store', 'take', 'manage'] as const;
export type Grant = (typeof GRANTS)[number];
export type Rights = Record<Grant, boolean>;

/** "everyone" (the crew), "rank:Member", "role:Medtech" or "runner:<id>". */
export interface AccessRule {
    to: string;
    can: Grant[];
}

export const EVERYONE = 'everyone';
export type Whom = { kind: 'everyone' } | { kind: 'rank' | 'role' | 'runner'; value: string };
export const whomOf = (to: string): Whom | null => {
    if (to === EVERYONE) return { kind: 'everyone' };
    const [, kind, value] = /^(rank|role|runner):(.+)$/.exec(to) ?? [];
    return kind ? { kind: kind as 'rank' | 'role' | 'runner', value } : null;
};

export const NO_RIGHTS: Rights = { see: false, store: false, take: false, manage: false };
export const ALL_RIGHTS: Rights = { see: true, store: true, take: true, manage: true };

/**
 * A list of things they can do, with what those need: taking something out means seeing it, and
 * managing is all of it. Storing on its own is fine, a box you can drop things in.
 */
export const withImplied = (can: readonly Grant[]): Grant[] => {
    const has = new Set(can);
    if (has.has('manage')) return [...GRANTS];
    if (has.has('take')) has.add('see');
    return GRANTS.filter((g) => has.has(g));
};

/** One of the crew's runners, as a rule sees them */
export interface AccessMember {
    id: string;
    rank: string;
    role: string;
    extraRoles: string[];
    ownerId: string | null;
}
export interface AccessCrew {
    ranks: string[];
    members: AccessMember[];
}

const fits = (to: string, m: AccessMember) => {
    const whom = whomOf(to);
    if (!whom) return false;
    if (whom.kind === 'everyone') return true;
    if (whom.kind === 'rank') return m.rank === whom.value;
    if (whom.kind === 'role') return m.role === whom.value || m.extraRoles.includes(whom.value);
    return m.id === whom.value;
};

/** What these runners can do under these rules, all together. */
export function rightsOf(rules: readonly AccessRule[], members: readonly AccessMember[]): Rights {
    const can = withImplied(rules.filter((r) => members.some((m) => fits(r.to, m))).flatMap((r) => r.can));
    return { see: can.includes('see'), store: can.includes('store'), take: can.includes('take'), manage: can.includes('manage') };
}

/** What a player can do with something of a crew's that has these rules. */
export function crewRights(user: Pick<Me, 'id' | 'isAdmin'>, crew: AccessCrew, rules: readonly AccessRule[]): Rights {
    if (canManageCrew(user as Me, crew)) return ALL_RIGHTS;
    return rightsOf(
        rules,
        crew.members.filter((m) => m.ownerId === user.id),
    );
}

const ruleInput = z.object({
    to: z
        .string()
        .max(80)
        .refine((to) => !!whomOf(to), 'No such rank, role or runner.'),
    can: z.array(z.enum(GRANTS)),
});
/** Rules as they're saved: one for each group, without those that let them do nothing. */
export const accessInput = z
    .array(ruleInput)
    .max(100)
    .transform((rules) => tidyRules(rules));

export function tidyRules(rules: readonly AccessRule[]): AccessRule[] {
    const by = new Map<string, Grant[]>();
    for (const r of rules) by.set(r.to, [...(by.get(r.to) ?? []), ...r.can]);
    return [...by].map(([to, can]) => ({ to, can: withImplied(can) })).filter((r) => r.can.length);
}

/** Rules from the database. Anything that isn't one is dropped. */
export function readRules(value: unknown): AccessRule[] {
    if (!Array.isArray(value)) return [];
    return tidyRules(value.filter((r): r is AccessRule => !!r && typeof r === 'object' && typeof (r as AccessRule).to === 'string' && !!whomOf((r as AccessRule).to) && Array.isArray((r as AccessRule).can)).map((r) => ({ to: r.to, can: r.can.filter((g) => GRANTS.includes(g)) })));
}

/** What's wrong with a crew's rules: someone who isn't there, or a rank that needs none. */
export function ruleProblem(crew: AccessCrew, rules: readonly AccessRule[]): string | null {
    for (const { to } of rules) {
        const whom = whomOf(to);
        if (!whom) return 'No such rank, role or runner.';
        if (whom.kind === 'rank' && whom.value === crew.ranks[0]) return `${whom.value} can always get in.`;
        if (whom.kind === 'rank' && !crew.ranks.includes(whom.value)) return `There's no ${whom.value} rank any more.`;
        if (whom.kind === 'role' && !CORE_ROLES.includes(whom.value)) return `There's no ${whom.value} role.`;
        if (whom.kind === 'runner' && !crew.members.some((m) => m.id === whom.value)) return "That runner isn't in the crew any more.";
    }
    return null;
}

/** Only the rules for ranks and runners the crew still has. */
export const liveRules = (crew: AccessCrew, rules: readonly AccessRule[]) => rules.filter((r) => !ruleProblem(crew, [r]));

/** After the crew's ranks change: rules follow a renamed rank, and go with a removed one (or one that's now the top). */
export const renameRanks = (rules: readonly AccessRule[], renamed: ReadonlyMap<string, string>, top: string): AccessRule[] =>
    tidyRules(
        rules.flatMap((r) => {
            const whom = whomOf(r.to);
            if (whom?.kind !== 'rank') return [r];
            const now = renamed.get(whom.value);
            return now && now !== top ? [{ ...r, to: `rank:${now}` }] : [];
        }),
    );

export const withoutRunner = (rules: readonly AccessRule[], runnerId: string) => rules.filter((r) => r.to !== `runner:${runnerId}`);
