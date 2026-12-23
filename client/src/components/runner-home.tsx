import { isRough, LIVING, ROUGH, signed, VEHICLE_LIVING } from '@shared/downtime';
import type { PropertiesView } from '@shared/properties';
import type { RoomOffer, RunnerView } from '@shared/schemas';
import { type FormEvent, useState } from 'react';
import { Alert, Choice, ConfirmButton, Eb } from '@/components/common';
import { SharingAsks } from '@/components/shared-rooms';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { api, useAction, useRunnerHq, useSharing } from '@/lib/api';

// Where a runner lives when it isn't a place of their own, on their Property card

const gives = (x: { dtMonth: number; dtGig: number; humanity: number }) => `${x.dtMonth} DT a month, ${x.dtGig} a gig · humanity ${signed(x.humanity)}`;
const ROUGH_NAMES: Record<(typeof ROUGH)[number], string> = { 'homeless-wild': 'In the wild', 'homeless-streets': 'On the streets', 'homeless-vehicle': 'In a vehicle' };

/** Saves where they live, how they live left as it is */
function useLive(runner: RunnerView, said: string, onDone?: () => void) {
    return useAction((to: { living: string | null; crewHomeId?: string }) => api(`/api/runners/${runner.id}/living`, 'PUT', { customLiving: null, crewHomeId: null, lifestyle: runner.downtime?.lifestyle ?? null, ...to }), said, onDone);
}

/** Out of a room at someone's place, an HQ, or a bed in one */
export function MoveOut({ runner, from }: { runner: RunnerView; from: string }) {
    const out = useLive(runner, 'moved out.');
    return <ConfirmButton size="sm" variant="outline" label="Move out" title={`Move ${runner.handle} out of ${from}?`} description="they'll have nowhere to live, and no DT for it, until you find a place or have them live rough." disabled={out.isPending} onConfirm={() => out.mutate({ living: null })} />;
}

/** Living rough: which way, and what it ends */
export function LiveRough({ runner, view }: { runner: RunnerView; view: PropertiesView }) {
    const now = runner.downtime?.living ?? null;
    const [open, setOpen] = useState(false);
    const [how, setHow] = useState<string>(isRough(now) ? now! : 'homeless-streets');
    const live = useLive(runner, 'living rough.', () => setOpen(false));
    const home = view.properties.find((p) => p.home);
    const tenants = view.residents.map((r) => r.handle).join(', ');
    const submit = (e: FormEvent) => {
        e.preventDefault();
        live.mutate({ living: how });
    };
    return (
        <>
            <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
                Live rough
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent aria-describedby={undefined}>
                    <form className="space-y-4" onSubmit={submit}>
                        <DialogTitle help="no place and no rent. living in a vehicle takes one of their own with Housing Capacity. if it goes, or loses that, they're on the streets.">Live rough</DialogTitle>
                        <div className="grid gap-2">
                            {ROUGH.map((key) => {
                                const shut = key === VEHICLE_LIVING && !view.vehicle;
                                return <Choice key={key} active={how === key} onClick={() => !shut && setHow(key)} title={ROUGH_NAMES[key]} hint={shut ? 'none of their vehicles has Housing Capacity.' : `${key === VEHICLE_LIVING ? `${view.vehicle}: ` : ''}${gives(LIVING.find((l) => l.key === key)!)}`} />;
                            })}
                        </div>
                        {tenants ? (
                            <Alert>
                                {runner.handle} lets rooms to {tenants}. Have them move out first, or hand the place over.
                            </Alert>
                        ) : home ? (
                            <Alert>{home.owned ? `${home.name} stays theirs, with nobody living there.` : `This ends the lease on ${home.name}.`} They can't move into a place again until next month.</Alert>
                        ) : (
                            view.livingIn && <Alert>They move out of {view.livingIn.whose}.</Alert>
                        )}
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={!!tenants || how === now || live.isPending}>
                                Live rough
                            </Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

/** Rooms offered to them, at someone's place or a crew's HQ, to say yes or no to */
export function HomeOffers({ runner }: { runner: RunnerView }) {
    const offered = (useRunnerHq(runner.id).data?.rooms ?? []).filter((r) => !r.resident);
    const sharing = useSharing(runner.id).data;
    return (
        <>
            {offered.length > 0 && <RoomOffers runner={runner} offers={offered} />}
            {sharing && <SharingAsks runner={runner} sharing={sharing} />}
        </>
    );
}

/** Where they live when it's no property: rough, or a bed in their crew's HQ. And beds there they could claim. */
export function OtherHome({ runner, view }: { runner: RunnerView; view: PropertiesView }) {
    const d = runner.downtime;
    const homes = useRunnerHq(runner.id).data?.homes ?? [];
    const claim = useLive(runner, 'moved in.');
    const rough = isRough(d?.living ?? null) ? LIVING.find((l) => l.key === d!.living)! : null;
    const beds = homes.filter((h) => h.id === d?.crewHomeId || h.taken < h.occupants);
    const home = view.properties.find((p) => p.home);
    const ends = home ? (home.owned ? `${home.name} stays theirs.` : `the lease on ${home.name} ends.`) : 'they leave where they live now.';
    return (
        <>
            {rough && (
                <section className="space-y-1">
                    <h3 className="flex flex-wrap items-center gap-2 text-sm">
                        <span className="font-display text-primary">{rough.label}</span>
                        <Badge>Living rough</Badge>
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        {rough.key === VEHICLE_LIVING && view.vehicle && `${view.vehicle} · `}no rent · {gives(rough)}
                    </p>
                </section>
            )}
            {beds.map((h) => {
                const place = LIVING.find((l) => l.key === h.living);
                const theirs = h.id === d?.crewHomeId;
                return (
                    <section key={h.id} className="flex flex-wrap items-start gap-x-3 gap-y-2">
                        <div className="min-w-48 flex-1 space-y-1">
                            <h3 className="flex flex-wrap items-center gap-2 text-sm">
                                <span className="font-display text-primary">{h.label}</span>
                                <Badge>{theirs ? 'Home' : 'Crew accommodation'}</Badge>
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                no rent · {place && `${gives(place)} · `}
                                {h.taken + (theirs ? 1 : 0)} of {h.occupants} beds taken
                            </p>
                        </div>
                        <div className="ml-auto">
                            {theirs ? (
                                <MoveOut runner={runner} from={h.label} />
                            ) : (
                                view.canManage && <ConfirmButton size="sm" variant="outline" label="Claim a bed" title={`Move ${runner.handle} into ${h.label}?`} description={d?.living ? ends : "it's their home from now."} disabled={claim.isPending} onConfirm={() => claim.mutate({ living: 'crew', crewHomeId: h.id })} />
                            )}
                        </div>
                    </section>
                );
            })}
        </>
    );
}

/**
 * HQ rooms a crew has offered this runner, at the top of their Property card: moving in makes the
 * room where they live (their part of the HQ rent comes from their rent share), declining tells
 * the crew's founders.
 */
function RoomOffers({ runner, offers }: { runner: RunnerView; offers: RoomOffer[] }) {
    const moveIn = useAction((r: RoomOffer) => api(`/api/crews/${r.crew.id}/hq/rooms/${r.id}/move-in`, 'POST', { runnerId: runner.id }), 'moved in.');
    const decline = useAction((r: RoomOffer) => api(`/api/crews/${r.crew.id}/hq/rooms/${r.id}/decline`, 'POST', { runnerId: runner.id }), 'room declined.');
    const busy = moveIn.isPending || decline.isPending;
    return (
        <ul className="space-y-2">
            {offers.map((r) => {
                return (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 cut-frame p-3 [--cut:6px] [--frame:var(--color-accent)]">
                        <div className="min-w-60 flex-1 text-sm">
                            <p>
                                {r.crew.name} offers {runner.handle} a room in their HQ: {r.room}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {`${r.place.label}: ${r.place.dtMonth} DT a month, ${r.place.dtGig} a gig, humanity ${signed(r.place.humanity)}. `}
                                <Eb amount={r.due} /> a month from their rent share, no rent of their own.
                            </p>
                        </div>
                        <div className="ml-auto flex gap-2">
                            <Button variant="outline" size="sm" disabled={busy} onClick={() => decline.mutate(r)}>
                                Decline
                            </Button>
                            <Button variant="accent" size="sm" disabled={busy} onClick={() => moveIn.mutate(r)}>
                                Move in
                            </Button>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
