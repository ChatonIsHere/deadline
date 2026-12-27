import { discountText, FREE_START, lessPercent, LIFESTYLES, signed, totals } from '@shared/downtime';
import { MORALE_SAVING } from '@shared/hq';
import type { PlaceToTake } from '@shared/properties';
import { type LivingInput, type RunnerInput, type RunnerView } from '@shared/schemas';
import { useState } from 'react';
import { Link } from 'react-router';
import { Choice, Eb, Loading, Say } from '@/components/common';
import { placeLine, TemplateDetails } from '@/components/property';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { eb } from '@shared/money';


function LifestylePick({ value, onChange, percent = 0 }: { value: LivingInput['lifestyle']; onChange: (lifestyle: LivingInput['lifestyle']) => void; percent?: number }) {
    return (
        <div>
            <Label htmlFor="lifestyle">Lifestyle</Label>
            <Select
                id="lifestyle"
                value={value ?? ''}
                onChange={(key) => onChange((key || null) as LivingInput['lifestyle'])}
                options={[
                    { value: '', label: 'Not set' },
                    ...LIFESTYLES.map((l) => ({ value: l.key, label: l.label, detail: `${l.dtMonth} DT a month · ${l.dtGig} a gig · ${eb(lessPercent(l.cost, percent))} a month · humanity ${signed(l.humanity)}` })),
                ]}
            />
        </div>
    );
}

/** How a runner lives, on their Lifestyle page, with what it and where they live come to. Where is on their Home page. */
export function LifestyleCard({ runner }: { runner: RunnerView }) {
    // Starts again from what's saved whenever that changes (a save here, or elsewhere)
    return runner.downtime && <LifestyleEditor key={runner.downtime.lifestyle} runner={runner} />;
}

function LifestyleEditor({ runner }: { runner: RunnerView }) {
    const d = runner.downtime!;
    const saved = d.lifestyle as LivingInput['lifestyle'];
    const [value, setValue] = useState(saved);
    const dirty = value !== saved;
    useUnsavedChanges(dirty, 'the lifestyle');
    const save = useAction(() => api(`/api/runners/${runner.id}/living`, 'PUT', { living: d.living, customLiving: d.customLiving, crewHomeId: d.crewHomeId, lifestyle: value }), 'lifestyle saved.');
    const part = (lifestyle: string | null) => totals({ living: null, customLiving: null, lifestyle }, d.discount);
    const [was, now] = [part(saved), part(value)];
    const t = d.totals;
    // A crew's Morale Boost comes off the lifestyle at the month start, as the server works it out
    const morale = d.morale ? Math.min(MORALE_SAVING, now.lifestyle) : 0;
    const off = discountText(d.discount);
    return (
        <Card id="living" className="scroll-mt-16 space-y-4">
            <CardTitle private help="how well they live, on top of where: it adds to the downtime they get each month and per gig, and to what's due on the 1st. where they live is on their Home page.">
                Lifestyle
            </CardTitle>
            <LifestylePick value={value} onChange={setValue} percent={d.discount.lifestyle} />
            {(d.living || value) && (
                <p className="text-sm">
                    with where they live: {t.dtMonth - was.dtMonth + now.dtMonth} DT a month, {t.dtGig - was.dtGig + now.dtGig} per gig, <Eb amount={t.rent + now.lifestyle - morale} /> due{off && ` (${off})`}, humanity {signed(t.humanity - was.humanity + now.humanity)}
                    {morale > 0 && (
                        <span className="block text-xs text-muted-foreground">
                            crew Morale Boost: <Eb amount={morale} /> off Lifestyle
                        </span>
                    )}
                </p>
            )}
            {!d.living && <Say>nowhere to live yet. find a place on their Home page.</Say>}
            <div className="flex flex-wrap justify-end gap-2">
                <Button asChild variant="outline" className="mr-auto">
                    <Link to={`/runners/${runner.slug}/bedroom`}>Open Home</Link>
                </Button>
                <Button variant="ghost" disabled={!dirty} onClick={() => setValue(saved)}>
                    Undo
                </Button>
                <Button onClick={() => save.mutate()} disabled={!dirty || save.isPending}>
                    Save
                </Button>
            </div>
        </Card>
    );
}

type Start = Pick<RunnerInput, 'living' | 'lifestyle' | 'templateId'>;

/** Where a new runner starts out, on their form: a cube hotel with the first month free, or a place whose first month's rent is due when it's saved. */
export function StartCard({ value, places, onChange }: { value: Start; places: PlaceToTake[] | undefined; onChange: (patch: Partial<Start>) => void }) {
    const free = value.living === FREE_START;
    const cube = places?.find((p) => p.key === FREE_START);
    const place = places?.find((p) => p.id === value.templateId);
    return (
        <Card className="space-y-4">
            <CardTitle help="where they live sets the downtime they get each month and per gig, and what's due on the 1st. they can move later, on their Home page.">Where they start out</CardTitle>
            <div className="grid gap-2 sm:grid-cols-2">
                <Choice active={free} onClick={() => onChange({ living: FREE_START, templateId: null })} title="Cube hotel" hint={`first month free${cube ? `, then ${eb(cube.rent ?? 0)} a month` : ''}.`} />
                <Choice active={!free} onClick={() => free && onChange({ living: null, templateId: null })} title="Somewhere they pay for" hint="pick it below. its first month's rent is due when you save." />
            </div>
            {!places && <Loading>pulling the listings...</Loading>}
            <div className="grid gap-4 sm:grid-cols-2">
                {!free && places && (
                    <div>
                        <Label htmlFor="first-place">Place</Label>
                        <Select id="first-place" value={value.templateId ?? ''} onChange={(templateId) => onChange({ templateId })} placeholder="Pick a place..." options={places.filter((p) => p !== cube).map((p) => ({ value: p.id, label: p.name, detail: placeLine(p) }))} />
                    </div>
                )}
                <LifestylePick value={value.lifestyle} onChange={(lifestyle) => onChange({ lifestyle })} />
            </div>
            {!free && place && <TemplateDetails t={place} />}
            <p className="text-sm text-muted-foreground">{!free && place ? `First month: ${eb(place.rent ?? 0)} rent, due when you save. ` : ''}Lifestyle and the monthly DT start next month.</p>
        </Card>
    );
}
