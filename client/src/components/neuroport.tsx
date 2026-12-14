import { BLACK_ICE, iceRule, NET_DVS } from '@shared/net';
import { HOLOPHONE_DV, type NeuroportDesign, type NeuroportPart, type NeuroportReport, neuroportDesign, neuroportReport, type NeuroportRow, newPart, type Passwall, SELF_ICE_MAX } from '@shared/neuroport';
import type { RunnerView } from '@shared/schemas';
import { ArrowDown, ArrowUp, ImageDown, Lock, Plus, X } from 'lucide-react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Eb } from '@/components/common';
import { Barrier, Row } from '@/components/net/diagram';
import { canCopyImage, copyNetImage, drawNeuroport, saveNetImage } from '@/components/net/export-image';
import { eb } from '@/components/net/net-list';
import { Fact } from '@/components/net/report';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

const iceOptions = BLACK_ICE.map((r) => ({ value: r.key, label: r.name, hint: eb(r.price) }));
const sideOptions = [
    { value: 'front', label: 'In front' },
    { value: 'behind', label: 'Behind' },
];
const dvOptions = [{ value: '', label: 'No DV' }, ...NET_DVS.map((dv) => ({ value: String(dv), label: `DV${dv}` }))];

/**
 * A runner's Neuroport, built and laid out like any NET Architecture (components/net): Passwalls,
 * the Black ICE behind them and the drones it runs, in the order their player likes, over the
 * bottom floor that's always there. Kept with Save.
 */
export function Neuroport({ runner, saved }: { runner: RunnerView; saved: NeuroportDesign }) {
    const [base, setBase] = useState(saved);
    const [design, setDesign] = useState(saved);
    const dirty = JSON.stringify(design) !== JSON.stringify(base);
    useUnsavedChanges(dirty);
    // A newer one saved somewhere else, unless there are changes here
    const now = JSON.stringify(saved);
    useEffect(() => {
        if (dirty) return;
        setBase(saved);
        setDesign(saved);
    }, [now]);
    const save = useAction(
        (d: NeuroportDesign) => api<RunnerView>(`/api/runners/${runner.id}/neuroport`, 'PUT', { design: d }),
        'neuroport saved.',
        (r) => {
            setBase(r.neuroport!.design);
            setDesign(r.neuroport!.design);
        },
        { put: 'runners' },
    );
    const report = useMemo(() => neuroportReport(design), [design]);
    const title = `${runner.handle}'s Neuroport`;
    const picture = () => drawNeuroport(report, { title, byline: `@${runner.slug}` });
    const fail = (err: unknown) => toast.error(err instanceof Error ? err.message : "Couldn't make the picture.");

    return (
        <div className="space-y-5">
            <Summary report={report} />
            <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
                <Card className="space-y-3">
                    <CardTitle help="from the entry down, in any order you like. the bottom floor is always last. jacking in by personal link goes past every Passwall, but not the Black ICE.">Build</CardTitle>
                    <Editor design={design} report={report} onChange={setDesign} />
                    <div className="flex justify-end gap-2 pt-2">
                        <Button variant="ghost" disabled={!dirty} onClick={() => setDesign(base)}>
                            Discard
                        </Button>
                        <Button
                            disabled={!dirty || save.isPending}
                            onClick={() => {
                                const result = neuroportDesign.safeParse(design);
                                if (result.success) save.mutate(result.data);
                                else toast.error(firstIssue(result.error));
                            }}
                        >
                            Save
                        </Button>
                    </div>
                </Card>
                <Card className="xl:sticky xl:top-4">
                    <CardTitle>Layout</CardTitle>
                    <Layout rows={report.rows} />
                    <div className="mt-4 flex flex-wrap justify-end gap-2">
                        {canCopyImage() && (
                            <Button variant="ghost" size="sm" title="Copy the layout as a picture, to paste into Discord" onClick={() => void copyNetImage(picture()).then(() => toast.success('picture copied.')).catch(fail)}>
                                Copy image
                            </Button>
                        )}
                        <Button variant="outline" size="sm" title="Save the layout as a picture (PNG)" onClick={() => void picture().then((c) => saveNetImage(c, title)).catch(fail)}>
                            <ImageDown className="size-3.5" /> Save image
                        </Button>
                    </div>
                </Card>
            </div>
        </div>
    );
}

/** What it comes to, and what it cost. */
function Summary({ report }: { report: NeuroportReport }) {
    return (
        <Card className="space-y-4">
            <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                <Fact label="Floors">{report.floors}</Fact>
                <Fact label="Passwalls">
                    {report.passwalls} <span className="text-xs text-muted-foreground">/ {SELF_ICE_MAX}</span>
                </Fact>
                <Fact label="Breach DV">{report.breachDv ? `DV${report.breachDv}` : '—'}</Fact>
                <Fact label="Cost">
                    <Eb amount={report.total} />
                </Fact>
            </dl>
            {report.lines.length > 0 && <p className="text-sm text-muted-foreground">{report.lines.map((l) => `${l.name}${l.count > 1 ? ` ×${l.count}` : ''} ${eb(l.count * l.price)}`).join(' · ')}</p>}
        </Card>
    );
}

/** Laid out like the book's: the floors, with the Passwalls stacked between them. */
function Layout({ rows }: { rows: NeuroportRow[] }) {
    return (
        <div className="space-y-2">
            {rows.map((r) =>
                r.type === 'passwall' ? (
                    <Barrier key={r.id} name="Passwall" dv={r.dv} />
                ) : (
                    <Row
                        key={r.id}
                        number={String(r.number)}
                        dv={r.dv}
                        contents={r.contents.map((c) => (
                            <span key={c.text} className={cn(c.tone === 'ice' && 'text-destructive', c.tone === 'muted' && 'text-muted-foreground')}>
                                {c.text}
                            </span>
                        ))}
                    />
                ),
            )}
        </div>
    );
}

const NAMES = { 'self-ice': 'Self-ICE', netstation: 'Integrated Netstation', deck: 'Cyberdeck Black ICE', camlink: 'Camlink drone' } as const;
const nameOf = (p: NeuroportPart) => NAMES[p.kind === 'passwall' ? p.from : p.kind];

function Editor({ design, report, onChange }: { design: NeuroportDesign; report: NeuroportReport; onChange: (d: NeuroportDesign) => void }) {
    const { parts, deck } = design;
    const setParts = (next: NeuroportPart[]) => onChange({ ...design, parts: next });
    const move = (from: number, by: number) => {
        const next = [...parts];
        const [moved] = next.splice(from, 1);
        next.splice(from + by, 0, moved);
        setParts(next);
    };
    const full = report.passwalls >= SELF_ICE_MAX;
    const add = (what: Parameters<typeof newPart>[0], blocked = false, why?: string) => (
        <Button key={what} size="sm" variant="outline" disabled={blocked} title={blocked ? why : undefined} onClick={() => setParts([...parts, newPart(what)])}>
            <Plus /> {NAMES[what]}
        </Button>
    );
    const limit = `${SELF_ICE_MAX} installations of Self-ICE at most`;
    return (
        <div className="space-y-3">
            {parts.map((p, i) => {
                const set = (next: NeuroportPart) => setParts(parts.map((x) => (x.id === p.id ? next : x)));
                return (
                    <Part key={p.id} name={nameOf(p)} first={i === 0} last={i === parts.length - 1} move={(by) => move(i, by)} remove={() => setParts(parts.filter((x) => x.id !== p.id))} off={p.kind === 'deck' && !deck}>
                        {p.kind === 'passwall' ? (
                            <FirewallPort wall={p} onChange={set} />
                        ) : p.kind === 'deck' ? (
                            <Ice value={p.ice} onChange={(ice) => set({ ...p, ice: ice! })} />
                        ) : (
                            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                                <Input value={p.name} maxLength={60} aria-label="Drone" placeholder="e.g. Militech Wyvern" onChange={(e) => set({ ...p, name: e.target.value })} />
                                <Select value={p.dv ? String(p.dv) : ''} aria-label="Control Node DV" onChange={(v) => set({ ...p, dv: v ? (Number(v) as 6) : null })} options={dvOptions} />
                            </div>
                        )}
                    </Part>
                );
            })}
            <div className="cut-frame flex items-center gap-3 p-3 [--cut:8px]">
                <div className="min-w-0 flex-1">
                    <p className="font-display text-primary">Bottom floor</p>
                    <p className="text-sm text-muted-foreground">Holophone Control Node (DV{HOLOPHONE_DV}) and Quickhack node</p>
                </div>
                <Lock className="size-4 shrink-0 text-muted-foreground" aria-label="Always there" />
            </div>
            <div className="flex flex-wrap gap-2">
                {add('self-ice', full, limit)}
                {add('deck')}
                {add('camlink')}
                {add('netstation', full || parts.some((p) => p.kind === 'passwall' && p.from === 'netstation'), full ? limit : 'One Integrated Netstation at most')}
            </div>
            {parts.some((p) => p.kind === 'deck') && (
                <label className="flex cursor-pointer items-center gap-2">
                    <input type="checkbox" checked={deck} onChange={(e) => onChange({ ...design, deck: e.target.checked })} />
                    Connected to their Cyberdeck
                </label>
            )}
        </div>
    );
}

/** One thing in it: what it is, moving it, taking it out, and what's set on it. */
function Part({ name, first, last, off, move, remove, children }: { name: string; first: boolean; last: boolean; off?: boolean; move: (by: number) => void; remove: () => void; children: ReactNode }) {
    return (
        <div className="cut-frame space-y-2 p-3 [--cut:8px]">
            <div className="flex items-center gap-2">
                <p className="min-w-0 flex-1 break-words font-display text-primary">
                    {name} {off && <span className="text-sm text-muted-foreground">not connected</span>}
                </p>
                <span className="flex shrink-0">
                    <Button variant="ghost" size="icon" disabled={first} title="Move up" aria-label={`Move ${name} up`} onClick={() => move(-1)}>
                        <ArrowUp className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" disabled={last} title="Move down" aria-label={`Move ${name} down`} onClick={() => move(1)}>
                        <ArrowDown className="size-4" />
                    </Button>
                    <Button variant="ghost" size="icon" title="Remove" aria-label={`Remove ${name}`} onClick={remove}>
                        <X className="size-4" />
                    </Button>
                </span>
            </div>
            {children}
        </div>
    );
}

function FirewallPort({ wall, onChange }: { wall: Passwall; onChange: (w: Passwall) => void }) {
    const port = wall.firewall;
    if (!port)
        return (
            <Button variant="outline" size="sm" onClick={() => onChange({ ...wall, firewall: { ice: null, side: 'behind' } })}>
                <Plus /> Firewall Port
            </Button>
        );
    return (
        <div className="space-y-2 border-t border-border pt-2">
            <div className="flex items-center gap-2">
                <p className="flex-1 text-sm">Firewall Port</p>
                <Button variant="ghost" size="icon" title="Remove" aria-label="Remove the Firewall Port" onClick={() => onChange({ ...wall, firewall: null })}>
                    <X className="size-4" />
                </Button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
                <Select value={port.side} aria-label="Where its floor is" onChange={(side) => onChange({ ...wall, firewall: { ...port, side: side as 'front' } })} options={sideOptions} />
                <Ice value={port.ice} empty onChange={(ice) => onChange({ ...wall, firewall: { ...port, ice } })} />
            </div>
        </div>
    );
}

/** Which Black ICE, and what it does. `empty`: none is fine too. */
function Ice({ value, empty, onChange }: { value: string | null; empty?: boolean; onChange: (ice: string | null) => void }) {
    const rule = value ? iceRule(value) : null;
    return (
        <div>
            <Select value={value ?? ''} aria-label="Black ICE" onChange={(v) => onChange(v || null)} options={empty ? [{ value: '', label: 'Empty' }, ...iceOptions] : iceOptions} />
            {rule && (
                <p className="mt-1 text-xs text-muted-foreground">
                    {rule.type}: {rule.effect}
                </p>
            )}
        </div>
    );
}
