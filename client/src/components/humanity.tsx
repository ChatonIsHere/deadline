import { periodName, signed } from '@shared/downtime';
import { BORGWARE_MAX_LOSS, chromeLoss, chromeRoom, CYBERWARE_MAX_LOSS, empFromHumanity, humanityMaxFrom, MAX_CYBERWARE, MAX_HUMANITY, pieceLoss, shiftLoss } from '@shared/humanity';
import type { HumanityView, RunnerView } from '@shared/schemas';
import { HUMANITY_LOSS_DICE, type HumanityLossDice, type QuinnRoll } from '@shared/dice';
import { DropdownMenu as M } from 'radix-ui';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Help, Say } from '@/components/common';
import { Minus, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { MoreMenu } from '@/components/ui/menu';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { EffectsDue, EffectsForm, IncidentForm, IncidentPicker } from '@/components/humanity-effects';
import type { HumanityEffect } from '@shared/humanity-effects';
import { Input, Label, stepButtonClass, WithSource } from '@/components/ui/input';
import { optionClass, panelClass } from '@/components/ui/select';
import { api, useAction, useHumanityHistory, useQuinnOn, useUser } from '@/lib/api';
import { itemKey, useItemCatalog } from '@/lib/items';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

/** The card's thirds: a number row and a label row of the same heights in each */
const third = 'grid grid-rows-[3rem_1.5rem] items-center justify-items-center px-2 sm:px-4';
const bigNumber = 'font-display text-4xl leading-none';
const underNumber = 'flex items-center whitespace-nowrap text-xs text-muted-foreground [&>div]:mb-0';

const KIND_LABEL: Record<HumanityView['entries'][number]['kind'], string> = { monthly: 'Month start', crew: 'Crew', change: 'Recorded', set: 'Set', cyberware: 'Cyberware', incident: 'Incident', environment: 'Long term' };

/**
 * A runner's Humanity: now and its maximum, what living does to it each month, this month's crew
 * Morale Boost roll to record, and changes recorded by hand. Only their player and admins get it.
 */
export function HumanityCard({ runner }: { runner: RunnerView }) {
    const h = runner.humanity;
    // Roll with Quinn on, and their own runner: Quinn rolls in their name
    const me = useUser();
    const quinnOn = useQuinnOn();
    const canRoll = quinnOn && runner.ownerId === me.id;
    // Correcting it, or recording a change, in a window so the card doesn't change shape
    const [panel, setPanel] = useState<'correct' | 'change' | 'effects' | 'log' | null>(null);
    // An incident picked under Record a change
    const [incident, setIncident] = useState<HumanityEffect | null>(null);
    if (!h) return null;
    const url = `/api/runners/${runner.id}/humanity`;
    const tracked = h.current !== null && h.max !== null;

    return (
        <Card className="space-y-4" data-tour="lifestyle-humanity">
            <CardTitle
                private
                actions={
                    tracked && (
                        <>
                            {/* The whole history under More, as on Downtime; Edit, then the main thing (recording a change) at the edge */}
                            {h.more && <MoreMenu items={[{ key: 'log', label: 'History', hint: 'every change, newest first', onSelect: () => setPanel('log') }]} />}
                            <Button variant="outline" size="sm" onClick={() => setPanel('correct')}>
                                Edit
                            </Button>
                            <Button size="sm" onClick={() => setPanel('change')}>
                                Record a change
                            </Button>
                        </>
                    )
                }
                help="set it up once from the character sheet: original Humanity, cyberware (and borgware, if they have any) and Humanity now. living and lifestyle change it at noon on the 1st, your time, then you tick the month's long term effects, never past the maximum (original Humanity, less 2 for each piece of cyberware and 4 for each of borgware, or what you set by hand under Edit for chrome that costs less). EMP is a tenth of Humanity now. you roll and record what you got, or switch on Roll with Quinn on the Me page and Quinn rolls for you.">
                Humanity
            </CardTitle>

            {!tracked ? (
                <HumanityForm url={url} h={h} button="Start tracking" onDone={() => undefined} />
            ) : (
                // Humanity now of its maximum, the cyberware count (and borgware, if they count it), and
                // the EMP it leaves. Each has the same number row and label row, so the numbers sit on one line.
                // Columns of one width, so the numbers are evenly spaced. Four in a narrow card don't fit:
                // two by two until the card has room for a row
                <div className="@container">
                    <div className={cn('grid py-2 text-center', h.borgwareOn ? 'grid-cols-2 gap-y-4 @md:grid-cols-4 @md:gap-y-0' : 'grid-cols-3')}>
                        <div className={third}>
                            <span className={cn(bigNumber, 'text-primary')}>{h.current}</span>
                            <span className={underNumber}>out of {h.max}</span>
                        </div>
                        <CyberwareCounter runnerId={runner.id} h={h} canRoll={canRoll} />
                        {h.borgwareOn && <CyberwareCounter runnerId={runner.id} h={h} borg canRoll={canRoll} />}
                        <div className={third}>
                            <span className={bigNumber}>{empFromHumanity(h.current!)}</span>
                            <span className={underNumber}>EMP</span>
                        </div>
                    </div>
                </div>
            )}
            <Dialog open={panel === 'correct'} onOpenChange={(open) => setPanel(open ? 'correct' : null)}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help="from the character sheet: original Humanity, cyberware (and borgware) with Humanity Loss, and Humanity now.">Edit Humanity</DialogTitle>
                    <div className="mt-4">{panel === 'correct' && <HumanityForm url={url} h={h} button="Save" onDone={() => setPanel(null)} />}</div>
                </DialogContent>
            </Dialog>
            <Dialog
                open={panel === 'change'}
                onOpenChange={(open) => {
                    setPanel(open ? 'change' : null);
                    if (!open) setIncident(null);
                }}
            >
                {/* Room for the incidents two to a row with their names whole */}
                <DialogContent className="max-w-3xl" aria-describedby={undefined}>
                    {panel === 'change' &&
                        (incident ? (
                            <IncidentForm
                                key={incident.key}
                                url={url}
                                effect={incident}
                                current={h.current ?? 0}
                                max={h.max ?? 0}
                                canRoll={canRoll}
                                onBack={() => setIncident(null)}
                                onDone={() => {
                                    setIncident(null);
                                    setPanel(null);
                                }}
                            />
                        ) : (
                            <>
                                <DialogTitle help="negative for a loss (trauma, a new piece of cyberware's Humanity Loss), positive for a gain (therapy).">Record a Humanity change</DialogTitle>
                                <div className="mt-4">
                                    <ChangeForm url={url} current={h.current ?? 0} max={h.max ?? 0} onDone={() => setPanel(null)} />
                                </div>
                                <section className="mt-5 space-y-2 border-t border-border pt-4">
                                    <div className="flex items-center gap-2">
                                        <h3 className={headingClass}>Or an incident</h3>
                                        <Help end>{`the Mission Kit's Humanity Loss and Gain incidents, which count when they happen. pick one to roll its dice: ${canRoll ? 'Quinn rolls them, or you type what you rolled.' : 'roll them and type what they came to.'} the list is examples: anything else goes in the change above.`}</Help>
                                    </div>
                                    <IncidentPicker onPick={setIncident} />
                                </section>
                            </>
                        ))}
                </DialogContent>
            </Dialog>
            <Dialog open={panel === 'effects'} onOpenChange={(open) => setPanel(open ? 'effects' : null)}>
                <DialogContent className="max-w-4xl" aria-describedby={undefined}>
                    <DialogTitle help="the Mission Kit's Long Term Environmental Effects, worked out at the start of each month for the month just gone: tick each that applies: the board ticks the ones it can tell from where and how they live, unpaid bills and a month without activities, for you to check. the Kibble Lifestyle is the one about this month. Loss and Gain are rolled together, and the good life counts on its own.">
                        Long term effects{h.effectsDue && `: ${periodName(h.effectsDue)}`}
                    </DialogTitle>
                    <div className="mt-4">{panel === 'effects' && <EffectsForm url={url} handle={runner.handle} current={h.current ?? 0} max={h.max ?? 0} canRoll={canRoll} suggested={h.effectsSuggested} onDone={() => setPanel(null)} />}</div>
                </DialogContent>
            </Dialog>

            {tracked && h.pending !== null && <ApplyMonthly url={url} change={h.pending} />}
            {tracked && h.effectsDue && <EffectsDue about={h.effectsDue} onOpen={() => setPanel('effects')} />}
            {tracked && h.restore && <RestoreForm url={url} dice={h.restore.dice} max={h.restore.max} canRoll={canRoll} />}
            {h.restored !== null && <p className="text-sm">This month's crew Morale Boost roll: {h.restored}.</p>}

            {/* The latest three; the whole history in a window */}
            {h.entries.length > 0 && (
                <section className="space-y-2 border-t border-border pt-3">
                    <h3 className={headingClass}>Latest</h3>
                    <EntryList entries={h.entries} />
                </section>
            )}
            <Dialog open={panel === 'log'} onOpenChange={(open) => setPanel(open ? 'log' : null)}>
                <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                    <DialogTitle help="every change, newest first.">Humanity history</DialogTitle>
                    <div className="mt-4">{panel === 'log' && <History runnerId={runner.id} />}</div>
                </DialogContent>
            </Dialog>
        </Card>
    );
}

/** Changes to Humanity, newest first. */
function EntryList({ entries }: { entries: HumanityView['entries'] }) {
    const tz = useTimeZone();
    return (
        <ul className="space-y-2">
            {entries.map((e) => (
                <li key={e.id} className="flex items-start gap-3 text-sm">
                    <span className={cn('w-10 shrink-0 text-right font-display', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{signed(e.amount)}</span>
                    <span className="min-w-0 flex-1">
                        <span className="break-words">{e.note ?? KIND_LABEL[e.kind]}</span>
                        <span className="block text-xs text-muted-foreground">
                            {KIND_LABEL[e.kind]} · {formatDay(e.at, tz)}
                        </span>
                    </span>
                </li>
            ))}
        </ul>
    );
}

/** The whole history, for the window. */
function History({ runnerId }: { runnerId: string }) {
    const { data, isError } = useHumanityHistory(runnerId);
    if (isError) return <Say>couldn't pull the history.</Say>;
    if (!data) return <Say>pulling the history...</Say>;
    return <EntryList entries={data} />;
}

/**
 * How many pieces of cyberware with Humanity Loss they have, each 2 off the maximum, or with
 * `borg` of borgware, each 4. − and + change the numbers at once and save behind; anything
 * refused puts back what the server has.
 */
function CyberwareCounter({ runnerId, h, borg = false, canRoll = false }: { runnerId: string; h: HumanityView; borg?: boolean; canRoll?: boolean }) {
    const queryClient = useQueryClient();
    // One key for both counters, so what the server has comes back once the last click of either has saved
    const key = ['cyberware', runnerId];
    const count = borg ? h.borgware : h.cyberware;
    // Room on the maximum for one more: it can't go below 0
    const room = h.base !== null && chromeRoom(h.base, h.cyberware + (borg ? 0 : 1), h.borgware + (borg ? 1 : 0), shiftLoss(h.chromeLoss, borg, 1)) >= 0;
    // The runner as cached (by ID or by slug): its count, maximum and Humanity moved by a piece
    const shift = (by: 1 | -1) =>
        queryClient.setQueriesData<RunnerView>({ queryKey: ['runners'] }, (old) => {
            const now = old && 'humanity' in old && old.id === runnerId ? old.humanity : null;
            if (!now || now.base === null || now.current === null) return old;
            const cyberware = now.cyberware + (borg ? 0 : by);
            const borgware = now.borgware + (borg ? by : 0);
            const manual = shiftLoss(now.chromeLoss, borg, by);
            const max = humanityMaxFrom(now.base, cyberware, borgware, manual);
            return { ...old!, humanity: { ...now, cyberware, borgware, chromeLoss: manual, max, current: Math.min(now.current, max) } };
        });
    const step = useMutation({
        mutationKey: key,
        mutationFn: (by: 1 | -1) => api(by > 0 ? `/api/runners/${runnerId}/cyberware` : `/api/runners/${runnerId}/cyberware/remove`, 'POST', { borg }),
        onMutate: async (by) => {
            await queryClient.cancelQueries({ queryKey: ['runners'] });
            shift(by);
        },
        onError: (err) => toast.error(err.message),
        // Once the last click has saved, what the server has
        onSettled: () => {
            if (queryClient.isMutating({ mutationKey: key }) === 1) void queryClient.invalidateQueries({ queryKey: ['runners', runnerId] });
        },
    });
    // Roll with Quinn: + asks for the piece's Humanity Loss dice, and Quinn rolls them as it goes in
    const rollIn = useAction(
        (dice: HumanityLossDice) => api<{ roll: QuinnRoll | null }>(`/api/runners/${runnerId}/cyberware`, 'POST', { borg, roll: dice }),
        (r) => (r.roll ? `rolled ${r.roll.total} on ${r.roll.dice}: ${r.roll.total} Humanity Loss.` : 'piece in.'),
    );
    // The printed number in place of the dice: at character creation, and always in a full-body conversion (Interface RED vol. 3)
    const takeIn = useAction(
        async (n: number) => {
            await api(`/api/runners/${runnerId}/cyberware`, 'POST', { borg, humanityLoss: n, fixed: true });
            return n;
        },
        (n) => `took ${n} Humanity Loss.`,
    );
    // With the loss set by hand, a piece still moves it by its 2 or 4
    const byHand = h.chromeLoss !== null ? ` the loss is set by hand: a piece in or out still moves it by ${pieceLoss(borg)}; Edit changes it.` : '';
    const plusDisabled = count >= MAX_CYBERWARE || !room || rollIn.isPending || takeIn.isPending;
    const plusLabel = borg ? 'One piece of borgware in' : 'One piece in';
    const plusTitle = room ? 'One piece in' : 'No room on their maximum for another piece';
    return (
        <div className={third}>
            <div className="flex h-10 items-stretch gap-1">
                <button type="button" className={stepButtonClass} aria-label={borg ? 'One piece of borgware out' : 'One piece out'} title="One piece out" disabled={!count} onClick={() => step.mutate(-1)}>
                    <Minus className="size-3.5" aria-hidden />
                </button>
                <span className={cn(bigNumber, 'grid min-w-12 place-items-center')}>{count}</span>
                {canRoll ? (
                    <M.Root modal={false}>
                        <M.Trigger asChild>
                            <button type="button" className={stepButtonClass} aria-label={plusLabel} title={plusTitle} disabled={plusDisabled}>
                                <Plus className="size-3.5" aria-hidden />
                            </button>
                        </M.Trigger>
                        <M.Portal>
                            <M.Content align="center" sideOffset={4} className="z-50 min-w-44">
                                <div className={panelClass}>
                                    <M.Label className={cn('px-2 pb-1', headingClass)}>Humanity Loss</M.Label>
                                    {HUMANITY_LOSS_DICE.map((d) => (
                                        <M.Item key={d} onSelect={() => rollIn.mutate(d)} className={optionClass}>
                                            Roll {d}
                                        </M.Item>
                                    ))}
                                    <M.Label className={cn('px-2 pt-2 pb-1', headingClass)} title="the fixed number in place of rolling: at character creation, and in a full-body conversion">
                                        Take the number
                                    </M.Label>
                                    {HUMANITY_LOSS_DICE.map((d) => (
                                        <M.Item key={d} onSelect={() => takeIn.mutate(lossAverage(d))} className={optionClass}>
                                            Take {lossAverage(d)} ({d})
                                        </M.Item>
                                    ))}
                                    <M.Item onSelect={() => step.mutate(1)} className={optionClass}>
                                        None
                                    </M.Item>
                                </div>
                            </M.Content>
                        </M.Portal>
                    </M.Root>
                ) : (
                    <button type="button" className={stepButtonClass} aria-label={plusLabel} title={plusTitle} disabled={plusDisabled} onClick={() => step.mutate(1)}>
                        <Plus className="size-3.5" aria-hidden />
                    </button>
                )}
            </div>
            <div className={underNumber}>
                {borg ? (
                    <Label help={`pieces of borgware (the character sheet has the list), each 4 off the maximum. + for one going in (${canRoll ? 'pick its Humanity Loss dice and Quinn rolls them, or take the fixed number at character creation or in a full-body conversion' : 'record its Humanity Loss with Record a change'}), − for one coming out.${byHand}`}>Borgware</Label>
                ) : (
                    <Label help={`pieces of cyberware with Humanity Loss (the character sheet has the list), each 2 off the maximum. + for one going in (${canRoll ? 'pick its Humanity Loss dice and Quinn rolls them, or take the fixed number at character creation or in a full-body conversion' : 'record its Humanity Loss with Record a change'}), − for one coming out. medical-grade chrome and a starting Neuroport don't count.${byHand}`}>
                        Cyberware
                    </Label>
                )}
            </div>
        </div>
    );
}

/**
 * Setting it up, or correcting it, from the character sheet: original Humanity (before chrome),
 * pieces of cyberware (2 off the maximum each), borgware if they count it (4 each) and Humanity
 * now, which starts at the maximum.
 */
function HumanityForm({ url, h, button, onDone }: { url: string; h: HumanityView; button: string; onDone: () => void }) {
    const [original, setOriginal] = useState(h.base === null ? '' : String(h.base));
    const [ware, setWare] = useState(String(h.cyberware));
    const [borgOn, setBorgOn] = useState(h.borgwareOn);
    const [borg, setBorg] = useState(String(h.borgware));
    // What chrome takes off the maximum, set by hand: for chrome that costs less than the rules count
    const [lossOn, setLossOn] = useState(h.chromeLoss !== null);
    const [loss, setLoss] = useState(h.chromeLoss === null ? '' : String(h.chromeLoss));
    // Empty: the same as the maximum, until they type something else
    const [current, setCurrent] = useState(h.current === null ? '' : String(h.current));
    const o = Number(original);
    const w = Number(ware);
    const originalValid = original !== '' && Number.isInteger(o) && o >= 1 && o <= MAX_HUMANITY;
    const wareValid = ware !== '' && Number.isInteger(w) && w >= 0 && w <= MAX_CYBERWARE;
    // Borgware off counts none
    const b = borgOn ? Number(borg) : 0;
    const borgValid = !borgOn || (borg !== '' && Number.isInteger(b) && b >= 0 && b <= MAX_CYBERWARE);
    const l = Number(loss);
    const manual = lossOn ? l : null;
    const lossValid = !lossOn || (loss !== '' && Number.isInteger(l) && l >= 0 && l <= MAX_HUMANITY);
    // Each count only as high as the original Humanity has room for, with the other's pieces (any count, with the loss set by hand)
    const wareMax = originalValid && !lossOn ? Math.max(0, Math.min(MAX_CYBERWARE, Math.floor(chromeRoom(o, 0, b) / CYBERWARE_MAX_LOSS))) : MAX_CYBERWARE;
    const borgMax = originalValid && !lossOn ? Math.max(0, Math.min(MAX_CYBERWARE, Math.floor(chromeRoom(o, w, 0) / BORGWARE_MAX_LOSS))) : MAX_CYBERWARE;
    const inputsValid = originalValid && wareValid && borgValid && lossValid;
    const fits = originalValid && chromeRoom(o, w, b, manual) >= 0;
    const m = inputsValid && fits ? humanityMaxFrom(o, w, b, manual) : null;
    const c = current === '' ? m : Number(current);
    const valid = m !== null && c !== null && Number.isInteger(c) && c >= 0 && c <= m;
    // Turning it on starts from what the pieces count to
    const toggleLoss = (on: boolean) => {
        setLossOn(on);
        if (on && loss === '') setLoss(String(chromeLoss(wareValid ? w : 0, borgValid ? b : 0)));
    };
    const save = useAction(() => api(url, 'PUT', { current: c, base: o, cyberware: w, borgwareOn: borgOn, borgware: b, chromeLoss: manual }), 'humanity saved.', onDone);
    const fields = 3 + (borgOn ? 1 : 0) + (lossOn ? 1 : 0);
    const submit = (ev: FormEvent) => {
        ev.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-3">
            {h.current === null && <Say>set it up once from the character sheet. after that the board keeps it.</Say>}
            {/* Bottoms lined up, so a label that wraps (Original Humanity) doesn't push its counter down */}
            <div className={cn('grid items-end gap-3', fields === 3 ? 'sm:grid-cols-3' : fields === 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-5')}>
                <div>
                    <Label htmlFor="humanity-original" help="Humanity before any chrome: ten times their starting EMP.">
                        Original Humanity
                    </Label>
                    <Input id="humanity-original" type="number" inputMode="numeric" min={1} max={MAX_HUMANITY} value={original} onChange={(ev) => setOriginal(ev.target.value)} placeholder="60" />
                </div>
                <div>
                    <Label htmlFor="humanity-ware" help="pieces of cyberware with Humanity Loss. each takes 2 off the maximum. medical-grade chrome and a starting Neuroport don't count.">
                        Cyberware
                    </Label>
                    <Input id="humanity-ware" type="number" inputMode="numeric" min={0} max={wareMax} value={ware} onChange={(ev) => setWare(ev.target.value)} />
                </div>
                {borgOn && (
                    <div>
                        <Label htmlFor="humanity-borg" help="pieces of borgware. each takes 4 off the maximum.">
                            Borgware
                        </Label>
                        <Input id="humanity-borg" type="number" inputMode="numeric" min={0} max={borgMax} value={borg} onChange={(ev) => setBorg(ev.target.value)} />
                    </div>
                )}
                {lossOn && (
                    <div>
                        <Label htmlFor="humanity-loss" help="what all their chrome takes off the maximum, in place of 2 a piece of cyberware and 4 of borgware: for chrome that costs less. a piece in or out on the card still moves it by 2 (4 for borgware).">
                            Lost to chrome
                        </Label>
                        <Input id="humanity-loss" type="number" inputMode="numeric" min={0} max={originalValid ? o : MAX_HUMANITY} value={loss} onChange={(ev) => setLoss(ev.target.value)} />
                    </div>
                )}
                <div>
                    <Label htmlFor="humanity-now" help="what the sheet says now. empty: the maximum.">
                        Humanity now
                    </Label>
                    <Input id="humanity-now" type="number" inputMode="numeric" min={0} max={m ?? MAX_HUMANITY} value={current} onChange={(ev) => setCurrent(ev.target.value)} placeholder={m === null ? '' : String(m)} />
                </div>
            </div>
            <div className="flex items-center gap-2 pt-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={borgOn} onChange={(ev) => setBorgOn(ev.target.checked)} />
                    Character has borgware
                </label>
                <Help end>count borgware apart from cyberware: each piece takes 4 off the maximum. the card gets a Borgware counter. off clears the count.</Help>
            </div>
            <div className="flex items-center gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={lossOn} onChange={(ev) => toggleLoss(ev.target.checked)} />
                    Set the loss to chrome by hand
                </label>
                <Help>for chrome that takes less off the maximum than the rules count: type what all of it takes, and that's the maximum's loss. pieces are still counted, and one in or out still moves it by 2 (4 for borgware). off: counted from the pieces again.</Help>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className={cn('text-sm', (m !== null && c !== null && c > m) || (inputsValid && !fits) ? 'text-destructive' : 'text-muted-foreground')}>
                    {inputsValid && !fits
                        ? `that much chrome takes more than ${o} Humanity.`
                        : m === null
                        ? lossOn
                            ? 'maximum: original Humanity, less what you set for chrome.'
                            : `maximum: original Humanity, less 2 a piece of cyberware${borgOn ? ' and 4 a piece of borgware' : ''}.`
                        : c !== null && c > m
                          ? `Humanity can't be above its maximum (${m}).`
                          : `maximum ${m}${o !== m ? ` (${o} less ${o - m}${lossOn ? ', set by hand' : ''})` : ''}, EMP ${empFromHumanity(c ?? m)}.`}
                </p>
                <Button type="submit" className="ml-auto" disabled={!valid || save.isPending}>
                    {button}
                </Button>
            </div>
        </form>
    );
}

/** This month's living change, when Humanity was set after the month started. */
function ApplyMonthly({ url, change }: { url: string; change: number }) {
    const apply = useAction(() => api(`${url}/monthly`, 'POST'), "this month's living change applied.");
    const dismiss = useAction(() => api(`${url}/monthly/dismiss`, 'POST'), "this month's living change left out.");
    const busy = apply.isPending || dismiss.isPending;
    return (
        // Blue: waiting on them
        <div className="cut-frame flex flex-wrap items-center gap-3 px-4 py-3 [--cut:8px] [--frame:var(--color-accent)]">
            <p className="min-w-0 flex-1 text-sm">
                This month's living change ({signed(change)}) came before you set Humanity. Apply it, or dismiss it if what you set counts it.
            </p>
            <div className="flex gap-2">
                <Button variant="ghost" size="sm" disabled={busy} onClick={() => dismiss.mutate()} title="the Humanity you set counts it already">
                    Dismiss
                </Button>
                <Button variant="accent" size="sm" disabled={busy} onClick={() => apply.mutate()}>
                    Apply {signed(change)}
                </Button>
            </div>
        </div>
    );
}

/** What this month's crew Morale Boost roll came to. */
function RestoreForm({ url, dice, max, canRoll }: { url: string; dice: string; max: number; canRoll: boolean }) {
    const [amount, setAmount] = useState('');
    const n = Number(amount);
    const valid = Number.isInteger(n) && n >= 1 && n <= max;
    const save = useAction(() => api(`${url}/restore`, 'POST', { amount: n }), () => `${n} Humanity restored.`);
    const roll = useAction(() => api<QuinnRoll>(`${url}/restore/roll`, 'POST'), (r) => `rolled ${r.total} on ${dice}: ${r.total} Humanity restored.`);
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        // Blue: waiting on them
        <form onSubmit={submit} className="cut-frame space-y-2 px-4 py-3 [--cut:8px] [--frame:var(--color-accent)]">
            <div className="flex items-center gap-2">
                <h3 className={headingClass}>Crew Morale Boost</h3>
                <Help end>it restores what it rolls in Humanity, up to your maximum.</Help>
            </div>
            <p className="text-sm">{canRoll ? `roll ${dice} with Quinn, or record what you rolled.` : `roll ${dice} and record what you got.`}</p>
            {/* Wraps in a narrow column rather than squeezing the box under the buttons */}
            <div className="flex flex-wrap gap-2">
                <Input className="w-32 shrink-0" type="number" inputMode="numeric" min={1} max={max} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label={`What ${dice} came to`} placeholder={`1–${max}`} />
                <Button type="submit" variant={canRoll ? 'outline' : 'accent'} disabled={!valid || save.isPending}>
                    Record
                </Button>
                {/* Answering what's waiting on them (accent), at the edge; the card's yellow is Record a change */}
                {canRoll && (
                    <Button type="button" variant="accent" className="ml-auto" disabled={roll.isPending || save.isPending} onClick={() => roll.mutate()}>
                        Roll with Quinn
                    </Button>
                )}
            </div>
        </form>
    );
}

/** A change recorded by hand: lost to trauma, gained in therapy. */
function ChangeForm({ url, current, max, onDone }: { url: string; current: number; max: number; onDone: () => void }) {
    const [amount, setAmount] = useState('');
    const [note, setNote] = useState('');
    // Cyberware from the compendium to suggest for what happened, with its Humanity Loss. Any text is still fine.
    const catalog = useItemCatalog();
    const ware = useMemo(() => (catalog?.items ?? []).filter((i) => i.hl && i.hl !== '—'), [catalog]);
    const suggestions = useMemo(() => ware.map((i) => ({ value: i.name, hint: `HL ${i.hl}` })), [ware]);
    const piece = ware.find((i) => itemKey(i.name) === itemKey(note));
    const pickNote = (value: string) => {
        setNote(value);
        // A piece picked with no change typed yet: its average Humanity Loss, which they can take instead of rolling
        const picked = ware.find((i) => itemKey(i.name) === itemKey(value));
        const average = picked?.hl ? lossAverage(picked.hl) : 0;
        if (amount === '' && average > 0) setAmount(String(-Math.min(average, current)));
    };
    const n = Number(amount);
    // Down to 0 and up to the maximum, no further
    const valid = amount !== '' && Number.isInteger(n) && n !== 0 && n >= -current && n <= max - current && !!note.trim();
    const save = useAction(
        () => api(`${url}/change`, 'POST', { amount: n, note: note.trim() }),
        'humanity change recorded.',
        onDone,
    );
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)]">
                <div>
                    <Label htmlFor="humanity-change">Change</Label>
                    <Input id="humanity-change" type="number" min={-current} max={max - current} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="-4" autoFocus />
                </div>
                <div>
                    <Label htmlFor="humanity-note" help="what caused it. a piece of cyberware's name suggests it from the compendium and fills in its fixed Humanity Loss, if the change is empty: that's what it costs at character creation or in a full-body conversion. otherwise roll its dice and change it to what you rolled.">
                        What happened
                    </Label>
                    <WithSource source={{ to: '/compendium/cyberware', what: 'cyberware' }}>
                        <Combobox id="humanity-note" value={note} onChange={pickNote} suggestions={suggestions} maxLength={200} placeholder="Watched a friend flatline" />
                    </WithSource>
                </div>
            </div>
            {piece?.hl && (
                <p className="text-sm text-muted-foreground">
                    {piece.name}: Humanity Loss {piece.hl}.{/d/.test(piece.hl) && ' Roll the dice, or take the number at character creation or in a full-body conversion.'}
                </p>
            )}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={!valid || save.isPending}>
                    Record
                </Button>
            </div>
        </form>
    );
}

/** The number a Humanity Loss takes without rolling: "7 (2d6)" and "2d6" 7, "1d6/2" 2, "4" 4 (the average, rounded down as Core does). 0 if it can't tell. */
function lossAverage(hl: string): number {
    const m = /^(\d+)?d(\d+)(\/2)?/.exec(hl.trim());
    if (!m) {
        const n = Number.parseInt(hl, 10);
        return Number.isFinite(n) ? n : 0;
    }
    const average = Math.floor(((m[1] ? Number(m[1]) : 1) * (Number(m[2]) + 1)) / 2);
    // Halved dice round up
    return m[3] ? Math.ceil(average / 2) : average;
}
