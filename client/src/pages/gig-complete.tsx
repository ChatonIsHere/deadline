import { shownText } from '@shared/mentions';
import { splitPot } from '@shared/pay';
import { slotCount } from '@shared/slots';
import { type Danger, goingDark } from '@shared/gig-danger';
import { completeInput, type CompleteInput, finishInput, type FinishInput, fixerCutOf, type GigCrew, type GigView, isLive, MAX_AMOUNT } from '@shared/schemas';
import { CalendarClock, Minus, Plus } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { EbMark, FieldError, Icon, Loading, Money, Pay, Say } from '@/components/common';
import { PageHeader } from '@/components/page-nav';
import { Markdown, MarkdownEditor } from '@/components/markdown';
import { RunnerAvatar, RunnerChip } from '@/components/runner';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { DANGER_HELP, DANGER_OPTIONS } from '@/components/gig-danger';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useGig, useGigCrews, useUser } from '@/lib/api';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';
import { useFormatSessionRange } from '@/lib/time';
import { cn, firstIssue } from '@/lib/utils';

// Amounts are strings while typing so boxes can be empty
type Amounts = { eb: string; ip: string; text: string };
const blank: Amounts = { eb: '', ip: '', text: '' };
const num = (s: string) => (s.trim() === '' ? null : Number(s));

/** The GM's debrief: what happened and what everyone earned. Completing sends payout DMs. */
export function GigComplete() {
    const { id } = useParams();
    const me = useUser();
    const { data: gig, isError } = useGig(id);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    if (isError) return <Say>no such gig.</Say>;
    if (!gig) return <Loading>pulling records...</Loading>;
    if (!isLive(gig.status)) return <Say>that gig isn't live.</Say>;
    return gig.operation ? <PayoutForm gig={gig} /> : <DebriefForm gig={gig} />;
}

/**
 * What the crew pulled off: the primary objective, and how many times each secondary one was
 * done (0 or 1 for a one-off bonus, any number for a per-each one).
 */
type Done = { primary: boolean; objectives: number[] };

/** The crew's pay from the objectives they pulled off. */
const objectivesPay = (gig: GigView, done: Done) =>
    (done.primary ? gig.pay : 0) + gig.objectives.reduce((sum, o, i) => sum + (o.bonus ?? 0) * (done.objectives[i] ?? 0), 0);

/** How a pot works out between the runners on the gig. */
function PotLine({ pot, runners }: { pot: number; runners: number }) {
    if (!runners) return <Say>nobody on the gig to split it.</Say>;
    const cuts = splitPot(pot, runners);
    const left = cuts.filter((c) => c > cuts[cuts.length - 1]).length;
    return (
        <p className="text-right text-xs text-muted-foreground">
            {cuts[cuts.length - 1].toLocaleString('en-GB')} each between {runners}
            {left > 0 && (left === 1 ? ', and the oldest character gets 1 more' : `, and the ${left} oldest characters get 1 more`)}
        </p>
    );
}

function DebriefForm({ gig }: { gig: GigView }) {
    const navigate = useNavigate();
    const runners = gig.slots.flatMap((s) => (s.runner && s.runner.id ? [s.runner] : []));
    const [summary, setSummary, summary0] = useDraft('summary', '');
    const [done, setDone, done0] = useDraft<Done>('done', { primary: true, objectives: gig.objectives.map(() => 0) });
    const [crew, setCrew, crew0] = useDraft('crew', { bonus: '', ip: '', text: '' });
    const [extra, setExtra, extra0] = useDraft<Record<string, Amounts>>('extra', {});
    // HQ IP by crew
    const [hq, setHq, hq0] = useDraft<Record<string, string>>('hq', {});
    // A player fixer's cut, in percent: their usual one to start with
    const [cut, setCut, cut0] = useDraft('fixer-cut', gig.fixerCutDefault === null ? '' : String(gig.fixerCutDefault));
    // How hard it turned out to be, as posted to start with, and whether there was any combat
    const [danger, setDanger, danger0] = useDraft<Danger | ''>('danger', gig.danger ?? '');
    const [noCombat, setNoCombat, noCombat0] = useDraft('no-combat', false);
    // A team of an Operation: whether it pulled off its part, and its money going out ahead of the others'
    const [failed, setFailed, failed0] = useDraft('failed', false);
    const [payNow, setPayNow, payNow0] = useDraft('pay-now', false);
    const team = gig.team;
    const [error, setError] = useState('');
    useUnsavedForm({ summary, done, crew, extra, hq, cut, danger, noCombat, failed, payNow }, { summary: summary0, done: done0, crew: crew0, extra: extra0, hq: hq0, cut: cut0, danger: danger0, noCombat: noCombat0, failed: failed0, payNow: payNow0 });

    const fromObjectives = objectivesPay(gig, done);
    const bonus = num(crew.bonus);
    const pay = fromObjectives + (bonus && bonus > 0 ? bonus : 0);
    // Everything the crew is paid, which the fixer's cut is a percent of
    const crewPay = gig.splitPay ? pay : pay * runners.length;

    const complete = useAction((input: CompleteInput) => api(`/api/gigs/${gig.id}/complete`, 'POST', input), team ? (payNow ? 'team done. payouts sent.' : 'team done. their money waits for the others.') : 'job done. payouts sent.', () => navigate(`/gigs/${team?.operation.ref ?? gig.ref}`));

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (bonus !== null && (!Number.isInteger(bonus) || bonus < 0)) {
            setError('The bonus needs to be a whole number of eddies.');
            return;
        }
        const percent = gig.fixerCutDefault === null || team ? null : num(cut);
        if (percent !== null && (!Number.isInteger(percent) || percent < 0 || percent > 100)) {
            setError("The fixer's cut needs to be a whole percent, 0 to 100.");
            return;
        }
        const result = completeInput.safeParse({
            summary: summary.trim() || null,
            eb: pay || null,
            ip: num(crew.ip),
            text: crew.text,
            runners: Object.entries(extra).map(([runnerId, a]) => ({ runnerId, eb: num(a.eb), ip: num(a.ip), text: a.text })),
            crews: Object.entries(hq).flatMap(([crewId, v]) => (num(v) ? [{ crewId, hqIp: num(v)! }] : [])),
            fixerCut: percent || null,
            danger: danger || null,
            noCombat,
            ...(team && { failed, payNow }),
        });
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        complete.mutate(result.data);
    };

    const setRunner = (runnerId: string, patch: Partial<Amounts>) => setExtra((x) => ({ ...x, [runnerId]: { ...(x[runnerId] ?? blank), ...patch } }));

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="space-y-1">
                <PageHeader to={`/gigs/${team?.operation.id ?? gig.id}`} picture={null} label={team ? 'DEBRIEF TEAM' : 'COMPLETE GIG'} name={gig.name} />
                <Say>{team ? 'IP and downtime go out now. their money waits until every team is done, unless you send it now.' : 'completing locks the post. everyone on the gig gets a DM with their payout and a way to rate the fixer.'}</Say>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                    <GigDetails gig={gig} />
                    <Objectives gig={gig} done={done} onChange={setDone} />
                    <Card className="space-y-4">
                        <CardTitle help={DANGER_HELP}>How it went</CardTitle>
                        <div>
                            <Label htmlFor="danger">Danger</Label>
                            <Select id="danger" value={danger} onChange={(d) => setDanger(d as Danger | '')} options={DANGER_OPTIONS} />
                        </div>
                        <label className="flex cursor-pointer items-start gap-3">
                            <Tick checked={noCombat} onChange={setNoCombat} />
                            <span className="min-w-0 flex-1">No combat: the crew got through it without a single Round of it</span>
                        </label>
                        {noCombat && !goingDark(danger || null) && <Say>going dark only counts on a Typical or Dangerous job.</Say>}
                        {team && (
                            <>
                                <label className="flex cursor-pointer items-start gap-3">
                                    <Tick checked={failed} onChange={setFailed} />
                                    <span className="min-w-0 flex-1">They didn't pull off their part</span>
                                </label>
                                <label className="flex cursor-pointer items-start gap-3">
                                    <Tick checked={payNow} onChange={setPayNow} />
                                    <span className="min-w-0 flex-1">Pay them now, without waiting for the other teams</span>
                                </label>
                            </>
                        )}
                    </Card>
                    <Card className="space-y-4">
                        <CardTitle help={gig.splitPay ? 'the pot is divided between everyone on the gig. IP and anything else goes to each of them.' : 'everyone on the gig gets these. pay comes from the objectives ticked off, plus any bonus.'}>Crew rewards</CardTitle>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-4 gap-y-3 sm:grid-cols-[auto_1fr_auto]">
                            <div className="hidden sm:block">
                                <Label>Objectives</Label>
                                <p className="flex h-9 items-center">
                                    <Money amount={fromObjectives} />
                                </p>
                            </div>
                            <Amount id="bonus" label="Bonus" icon value={crew.bonus} onChange={(v) => setCrew({ ...crew, bonus: v })} />
                            <div className="text-right">
                                <Label>{gig.splitPay ? 'Pot' : 'Pay each'}</Label>
                                <p className="flex h-9 items-center justify-end text-lg">
                                    <Money amount={pay} />
                                </p>
                            </div>
                        </div>
                        {gig.splitPay && <PotLine pot={pay} runners={runners.length} />}
                        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3">
                            <Amount id="ip" label="IP" value={crew.ip} onChange={(ip) => setCrew({ ...crew, ip })} />
                            <div>
                                <Label htmlFor="crew-extra">Other rewards</Label>
                                <Input id="crew-extra" value={crew.text} onChange={(e) => setCrew({ ...crew, text: e.target.value })} maxLength={200} placeholder="e.g. a favour from Rogue" />
                            </div>
                        </div>
                    </Card>

                    <Card className="space-y-2">
                        <CardTitle>What happened</CardTitle>
                        <MarkdownEditor label="What happened" value={summary} onChange={setSummary} max={2000} />
                    </Card>
                </div>

                <div className="space-y-5">
                    <Card className="space-y-4">
                        <CardTitle help={gig.splitPay ? "on top of their cut of the pot. it doesn't come out of it." : 'on top of what everyone gets.'}>Extra for individual runners</CardTitle>
                        {!runners.length && <Say>nobody's on this gig.</Say>}
                        {runners.map((r) => {
                            const a = extra[r.id] ?? blank;
                            return (
                                <div key={r.id} className="space-y-2 border-b-2 border-border pb-4 last:border-0 last:pb-0">
                                    <RunnerChip runner={r} />
                                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[8rem_7rem_minmax(0,1fr)]">
                                        <Amount id={`eb-${r.id}`} label="Pay" icon value={a.eb} onChange={(eb) => setRunner(r.id, { eb })} />
                                        <Amount id={`ip-${r.id}`} label="IP" value={a.ip} onChange={(ip) => setRunner(r.id, { ip })} />
                                        <div className="col-span-2 sm:col-span-1">
                                            <Label htmlFor={`text-${r.id}`}>Other</Label>
                                            <Input id={`text-${r.id}`} value={a.text} onChange={(e) => setRunner(r.id, { text: e.target.value })} maxLength={200} />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </Card>

                    <CrewHq gigId={gig.id} value={hq} onChange={setHq} />

                    {gig.fixerCutDefault !== null && !team && <FixerCut name={gig.fixerName} value={cut} onChange={setCut} crewPay={crewPay} />}

                    <div className="flex flex-wrap items-center justify-end gap-3">
                        <FieldError>{error}</FieldError>
                        <Button type="submit" disabled={complete.isPending}>
                            {team ? `Finish ${team.name}` : 'Complete the gig'}
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}

/** A team's own pay, from its debrief: each runner's and everyone's. */
const teamPay = (t: GigView) => {
    const on = t.slots.filter((s) => s.runner).length;
    const eb = t.crewRewards?.eb ?? 0;
    return t.splitPay ? eb : eb * on;
};

/** The end of an Operation: who shares in the main objective, and what it pays. Anything teams are still waiting for goes out with it. */
function PayoutForm({ gig }: { gig: GigView }) {
    const navigate = useNavigate();
    const o = gig.operation!;
    const played = o.teams.filter((t) => t.status === 'completed');
    const waiting = o.teams.filter((t) => isLive(t.status));
    const allSucceeded = played.length > 0 && o.teams.every((t) => t.status === 'completed' && !t.team!.failed);
    const [summary, setSummary, summary0] = useDraft('summary', '');
    const [form, setForm, form0] = useDraft('payout', {
        primary: true,
        all: allSucceeded,
        bonus: '',
        ip: '',
        text: '',
        teamIds: played.filter((t) => !t.team!.failed).map((t) => t.id),
        cut: gig.fixerCutDefault === null ? '' : String(gig.fixerCutDefault),
    });
    const [error, setError] = useState('');
    useUnsavedForm({ summary, form }, { summary: summary0, form: form0 });
    const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));
    const finish = useAction((input: FinishInput) => api(`/api/operations/${gig.id}/finish`, 'POST', input), 'operation done. payouts sent.', () => navigate(`/gigs/${gig.ref}`), { put: 'gigs' });

    const on = (t: GigView) => t.slots.flatMap((s) => (s.runner?.id ? [s.runner] : []));
    const sharing = played.filter((t) => form.teamIds.includes(t.id)).flatMap(on);
    const bonus = num(form.bonus);
    const pay = (form.primary ? gig.pay : 0) + (form.all ? (o.allBonus ?? 0) : 0) + (bonus && bonus > 0 ? bonus : 0);
    const crewPay = (sharing.length ? (gig.splitPay ? pay : pay * sharing.length) : 0) + played.reduce((sum, t) => sum + teamPay(t), 0);
    const dead = played.flatMap(on).filter((r) => r.status === 'dead');

    if (waiting.length || !played.length) {
        return (
            <div className="space-y-3">
                <PageHeader to={`/gigs/${gig.id}`} picture={null} label="PAY OUT" name={gig.name} />
                <Say>{waiting.length ? `still waiting on ${waiting.map((t) => t.team!.name).join(' and ')}.` : 'no team has played this one.'}</Say>
            </div>
        );
    }

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (bonus !== null && (!Number.isInteger(bonus) || bonus < 0)) return setError('The bonus needs to be a whole number of eddies.');
        const percent = gig.fixerCutDefault === null ? null : num(form.cut);
        if (percent !== null && (!Number.isInteger(percent) || percent < 0 || percent > 100)) return setError("The fixer's cut needs to be a whole percent, 0 to 100.");
        const result = finishInput.safeParse({ summary: summary.trim() || null, eb: pay || null, ip: num(form.ip), text: form.text, teamIds: form.teamIds, fixerCut: percent || null });
        if (!result.success) return setError(firstIssue(result.error));
        finish.mutate(result.data);
    };

    return (
        <form onSubmit={submit} className="space-y-5">
            <div className="space-y-1">
                <PageHeader to={`/gigs/${gig.id}`} picture={null} label="PAY OUT" name={gig.name} />
                <Say>this closes the operation. everyone gets a DM with what they're paid.</Say>
            </div>
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
                <div className="space-y-5">
                    <Card className="space-y-4">
                        <CardTitle help="ticked teams share in what the operation pays. a team's own hazard pay and bonuses are theirs either way.">Teams</CardTitle>
                        {o.teams.map((t) => {
                            const done = t.status === 'completed';
                            return (
                                <label key={t.id} className={cn('flex items-start gap-3', done ? 'cursor-pointer' : 'text-muted-foreground')}>
                                    <input type="checkbox" className="mt-1" disabled={!done} checked={done && form.teamIds.includes(t.id)} onChange={(e) => set({ teamIds: e.target.checked ? [...form.teamIds, t.id] : form.teamIds.filter((x) => x !== t.id) })} />
                                    <span className="min-w-0 flex-1">
                                        {t.team!.name}
                                        <span className="block text-xs text-muted-foreground">{!done ? 'Called off' : `${on(t).length} runner${on(t).length === 1 ? '' : 's'}${t.team!.failed ? ", didn't pull it off" : ''}`}</span>
                                    </span>
                                    {done && teamPay(t) > 0 && (
                                        <span className="shrink-0 text-right">
                                            <Money amount={teamPay(t)} />
                                            <span className="block text-xs text-muted-foreground">{t.team!.payHeld ? 'goes out now' : 'paid already'}</span>
                                        </span>
                                    )}
                                </label>
                            );
                        })}
                        {dead.length > 0 && <Say>{`${dead.map((r) => r.handle).join(' and ')} flatlined. their money goes to their account. use Hand out belongings on their profile to pass it on.`}</Say>}
                    </Card>
                    <Card className="space-y-4">
                        <CardTitle>Objectives</CardTitle>
                        <label className="flex cursor-pointer items-start gap-3">
                            <Tick checked={form.primary} onChange={(primary) => set({ primary })} />
                            <ul className="min-w-0 flex-1 space-y-1">
                                {gig.primaryObjective.map((part, i) => (
                                    <li key={i}>
                                        <Markdown inline text={part} />
                                    </li>
                                ))}
                            </ul>
                            <Money amount={gig.pay} className={form.primary ? 'shrink-0' : 'shrink-0 text-muted-foreground'} />
                        </label>
                        {o.allBonus && (
                            <label className="flex cursor-pointer items-start gap-3">
                                <Tick checked={form.all} onChange={(all) => set({ all })} />
                                <span className="min-w-0 flex-1">Every team succeeded</span>
                                <Money amount={o.allBonus} className={form.all ? 'shrink-0' : 'shrink-0 text-muted-foreground'} />
                            </label>
                        )}
                    </Card>
                </div>
                <div className="space-y-5">
                    <Card className="space-y-4">
                        <CardTitle help={gig.splitPay ? 'one pot, divided between everyone on the ticked teams. IP and anything else goes to each of them.' : 'everyone on the ticked teams gets these, on top of what their team earned.'}>Operation rewards</CardTitle>
                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4">
                            <Amount id="bonus" label="Bonus" icon value={form.bonus} onChange={(v) => set({ bonus: v })} />
                            <div className="text-right">
                                <Label>{gig.splitPay ? 'Pot' : 'Pay each'}</Label>
                                <p className="flex h-9 items-center justify-end text-lg">
                                    <Money amount={pay} />
                                </p>
                            </div>
                        </div>
                        {gig.splitPay ? <PotLine pot={pay} runners={sharing.length} /> : <p className="text-right text-xs text-muted-foreground">{`to ${sharing.length} runner${sharing.length === 1 ? '' : 's'}`}</p>}
                        <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-3">
                            <Amount id="ip" label="IP" value={form.ip} onChange={(ip) => set({ ip })} />
                            <div>
                                <Label htmlFor="crew-extra">Other rewards</Label>
                                <Input id="crew-extra" value={form.text} onChange={(e) => set({ text: e.target.value })} maxLength={200} placeholder="e.g. a favour from Rogue" />
                            </div>
                        </div>
                    </Card>
                    {gig.fixerCutDefault !== null && <FixerCut name={gig.fixerName} value={form.cut} onChange={(cut) => set({ cut })} crewPay={crewPay} />}
                    <Card className="space-y-2">
                        <CardTitle>What happened</CardTitle>
                        <MarkdownEditor label="What happened" value={summary} onChange={setSummary} max={2000} />
                    </Card>
                    <div className="flex flex-wrap items-center justify-end gap-3">
                        <FieldError>{error}</FieldError>
                        <Button type="submit" disabled={finish.isPending}>
                            Pay out
                        </Button>
                    </div>
                </div>
            </div>
        </form>
    );
}

/**
 * A player fixer's cut: a percent of everything the crew is paid, on top (nobody's pay comes
 * down). Starts at their usual cut, set on their fixer profile.
 */
function FixerCut({ name, value, onChange, crewPay }: { name: string; value: string; onChange: (value: string) => void; crewPay: number }) {
    const percent = num(value);
    const valid = percent !== null && Number.isInteger(percent) && percent >= 0 && percent <= 100;
    return (
        <Card className="space-y-3">
            <CardTitle help="a player fixer gets a cut of the job: a percent of everything the crew is paid, on top. nobody's pay comes down for it. they get a DM and a message from DEADLINE with their cut.">Fixer's cut</CardTitle>
            <div className="flex items-end gap-3">
                <div className="w-36 shrink-0">
                    <Label htmlFor="fixer-cut">{name}</Label>
                    <Input id="fixer-cut" type="number" min={0} max={100} after="%" value={value} onChange={(e) => onChange(e.target.value)} />
                </div>
                <p className="flex h-9 flex-1 items-center justify-end gap-2 text-sm text-muted-foreground">
                    of <Money amount={crewPay} /> =
                    <Money amount={valid ? fixerCutOf(percent, crewPay) : 0} className="text-lg text-foreground" />
                </p>
            </div>
        </Card>
    );
}

/** HQ IP for each crew that was on the gig: it had a crew slot, or one of its runners went. */
function CrewHq({ gigId, value, onChange }: { gigId: string; value: Record<string, string>; onChange: (value: Record<string, string>) => void }) {
    const { data: crews } = useGigCrews(gigId);
    return (
        <Card className="space-y-4">
            <CardTitle help="goes into the crew's pool, for its founders to spend. crews show here if they had a slot on the gig or one of their runners went.">HQ IP</CardTitle>
            {!crews ? <Say>checking crews...</Say> : !crews.length && <Say>no crews on this gig.</Say>}
            {crews?.map((c) => (
                <CrewHqRow key={c.id} crew={c} value={value[c.id] ?? ''} onChange={(v) => onChange({ ...value, [c.id]: v })} />
            ))}
        </Card>
    );
}

function CrewHqRow({ crew, value, onChange }: { crew: GigCrew; value: string; onChange: (value: string) => void }) {
    return (
        <div className="flex items-end gap-3 border-b-2 border-border pb-4 last:border-0 last:pb-0">
            <RunnerAvatar runner={{ handle: crew.name, imageId: crew.imageId }} large className="size-12 text-xl" />
            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-accent">{crew.name}</p>
                {crew.runners.length ? (
                    <div className="flex flex-wrap gap-x-3 gap-y-1">
                        {crew.runners.map((r) => (
                            <RunnerChip key={r.id} runner={r} />
                        ))}
                    </div>
                ) : (
                    <Say>had a slot. none of its runners went.</Say>
                )}
            </div>
            <div className="w-28 shrink-0">
                <Amount id={`hq-${crew.id}`} label="HQ IP" value={value} onChange={onChange} />
            </div>
        </div>
    );
}

/** The basics, for reference while writing the debrief. */
function GigDetails({ gig }: { gig: GigView }) {
    const formatSessionRange = useFormatSessionRange();
    return (
        <Card className="space-y-2">
            <CardTitle>Details</CardTitle>
            <Detail icon="fixer" label="Fixer" value={gig.fixerName} />
            <Detail icon="location" label="Location" value={gig.location} />
            {gig.sessionAt && <Detail icon={<CalendarClock className="size-4 shrink-0 text-accent" />} label="Session" value={formatSessionRange(gig.sessionAt, gig.sessionEndAt)} />}
            <Detail icon="crew" label="Crew" value={slotCount(gig.slots)} />
            {/* Admins know every bonus, undisclosed ones included */}
            <Detail icon="eb" label="On offer" value={<Pay gig={{ ...gig, objectives: gig.objectives.map((o) => ({ ...o, secret: false })) }} />} />
        </Card>
    );
}

/** `icon`: one of the bot's emoji by name, or an icon element. */
function Detail({ icon, label, value }: { icon: string | ReactNode; label: string; value: ReactNode }) {
    return (
        <div className="flex items-center gap-3">
            {typeof icon === 'string' ? <Icon name={icon} /> : icon}
            <span className="w-20 shrink-0 text-muted-foreground">{label}</span>
            <span className="min-w-0">{value}</span>
        </div>
    );
}

/** Every objective with what it pays. Tick off what the crew did; count the per-each ones. */
function Objectives({ gig, done, onChange }: { gig: GigView; done: Done; onChange: (done: Done) => void }) {
    const setCount = (i: number, count: number) => onChange({ ...done, objectives: done.objectives.map((c, j) => (j === i ? Math.max(0, count) : c)) });
    return (
        <Card className="space-y-4">
            <CardTitle help="tick what the crew pulled off. per-each bonuses take a count. it all adds up to the crew's pay.">Objectives</CardTitle>
            {/* A team's is the Operation's, paid at the end. What's its own is the hazard pay */}
            {gig.team && !gig.pay && !gig.objectives.length && <Say>nothing of their own to tick off. the operation pays at the end.</Say>}
            {(!gig.team || gig.pay > 0) && <div>
                <p className={cn('mb-1 flex items-center gap-2', overlineClass)}>
                    <Icon name="objective" /> {gig.team ? 'Hazard pay' : 'Primary objective'}
                </p>
                <label className="flex cursor-pointer items-start gap-3">
                    <Tick checked={done.primary} onChange={(primary) => onChange({ ...done, primary })} />
                    <ul className="min-w-0 flex-1 space-y-1">
                        {gig.team ? (
                            <li>For going in</li>
                        ) : (
                            gig.primaryObjective.map((part, i) => (
                                <li key={i}>
                                    <Markdown inline text={part} />
                                </li>
                            ))
                        )}
                    </ul>
                    <Money amount={gig.pay} className={done.primary ? 'shrink-0' : 'shrink-0 text-muted-foreground'} />
                </label>
            </div>}
            {gig.objectives.length > 0 && (
                <div>
                    <p className={cn('mb-1 flex items-center gap-2', overlineClass)}>
                        <Icon name="bonus" /> Secondary objectives
                    </p>
                    <ul className="space-y-2">
                        {gig.objectives.map((o, i) => {
                            const count = done.objectives[i] ?? 0;
                            const text = (
                                <span className="min-w-0 flex-1">
                                    <Markdown inline text={o.text} />
                                    {o.hidden && <span className="ml-2 text-xs text-accent uppercase">{o.secret ? 'not disclosed yet' : 'was hidden'}</span>}
                                </span>
                            );
                            const worth = o.bonus ? (
                                <span className={count ? 'flex shrink-0 items-center gap-1' : 'flex shrink-0 items-center gap-1 text-muted-foreground'}>
                                    <span className={cn('font-semibold', count > 0 && 'text-primary')}>+</span>
                                    <Money amount={o.bonus} className={count ? undefined : 'text-muted-foreground'} />
                                    {o.each && <span className="text-muted-foreground">each</span>}
                                </span>
                            ) : (
                                <span className="shrink-0 text-muted-foreground">no bonus</span>
                            );
                            // Per-each ones tick too (once), and the counter beside the bonus takes it higher
                            return (
                                <li key={i} className="flex items-start gap-3">
                                    <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
                                        <Tick checked={count > 0} onChange={(on) => setCount(i, on ? 1 : 0)} />
                                        {text}
                                    </label>
                                    {o.each && <Counter label={shownText(o.text)} value={count} onChange={(c) => setCount(i, c)} />}
                                    {worth}
                                </li>
                            );
                        })}
                    </ul>
                </div>
            )}
        </Card>
    );
}

function Tick({ checked, onChange }: { checked: boolean; onChange: (checked: boolean) => void }) {
    return <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1" />;
}

/** How many times a per-each objective was done. */
function Counter({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
    return (
        <span className="flex shrink-0 items-center">
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`One fewer: ${label}`} disabled={value === 0} onClick={() => onChange(value - 1)}>
                <Minus className="size-3.5" />
            </Button>
            <span className="w-6 text-center tabular-nums" aria-live="polite">
                {value}
            </span>
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`One more: ${label}`} onClick={() => onChange(value + 1)}>
                <Plus className="size-3.5" />
            </Button>
        </span>
    );
}

function Amount({ id, label, value, onChange, icon }: { id: string; label: string; value: string; onChange: (v: string) => void; icon?: boolean }) {
    return (
        <div>
            <Label htmlFor={id}>{label}</Label>
            <Input id={id} before={icon ? <EbMark className="text-primary" /> : undefined} type="number" min={0} max={MAX_AMOUNT} value={value} onChange={(e) => onChange(e.target.value)} />
        </div>
    );
}
