import { MAX_PLAN_COST, MAX_PLAN_ITEMS, MAX_PLAN_QUANTITY, type PlanInput, planInput, type PlanItemView, type PlansView, type PlanView } from '@shared/plans';
import type { CrewView } from '@shared/schemas';
import { Plus, X } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Eb, FieldError, Money } from '@/components/common';
import { KnownItem } from '@/components/inventory-items';
import { MentionBox } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { headingClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useUser } from '@/lib/api';
import { type Catalog, type CatalogItem, itemFacts, itemKey, useItemCatalog } from '@/lib/items';
import { useUnsavedForm } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** A cost dealt with: what it came to, and (founders) whether that comes out of the projects account. */
export function CheckForm({ url, item, account, onDone }: { url: string; item: PlanItemView; account: PlansView['account']; onDone: () => void }) {
    const [paid, setPaid] = useState(String(item.cost * item.quantity));
    const [from, setFrom] = useState(account ? 'account' : 'none');
    const n = Number(paid);
    const wrong = paid.trim() === '' || !Number.isInteger(n) || n < 0 || n > MAX_PLAN_COST;
    const pays = from === 'account' && !!account && !wrong && n > 0;
    const short = pays && account.balance !== null && n > account.balance;
    const check = useAction(() => api(url, 'PUT', { paid: n, fromAccount: from === 'account' }), pays ? `paid ${eb(n)}.` : 'checked off.', onDone);
    return (
        // The buttons step by 100, which the browser would otherwise hold typed amounts to as well
        <form
            noValidate
            className="mt-4 space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!wrong && !short) check.mutate();
            }}
        >
            <div>
                <Label htmlFor="check-paid">{item.quantity > 1 ? 'What they came to' : 'What it came to'}</Label>
                <Input id="check-paid" type="number" min={0} max={MAX_PLAN_COST} step={100} value={paid} onChange={(e) => setPaid(e.target.value)} />
                {wrong && <FieldError className="mt-1">Enter a whole number, zero or more.</FieldError>}
            </div>
            {account && (
                <div>
                    <Label htmlFor="check-from">Paid from</Label>
                    <Select
                        id="check-from"
                        value={from}
                        onChange={setFrom}
                        options={[
                            { value: 'account', label: account.name, hint: account.balance === null ? undefined : eb(account.balance) },
                            { value: 'none', label: 'Somewhere else', hint: 'no money moves' },
                        ]}
                    />
                    {short && <FieldError className="mt-1">{`${account.name} has ${eb(account.balance!)}. Pay some in first, or pick somewhere else.`}</FieldError>}
                </div>
            )}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button disabled={wrong || short || check.isPending}>{pays ? `Pay ${eb(n)}` : 'Check off'}</Button>
            </div>
        </form>
    );
}

/** Putting a project forward, or changing one (which votes again). `url` is where it's saved. A click outside doesn't close it: there's a lot to lose. */
export function PlanDialog({ crew, url, plan, onClose }: { crew: CrewView; url: string; plan?: PlanView; onClose: () => void }) {
    return (
        <Dialog open onOpenChange={(o) => !o && onClose()}>
            <DialogContent aria-describedby={undefined} className="max-w-2xl" onInteractOutside={(e) => e.preventDefault()}>
                <DialogTitle help={plan ? "the votes were for what it was, so saving clears them and it's voted on again." : 'list everything it costs, with why each is needed. type three letters to find something in the compendium, and its price fills in. the crew votes on it as it stands: changing it later starts the vote again.'}>
                    {plan ? `Edit ${plan.name}` : 'New project'}
                </DialogTitle>
                <PlanForm crew={crew} url={url} plan={plan} onClose={onClose} />
            </DialogContent>
        </Dialog>
    );
}

interface Line {
    key: number;
    name: string;
    reason: string;
    quantity: string;
    /** For one */
    cost: string;
    /** Which of the compendium's it is, picked from the list: some names are in two books at two prices */
    picked: string | null;
    /** The price filled in for it, so it can change with the name until someone types their own */
    filled: string | null;
}
const NEW = { name: '', reason: '', quantity: '1', cost: '', picked: null, filled: null };

const lineTotal = (l: Line) => (Number(l.cost) || 0) * (Number(l.quantity) || 0);

const pickKey = (i: CatalogItem) => (i.entry ? `${i.entry.kind}/${i.entry.id}` : i.name);
/** The compendium item a cost is, if it's one */
const knownOf = (catalog: Catalog | null, l: Pick<Line, 'name' | 'picked'>) => (l.picked && catalog?.items.find((i) => pickKey(i) === l.picked)) || catalog?.byName.get(itemKey(l.name)) || null;

function PlanForm({ crew, url, plan, onClose }: { crew: CrewView; url: string; plan?: PlanView; onClose: () => void }) {
    const me = useUser();
    const runners = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const [runnerId, setRunnerId] = useState(runners[0]?.id ?? '');
    const [name, setName] = useState(plan?.name ?? '');
    const [description, setDescription] = useState(plan?.description ?? '');
    const [lines, setLines] = useState<Line[]>(() => (plan ? plan.items.map((i, key) => ({ ...NEW, key, name: i.name, reason: i.reason, quantity: String(i.quantity), cost: String(i.cost) })) : [{ ...NEW, key: 0 }]));
    const catalog = useItemCatalog();
    const suggestions = useMemo<Suggestion[]>(() => (catalog?.items ?? []).map((i) => ({ value: i.name, hint: itemFacts(i), key: pickKey(i) })), [catalog]);
    const [error, setError] = useState('');
    useUnsavedForm({ name, description, lines });
    const save = useAction((input: PlanInput) => (plan ? api(url, 'PUT', input) : api(url, 'POST', { ...input, runnerId })), plan ? "changed. it's back to the vote." : "it's up for a vote.", onClose);

    const set = (key: number, patch: Partial<Line>) => setLines(lines.map((l) => (l.key === key ? { ...l, ...patch } : l)));
    // Typing a name it knows fills in the price, but never over one that was typed. Picking one always does.
    const setItem = (l: Line, name: string, picked: string | null) => {
        const price = knownOf(catalog, { name, picked })?.price;
        const filled = price ? String(price) : null;
        const ours = l.cost === '' || l.cost === l.filled;
        set(l.key, { name, picked, ...(ours || (picked && filled) ? { cost: filled ?? '', filled } : {}) });
    };
    const add = () => setLines([...lines, { key: Math.max(...lines.map((l) => l.key)) + 1, ...NEW }]);
    const total = lines.reduce((sum, l) => sum + lineTotal(l), 0);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        setError('');
        // A line left empty isn't a cost
        const filled = lines.filter((l) => l.name.trim() || l.reason.trim() || l.cost.trim());
        if (!filled.length) return setError('Add at least one cost. It can be zero.');
        for (const l of filled) {
            if (!l.name.trim()) return setError('Give every cost a name.');
            const many = Number(l.quantity);
            if (!Number.isInteger(many) || many < 1 || many > MAX_PLAN_QUANTITY) return setError(`Enter how many of ${l.name.trim()}: a whole number from 1 to ${MAX_PLAN_QUANTITY}.`);
            const n = Number(l.cost);
            if (!l.cost.trim() || !Number.isInteger(n) || n < 0) return setError(`Enter what ${l.name.trim()} costs: a whole number, zero or more.`);
        }
        const result = planInput.safeParse({ name, description, items: filled.map((l) => ({ name: l.name, reason: l.reason, quantity: Number(l.quantity), cost: Number(l.cost) })) });
        if (!result.success) return setError(firstIssue(result.error));
        save.mutate(result.data);
    };

    return (
        <form noValidate onSubmit={submit} className="mt-4 space-y-4">
            <div className={cn('grid gap-4', !plan && runners.length > 1 && 'sm:grid-cols-2')}>
                <div>
                    <Label htmlFor="plan-name">Name</Label>
                    <Input id="plan-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. Guns on the roof" />
                </div>
                {!plan && runners.length > 1 && (
                    <div>
                        <Label htmlFor="plan-as">Put forward by</Label>
                        <Select id="plan-as" value={runnerId} onChange={setRunnerId} options={runners.map((r) => ({ value: r.id, label: r.handle }))} />
                    </div>
                )}
            </div>
            <div>
                <Label htmlFor="plan-description">Description</Label>
                <MentionBox id="plan-description" rows={4} value={description} onChange={setDescription} maxLength={2000} placeholder="What it is, and what the crew gets out of it" />
            </div>
            <fieldset className="space-y-3">
                <legend className={cn(headingClass, 'mb-2')}>Costs</legend>
                {lines.map((l, i) => {
                    const known = knownOf(catalog, l);
                    const id = `plan-cost-${l.key}`;
                    return (
                        <div key={l.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)_auto] gap-2 border-b border-border pb-4 sm:grid-cols-[minmax(0,1fr)_7rem_9.5rem_auto]">
                            <div className="col-span-2 sm:col-span-1">
                                <Label htmlFor={`${id}-what`}>What</Label>
                                <WithSource source={{ to: '/compendium', what: 'items' }}>
                                    <Combobox
                                        id={`${id}-what`}
                                        aria-label={`Cost ${i + 1}: what`}
                                        value={l.name}
                                        onChange={(name) => setItem(l, name, null)}
                                        onPick={(s) => setItem(l, s.value, s.key ?? null)}
                                        suggestions={suggestions}
                                        maxLength={80}
                                        placeholder="e.g. Automated Turret"
                                    />
                                </WithSource>
                            </div>
                            <div>
                                <Label htmlFor={`${id}-quantity`}>How many</Label>
                                <Input id={`${id}-quantity`} aria-label={`Cost ${i + 1}: how many`} type="number" min={1} max={MAX_PLAN_QUANTITY} value={l.quantity} onChange={(e) => set(l.key, { quantity: e.target.value })} />
                            </div>
                            <div className="col-span-2 sm:col-span-1">
                                <Label htmlFor={`${id}-each`}>Price each</Label>
                                <Input id={`${id}-each`} aria-label={`Cost ${i + 1}: price each`} type="number" min={0} max={MAX_PLAN_COST} step={100} value={l.cost} onChange={(e) => set(l.key, { cost: e.target.value })} placeholder="eb" />
                            </div>
                            {(known || Number(l.quantity) > 1) && (
                                <div className="col-span-full space-y-1">
                                    {known && <KnownItem known={known} />}
                                    {Number(l.quantity) > 1 && (
                                        <p className="text-right text-xs text-muted-foreground">
                                            comes to <Eb amount={lineTotal(l)} className="text-foreground" />
                                        </p>
                                    )}
                                </div>
                            )}
                            <div className="col-span-full">
                                <Label htmlFor={`${id}-why`}>Why it's needed</Label>
                                <Input id={`${id}-why`} aria-label={`Cost ${i + 1}: why it's needed`} value={l.reason} onChange={(e) => set(l.key, { reason: e.target.value })} maxLength={300} />
                            </div>
                            <Button type="button" variant="ghost" size="icon" className="col-start-3 row-start-1 self-end sm:col-start-4" title="Remove" aria-label={`Remove cost ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines(lines.filter((x) => x.key !== l.key))}>
                                <X />
                            </Button>
                        </div>
                    );
                })}
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Button type="button" variant="outline" size="sm" disabled={lines.length >= MAX_PLAN_ITEMS} onClick={add}>
                        <Plus /> Add cost
                    </Button>
                    <p className="flex items-baseline gap-2 text-sm text-muted-foreground">
                        Total <Money amount={total} className="text-lg" />
                    </p>
                </div>
            </fieldset>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>
                    Cancel
                </Button>
                <Button disabled={save.isPending || !name.trim()}>{plan ? 'Save and vote again' : 'Put to the vote'}</Button>
            </div>
        </form>
    );
}
