import { signed } from '@shared/downtime';
import { type LetRoomView, MAX_ROOM_NAME, type RentShareMode, type RunnerView, type SharingView } from '@shared/schemas';
import { useRef, useState } from 'react';
import { ConfirmButton, Eb, FieldError } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useChatCharacters } from '@/lib/api';
import { shareDues } from '@/lib/rent-shares';

const MODE_OPTIONS: { value: RentShareMode; label: string }[] = [
    { value: 'fixed', label: 'Fixed' },
    { value: 'percent', label: 'Percent' },
    { value: 'rest', label: 'Split the rest' },
];

/** "1,500eb a month", "25% of the rent", "an even part of the rest" */
function shareText(mode: RentShareMode, value: number | null) {
    if (mode === 'fixed') return `${(value ?? 0).toLocaleString('en-GB')}eb a month`;
    if (mode === 'percent') return `${value ?? 0}% of the rent`;
    return 'an even part of the rest';
}

/** "2 parking spaces", or whose they use */
function parkingText(r: LetRoomView) {
    if (r.parkingShared) return `${r.host.handle}'s parking, shared`;
    return r.parking ? `${r.parking} parking space${r.parking === 1 ? '' : 's'} of their own` : 'no parking';
}

const placeText = (p: LetRoomView['place']) => `${p.label}: ${p.dtMonth} DT a month, ${p.dtGig} a gig, humanity ${signed(p.humanity)}`;

/**
 * At the top of a runner's Property card, on their Home page: bedrooms other runners offer them, and questions about
 * the one they live in (a new share of the rent, or the host having moved). Each is answered here.
 */
export function SharingAsks({ runner, sharing }: { runner: RunnerView; sharing: SharingView }) {
    // What the notice says, set as each button is pressed
    const said = useRef('');
    const accept = useAction((r: LetRoomView) => api(`/api/rooms/${r.id}/accept`, 'POST', { runnerId: runner.id }), () => said.current);
    const leave = useAction((r: LetRoomView) => api(`/api/rooms/${r.id}/leave`, 'POST', { runnerId: runner.id }), () => said.current);
    const answer = (r: LetRoomView, yes: boolean) => {
        const offer = r.offeredTo?.id === runner.id;
        said.current = yes ? (offer ? 'moved in.' : r.ask ? 'new share taken.' : 'staying.') : offer ? 'room declined.' : 'moved out.';
        (yes ? accept : leave).mutate(r);
    };
    const busy = accept.isPending || leave.isPending;
    const room = sharing.room;
    const asks = [...sharing.offers, ...(room && (room.ask || room.moved) ? [room] : [])];
    if (!asks.length) return null;
    return (
        <ul className="space-y-2">
            {asks.map((r) => {
                const offer = r.offeredTo?.id === runner.id;
                return (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 cut-frame p-3 [--cut:6px] [--frame:var(--color-accent)]">
                        <div className="min-w-60 flex-1 text-sm">
                            {offer ? (
                                <p>
                                    {r.host.handle} offers {runner.handle} {r.name} at their place, for <Eb amount={r.part} /> a month of its rent.
                                </p>
                            ) : r.ask ? (
                                <p>
                                    {r.host.handle} wants {runner.handle}'s share of the rent to be <Eb amount={r.ask.part} /> a month, from <Eb amount={r.part} />.
                                </p>
                            ) : (
                                <p>
                                    {r.host.handle} moved, and {runner.handle}'s room comes with them: <Eb amount={r.part} /> a month.
                                </p>
                            )}
                            <p className="text-xs text-muted-foreground">{placeText(r.place)}. {parkingText(r)}</p>
                        </div>
                        <div className="ml-auto flex gap-2">
                            {offer ? (
                                <Button variant="outline" size="sm" disabled={busy} onClick={() => answer(r, false)}>
                                    Decline
                                </Button>
                            ) : (
                                <ConfirmButton size="sm" label="Move out" title={`Move ${runner.handle} out of ${r.name}?`} description={`they'll have nowhere set to live until you find a place or have them live rough. ${r.host.handle} is told.`} disabled={busy} onConfirm={() => answer(r, false)} />
                            )}
                            <Button variant="accent" size="sm" disabled={busy} onClick={() => answer(r, true)}>
                                {offer ? 'Move in' : r.ask ? 'Take it' : 'Stay'}
                            </Button>
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}

/**
 * The bedrooms a runner lets in their own place, on their Home page: theirs is
 * the first, the rest offered or let to other runners for a share of the rent. Only for a place
 * with more than one bedroom.
 */
export function RoomsCard({ runner, sharing }: { runner: RunnerView; sharing: SharingView }) {
    const home = sharing.home;
    const [editing, setEditing] = useState<LetRoomView | 'new' | null>(null);
    const said = useRef('');
    const remove = useAction((r: LetRoomView) => api(`/api/runners/${runner.id}/rooms/${r.id}`, 'DELETE'), () => said.current);
    if (!home) return null;
    const full = home.rooms.length >= home.bedrooms - 1;
    return (
        <Card className="space-y-3">
            <CardTitle
                private
                help={
                    home.owned
                        ? `let the spare bedrooms to other runners, for a set amount a month or nothing. ${runner.handle} owns the place, so it goes to them on the 1st. a room can come with parking: spaces of its own, or sharing everyone's. a new amount waits for the tenant to take it or move out. moving house asks who comes along.`
                        : `let the spare bedrooms to other runners, each for a share of the rent: a fixed amount, a percent, or an even part of what the others leave. a room can come with parking: spaces of its own, or sharing everyone's. ${runner.handle} pays the rest. each pays their own part when their month starts, as rent. a new share waits for the tenant to take it or move out. moving house asks who comes along.`
                }
                actions={
                    <Button size="sm" disabled={full} title={full ? 'every spare bedroom is let or offered.' : undefined} onClick={() => setEditing('new')}>
                        Offer a room
                    </Button>
                }
            >
                Rooms
            </CardTitle>
            <p className="text-sm">
                {home.label}: {home.bedrooms} bedrooms, {home.owned ? 'bought, so no rent of its own.' : <><Eb amount={home.rent} /> rent. {runner.handle} pays <Eb amount={home.part} />.</>}
            </p>
            <ul className="space-y-2">
                {home.rooms.map((r) => {
                    const who = r.tenant ?? r.offeredTo!;
                    return (
                        <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-border pt-2">
                            <div className="min-w-48 flex-1 text-sm">
                                <p>
                                    <span className="text-primary">{r.name}</span>: {who.handle}
                                    {!r.tenant && ', offered'}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {home.owned ? <>{r.part ? <><Eb amount={r.part} /> a month</> : 'no rent'}</> : <>{shareText(r.mode, r.value)}, <Eb amount={r.part} /> a month</>} · {parkingText(r)}
                                    {r.ask && `. asked to take ${shareText(r.ask.mode, r.ask.value)}`}
                                    {r.moved && '. moved with you, still to say they\'re staying'}
                                </p>
                            </div>
                            <div className="ml-auto flex gap-2">
                                <ConfirmButton
                                    size="sm"
                                    label={r.tenant ? 'Move out' : 'Take back'}
                                    title={r.tenant ? `Move ${who.handle} out of ${r.name}?` : `Take back the offer to ${who.handle}?`}
                                    description={r.tenant ? `they'll have nowhere set to live until their player picks somewhere. they're told.` : `${who.handle}'s player is told.`}
                                    disabled={remove.isPending}
                                    onConfirm={() => {
                                        said.current = r.tenant ? 'moved out.' : 'offer taken back.';
                                        remove.mutate(r);
                                    }}
                                />
                                <Button variant="outline" size="sm" onClick={() => setEditing(r)}>
                                    Change
                                </Button>
                            </div>
                        </li>
                    );
                })}
            </ul>
            {!home.rooms.length && <p className="text-xs text-muted-foreground">no rooms let. {home.bedrooms - 1} spare.</p>}
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {editing && <RoomForm runner={runner} home={home} room={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

/** Offering a room, or changing one's name and share, with its part worked out as you type. */
export function RoomForm({ runner, home, room, onDone }: { runner: RunnerView; home: NonNullable<SharingView['home']>; room: LetRoomView | null; onDone: () => void }) {
    const [who, setWho] = useState('');
    const [name, setName] = useState(room?.name ?? '');
    const [mode, setMode] = useState<RentShareMode>(home.owned ? 'fixed' : (room?.ask?.mode ?? room?.mode ?? 'fixed'));
    // In a place they own only a fixed amount means anything: nothing, until one's set
    const saved = room?.ask ?? room;
    const [value, setValue] = useState(String((home.owned && saved?.mode !== 'fixed' ? (room ? 0 : '') : saved?.value) ?? ''));
    const [parking, setParking] = useState(room?.parkingShared ? 'shared' : String(room?.parking ?? 0));
    const [error, setError] = useState('');
    const { data: others } = useChatCharacters('to');
    const taken = new Set([runner.id, ...home.rooms.map((r) => (r.tenant ?? r.offeredTo)!.id)]);
    const options = (others ?? []).filter((r) => !r.isNpc && !taken.has(r.id)).map((r) => ({ key: r.id, label: r.handle, handle: r.slug, kind: 'runner' }));
    const n = mode === 'rest' ? null : value === '' ? null : Number(value);
    // Its part, beside the rooms let (an offer counts as taken, to show what it would be)
    const lets = home.rooms.filter((r) => r.tenant && r.id !== room?.id).map((r) => ({ mode: r.mode, value: r.value }));
    const { dues, over: more } = shareDues(home.rent, [{ mode: 'rest', value: null }, ...lets, { mode, value: n }]);
    const over = more && !home.owned;
    const part = dues[dues.length - 1];
    const spaces = { parking: parking === 'shared' ? 0 : Number(parking), parkingShared: parking === 'shared' };
    // What other rooms' own spaces leave
    const free = Math.max(room?.parking ?? 0, home.spaces - home.rooms.filter((r) => r.id !== room?.id && !r.parkingShared).reduce((n, r) => n + r.parking, 0));
    const save = useAction(
        () =>
            room
                ? api(`/api/runners/${runner.id}/rooms/${room.id}`, 'PUT', { name: name.trim(), mode, value: n, ...spaces })
                : api(`/api/runners/${runner.id}/rooms`, 'POST', { runnerId: who, name: name.trim(), mode, value: n, ...spaces }),
        room?.tenant ? 'asked. they take it or move out.' : room ? 'room changed.' : 'offered. their player says yes or no.',
        onDone,
    );
    const submit = () => {
        if (!room && !who) return setError('Pick who the room is for.');
        if (room && !name.trim()) return setError('Name the room.');
        if (mode !== 'rest' && (n === null || !Number.isInteger(n) || n < 0 || (mode === 'percent' && n > 100))) return setError(mode === 'percent' ? 'Give a percent from 0 to 100.' : 'Give an amount in eb.');
        if (over) return setError("The fixed and percent shares come to more than the rent. Make this one smaller.");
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
            <DialogTitle help={room?.tenant ? `${room.tenant.handle} is asked to take the new share or move out. until they answer, the old one stands. a new name changes straight away.` : 'their player moves in or declines it on their Home page. they pay nothing until they move in.'}>
                {room ? `Change ${room.name}` : 'Offer a room'}
            </DialogTitle>
            {!room && (
                <div>
                    <Label htmlFor="room-who">For</Label>
                    <TagInput id="room-who" single options={options} value={who ? [who] : []} onChange={(keys) => setWho(keys[0] ?? '')} placeholder="Type a runner" />
                </div>
            )}
            <div>
                <Label htmlFor="room-name">Name</Label>
                <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_ROOM_NAME} placeholder={room ? undefined : 'e.g. Bedroom 2'} />
            </div>
            <div className={home.owned ? undefined : 'grid grid-cols-2 gap-3'}>
                {!home.owned && (
                    <div>
                        <Label htmlFor="room-mode">Share</Label>
                        <Select id="room-mode" value={mode} onChange={(m) => setMode(m as RentShareMode)} options={MODE_OPTIONS} />
                    </div>
                )}
                {mode !== 'rest' && (
                    <div>
                        <Label htmlFor="room-value">{home.owned ? 'Rent a month' : mode === 'percent' ? 'Percent' : 'Amount'}</Label>
                        <Input id="room-value" type="number" inputMode="numeric" min={0} max={mode === 'percent' ? 100 : home.owned ? undefined : home.rent} value={value} onChange={(e) => setValue(e.target.value)} after={mode === 'percent' ? '%' : 'eb'} />
                    </div>
                )}
            </div>
            {(home.spaces > 0 || !!room?.parking || !!room?.parkingShared) && (
                <div>
                    <Label htmlFor="room-parking" help={`spaces of their own are theirs alone, and ${runner.handle} can't use them. sharing lets them park in any space that's left.`}>
                        Parking
                    </Label>
                    <Select
                        id="room-parking"
                        value={parking}
                        onChange={setParking}
                        options={[{ value: '0', label: 'None' }, { value: 'shared', label: 'Shares the spaces', hint: `${home.spaces} there` }, ...Array.from({ length: free }, (_, i) => ({ value: String(i + 1), label: `${i + 1} of their own` }))]}
                    />
                </div>
            )}
            {!home.owned && (
                <p className="text-sm">
                    {over ? 'more than the rent.' : (
                        <>
                            <Eb amount={part} /> a month of the <Eb amount={home.rent} /> rent.
                        </>
                    )}
                </p>
            )}
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    {room ? (room.tenant ? 'Ask them' : 'Save changes') : 'Offer it'}
                </Button>
            </div>
        </form>
    );
}
