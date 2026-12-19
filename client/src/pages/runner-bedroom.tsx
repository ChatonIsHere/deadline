import type { Entry } from '@shared/compendium';
import { homebrewEntry } from '@shared/compendium/homebrew';
import { type BedroomView, FURNISHING_EFFECTS, type FurnishingView, hasBedroom, MAX_FURNISHING_COST, MAX_FURNISHING_NAME, MAX_FURNISHING_NOTE, MAX_FURNISHINGS } from '@shared/furnishings';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ConfirmButton, Eb, FieldError, Loading, Say } from '@/components/common';
import { Text } from '@/components/ref-text';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useHiddenBooks } from '@/lib/addons';
import { api, useAction, useBankChoices, useRunner } from '@/lib/api';
import { useHomebrew } from '@/lib/homebrew';

const useBedroom = (runnerId: string | undefined) => useQuery({ queryKey: ['runners', runnerId, 'bedroom'], queryFn: () => api<BedroomView>(`/api/runners/${runnerId}/bedroom`), enabled: !!runnerId, retry: false });

/** A runner's bedroom: what they've furnished it with. Only their player and admins, and only while they live somewhere with a bed. */
export function RunnerBedroomPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { data: room } = useBedroom(runner?.id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner) || !hasBedroom(runner.downtime!.living)) return <Navigate to={`/runners/${runner.slug}`} replace />;

    return <RunnerPage runner={runner} label="BEDROOM">{room ? <Bedroom runner={runner} room={room} /> : <Loading>opening the door...</Loading>}</RunnerPage>;
}

function Bedroom({ runner, room }: { runner: RunnerView; room: BedroomView }) {
    const [adding, setAdding] = useState(false);
    const remove = useAction((f: FurnishingView) => api(`/api/runners/${runner.id}/bedroom/${f.id}`, 'DELETE'), 'taken out.');
    const full = room.furnishings.length >= MAX_FURNISHINGS;
    return (
        <Card className="max-w-3xl space-y-4">
            <CardTitle
                private
                help="furnish it from the compendium's home gear, or anything else. mostly for the look of the place, but a Hidden Compartment or Fire Safe goes in their inventory, and soundproofing is noted. it's all theirs, and moves when they do."
                actions={
                    <Button size="sm" disabled={full} title={full ? `${MAX_FURNISHINGS} at most.` : undefined} onClick={() => setAdding(true)}>
                        Furnish
                    </Button>
                }
            >
                Bedroom
            </CardTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <p className={overlineClass}>Where</p>
                    <p className="text-sm">{room.place ?? 'nowhere set'}</p>
                </div>
                {room.housemates.length > 0 && (
                    <div>
                        <p className={overlineClass}>Living there too</p>
                        <p className="text-sm">
                            {room.housemates.map((h, i) => (
                                <span key={h.id}>
                                    {i > 0 && ', '}
                                    <Link to={`/runners/${h.slug}`} className="text-primary underline underline-offset-2">
                                        {h.handle}
                                    </Link>
                                </span>
                            ))}
                        </p>
                    </div>
                )}
            </div>
            {room.furnishings.length ? (
                <ul className="space-y-3">
                    {room.furnishings.map((f) => (
                        <li key={f.id} className="flex flex-wrap items-start gap-x-3 gap-y-2 border-t border-border pt-3">
                            <div className="min-w-48 flex-1 space-y-1 text-sm">
                                <p>
                                    {f.entry ? (
                                        <Link to={`/compendium/${f.entry}`} className="text-primary underline underline-offset-2">
                                            {f.name}
                                        </Link>
                                    ) : (
                                        <span className="text-primary">{f.name}</span>
                                    )}
                                    {f.cost > 0 && (
                                        <>
                                            {' '}
                                            · <Eb amount={f.cost} />
                                        </>
                                    )}
                                </p>
                                {f.effect && <p className="text-xs text-accent">{f.effect}</p>}
                                {f.note && <p className="text-xs text-muted-foreground">{f.note}</p>}
                            </div>
                            <div className="ml-auto flex gap-2">
                                {f.container && (
                                    <Button asChild variant="outline" size="sm">
                                        <Link to={`/runners/${runner.slug}/inventory`}>Open in inventory</Link>
                                    </Button>
                                )}
                                <ConfirmButton
                                    size="sm"
                                    label="Take out"
                                    title={`Take out the ${f.name}?`}
                                    description={f.container ? `its container goes from the inventory too. it has to be empty. nothing comes back for it.` : 'nothing comes back for it.'}
                                    disabled={remove.isPending}
                                    onConfirm={() => remove.mutate(f)}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>bare walls. furnish it.</Say>
            )}
            {room.spent > 0 && (
                <p className="text-xs text-muted-foreground">
                    all in: <Eb amount={room.spent} />
                </p>
            )}
            <Dialog open={adding} onOpenChange={setAdding}>
                <DialogContent className="max-w-lg" aria-describedby={undefined}>
                    {adding && <FurnishForm runner={runner} onDone={() => setAdding(false)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

interface HomeGear {
    entry: Entry;
    price: number;
}

/** The compendium's home gear, the books' (those in play) and players' approved own, or null while it loads */
function useHomeGear(): HomeGear[] | null {
    const [book, setBook] = useState<HomeGear[] | null>(null);
    const hidden = useHiddenBooks();
    const live = useHomebrew().data?.live;
    useEffect(() => {
        let on = true;
        void import('@shared/compendium').then(({ ALL_ENTRIES, PRICE_CATEGORIES }) => {
            if (on) setBook(ALL_ENTRIES.filter(isHome).map((entry) => ({ entry, price: entry.cost ?? (entry.price ? PRICE_CATEGORIES[entry.price] : 0) })));
        });
        return () => {
            on = false;
        };
    }, []);
    return useMemo(() => {
        if (!book) return null;
        const own = (live ?? []).map(homebrewEntry).filter(isHome).map((entry) => ({ entry, price: entry.cost ?? 0 }));
        return [...book.filter((g) => !g.entry.sources.every((s) => hidden.has(s.book))), ...own];
    }, [book, hidden, live]);
}

const isHome = (e: Entry) => e.kind === 'gear' && e.category === 'Home';
const pathOf = (e: Entry) => `${e.kind}/${e.id}`;

/** Picking something for the bedroom: from the home gear by name (its price fills in), or anything typed. Paid from one of their accounts, or already. */
function FurnishForm({ runner, onDone }: { runner: RunnerView; onDone: () => void }) {
    const gear = useHomeGear();
    const [name, setName] = useState('');
    const [picked, setPicked] = useState<HomeGear | null>(null);
    const [cost, setCost] = useState('');
    const [note, setNote] = useState('');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const suggestions = useMemo<Suggestion[]>(() => (gear ?? []).map((g) => ({ value: g.entry.name, hint: g.price ? `${g.price.toLocaleString('en-GB')}eb${g.entry.unit ? ` ${g.entry.unit}` : ''}` : undefined, key: pathOf(g.entry) })), [gear]);
    const n = cost === '' ? 0 : Number(cost);
    const account = accounts.find((a) => a.id === accountId);
    const effect = picked && FURNISHING_EFFECTS[pathOf(picked.entry)];

    const pick = (g: HomeGear | null) => {
        setPicked(g);
        if (g) setCost(String(g.price));
    };
    const save = useAction(() => api(`/api/runners/${runner.id}/bedroom`, 'POST', { entry: picked ? pathOf(picked.entry) : null, name: name.trim(), cost: n, note: note.trim(), accountId: accountId || null }), account && n > 0 ? 'furnished, and paid for.' : 'furnished.', onDone);
    const submit = () => {
        if (!name.trim()) return setError('Name it, or pick something from the list.');
        if (!Number.isInteger(n) || n < 0 || n > MAX_FURNISHING_COST) return setError('Give what it cost in whole eb.');
        if (account && account.balance < n) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid for.`);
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
            <DialogTitle help="type three letters to find home gear in the compendium: its price fills in. anything else can be typed. pick an account to pay for it, or leave it as paid already.">Furnish {runner.handle}'s bedroom</DialogTitle>
            <div>
                <Label htmlFor="furnish-name" source={{ to: '/compendium/gear?cat=Home', what: 'furnishings' }}>What</Label>
                <Combobox
                    id="furnish-name"
                    value={name}
                    onChange={(v) => {
                        setName(v);
                        pick(gear?.find((g) => g.entry.name.toLowerCase() === v.trim().toLowerCase()) ?? null);
                    }}
                    onPick={(s) => pick(gear?.find((g) => pathOf(g.entry) === s.key) ?? null)}
                    suggestions={suggestions}
                    maxLength={MAX_FURNISHING_NAME}
                    placeholder="e.g. Desirous Decoration"
                />
            </div>
            {picked && (
                <div className="space-y-1 text-xs text-muted-foreground">
                    <p>
                        <Text>{picked.entry.text}</Text>
                    </p>
                    {effect && <p className="text-accent">{effect.container ? `goes in their inventory as a ${effect.container.name.toLowerCase()}.` : effect.effect}</p>}
                </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="furnish-cost">Cost</Label>
                    <Input id="furnish-cost" type="number" inputMode="numeric" min={0} max={MAX_FURNISHING_COST} value={cost} onChange={(e) => setCost(e.target.value)} after="eb" />
                </div>
                <div>
                    <Label htmlFor="furnish-from">Paid from</Label>
                    <Select id="furnish-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
                </div>
            </div>
            <div>
                <Label htmlFor="furnish-note">Note</Label>
                <Textarea id="furnish-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={MAX_FURNISHING_NOTE} placeholder="e.g. Behind the bookshelf" />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Furnish
                </Button>
            </div>
        </form>
    );
}
