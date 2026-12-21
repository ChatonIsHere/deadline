import type { Rights } from '@shared/access';
import type { FileOwner } from '@shared/files';
import { CONTAINER_KINDS, type InventoryPlace, type InventoryView, type ItemMove, usualKind } from '@shared/inventory';
import { type CrewItem, crewItemInput, type CrewItemInput, MAX_ITEM_QUANTITY } from '@shared/schemas';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Minus, Plus } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { ConfirmDialog, FieldError, Loading, Say } from '@/components/common';
import { MentionBox, MentionText } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, WithSource } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { type Catalog, type CatalogItem, itemFacts, itemKey, KINDS, useItemCatalog } from '@/lib/items';
import { formatDay, useTimeZone } from '@/lib/time';
import { firstIssue } from '@/lib/utils';

// What's in a container (components/inventory.tsx): its lines, and the forms for putting things in,
// changing them and moving them.

/** Keyed under the crew or runner, so the server's word on changes to it refreshes this */
export const inventoryKey = (o: FileOwner) => [o.kind, o.id, 'inventory'];
export const inventoryUrl = (o: FileOwner) => `/api/inventory/${o.kind}/${o.id}`;

const many = (n: number) => n.toLocaleString('en-GB');

/** So many of something, and what they can do with it: one more, one less, move it, change it, remove it. */
export function ItemRow({ owner, view, containerId, can, item, catalog }: { owner: FileOwner; view: InventoryView; containerId: string; can: Rights; item: CrewItem; catalog: Catalog | null }) {
    const tz = useTimeZone();
    const [doing, setDoing] = useState<'edit' | 'move' | 'remove' | null>(null);
    const known = catalog?.byName.get(itemKey(item.name));
    const url = `${inventoryUrl(owner)}/items/${item.id}`;
    // One more or one less: no notice, and only the inventory redraws
    const queryClient = useQueryClient();
    const count = useMutation({
        mutationFn: (by: number) => api<InventoryView>(`${url}/count`, 'POST', { by }),
        onSuccess: (next) => queryClient.setQueryData(inventoryKey(owner), next),
        onError: (err) => toast.error(err.message),
    });
    const save = useAction((input: CrewItemInput) => api(url, 'PATCH', input), 'inventory updated.', () => setDoing(null));
    const remove = useAction(() => api(url, 'DELETE'), 'taken out.');
    return (
        <li className="live-in flex items-start gap-3 py-2">
            <span className="min-w-8 shrink-0 pt-0.5 text-right font-display text-lg leading-none text-primary tabular-nums">
                {many(item.quantity)}
                <span className="text-xs text-muted-foreground">×</span>
            </span>
            <div className="min-w-0 flex-1">
                <p className="break-words" title={known ? itemFacts(known, true) : undefined}>
                    {item.name}
                </p>
                {item.description && <MentionText text={item.description} className="text-muted-foreground" />}
                <p className="text-xs text-muted-foreground">{[known && KINDS[known.kind].one, item.by, formatDay(item.at, tz)].filter(Boolean).join(' · ')}</p>
            </div>
            <span className="flex shrink-0 items-center">
                {can.take && (
                    <Button variant="ghost" size="icon" title="Take one out" aria-label={`Take one ${item.name} out`} disabled={item.quantity <= 1} onClick={() => count.mutate(-1)}>
                        <Minus />
                    </Button>
                )}
                {can.see && can.store && (
                    <Button variant="ghost" size="icon" title="Put one more in" aria-label={`Put one more ${item.name} in`} disabled={item.quantity >= MAX_ITEM_QUANTITY} onClick={() => count.mutate(1)}>
                        <Plus />
                    </Button>
                )}
                {can.take && (
                    <MoreMenu
                        size="icon"
                        label={`More for ${item.name}`}
                        items={[
                            { key: 'move', label: 'Move', hint: 'to another container', onSelect: () => setDoing('move') },
                            can.store && { key: 'edit', label: 'Edit', onSelect: () => setDoing('edit') },
                            { key: 'remove', label: 'Remove', hint: 'used up, sold or gone', danger: true, onSelect: () => setDoing('remove') },
                        ]}
                    />
                )}
            </span>
            <Dialog open={doing === 'edit'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Edit {item.name}</DialogTitle>
                    <ItemForm view={view} item={item} busy={save.isPending} action="Save" back="Cancel" onSave={save.mutate} onBack={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <Dialog open={doing === 'move'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle help={moveHelp(owner, view)}>Move {item.name}</DialogTitle>
                    <MoveForm owner={owner} from={containerId} item={item} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={doing === 'remove'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Remove ${item.name}?`}
                description={item.quantity === 1 ? 'It goes from the inventory for good.' : `All ${many(item.quantity)} go from the inventory for good.`}
                onConfirm={() => remove.mutate()}
            />
        </li>
    );
}

const moveHelp = (owner: FileOwner, view: InventoryView) =>
    [
        owner.kind === 'crews' ? 'to another container here, or one of your own runners in the crew.' : 'to another container here, or a crew they are in.',
        view.canBuild ? 'a room or vehicle with nowhere to put it gets a container when you move something there.' : "a room or vehicle that isn't listed has no container you can store in. whoever sets up the inventory can add one.",
        view.canBuild && owner.kind === 'crews' && 'in the same crew, the same people can use it as the one it came from.',
    ]
        .filter(Boolean)
        .join(' ');

function MoveForm({ owner, from, item, onDone }: { owner: FileOwner; from: string; item: CrewItem; onDone: () => void }) {
    const { data: places, isError, error } = useQuery({ queryKey: [...inventoryKey(owner), 'places'], queryFn: () => api<InventoryPlace[]>(`${inventoryUrl(owner)}/places`) });
    const [quantity, setQuantity] = useState(String(item.quantity));
    const [to, setTo] = useState('');
    const options = (places ?? []).flatMap((p) => [
        ...p.containers.filter((c) => c.id !== from).map((c) => ({ value: c.id, label: c.name, detail: `${p.name}, ${c.room}`, to: { owner: p.owner, container: c.id } })),
        // Everyone has a "main" room, so whose it is goes in the value
        ...p.rooms.map((r) => ({ value: `${p.owner.id}/${r.key}`, label: r.name, detail: `${p.name}, adds a container: ${CONTAINER_KINDS[usualKind(r.key)].toLowerCase()}`, to: { owner: p.owner, room: r.key } })),
    ]);
    const move = useAction((target: ItemMove['to']) => api(`${inventoryUrl(owner)}/items/${item.id}/move`, 'POST', { quantity: Number(quantity), to: target } satisfies ItemMove), 'moved.', onDone);
    const n = Number(quantity);
    const wrong = !Number.isInteger(n) || n < 1 || n > item.quantity;
    if (isError) return <Say>{error.message}</Say>;
    if (!places) return <Loading>looking for space...</Loading>;
    if (!options.length) return <Say>nowhere else to put it. it takes another container you can store in.</Say>;
    return (
        <form
            className="mt-4 space-y-4"
            onSubmit={(e: FormEvent) => {
                e.preventDefault();
                const target = options.find((o) => o.value === to);
                if (target && !wrong) move.mutate(target.to);
            }}
        >
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                <div>
                    <Label htmlFor="move-to">To</Label>
                    <Select id="move-to" value={to} onChange={setTo} placeholder="Pick where" options={options} />
                </div>
                <div>
                    <Label htmlFor="move-quantity">How many</Label>
                    <Input id="move-quantity" type="number" min={1} max={item.quantity} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                </div>
            </div>
            {wrong && <FieldError>{item.quantity === 1 ? "There's only one." : `Enter a whole number from 1 to ${many(item.quantity)}.`}</FieldError>}
            <div className="flex justify-end">
                <Button disabled={!to || wrong || move.isPending}>Move</Button>
            </div>
        </form>
    );
}

/** What the name box suggests: what's kept here already, then the books' items. */
function useSuggestions(view: InventoryView): Suggestion[] {
    const catalog = useItemCatalog();
    return useMemo(() => {
        const kept = [...new Map(view.containers.flatMap((c) => c.items ?? []).map((i) => [itemKey(i.name), i.name])).values()];
        const have = new Set(kept.map(itemKey));
        return [...kept.map((name) => ({ value: name, hint: 'in the inventory' })), ...(catalog?.items ?? []).filter((i) => !have.has(itemKey(i.name))).map((i) => ({ value: i.name, hint: itemFacts(i) }))];
    }, [view, catalog]);
}

function Known({ name }: { name: string }) {
    const known = useItemCatalog()?.byName.get(itemKey(name));
    return known ? <KnownItem known={known} /> : null;
}

/** An item's kind, price and book, under the name box, when it's one from the books, and its compendium entry in a new tab. */
export function KnownItem({ known }: { known: CatalogItem }) {
    return (
        <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{itemFacts(known, true)}</p>
            {known.entry && (
                <Button asChild variant="outline" size="sm" className="shrink-0">
                    <Link to={`/compendium/${known.entry.kind}/${known.entry.id}`} target="_blank">
                        Compendium
                    </Link>
                </Button>
            )}
        </div>
    );
}

/** Name, how many and a note: putting something in, or changing it. Names are free text; typing suggests Cyberpunk RED's items. */
export function ItemForm({ view, item, busy, action, back, onSave, onBack }: { view: InventoryView; item?: CrewItem; busy: boolean; action: string; back: string; onSave: (input: CrewItemInput) => void; onBack: () => void }) {
    const [form, setForm] = useState({ name: item?.name ?? '', quantity: String(item?.quantity ?? 1), description: item?.description ?? '' });
    const [error, setError] = useState('');
    const suggestions = useSuggestions(view);
    const set = (patch: Partial<typeof form>) => setForm({ ...form, ...patch });
    const id = `item-${item?.id ?? 'new'}`;
    const submit = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        const quantity = Number(form.quantity);
        if (!Number.isInteger(quantity) || quantity < 1) return setError('Enter a whole number, one or more.');
        const result = crewItemInput.safeParse({ ...form, quantity });
        if (!result.success) return setError(firstIssue(result.error));
        onSave(result.data);
    };
    return (
        <form onSubmit={submit} className="mt-4 space-y-4">
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                <div>
                    <Label htmlFor={`${id}-name`}>Item</Label>
                    <WithSource source={{ to: '/compendium', what: 'items' }}>
                        <Combobox id={`${id}-name`} value={form.name} onChange={(name) => set({ name })} suggestions={suggestions} maxLength={80} placeholder="e.g. Heavy Pistol" />
                    </WithSource>
                </div>
                <div>
                    <Label htmlFor={`${id}-quantity`}>How many</Label>
                    <Input id={`${id}-quantity`} type="number" min={1} max={MAX_ITEM_QUANTITY} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} />
                </div>
            </div>
            <Known name={form.name} />
            <div>
                <Label htmlFor={`${id}-note`}>Note</Label>
                <MentionBox id={`${id}-note`} rows={2} value={form.description} onChange={(description) => set({ description })} maxLength={500} placeholder="Optional: whose it is, mods, condition" />
            </div>
            {error && <FieldError>{error}</FieldError>}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onBack}>
                    {back}
                </Button>
                <Button type="submit" disabled={busy || !form.name.trim()}>
                    {action}
                </Button>
            </div>
        </form>
    );
}
