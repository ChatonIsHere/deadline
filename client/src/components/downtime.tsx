import { CUT_ACTIVITY, cutCanGrow, percentText } from '@shared/admin-cut';
import { LIFESTYLES, periodName, signed } from '@shared/downtime';
import { daysUnpaid, GRACE_DAYS } from '@shared/subscriptions';
import type { DowntimeEntryView, DowntimeStart, DowntimeView, HustleResult, RunnerActivity, RunnerView } from '@shared/schemas';
import type { EntryRolled } from '@shared/dice';
import { shownText } from '@shared/mentions';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { createContext, type FormEvent, useContext, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { Alert, ConfirmDialog, Eb, FieldError, Help, Money, Say, Stat } from '@/components/common';
import { CutSoFar } from '@/components/admin-cut';
import { MentionText } from '@/components/mentions';
import { Contribute } from '@/components/projects';
import { MoreMenu } from '@/components/ui/menu';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useDowntimeMonth, usePrefs, useQuinnOn, useRunnerBank, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { useProjects } from '@/lib/projects';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { cn } from '@/lib/utils';

const LOG_LABEL: Record<DowntimeEntryView['kind'], string> = { monthly: 'Month start', gig: 'Gig', spend: 'Spent', admin: 'Added by an admin' };

/** Roll with Quinn is on and it's their own runner, so Quinn can roll for them (it posts in their name) */
const CanRoll = createContext(false);
/** They bank on the board (an open primary account), so a hustle's pay goes in as it's rolled. False: it's on their sheet. Undefined while loading. */
const Banks = createContext<boolean | undefined>(undefined);

/** Where a rolled hustle's pay went, for its notification */
const payNote = (pay: number | null, banked: { account: string; amount: number } | null) =>
    banked ? `${banked.amount.toLocaleString('en-GB')}eb banked to ${banked.account}` : pay ? `${pay.toLocaleString('en-GB')}eb: on your sheet` : 'no pay this time';

/**
 * A runner's downtime: what they have and the controls, with activities and found resources in
 * their own windows. The server only sends it to their player and admins, so nobody else gets this.
 */
export function DowntimeCard({ runner }: { runner: RunnerView }) {
    const me = useUser();
    const d = runner.downtime;
    const url = `/api/runners/${runner.id}/downtime`;
    const skip = useAction(() => api(`${url}/skip`, 'POST'), 'month skipped. nothing due.');
    const [panel, setPanel] = useState<'spend' | 'skip' | 'found' | 'add' | 'log' | null>(null);
    const canRoll = useQuinnOn() && runner.ownerId === me.id;
    const { data: bank } = useRunnerBank(runner.id, canRoll);
    const banks = bank ? bank.accounts.some((a) => a.primary && !a.closed) : undefined;
    const { data: prefs } = usePrefs();
    const oneTap = canRoll && !!prefs?.oneTapHustle;
    if (!d) return null;
    const hustles = oneTap ? d.activities.filter((a) => a.dice && a.rollUse === 'pay') : [];

    return (
        <CanRoll.Provider value={canRoll}>
            <Banks.Provider value={banks}>
                <Card className="space-y-4" data-tour="lifestyle-downtime">
                    {/* One main thing (Spend DT, activities inside it), the rest under More */}
                    <CardTitle
                        private
                        help="DT resets at noon on the 1st, your time."
                        actions={
                            <>
                                <MoreMenu
                                    items={[
                                        { key: 'log', label: 'Month by month', hint: 'the whole log, a month at a time', onSelect: () => setPanel('log') },
                                        d.canSkip && { key: 'skip', label: 'Skip this month', hint: 'no game last month: no DT, nothing owed', onSelect: () => setPanel('skip') },
                                        !!(d.living || d.lifestyle) && { key: 'found', label: d.found ? `Found resources: ${lifestyleName(d.found)}` : 'Found resources', hint: 'came by a lifestyle for a month', onSelect: () => setPanel('found') },
                                        me.isAdmin && { key: 'add', label: 'Add DT (admin)', onSelect: () => setPanel('add') },
                                    ]}
                                />
                                {hustles.length > 0 && <HustleButton url={url} hustles={hustles} balance={d.balance} />}
                                <Button size="sm" onClick={() => setPanel('spend')}>
                                    Spend DT
                                </Button>
                            </>
                        }
                    >
                        Downtime
                    </CardTitle>

                    <div className="flex flex-wrap items-end gap-x-8 gap-y-2">
                        <Stat value={d.balance} label={`DT left for ${periodName(d.month)}`} />
                        {/* Only what Lifestyle doesn't already say: this month going differently */}
                        {d.thisMonth?.skipped && <span className="text-sm text-muted-foreground">month skipped</span>}
                        {d.thisMonth?.first && <span className="text-sm text-muted-foreground">first month: DT starts next month</span>}
                        {d.thisMonth?.found && <span className="text-sm text-muted-foreground">found resources: {lifestyleName(d.thisMonth.found)}</span>}
                    </div>

                    {d.owed.length > 0 && (
                        <Alert
                            action={
                                <Button asChild variant="outline" size="sm">
                                    <Link to={`/runners/${runner.slug}/bank`}>Pay from the bank</Link>
                                </Button>
                            }
                        >
                            Living costs due for {d.owed.map((b) => periodName(b.month)).join(', ')}.
                            {d.owed.some((b) => daysUnpaid(b.since) >= GRACE_DAYS && !(d.canSkip && b.month === d.month)) && " past the week's grace: a death save every day until it's paid."}
                        </Alert>
                    )}

                    {!d.living && !d.lifestyle ? (
                        <Say>no living situation or lifestyle set, so no DT. set them on the Property and Lifestyle cards.</Say>
                    ) : null}

                    {d.cut && (
                        <section className="space-y-2 border-t border-border pt-3">
                            <div className="flex items-center gap-2">
                                <h3 className={headingClass}>DEADLINE's cut</h3>
                                <Help end>{`you get a percent of everything gigs pay their crews this month, paid when the month turns over.${d.cut.perChunk ? ` each ${d.cut.chunkDt} DT on DEADLINE admin work, under Spend DT, adds ${percentText(d.cut.perChunk)}, up to ${percentText(d.cut.max)}.` : ''}`}</Help>
                            </div>
                            <CutSoFar cut={d.cut} />
                        </section>
                    )}

                    {/* The latest few, whatever month; the whole log month by month in a window, from More */}
                    <section className="space-y-2 border-t border-border pt-3">
                        <h3 className={headingClass}>Latest</h3>
                        {d.recent.length ? (
                            <ul className="space-y-2">
                                {d.recent.map((e) => (
                                    <LogRow key={e.id} url={url} entry={e} month={e.month === d.month ? undefined : e.month} />
                                ))}
                            </ul>
                        ) : (
                            <Say>nothing in the log yet.</Say>
                        )}
                    </section>
                    <Dialog open={panel === 'log'} onOpenChange={(open) => setPanel(open ? 'log' : null)}>
                        <DialogContent className="max-w-2xl" aria-describedby={undefined}>
                            <DialogTitle help="what's come in and gone out, newest first. DT starts over each month: the arrows go back through earlier months.">DT log</DialogTitle>
                            <div className="mt-4">{panel === 'log' && <DowntimeLog runnerId={runner.id} current={d} />}</div>
                        </DialogContent>
                    </Dialog>

                    <SpendDialog runner={runner} open={panel === 'spend'} onOpenChange={(open) => setPanel(open ? 'spend' : null)} url={url} balance={d.balance} activities={d.cut && !cutCanGrow(d.cut, d.cut.dt) ? d.activities.filter((a) => a.id !== CUT_ACTIVITY) : d.activities} editUrl={`/runners/${runner.slug}/edit`} />
                    <ConfirmDialog
                        open={panel === 'skip'}
                        onOpenChange={(open) => setPanel(open ? 'skip' : null)}
                        variant="default"
                        title="Skip this month?"
                        description={`No game last month, so you can. You lose this month's DT and humanity change, and owe nothing.${d.thisMonth?.bill?.paidFrom ? ` What came out of ${d.thisMonth.bill.paidFrom} for it goes back.` : ''}`}
                        onConfirm={() => skip.mutate()}
                    />
                    <Dialog open={panel === 'found'} onOpenChange={(open) => setPanel(open ? 'found' : null)}>
                        <DialogContent aria-describedby={undefined}>
                            <DialogTitle help="came by a lifestyle for a month (a gig's perk, a friend's place)? the next month start gives its DT and humanity and charges no lifestyle. rent is still due. then it's back to your own.">Found resources</DialogTitle>
                            <div className="mt-4">{panel === 'found' && <FoundResources url={url} found={d.found} onDone={() => setPanel(null)} />}</div>
                        </DialogContent>
                    </Dialog>
                    {me.isAdmin && (
                        <Dialog open={panel === 'add'} onOpenChange={(open) => setPanel(open ? 'add' : null)}>
                            <DialogContent aria-describedby={undefined}>
                                <DialogTitle help="admins only: DT on top of what living and gigs give, with why.">Add DT</DialogTitle>
                                <div className="mt-4">{panel === 'add' && <AmountForm url={`${url}/add`} label="Add DT" button="Add" notePlaceholder="Why?" done="DT added." onDone={() => setPanel(null)} />}</div>
                            </DialogContent>
                        </Dialog>
                    )}
                </Card>
            </Banks.Provider>
        </CanRoll.Provider>
    );
}

/**
 * Spending DT: on something written in (the amount and what on), or on one of the activities,
 * which asks to confirm in the same window with its note to change.
 */
function SpendDialog({ runner, open, onOpenChange, url, balance, activities, editUrl }: { runner: RunnerView; open: boolean; onOpenChange: (open: boolean) => void; url: string; balance: number; activities: RunnerActivity[]; editUrl: string }) {
    const [picked, setPicked] = useState<RunnerActivity | null>(null);
    const [projects, setProjects] = useState(false);
    const { data } = useProjects(open);
    const going = (data?.projects.filter((p) => p.runner.id === runner.id && p.status === 'open').length ?? 0) + (data?.studio.filter((s) => s.runnerId === runner.id).length ?? 0);
    const canRoll = useContext(CanRoll);
    const close = (next: boolean) => {
        onOpenChange(next);
        if (next) return;
        setPicked(null);
        setProjects(false);
    };
    return (
        <Dialog open={open} onOpenChange={close}>
            {/* Room for the activities two to a row with their names whole */}
            <DialogContent className={activities.length && !projects ? 'max-w-3xl' : 'max-w-lg'}>
                {projects ? (
                    <Contribute runner={runner} known={balance} onDone={() => close(false)} back={() => setProjects(false)} />
                ) : picked ? (
                    <SpendActivity key={picked.id} url={url} activity={picked} balance={balance} editUrl={editUrl} onDone={() => close(false)} onBack={() => setPicked(null)} />
                ) : (
                    <>
                        <DialogTitle help="what it went on, as you'd note it on your sheet.">Spend DT</DialogTitle>
                        <DialogDescription>{balance} DT left.</DialogDescription>
                        <div className="mt-4">{open && <AmountForm url={`${url}/spend`} label="Spend DT" button="Record" notePlaceholder="What on?" done="spend recorded." max={balance} onDone={() => close(false)} />}</div>
                        {going > 0 && (
                            <section className="mt-5 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                                <h3 className={headingClass}>Or on projects</h3>
                                <p className="text-xs text-muted-foreground">{going} under way</p>
                                <Button size="sm" variant="outline" className="ml-auto" onClick={() => setProjects(true)}>
                                    Contribute to projects
                                </Button>
                            </section>
                        )}
                        {activities.length > 0 && (
                            <section className="mt-5 space-y-2 border-t border-border pt-4">
                                <div className="flex items-center gap-2">
                                    <h3 className={headingClass}>Or an activity</h3>
                                    <Help end>{`pick one to see it in full: its DT, with the note filled in. ${canRoll ? 'Quinn rolls its dice from the log once it is spent.' : 'roll anything it says to roll yourself.'}`}</Help>
                                </div>
                                <Activities activities={activities} balance={balance} onPick={setPicked} />
                            </section>
                        )}
                    </>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** Why a hustle can't be had in one tap just now, if it can't */
const hustleBlocked = (a: RunnerActivity, balance: number) => (a.needsRank ? `set ${a.role} rank first` : a.dt > balance ? `${a.dt} DT: only ${balance} left` : null);

/**
 * One-tap hustle (switched on on the Me page, with Roll with Quinn): a hustle's DT spent, Quinn's
 * roll and the pay into the bank (or on their sheet, when they don't bank), all in one tap, said in
 * one notification. If Quinn can't roll, the DT stays spent and the log keeps its Roll button. A menu
 * when the runner has a hustle for more than one role.
 */
function HustleButton({ url, hustles, balance }: { url: string; hustles: RunnerActivity[]; balance: number }) {
    const queryClient = useQueryClient();
    const go = useMutation({
        mutationFn: (a: RunnerActivity) => api<HustleResult>(`${url}/hustle`, 'POST', { activityId: a.id }),
        onSuccess: (r, a) => {
            void queryClient.invalidateQueries(undefined, { cancelRefetch: false });
            const name = a.role ? `${a.role} hustle` : a.name;
            if (r.problem) toast.warning(`${name}: ${r.problem}`);
            else if (r.roll) toast.success(`${name}: rolled ${r.roll.total}, ${payNote(r.pay, r.banked)}.`);
        },
        onError: (err) => toast.error(err.message),
    });
    const label = (a: RunnerActivity) => a.role ?? a.name;
    if (hustles.length === 1) {
        const [a] = hustles;
        const blocked = hustleBlocked(a, balance);
        return (
            // Faded rather than disabled when it can't be had, so a tap on a phone still says why
            <Button
                size="sm"
                variant="outline"
                disabled={go.isPending}
                aria-disabled={!!blocked}
                className={cn(blocked && 'opacity-40')}
                title={blocked ?? `${a.dt} DT: Quinn rolls it and the pay goes in the bank`}
                onClick={() => (blocked ? toast.info(`can't hustle yet: ${blocked}.`) : go.mutate(a))}
            >
                Hustle ({label(a)})
            </Button>
        );
    }
    return (
        <MoreMenu
            label="Hustle"
            items={hustles.map((a) => {
                const blocked = hustleBlocked(a, balance);
                return { key: a.id, label: label(a), hint: blocked ?? `${a.dt} DT${a.rank ? `, rank ${a.rank}` : ''}${a.band ? `: ${a.band}` : ''}`, disabled: !!blocked || go.isPending, onSelect: () => go.mutate(a) };
            })}
        />
    );
}

/** A line in the log: the DT in or out, what it was, and when (and which month, when `month` isn't this one). */
function LogRow({ url, entry: e, month }: { url: string; entry: DowntimeEntryView; month?: string }) {
    const tz = useTimeZone();
    return (
        <li className="live-in flex items-start gap-3 text-sm">
            <span className={cn('w-10 shrink-0 text-right font-display', e.amount < 0 ? 'text-destructive' : 'text-primary')}>{signed(e.amount)}</span>
            <span className="min-w-0 flex-1">
                <span className="break-words">{e.note ?? LOG_LABEL[e.kind]}</span>
                <span className="block text-xs text-muted-foreground">
                    {e.note ? `${LOG_LABEL[e.kind]} · ` : ''}
                    {formatDay(e.at, tz)}
                    {month && ` · ${periodName(month)}`}
                </span>
            </span>
            {e.roll && <EntryRoll url={`${url}/entries/${e.id}`} roll={e.roll} />}
        </li>
    );
}

/**
 * An activity's roll on its log line: Roll with Quinn makes it once, then what it came to. A
 * hustle's pay goes in the bank with the roll; one rolled before they banked (or before rolls
 * banked) keeps a Bank button, and with no account it's on their sheet. Without Roll with Quinn
 * there's nothing here: they roll themselves.
 */
function EntryRoll({ url, roll }: { url: string; roll: NonNullable<DowntimeEntryView['roll']> }) {
    const canRoll = useContext(CanRoll);
    const banks = useContext(Banks);
    const rolled = useAction(
        () => api<EntryRolled>(`${url}/roll`, 'POST'),
        (r) => `rolled ${r.total}${r.faces.length > 1 ? ` (${r.result})` : ''}${r.pay !== null ? `, ${payNote(r.pay, r.banked)}` : ''}${r.posted ? ', posted to Discord' : ''}.`,
    );
    const bank = useAction(() => api<{ account: string; amount: number }>(`${url}/bank`, 'POST'), (r) => `${r.amount.toLocaleString('en-GB')}eb into ${r.account}.`);
    if (roll.total === null) {
        if (!canRoll) return null;
        return (
            <Button size="sm" variant="accent" className="shrink-0" disabled={rolled.isPending} onClick={() => rolled.mutate()}>
                Roll {roll.dice}
            </Button>
        );
    }
    return (
        <span className="flex shrink-0 items-center gap-2 text-xs">
            <span className="text-muted-foreground">
                rolled <span className="text-foreground">{roll.result && roll.dice === '2d6' && roll.use === 'pay' ? roll.result : roll.total}</span>
                {roll.humanity !== null && `, humanity ${signed(roll.humanity)}`}
            </span>
            {roll.pay !== null &&
                (roll.pay > 0 && !roll.banked && banks === false ? (
                    <span className="text-muted-foreground">
                        <Eb amount={roll.pay} /> on your sheet
                    </span>
                ) : roll.pay > 0 && !roll.banked ? (
                    <Button size="sm" variant="accent" disabled={bank.isPending} onClick={() => bank.mutate()}>
                        {/* The symbol in the button's own colour: yellow on cyan is lost */}
                        Bank <Eb amount={roll.pay} className="[&>svg]:text-current" />
                    </Button>
                ) : (
                    <Eb amount={roll.pay} className="text-muted-foreground" />
                ))}
        </span>
    );
}

/**
 * Things to spend DT on, picked from the admins' list: anyone's first, then each role's (a
 * hustle), with what the runner's rank gives. Picking one asks to confirm, with the note to change.
 */
function Activities({ activities, balance, onPick }: { activities: RunnerActivity[]; balance: number; onPick: (a: RunnerActivity) => void }) {
    const groups = [
        { key: '', title: 'Anyone', role: false, items: activities.filter((a) => !a.role) },
        ...[...new Set(activities.flatMap((a) => (a.role ? [a.role] : [])))].map((role) => ({ key: role, title: role, role: true, items: activities.filter((a) => a.role === role) })),
    ].filter((g) => g.items.length);
    return (
        <div className="mt-3 space-y-4">
            {groups.map((g) => (
                <div key={g.key} className="space-y-1.5">
                    <p className={overlineClass}>{g.role ? `${g.title} hustle` : g.title}</p>
                    {/* Names whole, wrapping if they need to; the rows in a pair grow to the taller */}
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {g.items.map((a) => (
                            <li key={a.id}>
                                <button type="button" onClick={() => onPick(a)} className="cut-frame flex h-full w-full cursor-pointer flex-col gap-1 px-3 py-2.5 text-left [--cut:6px] [--frame:var(--color-border)] hover:[--frame:var(--color-primary)] focus-visible:[--frame:var(--color-accent)]">
                                    <span className="flex items-start justify-between gap-3">
                                        <span className="text-sm leading-snug">{a.name}</span>
                                        <span className={cn('shrink-0 pt-0.5 font-display text-xs', a.dt > balance ? 'text-muted-foreground' : 'text-primary')}>{a.dt} DT</span>
                                    </span>
                                    {a.description && <span className="line-clamp-2 text-xs text-muted-foreground">{shownText(a.description)}</span>}
                                    {a.role && (a.rank || a.needsRank) && <span className={cn('text-xs', a.rank ? 'text-accent' : 'text-destructive')}>{a.rank ? `rank ${a.rank}${a.band ? `: ${a.band}` : ''}` : 'no rank set'}</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}

function SpendActivity({ url, activity: a, balance, editUrl, onDone, onBack }: { url: string; activity: RunnerActivity; balance: number; editUrl: string; onDone: () => void; onBack: () => void }) {
    const [note, setNote] = useState(a.note);
    const canRoll = useContext(CanRoll);
    const spend = useAction(() => api(`${url}/spend`, 'POST', { amount: a.dt, note: note.trim(), activityId: a.id }), a.dice && canRoll ? `${a.dt} DT spent. roll ${a.dice} from the log.` : `${a.dt} DT spent.`, onDone);
    const noRank = a.needsRank;
    const short = a.dt > balance;
    return (
        <>
            <DialogTitle>{a.role ? `${a.name}: ${a.role}` : a.name}</DialogTitle>
            <DialogDescription className="text-sm"><MentionText inline text={a.description || `${a.dt} DT.`} /></DialogDescription>
            <div className="mt-4 space-y-3">
                {a.band && (
                    <p className="cut-frame px-3 py-2 text-sm [--cut:6px] [--frame:var(--color-accent)]">
                        {a.rank ? <span className="text-muted-foreground">rank {a.rank}: </span> : null}
                        {a.band}
                    </p>
                )}
                {noRank && (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Say>set {a.role} rank first: what it gives depends on it.</Say>
                        <Button asChild variant="outline" size="sm">
                            <Link to={editUrl}>Edit the runner</Link>
                        </Button>
                    </div>
                )}
                <div>
                    <Label htmlFor="activity-note">Note for the log</Label>
                    <Input id="activity-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {short && <FieldError>{balance} DT left: not enough.</FieldError>}
                    <Button variant="ghost" onClick={onBack}>
                        Back
                    </Button>
                    <Button disabled={short || noRank || !note.trim() || spend.isPending} onClick={() => spend.mutate()}>
                        Spend {a.dt} DT
                    </Button>
                </div>
            </div>
        </>
    );
}

const lifestyleName = (key: string | null) => LIFESTYLES.find((l) => l.key === key)?.label ?? key;

/**
 * Found resources: a lifestyle the runner came by. The next month start gives its DT and
 * Humanity and charges no lifestyle (rent as usual); then it's back to their own.
 */
function FoundResources({ url, found, onDone }: { url: string; found: string | null; onDone: () => void }) {
    const [picked, setPicked] = useState(found ?? '');
    const save = useAction((lifestyle: string | null) => api(`${url}/found`, 'PUT', { lifestyle }), (_: unknown) => (picked ? 'found resources set for next month.' : 'found resources taken back.'), onDone);
    const style = LIFESTYLES.find((l) => l.key === found);
    return (
        <div className="space-y-3">
            {style && (
                <p className="text-sm">
                    next month on <span className="text-primary">{style.label}</span>: +{style.dtMonth} DT from it, humanity {signed(style.humanity)}, no lifestyle cost.
                </p>
            )}
            <div className="flex flex-wrap gap-2">
                <Select
                    value={picked}
                    aria-label="The lifestyle found"
                    onChange={setPicked}
                    className="min-w-0 flex-1"
                    placeholder="Pick the lifestyle found"
                    options={LIFESTYLES.map((l) => ({ value: l.key, label: l.label, hint: `${l.dtMonth} DT a month` }))}
                />
                {found && (
                    <Button
                        variant="ghost"
                        disabled={save.isPending}
                        onClick={() => {
                            setPicked('');
                            save.mutate(null);
                        }}
                    >
                        Take back
                    </Button>
                )}
                <Button disabled={!picked || picked === found || save.isPending} onClick={() => save.mutate(picked)}>
                    Set
                </Button>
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
                    {start.moraleSaved > 0 && <span className="text-muted-foreground">crew Morale Boost: <Eb amount={start.moraleSaved} /> off Lifestyle</span>}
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
    // Newest first: this month, then the ones before it that have anything in them
    const months = [current.month, ...current.pastMonths];
    const [picked, setPicked] = useState(0);
    const at = Math.min(picked, months.length - 1);
    const month = months[at];
    const past = at > 0;
    const { data, isError } = useDowntimeMonth(runnerId, past ? month : null);
    const shown = past ? data : { start: null, entries: current.entries, balance: current.balance };

    return (
        <div className="space-y-3">
            <div className="flex items-center gap-2">
                <h3 className={cn('mr-auto', headingClass)}>{past ? monthLabel(month) : periodName(month)}</h3>
                {months.length > 1 && (
                    <div className="-mt-1 flex shrink-0 items-center">
                        <Button variant="ghost" size="icon" aria-label="Earlier month" title={at < months.length - 1 ? monthLabel(months[at + 1]) : undefined} disabled={at >= months.length - 1} onClick={() => setPicked(at + 1)}>
                            <ChevronLeft className="size-4" />
                        </Button>
                        <Button variant="ghost" size="icon" aria-label="Later month" title={past ? monthLabel(months[at - 1]) : undefined} disabled={!past} onClick={() => setPicked(at - 1)}>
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
                                <LogRow key={e.id} url={`/api/runners/${runnerId}/downtime`} entry={e} />
                            ))}
                        </ul>
                    ) : (
                        <Say>{past ? 'nothing came in or went out.' : 'nothing yet this month.'}</Say>
                    )}
                </>
            )}
        </div>
    );
}

/** An amount and a note, for spending DT or adding it. */
function AmountForm({ url, label, button, notePlaceholder, done, max, onDone }: { url: string; label: string; button: string; notePlaceholder: string; done: string; max?: number; onDone?: () => void }) {
    const [amount, setAmount] = useDraft(`${label}:amount`, '');
    const [note, setNote] = useDraft(`${label}:note`, '');
    useUnsavedChanges(!!amount || !!note.trim());
    const save = useAction(
        () => api(url, 'POST', { amount: Number(amount), note }),
        done,
        () => {
            setAmount('');
            setNote('');
            onDone?.();
        },
    );
    const valid = Number.isInteger(Number(amount)) && Number(amount) > 0 && !!note.trim();
    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (valid) save.mutate();
    };
    return (
        <form onSubmit={submit} className="flex flex-wrap items-end gap-2">
            <div className="w-32 shrink-0">
                <Label htmlFor={`${label}-amount`}>DT</Label>
                <Input id={`${label}-amount`} type="number" inputMode="numeric" min={1} max={max} value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
            </div>
            <div className="min-w-48 flex-1">
                <Label htmlFor={`${label}-note`}>{notePlaceholder.replace(/\?$/, '')}</Label>
                <Input id={`${label}-note`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={label === 'Spend DT' ? 'e.g. a week healing up' : undefined} />
            </div>
            <Button type="submit" className="shrink-0" disabled={!valid || save.isPending}>
                {button}
            </Button>
        </form>
    );
}
