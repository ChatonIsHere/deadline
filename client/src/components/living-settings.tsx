import { LIVING } from '@shared/downtime';
import { type LivingInput, livingInput, type RoomOffer, type RunnerView } from '@shared/schemas';
import { useState } from 'react';
import { LivingCard } from '@/components/living-card';
import { Eb, FieldError, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { SharingAsks } from '@/components/shared-rooms';
import { api, useAction, useRunnerHq, useSharing } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

/**
 * Where a runner lives and how, on their downtime page next to what it gives them. Always the
 * picker, with Undo and Save in the same place whether anything's changed or not, so nothing
 * moves when someone starts changing it. #living, for links.
 */
export function LivingSettings({ runner }: { runner: RunnerView }) {
    const d = runner.downtime;
    if (!d) return null;
    const saved: LivingInput = { living: d.living as LivingInput['living'], lifestyle: d.lifestyle as LivingInput['lifestyle'], customLiving: d.customLiving, crewHomeId: d.crewHomeId };
    // Starts again from what's saved whenever that changes (a save here, or elsewhere)
    return <LivingEditor key={JSON.stringify(saved)} runner={runner} saved={saved} />;
}

function LivingEditor({ runner, saved }: { runner: RunnerView; saved: LivingInput }) {
    const d = runner.downtime!;
    const [value, setValue] = useState(saved);
    const [error, setError] = useState('');
    const hq = useRunnerHq(runner.id).data;
    const homes = hq?.homes ?? [];
    const rooms = hq?.rooms ?? [];
    const offered = rooms.filter((r) => !r.resident);
    const sharing = useSharing(runner.id).data;
    const dirty = JSON.stringify(value) !== JSON.stringify(saved);
    useUnsavedChanges(dirty, 'the living changes');
    const save = useAction((input: LivingInput) => api(`/api/runners/${runner.id}/living`, 'PUT', input), 'living saved.');

    const submit = () => {
        const result = livingInput.safeParse(value);
        if (!result.success) return setError(firstIssue(result.error));
        setError('');
        save.mutate(result.data);
    };

    return (
        <LivingCard
            id="living"
            value={value}
            onChange={(patch) => setValue((v) => ({ ...v, ...(patch as Partial<LivingInput>) }))}
            homes={homes}
            rooms={rooms}
            shared={sharing?.room ?? null}
            rentPart={d.rentPart ?? null}
            saved={saved}
            offers={
                <>
                    {offered.length > 0 && <RoomOffers runner={runner} offers={offered} />}
                    {sharing && <SharingAsks runner={runner} sharing={sharing} />}
                </>
            }
            discount={d.discount}
            morale={d.morale}
            starting={d.starting}
        >
            {!saved.living && !saved.lifestyle && <Say>pick where they live and how to start getting DT.</Say>}
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button
                    variant="ghost"
                    disabled={!dirty}
                    onClick={() => {
                        setValue(saved);
                        setError('');
                    }}
                >
                    Undo
                </Button>
                <Button onClick={submit} disabled={!dirty || save.isPending}>
                    Save
                </Button>
            </div>
        </LivingCard>
    );
}

/**
 * HQ rooms a crew has offered this runner, at the top of their Living card: moving in makes the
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
                const place = LIVING.find((l) => l.key === r.living);
                return (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 cut-frame p-3 [--cut:6px] [--frame:var(--color-accent)]">
                        <div className="min-w-60 flex-1 text-sm">
                            <p>
                                {r.crew.name} offers {runner.handle} a room in their HQ: {r.room}
                            </p>
                            <p className="text-xs text-muted-foreground">
                                {place ? `${place.label}: ${place.dtMonth} DT a month, ${place.dtGig} a gig, humanity ${place.humanity >= 0 ? '+' : ''}${place.humanity}. ` : ''}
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
