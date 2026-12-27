import type { Entry } from '@shared/compendium';
import { type BedroomView, FURNISHING_EFFECTS, type FurnishingView, hasBedroom, MAX_FURNISHING_COST, MAX_FURNISHING_NAME, MAX_FURNISHING_NOTE, MAX_FURNISHINGS } from '@shared/furnishings';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { BalancedColumns } from '@/components/balanced-columns';
import { ConfirmButton, Eb, FieldError, Loading, Say } from '@/components/common';
import { RentCard } from '@/components/home-rent';
import { PropertyCard } from '@/components/property';
import { Text } from '@/components/ref-text';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { RoomsCard } from '@/components/shared-rooms';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices, useRunner, useRunnerBank, useSharing } from '@/lib/api';
import { type PickedEntry, pathOf, useEntriesWhere } from '@/lib/entry-pick';

const useBedroom = (runnerId: string | undefined, on: boolean) => useQuery({ queryKey: ['runners', runnerId, 'bedroom'], queryFn: () => api<BedroomView>(`/api/runners/${runnerId}/bedroom`), enabled: !!runnerId && on, retry: false });

/** Where a runner lives: their places, the rent, the rooms they let, and (while they live somewhere with a bed) what they've furnished it with. Only their player and admins. */
export function RunnerBedroomPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const mine = !!runner && hasPrivatePages(runner);
    const bed = mine && hasBedroom(runner.downtime!.living);
    const { data: room } = useBedroom(runner?.id, bed);
    const { data: bank } = useRunnerBank(runner?.id, mine);
    const { data: sharing } = useSharing(runner?.id, mine);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!mine) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return (
        <RunnerPage runner={runner} label="HOME">
            {/* Keyed by runner, so what's typed for one never lands on another */}
            <BalancedColumns key={runner.id}>
                <PropertyCard key="property" id="property" holder={{ kind: 'runners', id: runner.id, name: runner.handle, runner }} />
                {bank?.rent && <RentCard key="rent" runner={runner} bank={bank} sharing={sharing} />}
                {sharing?.home && <RoomsCard key="rooms" runner={runner} sharing={sharing} />}
                {bed && (room ? <Bedroom key="furnishings" runner={runner} room={room} /> : <Loading key="furnishings">opening the door...</Loading>)}
            </BalancedColumns>
        </RunnerPage>
    );
}

function Bedroom({ runner, room }: { runner: RunnerView; room: BedroomView }) {
    const [adding, setAdding] = useState(false);
    const remove = useAction((f: FurnishingView) => api(`/api/runners/${runner.id}/bedroom/${f.id}`, 'DELETE'), 'taken out.');
    const full = room.furnishings.length >= MAX_FURNISHINGS;
    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help="furnish their own bedroom, and the rooms they share with whoever lives there. from the compendium's home gear, or anything else. mostly for the look of the place, but a Hidden Compartment or Fire Safe goes in their inventory, and soundproofing is noted. it's all theirs: moving house, it comes along and waits to be put in a room."
                actions={
                    <Button size="sm" disabled={full} title={full ? `${MAX_FURNISHINGS} at most.` : undefined} onClick={() => setAdding(true)}>
                        Furnish
                    </Button>
                }
            >
                Furnishings
            </CardTitle>
            {room.housemates.length > 0 && (
                <div>
                    <p className={overlineClass}>Living there too</p>
                    <p className="text-sm">
                        {room.housemates.map((h, i) => (
                            <span key={h.id}>
                                {i > 0 && ', '}
                                <Link to={`/runners/${h.slug}`} className="text-primary underline underline-offset-2">
                                    {h.handle}
                                </Link>
                            </span>
                        ))}
                    </p>
                </div>
            )}
            {room.furnishings.length ? (
                <ul className="space-y-3">
                    {room.furnishings.map((f) => (
                        <li key={f.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 border-t border-border pt-3">
                            <div className="min-w-48 flex-1 space-y-1 text-sm">
                                <p>
                                    {f.entry ? (
                                        <Link to={`/compendium/${f.entry}`} className="text-primary underline underline-offset-2">
                                            {f.name}
                                        </Link>
                                    ) : (
                                        <span className="text-primary">{f.name}</span>
                                    )}
                                    {f.cost > 0 && (
                                        <>
                                            {' '}
                                            · <Eb amount={f.cost} />
                                        </>
                                    )}
                                </p>
                                {f.effect && <p className="text-xs text-accent">{f.effect}</p>}
                                <RoomPick runner={runner} room={room} f={f} />
                                {f.note && <p className="text-xs text-muted-foreground">{f.note}</p>}
                            </div>
                            <div className="ml-auto flex gap-2">
                                {f.container && (
                                    <Button asChild variant="outline" size="sm">
                                        <Link to={`/runners/${runner.slug}/inventory`}>Open in inventory</Link>
                                    </Button>
                                )}
                                <ConfirmButton
                                    size="sm"
                                    label="Take out"
                                    title={`Take out the ${f.name}?`}
                                    description={f.container ? `its container goes from the inventory too. it has to be empty. nothing comes back for it.` : 'nothing comes back for it.'}
                                    disabled={remove.isPending}
                                    onConfirm={() => remove.mutate(f)}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>bare walls. furnish it.</Say>
            )}
            {room.spent > 0 && (
                <p className="text-xs text-muted-foreground">
                    all in: <Eb amount={room.spent} />
                </p>
            )}
            <Dialog open={adding} onOpenChange={setAdding}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {adding && <FurnishForm runner={runner} room={room} onDone={() => setAdding(false)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

const placeIn = (view: BedroomView, roomId: string) => {
    const r = view.rooms.find((x) => x.roomId === roomId);
    return { propertyId: r?.propertyId ?? null, roomId: r?.roomId ?? null };
};
/** The rooms they can furnish, saying whose place each is in when it's more than one */
const roomOptions = (view: BedroomView) => {
    const several = new Set(view.rooms.map((r) => r.propertyId)).size > 1;
    return [{ value: '', label: 'Not in a room yet' }, ...view.rooms.map((r) => ({ value: r.roomId, label: r.name, hint: several ? r.place : r.bedroom ? 'bedroom' : undefined }))];
};

/** Which room a furnishing is in, changed as it's picked */
function RoomPick({ runner, room, f }: { runner: RunnerView; room: BedroomView; f: FurnishingView }) {
    const move = useAction((roomId: string) => api(`/api/runners/${runner.id}/bedroom/${f.id}/room`, 'PUT', placeIn(room, roomId)), 'moved.');
    if (!room.rooms.length) return null;
    return <Select aria-label={`Room for the ${f.name}`} className="max-w-64" value={f.room?.roomId ?? ''} onChange={(id) => move.mutate(id)} disabled={move.isPending} options={roomOptions(room)} />;
}

const isHome = (e: Entry) => e.kind === 'gear' && e.category === 'Home';

/** Picking something for the bedroom: from the home gear by name (its price fills in), or anything typed. Paid from one of their accounts, or already. */
function FurnishForm({ runner, room, onDone }: { runner: RunnerView; room: BedroomView; onDone: () => void }) {
    const [where, setWhere] = useState(room.rooms.find((r) => r.bedroom)?.roomId ?? '');
    const gear = useEntriesWhere(isHome);
    const [name, setName] = useState('');
    const [picked, setPicked] = useState<PickedEntry | null>(null);
    const [cost, setCost] = useState('');
    const [note, setNote] = useState('');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const suggestions = useMemo<Suggestion[]>(() => (gear ?? []).map((g) => ({ value: g.entry.name, hint: g.price ? `${g.price.toLocaleString('en-GB')}eb${g.entry.unit ? ` ${g.entry.unit}` : ''}` : undefined, key: pathOf(g.entry) })), [gear]);
    const n = cost === '' ? 0 : Number(cost);
    const account = accounts.find((a) => a.id === accountId);
    const effect = picked && FURNISHING_EFFECTS[pathOf(picked.entry)];

    const pick = (g: PickedEntry | null) => {
        setPicked(g);
        if (g) setCost(String(g.price));
    };
    const save = useAction(() => api(`/api/runners/${runner.id}/bedroom`, 'POST', { entry: picked ? pathOf(picked.entry) : null, name: name.trim(), cost: n, note: note.trim(), accountId: accountId || null, ...placeIn(room, where) }), account && n > 0 ? 'furnished, and paid for.' : 'furnished.', onDone);
    const submit = () => {
        if (!name.trim()) return setError('Name it, or pick something from the list.');
        if (!Number.isInteger(n) || n < 0 || n > MAX_FURNISHING_COST) return setError('Give what it cost in whole eb.');
        if (account && account.balance < n) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid for.`);
        setError('');
        save.mutate();
    };

    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                submit();
            }}
        >
            <DialogTitle help="type three letters to find home gear in the compendium: its price fills in. anything else can be typed. pick an account to pay for it, or leave it as paid already.">Furnish {runner.handle}'s home</DialogTitle>
            <div>
                <Label htmlFor="furnish-name">What</Label>
                <WithSource source={{ to: '/compendium/gear?cat=Home', what: 'furnishings' }}>
                    <Combobox
                        id="furnish-name"
                        value={name}
                        onChange={(v) => {
                            setName(v);
                            pick(gear?.find((g) => g.entry.name.toLowerCase() === v.trim().toLowerCase()) ?? null);
                        }}
                        onPick={(s) => pick(gear?.find((g) => pathOf(g.entry) === s.key) ?? null)}
                        suggestions={suggestions}
                        maxLength={MAX_FURNISHING_NAME}
                        placeholder="e.g. Desirous Decoration"
                    />
                </WithSource>
            </div>
            {picked && (
                <div className="space-y-1 text-xs text-muted-foreground">
                    <p>
                        <Text>{picked.entry.text}</Text>
                    </p>
                    {effect && <p className="text-accent">{effect.container ? `goes in their inventory as a ${effect.container.name.toLowerCase()}.` : effect.effect}</p>}
                </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="furnish-cost">Cost</Label>
                    <Input id="furnish-cost" type="number" inputMode="numeric" min={0} max={MAX_FURNISHING_COST} value={cost} onChange={(e) => setCost(e.target.value)} after="eb" />
                </div>
                <div>
                    <Label htmlFor="furnish-from">Paid from</Label>
                    <Select id="furnish-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
                </div>
            </div>
            {room.rooms.length > 0 && (
                <div>
                    <Label htmlFor="furnish-room">Room</Label>
                    <Select id="furnish-room" value={where} onChange={setWhere} options={roomOptions(room)} />
                </div>
            )}
            <div>
                <Label htmlFor="furnish-note">Note</Label>
                <Textarea id="furnish-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_FURNISHING_NOTE} placeholder="e.g. Inside the sofa" />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Furnish
                </Button>
            </div>
        </form>
    );
}
