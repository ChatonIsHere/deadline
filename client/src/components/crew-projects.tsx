import { canManageCrew } from '@shared/permissions';
import { isOpenPlan, planItemName, type PlanItemView, planProgress, planTotal, type PlansView, type PlanView } from '@shared/plans';
import type { CrewHqView, CrewView } from '@shared/schemas';
import { ArrowDown, ArrowUp, Check, Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { ConfirmDialog, Eb, Help, Loading, Money, Say } from '@/components/common';
import { CheckForm, PlanDialog } from '@/components/crew-project-forms';
import { MentionText } from '@/components/mentions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass } from '@/components/ui/card';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { MoreMenu } from '@/components/ui/menu';
import { Select } from '@/components/ui/select';
import { api, useAction, useCrewPlans, useUser } from '@/lib/api';
import { formatDay, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
/** Costs a card shows before "Show all" */
const SHORT = 5;

const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

/**
 * The crew's Projects tab (PlansService): what's in the vote, what's approved in the order to do
 * it, and what's over; with the account they're paid from and your own order down the side.
 */
export function CrewProjects({ crew, hq }: { crew: CrewView; hq: CrewHqView }) {
    const me = useUser();
    const { data: view } = useCrewPlans(crew.id);
    const [adding, setAdding] = useState(false);
    if (!view) return <Loading>pulling the plans...</Loading>;

    const url = `/api/crews/${crew.id}/projects`;
    const founder = canManageCrew(me, crew);
    const of = (...statuses: PlanView['status'][]) => view.plans.filter((p) => statuses.includes(p.status));
    const [voting, approved, past] = [of('voting'), of('approved'), of('done', 'declined', 'dropped')];
    const card = (p: PlanView, place?: number) => <PlanCard key={p.id} crew={crew} url={`${url}/${p.id}`} view={view} plan={p} place={place} founder={founder} />;
    const open = [...approved, ...voting];

    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <div className="space-y-5">
                <Section
                    title="Up for a vote"
                    help={`every active runner in the crew has one vote. a project passes once 75% of them say yes (${view.needed} of ${view.voters} now), and it's turned down once that can't happen. founders can settle one either way.`}
                    action={
                        view.mine.length > 0 && (
                            <Button onClick={() => setAdding(true)}>
                                <Plus /> New project
                            </Button>
                        )
                    }
                >
                    {voting.length ? voting.map((p) => card(p)) : <Say>{view.mine.length ? 'nothing to vote on. put something forward.' : 'nothing to vote on.'}</Say>}
                </Section>
                <Section title="To do" help="approved, in the order the crew wants them done. founders and whoever put one forward check its costs off as they're dealt with, and the last one finishes it.">
                    {approved.length ? approved.map((p, i) => card(p, approved.length > 1 ? i + 1 : undefined)) : <Say>nothing approved yet.</Say>}
                </Section>
                {past.length > 0 && <Section title="Over">{past.map((p) => card(p))}</Section>}
            </div>
            <div className="space-y-5">
                <AccountCard url={url} hq={hq} view={view} founder={founder} />
                {view.mine.length > 0 && open.length > 1 && <OrderCard url={url} view={view} open={open} />}
            </div>
            {adding && <PlanDialog crew={crew} url={url} onClose={() => setAdding(false)} />}
        </div>
    );
}

function Section({ title, help, action, children }: { title: string; help?: string; action?: ReactNode; children: ReactNode }) {
    return (
        <section className="space-y-3">
            <div className="flex min-h-9 items-center gap-3">
                <h2 className={headingClass}>{title}</h2>
                <span className="h-0.5 flex-1 bg-border" />
                {action}
                {help && (
                    <Help end size={action ? 'button' : 'mark'}>
                        {help}
                    </Help>
                )}
            </div>
            {children}
        </section>
    );
}

const STATUS: Record<PlanView['status'], { label: string; variant: 'accent' | 'default' | 'success' | 'destructive' | 'muted' }> = {
    voting: { label: 'Voting', variant: 'accent' },
    approved: { label: 'Approved', variant: 'default' },
    done: { label: 'Done', variant: 'success' },
    declined: { label: 'Turned down', variant: 'destructive' },
    dropped: { label: 'Dropped', variant: 'muted' },
};

/** One project: what it is, its costs, and the vote or how far along it is. Ones that are over start with just their first lines. */
function PlanCard({ crew, url, view, plan, place, founder }: { crew: CrewView; url: string; view: PlansView; plan: PlanView; place?: number; founder: boolean }) {
    const tz = useTimeZone();
    const over = !isOpenPlan(plan.status);
    const [all, setAll] = useState(false);
    const [settling, setSettling] = useState<'approved' | 'declined' | 'dropped' | null>(null);
    const [doing, setDoing] = useState<'edit' | 'remove' | null>(null);
    const decide = useAction((to: 'approved' | 'declined' | 'dropped') => api(`${url}/status`, 'PUT', { to }), 'project settled.');
    const first = useAction((on: boolean) => api(`${url}/first`, 'PUT', { first: on }), 'order changed.');
    const remove = useAction(() => api(url, 'DELETE'), 'project removed.');

    const started = plan.items.some((i) => i.done);
    const leads = founder || plan.mine;
    const total = planTotal(plan.items);
    const spent = plan.items.reduce((sum, i) => sum + (i.done?.paid ?? 0), 0);
    const shown = all ? plan.items : plan.items.slice(0, over ? 0 : SHORT);
    const { label, variant } = STATUS[plan.status];

    return (
        <Card className="space-y-4">
            <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-base break-words text-primary">{plan.name}</h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Badge variant={variant}>{place ? (place === 1 ? 'Up next' : ordinal(place)) : label}</Badge>
                        {plan.first && <Badge variant="muted">Founders' pick</Badge>}
                        <span className="text-xs text-muted-foreground">
                            {[`by ${plan.by}`, formatDay(plan.at, tz), plan.decidedBy && `${plan.status === 'done' ? 'approved' : label.toLowerCase()} by ${plan.decidedBy}`].filter(Boolean).join(' · ')}
                        </span>
                    </div>
                </div>
                <Money amount={total} className="shrink-0 text-lg" />
                <MoreMenu
                    size="icon"
                    label={`More for ${plan.name}`}
                    className="-mt-1 -mr-2"
                    items={[
                        founder && plan.first && { key: 'unfirst', label: "Back to the crew's order", onSelect: () => first.mutate(false) },
                        founder && !plan.first && !!place && { key: 'first', label: 'Do this first', hint: "ahead of the crew's order", onSelect: () => first.mutate(true) },
                        founder && ['voting', 'declined', 'dropped'].includes(plan.status) && { key: 'approve', label: 'Approve', hint: 'whatever the vote says', onSelect: () => setSettling('approved') },
                        leads && !started && !['done', 'dropped'].includes(plan.status) && { key: 'edit', label: 'Edit', hint: 'the vote starts again', onSelect: () => setDoing('edit') },
                        founder && plan.status === 'voting' && { key: 'decline', label: 'Turn down', hint: 'whatever the vote says', danger: true, onSelect: () => setSettling('declined') },
                        founder && plan.status === 'approved' && { key: 'drop', label: 'Drop', hint: 'no more work on it', danger: true, onSelect: () => setSettling('dropped') },
                        leads && !started && { key: 'remove', label: 'Remove', hint: 'as if it was never put forward', danger: true, onSelect: () => setDoing('remove') },
                    ]}
                />
            </div>

            {(!over || all) && plan.description && <MentionText text={plan.description} className="max-w-prose text-sm" />}

            {(plan.status === 'approved' || plan.status === 'done') && <Progress plan={plan} spent={spent} total={total} />}

            {shown.length > 0 && (
                <ul className="divide-y divide-border border-t border-border">
                    {shown.map((i) => (
                        <ItemRow key={i.id} url={`${url}/items/${i.id}/done`} item={i} view={view} founder={founder} working={leads && (plan.status === 'approved' || plan.status === 'done')} />
                    ))}
                </ul>
            )}
            {(over || plan.items.length > SHORT) && (
                <Button size="sm" variant="outline" aria-expanded={all} onClick={() => setAll(!all)}>
                    {all ? 'Show less' : over ? 'Show details' : `Show all ${plan.items.length} costs`}
                </Button>
            )}

            {(plan.status === 'voting' || (over && all)) && <Votes plan={plan} view={view} />}
            {plan.status === 'voting' && view.mine.length > 0 && (
                <div className="space-y-2">
                    {view.mine.map((m) => (
                        <VoteButtons key={m.id} url={url} plan={plan} runner={m} named={view.mine.length > 1} />
                    ))}
                </div>
            )}

            {doing === 'edit' && <PlanDialog crew={crew} url={url} plan={plan} onClose={() => setDoing(null)} />}
            <ConfirmDialog
                open={!!settling}
                onOpenChange={(o) => !o && setSettling(null)}
                title={settling === 'approved' ? `Approve ${plan.name}?` : settling === 'declined' ? `Turn down ${plan.name}?` : `Drop ${plan.name}?`}
                description={settling === 'dropped' ? `No more work on it. ${spent ? `The ${eb(spent)} spent so far stays spent.` : 'Nothing has been spent on it.'}` : "This settles it whatever the vote says, and the crew chat hears it was a founder's call."}
                variant={settling === 'approved' ? 'default' : 'destructive'}
                onConfirm={() => settling && decide.mutate(settling)}
            />
            <ConfirmDialog open={doing === 'remove'} onOpenChange={(o) => !o && setDoing(null)} title={`Remove ${plan.name}?`} description="It goes for good, with its costs and votes." onConfirm={() => remove.mutate()} />
        </Card>
    );
}

/** How much of it is dealt with, and what that came to against what was planned for it */
function Progress({ plan, spent, total }: { plan: PlanView; spent: number; total: number }) {
    const percent = planProgress(plan.items);
    const done = plan.items.filter((i) => i.done);
    const over = spent - planTotal(done);
    return (
        <div className="space-y-1.5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted-foreground">
                <span>
                    <span className="font-display text-lg text-foreground tabular-nums">{percent}%</span> done, {done.length} of {plan.items.length}
                </span>
                <span>
                    spent <Eb amount={spent} /> of <Eb amount={total} />
                    {over !== 0 && <span className={over > 0 ? 'text-destructive' : 'text-success'}>{over > 0 ? `, ${eb(over)} over` : `, ${eb(-over)} under`}</span>}
                </span>
            </div>
            <div className="h-2 bg-border" role="progressbar" aria-label={`${plan.name}: done`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-success motion-safe:transition-[width]" style={{ width: `${percent}%` }} />
            </div>
        </div>
    );
}

/** One cost: what, why, how much, and (to whoever works on it) checking it off. */
function ItemRow({ url, item, view, founder, working }: { url: string; item: PlanItemView; view: PlansView; founder: boolean; working: boolean }) {
    const tz = useTimeZone();
    const [doing, setDoing] = useState<'check' | 'undo' | null>(null);
    const undo = useAction(() => api(url, 'DELETE'), item.done?.account ? 'money put back.' : 'back on the list.');
    const { done } = item;
    const name = planItemName(item);
    const planned = item.cost * item.quantity;
    return (
        <li className="flex flex-wrap items-start gap-x-3 gap-y-2 py-2.5">
            <div className="min-w-40 flex-1 text-sm">
                <p className="break-words">
                    {done && (
                        <span className="mr-1.5 inline-block align-[-2px] text-success">
                            <Check className="size-4" aria-hidden />
                            <span className="sr-only">Done: </span>
                        </span>
                    )}
                    {name}
                </p>
                {item.quantity > 1 && <p className="text-xs text-muted-foreground">{eb(item.cost)} each</p>}
                {item.reason && <p className="max-w-prose text-xs break-words text-muted-foreground">{item.reason}</p>}
                {done && (
                    <p className="text-xs text-muted-foreground">
                        {[`${done.by}, ${formatDay(done.at, tz)}`, done.account && `paid from ${done.account}`, done.paid !== planned && `planned ${eb(planned)}`].filter(Boolean).join(' · ')}
                    </p>
                )}
            </div>
            <div className="ml-auto flex items-center gap-3">
                <Eb amount={done ? done.paid : planned} className={cn('text-sm', done && 'text-success')} />
                {working &&
                    (done ? (
                        (founder || !done.account) && (
                            <Button size="sm" variant="ghost" aria-label={`Undo ${name}`} onClick={() => setDoing('undo')}>
                                Undo
                            </Button>
                        )
                    ) : (
                        <Button size="sm" variant="outline" aria-label={`Check off ${name}`} onClick={() => setDoing('check')}>
                            Check off
                        </Button>
                    ))}
            </div>
            <Dialog open={doing === 'check'} onOpenChange={(o) => !o && setDoing(null)}>
                <DialogContent aria-describedby={undefined}>
                    <DialogTitle>Check off {name}</DialogTitle>
                    <CheckForm url={url} item={item} account={founder ? view.account : null} onDone={() => setDoing(null)} />
                </DialogContent>
            </Dialog>
            <ConfirmDialog
                open={doing === 'undo'}
                onOpenChange={(o) => !o && setDoing(null)}
                title={`Undo ${name}?`}
                description={done?.account ? `It goes back on the list, and ${eb(done.paid)} goes back into ${done.account}.` : 'It goes back on the list. No money moved for it on the board.'}
                onConfirm={() => undo.mutate()}
            />
        </li>
    );
}

/** The vote: a bar of for and against with the mark it has to reach, and who's where. */
function Votes({ plan, view }: { plan: PlanView; view: PlansView }) {
    const { yes, no, waiting } = plan.votes;
    const voting = plan.status === 'voting';
    if (!voting && !yes.length && !no.length) return null;
    const of = voting ? view.voters : yes.length + no.length;
    const part = (n: number) => `${of ? (n / of) * 100 : 0}%`;
    const who = [
        { label: 'For', names: yes },
        { label: 'Against', names: no },
        { label: 'Not voted', names: waiting },
    ].filter((w) => w.names.length);
    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-xs text-muted-foreground">
                <span>
                    <span className="text-success">{yes.length} for</span>, <span className="text-destructive">{no.length} against</span>
                </span>
                {voting && (
                    <span>
                        needs {view.needed} of {view.voters}
                    </span>
                )}
            </div>
            <div className="relative flex h-2 bg-border" aria-hidden>
                <span className="h-full bg-success motion-safe:transition-[width]" style={{ width: part(yes.length) }} />
                <span className="ml-auto h-full bg-destructive motion-safe:transition-[width]" style={{ width: part(no.length) }} />
                {voting && view.needed < view.voters && <span className="absolute -inset-y-1 w-0.5 bg-primary" style={{ left: part(view.needed) }} />}
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-xs">
                {who.map((w) => (
                    <div key={w.label} className="contents">
                        <dt className="text-muted-foreground">{w.label}</dt>
                        <dd className="break-words">{w.names.join(', ')}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
}

/** One of your runners' vote. `named`: you have more than one in the crew, so it says whose it is. */
function VoteButtons({ url, plan, runner, named }: { url: string; plan: PlanView; runner: PlansView['mine'][number]; named: boolean }) {
    const vote = useAction((yes: boolean) => api(`${url}/vote`, 'PUT', { runnerId: runner.id, yes, version: plan.version }), 'vote counted.');
    const voted: boolean | undefined = plan.myVotes[runner.id];
    const as = named ? `${runner.name}: ` : '';
    return (
        <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
            {(named || voted !== undefined) && (
                <span className={cn('min-w-0 text-sm break-words text-muted-foreground', named && 'mr-auto')}>
                    {named && <span className="text-foreground">{runner.name} </span>}
                    {voted === undefined ? "hasn't voted." : `${named ? '' : 'You '}voted ${voted ? 'yes' : 'no'}.`}
                </span>
            )}
            {voted === undefined ? (
                <span className="flex gap-2">
                    <Button variant="outline" disabled={vote.isPending} aria-label={`${as}Vote no to ${plan.name}`} onClick={() => vote.mutate(false)}>
                        Vote no
                    </Button>
                    <Button variant="accent" disabled={vote.isPending} aria-label={`${as}Vote yes to ${plan.name}`} onClick={() => vote.mutate(true)}>
                        Vote yes
                    </Button>
                </span>
            ) : (
                <Button size="sm" variant="outline" disabled={vote.isPending} aria-label={`${as}Change to ${voted ? 'no' : 'yes'} on ${plan.name}`} onClick={() => vote.mutate(!voted)}>
                    Change to {voted ? 'no' : 'yes'}
                </Button>
            )}
        </div>
    );
}

/** What projects are paid from: founders pick one of the crew's accounts. With what's still to pay on approved ones. */
function AccountCard({ url, hq, view, founder }: { url: string; hq: CrewHqView; view: PlansView; founder: boolean }) {
    const pick = useAction((accountId: string) => api(`${url}/account`, 'PUT', { accountId: accountId || null }), 'projects account changed.');
    const left = view.plans.filter((p) => p.status === 'approved').reduce((sum, p) => sum + planTotal(p.items.filter((i) => !i.done)), 0);
    const { account } = view;
    const short = account?.balance != null ? left - account.balance : 0;
    return (
        <Card className="space-y-3">
            <CardTitle help="founders pick which of the crew's accounts projects are paid from. when they check a cost off, it can be paid out of there.">Projects account</CardTitle>
            {account ? (
                <div>
                    {account.balance !== null && <Money roll amount={account.balance} className="text-2xl" />}
                    {!founder && <p className="text-sm break-words">{account.name}</p>}
                </div>
            ) : (
                !founder && <Say>no account picked yet.</Say>
            )}
            {founder && (
                <Select
                    aria-label="Projects account"
                    value={account?.id ?? ''}
                    onChange={(id) => pick.mutate(id)}
                    disabled={pick.isPending}
                    options={[{ value: '', label: 'No account' }, ...hq.accounts.map((a) => ({ value: a.id, label: a.name, hint: eb(a.balance) }))]}
                />
            )}
            {left > 0 && (
                <p className="text-xs text-muted-foreground">
                    <Eb amount={left} /> still to pay on approved projects
                    {short > 0 && (
                        <>
                            , <span className="text-destructive">{eb(short)} short</span>
                        </>
                    )}
                </p>
            )}
        </Card>
    );
}

/** Each of your runners' order for what's open. The crew's is everyone's put together (planOrder). */
function OrderCard({ url, view, open }: { url: string; view: PlansView; open: PlanView[] }) {
    const [picked, setPicked] = useState('');
    const runner = view.mine.find((m) => m.id === picked) ?? view.mine[0];
    const order = view.myOrders[runner.id] ?? [];
    return (
        <Card className="space-y-3">
            <CardTitle help="put them in the order you want them done. the best average place across every runner's list goes first. ones still in the vote count once they pass. founders can put one ahead of the rest.">When to do them</CardTitle>
            {view.mine.length > 1 && <Select aria-label="Whose order" value={runner.id} onChange={setPicked} options={view.mine.map((m) => ({ value: m.id, label: m.name, hint: view.myOrders[m.id]?.length ? undefined : 'not picked yet' }))} />}
            {/* Starts again for another runner, and when what's open or their saved order changes */}
            <OrderList key={`${runner.id}|${order.join()}|${open.map((p) => p.id).sort().join()}`} url={url} view={view} open={open} runnerId={runner.id} order={order} />
        </Card>
    );
}

function OrderList({ url, view, open, runnerId, order }: { url: string; view: PlansView; open: PlanView[]; runnerId: string; order: string[] }) {
    // Theirs, then any they haven't placed yet as they stand
    const [ids, setIds] = useState(() => [...order, ...open.map((p) => p.id).filter((id) => !order.includes(id))]);
    const save = useAction(() => api(`${url}/order`, 'PUT', { runnerId, plans: ids }), 'order saved.');
    const saved = ids.join() === order.join();
    const move = (i: number, by: number) => {
        const next = [...ids];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        setIds(next);
    };
    return (
        <>
            <ol className="space-y-1">
                {ids.map((id, i) => {
                    const plan = open.find((p) => p.id === id);
                    if (!plan) return null;
                    return (
                        <li key={id} className="flex items-center gap-2 text-sm">
                            <span className="w-5 shrink-0 text-right font-display text-primary tabular-nums">{i + 1}</span>
                            <span className="min-w-0 flex-1 break-words">
                                {plan.name}
                                {plan.status === 'voting' && <span className="block text-xs text-muted-foreground">in the vote</span>}
                            </span>
                            <span className="flex shrink-0">
                                <Button variant="ghost" size="icon-sm" title="Sooner" aria-label={`${plan.name} sooner`} disabled={i === 0} onClick={() => move(i, -1)}>
                                    <ArrowUp />
                                </Button>
                                <Button variant="ghost" size="icon-sm" title="Later" aria-label={`${plan.name} later`} disabled={i === ids.length - 1} onClick={() => move(i, 1)}>
                                    <ArrowDown />
                                </Button>
                            </span>
                        </li>
                    );
                })}
            </ol>
            <div className="flex items-center justify-end gap-3">
                <span className="mr-auto text-xs text-muted-foreground">
                    {view.orders} of {view.voters} have picked
                </span>
                <Button size="sm" disabled={saved || save.isPending} onClick={() => save.mutate()}>
                    {saved ? 'Saved' : 'Save order'}
                </Button>
            </div>
        </>
    );
}
