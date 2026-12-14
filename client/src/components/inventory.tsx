import type { AccessRule } from '@shared/access';
import type { FileOwner } from '@shared/files';
import {
    CONTAINER_KINDS,
    type ContainerInput,
    containerInput,
    type ContainerKind,
    DEFAULT_ACCESS,
    type InventoryContainer,
    type InventoryRoom,
    type InventoryView,
    MAIN_ROOM,
    roomInput,
    usualKind,
} from '@shared/inventory';
import { canManageCrew } from '@shared/permissions';
import type { CrewItem, CrewItemInput, CrewView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import {
    Archive,
    Backpack,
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
    Vault,
    Warehouse,
    Wrench,
} from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { AccessEditor, accessSummary, type GrantNames } from '@/components/access-editor';
import { BalancedColumns } from '@/components/balanced-columns';
import { ConfirmDialog, FieldError, liveKey, Loading, Say } from '@/components/common';
import { InventoryHistory } from '@/components/inventory-history';
import { inventoryKey, inventoryUrl, ItemForm, ItemRow } from '@/components/inventory-items';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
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
const roomIcon = (r: InventoryRoom) => ROOM_ICONS[r.key] ?? (r.kind === 'vehicle' ? Car : DoorOpen);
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
    const [adding, setAdding] = useState<'room' | 'container' | null>(null);
    const [history, setHistory] = useState(false);
    const pick = (key: string) =>
        setParams(
            (p) => {
                if (key) p.set('room', key);
                else p.delete('room');
                return p;
            },
            { replace: true },
        );
    const addRoom = useAction(
        (name: string) => api<InventoryView>(`${inventoryUrl(owner)}/rooms`, 'POST', { name }),
        'room added.',
        (v) => {
            setAdding(null);
            pick(v.rooms.filter((r) => r.kind === 'room').at(-1)?.key ?? '');
        },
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
        <div className={cn('grid grid-cols-1 items-start gap-5', several && 'lg:grid-cols-[15rem_minmax(0,1fr)]')}>
            {several && <Rooms place={place} current={q ? '' : (room?.key ?? '')} onPick={(key) => (setSearch(''), pick(key))} />}
            <div className="min-w-0 space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                    {things > SEARCH_FROM && <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search everything here" aria-label="Search everything here" className="min-w-48 flex-1 sm:max-w-xs" />}
                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => setHistory(true)}>
                            History
                        </Button>
                        {view.canBuild && view.canAddRooms && (
                            <Button size="sm" variant="outline" onClick={() => setAdding('room')}>
                                <Plus /> Add a room
                            </Button>
                        )}
                        {view.canBuild && (
                            <Button size="sm" onClick={() => setAdding('container')}>
                                <Plus /> Add a container
                            </Button>
                        )}
                    </div>
                </div>

                {!sections.length && <Say>{q ? 'nothing like that here.' : view.canBuild ? 'nothing to keep things in yet. add a container: shelves, a locker, a fridge.' : "nothing here you've been let into."}</Say>}
                {sections.map(({ room: r, containers }) => (
                    <section key={r.key} className="space-y-3" aria-label={r.name}>
                        {several && <RoomHeading owner={owner} room={r} canChange={view.canAddRooms && r.kind === 'room'} onGone={() => pick('')} />}
                        {!containers.length && <Say>nothing in here.</Say>}
                        <BalancedColumns minWidth="100rem">
                            {containers.map((c) => (
                                <Container key={c.id} place={place} container={c} q={q} />
                            ))}
                        </BalancedColumns>
                    </section>
                ))}
            </div>

            <InventoryHistory owner={owner} open={history} onOpenChange={setHistory} />
            <Dialog open={adding === 'room'} onOpenChange={(o) => !o && setAdding(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Add a room</DialogTitle>
                    <RoomForm busy={addRoom.isPending} action="Add room" onSave={addRoom.mutate} />
                </DialogContent>
            </Dialog>
            <Dialog open={adding === 'container'} onOpenChange={(o) => !o && setAdding(null)}>
                <DialogContent aria-describedby={undefined} className="max-w-xl">
                    <DialogTitle>Add a container</DialogTitle>
                    <ContainerForm place={place} room={room?.key ?? MAIN_ROOM} onDone={() => setAdding(null)} />
                </DialogContent>
            </Dialog>
        </div>
    );
}

/** The rooms: a list down the side on a wide screen, a box to pick from on a narrow one. And who sets them up, for a crew's. */
function Rooms({ place: { crew, view }, current, onPick }: { place: Place; current: string; onPick: (key: string) => void }) {
    const count = (key: string) => view.containers.filter((c) => !key || c.room === key).reduce((n, c) => n + total(c.items), 0);
    const all = [{ key: '', name: 'Everywhere', icon: Boxes }, ...view.rooms.map((r) => ({ key: r.key, name: r.name, icon: roomIcon(r) }))].map((r) => ({ ...r, count: count(r.key) }));
    return (
        <div className="grid grid-cols-1 gap-3 sm:max-lg:grid-cols-2">
            <div className="lg:hidden">
                <Label htmlFor="inventory-room">Room</Label>
                <Select id="inventory-room" value={current} onChange={onPick} options={all.map((r) => ({ value: r.key, label: r.name, hint: r.count ? r.count.toLocaleString('en-GB') : undefined }))} />
            </div>
            <Card className="max-lg:hidden">
                <CardTitle>Rooms</CardTitle>
                <nav aria-label="Rooms">
                    <ul className="-mx-2 space-y-0.5">
                        {all.map((r) => (
                            <li key={r.key}>
                                <button
                                    type="button"
                                    aria-current={r.key === current ? 'true' : undefined}
                                    onClick={() => onPick(r.key)}
                                    className={cn('flex min-h-8 w-full cursor-pointer items-center gap-2 px-2 py-1 text-left outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]', r.key === current && 'bg-muted text-primary')}
                                >
                                    <r.icon className="size-4 shrink-0" aria-hidden />
                                    <span className="min-w-0 flex-1 break-words">{r.name}</span>
                                    {r.count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{r.count.toLocaleString('en-GB')}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </nav>
            </Card>
            {crew && <SetUpBy crew={crew} />}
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

function RoomHeading({ owner, room, canChange, onGone }: { owner: FileOwner; room: InventoryRoom; canChange: boolean; onGone: () => void }) {
    const [doing, setDoing] = useState<'rename' | 'remove' | null>(null);
    const url = `${inventoryUrl(owner)}/rooms/${room.key.slice('room:'.length)}`;
    const rename = useAction(
        (name: string) => api(url, 'PATCH', { name }),
        'room renamed.',
        () => setDoing(null),
    );
    const remove = useAction(() => api(url, 'DELETE'), 'room gone.', onGone);
    const Icon = roomIcon(room);
    return (
        <div className="flex min-h-9 items-center gap-2 border-b border-border">
            <h2 className={cn('flex min-w-0 flex-1 items-center gap-2', headingClass)}>
                <Icon className="size-4 shrink-0" aria-hidden />
                <span className="min-w-0 break-words">{room.name}</span>
            </h2>
            {canChange && (
                <MoreMenu
                    size="icon"
                    label={`More for ${room.name}`}
                    items={[
                        { key: 'rename', label: 'Rename', onSelect: () => setDoing('rename') },
                        { key: 'remove', label: 'Remove', danger: true, onSelect: () => setDoing('remove') },
                    ]}
                />
            )}
            <Dialog open={doing === 'rename'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Rename {room.name}</DialogTitle>
                    <RoomForm name={room.name} busy={rename.isPending} action="Save" onSave={rename.mutate} />
                </DialogContent>
            </Dialog>
            <ConfirmDialog open={doing === 'remove'} onOpenChange={(o) => !o && setDoing(null)} title={`Remove ${room.name}?`} description="Its containers go to the main room, with what's in them." onConfirm={() => remove.mutate()} />
        </div>
    );
}

function RoomForm({ name: was = '', busy, action, onSave }: { name?: string; busy: boolean; action: string; onSave: (name: string) => void }) {
    const [name, setName] = useState(was);
    const [error, setError] = useState('');
    return (
        <form
            className="mt-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const result = roomInput.safeParse({ name });
                if (!result.success) return setError(firstIssue(result.error));
                onSave(result.data.name);
            }}
        >
            <Label htmlFor="room-name">Name</Label>
            <Input id="room-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="e.g. Roof" />
            {error && <FieldError>{error}</FieldError>}
            <div className="mt-6 flex justify-end">
                <Button disabled={busy || !name.trim()}>{action}</Button>
            </div>
        </form>
    );
}

/** A new container, or an old one's name, kind, room and note. Who can use a new one is set with it; an old one's has a window of its own. */
function ContainerForm({ place: { owner, crew, view }, container, room, onDone }: { place: Place; container?: InventoryContainer; room: string; onDone: () => void }) {
    const [form, setForm] = useState<ContainerInput>(
        container ? { room: container.room, kind: container.kind, name: container.name, note: container.note } : { room, kind: usualKind(room), name: '', note: '', access: crew ? DEFAULT_ACCESS : undefined },
    );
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
                const result = containerInput.safeParse({ ...form, name: form.name.trim() || (container ? '' : CONTAINER_KINDS[form.kind]) });
                if (!result.success) return setError(firstIssue(result.error));
                const { room: to, ...rest } = result.data;
                // One whose room is gone shows in the main room: it's only put there if someone says so
                save.mutate(container && to === container.room ? rest : result.data);
            }}
        >
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor="container-room">Room</Label>
                    <Select id="container-room" value={form.room} onChange={(to) => set({ room: to, ...(!picked && { kind: usualKind(to) }) })} options={view.rooms.map((r) => ({ value: r.key, label: r.name }))} />
                </div>
                <div>
                    <Label htmlFor="container-kind">Kind</Label>
                    <Select
                        id="container-kind"
                        value={form.kind}
                        onChange={(kind) => {
                            setPicked(true);
                            set({ kind: kind as ContainerKind });
                        }}
                        options={Object.entries(CONTAINER_KINDS).map(([value, label]) => ({ value, label }))}
                    />
                </div>
            </div>
            <div>
                <Label htmlFor="container-name">Name</Label>
                <Input id="container-name" value={form.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} placeholder={container ? undefined : CONTAINER_KINDS[form.kind]} />
            </div>
            <div>
                <Label htmlFor="container-note">Note</Label>
                <Input id="container-note" value={form.note} onChange={(e) => set({ note: e.target.value })} maxLength={300} placeholder="Optional: where it is, what it's for" />
            </div>
            {!container && crew && <AccessEditor crew={crew} rules={form.access ?? []} onChange={(access) => set({ access })} names={GRANTS} />}
            {error && <FieldError>{error}</FieldError>}
            <div className="flex justify-end">
                <Button disabled={save.isPending || (!!container && !form.name.trim())}>{container ? 'Save' : 'Add container'}</Button>
            </div>
        </form>
    );
}

function AccessForm({ owner, crew, container, onDone }: { owner: FileOwner; crew: CrewView; container: InventoryContainer; onDone: () => void }) {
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
            <div className="mt-6 flex justify-end">
                <Button disabled={save.isPending}>Save permissions</Button>
            </div>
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
    const remove = useAction(() => api(`${inventoryUrl(owner)}/containers/${c.id}`, 'DELETE'), 'container gone.');
    const Icon = KIND_ICONS[c.kind];
    const items = useMemo(() => [...(c.items ?? [])].sort((a, b) => orderOf(catalog, a) - orderOf(catalog, b)), [c.items, catalog]);
    // One found by its own name shows all it has
    const found = q ? items.filter((i) => matches(i, q)) : items;
    const list = found.length ? found : items;
    const shown = all || q || list.length <= SHOWN + 2 ? list : list.slice(0, SHOWN);
    const held = total(c.items);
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
                                        c.can.manage && { key: 'edit', label: 'Edit or move', hint: 'its name, kind, room and note', onSelect: () => setDoing('edit') },
                                        c.can.see && { key: 'history', label: 'History', hint: 'who stored and took what', onSelect: () => setDoing('history') },
                                        c.can.manage && { key: 'remove', label: 'Remove', danger: true, onSelect: () => setDoing('remove') },
                                    ]}
                                />
                            )}
                            {c.can.store && (
                                <Button size="sm" variant="outline" aria-label={`Store something in ${c.name}`} aria-expanded={doing === 'store'} onClick={() => setDoing(doing === 'store' ? null : 'store')}>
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

            {doing === 'store' && <ItemForm key={round} view={view} busy={store.isPending} action="Store it" onSave={store.mutate} onCancel={() => setDoing(null)} />}

            {c.items && !c.items.length && doing !== 'store' && <p className="text-muted-foreground">empty.</p>}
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
            <ConfirmDialog
                open={doing === 'remove'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Remove ${c.name}?`}
                description={held ? `It goes for good, with the ${held === 1 ? 'one thing' : `${held.toLocaleString('en-GB')} things`} in it. Move them somewhere else first to keep them.` : 'It goes for good. Nothing is in it.'}
                onConfirm={() => remove.mutate()}
            />
        </Card>
    );
}
