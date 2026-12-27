import type { AccessRule } from '@shared/access';
import type { FileOwner } from '@shared/files';
import {
    CONTAINER_KINDS,
    type ContainerInput,
    containerInput,
    type ContainerKind,
    kindKey,
    kindName,
    DEFAULT_ACCESS,
    type InventoryContainer,
    type InventoryRoom,
    type InventoryView,
    roomInput,
    roomLabel,
    usualKind,
} from '@shared/inventory';
import { canManageCrew } from '@shared/permissions';
import type { RoomPurpose } from '@shared/properties';
import type { CrewItem, CrewItemInput, CrewView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import {
    Archive,
    Backpack,
    Bath,
    BedDouble,
    Boxes,
    BriefcaseMedical,
    Car,
    Cpu,
    Crosshair,
    DoorOpen,
    Dumbbell,
    Hammer,
    HeartPulse,
    House,
    LampDesk,
    Lock,
    type LucideIcon,
    Mic,
    Package,
    Plus,
    Refrigerator,
    Rows3,
    Server,
    Shield,
    Shirt,
    Sofa,
    Trees,
    Tv,
    Utensils,
    Vault,
    Warehouse,
    WashingMachine,
    Wrench,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AccessEditor, accessSummary, type GrantNames } from '@/components/access-editor';
import { BalancedColumns } from '@/components/balanced-columns';
import { ConfirmDialog, FieldError, liveKey, Loading, Say } from '@/components/common';
import { InventoryHistory } from '@/components/inventory-history';
import { inventoryKey, inventoryUrl, ItemForm, ItemRow } from '@/components/inventory-items';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { type Catalog, itemKey, KINDS, useItemCatalog } from '@/lib/items';
import { cn, firstIssue } from '@/lib/utils';

/** Past this many different things a search box shows */
const SEARCH_FROM = 8;
/** How many lines a container shows until the rest are asked for */
const SHOWN = 10;

const GRANTS: GrantNames = [
    ['see', 'See'],
    ['store', 'Store'],
    ['take', 'Take'],
    ['manage', 'Manage'],
];

const ROOM_ICONS: Record<string, LucideIcon> = { main: House, garage: Warehouse, lockup: Lock, lounge: Sofa, medbay: HeartPulse, 'server-room': Server, studio: Mic, 'training-area': Dumbbell, workshop: Wrench, workstation: Cpu };
const PURPOSE_ICONS: Partial<Record<RoomPurpose, LucideIcon>> = { bedroom: BedDouble, living: Sofa, kitchen: Refrigerator, dining: Utensils, bathroom: Bath, laundry: WashingMachine, storage: Archive, office: LampDesk, entertainment: Tv, outdoor: Trees };
const roomIcon = (r: InventoryRoom): LucideIcon => {
    const purpose = r.purposes?.map((p) => PURPOSE_ICONS[p] ?? ROOM_ICONS[p]).find(Boolean);
    return purpose ?? ROOM_ICONS[r.key] ?? (r.kind === 'vehicle' ? Car : DoorOpen);
};

/** Rooms under the place they're in, as they come. Everything in no place is together: a crew's rooms, or a runner's vehicles */
function byPlace(rooms: InventoryRoom[]) {
    const groups: { key: string; name: string; rooms: InventoryRoom[] }[] = [];
    for (const r of rooms) {
        const key = r.place?.id ?? r.kind;
        const last = groups.at(-1);
        // Without places there's one list, with no names over it
        if (last && (last.key === key || (!r.place && !rooms[0].place))) last.rooms.push(r);
        else groups.push({ key, name: r.place?.name ?? (r.kind === 'vehicle' ? 'Vehicles' : 'With them'), rooms: [r] });
    }
    return groups;
}
const isGrouped = (rooms: InventoryRoom[]) => rooms.some((r) => r.place);
const KIND_ICONS: Record<ContainerKind, LucideIcon> = {
    shelves: Rows3,
    cabinet: Archive,
    drawers: Archive,
    locker: Lock,
    safe: Vault,
    crate: Package,
    'ammo-box': Boxes,
    'gun-rack': Crosshair,
    'armor-stand': Shield,
    workbench: Hammer,
    'tool-chest': Wrench,
    'medical-fridge': HeartPulse,
    'medicine-cabinet': BriefcaseMedical,
    fridge: Refrigerator,
    'server-rack': Server,
    desk: LampDesk,
    wardrobe: Shirt,
    bag: Backpack,
    trunk: Car,
    glovebox: Car,
    other: Package,
};

/** Where a kind of item comes in a container: weapons first, then the rest as KINDS has them */
const KIND_ORDER = Object.keys(KINDS);
const orderOf = (catalog: Catalog | null, item: CrewItem) => KIND_ORDER.indexOf(catalog?.byName.get(itemKey(item.name))?.kind ?? 'other');

const matches = (i: CrewItem, q: string) => itemKey(`${i.name} ${i.description}`).includes(q);
const roomUrl = (owner: FileOwner, key: string) => `${inventoryUrl(owner)}/rooms/${key.slice('room:'.length)}`;
const total = (items: CrewItem[] | null) => items?.reduce((n, i) => n + i.quantity, 0) ?? 0;

interface Place {
    owner: FileOwner;
    /** A crew's: for who can do what */
    crew: CrewView | null;
    view: InventoryView;
}

/**
 * What a crew or a runner keeps: rooms down the side, and the chosen one's containers, or every
 * room's. Each container says what the one looking can do with it; the rest aren't in the answer
 * at all (InventoryService). A runner's is their player's, with no permissions to set.
 */
export function Inventory({ owner, crew = null }: { owner: FileOwner; crew?: CrewView | null }) {
    const { data: view, isError, error } = useQuery({ queryKey: inventoryKey(owner), queryFn: () => api<InventoryView>(inventoryUrl(owner)), retry: false });
    const [params, setParams] = useSearchParams();
    const [search, setSearch] = useState('');
    const [doing, setDoing] = useState<'manage' | 'history' | null>(null);
    const pick = (key: string) =>
        setParams(
            (p) => {
                if (key) p.set('room', key);
                else p.delete('room');
                return p;
            },
            { replace: true },
        );

    if (isError) return <Say>{error.message}</Say>;
    if (!view) return <Loading>counting...</Loading>;

    const place: Place = { owner, crew, view };
    // A room that's gone, or that they aren't told about: all of them
    const room = view.rooms.find((r) => r.key === params.get('room'));
    const things = view.containers.reduce((n, c) => n + (c.items?.length ?? 0), 0);
    const q = itemKey(search);
    // Looking for something looks everywhere
    const sections = (room && !q ? [room] : view.rooms)
        .map((r) => ({ room: r, containers: view.containers.filter((c) => c.room === r.key && (!q || itemKey(c.name).includes(q) || c.items?.some((i) => matches(i, q)))) }))
        .filter((s) => s.containers.length || (room && !q));
    const several = view.rooms.length > 1 || !!crew;

    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[15rem_minmax(0,1fr)]">
            <Rooms place={place} current={q ? '' : (room?.key ?? '')} onPick={(key) => (setSearch(''), pick(key))}>
                <Button size="sm" variant="outline" onClick={() => setDoing('history')}>
                    History
                </Button>
                {view.canBuild && (
                    <Button size="sm" variant="outline" onClick={() => setDoing('manage')}>
                        Manage rooms
                    </Button>
                )}
            </Rooms>
            <div className="min-w-0 space-y-5">
                {things > SEARCH_FROM && <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search everything here" aria-label="Search everything here" className="sm:max-w-xs" />}

                {!sections.length && <Say>{q ? 'nothing like that here.' : view.canBuild ? 'nothing to keep things in yet. add shelves, a locker or a fridge under manage rooms.' : "nothing here you've been let into."}</Say>}
                {sections.map(({ room: r, containers }) => (
                    <section key={r.key} className="space-y-3" aria-label={roomLabel(r)}>
                        {several && <RoomHeading room={r} />}
                        {!containers.length && <Say>nothing in here.</Say>}
                        <BalancedColumns minWidth="100rem">
                            {containers.map((c) => (
                                <Container key={c.id} place={place} container={c} q={q} />
                            ))}
                        </BalancedColumns>
                    </section>
                ))}
            </div>

            <InventoryHistory owner={owner} open={doing === 'history'} onOpenChange={(o) => !o && setDoing(null)} />
            <ManageRooms place={place} open={doing === 'manage'} onOpenChange={(o) => !o && setDoing(null)} />
        </div>
    );
}

/** The rooms: a list down the side on a wide screen, a box to pick from on a narrow one, with `children`'s buttons under them. And who sets them up, for a crew's. */
function Rooms({ place: { crew, view }, current, onPick, children }: { place: Place; current: string; onPick: (key: string) => void; children: ReactNode }) {
    const count = (key: string) => view.containers.filter((c) => !key || c.room === key).reduce((n, c) => n + total(c.items), 0);
    const all = [{ key: '', name: 'Everywhere', icon: Boxes }, ...view.rooms.map((r) => ({ key: r.key, name: roomLabel(r), icon: roomIcon(r) }))].map((r) => ({ ...r, count: count(r.key) }));
    const grouped = isGrouped(view.rooms);
    const row = (key: string, name: string, Icon: LucideIcon) => (
        <li key={key}>
            <button
                type="button"
                aria-current={key === current ? 'true' : undefined}
                onClick={() => onPick(key)}
                className={cn('flex min-h-8 w-full cursor-pointer items-center gap-2 px-2 py-1 text-left outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]', key === current && 'bg-muted text-primary')}
            >
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 break-words">{name}</span>
                {count(key) > 0 && <span className="text-xs text-muted-foreground tabular-nums">{count(key).toLocaleString('en-GB')}</span>}
            </button>
        </li>
    );
    return (
        <div className="grid grid-cols-1 gap-3 sm:max-lg:grid-cols-2">
            <div className="lg:hidden">
                <Label htmlFor="inventory-room">Room</Label>
                <Select id="inventory-room" value={current} onChange={onPick} options={all.map((r) => ({ value: r.key, label: r.name, hint: r.count ? r.count.toLocaleString('en-GB') : undefined }))} />
            </div>
            <Card className="max-lg:hidden">
                <CardTitle help={crew ? undefined : "every place you can keep things in: your own, and where you live. at someone else's or an HQ that's your bedroom and the rooms everyone shares. only you see what's here, wherever it is. when you leave a place, what you had there goes to your bedroom."}>Rooms</CardTitle>
                <nav aria-label="Rooms">
                    <ul className="-mx-2 space-y-0.5">{row('', 'Everywhere', Boxes)}</ul>
                    {byPlace(view.rooms).map((g) => (
                        <section key={g.key} aria-label={grouped ? g.name : undefined}>
                            {grouped && <h3 className={cn('mt-3 mb-1 break-words', overlineClass)}>{g.name}</h3>}
                            <ul className="-mx-2 space-y-0.5">{g.rooms.map((r) => row(r.key, r.name, roomIcon(r)))}</ul>
                        </section>
                    ))}
                </nav>
                <div className="mt-4 grid gap-2">{children}</div>
            </Card>
            {crew && <SetUpBy crew={crew} />}
            <div className="flex justify-end gap-2 sm:col-span-full lg:hidden">{children}</div>
        </div>
    );
}

/** Who adds rooms and containers. Founders pick the other rank here. */
function SetUpBy({ crew }: { crew: CrewView }) {
    const me = useUser();
    const founder = crew.ranks[0];
    const setRank = useAction((rank: string | null) => api(`/api/crews/${crew.id}/inventory-rank`, 'PATCH', { rank }), 'saved who sets things up.');
    return (
        <div>
            <Label htmlFor="set-up-by" help="who adds rooms and containers. the same rank looks after the crew's vehicles and the lockup. what anyone can do with a container is up to its permissions.">
                Set up by
            </Label>
            {canManageCrew(me, crew) ? (
                <Select
                    id="set-up-by"
                    value={crew.inventoryRank ?? ''}
                    disabled={setRank.isPending}
                    onChange={(rank) => setRank.mutate(rank || null)}
                    options={[{ value: '', label: `${founder} only` }, ...crew.ranks.slice(1).map((r) => ({ value: r, label: `${founder} and ${r}` }))]}
                />
            ) : (
                <p>{crew.inventoryRank ? `${founder} and ${crew.inventoryRank}` : founder}</p>
            )}
        </div>
    );
}

function RoomHeading({ room }: { room: InventoryRoom }) {
    const Icon = roomIcon(room);
    return (
        <h2 className={cn('flex min-h-9 items-center gap-2 border-b border-border', headingClass)}>
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="min-w-0 break-words">{roomLabel(room)}</span>
        </h2>
    );
}

type Managing = { on: 'list' } | { on: 'room'; room?: InventoryRoom } | { on: 'container'; container?: InventoryContainer; room: string } | { on: 'access'; container: InventoryContainer };

/** Every room with the containers in it: adding, changing and removing both, one thing at a time in the same window. */
function ManageRooms({ place, open, onOpenChange }: { place: Place; open: boolean; onOpenChange: (open: boolean) => void }) {
    const [at, setAt] = useState<Managing>({ on: 'list' });
    const list = () => setAt({ on: 'list' });
    const title = at.on === 'list' ? 'Manage rooms' : at.on === 'access' ? `Permissions: ${at.container.name}` : at.on === 'room' ? (at.room ? `Rename ${at.room.name}` : 'Add a room') : at.container ? `Edit ${at.container.name}` : 'Add a container';
    return (
        <Dialog
            open={open}
            onOpenChange={(o) => {
                onOpenChange(o);
                list();
            }}
        >
            <DialogContent aria-describedby={undefined} className="max-w-xl">
                <DialogTitle>{title}</DialogTitle>
                {at.on === 'list' && <RoomList place={place} go={setAt} />}
                {at.on === 'room' && <RoomForm owner={place.owner} room={at.room} onDone={list} onBack={list} />}
                {at.on === 'container' && <ContainerForm place={place} container={at.container} room={at.room} onDone={list} onBack={list} />}
                {at.on === 'access' && place.crew && <AccessForm owner={place.owner} crew={place.crew} container={at.container} onDone={list} onBack={list} />}
            </DialogContent>
        </Dialog>
    );
}

function RoomList({ place: { owner, crew, view }, go }: { place: Place; go: (to: Managing) => void }) {
    const [removing, setRemoving] = useState<InventoryRoom | InventoryContainer | null>(null);
    const grouped = isGrouped(view.rooms);
    const removeRoom = useAction((key: string) => api(roomUrl(owner, key), 'DELETE'), 'room gone.');
    return (
        <div className="mt-4 space-y-4">
            {byPlace(view.rooms).map((g) => (
                <section key={g.key} aria-label={grouped ? g.name : undefined}>
                    {grouped && <h3 className={cn('mb-1 break-words', overlineClass)}>{g.name}</h3>}
                    <ul className="divide-y divide-border border-y border-border">
                        {g.rooms.map((r) => {
                            const Icon = roomIcon(r);
                            const containers = view.containers.filter((c) => c.room === r.key);
                            return (
                                <li key={r.key} className="py-2">
                                    <div className="flex min-h-9 items-center gap-2">
                                        <Icon className="size-4 shrink-0 text-accent" aria-hidden />
                                        <span className="min-w-0 flex-1 break-words">{r.name}</span>
                                        {view.canAddRooms && r.kind === 'room' && (
                                            <MoreMenu
                                                size="icon"
                                                label={`More for ${r.name}`}
                                                items={[
                                                    { key: 'rename', label: 'Rename', onSelect: () => go({ on: 'room', room: r }) },
                                                    { key: 'remove', label: 'Remove', danger: true, onSelect: () => setRemoving(r) },
                                                ]}
                                            />
                                        )}
                                        <Button size="sm" variant="outline" aria-label={`Add a container to ${roomLabel(r)}`} onClick={() => go({ on: 'container', room: r.key })}>
                                            <Plus /> <span className="sm:hidden">Add</span>
                                            <span className="max-sm:hidden">Container</span>
                                        </Button>
                                    </div>
                                    {containers.length > 0 && (
                                        <ul className="pl-6">
                                            {containers.map((c) => (
                                                <li key={c.id} className="flex min-h-8 items-center gap-2 text-sm">
                                                    <span className="min-w-0 flex-1 break-words text-muted-foreground">{c.name}</span>
                                                    {c.can.manage && (
                                                        <MoreMenu
                                                            size="icon"
                                                            label={`More for ${c.name}`}
                                                            items={[
                                                                crew && { key: 'access', label: 'Permissions', hint: 'who can see, store and take', onSelect: () => go({ on: 'access', container: c }) },
                                                                { key: 'edit', label: c.fixed ? 'Edit' : 'Edit or move', hint: c.fixed ? 'its name, kind and note' : 'its name, kind, room and note', onSelect: () => go({ on: 'container', container: c, room: c.room }) },
                                                                !c.fixed && { key: 'remove', label: 'Remove', danger: true, onSelect: () => setRemoving(c) },
                                                            ]}
                                                        />
                                                    )}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </li>
                            );
                        })}
                    </ul>
                </section>
            ))}
            {view.canAddRooms && (
                <div className="flex justify-end">
                    <Button onClick={() => go({ on: 'room' })}>
                        <Plus /> Add a room
                    </Button>
                </div>
            )}
            {removing && 'can' in removing ? (
                <RemoveContainer owner={owner} container={removing} open onOpenChange={() => setRemoving(null)} />
            ) : (
                <ConfirmDialog
                    open={!!removing}
                    onOpenChange={(o) => !o && setRemoving(null)}
                    title={`Remove ${removing?.name}?`}
                    description={`Its containers go to ${view.rooms.find((r) => r.kind === 'main')?.name ?? 'the main room'}, with what's in them.`}
                    onConfirm={() => removing && removeRoom.mutate(removing.key)}
                />
            )}
        </div>
    );
}

function RemoveContainer({ owner, container: c, open, onOpenChange }: { owner: FileOwner; container: InventoryContainer; open: boolean; onOpenChange: (open: boolean) => void }) {
    const remove = useAction(() => api(`${inventoryUrl(owner)}/containers/${c.id}`, 'DELETE'), 'container gone.');
    const held = total(c.items);
    return (
        <ConfirmDialog
            open={open}
            onOpenChange={onOpenChange}
            title={`Remove ${c.name}?`}
            description={held ? `It goes for good, with the ${held === 1 ? 'one thing' : `${held.toLocaleString('en-GB')} things`} in it. Move them somewhere else first to keep them.` : 'It goes for good. Nothing is in it.'}
            onConfirm={() => remove.mutate()}
        />
    );
}

/** A form's button, with the way back to the list when it was opened from there. */
function FormEnd({ onBack, children }: { onBack?: () => void; children: ReactNode }) {
    return (
        <div className="mt-6 flex justify-end gap-2">
            {onBack && (
                <Button type="button" variant="ghost" onClick={onBack}>
                    Back
                </Button>
            )}
            {children}
        </div>
    );
}

function RoomForm({ owner, room, onDone, onBack }: { owner: FileOwner; room?: InventoryRoom; onDone: () => void; onBack: () => void }) {
    const [name, setName] = useState(room?.name ?? '');
    const [error, setError] = useState('');
    const save = useAction((to: string) => (room ? api(roomUrl(owner, room.key), 'PATCH', { name: to }) : api(`${inventoryUrl(owner)}/rooms`, 'POST', { name: to })), room ? 'room renamed.' : 'room added.', onDone);
    return (
        <form
            className="mt-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const result = roomInput.safeParse({ name });
                if (!result.success) return setError(firstIssue(result.error));
                save.mutate(result.data.name);
            }}
        >
            <Label htmlFor="room-name">Name</Label>
            <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Roof" />
            {error && <FieldError>{error}</FieldError>}
            <FormEnd onBack={onBack}>
                <Button disabled={save.isPending || !name.trim()}>{room ? 'Rename room' : 'Add room'}</Button>
            </FormEnd>
        </form>
    );
}

/** The kind picker's "Custom". Kinds are saved trimmed, so none can be this */
const CUSTOM = ' custom';

/** A new container, or an old one's name, kind, room and note. Who can use a new one is set with it; an old one's has a window of its own. */
function ContainerForm({ place: { owner, crew, view }, container, room, onDone, onBack }: { place: Place; container?: InventoryContainer; room: string; onDone: () => void; onBack?: () => void }) {
    const usualIn = (key: string) => usualKind(view.rooms.find((r) => r.key === key) ?? { key });
    const [form, setForm] = useState<ContainerInput>(
        container ? { room: container.room, kind: container.kind, name: container.name, note: container.note } : { room, kind: usualIn(room), name: '', note: '', access: crew ? DEFAULT_ACCESS : undefined },
    );
    // The usual kinds, then any of their own used here, then one to type
    const kinds = useMemo(() => {
        const usual: string[] = Object.keys(CONTAINER_KINDS).filter((k) => k !== 'other');
        const own = [...new Set(view.containers.map((c) => c.kind))].filter((k) => !usual.includes(k)).sort((a, b) => kindName(a).localeCompare(kindName(b), 'en', { sensitivity: 'base' }));
        return [...usual, ...own].map((value) => ({ value, label: kindName(value) })).concat({ value: CUSTOM, label: 'Custom' });
    }, [view.containers]);
    // What they're typing, once they've picked Custom
    const [custom, setCustom] = useState<string | null>(null);
    const ownBox = useRef<HTMLInputElement>(null);
    const kind = custom ?? form.kind;
    const named = form.name.trim() || (kind.trim() ? kindName(kindKey(kind)) : 'Container');
    // Until a kind's been picked, it's what that room usually has
    const [picked, setPicked] = useState(!!container);
    const [error, setError] = useState('');
    const set = (patch: Partial<ContainerInput>) => setForm({ ...form, ...patch });
    const url = `${inventoryUrl(owner)}/containers`;
    const save = useAction((input: Partial<ContainerInput>) => (container ? api(`${url}/${container.id}`, 'PATCH', input) : api(url, 'POST', input)), container ? 'container saved.' : 'container added.', onDone);
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const result = containerInput.safeParse({ ...form, kind, name: container ? form.name : named });
                if (!result.success) return setError(firstIssue(result.error));
                const { room: to, ...rest } = result.data;
                // One whose room is gone shows in the main room: it's only put there if someone says so
                save.mutate(container && to === container.room ? rest : result.data);
            }}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="container-room" help={container?.fixed ? "it's part of the vehicle, so it stays there. it goes when the vehicle or its upgrade does." : undefined}>
                        Room
                    </Label>
                    <Select id="container-room" disabled={container?.fixed} value={form.room} onChange={(to) => set({ room: to, ...(!picked && { kind: usualIn(to) }) })} options={view.rooms.map((r) => ({ value: r.key, label: roomLabel(r) }))} />
                </div>
                <div>
                    <Label htmlFor="container-kind" help="pick one, or custom to name your own. the usual ones have their own icon.">
                        Kind
                    </Label>
                    <Select
                        id="container-kind"
                        value={custom === null ? form.kind : CUSTOM}
                        onChange={(to) => {
                            setPicked(true);
                            if (to === CUSTOM) return setCustom(custom ?? '');
                            setCustom(null);
                            set({ kind: to });
                        }}
                        options={kinds}
                        onClosed={() => {
                            if (custom === null || custom) return false;
                            requestAnimationFrame(() => ownBox.current?.focus());
                            return true;
                        }}
                    />
                    {custom !== null && (
                        <Input id="container-kind-own" aria-label="Custom kind" className="mt-2" ref={ownBox} value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={40} placeholder="e.g. Hollow book" />
                    )}
                </div>
            </div>
            <div>
                <Label htmlFor="container-name">Name</Label>
                <Input id="container-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} placeholder={container ? undefined : named} />
            </div>
            <div>
                <Label htmlFor="container-note">Note</Label>
                <Input id="container-note" value={form.note} onChange={(e) => set({ note: e.target.value })} maxLength={300} placeholder="Optional: where it is, what it's for" />
            </div>
            {!container && crew && <AccessEditor crew={crew} rules={form.access ?? []} onChange={(access) => set({ access })} names={GRANTS} />}
            {error && <FieldError>{error}</FieldError>}
            <FormEnd onBack={onBack}>
                <Button disabled={save.isPending || (!!container && !form.name.trim())}>{container ? 'Save' : 'Add container'}</Button>
            </FormEnd>
        </form>
    );
}

function AccessForm({ owner, crew, container, onDone, onBack }: { owner: FileOwner; crew: CrewView; container: InventoryContainer; onDone: () => void; onBack?: () => void }) {
    const [rules, setRules] = useState<AccessRule[]>(container.access ?? []);
    const save = useAction((access: AccessRule[]) => api(`${inventoryUrl(owner)}/containers/${container.id}`, 'PATCH', { access }), 'permissions saved.', onDone);
    return (
        <form
            className="mt-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                save.mutate(rules);
            }}
        >
            <AccessEditor crew={crew} rules={rules} onChange={setRules} names={GRANTS} />
            <FormEnd onBack={onBack}>
                <Button disabled={save.isPending}>Save permissions</Button>
            </FormEnd>
        </form>
    );
}

/** What someone who can't do everything with a container can do with it */
function limits({ see, store, take }: InventoryContainer['can']): string {
    if (!see) return "you can put things in, not see what's there.";
    if (!store && !take) return 'you can look, not touch.';
    if (!store) return 'you can take things out, not put them in.';
    return take ? '' : 'you can put things in, not take them out.';
}

/** One container: what it is, who can use it and what's in it. */
function Container({ place, container: c, q }: { place: Place; container: InventoryContainer; q: string }) {
    const { owner, crew, view } = place;
    const catalog = useItemCatalog();
    const [doing, setDoing] = useState<'edit' | 'access' | 'history' | 'remove' | 'store' | null>(null);
    const [all, setAll] = useState(false);
    // The form stays open and empties after each thing, for putting several in
    const [round, setRound] = useState(0);
    const store = useAction(
        (input: CrewItemInput) => api(`${inventoryUrl(owner)}/containers/${c.id}/items`, 'POST', input),
        `stored in ${c.name}.`,
        () => setRound((n) => n + 1),
    );
    const Icon = Object.hasOwn(KIND_ICONS, c.kind) ? KIND_ICONS[c.kind as ContainerKind] : Package;
    const items = useMemo(() => [...(c.items ?? [])].sort((a, b) => orderOf(catalog, a) - orderOf(catalog, b)), [c.items, catalog]);
    // One found by its own name shows all it has
    const found = q ? items.filter((i) => matches(i, q)) : items;
    const list = found.length ? found : items;
    const shown = all || q || list.length <= SHOWN + 2 ? list : list.slice(0, SHOWN);
    const limited = limits(c.can);

    return (
        <Card className="live-in space-y-3">
            <div>
                <CardTitle
                    className="text-sm"
                    actions={
                        <>
                            {(c.can.manage || c.can.see) && (
                                <MoreMenu
                                    size="icon"
                                    label={`More for ${c.name}`}
                                    items={[
                                        c.can.manage && crew && { key: 'access', label: 'Permissions', hint: 'who can see, store and take', onSelect: () => setDoing('access') },
                                        c.can.manage && { key: 'edit', label: c.fixed ? 'Edit' : 'Edit or move', hint: c.fixed ? 'its name, kind and note' : 'its name, kind, room and note', onSelect: () => setDoing('edit') },
                                        c.can.see && { key: 'history', label: 'History', hint: 'who stored and took what', onSelect: () => setDoing('history') },
                                        c.can.manage && !c.fixed && { key: 'remove', label: 'Remove', danger: true, onSelect: () => setDoing('remove') },
                                    ]}
                                />
                            )}
                            {c.can.store && (
                                <Button size="sm" variant="outline" aria-label={`Store something in ${c.name}`} onClick={() => setDoing('store')}>
                                    <Plus /> Store
                                </Button>
                            )}
                        </>
                    }
                >
                    <span className="flex items-center gap-2">
                        <Icon className="size-4 shrink-0" aria-hidden />
                        <span className="min-w-0 break-words">{c.name}</span>
                    </span>
                </CardTitle>
                {c.note && <p className="break-words text-muted-foreground">{c.note}</p>}
                {c.access && crew ? (
                    <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <Lock className="mt-0.5 size-3 shrink-0" aria-hidden />
                        <span className="sr-only">Permissions:</span>
                        <span className="min-w-0 break-words">{accessSummary(c.access, crew, GRANTS)}</span>
                    </p>
                ) : (
                    limited && <p className="text-xs text-muted-foreground">{limited}</p>
                )}
            </div>

            {c.items && !c.items.length && <p className="text-muted-foreground">empty.</p>}
            {shown.length > 0 && (
                <ul className="divide-y divide-border border-t border-border">
                    {shown.map((item) => (
                        <ItemRow key={liveKey(item.id, item)} owner={owner} view={view} containerId={c.id} can={c.can} item={item} catalog={catalog} />
                    ))}
                </ul>
            )}
            {shown.length < list.length && (
                <div className="flex justify-end">
                    <Button size="sm" variant="outline" onClick={() => setAll(true)}>
                        Show all {list.length}
                    </Button>
                </div>
            )}

            <Dialog open={doing === 'store'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Store in {c.name}</DialogTitle>
                    <ItemForm key={round} view={view} busy={store.isPending} action="Store it" back="Done" onSave={store.mutate} onBack={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <InventoryHistory owner={owner} container={c} open={doing === 'history'} onOpenChange={(o) => !o && setDoing(null)} />
            <Dialog open={doing === 'edit'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Edit {c.name}</DialogTitle>
                    <ContainerForm place={place} container={c} room={c.room} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            {crew && (
                <Dialog open={doing === 'access'} onOpenChange={(o) => !o && setDoing(null)}>
                    <DialogContent aria-describedby={undefined} className="max-w-xl">
                        <DialogTitle>Permissions: {c.name}</DialogTitle>
                        <AccessForm owner={owner} crew={crew} container={c} onDone={() => setDoing(null)} />
                    </DialogContent>
                </Dialog>
            )}
            <RemoveContainer owner={owner} container={c} open={doing === 'remove'} onOpenChange={(o) => !o && setDoing(null)} />
        </Card>
    );
}
