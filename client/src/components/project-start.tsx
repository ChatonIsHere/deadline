import { useQuery } from '@tanstack/react-query';
import { Plus, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { KIND_BY_ID, PRICE_CATEGORIES, priceText } from '@shared/compendium';
import { type EntryData, HOMEBREW_KINDS, type HomebrewKind } from '@shared/compendium/homebrew';
import type { FileOwner } from '@shared/files';
import { checkRoll, hasBlueprint, type InventionView, jobBonus, jobCost, jobKindOf, makeProblem, makerIn, makerRole, makesText, MAX_BATCH, nameOf, planJob } from '@shared/inventions';
import type { InventoryPlace } from '@shared/inventory';
import { BOOK_UPGRADES, type BookUpgrade, bookUpgrade, canMake, costsTotal, madeText, MAX_COSTS, noContainer, planEntry, planUpgrade, type ProjectStartRaw, type ProjectView, TABLE_SKILL } from '@shared/projects';
import type { RunnerView } from '@shared/schemas';
import { Choice, Eb, FieldError, Loading, Say } from '@/components/common';
import { useKinds } from '@/components/compendium-entry';
import { inventoryKey, inventoryUrl } from '@/components/inventory-items';
import { wholeOf } from '@/components/projects';
import { Button } from '@/components/ui/button';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices, useUser } from '@/lib/api';
import { useCanInvent, useInventions } from '@/lib/inventions';
import { PROJECT_SAVED, projectUrl } from '@/lib/projects';

// Starting a project: making something (theirs or the compendium's), fitting an upgrade (theirs or
// the book's), anything else with its own costs and DT, or a Studio project. And the fields a
// custom one is changed with after.

/** Whose project it'll be */
type StartRunner = Pick<RunnerView, 'id' | 'slug' | 'handle'>;
type Kind = 'make' | 'fit' | 'custom' | 'studio';
const ebText = (n: number) => `${n.toLocaleString('en-GB')}eb`;

export interface CustomDraft {
    name: string;
    description: string;
    dt: string;
    costs: { name: string; cost: string; quantity: string }[];
}
export const toCustomDraft = (p?: ProjectView): CustomDraft => ({
    name: p?.name ?? '',
    description: p?.description ?? '',
    dt: p?.dtNeed ? String(p.dtNeed) : '',
    costs: (p?.costs ?? []).map((c) => ({ name: c.name, cost: String(c.cost), quantity: String(c.quantity) })),
});
/** As it's sent, or null while something's missing. Rows with nothing in them don't count. */
export function readCustom(d: CustomDraft) {
    const costs = d.costs.filter((c) => c.name.trim() || c.cost.trim()).map((c) => ({ name: c.name.trim(), cost: wholeOf(c.cost), quantity: wholeOf(c.quantity) }));
    const dt = d.dt.trim() ? wholeOf(d.dt) : 0;
    const total = costsTotal(costs.map((c) => ({ cost: c.cost ?? 0, quantity: c.quantity ?? 0 })));
    const good = !!d.name.trim() && dt !== null && costs.every((c) => c.name && c.cost !== null && c.quantity) && (dt > 0 || total > 0);
    return { total, body: good ? { name: d.name.trim(), description: d.description.trim(), dt, costs: costs as { name: string; cost: number; quantity: number }[] } : null };
}

/** A custom project's own fields */
export function CustomFields({ value: d, onChange }: { value: CustomDraft; onChange: (d: CustomDraft) => void }) {
    const set = (patch: Partial<CustomDraft>) => onChange({ ...d, ...patch });
    const cost = (at: number, patch: Partial<CustomDraft['costs'][number]>) => set({ costs: d.costs.map((c, i) => (i === at ? { ...c, ...patch } : c)) });
    const { total } = readCustom(d);
    return (
        <>
            <div className="grid grid-cols-[minmax(0,1fr)_8rem] gap-2">
                <div>
                    <Label htmlFor="custom-name">Name</Label>
                    <Input id="custom-name" value={d.name} maxLength={80} placeholder="e.g. Rebuild the van" onChange={(e) => set({ name: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor="custom-dt" help="how much it takes in all. leave it empty if it only takes money.">
                        DT
                    </Label>
                    <Input id="custom-dt" type="number" min={0} value={d.dt} placeholder="e.g. 14" onChange={(e) => set({ dt: e.target.value })} />
                </div>
            </div>
            <div>
                <Label htmlFor="custom-text">What it is</Label>
                <Textarea id="custom-text" value={d.description} maxLength={2000} placeholder="e.g. new engine, new paint, no more bullet holes" onChange={(e) => set({ description: e.target.value })} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="cost-0" help="what it needs bought, each with its price and how many. all of it is paid for before any DT goes in.">
                    Costs
                </Label>
                {d.costs.map((c, at) => (
                    <div key={at} className="relative grid grid-cols-[minmax(0,1fr)_6.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem_7.5rem_auto]">
                        <div className="max-sm:col-span-2 max-sm:pr-11">
                            <Input id={`cost-${at}`} aria-label={`Cost ${at + 1}`} value={c.name} maxLength={80} placeholder="e.g. Engine" onChange={(e) => cost(at, { name: e.target.value })} />
                        </div>
                        <div>
                            <Input type="number" min={0} aria-label={`Price of cost ${at + 1}, in eb`} value={c.cost} placeholder="Price" onChange={(e) => cost(at, { cost: e.target.value })} />
                        </div>
                        <div>
                            <Input type="number" min={1} max={999} aria-label={`How many of cost ${at + 1}`} value={c.quantity} placeholder="1" onChange={(e) => cost(at, { quantity: e.target.value })} />
                        </div>
                        <Button type="button" variant="ghost" size="icon" className="max-sm:absolute max-sm:top-0 max-sm:right-0" aria-label={`Take out cost ${at + 1}`} title="Take it out" onClick={() => set({ costs: d.costs.filter((_, i) => i !== at) })}>
                            <X aria-hidden />
                        </Button>
                    </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {d.costs.length < MAX_COSTS && (
                        <Button type="button" variant="outline" size="sm" onClick={() => set({ costs: [...d.costs, { name: '', cost: '', quantity: '1' }] })}>
                            <Plus aria-hidden /> Add a cost
                        </Button>
                    )}
                    {total > 0 && (
                        <p className="text-sm tabular-nums">
                            <Eb amount={total} /> in all
                        </p>
                    )}
                </div>
            </div>
        </>
    );
}

const ALREADY = 'already';
const LATER = 'later';
/** What it comes to, and what goes in as it starts. "Paid already": nothing to pay. "Not yet": the project waits for it. */
function usePayIn(runnerId: string, cost: number, enabled: boolean, custom: boolean) {
    const { data: choices, isPending } = useBankChoices(enabled);
    const accounts = (choices ?? []).filter((a) => a.runnerId === runnerId);
    const [picked, setPicked] = useState<string | null>(null);
    const [total, setTotal] = useState<string | null>(null);
    const [now, setNow] = useState<string | null>(null);
    const from = picked ?? accounts.find((a) => a.primary)?.id ?? (custom ? LATER : ALREADY);
    const account = accounts.find((a) => a.id === from);
    const comes = custom || total === null ? cost : wholeOf(total);
    const putNow = now ?? String(Math.max(0, Math.min(comes ?? 0, account?.balance ?? 0)));
    const amount = account ? wholeOf(putNow) : 0;
    const problem = comes === null ? 'Enter 0 or more for what it comes to.' : amount === null ? 'Enter 0 or more to put in now.' : amount > comes ? `It only comes to ${ebText(comes)}.` : account && amount > account.balance ? `${account.name} has ${ebText(account.balance)}. Put in less now, and the rest later.` : null;
    return {
        accounts,
        account,
        from,
        setPicked,
        custom,
        total: total ?? String(cost),
        setTotal,
        now: putNow,
        setNow,
        problem,
        ready: !isPending && !problem,
        body: { ...(!custom && { money: from === ALREADY ? 0 : comes }), pay: account && amount ? { accountId: account.id, amount } : null },
    };
}

function PayInFields({ paying: p, help }: { paying: ReturnType<typeof usePayIn>; help: string }) {
    return (
        <div className="space-y-2 border-t border-border pt-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1fr)_8.5rem_8.5rem]">
                <div className="col-span-2 sm:col-span-1">
                    <Label htmlFor="pay-from">Paid from</Label>
                    <Select id="pay-from" value={p.from} onChange={p.setPicked} options={[...p.accounts.map((a) => ({ value: a.id, label: a.name, hint: ebText(a.balance) })), { value: LATER, label: 'Not yet' }, ...(p.custom ? [] : [{ value: ALREADY, label: 'Paid already' }])]} />
                </div>
                {!p.custom && p.from !== ALREADY && (
                    <div>
                        <Label htmlFor="pay-total" help={help}>
                            It comes to
                        </Label>
                        <Input id="pay-total" type="number" min={0} value={p.total} onChange={(e) => p.setTotal(e.target.value)} />
                    </div>
                )}
                {p.account && (
                    <div>
                        <Label htmlFor="pay-now" help="any less than all of it, and the rest goes in later, from them or whoever they ask. the DT waits for it.">
                            Put in now
                        </Label>
                        <Input id="pay-now" type="number" min={0} value={p.now} onChange={(e) => p.setNow(e.target.value)} />
                    </div>
                )}
            </div>
            <FieldError>{p.problem}</FieldError>
        </div>
    );
}

/** What it takes, worked out before it starts */
interface Plan {
    roll: string;
    dv: number;
    rolls: number;
    dt: number;
    materials: number;
    makes?: string;
    /** What they pay, when that isn't the materials (Cost #2 came with the kit) */
    cost?: number;
}

export function StartDialog({ runner, invention, open, onOpenChange }: { runner: StartRunner; /** Opened from this one: only to make or fit it */ invention?: InventionView; open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>{open && <StartForm runner={runner} only={invention} onClose={() => onOpenChange(false)} />}</DialogContent>
        </Dialog>
    );
}

function StartForm({ runner, only, onClose }: { runner: StartRunner; only?: InventionView; onClose: () => void }) {
    const me = useUser();
    const navigate = useNavigate();
    const { data: as } = useCanInvent(runner.id);
    const { data: inventions } = useInventions();
    const kinds = useKinds();
    const owner: FileOwner = { kind: 'runners', id: runner.id };
    // Admins can start anything for anyone
    const can = useMemo(() => (me.isAdmin ? [{ as: 'Tech' as const, tables: [...HOMEBREW_KINDS] as HomebrewKind[] }] : (as?.can ?? [])), [as, me.isAdmin]);
    const byRank = as?.byRank ?? false;
    const known = useMemo(() => (only ? [only] : (inventions?.inventions ?? []).filter((i) => i.runner.id === runner.id && i.status === 'known' && hasBlueprint(i) && (me.isAdmin || !makeProblem(makerRole(i), i.table, jobKindOf(i), can, byRank)))), [only, inventions, runner.id, me.isAdmin, can, byRank]);
    const canFit = can.some((c) => c.as !== 'Medtech');
    const options = [
        { kind: 'make' as const, title: 'Make something', hint: "Fabrication, for what's in the compendium or their own inventions.", on: can.length > 0 },
        { kind: 'fit' as const, title: 'Fit an upgrade', hint: "Upgrade Expertise, with the book's upgrades or their own.", on: canFit || known.some((i) => i.upgrade) },
        { kind: 'custom' as const, title: 'Something else', hint: 'its own costs and DT, and no roll.', on: true },
        { kind: 'studio' as const, title: 'Studio project', hint: "a week at a time in the crew's Studio.", on: !!as?.studios.length },
    ].filter((o) => o.on);

    const [picked, setPicked] = useState<Kind | null>(only ? jobKindOf(only) : null);
    const kind = picked ?? options[0]?.kind ?? 'custom';
    // Make
    const [name, setName] = useState(only ? nameOf(only) : '');
    const [making, setMaking] = useState<string | null>(only ? `invention/${only.id}` : null);
    const [quantity, setQuantity] = useState('1');
    const [to, setTo] = useState('');
    // Fit
    const [upgrade, setUpgrade] = useState(only ? `invention/${only.id}` : '');
    const [which, setWhich] = useState('');
    const [item, setItem] = useState('');
    const [itemPrice, setItemPrice] = useState('');
    // Anything else
    const [custom, setCustom] = useState(() => toCustomDraft());
    const [song, setSong] = useState('');
    const [crewId, setCrewId] = useState('');

    const tables = useMemo(() => new Set(can.flatMap((c) => [...c.tables])), [can]);
    const makeable = useMemo(
        (): Suggestion[] => [
            ...known.filter((i) => !i.upgrade).map((i) => ({ value: nameOf(i), hint: 'invented', key: `invention/${i.id}` })),
            ...kinds.filter((k) => tables.has(k.kind as HomebrewKind)).flatMap((k) => k.entries.filter(canMake).map((e) => ({ value: e.name, hint: [KIND_BY_ID[k.kind].one, priceText(e)].filter(Boolean).join(' · '), key: `${k.kind}/${e.id}` }))),
        ],
        [known, kinds, tables],
    );
    const vehicleUpgrades = useMemo((): Suggestion[] => kinds.filter((k) => k.kind === 'vehicle-upgrades').flatMap((k) => k.entries.map((e) => ({ value: e.name }))), [kinds]);
    /** What it's fitted to: its price comes with it */
    const items = useMemo((): Suggestion[] => kinds.filter((k) => (HOMEBREW_KINDS as readonly string[]).includes(k.kind)).flatMap((k) => k.entries.map((e) => ({ value: e.name, hint: [KIND_BY_ID[k.kind].one, priceText(e)].filter(Boolean).join(' · '), key: `${k.kind}/${e.id}` }))), [kinds]);
    const entryOf = (key: string | null) => {
        const [table, id] = key?.split('/') ?? [];
        return kinds.find((k) => k.kind === table)?.entries.find((e) => e.id === id);
    };
    const inventionOf = (key: string | null) => known.find((i) => key === `invention/${i.id}`);

    const invention = kind === 'make' ? inventionOf(making) : kind === 'fit' ? inventionOf(upgrade) : undefined;
    const entry = kind === 'make' ? entryOf(making) : undefined;
    const book = kind === 'fit' && upgrade && !invention ? bookUpgrade(upgrade as BookUpgrade) : undefined;
    const table = (invention?.table ?? entry?.kind) as HomebrewKind | undefined;
    const n = wholeOf(quantity);
    const wrongCount = kind === 'make' && (n === null || n < 1 || n > MAX_BATCH);
    const price = wholeOf(itemPrice);
    const rank = as?.interfaceRank ?? null;

    const plan = ((): Plan | null => {
        if (kind === 'make' && wrongCount) return null;
        if (invention) {
            const shape = { ...invention, pricing: invention.pricing! };
            const p = planJob(shape, { quantity: kind === 'make' ? n! : 1, itemPrice: price });
            const earlier = invention.made + invention.projects.filter((x) => x.kind === 'fit').length;
            return p && { roll: jobBonus(makerRole(invention), jobKindOf(invention), invention.proposal.skill as string | undefined, rank), dv: p.dv, rolls: kind === 'make' ? n! : 1, dt: p.dt, materials: p.materials, cost: jobCost({ ...shape, made: earlier }, p), makes: kind === 'make' ? madeText({ name: nameOf(invention), spec: { yields: p.yields, unit: invention.table === 'drugs' ? 'dose' : undefined } }) : undefined };
        }
        if (entry && table) {
            const p = planEntry(entry, n!);
            return { roll: jobBonus(makerIn(table, can), 'make', TABLE_SKILL[table], rank), dv: p.dv, rolls: n!, dt: p.dt, materials: p.materials, makes: madeText({ name: entry.name, spec: { yields: p.yields, unit: table === 'drugs' && entry.unit === 'per dose' ? 'dose' : undefined } }) };
        }
        if (book) {
            const p = planUpgrade(upgrade as BookUpgrade, price);
            return p && { roll: jobBonus(makerIn('hardware', can), 'fit', undefined, rank), dv: p.dv, rolls: 1, dt: p.dt, materials: p.materials };
        }
        return null;
    })();

    const boxed = kind === 'make' && !!table && !noContainer(table);
    const { data: places, isError, error } = useQuery({ queryKey: [...inventoryKey(owner), 'places'], queryFn: () => api<InventoryPlace[]>(`${inventoryUrl(owner)}/places`), enabled: boxed });
    const boxes = (places ?? []).flatMap((p) => p.containers.map((c) => ({ value: c.id, label: c.name, detail: `${p.name}, ${c.room}`, owner: p.owner })));
    const box = boxes.find((b) => b.value === to);

    const own = readCustom(custom);
    const cost = kind === 'custom' ? own.total : plan ? (plan.cost ?? plan.materials) : 0;
    const paying = usePayIn(runner.id, cost, kind !== 'studio', kind === 'custom');

    const body = ((): ProjectStartRaw | null => {
        if (!paying.ready) return null;
        if (kind === 'custom') return own.body && { from: 'custom', runnerId: runner.id, ...own.body, pay: paying.body.pay };
        if (!plan || (boxed && !box)) return null;
        const container = box ? { owner: box.owner as { kind: 'runners' | 'crews'; id: string }, id: box.value } : null;
        if (kind === 'fit' && !item.trim()) return null;
        if (invention) return { from: 'invention', inventionId: invention.id, ...(kind === 'make' ? { quantity: n!, container } : { item: item.trim(), itemPrice: price }), ...paying.body };
        if (entry) return { from: 'entry', runnerId: runner.id, kind: table!, id: entry.id, quantity: n!, container, ...paying.body };
        if (book && (!book.price || which.trim())) return { from: 'upgrade', runnerId: runner.id, upgrade: upgrade as BookUpgrade, which: which.trim(), item: item.trim(), itemPrice: price, ...paying.body };
        return null;
    })();
    const start = useAction(
        () => api<ProjectView>('/api/projects', 'POST', body),
        (p) => (p.given >= p.money ? 'started. put the DT in.' : 'started. it needs its money first.'),
        (p) => {
            onClose();
            navigate(projectUrl(p.id));
        },
        PROJECT_SAVED,
    );
    const studio = as?.studios.find((s) => s.id === crewId) ?? as?.studios[0];
    const startStudio = useAction(() => api(`/api/crews/${studio!.id}/hq/projects`, 'POST', { runnerId: runner.id, name: song.trim() }), 'started. put a week in.', onClose, { invalidate: [['projects'], ['crews']] });
    const ready = kind === 'studio' ? !!song.trim() && !!studio : !!body;
    const busy = start.isPending || startStudio.isPending;
    if (!as) return <Loading>pulling records...</Loading>;

    const doses = invention?.table === 'drugs';
    const perBatch = invention?.pricing?.batch ?? 1;
    const lot = entry ? planEntry(entry, 1).yields : 1;
    return (
        <>
            <DialogTitle help="what it costs goes in first, then the DT. with a DV, they find out halfway whether it works: each roll that fails loses its part of that half, and keeps its materials.">{only ? `${kind === 'fit' ? 'Fit' : 'Make'} ${nameOf(only)}` : 'Start a project'}</DialogTitle>
            <form
                className="mt-4 space-y-4"
                onSubmit={(e) => {
                    e.preventDefault();
                    if (!ready || busy) return;
                    if (kind === 'studio') startStudio.mutate();
                    else start.mutate();
                }}
            >
                {!only && options.length > 1 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                        {options.map((o) => (
                            <Choice key={o.kind} active={kind === o.kind} onClick={() => setPicked(o.kind)} title={o.title} hint={o.hint} />
                        ))}
                    </div>
                )}

                {kind === 'make' && (
                    <>
                        {!only && (
                            <div>
                                <Label htmlFor="start-make" help="anything in the compendium with a price, in the tables they can make things in. pick it from the list.">
                                    Item
                                </Label>
                                <WithSource source={{ to: '/compendium', what: 'items' }}>
                                    <Combobox
                                        id="start-make"
                                        value={name}
                                        maxLength={80}
                                        placeholder="e.g. Heavy Pistol"
                                        suggestions={makeable}
                                        onChange={(v) => {
                                            setName(v);
                                            setMaking(null);
                                        }}
                                        onPick={(s) => {
                                            setName(s.value);
                                            setMaking(s.key ?? null);
                                        }}
                                    />
                                </WithSource>
                            </div>
                        )}
                        {(invention || entry) && (
                            <div className="grid grid-cols-[minmax(0,1fr)_7.5rem] gap-2">
                                <div>
                                    <Label htmlFor="start-to">Goes in</Label>
                                    {!boxed ? <p className="text-sm text-muted-foreground">Add it to the garage once it's made.</p> : isError ? <Say>{error.message}</Say> : !places ? <Loading>looking for space...</Loading> : boxes.length ? <Select id="start-to" value={to} onChange={setTo} placeholder="Pick where" options={boxes} /> : <Say>nowhere to put it. add a container on the inventory tab first.</Say>}
                                </div>
                                <div>
                                    <Label htmlFor="start-quantity" help={doses && perBatch > 1 ? `a batch makes ${perBatch} doses, with one roll.` : lot > 1 ? `each lot is ${lot}, with one roll.` : 'each is its own roll.'}>
                                        {doses ? (perBatch > 1 ? 'Batches' : 'Doses') : lot > 1 ? 'Lots' : 'How many'}
                                    </Label>
                                    <Input id="start-quantity" type="number" min={1} max={MAX_BATCH} value={quantity} onChange={(e) => setQuantity(e.target.value)} />
                                </div>
                            </div>
                        )}
                        {wrongCount && <FieldError>Enter a whole number from 1 to {MAX_BATCH}.</FieldError>}
                    </>
                )}

                {kind === 'fit' && (
                    <>
                        {!only && (
                            <div>
                                <Label htmlFor="start-upgrade" help="an item takes one upgrade, invented ones included.">
                                    Upgrade
                                </Label>
                                <Select id="start-upgrade" value={upgrade} onChange={setUpgrade} placeholder="Pick one" options={[...known.filter((i) => i.upgrade).map((i) => ({ value: `invention/${i.id}`, label: nameOf(i), detail: makesText({ ...i, proposal: i.proposal as EntryData }, KIND_BY_ID[i.table].one) })), ...(canFit ? BOOK_UPGRADES.filter((u) => can.some((c) => c.as === 'Tech') || u.key === 'slot' || u.key === 'simplify').map((u) => ({ value: u.key, label: u.name, detail: u.on })) : [])]} />
                                {book && !book.price && <p className="mt-1 text-xs text-muted-foreground">{book.text}</p>}
                            </div>
                        )}
                        {book?.price && (
                            <div>
                                <Label htmlFor="start-which" help="one that takes no more than Moto Rank 1. it counts as 1,000eb, whatever the vehicle costs.">
                                    Which one
                                </Label>
                                <Combobox id="start-which" value={which} maxLength={80} placeholder="e.g. NOS" suggestions={vehicleUpgrades} onChange={setWhich} />
                            </div>
                        )}
                        <div className={book?.price ? undefined : 'grid grid-cols-[minmax(0,1fr)_8rem] gap-2'}>
                            <div>
                                <Label htmlFor="start-item">Fitted to</Label>
                                <Combobox
                                    id="start-item"
                                    value={item}
                                    maxLength={120}
                                    placeholder={book?.price ? 'e.g. Compact Groundcar' : 'e.g. Militech Avenger'}
                                    suggestions={items}
                                    onChange={setItem}
                                    onPick={(s) => {
                                        setItem(s.value);
                                        const e = entryOf(s.key ?? null);
                                        const cost = e && canMake(e) ? ownPrice(e) : null;
                                        if (cost) setItemPrice(String(cost));
                                    }}
                                />
                            </div>
                            {!book?.price && (
                                <div>
                                    <Label htmlFor="start-price" help="the item's price, which sets the DV, the time and the materials.">
                                        Its price
                                    </Label>
                                    <Input id="start-price" type="number" min={1} value={itemPrice} placeholder="500" onChange={(e) => setItemPrice(e.target.value)} />
                                </div>
                            )}
                        </div>
                    </>
                )}

                {kind === 'custom' && <CustomFields value={custom} onChange={setCustom} />}

                {kind === 'studio' && (
                    <div className="grid gap-4">
                        <div>
                            <Label htmlFor="start-song" help="each week (7 DT) in the Studio adds +2 to the roll it's for.">
                                Name
                            </Label>
                            <Input id="start-song" value={song} maxLength={80} placeholder="e.g. Neon Requiem" onChange={(e) => setSong(e.target.value)} />
                        </div>
                        {(as.studios.length ?? 0) > 1 && (
                            <div>
                                <Label htmlFor="start-crew">Whose Studio</Label>
                                <Select id="start-crew" value={studio?.id ?? ''} onChange={setCrewId} options={as.studios.map((s) => ({ value: s.id, label: s.name }))} />
                            </div>
                        )}
                    </div>
                )}

                {plan && kind !== 'custom' && kind !== 'studio' && (
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-sm">
                        <dt className="text-muted-foreground">Roll</dt>
                        <dd>
                            <code className="text-primary">{checkRoll(plan.roll)}</code> vs DV{plan.dv}
                            {plan.rolls > 1 && `, ${plan.rolls} rolls`}
                        </dd>
                        <dt className="text-muted-foreground">Takes</dt>
                        <dd className="tabular-nums">{plan.dt} DT</dd>
                        <dt className="text-muted-foreground">Materials</dt>
                        <dd className="tabular-nums">
                            <Eb amount={plan.materials} />
                        </dd>
                        {plan.makes && (
                            <>
                                <dt className="text-muted-foreground">Makes</dt>
                                <dd className="wrap-anywhere">{plan.makes}</dd>
                            </>
                        )}
                    </dl>
                )}
                {(kind === 'custom' ? own.total > 0 : kind !== 'studio' && !!plan) && <PayInFields paying={paying} help={`the materials${invention?.route === 'commission' && kind === 'fit' ? '. the first one from a kit is Cost #1 only: Cost #2 was paid with the kit' : ''}. change it if you had some already, or got them for less.`} />}
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!ready || busy}>Start</Button>
                </div>
            </form>
        </>
    );
}

/** An item's own price, to fill in when it's picked */
const ownPrice = (e: Parameters<typeof planEntry>[0]) => e.cost ?? (e.price ? PRICE_CATEGORIES[e.price] : 0);
