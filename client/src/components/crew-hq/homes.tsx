import { HOME_PLACES, installCost, upgradeCost } from '@shared/hq';
import { LIVING } from '@shared/downtime';
import { canManageCrew } from '@shared/permissions';
import type { CrewHqView, CrewView } from '@shared/schemas';
import { useState } from 'react';
import { ConfirmButton, Eb, Say } from '@/components/common';
import { useProperties } from '@/components/property';
import { RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { eb } from '@shared/money';

const base = (crew: CrewView) => `/api/crews/${crew.id}/hq`;

const placeOf = (key: string) => LIVING.find((l) => l.key === key)!;

/**
 * Accommodation founders install in the HQ: a place from the living table for its price less
 * 5,000eb, upgraded later for the difference. Crew members claim a bed on their runner's Property card.
 */
export function Homes({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const [living, setLiving] = useState('');
    const install = useAction(() => api(`${base(crew)}/homes`, 'POST', { living }), 'accommodation installed.', () => setLiving(''));
    const remove = useAction((id: string) => api(`${base(crew)}/homes/${id}`, 'DELETE'), 'accommodation taken out.');
    const picked = HOME_PLACES.find((l) => l.key === living);
    const { data } = useProperties('crews', crew.id);
    // An open building has bedrooms installed on the Property tab instead
    const installs = !!data?.properties.some((p) => p.home && p.installs);
    if (installs && !hq.homes.length) return null;

    return (
        <Card className="space-y-3">
            <CardTitle help="living space installed in the HQ. it costs its price on the living table less 5,000eb, and counts as owned: whoever claims it gets the place's DT and humanity with no rent. claim it on the Property card on your runner's Lifestyle page.">
                Crew accommodation
            </CardTitle>
            {!hq.homes.length && <Say>none installed.</Say>}
            <ul className="space-y-3">
                {hq.homes.map((h) => {
                    const place = placeOf(h.living);
                    return (
                        <li key={h.id} className="live-in space-y-1.5">
                            <div className="flex flex-wrap items-baseline gap-x-3">
                                <span className="font-display text-primary">{place.label}</span>
                                <span className="text-xs text-muted-foreground">
                                    {h.claimedBy.length}/{place.occupants ?? '?'} claimed · {place.dtMonth} DT a month, +{place.dtGig} a gig, humanity {place.humanity >= 0 ? '+' : ''}
                                    {place.humanity} · <Eb amount={h.paid} /> paid
                                </span>
                            </div>
                            {h.claimedBy.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                    {h.claimedBy.map((r) => (
                                        <RunnerChip key={r.id} runner={r} />
                                    ))}
                                </div>
                            )}
                            {founder && <UpgradeHome crew={crew} home={h} onRemove={() => remove.mutate(h.id)} />}
                        </li>
                    );
                })}
            </ul>
            {founder && !installs && (
                <div className="space-y-2 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Select
                            aria-label="Install accommodation"
                            className="min-w-48 flex-1"
                            value={living}
                            onChange={setLiving}
                            placeholder="Install accommodation..."
                            options={HOME_PLACES.map((l) => ({ value: l.key, label: l.label, hint: eb(installCost(l)) }))}
                        />
                        <ConfirmButton
                            variant="default"
                            size="sm"
                            label="Install"
                            disabled={!picked || install.isPending}
                            title={`Install ${picked?.label ?? 'accommodation'}?`}
                            description={picked ? `${eb(installCost(picked))} (its ${eb(picked.price)} price, less 5,000eb).` : ''}
                            onConfirm={() => picked && install.mutate()}
                        />
                    </div>
                </div>
            )}
        </Card>
    );
}

function UpgradeHome({ crew, home, onRemove }: { crew: CrewView; home: CrewHqView['homes'][number]; onRemove: () => void }) {
    const [living, setLiving] = useState('');
    const from = placeOf(home.living);
    const better = HOME_PLACES.filter((l) => l.price > from.price && (l.occupants === null || l.occupants >= home.claimedBy.length));
    const to = better.find((l) => l.key === living);
    const upgrade = useAction(() => api(`${base(crew)}/homes/${home.id}`, 'PATCH', { living }), 'accommodation upgraded.', () => setLiving(''));
    return (
        <div className="flex flex-wrap items-center gap-2">
            {better.length > 0 && (
                <>
                    <Select aria-label="Upgrade to" className="min-w-48 flex-1" value={living} onChange={setLiving} placeholder="Upgrade to..." options={better.map((l) => ({ value: l.key, label: l.label, hint: eb(upgradeCost(from, l)) }))} />
                    <ConfirmButton
                        variant="outline"
                        size="sm"
                        label="Upgrade"
                        disabled={!to || upgrade.isPending}
                        title={`Upgrade to ${to?.label ?? '...'}?`}
                        description={to ? `${eb(upgradeCost(from, to))}: the difference in price, with no discount this time.` : ''}
                        onConfirm={() => to && upgrade.mutate()}
                    />
                </>
            )}
            <ConfirmButton size="sm" label="Take out" title={`Take out the ${from.label}?`} description="Whoever lives there has nowhere set until they pick again. Nothing is refunded." onConfirm={onRemove} />
        </div>
    );
}
