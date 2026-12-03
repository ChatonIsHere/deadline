import { discountText, LIFESTYLES, periodName, signed } from '@shared/downtime';
import type { DowntimeEntryView, DowntimeStart, DowntimeView, RunnerView } from '@shared/schemas';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton, Money, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useDowntimeMonth, useUser } from '@/lib/api';
import { useTimeZone } from '@/lib/time';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';

const LOG_LABEL: Record<DowntimeEntryView['kind'], string> = { monthly: 'Month start', gig: 'Gig', spend: 'Spent', admin: 'Added by an admin' };

/**
 * A runner's downtime: what they have and the controls on the left, this month's comings and
 * goings on the right. The server only sends it to their player and admins, so nobody else gets this.
 */
export function DowntimePanel({ runner }: { runner: RunnerView }) {
    const me = useUser();
    const d = runner.downtime;
    const url = `/api/runners/${runner.id}/downtime`;
    const skip = useAction(() => api(`${url}/skip`, 'POST'), 'month skipped. nothing due.');
    if (!d) return null;

    return (
        <div className="grid items-start gap-5 lg:grid-cols-2">
            <Card className="space-y-4">
                <CardTitle help="only you and the admins can see this. it resets at noon on the 1st, your time.">Downtime</CardTitle>

                <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
                    <p>
                        <span className="font-display text-4xl text-primary">{d.balance}</span> <span className="text-muted-foreground">DT left for {periodName(d.month)}</span>
                    </p>
                    {d.thisMonth && <StartLine start={d.thisMonth} />}
                </div>

                {d.owed.length > 0 && (
                    <Link to={`/runners/${runner.slug}/bank`} role="alert" className="cut block bg-destructive px-4 py-2 font-display text-sm tracking-wider text-destructive-foreground uppercase [--cut:10px] hover:bg-destructive/85">
                        Living costs due for {d.owed.map((b) => periodName(b.month)).join(', ')}. Pay from the bank →
                    </Link>
                )}

                {!d.living && !d.lifestyle ? (
                    <Say>
                        no living situation or lifestyle set, so no DT.{' '}
                        <Link to={`/runners/${runner.slug}/edit`} className="text-accent hover:underline">
                            set them
                        </Link>
                    </Say>
                ) : (
                    <p className="text-xs text-muted-foreground">
                        Gets {d.totals.dtMonth} DT a month and {d.totals.dtGig} per gig.{discountText(d.discount) && ` Admins give them ${discountText(d.discount)}.`}
                    </p>
                )}

                {(d.living || d.lifestyle) && <FoundResources url={url} found={d.found} />}

                {d.canSkip && (
                    <div className="flex flex-wrap items-center gap-3">
                        <ConfirmButton
                            size="sm"
                            variant="default"
                            label="Skip this month"
                            title="Skip this month?"
                            description={`No game last month, so you can. You lose this month's DT and humanity change, and owe nothing.${d.thisMonth?.bill?.paidFrom ? ` What came out of ${d.thisMonth.bill.paidFrom} for it goes back.` : ''}`}
                            onConfirm={() => skip.mutate()}
                        />
                        <p className="text-xs text-muted-foreground">no game last month, so this one's optional.</p>
                    </div>
                )}

                <AmountForm url={`${url}/spend`} label="Spend DT" button="Record" notePlaceholder="What on?" done="spend recorded." max={d.balance} />
                {me.isAdmin && <AmountForm url={`${url}/add`} label="Add DT (admin)" button="Add" notePlaceholder="Why?" done="DT added." />}
            </Card>

            <DowntimeLog runnerId={runner.id} current={d} />
        </div>
    );
}

const lifestyleName = (key: string | null) => LIFESTYLES.find((l) => l.key === key)?.label ?? key;

/**
 * Found resources: a lifestyle the runner came by. The next month start gives its DT and
 * Humanity and charges no lifestyle (rent as usual); then it's back to their own.
 */
function FoundResources({ url, found }: { url: string; found: string | null }) {
    const [picked, setPicked] = useState(found ?? '');
    const save = useAction((lifestyle: string | null) => api(`${url}/found`, 'PUT', { lifestyle }), (_: unknown) => (picked ? 'found resources set for next month.' : 'found resources taken back.'));
    const style = LIFESTYLES.find((l) => l.key === found);
    return (
        <div className="space-y-2">
            <Label htmlFor="found-lifestyle" help="came by a lifestyle for a month (a gig's perk, a friend's place)? the next month start gives its DT and humanity and charges no lifestyle. rent is still due. then it's back to your own.">
                Found resources
            </Label>
            {style && (
                <p className="text-sm">
                    next month on <span className="text-primary">{style.label}</span>: +{style.dtMonth} DT from it, humanity {signed(style.humanity)}, no lifestyle cost.
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <Select
                    id="found-lifestyle"
                    value={picked}
                    onChange={setPicked}
                    className="min-w-0 flex-1"
                    placeholder="Pick the lifestyle found"
                    options={LIFESTYLES.map((l) => ({ value: l.key, label: l.label, hint: `${l.dtMonth} DT a month` }))}
                />
                <Button size="sm" variant="outline" className="h-9" disabled={!picked || picked === found || save.isPending} onClick={() => save.mutate(picked)}>
                    Set
                </Button>
                {found && (
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-9"
                        disabled={save.isPending}
                        onClick={() => {
                            setPicked('');
                            save.mutate(null);
                        }}
                    >
                        Take back
                    </Button>
                )}
            </div>
        </div>
    );
}

/** "2026-10" as "October 2026". */
const monthLabel = (period: string) => `${periodName(period)} ${period.slice(0, 4)}`;

/**
 * What a month's start paid and asked for. `past`: a month that's over, so nothing's still to
 * do (no Morale Boost roll to make, no lifestyle still to start).
 */
function StartLine({ start, past }: { start: DowntimeStart; past?: boolean }) {
    return (
        <p className="inline-flex flex-wrap items-center gap-x-3 text-sm">
            {start.skipped ? (
                <span className="text-muted-foreground">month skipped</span>
            ) : start.first ? (
                <>
                    <span className="inline-flex items-center gap-1">
                        first month's rent: <Money amount={start.due} /> due
                    </span>
                    {start.bill?.paidFrom && <span className="text-muted-foreground">paid from {start.bill.paidFrom}</span>}
                    {!past && <span className="text-muted-foreground">DT and lifestyle start next month</span>}
                </>
            ) : (
                <>
                    <span>+{start.dt} DT</span>
                    <span className="inline-flex items-center gap-1">
                        <Money amount={start.due} /> due
                    </span>
                    {start.bill?.paidFrom && <span className="text-muted-foreground">paid from {start.bill.paidFrom}</span>}
                    <span>humanity {signed(start.humanity)}</span>
                    {start.found && <span className="text-muted-foreground">found resources: {lifestyleName(start.found)}, no lifestyle cost</span>}
                    {start.moraleSaved > 0 && <span className="text-muted-foreground">crew Morale Boost: {start.moraleSaved}eb off Lifestyle</span>}
                    {start.restore && !past && <span className="text-muted-foreground">crew Morale Boost: roll {start.restore} and record it under Humanity</span>}
                </>
            )}
        </p>
    );
}

/**
 * The month's comings and goings, newest first. The arrows step back through earlier months
 * in the runner's log (and forward again), each with how it started and what was left at the end.
 */
function DowntimeLog({ runnerId, current }: { runnerId: string; current: DowntimeView }) {
    const tz = useTimeZone();
    // Newest first: this month, then the ones before it that have anything in them
    const months = [current.month, ...current.pastMonths];
    const [picked, setPicked] = useState(0);
    const at = Math.min(picked, months.length - 1);
    const month = months[at];
    const past = at > 0;
    const { data, isError } = useDowntimeMonth(runnerId, past ? month : null);
    const shown = past ? data : { start: null, entries: current.entries, balance: current.balance };

    return (
        <Card className="space-y-3">
            <div className="flex items-start gap-2">
                <CardTitle className="mr-auto" help="what's come in and gone out, newest first. DT starts over each month. the arrows go back through earlier months.">
                    {past ? monthLabel(month) : periodName(month)}
                </CardTitle>
                {months.length > 1 && (
                    <div className="-mt-1 flex shrink-0 items-center">
                        <Button variant="ghost" size="icon" className="size-8" aria-label="Earlier month" title={at < months.length - 1 ? monthLabel(months[at + 1]) : undefined} disabled={at >= months.length - 1} onClick={() => setPicked(at + 1)}>
                            <ChevronLeft className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="size-8" aria-label="Later month" title={past ? monthLabel(months[at - 1]) : undefined} disabled={!past} onClick={() => setPicked(at - 1)}>
                            <ChevronRight className="size-4" />
                        </Button>
                    </div>
                )}
            </div>
            {past && isError ? (
                <Say>couldn't pull that month.</Say>
            ) : !shown ? (
                <Say>pulling {monthLabel(month)}...</Say>
            ) : (
                <>
                    {past && (
                        <div className="space-y-1 border-b-2 border-border pb-3">
                            {shown.start && <StartLine start={shown.start} past />}
                            <p className="text-sm text-muted-foreground">
                                {shown.balance > 0 ? `${shown.balance} DT went unused.` : 'all its DT used.'}
                            </p>
                        </div>
                    )}
                    {shown.entries.length ? (
                        <ul className="space-y-2">
                            {shown.entries.map((e) => (
                                <li key={e.id} className="live-in flex items-start gap-3 text-sm">
                                    <span className={e.amount < 0 ? 'w-10 shrink-0 text-right font-display text-destructive' : 'w-10 shrink-0 text-right font-display text-primary'}>{signed(e.amount)}</span>
                                    <span className="min-w-0 flex-1">
                                        <span className="break-words">{e.note ?? LOG_LABEL[e.kind]}</span>
                                        <span className="block text-xs text-muted-foreground">
                                            {e.note ? `${LOG_LABEL[e.kind]} · ` : ''}
                                            {new Date(e.at).toLocaleDateString('en-GB', { timeZone: tz })}
                                        </span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Say>{past ? 'nothing came in or went out.' : 'nothing yet this month.'}</Say>
                    )}
                </>
            )}
        </Card>
    );
}

/** An amount and a note, for spending DT or adding it. */
function AmountForm({ url, label, button, notePlaceholder, done, max }: { url: string; label: string; button: string; notePlaceholder: string; done: string; max?: number }) {
    const [amount, setAmount] = useDraft(`${label}:amount`, '');
    const [note, setNote] = useDraft(`${label}:note`, '');
    useUnsavedChanges(!!amount || !!note.trim());
    const save = useAction(
        () => api(url, 'POST', { amount: Number(amount), note }),
        done,
        () => {
            setAmount('');
            setNote('');
        },
    );
    const valid = Number.isInteger(Number(amount)) && Number(amount) > 0 && !!note.trim();
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit}>
            <Label>{label}</Label>
            <div className="flex gap-2">
                <Input className="w-20 shrink-0" type="number" min={1} max={max} value={amount} onChange={(e) => setAmount(e.target.value)} aria-label={`${label}: amount`} />
                <Input className="min-w-0 flex-1" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={notePlaceholder} aria-label={`${label}: note`} />
                <Button type="submit" variant="outline" className="mt-0.5 shrink-0" disabled={!valid || save.isPending}>
                    {button}
                </Button>
            </div>
        </form>
    );
}
