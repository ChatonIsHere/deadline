import { type AddictionView, AUTO_FAIL_DAYS, THERAPY, type TherapyKind } from '@shared/addictions';
import type { Entry } from '@shared/compendium';
import type { RunnerView } from '@shared/schemas';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { ConfirmButton, FieldError, Say } from '@/components/common';
import { Text } from '@/components/ref-text';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label, Textarea, WithSource } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices } from '@/lib/api';
import { type PickedEntry, pathOf, useEntriesWhere } from '@/lib/entry-pick';
import { formatDay, useTimeZone } from '@/lib/time';

const isDrug = (e: Entry) => e.kind === 'drugs';

/**
 * A runner's addictions (Core pp. 227–230): what they're hooked on and what it does to them,
 * until therapy frees them of it, then for a year the saves against it that fail by themselves.
 * Their player and admins.
 */
export function AddictionsCard({ runner }: { runner: RunnerView }) {
    const tz = useTimeZone();
    const { data } = useQuery({ queryKey: ['runners', runner.id, 'addictions'], queryFn: () => api<AddictionView[]>(`/api/runners/${runner.id}/addictions`) });
    const [dialog, setDialog] = useState<'add' | AddictionView | null>(null);
    const remove = useAction((a: AddictionView) => api(`/api/runners/${runner.id}/addictions/${a.id}`, 'DELETE'), 'taken off.');
    if (!data) return null;
    const hooked = data.filter((a) => !a.curedAt);
    const cured = data.filter((a) => a.curedAt);
    return (
        <Card className="space-y-4">
            <CardTitle
                private
                help={`when a drug wears off, fail WILL + resist torture/drugs + 1d10 against its secondary DV and its secondary effect sticks: addicted until therapy. addiction therapy costs 1,000eb at a hospital, or a medtech's DV15 medical tech roll with 500eb of materials. for ${AUTO_FAIL_DAYS} days after, rolls against that drug's secondary effect fail by themselves.`}
                actions={
                    <Button size="sm" onClick={() => setDialog('add')}>
                        Add an addiction
                    </Button>
                }
            >
                Addictions
            </CardTitle>
            {!data.length ? (
                <Say>clean.</Say>
            ) : (
                <>
                    {hooked.length > 0 && (
                        <ul className="space-y-4">
                            {hooked.map((a) => (
                                <li key={a.id} className="space-y-2">
                                    <div className="flex flex-wrap items-baseline gap-x-3">
                                        <p className="min-w-0 flex-1 font-display font-semibold tracking-wider break-words uppercase">{a.name}</p>
                                        <span className="text-sm text-muted-foreground">since {formatDay(a.since, tz)}</span>
                                    </div>
                                    {a.effect && (
                                        <p className="text-sm break-words">
                                            <Text>{a.effect}</Text>
                                        </p>
                                    )}
                                    {a.note && <p className="text-sm break-words text-muted-foreground">{a.note}</p>}
                                    <div className="flex flex-wrap justify-end gap-2">
                                        <ConfirmButton size="sm" label="Delete" title={`Take ${a.name} off?`} description="for mistakes. therapy is the other button." onConfirm={() => remove.mutate(a)} disabled={remove.isPending} />
                                        <Button size="sm" variant="outline" onClick={() => setDialog(a)}>
                                            Therapy
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                    {cured.length > 0 && (
                        <div className="space-y-2 border-t border-border pt-3">
                            <p className={overlineClass}>Cured</p>
                            <ul className="space-y-1 text-sm">
                                {cured.map((a) => (
                                    <li key={a.id} className="break-words">
                                        {a.name}: rolls against its secondary effect fail until {formatDay(a.autoFailUntil!, tz)}.
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
            <Dialog open={dialog !== null} onOpenChange={(o) => !o && setDialog(null)}>
                <DialogContent aria-describedby={undefined}>
                    {dialog === 'add' && <AddForm runner={runner} onDone={() => setDialog(null)} />}
                    {dialog && dialog !== 'add' && <CureForm runner={runner} addiction={dialog} onDone={() => setDialog(null)} />}
                </DialogContent>
            </Dialog>
        </Card>
    );
}

function AddForm({ runner, onDone }: { runner: RunnerView; onDone: () => void }) {
    const drugs = useEntriesWhere(isDrug);
    const [name, setName] = useState('');
    const [entry, setEntry] = useState<string | null>(null);
    const [effect, setEffect] = useState('');
    const [note, setNote] = useState('');
    const [error, setError] = useState('');
    const suggestions = useMemo<Suggestion[]>(() => (drugs ?? []).map((g) => ({ value: g.entry.name, key: pathOf(g.entry) })), [drugs]);
    const pick = (g: PickedEntry | undefined) => {
        setEntry(g ? pathOf(g.entry) : null);
        if (g) setEffect((g.entry as { secondary?: string }).secondary ?? '');
    };
    const save = useAction(() => api(`/api/runners/${runner.id}/addictions`, 'POST', { entry, name: name.trim(), effect: effect.trim(), note: note.trim() }), 'addiction added.', onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                if (!name.trim()) return setError('Name the drug, or pick one from the list.');
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help="type three letters to find a drug in the compendium: its secondary effect fills in. anything else can be typed.">Add an addiction</DialogTitle>
            <div>
                <Label htmlFor="addiction-name">
                    Drug
                </Label>
                <WithSource source={{ to: '/compendium/drugs', what: 'drugs' }}>
                    <Combobox
                        id="addiction-name"
                        value={name}
                        onChange={(v) => {
                            setName(v);
                            pick(drugs?.find((g) => g.entry.name.toLowerCase() === v.trim().toLowerCase()));
                        }}
                        onPick={(s) => pick(drugs?.find((g) => pathOf(g.entry) === s.key))}
                        suggestions={suggestions}
                        maxLength={80}
                        placeholder="e.g. Black Lace"
                    />
                </WithSource>
            </div>
            <div>
                <Label htmlFor="addiction-effect" help="what being hooked does to them: the drug's secondary effect.">
                    Effect
                </Label>
                <Textarea id="addiction-effect" value={effect} onChange={(e) => setEffect(e.target.value)} maxLength={500} />
            </div>
            <div>
                <Label htmlFor="addiction-note">Note</Label>
                <Input id="addiction-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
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

function CureForm({ runner, addiction, onDone }: { runner: RunnerView; addiction: AddictionView; onDone: () => void }) {
    const [how, setHow] = useState<TherapyKind>('hospital');
    const [accountId, setAccountId] = useState('');
    const [error, setError] = useState('');
    const { data: choices } = useBankChoices();
    const accounts = (choices ?? []).filter((a) => a.runnerId === runner.id);
    const cost = THERAPY[how].cost;
    const save = useAction(() => api(`/api/runners/${runner.id}/addictions/${addiction.id}/cure`, 'POST', { how, accountId: cost && accountId ? accountId : null }), `free of ${addiction.name}.`, onDone);
    return (
        <form
            className="space-y-4"
            onSubmit={(e) => {
                e.preventDefault();
                const account = accounts.find((a) => a.id === accountId);
                if (cost && account && account.balance < cost) return setError(`${account.name} has ${account.balance.toLocaleString('en-GB')}eb. Pick another account, or say it's paid.`);
                setError('');
                save.mutate();
            }}
        >
            <DialogTitle help={`frees them of it. for ${AUTO_FAIL_DAYS} days after, rolls against its secondary effect fail by themselves.`}>Therapy for {addiction.name}</DialogTitle>
            <div className="grid gap-3 sm:grid-cols-2">
                <div>
                    <Label htmlFor="cure-how">Where</Label>
                    <Select id="cure-how" value={how} onChange={(v) => setHow(v as TherapyKind)} options={(Object.keys(THERAPY) as TherapyKind[]).map((k) => ({ value: k, label: THERAPY[k].label, hint: THERAPY[k].cost ? `${THERAPY[k].cost.toLocaleString('en-GB')}eb` : undefined }))} />
                </div>
                {cost > 0 && (
                    <div>
                        <Label htmlFor="cure-from">Paid from</Label>
                        <Select id="cure-from" value={accountId} onChange={setAccountId} options={[{ value: '', label: 'Paid already' }, ...accounts.map((a) => ({ value: a.id, label: a.name, hint: `${a.balance.toLocaleString('en-GB')}eb` }))]} />
                    </div>
                )}
            </div>
            <FieldError>{error}</FieldError>
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={onDone}>
                    Cancel
                </Button>
                <Button type="submit" disabled={save.isPending}>
                    Cured
                </Button>
            </div>
        </form>
    );
}
