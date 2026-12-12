import { HOME_PLACES, installCost, upgradeCost } from '@shared/hq';
import { LIVING } from '@shared/downtime';
import { canKeepInventory, canManageCrew } from '@shared/permissions';
import { type CrewHqView, type CrewVehicleView, type CrewView, vehicleInput } from '@shared/schemas';
import { VEHICLE_CATEGORIES, vehicleStats } from '@shared/vehicle-models';
import { MAX_VEHICLE_PHOTOS, narrativeSpeed, VEHICLE_TYPE_NAMES, VEHICLE_TYPES, type VehicleType } from '@shared/vehicles';
import { Pencil, X } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { ArtField, ArtGallery } from '@/components/art';
import { ConfirmButton, Eb, FieldError, Say } from '@/components/common';
import { MentionBox, MentionText } from '@/components/mentions';
import { RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { itemFacts, useItemCatalog } from '@/lib/items';
import { cn, firstIssue } from '@/lib/utils';
import { eb } from './record';

const base = (crew: CrewView) => `/api/crews/${crew.id}/hq`;

/** Most upgrades a vehicle lists (vehicleInput) */
const MAX_UPGRADES = 20;

/** What the Garage's car always is, whichever model */
const GARAGE_TYPE = 'Compact Groundcar';
const placeOf = (key: string) => LIVING.find((l) => l.key === key)!;

/**
 * Accommodation founders install in the HQ: a place from the living table for its price less
 * 5,000eb, upgraded later for the difference. Crew members claim a bed under Living on their runner's downtime page.
 */
export function Homes({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const founder = canManageCrew(me, crew);
    const [living, setLiving] = useState('');
    const install = useAction(() => api(`${base(crew)}/homes`, 'POST', { living }), 'accommodation installed.', () => setLiving(''));
    const remove = useAction((id: string) => api(`${base(crew)}/homes/${id}`, 'DELETE'), 'accommodation taken out.');
    const picked = HOME_PLACES.find((l) => l.key === living);

    return (
        <Card className="space-y-3">
            <CardTitle help="living space installed in the HQ. it costs its price on the living table less 5,000eb, and counts as owned: whoever claims it gets the place's DT and humanity with no rent. claim it under Living on your runner's Lifestyle page.">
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
            {founder && (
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
                    <Select className="min-w-48 flex-1" value={living} onChange={setLiving} placeholder="Upgrade to..." options={better.map((l) => ({ value: l.key, label: l.label, hint: eb(upgradeCost(from, l)) }))} />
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

/** The crew's vehicles. The Garage's groundcar can't be taken out; everything else is up to the inventory's keepers. */
export function Vehicles({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const keep = canKeepInventory(me, crew);
    const [editing, setEditing] = useState<string | null>(null);
    const remove = useAction((id: string) => api(`${base(crew)}/vehicles/${id}`, 'DELETE'), 'vehicle gone.');
    const full = hq.parking !== null && hq.vehicles.length > hq.parking;

    return (
        <Card className="space-y-3">
            <CardTitle
                help="vehicles the crew keeps. the Garage comes with a Compact Groundcar, which goes with the Garage: say which model it is under Edit."
                actions={
                    <span className="flex items-center gap-3">
                        {hq.parking !== null && (
                            <span className={cn('text-xs', full ? 'text-destructive' : 'text-muted-foreground')}>
                                {hq.vehicles.length}/{hq.parking} parking
                            </span>
                        )}
                        {keep && editing !== 'new' && (
                            <Button variant="outline" size="sm" onClick={() => setEditing('new')}>
                                Add a vehicle
                            </Button>
                        )}
                    </span>
                }
            >
                Vehicles
            </CardTitle>
            {!hq.vehicles.length && <Say>no vehicles.</Say>}
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {hq.vehicles.map((v) =>
                    editing === v.id ? (
                        <li key={v.id} className="md:col-span-2 xl:col-span-3">
                            <VehicleForm crew={crew} vehicle={v} onDone={() => setEditing(null)} />
                        </li>
                    ) : (
                        <li key={v.id} className="live-in space-y-1.5">
                            {v.photos.length > 0 && <ArtGallery artIds={v.photos} name={v.nickname || v.name} bare wide />}
                            <div className="flex items-start gap-2">
                                <div className="min-w-0 flex-1">
                                    <p className="font-display text-primary">{v.nickname || v.name}</p>
                                    <p className="text-xs text-muted-foreground">
                                        {[v.nickname && v.name, v.category !== v.name && v.category, v.garage ? "the Garage's" : `added by ${v.by ?? 'someone'}`].filter(Boolean).join(' · ')}
                                    </p>
                                </div>
                                {keep && (
                                    <>
                                        <Button variant="ghost" size="icon" title="Edit" aria-label={`Edit ${v.nickname || v.name}`} onClick={() => setEditing(v.id)}>
                                            <Pencil />
                                        </Button>
                                        {!v.garage && (
                                            <ConfirmButton
                                                size="icon"
                                                label={
                                                    <>
                                                        <X aria-hidden />
                                                        <span className="sr-only">Remove {v.nickname || v.name}</span>
                                                    </>
                                                }
                                                title={`Remove ${v.nickname || v.name}?`}
                                                description="It comes off the crew's vehicles, with its pictures and notes."
                                                onConfirm={() => remove.mutate(v.id)}
                                            />
                                        )}
                                    </>
                                )}
                            </div>
                            <VehicleStatsLine vehicle={v} />
                            {v.upgrades.length > 0 && <p className="text-sm">{v.upgrades.join(' · ')}</p>}
                            {v.note && <MentionText text={v.note} className="text-muted-foreground" />}
                        </li>
                    ),
                )}
            </ul>
            {keep && editing === 'new' && <VehicleForm crew={crew} onDone={() => setEditing(null)} />}
        </Card>
    );
}

/** Its kind and stats in a line: "Land · SDP 50 · SP 13 · 4 seats · MOVE 20 · 100 mph / 161 kph". */
function VehicleStatsLine({ vehicle: v }: { vehicle: CrewVehicleView }) {
    const stats = [
        VEHICLE_TYPE_NAMES[v.type],
        v.sdp !== null && `SDP ${v.sdp}`,
        v.sp !== null && `SP ${v.sp}`,
        v.seats !== null && `${v.seats} seat${v.seats === 1 ? '' : 's'}`,
        v.combatSpeed !== null && `MOVE ${v.combatSpeed}`,
        v.topSpeed !== null && narrativeSpeed(v.topSpeed),
    ].filter(Boolean);
    return <p className="font-mono text-xs text-muted-foreground">{stats.join(' · ')}</p>;
}

/** A number field that can be left empty. */
function NumberField({ id, label, value, onChange, max, hint, help }: { id: string; label: string; value: number | null; onChange: (n: number | null) => void; max: number; hint?: string; help?: string }) {
    return (
        <div>
            <Label htmlFor={id} help={help}>
                {label}
            </Label>
            <Input id={id} type="number" inputMode="numeric" min={0} max={max} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Math.max(0, Math.round(Number(e.target.value))))} placeholder={hint} />
        </div>
    );
}

function VehicleForm({ crew, vehicle, onDone }: { crew: CrewView; vehicle?: CrewVehicleView; onDone: () => void }) {
    const catalog = useItemCatalog();
    const [form, setForm] = useState({
        name: vehicle?.name ?? '',
        category: vehicle?.garage ? GARAGE_TYPE : (vehicle?.category ?? ''),
        nickname: vehicle?.nickname ?? '',
        upgrades: vehicle?.upgrades ?? [],
        note: vehicle?.note ?? '',
        type: vehicle?.type ?? ('land' as VehicleType),
        sdp: vehicle?.sdp ?? null,
        sp: vehicle?.sp ?? null,
        seats: vehicle?.seats ?? null,
        combatSpeed: vehicle?.combatSpeed ?? null,
        topSpeed: vehicle?.topSpeed ?? null,
        photoIds: vehicle?.photos ?? [],
    });
    const [error, setError] = useState('');
    const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
    // The Garage's car is a Compact Groundcar: its models first, then the rest; a typed name is fine too
    const models = useMemo(() => {
        const all = (catalog?.items ?? []).filter((i) => i.kind === 'vehicle');
        const fits = (name: string) => vehicleStats(name)?.category === GARAGE_TYPE;
        const ordered = vehicle?.garage ? [...all.filter((i) => fits(i.name)), ...all.filter((i) => !fits(i.name))] : all;
        return ordered.map((i) => ({ value: i.name, hint: [vehicleStats(i.name)?.category, itemFacts(i)].filter(Boolean).join(' · ') }));
    }, [catalog, vehicle?.garage]);
    const categories = useMemo(() => VEHICLE_CATEGORIES.map((c) => ({ value: c })), []);
    const upgrades = useMemo(() => (catalog?.items ?? []).filter((i) => i.kind === 'upgrade' && (!i.entry || i.entry.kind === 'vehicle-upgrades')).map((i) => ({ value: i.name, hint: itemFacts(i) })), [catalog]);
    const [adding, setAdding] = useState('');
    const addUpgrade = () => {
        const name = adding.trim();
        if (name && !form.upgrades.includes(name)) set({ upgrades: [...form.upgrades, name] });
        setAdding('');
    };
    const save = useAction((input: unknown) => (vehicle ? api(`${base(crew)}/vehicles/${vehicle.id}`, 'PATCH', input) : api(`${base(crew)}/vehicles`, 'POST', input)), 'vehicle saved.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const result = vehicleInput.safeParse(form);
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };
    return (
        <form onSubmit={submit} className="cut-frame space-y-2 p-3 [--cut:8px] [--frame:var(--color-primary)]">
            <div className="grid gap-2 sm:grid-cols-3">
                <div>
                    <Label htmlFor="vehicle-name" help="the make and model: one from the books fills in its type, stats and the upgrades it comes with, which can still be changed. a name of your own is fine.">
                        Model
                    </Label>
                    <Combobox
                        id="vehicle-name"
                        value={form.name}
                        onChange={(name) => {
                            const book = vehicleStats(name);
                            set(
                                book
                                    ? {
                                          name,
                                          category: vehicle?.garage ? GARAGE_TYPE : book.category || form.category,
                                          type: book.type,
                                          sdp: book.sdp,
                                          sp: book.sp,
                                          seats: book.seats,
                                          combatSpeed: book.combatSpeed,
                                          topSpeed: book.topSpeed,
                                          // What it comes with, joining any already fitted
                                          upgrades: [...form.upgrades, ...book.upgrades.filter((u) => !form.upgrades.includes(u))].slice(0, MAX_UPGRADES),
                                      }
                                    : { name },
                            );
                        }}
                        suggestions={models}
                        maxLength={80}
                        placeholder={vehicle?.garage ? 'e.g. AmeriCar EconoCompact' : 'e.g. Yamaha Kawasaki Roadbike'}
                    />
                </div>
                <div>
                    <Label htmlFor="vehicle-category" help={vehicle?.garage ? "the Garage's car is a Compact Groundcar, whichever model it is." : 'what kind of vehicle: Compact Groundcar, Superbike, AV-4...'}>
                        Type
                    </Label>
                    {vehicle?.garage ? (
                        <Input id="vehicle-category" value={GARAGE_TYPE} disabled />
                    ) : (
                        <Combobox id="vehicle-category" value={form.category} onChange={(category) => set({ category })} suggestions={categories} maxLength={60} placeholder="e.g. Compact Groundcar" />
                    )}
                </div>
                <div>
                    <Label htmlFor="vehicle-nickname">Nickname</Label>
                    <Input id="vehicle-nickname" value={form.nickname} onChange={(e) => set({ nickname: e.target.value })} maxLength={60} placeholder="optional" />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div>
                    <Label htmlFor="vehicle-type">Medium</Label>
                    <Select id="vehicle-type" value={form.type} onChange={(type) => set({ type: type as VehicleType })} options={VEHICLE_TYPES.map((t) => ({ value: t, label: VEHICLE_TYPE_NAMES[t] }))} />
                </div>
                <NumberField id="vehicle-sdp" label="SDP" value={form.sdp} onChange={(sdp) => set({ sdp })} max={1000} />
                <NumberField id="vehicle-sp" label="SP" value={form.sp} onChange={(sp) => set({ sp })} max={100} hint="none" />
                <NumberField
                    id="vehicle-seats"
                    label="Seats"
                    help="seats, the driver's included. a Seating Upgrade adds 2, an Extended Seat makes a bike's 2. boats and zeps the book seats by the room: count them."
                    value={form.seats}
                    onChange={(seats) => set({ seats })}
                    max={1000}
                />
                <NumberField id="vehicle-combat" label="Combat speed" value={form.combatSpeed} onChange={(combatSpeed) => set({ combatSpeed })} max={500} hint="MOVE" />
                <NumberField id="vehicle-top" label="Narrative (mph)" value={form.topSpeed} onChange={(topSpeed) => set({ topSpeed })} max={5000} hint="top speed" />
            </div>
            {form.topSpeed !== null && <p className="-mt-1 text-xs text-muted-foreground">Narrative speed: {narrativeSpeed(form.topSpeed)}</p>}
            <div>
                <Label htmlFor="vehicle-upgrade">Vehicle Upgrades</Label>
                {form.upgrades.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1">
                        {form.upgrades.map((u) => (
                            <span key={u} className="cut flex items-center gap-1 bg-muted py-0.5 pr-1 pl-2 text-xs [--cut:4px]">
                                {u}
                                <button type="button" className="cursor-pointer text-muted-foreground hover:text-foreground" aria-label={`Remove ${u}`} onClick={() => set({ upgrades: form.upgrades.filter((x) => x !== u) })}>
                                    <X className="size-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                )}
                <div className="flex items-center gap-2">
                    <div className="flex-1">
                        <Combobox id="vehicle-upgrade" value={adding} onChange={setAdding} suggestions={upgrades} maxLength={80} placeholder="e.g. Bulletproof Glass" />
                    </div>
                    <Button type="button" variant="outline" size="sm" disabled={!adding.trim() || form.upgrades.length >= MAX_UPGRADES} onClick={addUpgrade}>
                        Fit
                    </Button>
                </div>
            </div>
            <div>
                <Label htmlFor="vehicle-note">Note</Label>
                <MentionBox id="vehicle-note" rows={2} value={form.note} onChange={(note) => set({ note })} maxLength={500} />
            </div>
            <ArtField value={form.photoIds} onChange={(photoIds) => set({ photoIds })} max={MAX_VEHICLE_PHOTOS} title="Pictures" bare />
            {error && <FieldError>{error}</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" size="sm" disabled={save.isPending || !form.name.trim()}>
                    Save
                </Button>
            </div>
        </form>
    );
}
