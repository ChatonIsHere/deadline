import { type AccessCrew, type AccessMember, type AccessRule, EVERYONE, type Grant, whomOf, withImplied } from '@shared/access';
import { CORE_ROLES } from '@shared/schemas';
import { Lock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

/** What can be ticked, and what it's called here: "Take" for a container, "Change" for a file. */
export type GrantNames = [Grant, string][];
/** The crew's own: who's in it, with names */
export interface AccessNames extends AccessCrew {
    members: (AccessMember & { handle: string })[];
}

/** "Everyone", "Member", "Medtech", "Vex" */
export function whomName(to: string, crew: AccessNames): string {
    const whom = whomOf(to);
    if (!whom || whom.kind === 'everyone') return 'Everyone';
    return whom.kind === 'runner' ? (crew.members.find((m) => m.id === whom.value)?.handle ?? 'Someone who left') : whom.value;
}

/** Who can do what, in a line: "Everyone: see, store · Medtech: all". */
export function accessSummary(rules: AccessRule[], crew: AccessNames, names: GrantNames): string {
    const what = (can: Grant[]) =>
        can.includes('manage')
            ? 'all'
            : names
                  .filter(([g]) => can.includes(g))
                  .map(([, name]) => name.toLowerCase())
                  .join(', ');
    return rules.length ? rules.map((r) => `${whomName(r.to, crew)}: ${what(r.can)}`).join(' · ') : `${crew.ranks[0]} only`;
}

/** Ticking one ticks what it needs; taking one off takes off what needs it. */
function toggled(can: Grant[], grant: Grant, on: boolean, seeFirst: boolean): Grant[] {
    if (on) return withImplied([...can, grant, ...(seeFirst ? (['see'] as const) : [])]);
    const drop = new Set<Grant>([grant, 'manage']);
    if (grant === 'see') {
        drop.add('take');
        if (seeFirst) drop.add('store');
    }
    return can.filter((g) => !drop.has(g));
}

const KIND_NAMES = { everyone: '', rank: 'rank', role: 'role', runner: 'runner' };

/**
 * Who in a crew can do what with something of its. The top rank always can, so its row is fixed;
 * then everyone, and any ranks, roles and runners added. What's ticked for each adds up.
 * `seeFirst`: nothing can be done with it without seeing it (files; a container can take things
 * from someone who can't look inside).
 */
export function AccessEditor({ crew, rules, onChange, names, seeFirst = false }: { crew: AccessNames; rules: AccessRule[]; onChange: (rules: AccessRule[]) => void; names: GrantNames; seeFirst?: boolean }) {
    const rows: AccessRule[] = rules.some((r) => r.to === EVERYONE) ? rules : [{ to: EVERYONE, can: [] }, ...rules];
    const more = [
        ...crew.ranks.slice(1).map((r) => ({ value: `rank:${r}`, label: r, hint: 'rank' })),
        ...CORE_ROLES.filter((r) => crew.members.some((m) => m.role === r || m.extraRoles.includes(r))).map((r) => ({ value: `role:${r}`, label: r, hint: 'role' })),
        ...crew.members.filter((m) => m.rank !== crew.ranks[0]).map((m) => ({ value: `runner:${m.id}`, label: m.handle, hint: 'runner' })),
    ].filter((o) => !rules.some((r) => r.to === o.value));
    const set = (to: string, can: Grant[]) => onChange(rows.map((r) => (r.to === to ? { to, can } : r)));

    return (
        <div>
            <Label help="what someone gets from their rank, role and name adds up. whoever gets nothing isn't told it's there. the top rank and admins can always do everything.">Who can use it</Label>
            <ul className="divide-y divide-border border-y border-border">
                <li className="flex items-center gap-2 py-2">
                    <span className="min-w-0 flex-1 break-words">{crew.ranks[0]}</span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Lock className="size-3.5" aria-hidden /> everything, always
                    </span>
                </li>
                {rows.map(({ to, can }) => {
                    const name = to === EVERYONE ? 'Everyone in the crew' : whomName(to, crew);
                    const kind = KIND_NAMES[whomOf(to)?.kind ?? 'everyone'];
                    return (
                        <li key={to} role="group" aria-label={name} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
                            <span className="flex min-h-7 min-w-0 flex-[1_1_9rem] items-center gap-2">
                                <span className="min-w-0 break-words">{name}</span>
                                {kind && <span className="text-xs text-muted-foreground">{kind}</span>}
                                {to !== EVERYONE && (
                                    <Button type="button" variant="ghost" size="icon-sm" title="Remove" aria-label={`Remove ${name}`} onClick={() => onChange(rules.filter((r) => r.to !== to))}>
                                        <X />
                                    </Button>
                                )}
                            </span>
                            <span className="flex flex-wrap gap-x-4 gap-y-1">
                                {names.map(([grant, label]) => (
                                    <label key={grant} className="flex cursor-pointer items-center gap-1.5 text-xs pointer-coarse:min-h-8">
                                        <input type="checkbox" checked={can.includes(grant)} onChange={(e) => set(to, toggled(can, grant, e.target.checked, seeFirst))} />
                                        {label}
                                    </label>
                                ))}
                            </span>
                        </li>
                    );
                })}
            </ul>
            {more.length > 0 && <Select className="mt-2" aria-label="Add a rank, role or runner" value="" onChange={(to) => onChange([...rows, { to, can: ['see'] }])} placeholder="Add a rank, role or runner" options={more} />}
        </div>
    );
}
