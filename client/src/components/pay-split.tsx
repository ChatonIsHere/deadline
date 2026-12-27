import { splitGigPay } from '@shared/pay';
import { type BankAccountView, type CrewAccountView, MAX_BANK_AMOUNT, MAX_SPLITS, type RunnerBankView, type SplitTarget } from '@shared/schemas';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { type CSSProperties, useState } from 'react';
import { Eb, Help, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { headingClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { api, useAction } from '@/lib/api';
import { useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';
import { eb } from '@shared/money';

/** One colour per account, up to the 7 a runner holds. No red: that reads as a problem. */
export const ACCOUNT_COLOURS = ['#facc15', '#22d3ee', '#a78bfa', '#4ade80', '#fb923c', '#f472b6', '#60a5fa'] as const;

/** A crew account with its crew, as the pickers and tiles show it */
export interface CrewEnd extends CrewAccountView {
    crewId: string;
    crew: string;
    slug: string;
    founder: boolean;
    /** Its colour here, drawn striped so it never looks like one of the runner's own */
    colour: number;
}
export const crewEnds = (bank: RunnerBankView): CrewEnd[] =>
    bank.crews.flatMap((c) => c.accounts.map((a) => ({ ...a, crewId: c.crewId, crew: c.name, slug: c.slug, founder: c.founder }))).map((a, i) => ({ ...a, colour: i % ACCOUNT_COLOURS.length }));

/** A runner's share of a crew's HQ rent: money that sits in the crew's rent account but counts as theirs. Paid into, never out of. */
export interface ShareEnd {
    /** The crew's rent account */
    crewAccountId: string;
    crewId: string;
    crew: string;
    slug: string;
    balance: number;
    /** Their part of this month's rent: the share's goal */
    due: number;
    /** Owed in the rent account altogether: credit in it covers that much */
    owed: number;
    /** The rent account's colour if they see it, else the next free one */
    colour: number;
}
export const shareEnds = (bank: RunnerBankView): ShareEnd[] => {
    const crews = crewEnds(bank);
    return bank.crews
        .flatMap((c) => (c.rentShare ? [{ ...c.rentShare, crewId: c.crewId, crew: c.name, slug: c.slug }] : []))
        .map((s, i) => ({ ...s, colour: crews.find((f) => f.id === s.crewAccountId)?.colour ?? (crews.length + i) % ACCOUNT_COLOURS.length }));
};

/** A crew the runner's in, as a whole: what's paid to it goes through its income split. */
export interface ContributeEnd {
    crewId: string;
    crew: string;
    slug: string;
    /** What its income split's fill-first accounts still need; null: it fills none first */
    room: number | null;
    /** A colour after the crew accounts' and rent shares' */
    colour: number;
}
export const contributeEnds = (bank: RunnerBankView): ContributeEnd[] => {
    const used = crewEnds(bank).length + shareEnds(bank).length;
    return bank.crews.map((c, i) => ({ crewId: c.crewId, crew: c.name, slug: c.slug, room: c.contributeRoom, colour: (used + i) % ACCOUNT_COLOURS.length }));
};

/** The rent account of where the runner lives, if it has one, with what of it is theirs and their part of the rent. None or one. */
export const rentEnds = (bank: RunnerBankView) => {
    const account = bank.rent?.account;
    const mine = bank.rent?.people.find((p) => p.runner.id === bank.runner.id);
    return account ? [{ ...account, mine: mine?.balance ?? 0, due: mine?.due ?? 0 }] : [];
};

/** The fill for an account's colour: solid for the runner's own, striped for a crew's. */
export function colourFill(colour: number, crew = false): CSSProperties {
    const c = ACCOUNT_COLOURS[colour % ACCOUNT_COLOURS.length];
    return crew ? { background: `repeating-linear-gradient(135deg, ${c} 0 3px, transparent 3px 6px)`, boxShadow: `inset 0 0 0 1px ${c}` } : { background: c };
}

/** A small square of an account's colour. */
export function Swatch({ colour, crew = false, className }: { colour: number; crew?: boolean; className?: string }) {
    return <span aria-hidden className={cn('inline-block size-2.5 shrink-0', className)} style={colourFill(colour, crew)} />;
}

/** "account:<id>", "rent:<id>", "contribute:<crewId>" or "share:<rent account id>", as the pickers hold them */
const keyOf = (t: SplitTarget) => `${t.kind}:${t.id}`;
const targetOf = (key: string): SplitTarget => ({ kind: key.slice(0, key.indexOf(':')) as SplitTarget['kind'], id: key.slice(key.indexOf(':') + 1) });

/** Everything gig pay can go to besides the primary, by key: name, colour, and what its goal still needs. */
interface Place {
    key: string;
    name: string;
    colour: number;
    crew: boolean;
    goal: number | null;
    /** What its goal still needs; null for no goal */
    room: number | null;
    /** A crew as a whole: fills first up to what its income split's fill-first accounts need (room), or nothing if it has none (room null) */
    whole?: boolean;
}
/** Whether it can go in "fill first": an account with a goal, or a crew as a whole */
const fillsFirst = (p: Place) => p.whole || p.goal != null;
/** How much a percent share can put in it: up to its goal, or no limit for a crew as a whole (its room only stops filling first) */
const shareRoom = (p: Place | undefined) => (!p || p.whole ? null : p.room);
function placesOf(bank: RunnerBankView): Map<string, Place> {
    const own = bank.accounts.filter((a) => !a.closed && !a.primary);
    const room = (a: { goal: number | null; balance: number }) => (a.goal == null ? null : Math.max(0, a.goal - a.balance));
    return new Map([
        ...own.map((a): [string, Place] => [`account:${a.id}`, { key: `account:${a.id}`, name: a.name, colour: a.colour, crew: false, goal: a.goal, room: room(a) }]),
        // Their own part of the rent where they live
        ...rentEnds(bank).map((r): [string, Place] => [`rent:${r.id}`, { key: `rent:${r.id}`, name: r.name, colour: r.colour, crew: false, goal: r.due || null, room: r.due ? Math.max(0, r.due - r.mine) : null }]),
        // A crew as a whole: its income split divides what it gets between its accounts
        ...contributeEnds(bank).map((c): [string, Place] => [`contribute:${c.crewId}`, { key: `contribute:${c.crewId}`, name: `${c.crew} (the crew)`, colour: c.colour, crew: true, goal: null, room: c.room, whole: true }]),
        // Their own rent share, filling up to their part of the rent
        ...shareEnds(bank).map((s): [string, Place] => [
            `share:${s.crewAccountId}`,
            { key: `share:${s.crewAccountId}`, name: `${s.crew}: Rent share`, colour: s.colour, crew: true, goal: s.due, room: Math.max(0, s.due - s.balance) },
        ]),
    ]);
}

/**
 * How gig pay splits once the goals are filled: a bar of each share's percent in its account's
 * colour, and the primary's rest. With `legend`, names and percents under it.
 */
export function SplitBar({ bank, shares, legend = false, className }: { bank: RunnerBankView; shares?: { key: string; percent: number }[]; legend?: boolean; className?: string }) {
    const primary = bank.accounts.find((a) => a.primary && !a.closed);
    const places = placesOf(bank);
    const parts = (shares ?? bank.splits.map((s) => ({ key: keyOf(s.to), percent: s.percent }))).flatMap((s) => {
        const p = places.get(s.key);
        return p && s.percent > 0 ? [{ ...p, percent: s.percent }] : [];
    });
    if (!primary) return null;
    const rest = Math.max(0, 100 - parts.reduce((sum, p) => sum + p.percent, 0));
    const all = [...parts, ...(rest ? [{ key: 'primary', name: `${primary.name} (primary)`, colour: primary.colour, crew: false, percent: rest }] : [])];
    return (
        <div className={className}>
            <div className={cn('flex w-full overflow-hidden bg-muted', legend ? 'h-3' : 'h-1.5')} role="img" aria-label={all.map((p) => `${p.name} ${p.percent}%`).join(', ')}>
                {all.map((p) => (
                    <span key={p.key} style={{ width: `${p.percent}%`, ...colourFill(p.colour, p.crew) }} title={`${p.name}: ${p.percent}%`} />
                ))}
            </div>
            {legend && (
                <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    {all.map((p) => (
                        <li key={p.key} className="flex items-center gap-1.5">
                            <Swatch colour={p.colour} crew={p.crew} />
                            {p.name} {p.percent}%
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

/** The small button by Manage accounts, and the window it opens. */
export function PaySplitButton({ bank, className }: { bank: RunnerBankView; className?: string }) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button size="sm" variant="outline" className={className} onClick={() => setOpen(true)}>
                Gig pay split
            </Button>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help={`accounts in "fill first" get gig pay up to their goals, in order. then the shares take their percent of what's left, none past its goal, and the primary gets the rest. a crew gets it as a whole: its founders' income split divides it between the crew's accounts. goals only stop gig pay: money moved in by hand can go past them.`}>{bank.runner.handle}'s gig pay</DialogTitle>
                    {open && <PaySplitForm key={JSON.stringify([bank.priority, bank.splits])} bank={bank} onSaved={() => setOpen(false)} />}
                </DialogContent>
            </Dialog>
        </>
    );
}

function PaySplitForm({ bank, onSaved }: { bank: RunnerBankView; onSaved: () => void }) {
    const primary = bank.accounts.find((a) => a.primary && !a.closed) as BankAccountView;
    const places = placesOf(bank);
    const savedFirst = bank.priority.map(keyOf);
    const savedRows = bank.splits.map((s) => ({ key: keyOf(s.to), percent: String(s.percent) }));
    const [first, setFirst] = useState(savedFirst);
    const [rows, setRows] = useState(savedRows);
    const [example, setExample] = useState('1000');
    const changed = JSON.stringify([first, rows]) !== JSON.stringify([savedFirst, savedRows]);
    useUnsavedChanges(changed);

    const used = new Set([...first, ...rows.map((r) => r.key)]);
    const sum = rows.reduce((total, r) => total + (Number(r.percent) || 0), 0);
    const whole = (s: string) => Number.isInteger(Number(s)) && Number(s) > 0 && Number(s) <= 100;
    const valid = rows.every((r) => r.key && whole(r.percent)) && sum <= 100 && used.size === first.length + rows.length && first.every((k) => { const p = places.get(k); return !!p && fillsFirst(p); });
    const full = first.length + rows.length >= Math.min(MAX_SPLITS, places.size);
    const save = useAction(
        () => api(`/api/bank/runners/${bank.runner.id}/splits`, 'POST', { priority: first.map(targetOf), splits: rows.map((r) => ({ to: targetOf(r.key), percent: Number(r.percent) })) }),
        'gig pay split saved.',
        onSaved,
    );
    const set = (i: number, patch: Partial<(typeof rows)[number]>) => setRows((now) => now.map((r, n) => (n === i ? { ...r, ...patch } : r)));
    const move = (i: number, by: number) =>
        setFirst((now) => {
            const next = [...now];
            [next[i], next[i + by]] = [next[i + by], next[i]];
            return next;
        });
    const option = (p: Place): SelectOption => ({ value: p.key, label: p.name, hint: p.crew ? 'crew' : undefined, color: ACCOUNT_COLOURS[p.colour] });
    // A share can move up to fill first (and back): an account is in one list or the other, since one filled first is at its goal and a share couldn't add to it
    const inShares = new Set(rows.map((r) => r.key));
    const fillable = [...places.values()].filter((p) => !first.includes(p.key) && fillsFirst(p) && (!full || inShares.has(p.key)));
    const fillFirst = (k: string) => {
        setRows((now) => now.filter((r) => r.key !== k));
        setFirst((now) => [...now, k]);
    };
    const shareTo = (i: number, key: string) => {
        setFirst((now) => now.filter((k) => k !== key));
        set(i, { key });
    };
    const goalless = [...places.values()].filter((p) => !used.has(p.key) && !fillsFirst(p));
    const need = (p: Place) => (p.whole ? (p.room == null ? 'fills nothing first' : p.room === 0 ? 'full' : `needs ${eb(p.room)}`) : p.goal == null ? 'no goal' : p.room === 0 ? 'full' : `needs ${eb(p.room ?? 0)} of ${eb(p.goal)}`);

    if (!places.size) return <Say className="mt-4 block">all of it goes into {primary.name}. open another account, or join a crew, to split some off.</Say>;

    // What a job of the example's size would do now
    const pay = Math.max(0, Math.floor(Number(example) || 0));
    const shares = rows.filter((r) => places.has(r.key) && whole(r.percent));
    const preview = splitGigPay(
        pay,
        first.map((k) => places.get(k)?.room ?? null),
        shares.map((r) => ({ percent: Number(r.percent), room: shareRoom(places.get(r.key)) })),
    );
    const previewParts = [
        ...first.map((k, i) => ({ key: k, amount: preview.priority[i] })),
        ...shares.map((r, i) => ({ key: r.key, amount: preview.shares[i] })),
    ].filter((p) => p.amount > 0);

    return (
        <div className="mt-5 space-y-6">
            <section className="space-y-2">
                <h3 className={headingClass}>Fill first</h3>
                {first.length === 0 && <p className="text-sm text-muted-foreground">nothing yet. an account with a goal can be filled before the shares.</p>}
                <ol className="space-y-1.5">
                    {first.map((k, i) => {
                        const p = places.get(k);
                        return (
                            <li key={k} className="flex items-center gap-2">
                                <span className="w-4 text-right text-xs text-muted-foreground">{i + 1}</span>
                                {p && <Swatch colour={p.colour} crew={p.crew} />}
                                <span className="min-w-0 flex-1 truncate text-sm">{p?.name ?? 'an account that went'}</span>
                                <span className={cn('flex shrink-0 items-center gap-1.5 text-xs', p?.room === 0 ? 'text-success' : 'text-muted-foreground')}>
                                    {p ? need(p) : 'no goal'}
                                    {p?.whole && (
                                        <Help>
                                            {p.room == null
                                                ? `${p.name.replace(' (the crew)', '')}'s founders haven't picked accounts for the crew to fill first, so filling it first takes nothing for now. what's left goes on to the rest of the split.`
                                                : `what ${p.name.replace(' (the crew)', '')}'s fill-first accounts still need to reach their goals. the crew's income split divides what it gets between its accounts.`}
                                        </Help>
                                    )}
                                </span>
                                <Button variant="ghost" size="icon" disabled={i === 0} title="Fill sooner" aria-label={`Fill ${p?.name} sooner`} onClick={() => move(i, -1)}>
                                    <ArrowUp className="size-4" />
                                </Button>
                                <Button variant="ghost" size="icon" disabled={i === first.length - 1} title="Fill later" aria-label={`Fill ${p?.name} later`} onClick={() => move(i, 1)}>
                                    <ArrowDown className="size-4" />
                                </Button>
                                <Button variant="ghost" size="icon" title="Take it off" aria-label={`Take ${p?.name} off fill first`} onClick={() => setFirst((now) => now.filter((x) => x !== k))}>
                                    <X className="size-4" />
                                </Button>
                            </li>
                        );
                    })}
                </ol>
                {fillable.length > 0 && (
                    <Select
                        value=""
                        onChange={(k) => k && fillFirst(k)}
                        placeholder="Add an account to fill"
                        aria-label="Add an account to fill first"
                        options={fillable.map((p) => ({ ...option(p), hint: `${p.whole ? need(p) : p.room === 0 ? 'full' : `needs ${eb(p.room ?? 0)}`}${inShares.has(p.key) ? ' · moves from the shares' : ''}` }))}
                    />
                )}
                {goalless.length > 0 && <p className="text-xs text-muted-foreground">{goalless.map((p) => p.name).join(', ')}: set a goal in Manage accounts to fill {goalless.length === 1 ? 'it' : 'them'} first.</p>}
            </section>

            <section className="space-y-2">
                <h3 className={headingClass}>Then split what's left</h3>
                <ul className="space-y-2">
                    {rows.map((r, i) => {
                        const p = places.get(r.key);
                        return (
                            <li key={i} className="flex items-center gap-2">
                                {p ? <Swatch colour={p.colour} crew={p.crew} /> : <span className="size-2.5 shrink-0" />}
                                <Select
                                    value={r.key}
                                    onChange={(key) => shareTo(i, key)}
                                    options={[...places.values()]
                                        .filter((o) => o.key === r.key || !inShares.has(o.key))
                                        .map((o) => (first.includes(o.key) ? { ...option(o), hint: 'moves from fill first' } : option(o)))}
                                    placeholder="Pick an account"
                                    className="min-w-0 flex-1"
                                    aria-label={`Share ${i + 1}: account`}
                                />
                                <Input className="w-32 shrink-0" type="number" min={1} max={100} value={r.percent} onChange={(e) => set(i, { percent: e.target.value })} aria-label={`Share ${i + 1}: percent`} placeholder="%" />
                                <span className="text-sm text-muted-foreground">%</span>
                                <Button variant="ghost" size="icon" title="Remove" aria-label={`Remove share ${i + 1}`} onClick={() => setRows((now) => now.filter((_, n) => n !== i))}>
                                    <X className="size-4" />
                                </Button>
                            </li>
                        );
                    })}
                </ul>
                <p className={cn('text-sm', sum > 100 && 'text-destructive')}>{sum > 100 ? `the shares come to ${sum}%: more than all of it.` : `${primary.name} (primary) gets the other ${100 - sum}%.`}</p>
                {!full && (
                    <Button type="button" size="sm" variant="outline" onClick={() => setRows((now) => [...now, { key: '', percent: '' }])}>
                        Add a share
                    </Button>
                )}
                <SplitBar bank={bank} shares={shares.map((r) => ({ key: r.key, percent: Number(r.percent) }))} legend className="pt-2" />
            </section>

            <section className="space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                    <Label htmlFor="split-example">with a</Label>
                    <Input id="split-example" className="w-36" type="number" min={0} max={MAX_BANK_AMOUNT} value={example} onChange={(e) => setExample(e.target.value)} />
                    <span>eb job now:</span>
                </div>
                <ul className="space-y-1 text-sm">
                    {previewParts.map((p) => {
                        const place = places.get(p.key)!;
                        return (
                            <li key={p.key} className="flex items-center gap-2">
                                <Swatch colour={place.colour} crew={place.crew} />
                                <span className="flex-1 truncate">{place.name}</span>
                                <span className="tabular-nums"><Eb amount={p.amount} /></span>
                            </li>
                        );
                    })}
                    <li className="flex items-center gap-2">
                        <Swatch colour={primary.colour} />
                        <span className="flex-1 truncate">{primary.name} (primary)</span>
                        <span className="tabular-nums"><Eb amount={preview.primary} /></span>
                    </li>
                </ul>
            </section>

            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onSaved}>
                    Cancel
                </Button>
                <Button type="button" disabled={!changed || !valid || save.isPending} onClick={() => save.mutate()}>
                    Save
                </Button>
            </div>
        </div>
    );
}
