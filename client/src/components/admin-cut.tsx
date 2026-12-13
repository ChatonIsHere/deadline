import { useQuery } from '@tanstack/react-query';
import { type CutInput, cutInput, type CutNow, type CutView, percentText } from '@shared/admin-cut';
import { periodName } from '@shared/downtime';
import { useState } from 'react';
import { Eb, FieldError, Loading, Stat } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useRunners } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';

const URL = '/api/activities/cut';
/** How many of the months paid are listed until the rest are asked for */
const LATEST = 6;
const gigCount = (n: number) => (n === 1 ? '1 gig' : `${n} gigs`);

/** DEADLINE's administrative cut (shared/admin-cut.ts): who gets it, how much, the month so far and what's been paid. */
export function AdminCutCard() {
    const { data } = useQuery({ queryKey: ['activities', 'cut'], queryFn: () => api<CutView>(URL) });
    const [all, setAll] = useState(false);
    return (
        <Card className="space-y-4">
            <CardTitle help="one runner is paid a percent of everything gigs paid their crews in the month: each runner's pay, or the pot when it's split. extras for one runner and fixers' cuts aren't counted. it's paid when their month turns over, before their living costs, for the gigs completed in that month.">DEADLINE's cut</CardTitle>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : (
                <>
                    <CutForm key={JSON.stringify([data.runner?.id, data.rates])} view={data} />
                    {data.runner && data.now && (
                        <section className="space-y-2 border-t border-border pt-3">
                            <h3 className={headingClass}>{periodName(data.now.month)} so far</h3>
                            <CutSoFar cut={data.now} />
                        </section>
                    )}
                    {data.payouts.length > 0 && (
                        <section className="space-y-2 border-t border-border pt-3">
                            <h3 className={headingClass}>Paid</h3>
                            <ul className="space-y-2 text-sm">
                                {(all ? data.payouts : data.payouts.slice(0, LATEST)).map((p) => (
                                    <li key={p.month} className="flex items-baseline justify-between gap-3">
                                        <span className="min-w-0">
                                            {periodName(p.month)} {p.month.slice(0, 4)}, {p.name}
                                            <span className="block text-xs text-muted-foreground">
                                                {p.note ?? (
                                                    <>
                                                        {percentText(p.percent)} of <Eb amount={p.total} /> from {gigCount(p.gigs)}, {p.dt} DT{p.eb > 0 && !p.banked && '. not banked'}
                                                    </>
                                                )}
                                            </span>
                                        </span>
                                        <span className="shrink-0 tabular-nums">
                                            <Eb amount={p.eb} />
                                        </span>
                                    </li>
                                ))}
                            </ul>
                            {!all && data.payouts.length > LATEST && (
                                <Button type="button" variant="outline" size="sm" onClick={() => setAll(true)}>
                                    Show all {data.payouts.length}
                                </Button>
                            )}
                        </section>
                    )}
                </>
            )}
        </Card>
    );
}

/** What the month comes to so far. The admins see it, and the runner who gets it. */
export function CutSoFar({ cut }: { cut: CutNow }) {
    return (
        <div className="space-y-1">
            <Stat value={<Eb amount={cut.eb} />} label={`${percentText(cut.percent)} of what gigs paid`} valueClassName="text-2xl" />
            <p className="text-sm text-muted-foreground">
                <Eb amount={cut.total} /> from {gigCount(cut.gigs)}, {cut.dt} DT on admin work{cut.percent >= cut.max && ', at the maximum'}
            </p>
        </div>
    );
}

function CutForm({ view }: { view: CutView }) {
    const { data: runners } = useRunners();
    const { runner, rates } = view;
    const start = { runnerId: runner?.id ?? '', base: String(rates.base / 100), perChunk: String(rates.perChunk / 100), chunkDt: String(rates.chunkDt), max: String(rates.max / 100) };
    const [form, setForm] = useState(start);
    const set = (patch: Partial<typeof start>) => setForm((f) => ({ ...f, ...patch }));
    const changed = JSON.stringify(form) !== JSON.stringify(start);
    useUnsavedChanges(changed);
    const num = (s: string) => (s.trim() === '' ? undefined : Number(s));
    const input = { runnerId: form.runnerId || null, base: num(form.base), perChunk: num(form.perChunk), chunkDt: num(form.chunkDt), max: num(form.max) };
    const checked = cutInput.safeParse(input);
    const save = useAction(() => api(URL, 'PUT', input as CutInput), "DEADLINE's cut saved.");
    // Players' runners, and whoever has it now even if they can't any more
    const options = (runners ?? []).filter((r) => r.ownerId && (r.status === 'active' || r.id === runner?.id));

    return (
        <form
            // Any two decimals will do, not only the arrows' halves
            noValidate
            className="space-y-3"
            onSubmit={(e) => {
                e.preventDefault();
                if (checked.success) save.mutate();
            }}
        >
            <div>
                <Label htmlFor="cut-runner" help="someone new gets the whole of the month they're picked in, with their own DT. with nobody picked, nothing is paid.">Runner</Label>
                <TagInput id="cut-runner" single options={options.map((r) => ({ key: r.id, label: r.handle, handle: r.slug, kind: 'runner' }))} value={form.runnerId ? [form.runnerId] : []} onChange={(keys) => set({ runnerId: keys[0] ?? '' })} placeholder="Type a runner" />
                {runner && runner.status !== 'active' && form.runnerId === runner.id && (
                    <FieldError>
                        {runner.handle} is {runner.status}: nothing will be paid.
                    </FieldError>
                )}
            </div>
            {/* Side by side while each has room for "12.75 %" */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(8rem,1fr))] gap-3">
                <div>
                    <Label htmlFor="cut-base">Base</Label>
                    <Input id="cut-base" type="number" min={0} max={100} step="0.5" after="%" value={form.base} onChange={(e) => set({ base: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="cut-max" help="the most the whole percent can be, the base included.">Maximum</Label>
                    <Input id="cut-max" type="number" min={0} max={100} step="0.5" after="%" value={form.max} onChange={(e) => set({ max: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="cut-chunk" help="that runner gets an activity of their own, DEADLINE admin work, which takes this much DT at a time.">Admin work</Label>
                    <Input id="cut-chunk" type="number" min={1} max={999} after="DT" value={form.chunkDt} onChange={(e) => set({ chunkDt: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="cut-per">Adds each time</Label>
                    <Input id="cut-per" type="number" min={0} max={100} step="0.5" after="%" value={form.perChunk} onChange={(e) => set({ perChunk: e.target.value })} />
                </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
                {changed && !checked.success && <FieldError>{checked.error.issues[0].message}</FieldError>}
                <Button type="submit" size="sm" disabled={!changed || !checked.success || save.isPending}>
                    Save
                </Button>
            </div>
        </form>
    );
}
