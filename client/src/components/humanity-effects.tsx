import { periodName, signed } from '@shared/downtime';
import { applyHumanity } from '@shared/humanity';
import { fitsDice, GOOD_LIFE, type HumanityEffect, INCIDENTS, MONTHLY_EFFECTS, monthlyDice } from '@shared/humanity-effects';
import type { HumanityDue } from '@shared/schemas';
import type { QuinnRoll } from '@shared/dice';
import { useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';
import { Help } from '@/components/common';
import { RunnerAvatar } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { headingClass, overlineClass } from '@/components/ui/card';
import { DialogDescription, DialogTitle, Dialog, DialogContent } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useQuinnOn } from '@/lib/api';
import { cn } from '@/lib/utils';

/** The prompt's list, under the runners' key so their pages' saves refresh it too. */
export const HUMANITY_DUE_KEY = ['runners', 'humanity', 'due'];

const DICE_ROWS = [1, 2, 3];

/** The change and where it leaves them, "-7: 31 of 44", for a line under a form. */
const landing = (current: number, max: number, change: number) => `${signed(change)}: ${applyHumanity(current, max, change)} of ${max}`;

// Incidents: under Record a change, picked like downtime activities

/**
 * The Mission Kit's incident table, as cards to pick from: Loss first, then Gain, each by its dice.
 * Picking one asks what the dice came to (or Quinn rolls them).
 */
export function IncidentPicker({ onPick }: { onPick: (e: HumanityEffect) => void }) {
    const groups = [
        { side: 'loss' as const, title: 'Humanity Loss', items: INCIDENTS.filter((e) => e.side === 'loss') },
        { side: 'gain' as const, title: 'Humanity Gain', items: INCIDENTS.filter((e) => e.side === 'gain') },
    ];
    return (
        <div className="mt-3 space-y-4">
            {groups.map((g) => (
                <div key={g.side} className="space-y-1.5">
                    <p className={overlineClass}>{g.title}</p>
                    {/* Names whole, wrapping if they need to; the cards in a pair grow to the taller */}
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {g.items.map((e) => (
                            <li key={e.key}>
                                <button
                                    type="button"
                                    onClick={() => onPick(e)}
                                    className="cut-frame flex h-full w-full cursor-pointer flex-col gap-1 px-3 py-2.5 text-left [--cut:6px] [--frame:var(--color-border)] hover:[--frame:var(--color-primary)] focus-visible:[--frame:var(--color-accent)]"
                                >
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="text-sm leading-snug">{e.text}</span>
                                        <span className={cn('shrink-0 pt-0.5 font-display text-xs', e.side === 'loss' ? 'text-destructive' : 'text-primary')}>
                                            {e.side === 'loss' ? '−' : '+'}
                                            {e.dice}d6
                                        </span>
                                    </span>
                                    {e.limit && <span className="text-xs text-accent">once a {e.limit}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}

/** One incident picked: what its dice came to, or Quinn rolls them, with a note for the history. */
export function IncidentForm({ url, effect: e, current, max, canRoll, onDone, onBack }: { url: string; effect: HumanityEffect; current: number; max: number; canRoll: boolean; onDone: () => void; onBack: () => void }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    const dice = `${e.dice}d6`;
    const n = Number(amount);
    const valid = amount !== '' && fitsDice(e.dice, n);
    const sign = e.side === 'loss' ? -1 : 1;
    const word = e.side === 'loss' ? 'Loss' : 'Gain';
    const body = { effect: e.key, ...(note.trim() && { note: note.trim() }) };
    const record = useAction(() => api(`${url}/incident`, 'POST', { ...body, amount: n }), `${e.text}: humanity ${signed(sign * n)}.`, onDone, { invalidate: [HUMANITY_DUE_KEY] });
    const roll = useAction(
        () => api<{ roll: QuinnRoll | null }>(`${url}/incident`, 'POST', { ...body, roll: true }),
        (r) => `rolled ${r.roll?.total} on ${dice}: humanity ${signed(sign * (r.roll?.total ?? 0))}.`,
        onDone,
        { invalidate: [HUMANITY_DUE_KEY] },
    );
    const busy = record.isPending || roll.isPending;
    const submit = (ev: FormEvent) => {
        ev.preventDefault();
        if (valid) record.mutate();
    };
    return (
        <form onSubmit={submit}>
            <DialogTitle>{e.text}</DialogTitle>
            <DialogDescription className="text-sm">
                {e.detail ? `${e.detail} ` : ''}Humanity {word}: {dice}
                {e.side === 'gain' ? ', up to their maximum' : ''}.{e.limit ? ` Once a ${e.limit}.` : ''}
            </DialogDescription>
            <div className="mt-4 grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                <div>
                    <Label htmlFor="incident-amount">{dice} came to</Label>
                    <Input id="incident-amount" type="number" inputMode="numeric" min={e.dice} max={6 * e.dice} value={amount} onChange={(ev) => setAmount(ev.target.value)} placeholder={`${e.dice}–${6 * e.dice}`} autoFocus={!canRoll} />
                </div>
                <div>
                    <Label htmlFor="incident-note" help="anything to add for the history: who, where. optional.">
                        Note
                    </Label>
                    <Input id="incident-note" value={note} onChange={(ev) => setNote(ev.target.value)} maxLength={200} placeholder="Optional" />
                </div>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{valid ? `Humanity ${landing(current, max, sign * n)}.` : `Humanity now ${current} of ${max}.`}</p>
            <div className="mt-4 flex flex-wrap justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onBack}>
                    Back
                </Button>
                <Button type="submit" variant={canRoll ? 'outline' : 'default'} disabled={!valid || busy}>
                    Record
                </Button>
                {canRoll && (
                    <Button type="button" disabled={busy} onClick={() => roll.mutate()}>
                        Roll {dice} with Quinn
                    </Button>
                )}
            </div>
        </form>
    );
}

// Long Term Environmental Effects: each month, laid out as the table is, with a checkbox for each

/**
 * The month's Long Term Environmental Effects for one runner: the table, a checkbox for each
 * effect (the good life counts on its own), then what the Loss and Gain dice came to, or Quinn
 * rolls them. Nothing ticked records that nothing applied.
 */
export function EffectsForm({ url, handle, current, max, canRoll, suggested = [], onDone }: { url: string; handle: string; current: number; max: number; canRoll: boolean; /** Ticked to start with: what the board can tell (where and how they live, unpaid bills, a month without activities) */ suggested?: string[]; onDone?: () => void }) {
    const [ticked, setTicked] = useState<string[]>(suggested);
    const [loss, setLoss] = useState('');
    const [gain, setGain] = useState('');
    const dice = monthlyDice(ticked);
    const lossCount = MONTHLY_EFFECTS.filter((e) => e.side === 'loss' && ticked.includes(e.key)).length;
    const gainCount = MONTHLY_EFFECTS.filter((e) => e.side === 'gain' && ticked.includes(e.key)).length;
    const l = dice.loss ? Number(loss) : 0;
    const g = dice.gain ? Number(gain) : 0;
    const typed = (!dice.loss || (loss !== '' && fitsDice(dice.loss, l))) && (!dice.gain || (gain !== '' && fitsDice(dice.gain, g)));
    const none = !dice.loss && !dice.gain;
    const toggle = (key: string, on: boolean) => setTicked((now) => (on ? [...now, key] : now.filter((k) => k !== key)));
    const record = useAction(() => api<{ change: number }>(`${url}/effects`, 'POST', { effects: ticked, loss: l, gain: g }), (r) => (none ? `${handle}: nothing this month.` : `${handle}: humanity ${signed(r.change)}.`), onDone, { invalidate: [HUMANITY_DUE_KEY] });
    const roll = useAction(
        () => api<{ loss: QuinnRoll | null; gain: QuinnRoll | null; change: number }>(`${url}/effects`, 'POST', { effects: ticked, roll: true }),
        (r) => `${handle}: rolled ${[r.loss && `${r.loss.total} Loss`, r.gain && `${r.gain.total} Gain`].filter(Boolean).join(' and ')}, humanity ${signed(r.change)}.`,
        onDone,
        { invalidate: [HUMANITY_DUE_KEY] },
    );
    const busy = record.isPending || roll.isPending;
    const submit = (ev: FormEvent) => {
        ev.preventDefault();
        if (none || typed) record.mutate();
    };

    const cell = (side: 'loss' | 'gain', n: number) => {
        const items = MONTHLY_EFFECTS.filter((e) => e.side === side && e.dice === n);
        const good = side === 'gain' && n === GOOD_LIFE.dice;
        return (
            <ul className="space-y-1.5">
                {items.map((e) => (
                    <li key={e.key}>
                        <label className="flex cursor-pointer items-start gap-2 text-sm leading-snug">
                            <input type="checkbox" checked={ticked.includes(e.key)} onChange={(ev) => toggle(e.key, ev.target.checked)} className="mt-0.5" />
                            <span>{e.text}</span>
                        </label>
                    </li>
                ))}
                {good && (
                    // Counted, not ticked
                    <li className="text-sm leading-snug">
                        <span className={dice.goodLife ? 'text-primary' : 'text-muted-foreground'}>
                            {GOOD_LIFE.text}: {dice.goodLife ? 'counts' : `${gainCount} of ${GOOD_LIFE.needGains} Gain${lossCount >= GOOD_LIFE.lossesUnder ? `, and ${lossCount} Loss is too many` : ''}`}
                        </span>
                        <span className="block text-xs text-muted-foreground">four or more Gain at once with fewer than three Loss. it counts on its own.</span>
                    </li>
                )}
            </ul>
        );
    };

    return (
        <form onSubmit={submit} className="space-y-4">
            {/* As the table is: a row for each of 1d6, 2d6 and 3d6, Loss and Gain side by side. On a phone each row stacks. */}
            <div role="table" aria-label="Long Term Environmental Effects" className="cut-frame [--cut:8px] [--frame:var(--color-border)]">
                <div role="row" className="hidden grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] gap-4 border-b border-border px-4 py-2 sm:grid">
                    <span role="columnheader" className={overlineClass}>
                        Each month
                    </span>
                    <span role="columnheader" className={overlineClass}>
                        Humanity Loss
                    </span>
                    <span role="columnheader" className={overlineClass}>
                        Humanity Gain
                    </span>
                </div>
                {DICE_ROWS.map((n) => (
                    <div key={n} role="row" className="grid gap-3 border-b border-border px-4 py-3 last:border-b-0 sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] sm:gap-4">
                        <span role="rowheader" className="font-display text-sm">
                            {n}d6
                        </span>
                        <div role="cell">
                            <p className={cn(overlineClass, 'mb-1.5 sm:hidden')}>Loss</p>
                            {cell('loss', n)}
                        </div>
                        <div role="cell">
                            <p className={cn(overlineClass, 'mb-1.5 sm:hidden')}>Gain</p>
                            {cell('gain', n)}
                        </div>
                    </div>
                ))}
            </div>

            <div className="flex flex-wrap items-end gap-4">
                {dice.loss > 0 && (
                    <div className="w-36">
                        <Label htmlFor="effects-loss">Loss: {dice.loss}d6</Label>
                        <Input id="effects-loss" type="number" inputMode="numeric" min={dice.loss} max={6 * dice.loss} value={loss} onChange={(ev) => setLoss(ev.target.value)} placeholder={`${dice.loss}–${6 * dice.loss}`} />
                    </div>
                )}
                {dice.gain > 0 && (
                    <div className="w-36">
                        <Label htmlFor="effects-gain">Gain: {dice.gain}d6</Label>
                        <Input id="effects-gain" type="number" inputMode="numeric" min={dice.gain} max={6 * dice.gain} value={gain} onChange={(ev) => setGain(ev.target.value)} placeholder={`${dice.gain}–${6 * dice.gain}`} />
                    </div>
                )}
                <p className="min-w-0 flex-1 pb-2 text-sm text-muted-foreground">
                    {none ? 'nothing ticked: nothing changes.' : typed ? `Humanity ${landing(current, max, g - l)}.` : canRoll ? 'roll with Quinn, or type what you rolled.' : 'roll them and type what they came to.'}
                </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                {none ? (
                    <Button type="submit" disabled={busy}>
                        Nothing applied
                    </Button>
                ) : (
                    <>
                        <Button type="submit" variant={canRoll ? 'outline' : 'default'} disabled={!typed || busy}>
                            Record
                        </Button>
                        {canRoll && (
                            <Button type="button" disabled={busy} onClick={() => roll.mutate()}>
                                Roll with Quinn
                            </Button>
                        )}
                    </>
                )}
            </div>
        </form>
    );
}

/**
 * The first time a player is on the board after their month turns over (noon on the 1st, their
 * time): each of their runners' Long Term Environmental Effects, one after another. It can't be put
 * off: it stays until each one's done, at their maximum Humanity too (there's Loss to count).
 */
export function EffectsPrompt() {
    const { data: due } = useQuery({ queryKey: HUMANITY_DUE_KEY, queryFn: () => api<HumanityDue[]>('/api/runners/humanity/due'), staleTime: 60_000 });
    const quinnOn = useQuinnOn();
    if (!due?.length) return null;
    const r = due[0];
    return (
        <Dialog open onOpenChange={() => {}}>
            <DialogContent className="max-w-4xl" onEscapeKeyDown={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}>
                <DialogTitle help="the Mission Kit's Long Term Environmental Effects, worked out at the start of each month, after you pay your Lifestyle: tick each that applies. the board ticks the ones it can tell (where and how they live, unpaid bills, a month without activities) for you to check. Loss and Gain are rolled together, and Gain never takes them above their maximum. the good life counts on its own. it stays until each runner's done.">
                    Long term effects: {periodName(r.about)}
                </DialogTitle>
                <DialogDescription>Tick what applied in {periodName(r.about)}. The Kibble Lifestyle is the one about this month.</DialogDescription>
                <div className="mt-4 mb-3 flex items-center gap-3">
                    <RunnerAvatar runner={r} className="size-10" />
                    <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{r.handle}</p>
                        <p className="text-sm text-muted-foreground">
                            Humanity {r.current} of {r.max}
                        </p>
                    </div>
                    {due.length > 1 && <span className={headingClass}>{due.length - 1} more after</span>}
                </div>
                {/* A fresh table for each runner */}
                <EffectsForm key={r.id} url={`/api/runners/${r.id}/humanity`} handle={r.handle} current={r.current} max={r.max} canRoll={quinnOn} suggested={r.suggested} />
            </DialogContent>
        </Dialog>
    );
}

/** The card's reminder, for an admin or the player on the runner's page: this month's effects still to tick. */
export function EffectsDue({ about, onOpen }: { about: string; onOpen: () => void }) {
    return (
        // Blue: waiting on them
        <div className="cut-frame flex flex-wrap items-center gap-3 px-4 py-3 [--cut:8px] [--frame:var(--color-accent)]">
            <p className="min-w-0 flex-1 text-sm">
                {periodName(about)}'s long term effects are still to tick.{' '}
                <span className="ml-1 inline-block align-middle">
                    <Help>the Mission Kit's Long Term Environmental Effects: what the month just gone did to their Humanity, Loss and Gain together.</Help>
                </span>
            </p>
            <Button variant="accent" size="sm" onClick={onOpen}>
                Tick them
            </Button>
        </div>
    );
}
