import { formatDays, type NetChange, type NetCrafter, type NetReport, toCraft } from '@shared/net';
import { CircleCheck, TriangleAlert } from 'lucide-react';
import { Card, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useRunner } from '@/lib/api';
import { cn } from '@/lib/utils';
import { ConfirmButton, Eb } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { eb } from '@shared/money';

export function Fact({ label, children, bad }: { label: string; children: React.ReactNode; bad?: boolean }) {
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
                <Fact label="Purchase"><Eb amount={report.purchase} /></Fact>
                <Fact label="Materials"><Eb amount={report.materials} /></Fact>
                <Fact label="Total"><Eb amount={report.total} /></Fact>
                <Fact label="Crafting time">{formatDays(report.days)}</Fact>
            </dl>
            {bought && (
                <p className="text-sm">
                    {bought.budget !== null ? `Set up with ${eb(bought.budget)} of the Server Room's budget${bought.total > 0 ? ` and ${eb(bought.total)} from the crew` : ''}` : `Bought for ${eb(bought.total)}`}
                    {bought.by && ` by ${bought.by}`}.{' '}
                    {report.sinceBought ? <span className="text-primary"><Eb amount={report.sinceBought} /> added since.</span> : <span className="text-muted-foreground">Nothing added since.</span>}
                </p>
            )}
            {budget !== null && (
                <p className={cn('text-sm', report.total > budget ? 'text-destructive' : 'text-muted-foreground')}>
                    Initial setup, from the Server Room's budget: <Eb amount={report.total} /> of <Eb amount={budget} />, {report.total > budget ? `${eb(report.total - budget)} over, for the crew to pay` : `${eb(budget - report.total)} left (lost once it's set up)`}. After setup, changes are priced as normal.
                </p>
            )}
        </Card>
    );
}
const signedDays = (d: number) => (d > 0 ? `+${formatDays(d)}` : d < 0 ? `−${formatDays(-d)}` : '');

/** Before saving: what's changed since the last save, line by line, and what it all comes to. */
export function NetChanges({ lines, notes, before, after }: { lines: NetChange[]; notes: string[]; before: NetReport; after: NetReport }) {
    const cost = after.total - before.total;
    const days = after.days - before.days;
    return (
        <div className="space-y-3">
            <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="font-display text-2xl leading-none text-primary"><Eb amount={cost} signed /></span>
                <span className="text-xs text-muted-foreground uppercase">
                    purchase <Eb amount={after.purchase - before.purchase} signed /> · materials <Eb amount={after.materials - before.materials} signed />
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
                                <Eb amount={c.cost} signed />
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
        </div>
    );
}

/** Every line it costs, floor by floor, like the spec's test case. */
export function NetCosts({ report }: { report: NetReport }) {
    return (
        <Card className="space-y-3">
            <CardTitle help="what's bought is its price; what's crafted is its materials. stacked Black ICE costs double or triple each: its price when bought, its materials when crafted.">Costs</CardTitle>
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
                                <td className="py-1 pr-3 text-right tabular-nums"><Eb amount={l.cost} /></td>
                                <td className="py-1 text-muted-foreground">{!l.craft ? '—' : toCraft(l) ? formatDays(l.craft.days * toCraft(l)) : 'Crafted'}</td>
                            </tr>
                        ))}
                        <tr className="border-t-2 border-border font-display">
                            <td className="py-1.5 pr-3" colSpan={3}>
                                Total
                            </td>
                            <td className="py-1.5 pr-3 text-right text-primary tabular-nums"><Eb amount={report.total} /></td>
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

/** Admins: marking lines crafted. `unsaved`: there are changes to save first. */
export interface CraftMarker {
    blocked: boolean;
    unsaved: boolean;
    run: (input: { keys: string[]; crafted: boolean }) => void;
}

/** What's crafted: each item's DV, time and materials, and who crafts it. Their DT shows for their player and admins. */
export function NetCrafting({ report, crafter, crafterName, runners, canEdit, buyOnly, onChange, mark }: { report: NetReport; crafter: NetCrafter; crafterName: string | null; runners: Crafter[]; canEdit: boolean; buyOnly?: boolean; onChange: (c: NetCrafter) => void; mark?: CraftMarker }) {
    const crafts = report.lines.filter((l) => l.craft);
    const started = crafts.some((l) => l.made);
    const left = crafts.filter((l) => toCraft(l) > 0);
    const { data: runner } = useRunner(crafter.runnerId ?? undefined);
    const dt = runner?.downtime?.balance;
    // Whoever was picked stays in the list, even if they can't be picked now
    const members = crafter.runnerId && crafterName && !runners.some((r) => r.id === crafter.runnerId) ? [...runners, { id: crafter.runnerId, handle: crafterName, role: '', extraRoles: [] }] : runners;

    return (
        <Card className="space-y-4">
            <CardTitle help="a netrunner crafts NET software with Interface + Electronics/Security Tech + 1d10 (Interface takes TECH's place), beating the DV. failing halfway means starting again: half the time lost, the materials kept.">Crafting</CardTitle>
            <div className="max-w-sm">
                <Label htmlFor="net-crafter">Crafter</Label>
                <Select
                    id="net-crafter"
                    value={crafter.runnerId ?? ''}
                    onChange={(v) => onChange({ runnerId: v || null })}
                    disabled={!canEdit}
                    options={[{ value: '', label: 'Nobody picked' }, ...members.map((m) => ({ value: m.id, label: m.handle, hint: [m.role, ...m.extraRoles].filter(Boolean).join(', ') }))]}
                />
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
                                <th className="py-1 text-right">Materials</th>
                                {mark && (
                                    <th className="py-1 pl-3">
                                        <span className="sr-only">Mark</span>
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {crafts.map((l) => {
                                const done = !toCraft(l);
                                return (
                                    <tr key={l.key} className={cn('border-t border-border', done && 'text-muted-foreground')}>
                                        <td className="min-w-48 py-1 pr-3">
                                            {l.label} <span className="text-xs text-muted-foreground">{l.floor === 'spare' ? 'spare' : `floor ${l.floor}`}</span>
                                            {l.made > 0 && (
                                                <Badge variant="success" className="ml-2">
                                                    {done ? 'Crafted' : `${l.made} of ${l.qty} crafted`}
                                                </Badge>
                                            )}
                                        </td>
                                        <td className="py-1 pr-3 text-muted-foreground">{l.craft!.category}</td>
                                        <td className={cn('py-1 pr-3 font-display', !done && 'text-primary')}>{l.craft!.dv}</td>
                                        <td className="py-1 pr-3 whitespace-nowrap">{formatDays(l.craft!.days)}</td>
                                        <td className="py-1 text-right tabular-nums"><Eb amount={l.cost} /></td>
                                        {mark && (
                                            <td className="py-1 pl-3 text-right">
                                                <Button size="sm" variant={done ? 'ghost' : 'outline'} className="whitespace-nowrap" disabled={mark.blocked} aria-label={`${done ? 'Not crafted' : 'Mark crafted'}: ${l.label}`} onClick={() => mark.run({ keys: [l.key], crafted: !done })}>
                                                    {done ? 'Not crafted' : 'Mark crafted'}
                                                </Button>
                                            </td>
                                        )}
                                    </tr>
                                );
                            })}
                            <tr className="border-t-2 border-border font-display">
                                <td className="py-1.5 pr-3" colSpan={3}>
                                    {started ? 'Left to craft' : 'Total'}
                                </td>
                                <td className="py-1.5 pr-3 whitespace-nowrap text-primary">{formatDays(report.days)}</td>
                                <td className="py-1.5 text-right text-primary tabular-nums"><Eb amount={report.toSpend} /></td>
                                {mark && <td />}
                            </tr>
                        </tbody>
                    </table>
                </div>
            ) : (
                <p className="text-sm text-muted-foreground">{buyOnly ? "The initial setup is bought with the Server Room's budget, so nothing is crafted. Crafting opens up once it's set up." : 'Nothing is crafted. Set Black ICE, Demons, Drive-ICE or programs to Craft.'}</p>
            )}
            {mark && left.length > 0 && (
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {mark.unsaved && <p className="text-xs text-muted-foreground">Save before marking anything crafted.</p>}
                    <ConfirmButton
                        size="sm"
                        variant="outline"
                        label="Mark all crafted"
                        title="Mark everything crafted?"
                        description={`For downtime and materials already spent: ${formatDays(report.days)} and ${eb(report.toSpend)}. Nothing is taken from anyone.`}
                        disabled={mark.blocked}
                        onConfirm={() => mark.run({ keys: left.map((l) => l.key), crafted: true })}
                    />
                </div>
            )}
            {crafter.runnerId && report.days > 0 && (
                <p className={cn('text-sm', dt !== undefined && dt < Math.ceil(report.days) ? 'text-destructive' : 'text-muted-foreground')}>
                    {formatDays(report.days)} of downtime (a day is 12 hours, a month 28 days).{' '}
                    {dt !== undefined ? `${runner?.handle ?? crafterName} has ${dt} DT.` : 'Their DT is for their player and the admins to see.'}
                </p>
            )}
        </Card>
    );
}
