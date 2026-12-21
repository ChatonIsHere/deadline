import { CRITICAL_INJURIES } from '@shared/compendium/critical-injuries';
import { BED_NIGHT, bookDv, DVS, hospitalPrice, type InjuriesView, type InjuryView, MAX_NIGHTS, TREATED_DAYS, type TreatedBy, treatmentCost, TREATMENTS } from '@shared/injuries';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ConfirmButton, FieldError, Money, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, WithSource } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { api, useAction, useBankChoices } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** The book's injuries by table, with their 2d6 roll, and one of their own */
const INJURY_OPTIONS: SelectOption[] = [
    ...CRITICAL_INJURIES.map((c) => ({ value: c.id, label: c.name, hint: `${c.category} ${c.roll}`, detail: c.text })),
    { value: '', label: 'Something else', detail: 'type its name and the DV its Treatment needs' },
];

const HELP = `a Quick Fix takes the effect away for the rest of the day; Treatment takes it away for good. a hospital charges a visit by the highest DV it needed (DV10 50eb, DV13 100eb, DV15 500eb, DV17 or more 1,000eb) and treats the rest for nothing, plus ${BED_NIGHT}eb a night in a bed. Trauma Team Executive includes the Surgery. a Medtech can treat any of them. treated ones stay here ${TREATED_DAYS} days.`;

/**
 * A runner's Critical Injuries between sessions (Core pp. 187–188, 221–226): what they have from
 * the last fight and what it does, until it's Treated. Their player and admins.
 */
export function InjuriesCard({ runner }: { runner: RunnerView }) {
    const tz = useTimeZone();
    const { data } = useQuery({ queryKey: ['runners', runner.id, 'injuries'], queryFn: () => api<InjuriesView>(`/api/runners/${runner.id}/injuries`) });
    const [dialog, setDialog] = useState<'add' | 'treat' | null>(null);
    const remove = useAction((i: InjuryView) => api(`/api/runners/${runner.id}/injuries/${i.id}`, 'DELETE'), 'taken off.');
    if (!data) return null;
    const open = data.open.length > 0;
    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help={HELP}
                actions={
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button size="sm" variant={open ? 'outline' : 'default'} onClick={() => setDialog('add')}>
                            Add an injury
                        </Button>
                        {open && (
                            <Button size="sm" onClick={() => setDialog('treat')}>
                                Treat
                            </Button>
                        )}
                    </div>
                }
            >
                Critical injuries
            </CardTitle>
            {!open && !data.treated.length ? (
                <Say>in one piece.</Say>
            ) : (
                <>
                    {open && (
                        <ul className="space-y-4">
                            {data.open.map((i) => (
                                <li key={i.id} className="space-y-2">
                                    <div className="flex flex-wrap items-baseline gap-x-3">
                                        <p className="min-w-0 flex-1 font-display font-semibold tracking-wider break-words uppercase">{i.name}</p>
                                        <span className="text-sm text-muted-foreground">
                                            {i.location}, {i.gig ? `on ${i.gig.name}` : `since ${formatDay(i.since, tz)}`}
                                        </span>
                                    </div>
                                    {i.effect && <p className="text-sm break-words">{i.effect}</p>}
                                    <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                                        {i.quickFix && (
                                            <div>
                                                <dt className={overlineClass}>Quick Fix</dt>
                                                <dd>{i.quickFix}</dd>
                                            </div>
                                        )}
                                        <div>
                                            <dt className={overlineClass}>Treatment</dt>
                                            <dd>{i.treatment || `DV${i.dv}`}</dd>
                                        </div>
                                        <div>
                                            <dt className={overlineClass}>At a hospital</dt>
                                            <dd>{eb(hospitalPrice(i.dv))}</dd>
                                        </div>
                                    </dl>
                                    {i.note && <p className="text-sm break-words text-muted-foreground">{i.note}</p>}
                                    <div className="flex justify-end">
                                        <ConfirmButton size="sm" label="Delete" title={`Take ${i.name} off?`} description="for mistakes. treating it is the other button." onConfirm={() => remove.mutate(i)} disabled={remove.isPending} />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {data.treated.length > 0 && (
                        <div className="space-y-2 border-t border-border pt-3">
                            <p className={overlineClass}>Treated</p>
                            <ul className="space-y-1 text-sm">
                                {data.treated.map((i) => (
                                    <li key={i.id} className="break-words">
                                        {i.name}: {TREATMENTS[i.treated!.how].toLowerCase()}
                                        {i.treated!.who && ` (${i.treated!.who})`}, {formatDay(i.treated!.at, tz)}
                                        {i.treated!.cost > 0 && `, ${eb(i.treated!.cost)}`}.
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
            <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
                <DialogContent aria-describedby={undefined}>
                    {dialog === 'add' && <AddForm runner={runner} data={data} onDone={() => setDialog(null)} />}
                    {dialog === 'treat' && <TreatForm runner={runner} data={data} onDone={() => setDialog(null)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

function AddForm({ runner, data, onDone }: { runner: RunnerView; data: InjuriesView; onDone: () => void }) {
    const [injury, setInjury] = useState(CRITICAL_INJURIES[0].id);
    const [name, setName] = useState('');
    const [location, setLocation] = useState('Body');
    const [dv, setDv] = useState('13');
    const [note, setNote] = useState('');
    // Most likely the gig they were just on
    const [gigId, setGigId] = useState(data.gigs[0]?.id ?? '');
    const [error, setError] = useState('');
    const book = CRITICAL_INJURIES.find((c) => c.id === injury);
    const save = useAction(
        () => api(`/api/runners/${runner.id}/injuries`, 'POST', { injury: injury || null, name: name.trim(), location, dv: Number(dv), note: note.trim(), gigId: gigId || null }),
        'injury added.',
        onDone,
    );
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!injury && !name.trim()) return setError('Name the injury, or pick one from the list.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="the book's Body and Head tables, by their 2d6 roll. its effect, Quick Fix and Treatment fill in. anything else can be typed.">Add an injury</DialogTitle>
            <div>
                <Label htmlFor="injury-pick">
                    Injury
                </Label>
                <WithSource source={{ to: '/compendium/critical-injuries', what: 'critical injuries' }}>
                    <Select id="injury-pick" value={injury} onChange={setInjury} options={INJURY_OPTIONS} />
                </WithSource>
            </div>
            {book ? (
                <dl className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        <dt className={overlineClass}>Effect</dt>
                        <dd>{book.text}</dd>
                    </div>
                    <div>
                        <dt className={overlineClass}>Treatment</dt>
                        <dd>{book.treatment}</dd>
                    </div>
                    <div>
                        <dt className={overlineClass}>At a hospital</dt>
                        <dd>{eb(hospitalPrice(bookDv(book.id)))}</dd>
                    </div>
                </dl>
            ) : (
                <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
                    <div>
                        <Label htmlFor="injury-name">Name</Label>
                        <Input id="injury-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} />
                    </div>
                    <div>
                        <Label htmlFor="injury-where">Where</Label>
                        <Select id="injury-where" value={location} onChange={setLocation} options={[{ value: 'Body', label: 'Body' }, { value: 'Head', label: 'Head' }]} />
                    </div>
                    <div>
                        <Label htmlFor="injury-dv" help="what its Treatment needs. the hospital charges by it.">
                            DV
                        </Label>
                        <Select id="injury-dv" value={dv} onChange={setDv} options={DVS.map((d) => ({ value: String(d), label: `DV${d}${d === 17 ? '+' : ''}`, hint: eb(hospitalPrice(d)) }))} />
                    </div>
                </div>
            )}
            {data.gigs.length > 0 && (
                <div>
                    <Label htmlFor="injury-gig">Where they got it</Label>
                    <Select id="injury-gig" value={gigId} onChange={setGigId} options={[...data.gigs.map((g) => ({ value: g.id, label: g.name })), { value: '', label: 'Not on a gig' }]} />
                </div>
            )}
            <div>
                <Label htmlFor="injury-note">Note</Label>
                <Input id="injury-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="e.g. Quick Fixed by Jinx on the way out" />
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Add it
                </Button>
            </div>
        </form>
    );
}

function TreatForm({ runner, data, onDone }: { runner: RunnerView; data: InjuriesView; onDone: () => void }) {
    const [ids, setIds] = useState(() => data.open.map((i) => i.id));
    const [how, setHow] = useState<TreatedBy>('hospital');
    const [nights, setNights] = useState('0');
    const [who, setWho] = useState('');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const picked = data.open.filter((i) => ids.includes(i.id));
    const beds = how === 'hospital' || how === 'trauma-team';
    const n = beds ? Math.max(0, Math.floor(Number(nights)) || 0) : 0;
    const cost = treatmentCost(how, picked.map((i) => i.dv), n);
    const hows = (Object.keys(TREATMENTS) as TreatedBy[]).filter((k) => k !== 'trauma-team' || data.executiveCover);
    const save = useAction(
        () => api(`/api/runners/${runner.id}/injuries/treat`, 'POST', { ids, how, nights: n, who: who.trim(), accountId: cost && accountId ? accountId : null }),
        picked.length === 1 ? `${picked[0].name} treated.` : 'treated.',
        onDone,
    );
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!ids.length) return setError('Tick what was treated.');
                if (n > MAX_NIGHTS) return setError(`${MAX_NIGHTS} nights at most.`);
                const account = accounts.find((a) => a.id === accountId);
                if (cost && account && account.balance < cost) return setError(`${account.name} has ${eb(account.balance)}. Pick another account, or say it's paid.`);
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="everything treated in one visit, or by one Medtech. a hospital charges only the highest DV among them, plus the beds.">Treat {runner.handle}</DialogTitle>
            <ul className="space-y-2">
                {data.open.map((i) => (
                    <li key={i.id}>
                        <label className="flex cursor-pointer items-start gap-3">
                            <input type="checkbox" className="mt-1" checked={ids.includes(i.id)} onChange={(e) => setIds((x) => (e.target.checked ? [...x, i.id] : x.filter((id) => id !== i.id)))} />
                            <span className="min-w-0 flex-1">{i.name}</span>
                            <span className="shrink-0 text-muted-foreground">DV{i.dv}</span>
                        </label>
                    </li>
                ))}
            </ul>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="treat-how">Who treated them</Label>
                    <Select id="treat-how" value={how} onChange={(v) => setHow(v as TreatedBy)} options={hows.map((k) => ({ value: k, label: TREATMENTS[k] }))} />
                </div>
                <div>
                    <Label htmlFor="treat-who">{how === 'medtech' ? 'Medtech' : 'Where (optional)'}</Label>
                    <Combobox id="treat-who" value={who} onChange={setWho} suggestions={how === 'medtech' ? data.medtechs.map((m) => ({ value: m })) : []} maxLength={60} />
                </div>
                {beds && (
                    <div>
                        <Label htmlFor="treat-nights" help={`${BED_NIGHT}eb a night in a bed. a visit on its own needs none.`}>
                            Nights
                        </Label>
                        <Input id="treat-nights" type="number" min={0} max={MAX_NIGHTS} value={nights} onChange={(e) => setNights(e.target.value)} />
                    </div>
                )}
                {cost > 0 && (
                    <div>
                        <Label htmlFor="treat-from">Paid from</Label>
                        <Select id="treat-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]} />
                    </div>
                )}
            </div>
            <p className="flex items-center gap-2">
                <span className="text-muted-foreground">Bill</span>
                <Money amount={cost} />
            </p>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending || !ids.length}>
                    Treated
                </Button>
            </div>
        </form>
    );
}
