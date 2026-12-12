import { canKeepInventory, canManageCrew } from '@shared/permissions';
import { Link } from 'react-router';
import { type CrewItem, crewItemInput, type CrewItemInput, type CrewView, MAX_ITEM_QUANTITY } from '@shared/schemas';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Minus, Pencil, Plus, X } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ConfirmButton, FieldError, liveKey, Loading, Say } from '@/components/common';
import { MentionBox, MentionText } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, crewInventoryKey, useAction, useCrewInventory, useUser } from '@/lib/api';
import { type Catalog, itemFacts, itemKey, type ItemKind, KINDS, useItemCatalog } from '@/lib/items';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn, firstIssue } from '@/lib/utils';
import { useDraft } from '@/lib/unsaved';

/** Past this many things, a search box shows. */
const SEARCH_FROM = 8;

const kindOf = (catalog: Catalog | null, name: string): ItemKind | 'other' => catalog?.byName.get(itemKey(name))?.kind ?? 'other';

/**
 * What the crew keeps in its hideout, grouped by kind. The crew's players see it. Founders keep
 * it, and can pick one more rank to keep it with them. Names are free text; typing suggests
 * Cyberpunk RED's items, and what's already in the hideout first.
 */
export function CrewInventory({ crew }: { crew: CrewView }) {
    const me = useUser();
    const { data: items, isError } = useCrewInventory(crew.id);
    const catalog = useItemCatalog();
    const canKeep = canKeepInventory(me, crew);
    const [search, setSearch] = useState('');
    const [editing, setEditing] = useState<string | null>(null);

    const url = `/api/crews/${crew.id}/inventory`;
    // One more or one less: no notice, and only the inventory redraws
    const queryClient = useQueryClient();
    const count = useMutation({
        mutationFn: ({ id, by }: { id: string; by: number }) => api<CrewItem[]>(`${url}/${id}/count`, 'POST', { by }),
        onSuccess: (list) => queryClient.setQueryData(crewInventoryKey(crew.id), list),
        onError: (err) => toast.error(err.message),
    });
    const remove = useAction((item: CrewItem) => api(`${url}/${item.id}`, 'DELETE'), 'taken out of the hideout.');

    const groups = useMemo(() => {
        const q = itemKey(search);
        const shown = (items ?? []).filter((i) => !q || itemKey(`${i.name} ${i.description}`).includes(q));
        return (Object.keys(KINDS) as (ItemKind | 'other')[])
            .map((kind) => ({ kind, items: shown.filter((i) => kindOf(catalog, i.name) === kind) }))
            .filter((g) => g.items.length);
    }, [items, catalog, search]);

    return (
        <Card className="space-y-4">
            <CardTitle help="what the crew keeps at its hideout. only the crew's players can see it. founders keep it, and can let one more rank keep it with them." actions={<KeptBy crew={crew} />}>
                Hideout inventory
            </CardTitle>

            {canKeep && <AddItem crew={crew} url={url} items={items ?? []} />}

            {isError ? (
                <Say>couldn't open the hideout.</Say>
            ) : !items ? (
                <Loading>counting...</Loading>
            ) : !items.length ? (
                <Say>the hideout's empty.</Say>
            ) : (
                <div className="space-y-4">
                    {items.length > SEARCH_FROM && <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the hideout" aria-label="Search the hideout" className="max-w-xs" />}
                    {!groups.length && <Say>nothing like that in the hideout.</Say>}
                    {groups.map((g) => (
                        <section key={g.kind} className="space-y-2">
                            <h3 className={cn('border-t border-border pt-3', headingClass)}>{KINDS[g.kind].many}</h3>
                            <ul className="grid gap-x-6 gap-y-3 md:grid-cols-2">
                                {g.items.map((item) =>
                                    editing === item.id ? (
                                        <li key={item.id} className="md:col-span-2">
                                            <EditItem url={url} item={item} items={items} onDone={() => setEditing(null)} />
                                        </li>
                                    ) : (
                                        <ItemRow
                                            key={liveKey(item.id, item)}
                                            item={item}
                                            catalog={catalog}
                                            canKeep={canKeep}
                                            onCount={(by) => count.mutate({ id: item.id, by })}
                                            onEdit={() => setEditing(item.id)}
                                            onRemove={() => remove.mutate(item)}
                                        />
                                    ),
                                )}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </Card>
    );
}

/** Who keeps the inventory. Founders pick the other rank here. */
function KeptBy({ crew }: { crew: CrewView }) {
    const me = useUser();
    const founder = crew.ranks[0];
    const setRank = useAction((rank: string | null) => api(`/api/crews/${crew.id}/inventory-rank`, 'PATCH', { rank }), 'saved who keeps the hideout.');
    if (!canManageCrew(me, crew)) {
        return <p className="text-xs text-muted-foreground">kept by {crew.inventoryRank ? `${founder} and ${crew.inventoryRank}` : founder}</p>;
    }
    return (
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
            Kept by
            <Select
                className="w-48"
                value={crew.inventoryRank ?? ''}
                disabled={setRank.isPending}
                onChange={(rank) => setRank.mutate(rank || null)}
                options={[{ value: '', label: `${founder} only` }, ...crew.ranks.slice(1).map((r) => ({ value: r, label: `${founder} and ${r}` }))]}
            />
        </label>
    );
}

function ItemRow({ item, catalog, canKeep, onCount, onEdit, onRemove }: { item: CrewItem; catalog: Catalog | null; canKeep: boolean; onCount: (by: number) => void; onEdit: () => void; onRemove: () => void }) {
    const tz = useTimeZone();
    const known = catalog?.byName.get(itemKey(item.name));
    return (
        <li className="live-in flex items-start gap-3">
            <span className="w-12 shrink-0 pt-0.5 text-right font-display text-lg leading-none text-primary" title={`${item.quantity.toLocaleString('en-GB')} in the hideout`}>
                {item.quantity.toLocaleString('en-GB')}
                <span className="text-xs text-muted-foreground">×</span>
            </span>
            <div className="min-w-0 flex-1">
                <p className="break-words" title={known ? itemFacts(known, true) : undefined}>
                    {item.name}
                </p>
                {item.description && <MentionText text={item.description} className="text-muted-foreground" />}
                <p className="text-xs text-muted-foreground">{[item.by, formatDay(item.at, tz)].filter(Boolean).join(' · ')}</p>
            </div>
            {canKeep && (
                <span className="flex shrink-0 items-center">
                    <Button variant="ghost" size="icon" title="Take one out" aria-label={`Take one ${item.name} out`} disabled={item.quantity <= 1} onClick={() => onCount(-1)}>
                        <Minus />
                    </Button>
                    <Button variant="ghost" size="icon" title="Put one more in" aria-label={`Put one more ${item.name} in`} disabled={item.quantity >= MAX_ITEM_QUANTITY} onClick={() => onCount(1)}>
                        <Plus />
                    </Button>
                    <Button variant="ghost" size="icon" title="Edit" aria-label={`Edit ${item.name}`} onClick={onEdit}>
                        <Pencil />
                    </Button>
                    <ConfirmButton
                        size="icon"
                        label={
                            <>
                                <X aria-hidden />
                                <span className="sr-only">Take {item.name} out</span>
                            </>
                        }
                        title={`Take ${item.name} out?`}
                        description="All of them come out of the hideout's inventory."
                        onConfirm={onRemove}
                    />
                </span>
            )}
        </li>
    );
}

/** What the name box suggests: what's in the hideout, then the books' items. */
function useSuggestions(items: CrewItem[]): Suggestion[] {
    const catalog = useItemCatalog();
    return useMemo(() => {
        const stashed = [...new Map(items.map((i) => [itemKey(i.name), i.name])).values()];
        const have = new Set(stashed.map(itemKey));
        return [
            ...stashed.map((name) => ({ value: name, hint: 'in the hideout' })),
            ...(catalog?.items ?? []).filter((i) => !have.has(itemKey(i.name))).map((i) => ({ value: i.name, hint: itemFacts(i) })),
        ];
    }, [items, catalog]);
}

/** The item's kind, price and book, under the name box, when it's one from the books, and its compendium entry in a new tab. */
function Known({ name }: { name: string }) {
    const known = useItemCatalog()?.byName.get(itemKey(name));
    if (!known) return null;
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

/** Name, how many and a note. Shared by adding and editing. */
function ItemFields({
    idPrefix,
    name,
    quantity,
    description,
    onChange,
    suggestions,
}: {
    idPrefix: string;
    name: string;
    quantity: string;
    description: string;
    onChange: (patch: Partial<{ name: string; quantity: string; description: string }>) => void;
    suggestions: Suggestion[];
}) {
    return (
        <div className="space-y-2">
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                <div>
                    <Label htmlFor={`${idPrefix}-name`}>Item</Label>
                    <Combobox id={`${idPrefix}-name`} value={name} onChange={(name) => onChange({ name })} suggestions={suggestions} maxLength={80} placeholder="e.g. Heavy Pistol" />
                </div>
                <div>
                    <Label htmlFor={`${idPrefix}-quantity`}>How many</Label>
                    <Input id={`${idPrefix}-quantity`} type="number" min={1} max={MAX_ITEM_QUANTITY} value={quantity} onChange={(e) => onChange({ quantity: e.target.value })} />
                </div>
            </div>
            <Known name={name} />
            <div>
                <Label htmlFor={`${idPrefix}-description`}>Note</Label>
                <MentionBox
                    id={`${idPrefix}-description`}
                    rows={2}
                    value={description}
                    onChange={(description) => onChange({ description })}
                    maxLength={500}
                    placeholder="optional: whose it is, where it's stashed, mods"
                />
            </div>
        </div>
    );
}

/** The form's values as the API takes them, or what's wrong with them. */
function parse(name: string, quantity: string, description: string): { input: CrewItemInput } | { error: string } {
    const n = Number(quantity);
    if (!Number.isInteger(n) || n < 1) return { error: 'Enter a whole number, one or more.' };
    const result = crewItemInput.safeParse({ name, quantity: n, description });
    return result.success ? { input: result.data } : { error: firstIssue(result.error) };
}

function AddItem({ crew, url, items }: { crew: CrewView; url: string; items: CrewItem[] }) {
    const [name, setName] = useDraft('item-name', '');
    const [quantity, setQuantity] = useDraft('item-quantity', '1');
    const [description, setDescription] = useDraft('item-description', '');
    const [error, setError] = useState('');
    const suggestions = useSuggestions(items);
    const add = useAction(
        (input: CrewItemInput) => api(url, 'POST', input),
        `stashed at ${crew.name}'s hideout.`,
        () => {
            setName('');
            setQuantity('1');
            setDescription('');
        },
    );

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        const parsed = parse(name, quantity, description);
        if ('error' in parsed) return setError(parsed.error);
        add.mutate(parsed.input);
    };

    return (
        <form onSubmit={submit} className="space-y-2">
            <ItemFields
                idPrefix="item"
                name={name}
                quantity={quantity}
                description={description}
                suggestions={suggestions}
                onChange={(p) => {
                    if (p.name !== undefined) setName(p.name);
                    if (p.quantity !== undefined) setQuantity(p.quantity);
                    if (p.description !== undefined) setDescription(p.description);
                }}
            />
            {error && <FieldError>{error}</FieldError>}
            <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={add.isPending || !name.trim()}>
                    <Plus /> Stash it
                </Button>
            </div>
        </form>
    );
}

function EditItem({ url, item, items, onDone }: { url: string; item: CrewItem; items: CrewItem[]; onDone: () => void }) {
    const [form, setForm] = useState({ name: item.name, quantity: String(item.quantity), description: item.description });
    const [error, setError] = useState('');
    const suggestions = useSuggestions(items);
    const save = useAction((input: CrewItemInput) => api(`${url}/${item.id}`, 'PATCH', input), 'inventory updated.', onDone);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        const parsed = parse(form.name, form.quantity, form.description);
        if ('error' in parsed) return setError(parsed.error);
        save.mutate(parsed.input);
    };

    return (
        <form onSubmit={submit} className="cut-frame space-y-2 p-3 [--cut:8px] [--frame:var(--color-primary)]">
            <ItemFields idPrefix={`edit-${item.id}`} {...form} suggestions={suggestions} onChange={(p) => setForm({ ...form, ...p })} />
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
