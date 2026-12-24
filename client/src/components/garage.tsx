import type { FileOwner } from '@shared/files';
import { MAX_SPACES, SPACE_KINDS, shownSpaces, spaceCount, type SpaceKind, type Spaces, spacesInput } from '@shared/parking';
import { type GarageView, vehicleInput, type VehicleView } from '@shared/schemas';
import { upgradeLimit, VEHICLE_CATEGORIES, vehicleStats } from '@shared/vehicle-models';
import { FAMILY_HEAD_RANK, FAMILY_REPAIR_COST, FAMILY_REPAIR_DAYS, FAMILY_UPGRADE_COST, type FamilyView } from '@shared/motorpool';
import { nextPeriod, periodAt, periodStart, VEHICLE_HOME } from '@shared/downtime';
import { MAX_RENTED_DAYS, type RentedKind, rentedSpace, rentNow, rentSpaceInput, spacesToRent } from '@shared/rented-parking';
import { fittedCount, fitUpgrade, joinUpgrades, lessUpgrade, readUpgrade, upgradeText, GARAGE_TYPE, MAX_VEHICLE_PHOTOS, narrativeSpeed, VEHICLE_TYPE_NAMES, VEHICLE_TYPES, vehicleHome, type VehicleType } from '@shared/vehicles';
import { useQuery } from '@tanstack/react-query';
import { Pencil, Plus, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArtField, ArtGallery } from '@/components/art';
import { Alert, ConfirmDialog, FieldError, Loading, Say } from '@/components/common';
import { MentionBox, MentionText } from '@/components/mentions';
import { RunnerChip } from '@/components/runner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, WithSource } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices } from '@/lib/api';
import { clock, formatDay, useTimeZone } from '@/lib/time';
import { itemFacts, useItemCatalog } from '@/lib/items';
import { cn, firstIssue } from '@/lib/utils';

/** Most upgrades a vehicle lists (vehicleInput) */
const MAX_UPGRADES = 20;

const garageUrl = (o: FileOwner) => `/api/garage/${o.kind}/${o.id}`;
/** Keyed under the crew or runner, so the server's word on changes to it refreshes this */
const useGarage = (o: FileOwner) => useQuery({ queryKey: [o.kind, o.id, 'garage'], queryFn: () => api<GarageView>(garageUrl(o)), retry: false });

/**
 * What a change would do to a runner living in one of their vehicles, or null for nothing: `change`
 * gives each vehicle as it would be, null for one that isn't with them any more.
 */
type Change = (v: VehicleView) => VehicleView | null;
function homeWarning(garage: GarageView, change: Change): string | null {
    const { home, vehicles } = garage;
    if (!home) return null;
    const left = vehicles
        .map(change)
        .filter((v): v is VehicleView => !!v && (!v.family || v.family.state === 'out' || v.family.state === 'coming'))
        // Oldest first, as the server has them, but for the Garage's, which only a crew has
        .map((v) => ({ id: v.id, name: v.nickname || v.name, category: v.category || vehicleStats(v.name)?.category || '', upgrades: v.upgrades }));
    const { living, vehicle } = vehicleHome(left, home.living, home.vehicleId);
    if (vehicle?.id === home.vehicleId && living === home.living) return null;
    const how = home.living === VEHICLE_HOME ? 'They live in it' : 'They sleep in it';
    if (!vehicle) return `${how}, and would be on the streets.`;
    if (living === VEHICLE_HOME) return `${how}, and would live in ${vehicle.name} instead.`;
    return vehicle.id === home.vehicleId ? `${how}, and would be homeless in it: it won't be fitted to live in.` : home.living === VEHICLE_HOME ? `${how}, and would be homeless, in ${vehicle.name}.` : `${how}, and would sleep in ${vehicle.name} instead.`;
}

/** Who a vehicle can be given to: a crew's runners, or the crews a runner is in */
export interface GarageTaker extends FileOwner {
    name: string;
}

/**
 * A crew's or a runner's vehicles and where they're parked. A crew's keepers look after its own;
 * the Garage's groundcar can't be taken out or given away. Under them, what the runners living in
 * the HQ park in its spaces, to look at. A runner's are their player's, and one living in an HQ
 * shares its spaces.
 */
/** `nomad`: a Nomad's, whose vehicles can be the Family Motorpool's */
export function Garage({ owner, takers, nomad = false }: { owner: FileOwner; takers: GarageTaker[]; nomad?: boolean }) {
    const { data: garage, isError, error } = useGarage(owner);
    const [editing, setEditing] = useState<string | null>(null);
    const [spacing, setSpacing] = useState(false);
    if (isError) return <Say>{error.message}</Say>;
    if (!garage) return <Loading>opening the garage...</Loading>;
    const { parking, used, spaces, out, own, hq, canKeep, vehicles, residents } = garage;
    const crew = owner.kind === 'crews';
    const left = new Set(out);
    const shown = shownSpaces(spaces);
    const total = spaceCount(shown);
    // Not with the Family, and not the one they live in: that's wherever they are
    const parked = vehicles.filter((v) => garage.home?.vehicleId !== v.id && (!v.family || v.family.state === 'out'));
    const onStreet = new Set(crew ? [] : parked.filter((v) => !v.rented && (v.street || left.has(v.id))).map((v) => v.id));
    const rented = parked.filter((v) => v.rented).length;
    // How a runner's own parking is used. An HQ's is the crew's, on its own page, and each vehicle says where it is
    const kept = hq ? [] : [
        parking === 0 ? 'no parking at home' : parking !== null && `${total} space${total === 1 ? '' : 's'} at home`,
        onStreet.size > 0 && `${onStreet.size} on the street`,
        rented > 0 && `${rented} in rented parking`,
    ].filter(Boolean);
    const full = parking !== null && out.length > 0;
    // Only worth a list when they aren't all for anything, or bikes are sharing
    const sorted = shown.some((s) => s.kind !== 'any');

    return (
        <Card className="space-y-4">
            <CardTitle
                help={
                    crew
                        ? "vehicles the crew keeps, and those of runners living in the HQ, who share its parking. the Garage comes with a Compact Groundcar, which goes with the Garage: say which model it is under Edit. give one to a runner and it's theirs, with what's on its drives and in it."
                        : `vehicles of their own. ${hq ? "they live in the crew's HQ, so they park in its spaces and the crew sees what's there (not the notes)." : 'where they live says how many fit.'} one there's no room for, or that they'd sooner leave out, is on the street: free where security is low, at their own risk, about 5eb an hour kerbside where it's Security Code 6 or more, and 500eb to get back if it's towed. they can rent a space for one too (Night City 2045 p.18). give one to a crew they're in and it's the crew's, with what's on its drives and in it.`
                }
                actions={
                    <span className="flex flex-wrap items-center justify-end gap-2">
                        {own.canSet && (
                            <Button size="sm" variant="outline" onClick={() => setSpacing(true)}>
                                Spaces
                            </Button>
                        )}
                        {canKeep && editing !== 'new' && (
                            <Button size="sm" onClick={() => setEditing('new')}>
                                <Plus /> Add a vehicle
                            </Button>
                        )}
                    </span>
                }
            >
                Vehicles
            </CardTitle>
            {(crew || kept.length > 0) && (
                <p className={cn('text-sm', full && crew ? 'text-destructive' : 'text-muted-foreground')}>
                    {!crew ? `${kept.join(', ')}.` : parking === null ? `${used} parked.` : `${used} vehicle${used === 1 ? '' : 's'}, ${total} space${total === 1 ? '' : 's'}${full ? (used > total ? ': too many.' : '. not all of them fit.') : '.'}`}
                </p>
            )}
            {sorted && !hq && (
                <ul className="flex flex-wrap gap-2" aria-label="Parking spaces">
                    {shown.map((s) => (
                        <li key={s.kind} className="cut flex items-baseline gap-2 bg-muted px-2 py-1 text-sm [--cut:4px]">
                            {SPACE_KINDS[s.kind].label}
                            <span className={cn('font-display tabular-nums', s.taken < s.count ? 'text-primary' : 'text-muted-foreground')} aria-label={`${s.taken} of ${s.count} taken`}>
                                {s.taken}/{s.count}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
            <Dialog open={spacing} onOpenChange={setSpacing}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle
                        help={`what each parking space is for. a smaller vehicle fits in a bigger one's space: a car in a truck's, or two roadbikes in either's, which then shows as two roadbike spaces.${crew ? ' accommodation installed in the HQ brings its own on top, for any vehicle.' : ''} somewhere new to live, or a new number of spaces for it, starts this again.`}
                    >
                        Parking spaces
                    </DialogTitle>
                    <SpacesForm owner={owner} own={own} onDone={() => setSpacing(false)} />
                </DialogContent>
            </Dialog>
            {canKeep && editing === 'new' && <VehicleForm owner={owner} nomad={nomad} onDone={() => setEditing(null)} />}
            {!vehicles.length && editing !== 'new' && <Say>no vehicles.</Say>}
            <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {vehicles.map((v) =>
                    editing === v.id ? (
                        <li key={v.id} className="md:col-span-2 xl:col-span-3">
                            <VehicleForm owner={owner} vehicle={v} garage={garage} nomad={nomad} onDone={() => setEditing(null)} />
                        </li>
                    ) : (
                        <Vehicle key={v.id} vehicle={v} crew={crew} out={crew && left.has(v.id)} street={onStreet.has(v.id)} at={parked.includes(v) && !v.rented && !onStreet.has(v.id) ? hq : null} home={garage.home?.vehicleId === v.id ? garage.home.living : null}>
                            {canKeep && <VehicleActions owner={owner} vehicle={v} garage={garage} street={onStreet.has(v.id)} takers={takers} onEdit={() => setEditing(v.id)} />}
                        </Vehicle>
                    ),
                )}
            </ul>
            {residents.map(({ runner, vehicles }) => (
                <section key={runner.id} className="space-y-3 border-t border-border pt-4">
                    <h3 className={cn('flex flex-wrap items-center gap-2', headingClass)}>
                        <RunnerChip runner={runner} />
                        lives here
                    </h3>
                    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {vehicles.map((v) => (
                            <Vehicle key={v.id} vehicle={v} crew={false} street={left.has(v.id)} />
                        ))}
                    </ul>
                </section>
            ))}
        </Card>
    );
}

/** One vehicle: its pictures, names, stats, upgrades and note. `out`: there's no space for it. `street`: a runner's, on the street. `at`: a runner's, parked at that crew's HQ. `home`: how its runner lives in it, if they do. `children`: what can be done with it, beside its name. */
function Vehicle({ vehicle: v, crew, out, street, at, home, children }: { vehicle: VehicleView; crew: boolean; out?: boolean; street?: boolean; at?: GarageView['hq']; home?: string | null; children?: ReactNode }) {
    return (
        <li className="live-in space-y-1.5">
            {v.photos.length > 0 && <ArtGallery artIds={v.photos} name={v.nickname || v.name} bare wide />}
            <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                        <span className="min-w-0 font-display break-words text-primary">{v.nickname || v.name}</span>
                        {home && <Badge>{home === VEHICLE_HOME ? 'Home' : 'Sleeping in it'}</Badge>}
                        {street && <Badge variant="muted">On the street</Badge>}
                    </p>
                    <p className="text-xs text-muted-foreground">{[v.nickname && v.name, v.category !== v.name && v.category, v.garage ? "the Garage's" : crew && `added by ${v.by ?? 'someone'}`].filter(Boolean).join(' · ')}</p>
                </div>
                {children}
            </div>
            {v.family && <FamilyLine family={v.family} />}
            {at && (
                <p className="text-sm text-muted-foreground">
                    at{' '}
                    <Link to={`/crews/${at.slug}/garage`} className="hover:text-primary">
                        {at.name}'s HQ
                    </Link>
                    .
                </p>
            )}
            {v.rented && <RentedLine rented={v.rented} />}
            {out && <p className="text-sm text-destructive">no space left that fits it.</p>}
            <VehicleStatsLine vehicle={v} />
            {v.upgrades.length > 0 && <p className="text-sm">{v.upgrades.map((u) => (`${upgradeText(u, v.category)}${v.motoUpgrades.includes(u) ? ' (Moto)' : ''}`)).join(' · ')}</p>}
            {v.note && <MentionText text={v.note} className="text-muted-foreground" />}
        </li>
    );
}

/** "in a rented lot or garage until 3/1/2027, 14:05", or what it costs a month */
function RentedLine({ rented: { kind, until, monthly } }: { rented: NonNullable<VehicleView['rented']> }) {
    const tz = useTimeZone();
    return (
        <p className="text-sm text-muted-foreground">
            {rentedSpace(kind).where}
            {until !== null ? ` until ${formatDay(until, tz)}, ${clock(until, tz)}.` : `, ${(monthly ?? 0).toLocaleString('en-GB')}eb a month.`}
        </p>
    );
}

/** What the place's spaces are for and how many of each, or its own number of them for any vehicle. */
function SpacesForm({ owner, own, onDone }: { owner: FileOwner; own: GarageView['own']; onDone: () => void }) {
    const [rows, setRows] = useState<{ kind: SpaceKind; count: string }[]>(() => (own.set ?? [{ kind: 'any' as const, count: own.number || 1 }]).map((s) => ({ ...s, count: String(s.count) })));
    const [error, setError] = useState('');
    const save = useAction((spaces: Spaces[] | null) => api(`${garageUrl(owner)}/spaces`, 'PUT', { spaces }), 'parking spaces saved.', onDone);
    const kinds = Object.keys(SPACE_KINDS) as SpaceKind[];
    const unused = kinds.filter((k) => !rows.some((r) => r.kind === k));
    const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
    const total = spaceCount(rows.map((r) => ({ kind: r.kind, count: Number(r.count) || 0 })));
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const result = spacesInput.safeParse({ spaces: rows.map((r) => ({ kind: r.kind, count: Number(r.count) })) });
                if (!result.success) return setError(firstIssue(result.error));
                save.mutate(result.data.spaces);
            }}
        >
            <ul className="space-y-2">
                {rows.map((r, i) => (
                    <li key={r.kind} className="grid grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_7.5rem_2.25rem]">
                        <Select
                            aria-label="What they're for"
                            value={r.kind}
                            onChange={(kind) => set(i, { kind: kind as SpaceKind })}
                            options={kinds.filter((k) => k === r.kind || unused.includes(k)).map((k) => ({ value: k, label: SPACE_KINDS[k].label, hint: SPACE_KINDS[k].takes }))}
                        />
                        <Input type="number" min={1} max={MAX_SPACES} className="max-sm:col-start-1 max-sm:row-start-2" value={r.count} onChange={(e) => set(i, { count: e.target.value })} aria-label={`How many: ${SPACE_KINDS[r.kind].label}`} />
                        <Button type="button" variant="ghost" size="icon" title="Remove" aria-label={`Remove ${SPACE_KINDS[r.kind].label}`} onClick={() => setRows(rows.filter((_, j) => j !== i))}>
                            <X />
                        </Button>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted-foreground">
                    {total} space{total === 1 ? '' : 's'} in all{own.number !== null && total !== own.number && `. the place comes with ${own.number}`}.
                </p>
                {unused.length > 0 && (
                    <Button type="button" variant="outline" size="sm" className="ml-auto" onClick={() => setRows([...rows, { kind: unused.find((k) => k !== 'any') ?? unused[0], count: '1' }])}>
                        <Plus /> Another kind
                    </Button>
                )}
            </div>
            {error && <FieldError>{error}</FieldError>}
            <div className="flex flex-wrap justify-end gap-2">
                {own.set && (
                    <Button type="button" variant="outline" disabled={save.isPending} onClick={() => save.mutate(null)}>
                        Back to any vehicle
                    </Button>
                )}
                <Button disabled={save.isPending}>Save</Button>
            </div>
        </form>
    );
}

/** Edit, and what's done now and then: giving it away and removing it. The Garage's own only has Edit. */
function VehicleActions({ owner, vehicle: v, garage, street, takers, onEdit }: { owner: FileOwner; vehicle: VehicleView; garage: GarageView; street: boolean; takers: GarageTaker[]; onEdit: () => void }) {
    const [doing, setDoing] = useState<'give' | 'remove' | 'repair' | 'out' | 'home' | 'rent' | 'stop' | null>(null);
    const name = v.nickname || v.name;
    const remove = useAction(() => api(`${garageUrl(owner)}/${v.id}`, 'DELETE'), 'vehicle gone.');
    const crew = owner.kind === 'crews';
    const pool = `/api/runners/${owner.id}/motorpool/${v.id}`;
    const takeOut = useAction(() => api(`${pool}/out`, 'POST'), 'called the Family for it.');
    const sendBack = useAction(() => api(`${pool}/home`, 'POST'), 'sent back to the Family.');
    const state = v.family?.state;
    const parking = `/api/runners/${owner.id}/vehicles/${v.id}/parking`;
    const keep = useAction((street: boolean) => api(parking, 'PUT', { street }), 'parking changed.');
    const stop = useAction(() => api(parking, 'DELETE'), 'stopped renting it.');
    // Where it's kept is theirs to say while it's with them, and they aren't living in it
    const parks = !crew && (!state || state === 'out') && garage.home?.vehicleId !== v.id;
    const byDay = !!v.rented && v.rented.monthly === null;
    // It's not with them any more; and taking a Family Vehicle out sends the others back
    const gone = homeWarning(garage, (x) => (x.id === v.id ? null : x));
    const swapped = homeWarning(garage, (x) => (x.id === v.id ? { ...x, family: { ...x.family!, state: 'out' } } : x.family ? null : x));
    return (
        <span className="flex shrink-0 items-center">
            <Button variant="ghost" size="icon" title="Edit" aria-label={`Edit ${name}`} onClick={onEdit}>
                <Pencil />
            </Button>
            {!v.garage && (
                <MoreMenu
                    size="icon"
                    label={`More for ${name}`}
                    items={[
                        parks && !v.rented && { key: 'rent', label: 'Rent parking', hint: street ? 'off the street' : 'a space of its own', onSelect: () => setDoing('rent') },
                        parks && byDay && rentedSpace(v.rented!.kind).day !== null && { key: 'rent', label: 'Rent it for longer', onSelect: () => setDoing('rent') },
                        !crew && v.rented && { key: 'stop', label: 'Stop renting parking', onSelect: () => setDoing('stop') },
                        parks && !v.rented && !street && { key: 'street', label: 'Park it on the street', hint: 'leaves its space free', onSelect: () => keep.mutate(true) },
                        parks && !v.rented && v.street && garage.parking !== 0 && { key: 'in', label: garage.hq ? 'Park it at the HQ' : 'Park it at home', hint: 'if there is room', onSelect: () => keep.mutate(false) },
                        state === 'home' && { key: 'out', label: 'Take it out', hint: 'below rank 10, the one out goes back', onSelect: () => (swapped ? setDoing('out') : takeOut.mutate()) },
                        (state === 'out' || state === 'coming') && { key: 'home', label: 'Send it back to the Family', onSelect: () => (gone ? setDoing('home') : sendBack.mutate()) },
                        state && state !== 'repair' && { key: 'repair', label: 'Destroyed: the Family repairs it', hint: `a week, ${FAMILY_REPAIR_COST}eb`, onSelect: () => setDoing('repair') },
                        !v.family && takers.length > 0 && { key: 'give', label: crew ? 'Give to a runner' : 'Give to a crew', hint: "with what's on its drives and in it", onSelect: () => setDoing('give') },
                        { key: 'remove', label: 'Remove', danger: true, onSelect: () => setDoing('remove') },
                    ]}
                />
            )}
            <Dialog open={doing === 'give'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help={`it leaves this garage for theirs. files on its onboard Agent and NET Architecture go too, and the containers in it. ${crew ? "the architecture becomes the player's own. containers you can't take things from stay, in the main room." : 'everyone in the crew can use those until a founder says otherwise.'}`}>Give {name}</DialogTitle>
                    <GiveForm owner={owner} vehicle={v} warning={gone} takers={takers} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <Dialog open={doing === 'repair'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <RepairForm runnerId={owner.id} vehicle={v} warning={gone} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <Dialog open={doing === 'rent'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <RentForm runnerId={owner.id} vehicle={v} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={doing === 'stop'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Stop renting parking for ${name}?`}
                description={byDay ? 'It leaves the space now. Nothing comes back for the days left.' : "It isn't billed again, and keeps the space until the month that's paid for is out."}
                onConfirm={() => stop.mutate()}
            />
            <ConfirmDialog
                open={doing === 'remove'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Remove ${name}?`}
                description={`${gone ? `${gone} ` : ''}It goes for good, with its pictures and notes. Files on its drives wait under Unsorted, and its containers in the inventory's main room.`}
                onConfirm={() => remove.mutate()}
            />
            <ConfirmDialog open={doing === 'home'} onOpenChange={(o) => !o && setDoing(null)} title={`Send ${name} back to the Family?`} description={gone ?? ''} onConfirm={() => sendBack.mutate()} />
            <ConfirmDialog
                open={doing === 'out'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Take ${name} out?`}
                description={`Below rank ${FAMILY_HEAD_RANK}, the Family Vehicle that's out now goes back. ${swapped ?? ''}`}
                onConfirm={() => takeOut.mutate()}
            />
        </span>
    );
}

function GiveForm({ owner, vehicle, warning, takers, onDone }: { owner: FileOwner; vehicle: VehicleView; warning: string | null; takers: GarageTaker[]; onDone: () => void }) {
    const [to, setTo] = useState(takers.length === 1 ? takers[0].id : '');
    const give = useAction(() => api(`${garageUrl(owner)}/${vehicle.id}/give`, 'POST', { to: { kind: takers[0].kind, id: to } }), 'vehicle handed over.', onDone);
    return (
        <form
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                give.mutate();
            }}
            className="mt-4"
        >
            <Label htmlFor="vehicle-to">To</Label>
            <Select id="vehicle-to" value={to} onChange={setTo} placeholder={owner.kind === 'crews' ? 'Pick a runner' : 'Pick a crew'} options={takers.map((t) => ({ value: t.id, label: t.name }))} />
            {warning && (
                <div className="mt-4">
                    <Alert>{warning}</Alert>
                </div>
            )}
            <div className="mt-6 flex justify-end">
                <Button disabled={!to || give.isPending}>Give</Button>
            </div>
        </form>
    );
}

/** Its kind and stats in a line: "Land · SDP 50 · SP 13 · 4 seats · MOVE 20 · 100 mph / 161 kph". */
function VehicleStatsLine({ vehicle: v }: { vehicle: VehicleView }) {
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

function VehicleForm({ owner, vehicle, garage, nomad, onDone }: { owner: FileOwner; vehicle?: VehicleView; garage?: GarageView; nomad: boolean; onDone: () => void }) {
    const catalog = useItemCatalog();
    const [form, setForm] = useState({
        name: vehicle?.name ?? '',
        category: vehicle?.garage ? GARAGE_TYPE : (vehicle?.category ?? ''),
        nickname: vehicle?.nickname ?? '',
        upgrades: vehicle?.upgrades ?? [],
        motoUpgrades: vehicle?.motoUpgrades ?? [],
        note: vehicle?.note ?? '',
        type: vehicle?.type ?? ('land' as VehicleType),
        sdp: vehicle?.sdp ?? null,
        sp: vehicle?.sp ?? null,
        seats: vehicle?.seats ?? null,
        combatSpeed: vehicle?.combatSpeed ?? null,
        topSpeed: vehicle?.topSpeed ?? null,
        photoIds: vehicle?.photos ?? [],
        family: !!vehicle?.family,
    });
    const [error, setError] = useState('');
    const [asking, setAsking] = useState<{ warning: string; save: () => void } | null>(null);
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
    // A Nomad says how they got each one: paid for, or a Motorpool pick, which only goes on a Family Vehicle
    const motorpool = (nomad || form.family) && !vehicle?.garage;
    const [from, setFrom] = useState<'paid' | 'moto'>('paid');
    const viaMoto = motorpool && from === 'moto';
    const [full, setFull] = useState('');
    const removeUpgrade = (u: string) => {
        const left = lessUpgrade(u);
        const without = (list: string[]) => list.flatMap((x) => (x !== u ? [x] : left && !form.upgrades.includes(left) ? [left] : []));
        setFull('');
        set({ upgrades: without(form.upgrades), motoUpgrades: without(form.motoUpgrades) });
    };
    const addUpgrade = () => {
        const name = adding.trim();
        const { name: base, count } = readUpgrade(name);
        const most = upgradeLimit(base, form.category);
        if (fittedCount(form.upgrades, base) + count > most) return setFull(`${base} goes on ${most === 1 ? 'once' : 'twice at most'}${form.category ? ` on this ${form.category}` : ''}.`);
        if (name) {
            const next = fitUpgrade(form.upgrades, name);
            // One more of the same is however the first was got
            const now = next.find((u) => !form.upgrades.includes(u));
            const was = form.upgrades.find((u) => !next.includes(u));
            set({ upgrades: next, motoUpgrades: was ? form.motoUpgrades.map((u) => (u === was && now ? now : u)) : viaMoto ? [...form.motoUpgrades, name] : form.motoUpgrades });
        }
        setAdding('');
    };
    const save = useAction((input: unknown) => (vehicle ? api(`${garageUrl(owner)}/${vehicle.id}`, 'PATCH', input) : api(garageUrl(owner), 'POST', input)), 'vehicle saved.', onDone);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        const result = vehicleInput.safeParse(form);
        if (!result.success) return setError(firstIssue(result.error));
        setError('');
        const { name, category, upgrades, family } = result.data;
        // A Family Vehicle that's theirs outright now is with them
        const warning = garage && homeWarning(garage, (v) => (v.id === vehicle?.id ? { ...v, name, category, upgrades, family: family ? (v.family ?? { state: 'home', ready: null }) : null } : v));
        if (warning) return setAsking({ warning, save: () => save.mutate(result.data) });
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
                                          upgrades: joinUpgrades(form.upgrades, book.upgrades).slice(0, MAX_UPGRADES),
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
                        <WithSource source={{ to: '/compendium/vehicles', what: 'vehicles' }}>
                            <Combobox id="vehicle-category" value={form.category} onChange={(category) => set({ category })} suggestions={categories} maxLength={60} placeholder="e.g. Compact Groundcar" />
                        </WithSource>
                    )}
                </div>
                <div>
                    <Label htmlFor="vehicle-nickname">Nickname</Label>
                    <Input id="vehicle-nickname" value={form.nickname} onChange={(e) => set({ nickname: e.target.value })} maxLength={60} placeholder="Optional" />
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
            {motorpool && (
                <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                        <Label htmlFor="vehicle-family" help={`lent by the family motorpool: one out at a time below moto rank ${FAMILY_HEAD_RANK}, and it only takes a parking space while it's out. at rank ${FAMILY_HEAD_RANK}, new upgrades cost ${FAMILY_UPGRADE_COST.toLocaleString('en-GB')}eb each.`}>
                            Whose
                        </Label>
                        <Select id="vehicle-family" value={form.family ? 'family' : 'own'} onChange={(v) => set(v === 'family' ? { family: true } : { family: false, motoUpgrades: [] })} options={[{ value: 'own', label: 'Their own' }, { value: 'family', label: "The Family's" }]} />
                    </div>
                </div>
            )}
            <div>
                <Label htmlFor="vehicle-upgrade" help="fit the same one again for two of it, if the books allow it. bulletproof glass is thin (15 HP), or thick (30 HP) fitted twice. each smuggling upgrade gives it another hidden compartment in the inventory. anything enclosed has a trunk there already.">
                    Vehicle Upgrades
                </Label>
                {form.upgrades.length > 0 && (
                    <div className="mb-2 flex flex-wrap gap-1">
                        {form.upgrades.map((u) => (
                            <span key={u} className="cut flex items-center gap-1 bg-muted py-0.5 pr-1 pl-2 text-xs [--cut:4px]">
                                {upgradeText(u, form.category)}
                                {form.motoUpgrades.includes(u) && ' (Moto)'}
                                <button type="button" className="cursor-pointer text-muted-foreground hover:text-foreground" aria-label={lessUpgrade(u) ? `Remove one ${readUpgrade(u).name}` : `Remove ${u}`} title={lessUpgrade(u) ? 'Remove one' : 'Remove'} onClick={() => removeUpgrade(u)}>
                                    <X className="size-3" />
                                </button>
                            </span>
                        ))}
                    </div>
                )}
                {motorpool && (
                    <div className="mb-2 space-y-1">
                        <div className="grid gap-2 sm:grid-cols-3">
                            <div>
                                <Label htmlFor="vehicle-upgrade-from" help={`for the next one fitted. through moto it's free and uses the pick from a new moto rank, on one of the family's vehicles, at that rank or lower. paid for, it's 1,000eb if it's open to moto rank 1, or 5,000eb. family heads (rank ${FAMILY_HEAD_RANK}) pay ${FAMILY_UPGRADE_COST.toLocaleString('en-GB')}eb each. nothing is taken from an account here. to change one already fitted, remove it and fit it again.`}>
                                    How they get it
                                </Label>
                                <Select id="vehicle-upgrade-from" value={from} onChange={(v) => setFrom(v === 'moto' ? 'moto' : 'paid')} options={[{ value: 'paid', label: 'Paid for' }, { value: 'moto', label: 'Through Moto' }]} />
                            </div>
                        </div>
                        {viaMoto && !form.family && <FieldError>Moto upgrades go on the Family's vehicles. Set Whose to The Family's, or pay for it.</FieldError>}
                    </div>
                )}
                <div className="flex items-center gap-2">
                    <WithSource source={{ to: '/compendium/vehicle-upgrades', what: 'vehicle upgrades' }} className="flex-1">
                        <Combobox id="vehicle-upgrade" value={adding} onChange={(v) => (setFull(''), setAdding(v))} suggestions={upgrades} maxLength={80} placeholder="e.g. Bulletproof Glass" />
                    </WithSource>
                    <Button type="button" variant="outline" size="sm" disabled={!adding.trim() || (viaMoto && !form.family) || form.upgrades.length >= MAX_UPGRADES} onClick={addUpgrade}>
                        Fit
                    </Button>
                </div>
                {full && <FieldError className="mt-1">{full}</FieldError>}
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
            <ConfirmDialog open={!!asking} onOpenChange={(o) => !o && setAsking(null)} title={`Save ${vehicle?.nickname || vehicle?.name}?`} description={asking?.warning ?? ''} onConfirm={() => asking?.save()} />
        </form>
    );
}

/** Where a Family Vehicle is */
function FamilyLine({ family }: { family: FamilyView }) {
    const tz = useTimeZone();
    const text = {
        home: 'the family\'s: with them.',
        out: 'the family\'s: out.',
        coming: `the family's: arriving ${family.ready ? `${formatDay(family.ready, tz)} ${clock(family.ready, tz)}` : 'soon'}.`,
        repair: `the family's: being repaired until ${family.ready ? formatDay(family.ready, tz) : 'next week'}.`,
    }[family.state];
    return <p className={cn('text-sm', family.state === 'repair' ? 'text-destructive' : 'text-muted-foreground')}>{text}</p>;
}

/** Destroyed: the Family fully repairs it in a week, for 500eb from an account or paid already */
/** A space of its own for a vehicle, at the book's prices: by the day, paid now, or every month on their bill. Days more, when it has one by the day. */
function RentForm({ runnerId, vehicle, onDone }: { runnerId: string; vehicle: VehicleView; onDone: () => void }) {
    const longer = vehicle.rented;
    const kinds = longer ? [longer.kind] : spacesToRent(vehicle.type);
    const [kind, setKind] = useState<RentedKind>(kinds[0]);
    const space = rentedSpace(kind);
    const [by, setBy] = useState<'day' | 'month'>(space.day === null ? 'month' : 'day');
    const [days, setDays] = useState('1');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runnerId);
    const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
    const monthly = by === 'month' || space.day === null;
    const tz = useTimeZone();
    const [now] = useState(Date.now);
    const cost = rentNow(kind, monthly ? null : Number(days) || 0, now, periodStart(nextPeriod(periodAt(now, tz)), tz));
    const rent = useAction((body: unknown) => api(`/api/runners/${runnerId}/vehicles/${vehicle.id}/parking`, 'POST', body), 'parking rented.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const result = rentSpaceInput.safeParse({ kind, days: monthly ? null : Number(days), accountId: accountId || null });
                if (!result.success) return setError(firstIssue(result.error));
                setError('');
                rent.mutate(result.data);
            }}
        >
            <DialogTitle
                help={`${space.source}. days are paid for now, and nothing comes back for ones not used. by the month, they pay for the days left of this one now, and each month after goes on their bill with their subscriptions until they stop. the book gives lots, garages and pads by the hour and the day: a month is 30 days.`}
            >
                {longer ? 'More days for' : 'Rent parking for'} {vehicle.nickname || vehicle.name}
            </DialogTitle>
            {!longer && (
                <div>
                    <Label htmlFor="rent-kind">Where</Label>
                    <Select id="rent-kind" value={kind} onChange={(k) => setKind(k as RentedKind)} options={kinds.map((k) => ({ value: k, label: rentedSpace(k).label, hint: rentedSpace(k).day === null ? `${eb(rentedSpace(k).month)} a month` : `${eb(rentedSpace(k).day!)} a day` }))} />
                </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
                {!longer && space.day !== null && (
                    <div>
                        <Label htmlFor="rent-by">How long</Label>
                        <Select
                            id="rent-by"
                            value={by}
                            onChange={(b) => setBy(b as 'day' | 'month')}
                            options={[
                                { value: 'day', label: 'Some days' },
                                { value: 'month', label: 'Every month', hint: eb(space.month) },
                            ]}
                        />
                    </div>
                )}
                {!monthly && (
                    <div>
                        <Label htmlFor="rent-days">Days</Label>
                        <Input id="rent-days" type="number" inputMode="numeric" min={1} max={MAX_RENTED_DAYS} value={days} onChange={(e) => setDays(e.target.value)} />
                    </div>
                )}
            </div>
            <div>
                <Label htmlFor="rent-from">Paid from</Label>
                <Select id="rent-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid off the board' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]} />
            </div>
            <p className="text-sm">{`${eb(cost)} now${monthly ? `, then ${eb(space.month)} a month` : ''}.`}</p>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={rent.isPending}>
                    Rent it
                </Button>
            </div>
        </form>
    );
}

function RepairForm({ runnerId, vehicle, warning, onDone }: { runnerId: string; vehicle: VehicleView; warning: string | null; onDone: () => void }) {
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runnerId);
    const repair = useAction(() => api(`/api/runners/${runnerId}/motorpool/${vehicle.id}/repair`, 'POST', { accountId: accountId || null }), 'the Family has it. back in a week.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const account = accounts.find((a) => a.id === accountId);
                if (account && account.balance < FAMILY_REPAIR_COST) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid.`);
                setError('');
                repair.mutate();
            }}
        >
            <DialogTitle help={`the family fully repairs it in ${FAMILY_REPAIR_DAYS} days for ${FAMILY_REPAIR_COST}eb. even family heads pay, to save face. they might waive it if you're broke, but your reputation suffers.`}>Repair {vehicle.nickname || vehicle.name}</DialogTitle>
            <div>
                <Label htmlFor="repair-from">{FAMILY_REPAIR_COST}eb from</Label>
                <Select id="repair-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already, or waived' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
            </div>
            {warning && <Alert>{warning}</Alert>}
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={repair.isPending}>
                    Send it to the Family
                </Button>
            </div>
        </form>
    );
}
