import { type ReactNode, useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { Plus, X } from 'lucide-react';
import { checkRoll } from '@shared/inventions';
import { begun, funded, projectTitle, type ProjectView, type StudioProjectView } from '@shared/projects';
import { ConfirmButton, Eb, FieldError, Help, Loading, Say } from '@/components/common';
import { CustomFields, readCustom, StartDialog, toCustomDraft } from '@/components/project-start';
import { ContributeDialog, DropButton, NextButton, ProjectBars, ProjectRow, studioText, wholeOf } from '@/components/projects';
import { hasPrivatePages, RunnerPage } from '@/components/runner-tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Combobox, type Suggestion } from '@/components/ui/combobox';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input, Label } from '@/components/ui/input';
import { api, useAction, useRunner, useRunners, useUser } from '@/lib/api';
import { inventionUrl } from '@/lib/inventions';
import { badgeOf, byNext, nextOf, PROJECT_SAVED, useProject, useProjects } from '@/lib/projects';
import { formatDay, useTimeZone } from '@/lib/time';
import { InventionsColumn } from '@/pages/inventions';

// A runner's Projects tab: what they're working on, what they're helping pay for and their
// inventions; and a project's own page.

/** /runners/:id/projects */
export function RunnerProjectsPage() {
    const { id } = useParams();
    const { data: runner, isError } = useRunner(id);
    const { data } = useProjects();
    const [starting, setStarting] = useState(false);
    const [putting, setPutting] = useState(false);
    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    if (!hasPrivatePages(runner)) return <Navigate to={`/runners/${runner.slug}`} replace />;
    const balance = runner.downtime?.balance ?? 0;
    const all = data?.projects ?? [];
    const own = all.filter((p) => p.runner.id === runner.id);
    const open = own.filter((p) => p.status === 'open').sort(byNext);
    const past = own.filter((p) => p.status !== 'open');
    const studio = (data?.studio ?? []).filter((s) => s.runnerId === runner.id);
    const helping = all.filter((p) => p.status === 'open' && p.runner.id !== runner.id && (p.invites.some((i) => i.id === runner.id) || p.payments.some((x) => x.runnerId === runner.id && !x.returned)));
    const takesDt = studio.length > 0 || open.some((p) => nextOf(p) === 'dt');
    return (
        <RunnerPage
            runner={runner}
            label="PROJECTS"
            aside={
                <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                    {takesDt && (
                        <Button size="sm" variant="outline" onClick={() => setPutting(true)}>
                            Contribute DT
                        </Button>
                    )}
                    <div className="ml-auto flex items-center gap-2">
                        {runner.status !== 'dead' && (
                            <Button size="sm" onClick={() => setStarting(true)}>
                                <Plus aria-hidden /> Start a project
                            </Button>
                        )}
                        <Help end size="button">what they're making, fitting, inventing or anything else, as many at once as they like. what one costs goes in first, from them or whoever they ask. then their DT, with a roll halfway when it has a DV.</Help>
                    </div>
                </div>
            }
        >
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <div className="min-w-0 space-y-5">
                    <section className="space-y-3">
                        <h2 className={headingClass}>Under way</h2>
                        {!data ? (
                            <Loading>pulling records...</Loading>
                        ) : open.length || studio.length ? (
                            <ul className="space-y-3">
                                {open.map((p) => (
                                    <ProjectRow key={p.id} project={p} balance={balance} />
                                ))}
                                {studio.map((s) => (
                                    <StudioRow key={s.id} project={s} onPut={() => setPutting(true)} />
                                ))}
                            </ul>
                        ) : (
                            <Say>nothing under way. start one, or propose an invention.</Say>
                        )}
                    </section>
                    {helping.length > 0 && (
                        <section className="space-y-3">
                            <h2 className={headingClass}>Helping with</h2>
                            <ul className="space-y-3">
                                {helping.map((p) => (
                                    <ProjectRow key={p.id} project={p} runner />
                                ))}
                            </ul>
                        </section>
                    )}
                    {past.length > 0 && (
                        <details>
                            <summary className={`${headingClass} cursor-pointer`}>Finished ({past.length})</summary>
                            <ul className="mt-3 space-y-3">
                                {past.map((p) => (
                                    <ProjectRow key={p.id} project={p} />
                                ))}
                            </ul>
                        </details>
                    )}
                </div>
                <InventionsColumn runner={runner} />
            </div>
            <StartDialog runner={runner} open={starting} onOpenChange={setStarting} />
            <ContributeDialog runner={runner} balance={balance} open={putting} onOpenChange={setPutting} />
        </RunnerPage>
    );
}

/** A Studio project: its weeks, and how it ended */
function StudioRow({ project: s, onPut }: { project: StudioProjectView; onPut: () => void }) {
    const end = useAction((how: string) => api(`/api/crews/${s.crew.id}/hq/projects/${s.id}?how=${how}`, 'DELETE'), 'project closed.', undefined, { invalidate: [['projects'], ['crews']] });
    return (
        <li className="cut-frame space-y-3 px-4 py-3 [--cut:6px]">
            <div className="wrap-anywhere">
                <p className="font-display">{s.name}</p>
                <p className="text-xs text-muted-foreground">{studioText(s)}</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                <ConfirmButton size="sm" label="Abandon" title={`Abandon ${s.name}?`} description={`The ${s.weeks} week${s.weeks === 1 ? '' : 's'} on it are lost.`} onConfirm={() => end.mutate('abandon')} disabled={end.isPending} />
                <Button size="sm" variant="outline" disabled={end.isPending} onClick={() => end.mutate('fumble')}>
                    Rolled a 1
                </Button>
                <Button size="sm" variant="outline" disabled={end.isPending} onClick={() => end.mutate('done')}>
                    Finished
                </Button>
                <Button size="sm" variant="outline" onClick={onPut}>
                    Put weeks in
                </Button>
            </div>
        </li>
    );
}

/** /projects/:id */
export function ProjectPage() {
    const { id } = useParams();
    const { data: p, isError } = useProject(id);
    const { data: runner } = useRunner(p?.runner.slug);
    if (isError) return <Say>that project is gone, or isn't yours to see.</Say>;
    if (!p || !runner) return <Loading>pulling records...</Loading>;
    const badge = badgeOf(p);
    return (
        <RunnerPage runner={runner} label="PROJECT">
            <div className="flex flex-wrap items-center gap-3">
                <h1 className="min-w-0 text-2xl wrap-anywhere text-primary">{projectTitle(p)}</h1>
                <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            <div className={p.history ? 'grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'max-w-3xl'}>
                <div className="min-w-0 space-y-5">
                    <WorkCard project={p} balance={runner.downtime?.balance} />
                    <MoneyCard project={p} />
                </div>
                {p.history && <HistoryCard project={p} />}
            </div>
        </RunnerPage>
    );
}

/** What it takes, how far it's got, and what's next */
function WorkCard({ project: p, balance }: { project: ProjectView; balance?: number }) {
    const [editing, setEditing] = useState(false);
    const mine = p.access === 'runner';
    const open = p.status === 'open';
    const rows: [string, ReactNode][] = [
        ...(p.dv !== null ? ([['Roll', <><code className="text-primary">{checkRoll(p.spec.bonus ?? '')}</code> vs DV{p.dv}{p.quantity > 1 && `, ${p.quantity} rolls`}</>]] as [string, ReactNode][]) : []),
        ...(p.spec.category ? ([['Category', p.spec.category]] as [string, ReactNode][]) : []),
        ...(p.spec.materials ? ([['Materials', <Eb amount={p.spec.materials} />]] as [string, ReactNode][]) : []),
        ...(p.spec.container ? ([['Goes in', p.spec.container.name]] as [string, ReactNode][]) : []),
        ...p.costs.map((c): [string, ReactNode] => [c.name, <><Eb amount={c.cost * c.quantity} />{c.quantity > 1 && <span className="text-muted-foreground"> ({c.quantity} at <Eb amount={c.cost} />)</span>}</>]),
    ];
    return (
        <Card>
            <CardTitle
                actions={
                    open && (
                        <>
                            {mine && p.kind !== 'invent' && <DropButton project={p} />}
                            {mine && p.kind === 'custom' && (
                                <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
                                    Change it
                                </Button>
                            )}
                            <NextButton project={p} balance={balance} main />
                        </>
                    )
                }
                help={p.dv === null ? undefined : `halfway through, they find out whether it works${p.quantity > 1 ? ', with a roll for each one being made. each' : '. one'} that doesn't loses its part of that half${p.kind === 'invent' ? '' : ', keeps its materials'}, and is rolled for again.`}
            >
                Progress
            </CardTitle>
            <div className="space-y-4 text-sm">
                {p.description && <p className="whitespace-pre-line wrap-anywhere">{p.description}</p>}
                <ProjectBars project={p} />
                {rows.length > 0 && (
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
                        {rows.map(([label, value], at) => (
                            <div key={at} className="contents">
                                <dt className="max-w-40 wrap-anywhere text-muted-foreground">{label}</dt>
                                <dd className="wrap-anywhere tabular-nums">{value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
                {p.inventionId && (
                    <Button asChild size="sm" variant="outline">
                        <Link to={inventionUrl(p.inventionId)}>Open the invention</Link>
                    </Button>
                )}
            </div>
            {editing && <EditDialog project={p} onClose={() => setEditing(false)} />}
        </Card>
    );
}

function EditDialog({ project: p, onClose }: { project: ProjectView; onClose: () => void }) {
    const [draft, setDraft] = useState(() => toCustomDraft(p));
    const { body, total } = readCustom(draft);
    const problem = total < p.given ? `${p.given.toLocaleString('en-GB')}eb is in it already.` : begun(p) && total > p.given ? "Work on it has started, so it can't cost more now. Start another for what's extra." : body && body.dt < p.dtPut ? `${p.dtPut} DT is in it already.` : null;
    const save = useAction(() => api(`/api/projects/${p.id}`, 'PUT', { version: p.version, ...body }), 'saved.', onClose, PROJECT_SAVED);
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Change {p.name}</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (body && !problem && !save.isPending) save.mutate();
                    }}
                >
                    <CustomFields value={draft} onChange={setDraft} />
                    <FieldError>{problem}</FieldError>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button disabled={!body || !!problem || save.isPending}>Save changes</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** Who's put money in, who's asked to, and what it comes to */
function MoneyCard({ project: p }: { project: ProjectView }) {
    const me = useUser();
    const tz = useTimeZone();
    const [changing, setChanging] = useState(false);
    const mine = p.access === 'runner';
    const open = p.status === 'open';
    const waiting = open && !funded(p);
    const back = useAction((id: string) => api(`/api/projects/${p.id}/money/${id}`, 'DELETE'), 'taken back.', undefined, PROJECT_SAVED);
    const uninvite = useAction((id: string) => api(`/api/projects/${p.id}/invites/${id}`, 'DELETE'), 'taken off.', undefined, PROJECT_SAVED);
    if (!p.money && !p.payments.length && (p.kind === 'invent' || p.kind === 'custom' || begun(p) || !open)) return null;
    const canChange = open && mine && p.kind !== 'custom' && p.kind !== 'invent' && !begun(p);
    return (
        <Card>
            <CardTitle
                actions={
                    canChange && (
                        <Button size="sm" variant="outline" onClick={() => setChanging(true)}>
                            Change the total
                        </Button>
                    )
                }
                help="it's held in the project until work starts, and spent then. drop the project before that and everyone gets their own back."
            >
                Money
            </CardTitle>
            <div className="space-y-4 text-sm">
                {p.payments.length ? (
                    <ul className="space-y-2">
                        {p.payments.map((x) => (
                            <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="min-w-0 flex-1 basis-40 wrap-anywhere">
                                    {x.by}
                                    <span className="block text-xs text-muted-foreground">
                                        {[x.account && `from ${x.account}`, formatDay(x.at, tz), x.returned && 'given back'].filter(Boolean).join(' · ')}
                                    </span>
                                </span>
                                <Eb amount={x.amount} className={x.returned ? 'text-muted-foreground line-through' : undefined} />
                                {open && !x.returned && !begun(p) && (x.mine || me.isAdmin) && <ConfirmButton size="sm" variant="outline" label="Take it back" title={`Take ${x.amount.toLocaleString('en-GB')}eb back?`} description={`It goes back into ${x.account ?? `${x.by}'s account`}, and the project needs it again.`} onConfirm={() => back.mutate(x.id)} disabled={back.isPending} />}
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>{p.money ? 'nothing in yet.' : 'paid already.'}</Say>
                )}
                {(p.invites.length > 0 || (waiting && mine)) && (
                    <div className="space-y-2 border-t border-border pt-4">
                        <Label htmlFor="invite" help="they can see this project and its progress, and put money in. nothing else of yours, and no DT.">
                            Asked to help pay
                        </Label>
                        {p.invites.length > 0 && (
                            <ul className="space-y-1">
                                {p.invites.map((i) => (
                                    <li key={i.id} className="flex items-center gap-2">
                                        <Link to={`/runners/${i.slug}`} className="min-w-0 wrap-anywhere hover:text-primary">
                                            {i.handle}
                                        </Link>
                                        {open && mine && (
                                            <Button size="icon" variant="ghost" className="ml-auto" aria-label={`Stop asking ${i.handle}`} title="Stop asking them" disabled={uninvite.isPending} onClick={() => uninvite.mutate(i.id)}>
                                                <X aria-hidden />
                                            </Button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                        {waiting && mine && <Invite project={p} />}
                    </div>
                )}
            </div>
            {changing && <NeedDialog project={p} onClose={() => setChanging(false)} />}
        </Card>
    );
}

function Invite({ project: p }: { project: ProjectView }) {
    const { data: runners } = useRunners();
    const [name, setName] = useState('');
    const [picked, setPicked] = useState<string | null>(null);
    const suggestions = useMemo((): Suggestion[] => (runners ?? []).filter((r) => r.ownerId && r.status !== 'dead' && r.id !== p.runner.id && !p.invites.some((i) => i.id === r.id)).map((r) => ({ value: r.handle, hint: `@${r.slug}`, key: r.id })), [runners, p]);
    const invite = useAction(
        () => api(`/api/projects/${p.id}/invites`, 'POST', { runnerId: picked }),
        () => `${name} has been asked.`,
        () => {
            setName('');
            setPicked(null);
        },
        PROJECT_SAVED,
    );
    return (
        <form
            className="flex gap-2"
            onSubmit={(e) => {
                e.preventDefault();
                if (picked && !invite.isPending) invite.mutate();
            }}
        >
            <div className="min-w-0 flex-1">
                <Combobox
                    id="invite"
                    value={name}
                    maxLength={80}
                    placeholder="Find a runner"
                    suggestions={suggestions}
                    onChange={(v) => {
                        setName(v);
                        setPicked(null);
                    }}
                    onPick={(s) => {
                        setName(s.value);
                        setPicked(s.key ?? null);
                    }}
                />
            </div>
            <Button variant="outline" disabled={!picked || invite.isPending}>
                Ask them
            </Button>
        </form>
    );
}

/** What it comes to after all */
function NeedDialog({ project: p, onClose }: { project: ProjectView; onClose: () => void }) {
    const [value, setValue] = useState(String(p.money));
    const money = wholeOf(value);
    const problem = money === null ? 'Enter 0 or more.' : money < p.given ? `${p.given.toLocaleString('en-GB')}eb is in it already.` : null;
    const save = useAction(() => api(`/api/projects/${p.id}/money`, 'PUT', { version: p.version, money }), 'saved.', onClose, PROJECT_SAVED);
    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent aria-describedby={undefined}>
                <DialogTitle>Change the total</DialogTitle>
                <form
                    className="mt-4 space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        if (!problem && money !== p.money && !save.isPending) save.mutate();
                    }}
                >
                    <div>
                        <Label htmlFor="need" help={`the materials are ${(p.spec.materials ?? 0).toLocaleString('en-GB')}eb by the rules. less when they had some already or got them cheaper, and 0 when it's all paid.`}>
                            It comes to
                        </Label>
                        <Input id="need" type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} />
                        <FieldError className="mt-1">{problem}</FieldError>
                    </div>
                    <div className="flex justify-end gap-2">
                        <Button type="button" variant="ghost" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button disabled={!!problem || money === p.money || save.isPending}>Save changes</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

const DONE: Record<string, string> = { start: 'started it', money: 'put money in', back: 'took money back', need: 'changed what it comes to', invite: 'asked for help from', edit: 'changed it', dt: 'put in', roll: 'rolled', done: 'finished it', drop: 'dropped it' };
/** Said on the same line */
const INLINE = ['dt', 'invite'];

function HistoryCard({ project: p }: { project: ProjectView }) {
    const tz = useTimeZone();
    return (
        <Card className="lg:sticky lg:top-4">
            <CardTitle>History</CardTitle>
            {p.history!.length ? (
                <ol className="space-y-3 text-sm">
                    {p.history!.map((e) => (
                        <li key={e.id} className="border-l-2 border-border pl-3">
                            <p className="wrap-anywhere">
                                <span className="font-display">{e.by}</span> {DONE[e.action] ?? e.action}
                                {INLINE.includes(e.action) && ` ${e.note}`}
                                <span className="text-xs text-muted-foreground"> · {formatDay(e.at, tz)}</span>
                            </p>
                            {e.note && !INLINE.includes(e.action) && <p className="whitespace-pre-line wrap-anywhere text-muted-foreground">{e.note}</p>}
                        </li>
                    ))}
                </ol>
            ) : (
                <Say>nothing since it moved here.</Say>
            )}
        </Card>
    );
}
