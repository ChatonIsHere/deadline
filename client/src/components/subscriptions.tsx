import type { Entry } from '@shared/compendium';
import type { RunnerView } from '@shared/schemas';
import { MAX_SUBSCRIPTION_COST, MAX_SUBSCRIPTIONS, periodOfUnit, type SubscriptionPeriod, type SubscriptionView } from '@shared/subscriptions';
import { useMemo, useState } from 'react';
import { ConfirmButton, Eb, FieldError, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useSubscriptions } from '@/lib/api';
import { type PickedEntry, pathOf, useEntriesWhere } from '@/lib/entry-pick';

/** The compendium's things paid for by the month or the year */
const isSubscription = (e: Entry) => periodOfUnit(e.unit) !== null;

const PERIODS: { value: SubscriptionPeriod; label: string }[] = [
    { value: 'month', label: 'A month' },
    { value: 'year', label: 'A year' },
];
const per = (p: SubscriptionPeriod) => (p === 'month' ? 'a month' : 'a year');

/** "paid to November 2027", for a yearly one */
const throughText = (month: string) => {
    const [y, m] = month.split('-').map(Number);
    return `paid to ${new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}`;
};

/** On the Lifestyle page: what the runner pays for every month or year, which the month start puts on their bill */
export function SubscriptionsCard({ runner }: { runner: RunnerView }) {
    const { data } = useSubscriptions(runner.id);
    const [editing, setEditing] = useState<SubscriptionView | 'new' | null>(null);
    const remove = useAction((id: string) => api(`/api/runners/${runner.id}/subscriptions/${id}`, 'DELETE'), 'subscription ended.');
    if (!data) return null;
    const list = data.subscriptions;
    return (
        <Card className="space-y-3">
            <CardTitle
                help="trauma team, apps, an NCART pass, licences: anything paid every month or year. the month start adds them to the bill with rent and lifestyle, so they're paid, owed or (skipping a month with no game) handed back with it. a yearly one is charged in the month it runs out. some are free with a good enough lifestyle, or paid by an exec's corp."
                actions={
                    <Button size="sm" onClick={() => setEditing('new')} disabled={list.length >= MAX_SUBSCRIPTIONS}>
                        Add a subscription
                    </Button>
                }
            >
                Subscriptions
            </CardTitle>
            {!list.length ? (
                <Say>none.</Say>
            ) : (
                <ul className="space-y-3">
                    {list.map((s) => (
                        <li key={s.id} className="flex flex-wrap items-start gap-x-3 gap-y-2">
                            <div className="min-w-0 flex-1">
                                <p className="text-sm">{s.name}</p>
                                <p className="text-sm text-muted-foreground">
                                    {s.free ?? (s.period === 'year' && s.paidThrough ? throughText(s.paidThrough) : per(s.period))}
                                    {s.note && ` · ${s.note}`}
                                </p>
                            </div>
                            <span className={s.free ? 'text-sm text-muted-foreground line-through' : 'text-sm'}>
                                <Eb amount={s.cost} /> {per(s.period)}
                            </span>
                            <div className="flex gap-2">
                                <Button size="sm" variant="outline" onClick={() => setEditing(s)}>
                                    Change
                                </Button>
                                <ConfirmButton size="sm" label="End it" title={`End ${s.name}?`} description="it comes off next month's bill. what's been paid stays paid." disabled={remove.isPending} onConfirm={() => remove.mutate(s.id)} />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
            {list.length > 0 && (
                <p className="border-t border-border pt-3 text-sm">
                    <Eb amount={data.nextMonth} /> on next month's bill.
                </p>
            )}
            <Dialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {editing && <SubscriptionForm runner={runner} editing={editing === 'new' ? null : editing} onDone={() => setEditing(null)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

function SubscriptionForm({ runner, editing, onDone }: { runner: RunnerView; editing: SubscriptionView | null; onDone: () => void }) {
    const entries = useEntriesWhere(isSubscription);
    const [name, setName] = useState(editing?.name ?? '');
    const [entry, setEntry] = useState<string | null>(editing?.entry ?? null);
    const [cost, setCost] = useState(editing ? String(editing.cost) : '');
    const [period, setPeriod] = useState<SubscriptionPeriod>(editing?.period ?? 'month');
    const [covered, setCovered] = useState(editing?.covered ?? false);
    const [note, setNote] = useState(editing?.note ?? '');
    const [error, setError] = useState('');
    const suggestions = useMemo<Suggestion[]>(() => (entries ?? []).map((g) => ({ value: g.entry.name, hint: `${g.price.toLocaleString('en-GB')}eb ${per(periodOfUnit(g.entry.unit)!)}`, key: pathOf(g.entry) })), [entries]);
    const pick = (g: PickedEntry | undefined) => {
        setEntry(g ? pathOf(g.entry) : null);
        if (!g) return;
        if (g.price) setCost(String(g.price));
        setPeriod(periodOfUnit(g.entry.unit)!);
    };
    const n = cost === '' ? NaN : Number(cost);
    const url = `/api/runners/${runner.id}/subscriptions`;
    const body = () => ({ entry, name: name.trim(), cost: n, period, covered, note: note.trim() });
    const save = useAction(() => (editing ? api(`${url}/${editing.id}`, 'PUT', body()) : api(url, 'POST', body())), editing ? 'subscription changed.' : 'subscription added.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return setError('Name it, or pick one from the list.');
                if (!Number.isInteger(n) || n < 0 || n > MAX_SUBSCRIPTION_COST) return setError('Give what it costs in whole eb.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="type three letters to find one in the compendium: its price and how often fill in. anything else can be typed.">{editing ? `Change ${editing.name}` : 'Add a subscription'}</DialogTitle>
            <div>
                <Label htmlFor="sub-name">
                    What
                </Label>
                <WithSource source={{ to: '/compendium/gear', what: 'gear and services' }}>
                    <Combobox
                        id="sub-name"
                        value={name}
                        onChange={(v) => {
                            setName(v);
                            pick(entries?.find((g) => g.entry.name.toLowerCase() === v.trim().toLowerCase()));
                        }}
                        onPick={(s) => pick(entries?.find((g) => pathOf(g.entry) === s.key))}
                        suggestions={suggestions}
                        maxLength={80}
                        placeholder="e.g. Trauma Team (Silver)"
                    />
                </WithSource>
            </div>
            <div className="grid grid-cols-2 gap-3">
                <div>
                    <Label htmlFor="sub-cost">Cost</Label>
                    <Input id="sub-cost" type="number" inputMode="numeric" min={0} max={MAX_SUBSCRIPTION_COST} value={cost} onChange={(e) => setCost(e.target.value)} after="eb" />
                </div>
                <div>
                    <Label htmlFor="sub-period">Every</Label>
                    <Select id="sub-period" value={period} onChange={(p) => setPeriod(p as SubscriptionPeriod)} options={PERIODS} />
                </div>
            </div>
            <div>
                <Label htmlFor="sub-covered" help="someone else pays it (a corp, a patron, family): it stays on the list and costs them nothing.">
                    Paid by
                </Label>
                <Select id="sub-covered" value={covered ? 'other' : 'self'} onChange={(v) => setCovered(v === 'other')} options={[{ value: 'self', label: runner.handle }, { value: 'other', label: 'Someone else' }]} />
            </div>
            <div>
                <Label htmlFor="sub-note">Note</Label>
                <Input id="sub-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Card on their Agent" />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    {editing ? 'Save changes' : 'Add it'}
                </Button>
            </div>
        </form>
    );
}
