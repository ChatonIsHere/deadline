import { type ReactNode, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CHECK_DIE, signed } from '@shared/dice';
import { beats, checkRoll, type InventionDice, lostDt } from '@shared/inventions';
import { begun, dtRoom, funded, projectHalf, projectRolls, projectTitle, type ProjectView, STUDIO_WEEK, type StudioProjectView } from '@shared/projects';
import type { ProjectsList } from '@shared/projects';
import { ConfirmButton, Eb, FieldError, Loading, Say } from '@/components/common';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, useAction, useBankChoices, useQuinnOn, useRunner, useUser } from '@/lib/api';
import { badgeOf, byNext, nextOf, PROJECT_SAVED, projectUrl, useProjects } from '@/lib/projects';
import { cn } from '@/lib/utils';

// A project's bars, its rolls, and putting money and DT in. The windows here open from the
// Projects tab, a project's own page, an invention's page and Spend DT.

const ebText = (n: number) => `${n.toLocaleString('en-GB')}eb`;
/** A whole number as typed, or null */
export const wholeOf = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : null);

/** How much is in, out of what it needs. `mark`: where it stops for its roll. */
function Bar({ label, text, value, max, mark, note }: { label: string; text: ReactNode; value: number; max: number; mark?: number; note?: ReactNode }) {
    const share = (n: number) => `${Math.min(100, Math.round((n / max) * 100))}%`;
    return (
        <div>
            <div className="mb-1 flex flex-wrap justify-between gap-x-3 text-xs text-muted-foreground">
                <span className="tabular-nums">{text}</span>
                {note && <span>{note}</span>}
            </div>
            <div className="relative h-2 bg-border" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
                <div className="h-full bg-primary motion-safe:transition-[width]" style={{ width: share(value) }} />
                {mark !== undefined && <div className="absolute -inset-y-1 w-0.5 bg-accent" style={{ left: share(mark) }} aria-hidden />}
            </div>
        </div>
    );
}

/** What it costs and how much of its DT is in */
export function ProjectBars({ project: p }: { project: ProjectView }) {
    const left = projectRolls(p);
    return (
        <div className="space-y-2">
            {p.money > 0 && (
                <Bar
                    label="Money put in"
                    value={p.given}
                    max={p.money}
                    text={
                        <>
                            <Eb amount={p.given} /> of <Eb amount={p.money} />
                        </>
                    }
                />
            )}
            {p.dtNeed > 0 && (
                <Bar
                    label="DT put in"
                    value={p.dtPut}
                    max={p.dtNeed}
                    mark={p.rolled ? undefined : projectHalf(p)}
                    text={
                        <>
                            {p.dtPut} of {p.dtNeed} DT
                            {p.dv !== null && (p.rolled ? (p.quantity > 1 ? ', and they all work' : ', and it works') : `, the roll${left > 1 ? 's' : ''} at ${projectHalf(p)}`)}
                            {!p.rolled && p.worked > 0 && `. ${p.worked} of ${p.quantity} work`}
                        </>
                    }
                    note={p.failures > 0 && (p.failures === 1 ? 'one roll failed' : `${p.failures} rolls failed`)}
                />
            )}
        </div>
    );
}

/** The next thing to do with it, as a button, and the window that does it. Nothing when there's nothing for whoever's looking. */
export function NextButton({ project: p, main = false, balance }: { project: ProjectView; /** The main one on its card: yellow */ main?: boolean; balance?: number }) {
    const [open, setOpen] = useState(false);
    const finish = useAction(() => api(`/api/projects/${p.id}/finish`, 'POST', { version: p.version }), 'finished.', undefined, PROJECT_SAVED);
    const next = nextOf(p);
    const mine = p.access === 'runner';
    if (next === 'closed' || (!mine && next !== 'money')) return null;
    const variant = main ? 'default' : next === 'roll' || next === 'finish' ? 'accent' : 'outline';
    if (next === 'finish')
        return (
            <Button size="sm" variant={variant} disabled={finish.isPending} onClick={() => finish.mutate()}>
                Finish it
            </Button>
        );
    return (
        <>
            <Button size="sm" variant={variant} onClick={() => setOpen(true)}>
                {next === 'roll' ? (projectRolls(p) > 1 ? 'Record the rolls' : 'Record the roll') : next === 'dt' ? 'Put DT in' : 'Put money in'}
            </Button>
            {next === 'roll' && <RollDialog key={p.version} project={p} open={open} onOpenChange={setOpen} />}
            {next === 'dt' && <ContributeDialog runner={p.runner} balance={balance} first={p.id} open={open} onOpenChange={setOpen} />}
            {next === 'money' && <MoneyDialog key={p.version} project={p} open={open} onOpenChange={setOpen} />}
        </>
    );
}

/** One in a list: what it is, where it's at, and the next thing to do */
export function ProjectRow({ project: p, runner, balance }: { project: ProjectView; /** Say whose it is */ runner?: boolean; balance?: number }) {
    const badge = badgeOf(p);
    return (
        <li className="cut-frame space-y-3 px-4 py-3 [--cut:6px]">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
                <div className="min-w-0 flex-1 basis-48 wrap-anywhere">
                    <p className="font-display">
                        <Link to={projectUrl(p.id)} className="hover:text-primary">
                            {projectTitle(p)}
                        </Link>
                    </p>
                    <p className="text-xs text-muted-foreground">{[runner && p.runner.handle, p.dv !== null && `DV${p.dv}`, p.spec.category].filter(Boolean).join(' · ')}</p>
                </div>
                <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            {p.status === 'open' && (
                <>
                    <ProjectBars project={p} />
                    <div className="flex flex-wrap justify-end gap-2">
                        <Button asChild variant="outline" size="sm">
                            <Link to={projectUrl(p.id)}>Open</Link>
                        </Button>
                        <NextButton project={p} balance={balance} />
                    </div>
                </>
            )}
        </li>
    );
}

// ---- Rolling

/** A roll or a bonus as typed: a whole number, below nothing too */
const whole = (text: string) => (/^[+-]?\d+$/.test(text.trim()) && Math.abs(Number(text)) <= 100 ? Number(text) : null);

/** Halfway: the bonus once, then a d10 for each one being made. The board adds them up. Quinn can roll the d10s for them. */
export function RollDialog({ project: p, open, onOpenChange }: { project: ProjectView; open: boolean; onOpenChange: (open: boolean) => void }) {
    const me = useUser();
    const quinnOn = useQuinnOn();
    const left = projectRolls(p);
    const dv = p.dv ?? 0;
    const adding = p.spec.bonus ?? 'TECH + Skill';
    const [bonus, setBonus] = useState(p.bonus === null ? '' : String(p.bonus));
    const [dice, setDice] = useState<string[]>(() => Array(left).fill(''));
    const many = left > 1;
    const adds = whole(bonus);
    const badBonus = !!bonus.trim() && (adds === null || adds < -50);
    const totals = dice.map((d) => (adds === null || whole(d) === null ? null : whole(d)! + adds));
    const ready = !badBonus && totals.every((t) => t !== null) && dice.every((d) => whole(d)! >= -50);
    const failed = totals.filter((t) => t !== null && !beats(t, dv)).length;
    const lost = lostDt(projectHalf(p), p.quantity, failed);
    const quinn = useAction(
        () => api<InventionDice>(`/api/projects/${p.id}/quinn`, 'POST', { bonus: adds }),
        (r) => `quinn rolled ${r.checks.join(', ')}${r.posted ? ". it's in the campaign channel." : '.'}`,
        (r) => setDice(r.checks.map(String)),
    );
    const record = useAction(
        () => api<ProjectView>(`/api/projects/${p.id}/roll`, 'POST', { version: p.version, bonus: adds, rolls: dice.map(whole) }),
        (made) => (made.status === 'done' ? "it works, and it's finished." : failed ? `recorded. ${lost} DT lost: put it back in, then roll ${many ? 'for the ones that failed' : 'again'}.` : 'it works. put in the rest of the DT.'),
        () => onOpenChange(false),
        PROJECT_SAVED,
    );
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle help={`${CHECK_DIE}: on a 10, roll another d10 and add it. on a 1, roll another and take it off. it works when the total beats the DV.${many ? ' each one being made is its own roll.' : ''}`}>{many ? `Record the ${left} rolls` : 'Record the roll'}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (ready && !record.isPending) record.mutate();
                    }}
                >
                    <p className="text-sm wrap-anywhere">
                        {projectTitle(p)}: <code className="text-primary">{checkRoll(adding)}</code> vs DV{dv}
                    </p>
                    <div>
                        <Label htmlFor="roll-bonus" help={`${adding}, added up${many ? '. it goes on every roll' : ''}. count anything else that always applies too.`}>
                            Bonus
                        </Label>
                        <div className="flex flex-wrap items-center gap-2">
                            <Input id="roll-bonus" type="number" min={-50} max={100} className="w-28" value={bonus} onChange={(e) => setBonus(e.target.value)} />
                            {quinnOn && p.runner.ownerId === me.id && (
                                <Button type="button" variant="outline" disabled={quinn.isPending || adds === null || badBonus} onClick={() => quinn.mutate()}>
                                    Roll with Quinn
                                </Button>
                            )}
                        </div>
                        {badBonus && <FieldError className="mt-1">Enter a whole number from -50 to 100.</FieldError>}
                    </div>
                    <div>
                        <Label htmlFor="roll-0" help={`what each ${CHECK_DIE} came to, without the bonus. add anything just for that roll, such as LUCK.`}>
                            {many ? 'd10s' : 'd10'}
                        </Label>
                        <ul className="space-y-2">
                            {dice.map((d, n) => (
                                <li key={n} className="flex items-center gap-3">
                                    <Input id={`roll-${n}`} type="number" min={-50} max={100} className="w-28" aria-label={many ? `Roll ${n + 1}` : undefined} value={d} onChange={(e) => setDice(dice.map((x, at) => (at === n ? e.target.value : x)))} />
                                    {totals[n] !== null && (
                                        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm tabular-nums">
                                            {adds !== 0 && <span className="text-muted-foreground">{signed(adds!)}</span>}
                                            <span className="font-display text-lg text-primary">{totals[n]}</span>
                                            <span className={beats(totals[n]!, dv) ? 'text-success' : 'text-destructive'}>{beats(totals[n]!, dv) ? 'works' : "doesn't work"}</span>
                                        </span>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                    {ready && (
                        <p className="text-sm text-muted-foreground" role="status">
                            {many ? `${left - failed} of ${left} work.` : failed ? "it doesn't work." : 'it works.'}
                            {failed > 0 && ` ${lost} DT is lost${p.kind === 'invent' ? '' : ', and the materials are kept'}.`}
                        </p>
                    )}
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button disabled={!ready || record.isPending}>Record</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

// ---- Money

/** Money into one: from an account of its runner's, or of one of theirs who's asked to help */
export function MoneyDialog({ project: p, open, onOpenChange }: { project: ProjectView; open: boolean; onOpenChange: (open: boolean) => void }) {
    const { data: choices } = useBankChoices(open);
    const names = new Map([[p.runner.id, p.runner.handle], ...p.invites.map((i): [string, string] => [i.id, i.handle])]);
    const accounts = (choices ?? []).filter((a) => names.has(a.runnerId));
    const several = new Set(accounts.map((a) => a.runnerId)).size > 1;
    const [picked, setPicked] = useState<string | null>(null);
    const [typed, setTyped] = useState<string | null>(null);
    // A shared account is there once for each runner of theirs who holds it
    const keyOf = (a: { id: string; runnerId: string }) => `${a.runnerId}/${a.id}`;
    const account = accounts.find((a) => keyOf(a) === picked) ?? accounts.find((a) => a.primary) ?? accounts[0];
    const left = p.money - p.given;
    const value = typed ?? String(Math.max(0, Math.min(left, account?.balance ?? 0)) || '');
    const amount = wholeOf(value) ?? 0;
    const problem = !account || !value ? null : amount < 1 ? 'Put in 1eb or more.' : amount > left ? `It only needs ${ebText(left)} more.` : amount > account.balance ? `${account.name} has ${ebText(account.balance)}.` : null;
    const put = useAction(() => api(`/api/projects/${p.id}/money`, 'POST', { runnerId: account!.runnerId, accountId: account!.id, amount }), () => `${ebText(amount)} put in.`, () => onOpenChange(false), PROJECT_SAVED);
    const ready = !!account && amount > 0 && !problem;
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogTitle help="it stays in the project until work starts. drop the project before then and everyone gets their own back.">Put money in</DialogTitle>
                <DialogDescription>
                    {projectTitle(p)} needs <Eb amount={left} /> more.
                </DialogDescription>
                {!choices ? (
                    <Loading className="mt-4">counting eddies...</Loading>
                ) : !accounts.length ? (
                    <Say className="mt-4">no account to pay from. open one on the banking tab first.</Say>
                ) : (
                    <form
                        className="mt-4 space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            if (ready && !put.isPending) put.mutate();
                        }}
                    >
                        <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2">
                            <div>
                                <Label htmlFor="money-from">From</Label>
                                <Select id="money-from" value={account ? keyOf(account) : ''} onChange={setPicked} options={accounts.map((a) => ({ value: keyOf(a), label: several ? `${names.get(a.runnerId)}: ${a.name}` : a.name, hint: ebText(a.balance) }))} />
                            </div>
                            <div>
                                <Label htmlFor="money-amount">Amount</Label>
                                <Input id="money-amount" type="number" min={1} max={left} value={value} onChange={(e) => setTyped(e.target.value)} />
                            </div>
                        </div>
                        <FieldError>{problem}</FieldError>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
                                Cancel
                            </Button>
                            <Button disabled={!ready || put.isPending}>Put it in</Button>
                        </div>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

/** What dropping it does with what's in it */
export function DropButton({ project: p }: { project: ProjectView }) {
    const drop = useAction(() => api(`/api/projects/${p.id}/drop`, 'POST', { version: p.version }), 'dropped.', undefined, PROJECT_SAVED);
    const spent = [p.dtPut ? `the ${p.dtPut} DT` : '', p.given ? `the ${ebText(p.given)}` : ''].filter(Boolean).join(' and ');
    const description = !begun(p) ? (p.given ? `The ${ebText(p.given)} in it goes back to whoever put it in.` : "Nothing's in it yet, so nothing's lost.") : spent ? `Work on it has started: ${spent} put in ${p.dtPut && p.given ? 'stay' : 'stays'} spent.` : 'Work on it stops here.';
    return <ConfirmButton size="sm" label="Drop it" title={`Drop ${p.name}?`} description={description} onConfirm={() => drop.mutate()} disabled={drop.isPending} />;
}

// ---- DT, into several at once

/**
 * One runner's DT over their projects: a box for each that can take some, the total against what's
 * left this month, and one button. `first`: opened from that project, so it's filled in already.
 */
export function ContributeDialog({ runner, balance, first, open, onOpenChange }: { runner: ProjectView['runner']; balance?: number; first?: string; open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>{open && <Contribute runner={runner} known={balance} first={first} onDone={() => onOpenChange(false)} />}</DialogContent>
        </Dialog>
    );
}

export function Contribute({ runner, known, first, onDone, back }: { runner: { id: string; slug: string; handle: string }; known?: number; first?: string; onDone: () => void; /** Its Cancel goes back to what it was opened from */ back?: () => void }) {
    const { data } = useProjects();
    const { data: full } = useRunner(runner.slug);
    const balance = full?.downtime?.balance ?? known ?? 0;
    const { ready, blocked, studio } = useMemo(() => {
        const open = (data?.projects ?? []).filter((p) => p.runner.id === runner.id && p.status === 'open').sort(byNext);
        const ready = open.filter((p) => dtRoom(p) > 0);
        if (first) ready.sort((a, b) => Number(b.id === first) - Number(a.id === first));
        return { ready, blocked: open.filter((p) => dtRoom(p) === 0), studio: (data?.studio ?? []).filter((s) => s.runnerId === runner.id) };
    }, [data, runner.id, first]);
    const [typed, setTyped] = useState<Record<string, string>>({});
    const valueOf = (p: ProjectView) => typed[p.id] ?? (p.id === first ? String(Math.min(dtRoom(p), balance) || '') : '');
    const puts = ready.map((p) => ({ p, text: valueOf(p), amount: wholeOf(valueOf(p)) })).filter((x) => x.text.trim() && x.amount !== 0);
    const weeks = studio.map((s) => ({ s, text: typed[s.id] ?? '', n: wholeOf(typed[s.id] ?? '') })).filter((x) => x.text.trim() && x.n !== 0);
    const total = puts.reduce((sum, x) => sum + (x.amount ?? 0), 0) + weeks.reduce((sum, x) => sum + (x.n ?? 0) * STUDIO_WEEK, 0);
    const wrong = puts.some((x) => x.amount === null || x.amount > dtRoom(x.p)) || weeks.some((x) => x.n === null || x.n > 52);
    const put = useAction(
        () => api<ProjectsList>('/api/projects/dt', 'POST', { runnerId: runner.id, puts: puts.map(({ p, amount }) => ({ id: p.id, version: p.version, amount })), studio: weeks.map(({ s, n }) => ({ id: s.id, weeks: n })) }),
        `${total} DT put in.`,
        onDone,
        PROJECT_SAVED,
    );
    /** All that each can take, from the top, until the DT runs out */
    const fill = () => {
        let left = balance - weeks.reduce((sum, x) => sum + (x.n ?? 0) * STUDIO_WEEK, 0);
        const next: Record<string, string> = { ...typed };
        for (const p of ready) {
            const amount = Math.max(0, Math.min(dtRoom(p), left));
            next[p.id] = amount ? String(amount) : '';
            left -= amount;
        }
        setTyped(next);
    };
    const set = (id: string, value: string) => setTyped((t) => ({ ...t, [id]: value }));
    return (
        <>
            <DialogTitle help="as much as each can take now: up to its roll, then the rest once it works. fill in order gives each what it can take, from the top.">Contribute to projects</DialogTitle>
            <DialogDescription>{balance} DT left.</DialogDescription>
            {!data ? (
                <Loading className="mt-4">pulling records...</Loading>
            ) : (
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (total > 0 && total <= balance && !wrong && !put.isPending) put.mutate();
                    }}
                >
                    {ready.length || studio.length ? (
                        <ul className="space-y-3">
                            {ready.map((p) => {
                                const amount = wholeOf(valueOf(p));
                                const over = valueOf(p).trim() !== '' && (amount === null || amount > dtRoom(p));
                                return (
                                    <DtLine key={p.id} id={p.id} title={projectTitle(p)} detail={`${p.dtPut} of ${p.dtNeed} DT in. ${dtRoom(p)} more ${p.rolled ? 'finishes it' : 'to its roll'}.`} max={dtRoom(p)} value={valueOf(p)} onChange={(v) => set(p.id, v)} error={over ? `From 1 to ${dtRoom(p)}.` : undefined} />
                                );
                            })}
                            {studio.map((s) => (
                                <DtLine key={s.id} id={s.id} title={s.name} detail={studioText(s)} max={52} unit="weeks" value={typed[s.id] ?? ''} onChange={(v) => set(s.id, v)} />
                            ))}
                        </ul>
                    ) : (
                        <Say>{blocked.length ? 'nothing can take DT yet.' : 'no projects going. start one on the projects tab.'}</Say>
                    )}
                    {blocked.length > 0 && (
                        <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                            {blocked.map((p) => (
                                <li key={p.id} className="wrap-anywhere">
                                    <Link to={projectUrl(p.id)} className="text-foreground hover:text-primary">
                                        {projectTitle(p)}
                                    </Link>
                                    : {!funded(p) ? <>needs <Eb amount={p.money - p.given} /> first</> : nextOf(p) === 'roll' ? 'waiting on its roll' : "all in, and ready to finish"}
                                </li>
                            ))}
                        </ul>
                    )}
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-3">
                        <p className={cn('mr-auto text-sm tabular-nums', total > balance && 'text-destructive')} role="status">
                            {total > balance ? `${total} DT, but only ${balance} left` : `${total} of ${balance} DT`}
                        </p>
                        {ready.length > 1 && (
                            <Button type="button" variant="outline" onClick={fill}>
                                Fill in order
                            </Button>
                        )}
                        <Button type="button" variant="ghost" onClick={back ?? onDone}>
                            {back ? 'Back' : 'Cancel'}
                        </Button>
                        <Button disabled={!total || total > balance || wrong || put.isPending}>Put it in</Button>
                    </div>
                </form>
            )}
        </>
    );
}

/** "3 weeks in at The Pit's Studio, +6. a week is 7 DT." */
export const studioText = (s: StudioProjectView) => `${s.weeks} week${s.weeks === 1 ? '' : 's'} in at ${s.crew.name}'s Studio, +${s.weeks * 2}. A week is ${STUDIO_WEEK} DT.`;

function DtLine({ id, title, detail, max, unit = 'DT', value, onChange, error }: { id: string; title: string; detail: string; max: number; unit?: string; value: string; onChange: (value: string) => void; error?: string }) {
    return (
        <li>
            {/* On a phone the box goes under the name, so neither is squeezed */}
            <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                <label htmlFor={`dt-${id}`} className="min-w-0 flex-1 basis-56 text-sm wrap-anywhere">
                    {title}
                    <span className="block text-xs text-muted-foreground">{detail}</span>
                </label>
                <Input id={`dt-${id}`} type="number" min={0} max={max} className="w-32 shrink-0" placeholder="0" aria-invalid={!!error} value={value} onChange={(e) => onChange(e.target.value)} />
                <span className="w-10 shrink-0 text-xs text-muted-foreground">{unit}</span>
            </div>
            <FieldError className="text-right">{error}</FieldError>
        </li>
    );
}
