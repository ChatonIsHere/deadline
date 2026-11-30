import { craftChance, formatDays, NET_SETTINGS, type NetChange, type NetCrafter, type NetReport, type NetSettings, type NetSettingKey, NET_HOUSE } from '@shared/net';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useRunner } from '@/lib/api';
import { cn } from '@/lib/utils';
import { eb } from './net-list';

function Fact({ label, children, bad }: { label: string; children: React.ReactNode; bad?: boolean }) {
    return (
        <div>
            <dt className="text-xs tracking-wider text-muted-foreground uppercase">{label}</dt>
            <dd className={cn('font-display', bad ? 'text-destructive' : 'text-primary')}>{children}</dd>
        </div>
    );
}

/** The checks and what it all comes to. `budget`: the Server Room's, for the HQ's architecture. */
export function NetSummaryCard({ report, budget, bought }: { report: NetReport; budget: number | null; bought: { total: number; by: string | null; budget: number | null } | null }) {
    const ok = !report.issues.length;
    return (
        <Card className="space-y-4">
            <div className={cn('cut flex items-center gap-3 px-4 py-2 [--cut:8px]', ok ? 'bg-success/20' : 'bg-destructive text-destructive-foreground')}>
                {ok ? <CircleCheck className="size-5 shrink-0 text-success" /> : <TriangleAlert className="size-5 shrink-0" />}
                <p className="font-display tracking-wider uppercase">{ok ? 'Passes every check' : `Fails ${report.issues.length} check${report.issues.length === 1 ? '' : 's'}`}</p>
            </div>
            {!ok && (
                <ul className="space-y-1 text-sm">
                    {report.issues.map((i, n) => (
                        <li key={n} className="flex gap-2">
                            <span className="font-display text-destructive">{i.check}.</span>
                            {i.text}
                        </li>
                    ))}
                </ul>
            )}
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Fact label="Floors" bad={report.floors > report.maxFloors || report.floors < 3}>
                    {report.floors} <span className="text-xs text-muted-foreground">/ {report.maxFloors}</span>
                </Fact>
                <Fact label="Control Nodes" bad={report.maxNodes !== null && report.nodes > report.maxNodes}>
                    {report.nodes} <span className="text-xs text-muted-foreground">/ {report.maxNodes ?? 'any'}</span>
                </Fact>
                <Fact label="Demons" bad={report.demons > report.maxDemons}>
                    {report.demons} <span className="text-xs text-muted-foreground">/ {report.maxDemons}</span>
                </Fact>
                <Fact label="Portable">{report.portable ? 'Yes' : 'No'}</Fact>
                <Fact label="Purchase">{eb(report.purchase)}</Fact>
                <Fact label="Materials">{eb(report.materials)}</Fact>
                <Fact label="Total">{eb(report.total)}</Fact>
                <Fact label="Crafting time">{formatDays(report.days)}</Fact>
            </dl>
            {bought && (
                <p className="text-sm">
                    {bought.budget !== null ? `Set up with ${eb(bought.budget)} of the Server Room's budget${bought.total > 0 ? ` and ${eb(bought.total)} from the crew` : ''}` : `Bought for ${eb(bought.total)}`}
                    {bought.by && ` by ${bought.by}`}.{' '}
                    {report.sinceBought ? <span className="text-primary">{eb(report.sinceBought)} added since.</span> : <span className="text-muted-foreground">Nothing added since.</span>}
                </p>
            )}
            {budget !== null && (
                <p className={cn('text-sm', report.total > budget ? 'text-destructive' : 'text-muted-foreground')}>
                    Initial setup, from the Server Room's budget: {eb(report.total)} of {eb(budget)}, {report.total > budget ? `${eb(report.total - budget)} over, for the crew to pay` : `${eb(budget - report.total)} left (lost once it's set up)`}. After setup, changes are priced as normal.
                </p>
            )}
        </Card>
    );
}

const signedEb = (n: number) => (n > 0 ? `+${eb(n)}` : n < 0 ? `−${eb(-n)}` : '0eb');
const signedDays = (d: number) => (d > 0 ? `+${formatDays(d)}` : d < 0 ? `−${formatDays(-d)}` : '');

/** Before saving: what's changed since the last save, line by line, and what it all comes to. */
export function NetChanges({ lines, notes, before, after }: { lines: NetChange[]; notes: string[]; before: NetReport; after: NetReport }) {
    const cost = after.total - before.total;
    const days = after.days - before.days;
    return (
        <Card className="space-y-3 [--frame:var(--color-accent)]">
            <CardTitle help="what's changed since it was last saved, and what that does to the cost. nothing is kept until you press Save.">Unsaved changes</CardTitle>
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-display text-2xl leading-none text-primary">{signedEb(cost)}</span>
                <span className="text-xs text-muted-foreground uppercase">
                    purchase {signedEb(after.purchase - before.purchase)} · materials {signedEb(after.materials - before.materials)}
                    {days !== 0 && ` · crafting ${signedDays(days)}`}
                </span>
            </p>
            {lines.length > 0 && (
                <ul className="space-y-1 text-sm">
                    {lines.map((c, i) => (
                        <li key={i} className="flex flex-wrap items-baseline gap-x-2">
                            <span className={cn('w-4 shrink-0 font-display', c.kind === 'added' ? 'text-success' : c.kind === 'removed' ? 'text-destructive' : 'text-accent')}>{c.kind === 'added' ? '+' : c.kind === 'removed' ? '−' : '~'}</span>
                            <span className="text-xs text-muted-foreground">{c.floor === 'spare' ? 'spare' : `floor ${c.floor}`}</span>
                            <span className={cn(c.kind === 'removed' && 'line-through opacity-70')}>{c.was ? `${c.was} → ${c.label}` : c.label}</span>
                            <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                                {signedEb(c.cost)}
                                {c.days ? ` · ${signedDays(c.days)}` : ''}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            {notes.length > 0 && (
                <ul className="space-y-0.5 text-xs text-muted-foreground">
                    {notes.map((n) => (
                        <li key={n}>~ {n}</li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

/** Every line it costs, floor by floor, like the spec's test case. */
export function NetCosts({ report }: { report: NetReport }) {
    return (
        <Card className="space-y-3">
            <CardTitle help="what's bought is its price; what's crafted is its materials. stacked Black ICE that's bought costs double or triple each.">Costs</CardTitle>
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="text-left text-xs tracking-wider text-muted-foreground uppercase">
                        <tr>
                            <th className="py-1 pr-3">Floor</th>
                            <th className="py-1 pr-3">Item</th>
                            <th className="py-1 pr-3">How</th>
                            <th className="py-1 pr-3 text-right">Cost</th>
                            <th className="py-1">Time</th>
                        </tr>
                    </thead>
                    <tbody>
                        {report.lines.map((l) => (
                            <tr key={l.key} className="border-t border-border">
                                <td className="py-1 pr-3 font-display text-primary">{l.floor}</td>
                                <td className="py-1 pr-3">{l.label}</td>
                                <td className="py-1 pr-3 text-muted-foreground">{l.how === 'free' ? 'House rule' : l.how === 'buy' ? 'Buy' : 'Craft'}</td>
                                <td className="py-1 pr-3 text-right tabular-nums">{eb(l.cost)}</td>
                                <td className="py-1 text-muted-foreground">{l.craft ? formatDays(l.craft.days) : '—'}</td>
                            </tr>
                        ))}
                        <tr className="border-t-2 border-border font-display">
                            <td className="py-1.5 pr-3" colSpan={3}>
                                Total
                            </td>
                            <td className="py-1.5 pr-3 text-right text-primary tabular-nums">{eb(report.total)}</td>
                            <td className="py-1.5 text-primary">{formatDays(report.days)}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </Card>
    );
}

/** A runner who can be picked to craft. */
export type Crafter = { id: string; handle: string; role: string; extraRoles: string[] };

/**
 * What's crafted: each item's DV, time and materials, and the chance the crafter beats it.
 * Their DT shows for their player and admins.
 */
export function NetCrafting({ report, crafter, crafterName, settings, runners, canEdit, buyOnly, onChange }: { report: NetReport; crafter: NetCrafter; crafterName: string | null; settings: NetSettings; runners: Crafter[]; canEdit: boolean; buyOnly?: boolean; onChange: (c: NetCrafter) => void }) {
    const crafts = report.lines.filter((l) => l.craft);
    const { data: runner } = useRunner(crafter.runnerId ?? undefined);
    const dt = runner?.downtime?.balance;
    // Whoever was picked stays in the list, even if they can't be picked now
    const members = crafter.runnerId && crafterName && !runners.some((r) => r.id === crafter.runnerId) ? [...runners, { id: crafter.runnerId, handle: crafterName, role: '', extraRoles: [] }] : runners;
    const formula = settings.netrunnerCrafting ? 'TECH + Electronics/Security Tech + Interface' : "a Tech's crafting base with Maker";

    return (
        <Card className="space-y-4">
            <CardTitle help="a 10 adds another d10 and a 1 takes one away. beating the DV means going over it. failing halfway means starting again: half the time lost, the materials kept.">Crafting</CardTitle>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_6rem_6rem]">
                <div>
                    <Label>Crafter</Label>
                    <Select
                        value={crafter.runnerId ?? ''}
                        onChange={(v) => onChange({ ...crafter, runnerId: v || null })}
                        disabled={!canEdit}
                        options={[{ value: '', label: 'Nobody picked' }, ...members.map((m) => ({ value: m.id, label: m.handle, hint: [m.role, ...m.extraRoles].filter(Boolean).join(', ') }))]}
                    />
                </div>
                <div>
                    <Label htmlFor="net-base" help={formula}>
                        Base
                    </Label>
                    <Input id="net-base" type="number" min={0} max={40} value={crafter.base} disabled={!canEdit} onChange={(e) => onChange({ ...crafter, base: Math.max(0, Math.min(40, Number(e.target.value) || 0)) })} />
                </div>
                <div>
                    <Label htmlFor="net-luck" help="each point of LUCK spent adds 1 to the roll">
                        LUCK
                    </Label>
                    <Input id="net-luck" type="number" min={0} max={20} value={crafter.luck} disabled={!canEdit} onChange={(e) => onChange({ ...crafter, luck: Math.max(0, Math.min(20, Number(e.target.value) || 0)) })} />
                </div>
            </div>
            {crafts.length ? (
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="text-left text-xs tracking-wider text-muted-foreground uppercase">
                            <tr>
                                <th className="py-1 pr-3">Item</th>
                                <th className="py-1 pr-3">Category</th>
                                <th className="py-1 pr-3">DV</th>
                                <th className="py-1 pr-3">Time</th>
                                <th className="py-1 pr-3 text-right">Materials</th>
                                <th className="py-1 text-right">Chance</th>
                            </tr>
                        </thead>
                        <tbody>
                            {crafts.map((l) => {
                                const chance = crafter.base ? craftChance(crafter.base, crafter.luck, l.craft!.dv) : null;
                                return (
                                    <tr key={l.key} className="border-t border-border">
                                        <td className="py-1 pr-3">
                                            {l.label} <span className="text-xs text-muted-foreground">floor {l.floor}</span>
                                        </td>
                                        <td className="py-1 pr-3 text-muted-foreground">{l.craft!.category}</td>
                                        <td className="py-1 pr-3 font-display text-primary">{l.craft!.dv}</td>
                                        <td className="py-1 pr-3">{formatDays(l.craft!.days)}</td>
                                        <td className="py-1 pr-3 text-right tabular-nums">{eb(l.cost)}</td>
                                        <td className={cn('py-1 text-right tabular-nums', chance !== null && chance < 0.5 && 'text-destructive')}>{chance === null ? '—' : `${Math.round(chance * 100)}%${l.qty > 1 ? ' each' : ''}`}</td>
                                    </tr>
                                );
                            })}
                            <tr className="border-t-2 border-border font-display">
                                <td className="py-1.5 pr-3" colSpan={3}>
                                    Total
                                </td>
                                <td className="py-1.5 pr-3 text-primary">{formatDays(report.days)}</td>
                                <td className="py-1.5 pr-3 text-right text-primary tabular-nums">{eb(report.materials)}</td>
                                <td />
                            </tr>
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">{buyOnly ? "The initial setup is bought with the Server Room's budget, so nothing is crafted. Crafting opens up once it's set up." : 'Nothing is crafted. Set Black ICE, Demons, Drive-ICE or programs to Craft.'}</p>
            )}
            {crafter.runnerId && report.days > 0 && (
                <p className={cn('text-sm', dt !== undefined && dt < Math.ceil(report.days) ? 'text-destructive' : 'text-muted-foreground')}>
                    {formatDays(report.days)} of downtime (a month counts as 28 days).{' '}
                    {dt !== undefined ? `${runner?.handle ?? crafterName} has ${dt} DT.` : "Their DT is for their player and the admins to see."}
                </p>
            )}
            {!crafter.base && crafts.length > 0 && <p className="text-xs text-muted-foreground">Set the crafter's base ({formula}) to see their chances.</p>}
        </Card>
    );
}

/** The house rules, each switchable to RAW. */
export function NetRules({ settings, canEdit, onChange }: { settings: NetSettings; canEdit: boolean; onChange: (s: NetSettings) => void }) {
    const set = (key: NetSettingKey, on: boolean) => onChange({ ...settings, [key]: on });
    const raw = Object.fromEntries(Object.keys(settings).map((k) => [k, k === 'materials'])) as NetSettings;
    return (
        <Card className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
                <CardTitle help="ticked follows the table's house rule; unticked follows RAW. the unconfirmed one stays RAW until the GM rules on it.">House rules</CardTitle>
                {canEdit && (
                    <span className="ml-auto flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => onChange(NET_HOUSE)}>
                            The table's
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => onChange(raw)}>
                            All RAW
                        </Button>
                    </span>
                )}
            </div>
            <ul className="space-y-3">
                {NET_SETTINGS.map((s) => (
                    <li key={s.key}>
                        <label className={cn('flex gap-3', canEdit && 'cursor-pointer')}>
                            <input type="checkbox" checked={settings[s.key]} disabled={!canEdit} onChange={(e) => set(s.key, e.target.checked)} className="mt-1 size-4 shrink-0 cursor-pointer accent-[var(--color-primary)]" />
                            <span className="space-y-0.5 text-sm">
                                <span className="flex flex-wrap items-center gap-2">
                                    <span className="font-display text-primary">{s.name}</span>
                                    {!s.confirmed && <Badge variant="muted">Unconfirmed</Badge>}
                                </span>
                                <span className="block">House: {s.house}</span>
                                <span className="block text-muted-foreground">RAW: {s.raw}</span>
                                {s.note && <span className="block text-xs text-muted-foreground">{s.note}</span>}
                            </span>
                        </label>
                    </li>
                ))}
            </ul>
        </Card>
    );
}
