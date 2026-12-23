import { useQuery } from '@tanstack/react-query';
import {
    bedroomsIn,
    MAX_ROOM_COUNT,
    MAX_TEMPLATE_ROOMS,
    PROPERTY_TAKERS,
    type PropertyTakers,
    type PropertyTemplateInput,
    propertyTemplateInput,
    type PropertyTemplateView,
    type RoomPurpose,
    spacesIn,
    type TemplateRoom,
} from '@shared/properties';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { useState } from 'react';
import { AdminTabs } from '@/components/admin-tabs';
import { ConfirmButton, Eb, FieldError, Loading, Say } from '@/components/common';
import { PageFrame } from '@/components/page-nav';
import { Cost, Note, optionsOf, Parking, patched, PURPOSES, TakeOut, Tick, Whole, without } from '@/components/property-fields';
import { InstallCostsCard } from '@/components/install-costs';
import { SalesCard } from '@/components/property-sales';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useUser } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { firstIssue } from '@/lib/utils';

const blank = (): PropertyTemplateInput => ({
    name: '',
    description: '',
    source: '',
    takers: 'both',
    open: false,
    listed: true,
    rent: 1000,
    price: null,
    dtMonth: 14,
    dtGig: 5,
    humanity: 0,
    rooms: [{ name: 'Bedroom', count: 1, purposes: ['bedroom'], beds: 1, note: '' }],
    parking: [],
});

const inputOf = ({ id: _id, builtIn: _builtIn, changed: _changed, ...input }: PropertyTemplateView): PropertyTemplateInput => input;

/**
 * Admins' properties: the kinds of place runners can live in and crews can make their HQ, with
 * their rooms, parking and costs. The board comes with the living table's and the HQ listings.
 */
export function PropertyTemplatesPage() {
    const me = useUser();
    const { data } = useQuery({ queryKey: ['properties', 'templates'], queryFn: () => api<PropertyTemplateView[]>('/api/properties/templates'), enabled: me.isAdmin });
    const [open, setOpen] = useState<string | null>(null);
    const reorder = useAction((ids: string[]) => api('/api/properties/templates/order', 'PUT', { ids }), 'order saved.');
    if (!me.isAdmin) return <Say>admins only.</Say>;

    const move = (i: number, by: number) => {
        const ids = data!.map((t) => t.id);
        [ids[i], ids[i + by]] = [ids[i + by], ids[i]];
        reorder.mutate(ids);
    };

    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : (
                <div className="space-y-5">
                <SalesCard />
                <InstallCostsCard />
                <Card className="space-y-3">
                    <CardTitle
                        help="the kinds of place there are, with their rooms, parking and costs. runners take one on their Lifestyle page and crews on their HQ's Property tab. a change here is for places taken from now on: the ones people have keep what they came with, and are changed where they are."
                        actions={
                            open === null && (
                                <Button size="sm" onClick={() => setOpen('new')}>
                                    Add a property
                                </Button>
                            )
                        }
                    >
                        Properties
                    </CardTitle>
                    {open === 'new' && (
                        <div className="cut-frame px-3 py-3 [--cut:6px]">
                            <TemplateForm value={blank()} onDone={() => setOpen(null)} />
                        </div>
                    )}
                    <ul className="space-y-2">
                        {data.map((t, i) => (
                            <li key={t.id} className="cut-frame space-y-3 px-3 py-2 [--cut:6px]">
                                <div className="flex items-center gap-2">
                                    <button type="button" className="min-w-0 flex-1 cursor-pointer text-left" onClick={() => setOpen(open === t.id ? null : t.id)} aria-expanded={open === t.id}>
                                        <span className="flex flex-wrap items-center gap-2 text-sm">
                                            {t.name}
                                            {!t.listed && <Badge>Unlisted</Badge>}
                                            {t.changed && <Badge>Changed</Badge>}
                                        </span>
                                        <Summary template={t} />
                                    </button>
                                    <Button variant="ghost" size="icon" disabled={i === 0 || reorder.isPending} title="Move up" aria-label={`Move ${t.name} up`} onClick={() => move(i, -1)}>
                                        <ArrowUp className="size-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" disabled={i === data.length - 1 || reorder.isPending} title="Move down" aria-label={`Move ${t.name} down`} onClick={() => move(i, 1)}>
                                        <ArrowDown className="size-4" />
                                    </Button>
                                </div>
                                {open === t.id && <TemplateForm key={JSON.stringify(t)} template={t} value={inputOf(t)} onDone={() => setOpen(null)} />}
                            </li>
                        ))}
                    </ul>
                </Card>
                </div>
            )}
        </PageFrame>
    );
}

/** What it costs and holds, in a line */
function Summary({ template: t }: { template: PropertyTemplateView }) {
    const beds = bedroomsIn(t.rooms);
    const spaces = spacesIn(t.parking);
    return (
        <span className="block text-xs text-muted-foreground">
            {t.rent !== null && (
                <>
                    <Eb amount={t.rent} /> a month ·{' '}
                </>
            )}
            {t.price !== null && (
                <>
                    <Eb amount={t.price} /> to buy ·{' '}
                </>
            )}
            {t.open && !beds ? 'bedrooms to be built' : `sleeps ${beds}`} · {spaces ? `parks ${spaces}` : 'no parking'} · {PROPERTY_TAKERS[t.takers].toLowerCase()}
        </span>
    );
}

/** Adding one, or changing, putting back or deleting one (`template`). */
function TemplateForm({ template, value, onDone }: { template?: PropertyTemplateView; value: PropertyTemplateInput; onDone: () => void }) {
    const [form, setForm] = useState(value);
    const [error, setError] = useState('');
    const set = (patch: Partial<PropertyTemplateInput>) => setForm((f) => ({ ...f, ...patch }));
    const changed = JSON.stringify(form) !== JSON.stringify(value);
    useUnsavedChanges(changed);
    const url = `/api/properties/templates${template ? `/${template.id}` : ''}`;
    const save = useAction((input: PropertyTemplateInput) => api(url, template ? 'PUT' : 'POST', input), template ? 'property saved.' : 'property added.', onDone);
    const reset = useAction(() => api(`${url}/reset`, 'POST'), 'back as it came.', onDone);
    const remove = useAction(() => api(url, 'DELETE'), 'property deleted.', onDone);
    const f = template?.id ?? 'new';
    const beds = bedroomsIn(form.rooms);

    return (
        <form
            className="space-y-5"
            onSubmit={(e) => {
                e.preventDefault();
                const result = propertyTemplateInput.safeParse(form);
                if (!result.success) return setError(firstIssue(result.error));
                setError('');
                save.mutate(result.data);
            }}
        >
            <div className="grid gap-3 md:grid-cols-2">
                <div>
                    <Label htmlFor={`name-${f}`}>Name</Label>
                    <Input id={`name-${f}`} value={form.name} maxLength={80} placeholder="e.g. Houseboat" onChange={(e) => set({ name: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={`source-${f}`}>Source</Label>
                    <Input id={`source-${f}`} value={form.source} maxLength={120} placeholder="e.g. CP:R p.379" onChange={(e) => set({ source: e.target.value })} />
                </div>
                <div className="md:col-span-2">
                    <Label htmlFor={`description-${f}`}>Description</Label>
                    <Textarea id={`description-${f}`} rows={3} value={form.description} maxLength={1500} onChange={(e) => set({ description: e.target.value })} />
                </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                <Cost id={`rent-${f}`} label="Rent a month" none="Can't be rented" value={form.rent} onChange={(rent) => set({ rent })} />
                <Cost id={`price-${f}`} label="Price to buy" none="Can't be bought" value={form.price} onChange={(price) => set({ price })} />
                <div>
                    <Label htmlFor={`takers-${f}`} help="a place with no bedrooms is for crews only.">
                        Who can take it
                    </Label>
                    <Select id={`takers-${f}`} value={form.takers} onChange={(takers) => set({ takers: takers as PropertyTakers })} options={optionsOf(PROPERTY_TAKERS)} />
                </div>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm sm:col-span-3">
                    <Tick checked={form.listed} onChange={(listed) => set({ listed })}>
                        Listed, so it can be taken
                    </Tick>
                    <Tick checked={form.open} onChange={(open) => set({ open })}>
                        Open building, any rooms can be built
                    </Tick>
                </div>
            </div>

            <section className="space-y-2">
                <h3 className={headingClass}>What living there gives</h3>
                <div className="grid gap-3 sm:grid-cols-3">
                    <Whole id={`dt-month-${f}`} label="DT a month" min={0} max={28} value={form.dtMonth} onChange={(dtMonth) => set({ dtMonth })} />
                    <Whole id={`dt-gig-${f}`} label="DT a gig" min={0} max={11} value={form.dtGig} onChange={(dtGig) => set({ dtGig })} />
                    <Whole id={`humanity-${f}`} label="Humanity a month" min={-1} max={7} value={form.humanity} onChange={(humanity) => set({ humanity })} />
                </div>
            </section>

            <Rooms id={f} rooms={form.rooms} beds={beds} onChange={(rooms) => set({ rooms })} />
            <Parking id={f} parking={form.parking} onChange={(parking) => set({ parking })} />

            {error && <FieldError>{error}</FieldError>}
            <div className="flex flex-wrap justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={onDone}>
                    Cancel
                </Button>
                {template?.changed && (
                    <ConfirmButton variant="outline" size="sm" label="Put it back" title={`Put ${template.name} back as it came?`} description="Your changes to it go: its text, costs, rooms and parking." disabled={reset.isPending} onConfirm={() => reset.mutate()} />
                )}
                {template && !template.builtIn && <ConfirmButton size="sm" label="Delete" title={`Delete ${template.name}?`} description="It can't be brought back." disabled={remove.isPending} onConfirm={() => remove.mutate()} />}
                <Button type="submit" size="sm" disabled={!changed || save.isPending}>
                    {template ? 'Save changes' : 'Add it'}
                </Button>
            </div>
        </form>
    );
}

/** Its rooms: what each is called and for, how many there are, and who sleeps there */
function Rooms({ id, rooms, beds, onChange }: { id: string; rooms: TemplateRoom[]; beds: number; onChange: (rooms: TemplateRoom[]) => void }) {
    const setPurposes = (i: number, purposes: RoomPurpose[]) => onChange(patched(rooms, i, { purposes, beds: purposes.includes('bedroom') ? Math.max(1, rooms[i].beds) : 0 }));
    return (
        <section className="space-y-3">
            <CardTitle
                help="a room can be for more than one thing, like a medbay that's also the workshop. an HQ improvement goes in a room that's for it. sleeps: how many people have their bedroom in each."
                actions={
                    <Button type="button" variant="outline" size="sm" disabled={rooms.length >= MAX_TEMPLATE_ROOMS} onClick={() => onChange([...rooms, { name: '', count: 1, purposes: [], beds: 0, note: '' }])}>
                        Add a room
                    </Button>
                }
            >
                Rooms, sleeping {beds}
            </CardTitle>
            {!rooms.length && <Say>no rooms.</Say>}
            <ul className="space-y-3">
                {rooms.map((r, i) => (
                    // Rows have nothing of their own to be told apart by: a count of them remakes the boxes when one goes
                    <li key={`${rooms.length}:${i}`} className="grid gap-2 border-t border-border pt-3 md:grid-cols-2">
                        <div>
                            <Label htmlFor={`room-name-${id}-${i}`}>Name</Label>
                            <Input id={`room-name-${id}-${i}`} value={r.name} maxLength={60} placeholder="e.g. Loft" onChange={(e) => onChange(patched(rooms, i, { name: e.target.value }))} />
                        </div>
                        <div>
                            <Label htmlFor={`room-for-${id}-${i}`}>What it's for</Label>
                            <TagInput id={`room-for-${id}-${i}`} options={PURPOSES} value={r.purposes} onChange={(keys) => setPurposes(i, keys as RoomPurpose[])} placeholder="e.g. Medbay" />
                        </div>
                        <div className="flex flex-wrap items-end gap-2 md:col-span-2">
                            <div className="w-28">
                                <Whole id={`room-count-${id}-${i}`} label="How many" min={1} max={MAX_ROOM_COUNT} value={r.count} onChange={(count) => onChange(patched(rooms, i, { count }))} />
                            </div>
                            {r.purposes.includes('bedroom') && (
                                <div className="w-28">
                                    <Whole id={`room-beds-${id}-${i}`} label="Sleeps" min={1} max={10} value={r.beds} onChange={(beds) => onChange(patched(rooms, i, { beds }))} />
                                </div>
                            )}
                            <Note id={`room-note-${id}-${i}`} value={r.note} placeholder="e.g. infinity pool and BBQ" onChange={(note) => onChange(patched(rooms, i, { note }))} />
                            <TakeOut label={`Take out ${r.name || 'the room'}`} onClick={() => onChange(without(rooms, i))} />
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}
