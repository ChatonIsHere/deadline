import { type ReactNode, useDeferredValue, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Plus, X } from 'lucide-react';
import { compendiumUrl, KIND_BY_ID, priceText } from '@shared/compendium';
import { type EntryData, HOMEBREW_KINDS, type HomebrewKind } from '@shared/compendium/homebrew';
import { filePath, type FileOwner } from '@shared/files';
import type { InventoryPlace } from '@shared/inventory';
import { CRAFT, craftOf } from '@shared/net';
import { useQuery } from '@tanstack/react-query';
import { beats, categoriesFor, checkRoll, type InventionDice, inventionBonus, jobBonus, lostDt, rollsLeft, commissionCost, jobCost, type Paying, refundable, categoryOf, categoryText, type CategoryKey, fabricationMaterials, halfwayDt, type InventionEvent, type InventionPricing, type InventionRef, type InventionShape, type InventionJob, type InventionView, hasBlueprint, inventionDt, type InventorRole, isOpen, jobHalfway, jobKindOf, lowestCategory, makeProblem, makerRole, MAX_BATCH, planJob, yieldsText, MAX_NOTE, MAX_REFS, nameOf, OFFER_TEXT, OFFERS, type Offer, pricingProblem, proposalFields, readContents, thingFields, valueText } from '@shared/inventions';
import { CHECK_DIE, signed } from '@shared/dice';
import { AdminTabs } from '@/components/admin-tabs';
import { Alert, Choice, ConfirmButton, Eb, FieldError, Help, Loading, Say } from '@/components/common';
import { EntryView, useKinds } from '@/components/compendium-entry';
import { EntryFieldInput } from '@/components/entry-field';
import { inventoryKey, inventoryUrl } from '@/components/inventory-items';
import { PageFrame } from '@/components/page-nav';
import { PictureField } from '@/components/picture-field';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices, useQuinnOn, useRunner, useUser } from '@/lib/api';
import { asEntry } from '@/lib/homebrew';
import { inventionUrl, statusOf, toValues, useCanInvent, useInvention, useInventions, type Values } from '@/lib/inventions';
import { formatDay, useTimeZone } from '@/lib/time';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

// Inventions: a runner's list, proposing one, one's own page (where it goes back and forth, is
// priced, taken, invented and known), and the admins' list of everyone's.

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const INVALIDATE = { invalidate: [['inventions']] };

/** Who's looking: its player, an admin, or both */
function useViewer(i: { runner: { ownerId: string | null } }) {
    const me = useUser();
    return { admin: me.isAdmin, theirs: i.runner.ownerId === me.id };
}

// ---- Lists

/** One in a list: its name, what it is, how it's getting on */
function InventionRow({ invention: i, runner }: { invention: InventionView; runner?: boolean }) {
    const me = useUser();
    const status = statusOf(i.status, me.isAdmin && i.runner.ownerId !== me.id, hasBlueprint(i));
    const progress = i.status === 'accepted' && i.pricing ? `${i.dtPut} of ${inventionDt(i.pricing)} DT` : null;
    return (
        <li className="cut-frame flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 [--cut:6px]">
            <div className="min-w-0 flex-1 basis-60 wrap-anywhere">
                <p className="font-display text-foreground">
                    <Link to={inventionUrl(i.id)} className="hover:text-primary">
                        {nameOf(i)}
                    </Link>
                </p>
                <p className="text-xs text-muted-foreground">
                    {runner && `${i.runner.handle} · `}
                    {i.upgrade ? 'Upgrade' : 'New item'} · {KIND_BY_ID[i.table].title}
                    {i.route === 'commission' ? ' · commissioned' : i.as ? ` · as a ${i.as}` : ''}
                    {i.pricing && ` · ${categoryText(i.pricing.category, i.upgrade)}`}
                </p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                    <Badge variant={status.variant}>{status.label}</Badge>
                    {progress && <Badge variant="muted">{progress}</Badge>}
                    {i.job && (
                        <Badge variant="default">
                            {i.job.kind === 'fit' ? 'Fitting' : 'Making'}: {i.job.dtPut} of {i.job.dt} DT
                        </Badge>
                    )}
                    {i.compendium && <Badge variant="success">In the compendium</Badge>}
                </div>
            </div>
            <Button asChild variant="outline" size="sm" className="ml-auto">
                <Link to={inventionUrl(i.id)}>Open</Link>
            </Button>
        </li>
    );
}

/** Open ones first (whoever's turn), then those being invented, then known, then the finished-with */
const ORDER = ['returned', 'priced', 'sent', 'accepted', 'known', 'declined', 'withdrawn'];
const byOrder = (a: InventionView, b: InventionView) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.updatedAt - a.updatedAt;

/** /runners/:id/inventions */
export function RunnerInventionsPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { data } = useInventions();
    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner)) return <Navigate to={`/runners/${runner.slug}`} replace />;
    const mine = (data?.inventions ?? []).filter((i) => i.runner.id === runner.id).sort(byOrder);
    return (
        <RunnerPage
            runner={runner}
            label="INVENTIONS"
            aside={
                runner.status !== 'dead' && (
                    <div className="flex items-center gap-2">
                        <Button asChild size="sm">
                            <Link to={`/runners/${runner.slug}/inventions/new`}>
                                <Plus aria-hidden /> Propose one
                            </Link>
                        </Button>
                        <Help end size="button">new items and upgrades, worked out with the admins. a Tech invents anything; a Medtech street drugs and a Netrunner cyberdecks, hardware and programs, once the crew's Medbay or Server Room is upgraded. anyone can commission an upgrade from an NPC Tech. once it's priced and taken, the runner puts in the DT, and its schematic goes in their files.</Help>
                    </div>
                )
            }
        >
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : mine.length ? (
                <ul className="space-y-3">
                    {mine.map((i) => (
                        <InventionRow key={i.id} invention={i} />
                    ))}
                </ul>
            ) : (
                <Say>nothing invented yet. propose something new, or an upgrade to something they have.</Say>
            )}
        </RunnerPage>
    );
}

/** /admin/inventions: what's waiting on an admin (longest first), then the rest by where they're at */
export function WaitingInventionsPage() {
    const me = useUser();
    const { data } = useInventions(me.isAdmin);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    const all = data?.inventions ?? [];
    const waiting = all.filter((i) => i.status === 'sent').sort((a, b) => (a.sentAt ?? 0) - (b.sentAt ?? 0));
    const groups: [string, InventionView[]][] = [
        ['Waiting on you', waiting],
        ['With players', all.filter((i) => i.status === 'returned' || i.status === 'priced')],
        ['Being invented', all.filter((i) => i.status === 'accepted')],
        ['Known', all.filter((i) => i.status === 'known')],
    ];
    return (
        <PageFrame nav={<AdminTabs />}>
            {!data ? (
                <Loading>pulling records...</Loading>
            ) : all.length ? (
                groups
                    .filter(([, list]) => list.length)
                    .map(([title, list]) => (
                        <section key={title} className="space-y-3">
                            <h2 className={headingClass}>{title}</h2>
                            <ul className="space-y-3">
                                {list.map((i) => (
                                    <InventionRow key={i.id} invention={i} runner />
                                ))}
                            </ul>
                        </section>
                    ))
            ) : (
                <Say>no inventions yet.</Say>
            )}
        </PageFrame>
    );
}

// ---- Proposing one

interface PricingDraft {
    category: CategoryKey;
    price: string;
    dose: string;
    cost1: string;
    installDv: string;
    npc: string;
    offer: Offer | '';
    batch: string;
    blueprint: boolean;
    blueprintCost: string;
}

interface Draft {
    shape: InventionShape;
    data: Values;
    proposal: Values;
    refs: InventionRef[];
    imageId: string | null;
    note: string;
    pricing: PricingDraft | null;
}

const toPricingDraft = (p: InventionPricing | null, upgrade: boolean): PricingDraft => ({
    category: p?.category ?? lowestCategory(upgrade),
    price: String(p?.price ?? categoryOf(lowestCategory(upgrade)).price),
    dose: p?.dose ? String(p.dose) : '',
    cost1: p?.cost1 ?? '',
    installDv: p?.installDv ? String(p.installDv) : '',
    npc: p?.npc ?? '',
    offer: p?.offer ?? '',
    batch: p?.batch ? String(p.batch) : '',
    blueprint: p?.blueprint ?? false,
    blueprintCost: p?.blueprintCost ? String(p.blueprintCost) : '',
});

const num = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null);
const fromPricingDraft = (p: PricingDraft): InventionPricing => ({
    category: p.category,
    price: num(p.price) ?? 0,
    dose: num(p.dose),
    cost1: p.cost1.trim() || null,
    installDv: num(p.installDv),
    npc: p.npc.trim() || null,
    offer: p.offer || null,
    batch: num(p.batch),
    blueprint: p.blueprint,
    // Only with the blueprint: a cost left typed in for one that isn't handed over goes
    blueprintCost: p.blueprint ? num(p.blueprintCost) : null,
});

const ROLE_HINTS: Record<InventorRole, string> = {
    Tech: 'with Invention Expertise. anything at all.',
    Medtech: 'with the Upgraded Medbay. street drugs.',
    Netrunner: 'with the Upgraded Server Room. cyberdecks, hardware and programs.',
};

/** /runners/:id/inventions/new */
export function NewInventionPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { data: can } = useCanInvent(runner?.id);
    const me = useUser();
    if (isError) return <Say>no such runner.</Say>;
    if (!runner || !can) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner)) return <Navigate to={`/runners/${runner.slug}`} replace />;
    // Admins can propose anything for anyone
    const roles = me.isAdmin
        ? (['Tech', 'Medtech', 'Netrunner'] as const).map((as) => ({
              as,
              tables: as === 'Tech' ? [...HOMEBREW_KINDS] : as === 'Medtech' ? ['drugs' as const] : (['programs', 'hardware'] as const).slice(),
          }))
        : can.can;
    return (
        <RunnerPage runner={runner} label="NEW INVENTION">
            <InventionEditor
                runner={{
                    id: runner.id,
                    slug: runner.slug,
                    handle: runner.handle,
                    ownerId: runner.ownerId,
                }}
                roles={roles}
            />
        </RunnerPage>
    );
}

/** What it is: an upgrade or a new item, who makes it, and its table. Only while it's new. */
function ShapePicker({ shape, roles, onChange }: { shape: InventionShape; roles: { as: InventorRole; tables: HomebrewKind[] }[]; onChange: (shape: InventionShape) => void }) {
    const tables = shape.route === 'commission' ? [...HOMEBREW_KINDS] : (roles.find((r) => r.as === shape.as)?.tables ?? []);
    const set = (patch: Partial<InventionShape>) => {
        const next = { ...shape, ...patch };
        // Only upgrades are commissioned, and a role only invents in its tables
        if (next.route === 'commission') next.upgrade = true;
        const allowed = next.route === 'commission' ? HOMEBREW_KINDS : (roles.find((r) => r.as === next.as)?.tables ?? []);
        if (!allowed.includes(next.table)) next.table = allowed[0] ?? next.table;
        onChange(next);
    };
    return (
        <div className="space-y-4 sm:col-span-2">
            {/* With no one to invent it, it's a commissioned upgrade or nothing */}
            {roles.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                    <Choice active={shape.upgrade} onClick={() => set({ upgrade: true })} title="An upgrade" hint="to an item. an item takes one upgrade, invented ones included." />
                    <Choice active={!shape.upgrade} onClick={() => set({ upgrade: false, ...(shape.route === 'commission' && { route: 'invent', as: roles[0].as }) })} title="A new item" hint="something that doesn't exist yet." />
                </div>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
                {roles.map((r) => (
                    <Choice key={r.as} active={shape.route === 'invent' && shape.as === r.as} onClick={() => set({ route: 'invent', as: r.as })} title={`Invent it as a ${r.as}`} hint={ROLE_HINTS[r.as]} />
                ))}
                {shape.upgrade && <Choice active={shape.route === 'commission'} onClick={() => set({ route: 'commission', as: null })} title="Commission it" hint="from an NPC Tech who knows how. no roll, no DT." />}
            </div>
            <div>
                <Label htmlFor="invention-table" help="where it'd go in the compendium. its fields follow from this.">
                    Table
                </Label>
                <Select
                    id="invention-table"
                    value={shape.table}
                    onChange={(v) => set({ table: v as HomebrewKind })}
                    options={tables.map((k) => ({
                        value: k,
                        label: KIND_BY_ID[k].title,
                    }))}
                />
            </div>
        </div>
    );
}

/** What it's compared with: items from the compendium (or anywhere), and why */
function RefsField({ refs, onChange, error }: { refs: InventionRef[]; onChange: (refs: InventionRef[]) => void; error?: string }) {
    const kinds = useKinds();
    const suggestions = useMemo(
        () =>
            kinds
                .filter((k) => (HOMEBREW_KINDS as readonly string[]).includes(k.kind))
                .flatMap((k) =>
                    k.entries.map((e): Suggestion => ({
                        value: e.name,
                        hint: [KIND_BY_ID[k.kind].one, priceText(e)].filter(Boolean).join(' · '),
                        key: compendiumUrl(k.kind, e.id),
                    })),
                ),
        [kinds],
    );
    const set = (at: number, patch: Partial<InventionRef>) => onChange(refs.map((r, i) => (i === at ? { ...r, ...patch } : r)));
    return (
        <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="ref-0" help="items of about the same power or price, and why. the admins price it against these.">
                Compared with
            </Label>
            {refs.map((r, at) => (
                <div key={at} className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto]">
                    <WithSource source={{ to: '/compendium', what: 'items' }}>
                        <Combobox id={`ref-${at}`} aria-label={`Item ${at + 1}`} value={r.name} maxLength={80} placeholder="e.g. Stun Gun" suggestions={suggestions} onChange={(name) => set(at, { name, link: null })} onPick={(s) => set(at, { name: s.value, link: s.key ?? null })} />
                    </WithSource>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Take out item ${at + 1}`} title="Take it out" className="sm:order-last" onClick={() => onChange(refs.filter((_, i) => i !== at))}>
                        <X aria-hidden />
                    </Button>
                    <Input aria-label={`Why item ${at + 1}`} className="col-span-2 sm:col-span-1" value={r.why} maxLength={200} placeholder="e.g. the same effect, but a whole gun" onChange={(e) => set(at, { why: e.target.value })} />
                </div>
            ))}
            {refs.length < MAX_REFS && (
                <Button type="button" variant="outline" size="sm" onClick={() => onChange([...refs, { name: '', link: null, why: '' }])}>
                    <Plus aria-hidden /> Add an item
                </Button>
            )}
            <FieldError>{error}</FieldError>
        </div>
    );
}

/** The admins' price: its category and what goes with it */
function PricingFields({ shape, value, onChange }: { shape: InventionShape; value: PricingDraft; onChange: (p: PricingDraft) => void }) {
    const set = (patch: Partial<PricingDraft>) => onChange({ ...value, ...patch });
    const pricing = fromPricingDraft(value);
    const problem = pricingProblem(shape, pricing);
    const drug = shape.table === 'drugs' && !shape.upgrade;
    const cat = categoryOf(value.category);
    return (
        <fieldset className="grid gap-4 border-t border-border pt-4 sm:col-span-2 sm:grid-cols-2">
            <legend className={cn(headingClass, 'float-left mb-1 sm:col-span-2')}>Price</legend>
            <div>
                <Label htmlFor="price-category" help={shape.upgrade ? "the Thermometer's heat in brackets. an upgrade can be Premium (the DLC), anything else is Expensive at the lowest." : 'Expensive at the lowest. it sets the DV and time to invent it.'}>
                    Category
                </Label>
                <Select
                    id="price-category"
                    value={value.category}
                    onChange={(v) =>
                        set({
                            category: v as CategoryKey,
                            price: String(categoryOf(v as CategoryKey).price),
                        })
                    }
                    options={categoriesFor(shape.upgrade).map((c) => ({
                        value: c.key,
                        label: categoryText(c.key, shape.upgrade),
                    }))}
                />
            </div>
            <div>
                <Label htmlFor="price-eb" help={shape.upgrade ? "Cost #2: materials to fit it, on top of the item's own cost. the category's price unless it should differ (the DLC halves it for one that takes two to work)." : drug ? "the invention's own worth, for the time to invent it. the category's price unless it's Super Luxury." : "what one sells for. the category's price unless it should differ."}>
                    {shape.upgrade ? 'Cost #2' : drug ? 'Worth' : 'Price'}
                </Label>
                <Input id="price-eb" type="number" min={1} value={value.price} onChange={(e) => set({ price: e.target.value })} />
            </div>
            {drug && (
                <div>
                    <Label htmlFor="price-dose" help="what a dose sells for, like the street drugs it's compared with.">
                        A dose
                    </Label>
                    <Input id="price-dose" type="number" min={1} value={value.dose} placeholder="e.g. 50" onChange={(e) => set({ dose: e.target.value })} />
                </div>
            )}
            {drug && (
                <div>
                    <Label htmlFor="price-batch" help="doses from one batch: each batch is one roll, with the time and materials of the dose's price category.">
                        Doses a batch
                    </Label>
                    <Input id="price-batch" type="number" min={1} max={100} value={value.batch} placeholder="e.g. 3" onChange={(e) => set({ batch: e.target.value })} />
                </div>
            )}
            {shape.upgrade && (
                <>
                    <div>
                        <Label htmlFor="price-cost1" help="materials to fit it. the item's own cost, or the dearer of two it joins.">
                            Cost #1
                        </Label>
                        <Input id="price-cost1" value={value.cost1} maxLength={120} placeholder="The item's cost" onChange={(e) => set({ cost1: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="price-dv" help="the DV to fit it. leave it empty for the DV of the item's price category.">
                            DV to fit it
                        </Label>
                        <Input id="price-dv" type="number" min={1} max={40} value={value.installDv} placeholder="The item's" onChange={(e) => set({ installDv: e.target.value })} />
                    </div>
                </>
            )}
            {shape.route === 'commission' && (
                <>
                    <div>
                        <Label htmlFor="price-npc">NPC Tech</Label>
                        <Input id="price-npc" value={value.npc} maxLength={80} placeholder="e.g. Never Naughty Nedd" onChange={(e) => set({ npc: e.target.value })} />
                    </div>
                    <div>
                        <Label htmlFor="price-offer">How they sell it</Label>
                        <Select
                            id="price-offer"
                            value={value.offer}
                            onChange={(v) => set({ offer: v as Offer })}
                            options={[
                                ...(value.offer ? [] : [{ value: '', label: 'Pick one' }]),
                                ...OFFERS.map((o) => ({
                                    value: o,
                                    label: OFFER_TEXT[o],
                                })),
                            ]}
                        />
                    </div>
                    <div>
                        <Label htmlFor="price-blueprint" help="handed over, its schematic goes in the runner's files and they can fit it again. not, they have the one they bought and nothing more.">
                            Blueprint
                        </Label>
                        <Select
                            id="price-blueprint"
                            value={value.blueprint ? 'yes' : 'no'}
                            onChange={(v) => set({ blueprint: v === 'yes' })}
                            options={[
                                { value: 'no', label: 'Not handed over' },
                                { value: 'yes', label: 'Handed over' },
                            ]}
                        />
                    </div>
                    {value.blueprint && (
                        <div>
                            <Label htmlFor="price-blueprint-cost" help="what the NPC Tech wants for it on top. leave it empty if it comes with the upgrade.">
                                For the blueprint
                            </Label>
                            <Input id="price-blueprint-cost" type="number" min={1} value={value.blueprintCost} placeholder="Nothing more" onChange={(e) => set({ blueprintCost: e.target.value })} />
                        </div>
                    )}
                </>
            )}
            <p className="text-xs text-muted-foreground sm:col-span-2">
                {shape.route === 'invent' && `Inventing: DV${cat.dv}, ${inventionDt(pricing)} DT. `}
                {!shape.upgrade && !drug && `Making one: ${eb(fabricationMaterials(pricing))} of materials.`}
            </p>
            {problem && <FieldError className="sm:col-span-2">{problem}</FieldError>}
        </fieldset>
    );
}

/**
 * The form: what it is (new ones only), its entry's fields, the proposal around them, what it's
 * compared with, a sketch, and a note. Its player sends it; an admin sends it back, prices it,
 * turns it down, or saves a change to one that's been taken.
 */
function InventionEditor({ runner, roles = [], invention }: { runner: InventionView['runner']; roles?: { as: InventorRole; tables: HomebrewKind[] }[]; invention?: InventionView }) {
    const me = useUser();
    const navigate = useNavigate();
    const [initial] = useState<Draft>(() => {
        const shape: InventionShape =
            invention ??
            (roles[0]
                ? {
                      route: 'invent',
                      as: roles[0].as,
                      upgrade: true,
                      table: roles[0].tables[0],
                  }
                : {
                      route: 'commission',
                      as: null,
                      upgrade: true,
                      table: 'gear',
                  });
        return {
            shape,
            data: toValues(thingFields(shape.table), invention?.data ?? {}),
            proposal: toValues(proposalFields(shape), invention?.proposal ?? {}),
            refs: invention?.refs ?? [{ name: '', link: null, why: '' }],
            imageId: invention?.imageId ?? null,
            note: '',
            pricing: invention && me.isAdmin ? toPricingDraft(invention.pricing, shape.upgrade) : null,
        };
    });
    const [draft, setDraft] = useDraft(invention ? `invention-${invention.id}-${invention.version}` : 'invention', initial);
    const [tried, setTried] = useState(false);
    const [declining, setDeclining] = useState(false);
    const { shape } = draft;
    const fields = thingFields(shape.table);
    const pFields = proposalFields(shape);
    const raw = {
        data: draft.data,
        proposal: draft.proposal,
        refs: draft.refs.filter((r) => r.name.trim() || r.why.trim()),
        imageId: draft.imageId,
    };
    const { errors } = readContents(shape, raw);
    const dirty = JSON.stringify({ ...draft, note: '' }) !== JSON.stringify({ ...initial, note: '' });
    useUnsavedChanges(dirty || !!draft.note);
    const set = (part: 'data' | 'proposal', key: string, value: string | boolean) => setDraft((d) => ({ ...d, [part]: { ...d[part], [key]: value } }));
    // A new table's fields: what both have stays (its name, what it does)
    const setShape = (next: InventionShape) =>
        setDraft((d) => ({
            ...d,
            shape: next,
            data: { ...toValues(thingFields(next.table), {}), ...d.data },
            proposal: { ...toValues(proposalFields(next), {}), ...d.proposal },
        }));

    const status = invention?.status;
    const theirs = !!invention && runner.ownerId === me.id;
    const pricing = draft.pricing && fromPricingDraft(draft.pricing);
    const priceProblem = pricing && pricingProblem(shape, pricing);

    const body = (action: string) => ({
        ...raw,
        version: invention?.version,
        note: draft.note.trim(),
        action,
        pricing: action === 'price' || (action === 'save' && invention?.pricing) ? pricing : null,
    });
    const create = useAction(
        () =>
            api<InventionView>('/api/inventions', 'POST', {
                runnerId: runner.id,
                shape,
                ...raw,
                note: draft.note.trim(),
            }),
        'sent to the admins.',
        (made) => navigate(inventionUrl(made.id)),
        INVALIDATE,
    );
    const said: Record<string, string> = {
        send: 'sent to the admins.',
        save: 'saved.',
        return: 'sent back to its player.',
        price: 'priced. its player takes it or sends it back.',
    };
    const edit = useAction(
        (action: string) => api<InventionView>(`/api/inventions/${invention!.id}`, 'PUT', body(action)),
        (made) => said[made.status === 'sent' ? 'send' : made.status === 'returned' ? 'return' : made.status === 'priced' && status !== 'priced' ? 'price' : 'save'],
        undefined,
        INVALIDATE,
    );
    const busy = create.isPending || edit.isPending;
    const submit = (action: string) => {
        setTried(true);
        const [first] = Object.keys(errors);
        if (first) {
            document.getElementById(first === 'refs' ? 'ref-0' : `${first.split('.')[0]}-${first.split('.')[1]}`)?.focus();
            return;
        }
        if (busy) return;
        if (!invention) create.mutate();
        else edit.mutate(action);
    };

    // What the person looking can do with it now
    const open = status ? isOpen(status) : true;
    const adminActs = !!invention && me.isAdmin && status !== 'withdrawn';
    const playerActs = !invention || (theirs && open && !me.isAdmin);
    const editable = adminActs || playerActs;
    if (!editable) return <ProposalView invention={invention!} />;

    const actions: ReactNode = !invention ? (
        <Button type="submit" disabled={busy}>
            Send to the admins
        </Button>
    ) : playerActs ? (
        <Button type="submit" disabled={busy || (!dirty && !draft.note.trim() && status === 'sent')}>
            {status === 'sent' ? 'Save changes' : 'Send to the admins'}
        </Button>
    ) : open ? (
        <>
            <Button type="button" variant="danger" disabled={busy} onClick={() => setDeclining(true)}>
                Turn down
            </Button>
            <Button type="button" variant="outline" disabled={busy || !draft.note.trim()} title={draft.note.trim() ? undefined : 'Say what to change in the note first'} onClick={() => submit('return')}>
                Send back
            </Button>
            <Button type="button" disabled={busy || !!priceProblem} onClick={() => submit('price')}>
                {status === 'priced' ? 'Price it again' : 'Price it'}
            </Button>
        </>
    ) : (
        <Button type="submit" disabled={busy || (!dirty && !draft.note.trim()) || !!(invention?.pricing && priceProblem)}>
            Save changes
        </Button>
    );

    return (
        <Card>
            <CardTitle help={invention ? undefined : "the admins see all of it, change what they need to and send it back, until one prices it. then it's yours to take."}>{invention ? (adminActs ? 'Change it' : 'Your proposal') : 'Your proposal'}</CardTitle>
            <form
                noValidate
                className="grid gap-4 sm:grid-cols-2"
                onSubmit={(e) => {
                    e.preventDefault();
                    submit(adminActs ? 'save' : 'send');
                }}
            >
                {!invention && <ShapePicker shape={shape} roles={roles} onChange={setShape} />}
                {fields.map((f) => (
                    <EntryFieldInput key={`${shape.table}-${f.key}`} kind={shape.table} idPrefix="data" field={f} value={draft.data[f.key] ?? ''} onChange={(v) => set('data', f.key, v)} error={tried ? errors[`data.${f.key}`] : undefined} />
                ))}
                {pFields.map((f) => (
                    <EntryFieldInput key={`p-${f.key}`} kind={shape.table} idPrefix="proposal" field={f} value={draft.proposal[f.key] ?? ''} onChange={(v) => set('proposal', f.key, v)} error={tried ? errors[`proposal.${f.key}`] : undefined} />
                ))}
                <RefsField refs={draft.refs} onChange={(refs) => setDraft((d) => ({ ...d, refs }))} error={tried ? errors.refs : undefined} />
                <div className="sm:col-span-2">
                    <PictureField imageId={draft.imageId} onChange={(imageId) => setDraft((d) => ({ ...d, imageId }))} />
                </div>
                {adminActs && draft.pricing && (open || !!invention?.pricing) && <PricingFields shape={shape} value={draft.pricing} onChange={(p) => setDraft((d) => ({ ...d, pricing: p }))} />}
                <div className="sm:col-span-2">
                    <Label htmlFor="invention-note" help={adminActs ? 'goes with this change, in its history, and to its player. sending it back needs one.' : 'goes with it, in its history, for the admins.'}>
                        Note
                    </Label>
                    <Textarea id="invention-note" value={draft.note} maxLength={MAX_NOTE} placeholder={adminActs ? 'e.g. make the downside bite harder and it can be Medium' : 'e.g. I had the Stun Bunny in mind, but for a melee weapon'} onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))} />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2 sm:col-span-2">
                    {tried && Object.keys(errors).length > 0 && <FieldError className="w-full text-right">Fix what's marked above first.</FieldError>}
                    {!invention && (
                        <Button type="button" variant="ghost" onClick={() => navigate(-1)}>
                            Cancel
                        </Button>
                    )}
                    {actions}
                </div>
            </form>
            {invention && <DeclineDialog invention={invention} open={declining} onOpenChange={setDeclining} />}
            <Preview shape={shape} values={draft.data} pricing={pricing} imageId={draft.imageId} by={runner.handle} byId={runner.ownerId ?? ''} />
        </Card>
    );
}

/** As it'd look in the compendium, as it's typed */
function Preview({ shape, values, pricing, imageId, by, byId }: { shape: InventionShape; values: Values; pricing: InventionPricing | null; imageId: string | null; by: string; byId: string }) {
    const deferred = useDeferredValue({ shape, values, pricing, imageId });
    const entry = useMemo(() => {
        const { contents } = readContents(deferred.shape, {
            data: deferred.values,
            proposal: {},
            refs: [],
            imageId: deferred.imageId,
        });
        const empty = Object.fromEntries(
            thingFields(deferred.shape.table)
                .filter((f) => f.type === 'list')
                .map((f) => [f.key, []]),
        );
        const p = deferred.pricing;
        const drug = deferred.shape.table === 'drugs' && !deferred.shape.upgrade;
        const cost = p
            ? {
                  cost: drug && p.dose ? p.dose : p.price,
                  ...(drug && { unit: 'per dose' }),
              }
            : {};
        return asEntry(
            { kind: deferred.shape.table, slug: 'preview', by, byId },
            {
                data: {
                    ...empty,
                    name: 'No name yet',
                    category: 'No category yet',
                    text: '',
                    ...contents.data,
                    ...cost,
                },
                imageId: deferred.imageId,
            },
        );
    }, [deferred, by, byId]);
    return (
        <section aria-label="Preview" className="mt-5 space-y-3 border-t border-border pt-4 text-sm">
            <h3 className={overlineClass}>In the compendium, it'd look like this</h3>
            <EntryView entry={entry} />
        </section>
    );
}

/** The proposal, to read: for when it can't be changed */
function ProposalView({ invention: i }: { invention: InventionView }) {
    const fields = proposalFields(i);
    const entry = useMemo(() => {
        const p = i.pricing;
        const drug = i.table === 'drugs' && !i.upgrade;
        const cost = p
            ? {
                  cost: drug && p.dose ? p.dose : p.price,
                  ...(drug && { unit: 'per dose' }),
              }
            : {};
        return asEntry(
            {
                kind: i.table,
                slug: i.compendium?.slug ?? 'preview',
                by: i.runner.handle,
                byId: i.runner.ownerId ?? '',
            },
            { data: { ...i.data, ...cost }, imageId: i.imageId },
        );
    }, [i]);
    return (
        <Card className="space-y-4 text-sm">
            <EntryView entry={entry} />
            <dl className="space-y-3 border-t border-border pt-4">
                {fields
                    .filter((f) => i.proposal[f.key] !== undefined)
                    .map((f) => (
                        <div key={f.key}>
                            <dt className={overlineClass}>{f.label}</dt>
                            <dd className="whitespace-pre-line wrap-anywhere">{valueText(i.proposal[f.key])}</dd>
                        </div>
                    ))}
                <div>
                    <dt className={overlineClass}>Compared with</dt>
                    <dd>
                        <ul className="space-y-1">
                            {i.refs.map((r, at) => (
                                <li key={at}>
                                    {r.link ? (
                                        <Link to={r.link} target="_blank" className="text-accent hover:underline">
                                            {r.name}
                                        </Link>
                                    ) : (
                                        r.name
                                    )}
                                    {r.why && <span className="text-muted-foreground">: {r.why}</span>}
                                </li>
                            ))}
                        </ul>
                    </dd>
                </div>
            </dl>
        </Card>
    );
}

/** A window asking for a note: turning one down, taking one back */
function NoteDialog({ open, onOpenChange, title, label, help, placeholder, confirm, required, onSubmit, pending }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; label: string; help: string; placeholder: string; confirm: string; required?: boolean; onSubmit: (note: string) => void; pending: boolean }) {
    const [note, setNote] = useState('');
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>{title}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if ((!required || note.trim()) && !pending) onSubmit(note.trim());
                    }}
                >
                    <div>
                        <Label htmlFor="note-dialog" help={help}>
                            {label}
                        </Label>
                        <Textarea id="note-dialog" value={note} maxLength={MAX_NOTE} onChange={(e) => setNote(e.target.value)} placeholder={placeholder} />
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button variant="destructive" disabled={(required && !note.trim()) || pending}>
                            {confirm}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function DeclineDialog({ invention: i, open, onOpenChange }: { invention: InventionView; open: boolean; onOpenChange: (open: boolean) => void }) {
    const decline = useAction(
        (note: string) =>
            api<InventionView>(`/api/inventions/${i.id}/decline`, 'POST', {
                version: i.version,
                note,
            }),
        'turned down. its player has been told why.',
        () => onOpenChange(false),
        INVALIDATE,
    );
    return <NoteDialog open={open} onOpenChange={onOpenChange} title={`Turn down ${nameOf(i)}?`} label="Why" help="its player sees this with it. it's finished with: they'd have to propose it again." placeholder="e.g. it's a Sandevistan by another name" confirm="Turn it down" required pending={decline.isPending} onSubmit={(note) => decline.mutate(note)} />;
}

// ---- One invention

/** /inventions/:id */
export function InventionPage() {
    const { id } = useParams();
    const { data: i, isError } = useInvention(id);
    const { data: runner } = useRunner(i?.runner.slug);
    if (isError) return <Say>that invention is gone, or isn't yours to see.</Say>;
    if (!i || !runner) return <Loading>pulling records...</Loading>;
    return (
        <RunnerPage runner={runner} label="INVENTION">
            <InventionBody key={`${i.id}-${i.version}`} invention={i} balance={runner.downtime?.balance ?? 0} />
        </RunnerPage>
    );
}

function InventionBody({ invention: i, balance }: { invention: InventionView; balance: number }) {
    const viewer = useViewer(i);
    const status = statusOf(i.status, viewer.admin && !viewer.theirs, hasBlueprint(i));
    return (
        <>
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl text-primary">{nameOf(i)}</h1>
                <Badge variant={status.variant}>{status.label}</Badge>
                <p className="w-full text-xs text-muted-foreground">
                    {i.upgrade ? `An upgrade${i.proposal.fits ? ` for ${valueText(i.proposal.fits)}` : ''}` : `A new ${KIND_BY_ID[i.table].one}`}
                    {i.route === 'commission' ? ', commissioned from an NPC Tech' : i.as ? `, invented as a ${i.as}` : ''}. Proposed by {i.by}.
                </p>
            </div>
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="space-y-5">
                    <StatusCard invention={i} balance={balance} />
                    <InventionEditor runner={i.runner} invention={i} />
                </div>
                <History invention={i} />
            </div>
        </>
    );
}

/** "3 doses: DV13, 6 hours, 20eb of materials": one batch of a drug */
function batchText(p: InventionPricing): ReactNode {
    const c = craftOf(p.dose!);
    const n = p.batch ?? 1;
    const time = c.category === 'Super Luxury' ? `${c.days} DT` : CRAFT.find((k) => k.name === c.category)!.time;
    return (
        <>
            {n} dose{n === 1 ? '' : 's'}: DV{c.dv}, {time}, <Eb amount={c.materials} /> of materials
        </>
    );
}

/** The price, as its player and the admins read it */
function PriceSummary({ invention: i }: { invention: InventionView }) {
    const p = i.pricing!;
    const cat = categoryOf(p.category);
    const drug = i.table === 'drugs' && !i.upgrade;
    const rows: [string, ReactNode][] = [
        ['Category', categoryText(p.category, i.upgrade)],
        ...(i.upgrade
            ? ([
                  ['To fit it', `Upgrade Expertise vs ${p.installDv ? `DV${p.installDv}` : "the DV of the item's category"}`],
                  [
                      'Materials',
                      <>
                          Cost #1 {p.cost1 || "the item's cost"}, Cost #2 <Eb amount={p.price} />
                      </>,
                  ],
              ] as [string, ReactNode][])
            : drug
              ? ([['A dose', p.dose ? <Eb amount={p.dose} /> : '—'], ...(p.dose ? ([['A batch', batchText(p)]] as [string, ReactNode][]) : [])] as [string, ReactNode][])
              : ([
                    ['Price', <Eb amount={p.price} />],
                    [
                        'To make one',
                        <>
                            DV{cat.dv}, {p.category === 'super-luxury' ? `${inventionDt(p)} DT` : cat.time}, <Eb amount={fabricationMaterials(p)} /> of materials
                        </>,
                    ],
                ] as [string, ReactNode][])),
        ...(i.route === 'invent' ? ([['To invent it', `DV${cat.dv}, ${inventionDt(p)} DT (${p.category === 'super-luxury' ? 'a month per 10,000eb' : cat.time})`]] as [string, ReactNode][]) : []),
        ...(i.route === 'commission' && p.npc ? ([['Sold by', `${p.npc}: ${OFFER_TEXT[p.offer ?? 'both'].toLowerCase()}`]] as [string, ReactNode][]) : []),
        ...(i.route === 'commission'
            ? ([
                  [
                      'Blueprint',
                      p.blueprint ? (
                          p.blueprintCost ? (
                              <>
                                  Handed over, for <Eb amount={p.blueprintCost} /> more
                              </>
                          ) : (
                              'Handed over'
                          )
                      ) : (
                          'Not handed over'
                      ),
                  ],
              ] as [string, ReactNode][])
            : []),
    ];
    return (
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
            {rows.map(([label, value]) => (
                <div key={label} className="contents">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="tabular-nums">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** The last note from the other side, for whoever's turn it is */
const TALK = ['create', 'send', 'save', 'return', 'price', 'accept', 'decline', 'withdraw'];
const lastNote = (i: InventionView, admin: boolean) => [...(i.history ?? [])].reverse().find((e) => e.note && e.admin === admin && TALK.includes(e.action));

/** Where it's at, and what to do next */
function StatusCard({ invention: i, balance }: { invention: InventionView; balance: number }) {
    const { admin, theirs } = useViewer(i);
    const withdraw = useAction(
        () =>
            api<InventionView>(`/api/inventions/${i.id}/withdraw`, 'POST', {
                version: i.version,
            }),
        'withdrawn.',
        undefined,
        INVALIDATE,
    );
    const [taking, setTaking] = useState(false);
    const accept = useAction(
        (paying: Paying) =>
            api<InventionView>(`/api/inventions/${i.id}/accept`, 'POST', {
                version: i.version,
                ...paying,
            }),
        (made) => (made.status === 'known' ? (made.fileId ? 'taken. the schematic is in their files.' : 'taken.') : 'taken. put the DT in to invent it.'),
        undefined,
        INVALIDATE,
    );
    const navigate = useNavigate();
    const remove = useAction(
        () => api(`/api/inventions/${i.id}`, 'DELETE'),
        'deleted.',
        () => navigate(`/runners/${i.runner.slug}/inventions`),
        INVALIDATE,
    );
    const withdrawButton = theirs && isOpen(i.status) && <ConfirmButton size="sm" label="Withdraw" title={`Withdraw ${nameOf(i)}?`} description="It stops here: the admins won't price it. It's kept to read until you delete it." onConfirm={() => withdraw.mutate()} disabled={withdraw.isPending} />;
    const fromAdmins = lastNote(i, true);

    switch (i.status) {
        case 'sent':
            return (
                <Card>
                    <CardTitle actions={withdrawButton}>With the admins</CardTitle>
                    <Say>{admin && !theirs ? 'waiting on you: change it below, then send it back or price it.' : 'waiting for an admin. you can still change it below.'}</Say>
                </Card>
            );
        case 'returned':
            return (
                <Card>
                    <CardTitle actions={withdrawButton}>Changes asked for</CardTitle>
                    {fromAdmins && <p className="border-l-3 border-accent pl-2 text-sm whitespace-pre-line">{fromAdmins.note}</p>}
                    <Say className="mt-3">{theirs ? 'change it below, then send it to the admins again.' : 'waiting on its player.'}</Say>
                </Card>
            );
        case 'priced':
            return (
                <Card>
                    <CardTitle
                        actions={
                            theirs && (
                                <>
                                    {withdrawButton}
                                    <Button size="sm" disabled={accept.isPending} onClick={() => (i.route === 'commission' ? setTaking(true) : accept.mutate({}))}>
                                        Take it
                                    </Button>
                                </>
                            )
                        }
                        help={theirs ? 'to argue it, change it below or write a note, and send it to the admins again.' : undefined}
                    >
                        Priced
                    </CardTitle>
                    {fromAdmins && <p className="mb-3 border-l-3 border-accent pl-2 text-sm whitespace-pre-line">{fromAdmins.note}</p>}
                    <PriceSummary invention={i} />
                    {!theirs && <Say className="mt-3">waiting on its player to take it.</Say>}
                    <TakeDialog invention={i} open={taking} onOpenChange={setTaking} onTake={(paying) => accept.mutate(paying)} pending={accept.isPending} />
                </Card>
            );
        case 'accepted':
            return <InventingCard invention={i} balance={balance} />;
        case 'known':
            return (
                <>
                    <KnownCard invention={i} />
                    {i.job && <JobCard invention={i} job={i.job} balance={balance} />}
                </>
            );
        case 'declined':
        case 'withdrawn': {
            const why = [...(i.history ?? [])].reverse().find((e) => e.action === (i.status === 'declined' ? 'decline' : 'withdraw'));
            return (
                <Card>
                    <CardTitle actions={(theirs || admin) && <ConfirmButton size="sm" label="Delete" title={`Delete ${nameOf(i)}?`} description="It's gone for good, history and all." onConfirm={() => remove.mutate()} disabled={remove.isPending} />}>{i.status === 'declined' ? 'Turned down' : 'Withdrawn'}</CardTitle>
                    {why?.note ? <p className="border-l-3 border-destructive pl-2 text-sm whitespace-pre-line">{why.note}</p> : <Say>finished with.</Say>}
                </Card>
            );
        }
    }
}

/** DT put in up to halfway, the roll, then the rest: inventing it, and making or fitting it after */
interface Work {
    /** Where its progress and roll go: `${url}/progress`, `${url}/roll` */
    url: string;
    need: number;
    half: number;
    put: number;
    rolled: boolean;
    failures: number;
    /** What's added to every d10: "TECH + Cybertech + Fabrication" */
    bonusText: string;
    /** What they added last time, when some are tried again */
    bonus?: number;
    /** How many are being made, each its own roll, and how many rolls are left */
    quantity: number;
    left: number;
    dv: number;
    /** It's done, from the answer */
    finished: (made: InventionView) => boolean;
    done: string;
}

/** Being invented: the DT in, the roll halfway, and the rest */
function InventingCard({ invention: i, balance }: { invention: InventionView; balance: number }) {
    const p = i.pricing!;
    const work: Work = {
        url: `/api/inventions/${i.id}`,
        need: inventionDt(p),
        half: halfwayDt(p),
        put: i.dtPut,
        rolled: i.rolled,
        failures: i.failures,
        bonusText: inventionBonus(i.as ?? 'Tech', i.proposal.skill as string | undefined, i.interfaceRank),
        quantity: 1,
        left: i.rolled ? 0 : 1,
        dv: categoryOf(p.category).dv,
        finished: (made) => made.status === 'known',
        done: 'done. the schematic is in their files.',
    };
    return (
        <Card>
            <CardTitle help="halfway through, they find out whether it works: put in half the DT, then record the roll. if it doesn't work, that half is lost and they start again.">Inventing</CardTitle>
            <WorkPanel invention={i} work={work} balance={balance} />
        </Card>
    );
}

/** Making some, or fitting it: the same steps as inventing, and what it takes */
function JobCard({ invention: i, job, balance }: { invention: InventionView; job: InventionJob; balance: number }) {
    const { admin, theirs } = useViewer(i);
    const drop = useAction(() => api<InventionView>(`/api/inventions/${i.id}/job/drop`, 'POST', { version: i.version }), 'stopped.', undefined, INVALIDATE);
    const fit = job.kind === 'fit';
    const work: Work = {
        url: `/api/inventions/${i.id}/job`,
        need: job.dt,
        half: jobHalfway(job),
        put: job.dtPut,
        rolled: job.rolled,
        failures: job.failures,
        bonusText: jobBonus(makerRole(i), job.kind, i.proposal.skill as string | undefined, i.interfaceRank),
        bonus: job.bonus,
        quantity: job.quantity,
        left: rollsLeft(job),
        dv: job.dv,
        finished: (made) => !made.job,
        done: fit ? 'fitted.' : 'made. the history says where they went.',
    };
    return (
        <Card>
            <CardTitle actions={(theirs || admin) && <ConfirmButton size="sm" label="Stop" title={fit ? 'Stop fitting it?' : 'Stop making them?'} description={refundable(job) ? `${job.paid!.amount.toLocaleString('en-GB')}eb goes back into ${job.paid!.name}.` : [job.dtPut ? `The ${job.dtPut} DT put in stays spent.` : 'No DT is in it.', job.paid && 'So do the materials.'].filter(Boolean).join(' ')} onConfirm={() => drop.mutate()} disabled={drop.isPending} />} help="halfway through, they find out whether it works, with a roll for each one being made. each that doesn't loses its part of that half, keeps its materials, and is rolled for again. the ones that worked wait for it.">
                {fit ? `Fitting it to ${job.item}` : `Making ${yieldsText(i, job.yields)}`}
            </CardTitle>
            <dl className="mb-3 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                <dt className="text-muted-foreground">Materials</dt>
                <dd className="tabular-nums">
                    <Eb amount={job.materials} />
                    {fit && job.itemPrice !== null && (
                        <span className="text-muted-foreground">
                            {' '}
                            (Cost #1 <Eb amount={job.itemPrice} />, Cost #2 <Eb amount={job.materials - job.itemPrice} />)
                        </span>
                    )}
                </dd>
                {job.paid && (
                    <>
                        <dt className="text-muted-foreground">Paid</dt>
                        <dd className="wrap-anywhere tabular-nums">
                            <Eb amount={job.paid.amount} /> from {job.paid.name}
                        </dd>
                    </>
                )}
                {job.container && (
                    <>
                        <dt className="text-muted-foreground">Goes in</dt>
                        <dd className="wrap-anywhere">{job.container.name}</dd>
                    </>
                )}
            </dl>
            <WorkPanel invention={i} work={work} balance={balance} />
        </Card>
    );
}

/** The roll to make, the DT in so far, and putting more in or recording the roll */
function WorkPanel({ invention: i, work: w, balance }: { invention: InventionView; work: Work; balance: number }) {
    const { admin, theirs } = useViewer(i);
    const room = Math.max(0, (w.rolled ? w.need : w.half) - w.put);
    const [amount, setAmount] = useState(String(Math.min(room, balance) || ''));
    const [rolling, setRolling] = useState(false);
    const put = useAction(
        () => api<InventionView>(`${w.url}/progress`, 'POST', { version: i.version, amount: Number(amount) }),
        (made) => (w.finished(made) ? w.done : `${amount} DT put in.`),
        undefined,
        { invalidate: [['inventions'], ['runners']] },
    );
    const rollDue = !w.rolled && w.put >= w.half;
    const dtId = w.url.endsWith('/job') ? 'job-dt' : 'invent-dt';
    const percent = Math.round((w.put / w.need) * 100);
    return (
        <div className="space-y-3 text-sm">
            <p>
                <code className="text-primary">{checkRoll(w.bonusText)}</code> vs DV{w.dv}
                {w.left > 1 && `, ${w.left} rolls`}
            </p>
            <div>
                <div className="mb-1 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
                    <span className="tabular-nums">
                        {w.put} of {w.need} DT in
                        {w.rolled ? (w.quantity > 1 ? ', and they all work' : ', and it works') : `, the roll${w.left > 1 ? 's' : ''} at ${w.half}`}
                        {!w.rolled && w.left < w.quantity && `. ${w.quantity - w.left} of ${w.quantity} work`}
                    </span>
                    {w.failures > 0 && <span>{w.failures === 1 ? 'one roll failed' : `${w.failures} rolls failed`}</span>}
                </div>
                <div className="relative h-2 bg-border" role="progressbar" aria-label="DT put in" aria-valuenow={w.put} aria-valuemin={0} aria-valuemax={w.need}>
                    <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
                    {!w.rolled && <div className="absolute -inset-y-1 w-0.5 bg-accent" style={{ left: `${Math.round((w.half / w.need) * 100)}%` }} aria-hidden />}
                </div>
            </div>
            {(theirs || admin) && (
                <form
                    className="flex flex-wrap items-end justify-end gap-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!put.isPending && Number(amount) > 0) put.mutate();
                    }}
                >
                    {room > 0 && (
                        <>
                            <div className="mr-auto">
                                <Label htmlFor={dtId} help={`${balance} DT left this month. up to ${room} more ${w.rolled ? 'to finish' : 'before the roll'}.`}>
                                    DT to put in
                                </Label>
                                <Input id={dtId} type="number" min={1} max={room} className="w-28" value={amount} onChange={(e) => setAmount(e.target.value)} />
                            </div>
                            <Button variant={rollDue ? 'outline' : 'default'} disabled={put.isPending || !(Number(amount) > 0)}>
                                Put it in
                            </Button>
                        </>
                    )}
                    {rollDue && (
                        <Button type="button" onClick={() => setRolling(true)}>
                            {w.left > 1 ? 'Record the rolls' : 'Record the roll'}
                        </Button>
                    )}
                </form>
            )}
            <RollDialog key={i.version} invention={i} work={w} open={rolling} onOpenChange={setRolling} />
        </div>
    );
}

/** A roll or a bonus as typed: a whole number, below nothing too */
const whole = (text: string) => (/^[+-]?\d+$/.test(text.trim()) && Math.abs(Number(text)) <= 100 ? Number(text) : null);

/** Halfway: the bonus once, then a d10 for each one being made. The board adds them up. Quinn can roll the d10s for them. */
function RollDialog({ invention: i, work: w, open, onOpenChange }: { invention: InventionView; work: Work; open: boolean; onOpenChange: (open: boolean) => void }) {
    const quinnOn = useQuinnOn();
    const { theirs } = useViewer(i);
    const [bonus, setBonus] = useState(w.bonus === undefined ? '' : String(w.bonus));
    const [dice, setDice] = useState<string[]>(() => Array(w.left).fill(''));
    const many = w.left > 1;
    const adds = whole(bonus);
    const badBonus = !!bonus.trim() && (adds === null || adds < -50);
    const totals = dice.map((d) => (adds === null || whole(d) === null ? null : whole(d)! + adds));
    const ready = !badBonus && totals.every((t) => t !== null) && dice.every((d) => whole(d)! >= -50);
    const failed = totals.filter((t) => t !== null && !beats(t, w.dv)).length;
    const lost = lostDt(w.half, w.quantity, failed);
    const quinn = useAction(
        () => api<InventionDice>(`/api/inventions/${i.id}/quinn`, 'POST', { bonus: adds }),
        (r) => `quinn rolled ${r.checks.join(', ')}${r.posted ? ". it's in the campaign channel." : '.'}`,
        (r) => setDice(r.checks.map(String)),
    );
    const record = useAction(
        () => api<InventionView>(`${w.url}/roll`, 'POST', { version: i.version, bonus: adds, rolls: dice.map(whole) }),
        (made) => (w.finished(made) ? `it works. ${w.done}` : failed ? `recorded. ${lost} DT lost: put it back in, then roll ${many ? 'for the ones that failed' : 'again'}.` : 'it works. put in the rest of the DT.'),
        () => onOpenChange(false),
        INVALIDATE,
    );
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help={`${CHECK_DIE}: on a 10, roll another d10 and add it. on a 1, roll another and take it off. it works when the total beats the DV.${many ? ' each one being made is its own roll.' : ''}`}>{many ? `Record the ${w.left} rolls` : 'Record the roll'}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (ready && !record.isPending) record.mutate();
                    }}
                >
                    <p className="text-sm">
                        <code className="text-primary">{checkRoll(w.bonusText)}</code> vs DV{w.dv}
                    </p>
                    <div>
                        <Label htmlFor="roll-bonus" help={`${w.bonusText}, added up${many ? '. it goes on every roll' : ''}. count anything else that always applies too.`}>
                            Bonus
                        </Label>
                        <div className="flex flex-wrap items-center gap-2">
                            <Input id="roll-bonus" type="number" min={-50} max={100} className="w-28" placeholder="e.g. 14" value={bonus} onChange={(e) => setBonus(e.target.value)} />
                            {quinnOn && theirs && (
                                <Button type="button" variant="outline" disabled={quinn.isPending || adds === null || badBonus} onClick={() => quinn.mutate()}>
                                    Roll with Quinn
                                </Button>
                            )}
                        </div>
                        {badBonus && <FieldError className="mt-1">Enter a whole number from -50 to 100.</FieldError>}
                    </div>
                    <div>
                        <Label htmlFor="roll-0" help={`what each ${CHECK_DIE} came to, without the bonus. add anything just for that roll, such as LUCK.`}>
                            {many ? 'd10s' : 'd10'}
                        </Label>
                        <ul className="space-y-2">
                            {dice.map((d, n) => (
                                <li key={n} className="flex items-center gap-3">
                                    <Input id={`roll-${n}`} type="number" min={-50} max={100} className="w-28" aria-label={many ? `Roll ${n + 1}` : undefined} value={d} onChange={(e) => setDice(dice.map((x, at) => (at === n ? e.target.value : x)))} />
                                    {totals[n] !== null && (
                                        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
                                            {adds !== 0 && <span className="text-muted-foreground">{signed(adds!)}</span>}
                                            <span className="font-display text-lg text-primary">{totals[n]}</span>
                                            <span className={beats(totals[n]!, w.dv) ? 'text-success' : 'text-destructive'}>{beats(totals[n]!, w.dv) ? 'works' : "doesn't work"}</span>
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                    {ready && (
                        <p className="text-sm text-muted-foreground" role="status">
                            {many ? `${w.left - failed} of ${w.left} work.` : failed ? "it doesn't work." : 'it works.'}
                            {failed > 0 && ` ${lost} DT is lost${w.url.endsWith('/job') ? ', and the materials are kept' : ''}.`}
                        </p>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button disabled={!ready || record.isPending}>Record</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Paying for it: from which of the runner's accounts (their primary unless they say), and how much (what the board makes it unless they say) */
function usePaying(runnerId: string, cost: number, enabled: boolean) {
    const { data: choices, isPending } = useBankChoices(enabled);
    const accounts = (choices ?? []).filter((a) => a.runnerId === runnerId);
    const [picked, setPicked] = useState<string | null>(null);
    const [typed, setTyped] = useState<string | null>(null);
    const accountId = picked ?? accounts.find((a) => a.primary)?.id ?? '';
    const account = accounts.find((a) => a.id === accountId);
    const amount = typed === null ? cost : num(typed);
    const wrong = !!account && (amount === null || amount < 0);
    const short = !!account && !wrong && account.balance < amount!;
    const body: Paying = { accountId: account?.id ?? null, paid: account ? amount : null };
    return { accounts, account, accountId, setPicked, value: typed ?? String(cost), setTyped, wrong, short, body, ready: !isPending && !wrong && !short };
}

function PayFields({ paying: p, help }: { paying: ReturnType<typeof usePaying>; help: string }) {
    if (!p.accounts.length) return null;
    return (
        <div>
            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                <div>
                    <Label htmlFor="pay-from">Paid from</Label>
                    <Select id="pay-from" value={p.accountId} onChange={p.setPicked} options={[...p.accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` })), { value: '', label: 'Paid already' }]} />
                </div>
                {p.account && (
                    <div>
                        <Label htmlFor="pay-amount" help={help}>
                            Amount
                        </Label>
                        <Input id="pay-amount" type="number" min={0} value={p.value} onChange={(e) => p.setTyped(e.target.value)} />
                    </div>
                )}
            </div>
            {p.wrong && <FieldError className="mt-1">Enter 0 or more.</FieldError>}
            {p.short && <FieldError className="mt-1">{`${p.account!.name} has ${p.account!.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid.`}</FieldError>}
        </div>
    );
}

/** Taking a commission's price: it's paid for then */
function TakeDialog({ invention: i, open, onOpenChange, onTake, pending }: { invention: InventionView; open: boolean; onOpenChange: (open: boolean) => void; onTake: (paying: Paying) => void; pending: boolean }) {
    const paying = usePaying(i.runner.id, commissionCost({ ...i, pricing: i.pricing! }), open);
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Take {nameOf(i)}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (paying.ready && !pending) onTake(paying.body);
                    }}
                >
                    <PriceSummary invention={i} />
                    <PayFields paying={paying} help="the price, the item's cost too when they fit it, and the blueprint. change it if they charge for labour, or you've agreed something else." />
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button disabled={!paying.ready || pending}>Take it</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Starting to make some (how many, and where they go) or to fit it (to what, and its price), with what it takes */
function JobDialog({ invention: i, open, onOpenChange }: { invention: InventionView; open: boolean; onOpenChange: (open: boolean) => void }) {
    const fit = jobKindOf(i) === 'fit';
    const drug = i.table === 'drugs';
    const owner: FileOwner = { kind: 'runners', id: i.runner.id };
    const { data: places, isError, error } = useQuery({ queryKey: [...inventoryKey(owner), 'places'], queryFn: () => api<InventoryPlace[]>(`${inventoryUrl(owner)}/places`), enabled: open && !fit });
    const [quantity, setQuantity] = useState('1');
    const [item, setItem] = useState('');
    const [itemPrice, setItemPrice] = useState('');
    const [to, setTo] = useState('');
    const options = (places ?? []).flatMap((p) => p.containers.map((c) => ({ value: c.id, label: c.name, detail: `${p.name}, ${c.room}`, owner: p.owner })));
    const n = num(quantity);
    const wrongCount = !fit && (n === null || n < 1 || n > MAX_BATCH);
    const plan = planJob({ ...i, pricing: i.pricing! }, { quantity: n ?? 1, itemPrice: num(itemPrice) });
    const paying = usePaying(i.runner.id, plan ? jobCost({ ...i, pricing: i.pricing! }, plan) : 0, open);
    const ready = (fit ? !!item.trim() && !!plan : !wrongCount && !!to) && paying.ready;
    const start = useAction(
        () => {
            const target = options.find((o) => o.value === to);
            return api<InventionView>(`/api/inventions/${i.id}/job`, 'POST', {
                version: i.version,
                quantity: fit ? 1 : n,
                item: fit ? item.trim() : null,
                itemPrice: fit ? num(itemPrice) : null,
                container: target ? { owner: target.owner, id: target.value } : null,
                ...paying.body,
            });
        },
        'started. put the DT in.',
        () => onOpenChange(false),
        INVALIDATE,
    );
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help={fit ? "Upgrade Expertise, at the DV and time of the item's price category. materials are Cost #1 (the item's price) and Cost #2." : 'Fabrication, with a roll for each one.'}>{fit ? `Fit ${nameOf(i)}` : `Make ${nameOf(i)}`}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (ready && !start.isPending) start.mutate();
                    }}
                >
                    {fit ? (
                        <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                            <div>
                                <Label htmlFor="job-item">Fitted to</Label>
                                <Input id="job-item" value={item} maxLength={120} placeholder="e.g. Militech Avenger" onChange={(e) => setItem(e.target.value)} />
                            </div>
                            <div>
                                <Label htmlFor="job-price" help="the item's price, which sets the DV, the time and Cost #1.">
                                    Its price
                                </Label>
                                <Input id="job-price" type="number" min={1} value={itemPrice} placeholder="e.g. 500" onChange={(e) => setItemPrice(e.target.value)} />
                            </div>
                        </div>
                    ) : (
                        <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                            <div>
                                <Label htmlFor="job-to">Goes in</Label>
                                {isError ? <Say>{error.message}</Say> : !places ? <Loading>looking for space...</Loading> : options.length ? <Select id="job-to" value={to} onChange={setTo} placeholder="Pick where" options={options} /> : <Say>nowhere to put them. add a container on the inventory tab first.</Say>}
                            </div>
                            <div>
                                <Label htmlFor="job-quantity" help={drug && (i.pricing!.batch ?? 1) > 1 ? `a batch makes ${i.pricing!.batch} doses, with one roll.` : 'each is its own roll.'}>
                                    {!drug ? 'How many' : (i.pricing!.batch ?? 1) > 1 ? 'Batches' : 'Doses'}
                                </Label>
                                <Input id="job-quantity" type="number" min={1} max={MAX_BATCH} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                            </div>
                        </div>
                    )}
                    {wrongCount && <FieldError>Enter a whole number from 1 to {MAX_BATCH}.</FieldError>}
                    {plan && (
                        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                            <dt className="text-muted-foreground">Roll</dt>
                            <dd>
                                <code className="text-primary">{checkRoll(jobBonus(makerRole(i), jobKindOf(i), i.proposal.skill as string | undefined, i.interfaceRank))}</code> vs DV{plan.dv}
                                {!fit && n !== null && n > 1 && !wrongCount && `, ${n} rolls`}
                            </dd>
                            <dt className="text-muted-foreground">Takes</dt>
                            <dd className="tabular-nums">{plan.dt} DT</dd>
                            <dt className="text-muted-foreground">Materials</dt>
                            <dd className="tabular-nums">
                                <Eb amount={plan.materials} />
                            </dd>
                            {!fit && (
                                <>
                                    <dt className="text-muted-foreground">Makes</dt>
                                    <dd className="tabular-nums">{yieldsText(i, plan.yields)}</dd>
                                </>
                            )}
                        </dl>
                    )}
                    {plan && <PayFields paying={paying} help={`the materials${fit && i.route === 'commission' ? ". the first one from a kit is Cost #1 only: Cost #2 was paid with the kit" : ''}. change it if you had some already, or got them for less.`} />}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button disabled={!ready || start.isPending}>Start</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Known: the schematic, and the compendium */
function KnownCard({ invention: i }: { invention: InventionView }) {
    const { admin, theirs } = useViewer(i);
    const publish = useAction(
        () =>
            api<InventionView>(`/api/inventions/${i.id}/publish`, 'POST', {
                version: i.version,
            }),
        'in the compendium.',
        undefined,
        { invalidate: [['inventions'], ['compendium']] },
    );
    const refile = useAction(
        () =>
            api<InventionView>(`/api/inventions/${i.id}/schematic`, 'POST', {
                version: i.version,
            }),
        (made) => (made.fileId ? 'the schematic is in their files.' : "it still won't go in: their files may be full."),
        undefined,
        INVALIDATE,
    );
    const canAct = theirs || admin;
    const { data: can } = useCanInvent(canAct ? i.runner.id : undefined);
    const [making, setMaking] = useState(false);
    const fit = jobKindOf(i) === 'fit';
    // Admins can start one for anyone; a player, as the role that could invent it
    const cannot = admin || !can ? null : makeProblem(makerRole(i), i.table, jobKindOf(i), can.can);
    const canMake = canAct && !i.job && !cannot && (admin || !!can) && hasBlueprint(i);
    return (
        <Card>
            <CardTitle
                actions={
                    canAct && (
                        <>
                            {!hasBlueprint(i) ? null : i.fileId ? (
                                <Button asChild variant="outline" size="sm">
                                    <Link
                                        to={filePath(
                                            {
                                                kind: 'runners',
                                                slug: i.runner.slug,
                                            },
                                            i.fileId,
                                        )}
                                    >
                                        Open the schematic
                                    </Link>
                                </Button>
                            ) : (
                                <Button variant="outline" size="sm" disabled={refile.isPending} onClick={() => refile.mutate()}>
                                    Put the schematic in their files
                                </Button>
                            )}
                            {i.compendium ? (
                                <Button asChild variant="outline" size="sm">
                                    <Link to={compendiumUrl(i.compendium.kind, i.compendium.slug)}>See it in the compendium</Link>
                                </Button>
                            ) : (
                                <ConfirmButton size="sm" variant="outline" label="Put it in the compendium" title={`Put ${nameOf(i)} in the compendium?`} description="Everyone can see it there, with its rules and price, under this runner's name. Only an admin can take it out again." onConfirm={() => publish.mutate()} disabled={publish.isPending} />
                            )}
                            {canMake && (
                                <Button size="sm" onClick={() => setMaking(true)}>
                                    {fit ? 'Fit it' : 'Make some'}
                                </Button>
                            )}
                        </>
                    )
                }
            >
                Known
            </CardTitle>
            <Say>
                {i.route === 'commission' ? `${i.runner.handle} has it, from ${i.pricing?.npc ?? 'an NPC Tech'}${hasBlueprint(i) ? ', with its blueprint' : '. no blueprint came with it'}.` : `${i.runner.handle} knows how to make it.`}
                {i.made > 0 && ` ${fit ? 'fitted' : 'made'} ${i.made === 1 ? 'once' : `${i.made} times`} so far.`}
            </Say>
            {canAct && cannot && hasBlueprint(i) && <p className="mt-1 text-xs text-muted-foreground">{cannot}</p>}
            <div className="mt-3">
                <PriceSummary invention={i} />
            </div>
            {canMake && <JobDialog key={i.version} invention={i} open={making} onOpenChange={setMaking} />}
        </Card>
    );
}

// ---- History

const DONE: Record<string, string> = {
    create: 'proposed it',
    send: 'sent it in',
    save: 'changed it',
    return: 'sent it back',
    price: 'priced it',
    accept: 'took the price',
    decline: 'turned it down',
    withdraw: 'withdrew it',
    progress: 'put in',
    roll: 'rolled.',
    publish: 'put it in the compendium',
    make: 'started making some',
    fit: 'started fitting it',
    work: 'put in',
    check: 'rolled.',
    made: 'finished.',
    fitted: 'finished.',
    drop: 'stopped',
};

/** What a change changed: each field that's different, as it is after */
function changedFields(i: InventionView, before: InventionEvent['contents'], after: NonNullable<InventionEvent['contents']>): [string, string][] {
    const out: [string, string][] = [];
    const data = (before?.data ?? {}) as EntryData;
    for (const f of thingFields(i.table)) if (JSON.stringify(data[f.key]) !== JSON.stringify(after.data[f.key])) out.push([f.label, valueText(after.data[f.key])]);
    const prop = (before?.proposal ?? {}) as EntryData;
    for (const f of proposalFields(i)) if (JSON.stringify(prop[f.key]) !== JSON.stringify(after.proposal[f.key])) out.push([f.label, valueText(after.proposal[f.key])]);
    if (JSON.stringify(before?.refs ?? []) !== JSON.stringify(after.refs)) out.push(['Compared with', after.refs.map((r) => r.name).join(', ') || 'nothing']);
    if ((before?.imageId ?? null) !== after.imageId) out.push(['Picture', after.imageId ? 'a new one' : 'none']);
    if (JSON.stringify(before?.pricing ?? null) !== JSON.stringify(after.pricing) && after.pricing) out.push(['Price', `${categoryText(after.pricing.category, i.upgrade)}, ${eb(after.pricing.price)}${after.pricing.dose ? `, ${eb(after.pricing.dose)} a dose` : ''}`]);
    return out;
}

/** Lines that say how much DT went in, on the same line */
const DT_PUT = ['progress', 'work'];

function History({ invention: i }: { invention: InventionView }) {
    const tz = useTimeZone();
    const events = i.history ?? [];
    let before: InventionEvent['contents'] = null;
    const rows = events.map((e) => {
        const changes = e.contents && e.action !== 'create' ? changedFields(i, before, e.contents) : [];
        if (e.contents) before = e.contents;
        return { e, changes };
    });
    return (
        <Card className="lg:sticky lg:top-4">
            <CardTitle>History</CardTitle>
            <ol className="space-y-3 text-sm">
                {rows.map(({ e, changes }) => (
                    <li key={e.id} className="border-l-2 border-border pl-3">
                        <p>
                            <span className={cn('font-display', e.admin ? 'text-accent' : 'text-foreground')}>{e.by}</span> {DONE[e.action] ?? e.action}
                            {DT_PUT.includes(e.action) && ` ${e.note}`}
                            <span className="text-xs text-muted-foreground"> · {formatDay(e.at, tz)}</span>
                        </p>
                        {e.note && !DT_PUT.includes(e.action) && <p className="whitespace-pre-line wrap-anywhere text-muted-foreground">{e.note}</p>}
                        {changes.length > 0 && (
                            <details className="mt-1">
                                <summary className="cursor-pointer text-xs text-muted-foreground">{changes.length === 1 ? 'One change' : `${changes.length} changes`}</summary>
                                <dl className="mt-1 space-y-1 text-xs">
                                    {changes.map(([label, value]) => (
                                        <div key={label} className="wrap-anywhere whitespace-pre-line">
                                            <dt className="inline text-muted-foreground">{label}: </dt>
                                            <dd className="inline">{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </details>
                        )}
                    </li>
                ))}
            </ol>
        </Card>
    );
}
