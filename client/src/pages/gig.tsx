import { slotCount } from '@shared/slots';
import { canDeleteGig, canEditGig, NEXT_STATUSES } from '@shared/permissions';
import { type GigStatus, type GigView, isLive } from '@shared/schemas';
import { ExternalLink } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ChatLink } from '@/components/chat';
import { ConfirmButton, DiscordIcon, GigStamp, Icon, Live, Loading, Money, Pay, Say, StatusBadge } from '@/components/common';
import { DangerTag } from '@/components/gig-danger';
import { ShareButton } from '@/components/share';
import { DebriefCard, RateFixer } from '@/components/debrief';
import { DraftBar } from '@/components/draft-bar';
import { Markdown } from '@/components/markdown';
import { RunnerAvatar } from '@/components/runner';
import { SecondaryObjectives } from '@/components/objectives';
import { IntelCard, OperationStrip, Teams, TermsCard } from '@/components/operation';
import { AssignRunner, SessionCard, SignUp } from '@/components/session';
import { SlotList } from '@/components/slot-list';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { api, imageUrl, useAction, useGig, useUser } from '@/lib/api';

const STATUS_ACTIONS: Record<string, { label: string; confirm?: string }> = {
    open: { label: 'Reopen sign-ups' },
    closed: { label: 'Lock sign-ups' },
    // Opens the debrief page rather than changing status here
    completed: { label: 'Mark complete' },
    cancelled: { label: 'Cancel gig', confirm: 'The Discord post gets locked and archived.' },
};

/** The Manage card's buttons, left to right */
const MANAGE_ORDER: GigStatus[] = ['cancelled', 'open', 'closed', 'completed'];

export function Gig() {
    const { id } = useParams();
    const me = useUser();
    const navigate = useNavigate();
    const { data: gig, isError } = useGig(id);

    // The address bar holds the gig's link (or UUID); changes go to its numeric ID
    const url = `/api/gigs/${gig?.id}`;
    const approve = useAction(() => api(`${url}/approve`, 'POST'), 'approved. posting to discord.', undefined, { put: 'gigs' });
    const reject = useAction(() => api(`${url}/reject`, 'POST'), 'gig rejected.', undefined, { put: 'gigs' });
    const setStatus = useAction((status: GigStatus) => api(`${url}/status`, 'POST', { status }), 'status updated.', undefined, { put: 'gigs' });
    const kick = useAction((slotId: string) => api(`${url}/slots/${slotId}/runner`, 'DELETE'), 'runner removed.', undefined, { put: 'gigs' });
    const unreserve = useAction((userId: string) => api(`${url}/reserves/${userId}`, 'DELETE'), 'removed from the reserves.', undefined, { put: 'gigs' });
    const openCrew = useAction((crewId: string) => api(`${url}/open-slots`, 'POST', { crewId }), 'slots opened to freelancers.', undefined, { put: 'gigs' });
    const remove = useAction(() => api(url, 'DELETE'), 'gig deleted.', () => navigate('/gigs'));
    const operation = `/api/operations/${gig?.id}`;
    const upgrade = useAction(() => api(operation, 'POST'), "it's an operation now. add its other teams.", undefined, { put: 'gigs' });
    const downgrade = useAction(() => api(operation, 'DELETE'), 'back to a normal gig.', undefined, { put: 'gigs' });
    const reveal = useAction(() => api(`${operation}/reveal`, 'POST'), 'debriefs are open to everyone.', undefined, { put: 'gigs' });

    if (isError) return <Say>no such gig.</Say>;
    if (!gig) return <Loading>pulling records...</Loading>;
    // A team's on its Operation's page
    if (gig.team) return <Navigate to={{ pathname: `/gigs/${gig.team.operation.ref}`, search: window.location.search }} replace />;

    const owner = { createdBy: gig.createdBy.id, status: gig.status };
    const nextStatuses = me.isAdmin ? NEXT_STATUSES[gig.status] : [];
    const canDelete = canDeleteGig(me, owner);
    const active = isLive(gig.status);
    const teams = gig.operation?.teams ?? [];
    const canEdit = canEditGig(me, owner);
    // An Operation is paid out once its teams are done, whoever they were
    const teamsLeft = teams.filter((t) => t.status !== 'completed' && t.status !== 'cancelled');
    const canPayOut = !teamsLeft.length && teams.some((t) => t.status === 'completed');
    const keptBack = me.isAdmin && active && !!gig.operation?.hideDebriefs && !gig.operation.debriefsShown && teams.some((t) => t.status === 'completed');
    // Who reviews it: anyone on it, or on one of its teams
    const toRate = gig.canRate ? gig : teams.find((t) => t.canRate);

    return (
        <div className="space-y-5">
            {/* The status on the left, the gig's buttons pulled right on the same row, the name under both */}
            <div>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Live value={[gig.status, gig.type]}>
                        <StatusBadge status={gig.status} />
                        {gig.type && <span className="text-xs text-muted-foreground uppercase">{gig.type}</span>}
                    </Live>
                    <div className="ml-auto flex flex-wrap justify-end gap-2">
                        {gig.threadUrl && (
                            // Just the logo on phones, so the row fits
                            <Button asChild variant="outline" size="action" className="max-sm:px-3">
                                <a href={gig.threadUrl} target="_blank" rel="noreferrer" title="Open in Discord" aria-label="Open in Discord">
                                    <DiscordIcon className="size-4" />
                                    <span className="max-sm:hidden">Open in Discord</span>
                                    <ExternalLink className="size-4 max-sm:hidden" />
                                </a>
                            </Button>
                        )}
                        {!gig.operation && <ChatLink gigId={gig.id} label="Gig chat" />}
                        <ShareButton card={{ kind: 'gig', id: gig.id }} name={gig.name} path={`/gigs/${gig.ref}`} size="action" />
                        {canEdit && (
                            <Button asChild variant="outline" size="action">
                                <Link to={`/gigs/${gig.ref}/edit`}>Edit</Link>
                            </Button>
                        )}
                    </div>
                </div>
                <Live value={[gig.status, gig.name]}>
                    <div className="relative min-w-0">
                        <GigStamp status={gig.status} thud className="top-0 right-2 -rotate-6" />
                        <h1 className="text-3xl break-words text-primary">{gig.name}</h1>
                    </div>
                    {gig.operation && <OperationStrip teams={teams.length} className="mt-3" />}
                </Live>
            </div>

            {gig.status === 'draft' && <DraftBar gig={gig} />}
            {gig.status === 'pending' && (
                <div className="cut-frame flex flex-wrap items-center gap-3 p-4 [--frame:var(--color-primary)]">
                    <Say className="flex-1">
                        {me.isAdmin ? `${gig.fixerName} wants this on the board. approve to post it.` : 'waiting on admin sign-off. not posted yet.'}
                    </Say>
                    {me.isAdmin && (
                        <>
                            <ConfirmButton label="Reject" title="Reject this gig?" description="The fixer will see it was rejected." disabled={approve.isPending || reject.isPending} onConfirm={() => reject.mutate()} />
                            <Button variant="accent" disabled={approve.isPending || reject.isPending} onClick={() => approve.mutate()}>
                                Approve
                            </Button>
                        </>
                    )}
                </div>
            )}
            {gig.status === 'rejected' && <Say className="text-destructive">an admin rejected this gig.</Say>}

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] 3xl:grid-cols-[minmax(0,1fr)_28rem]">
                <div className="space-y-5">
                    {gig.imageId && (
                        <Live value={gig.imageId}>
                            <img src={imageUrl(gig.imageId)} alt="" className="aspect-video w-full object-cover" />
                        </Live>
                    )}
                    {gig.status === 'completed' && <DebriefCard gig={gig} />}
                    {/* Keyed so going from one gig to another doesn't carry over what was picked */}
                    {toRate && <RateFixer key={toRate.id} gig={toRate} />}
                    {/* Typed-in fixers can't be reviewed: say why, to the runners who'd want to and the admins who can fix it */}
                    {gig.status === 'completed' && !gig.fixerRunnerId && gig.fixerName && (me.isAdmin || gig.slots.some((s) => s.runner?.ownerId === me.id)) && (
                        <Say>
                            {me.isAdmin
                                ? `${gig.fixerName} isn't on file as a fixer, so nobody can review this gig. make a fixer by that name and it links up.`
                                : `${gig.fixerName} isn't on file as a fixer, so there's nothing to review here yet.`}
                        </Say>
                    )}
                    {gig.brief && (
                        <Live value={gig.brief}>
                            <Card>
                                <CardTitle>Brief</CardTitle>
                                <Markdown text={gig.brief} />
                            </Card>
                        </Live>
                    )}
                    {gig.primaryObjective.length > 0 && (
                        <Live value={[gig.primaryObjective, gig.pay, gig.splitPay]}>
                            <Card>
                                <CardTitle className="flex items-center gap-2">
                                    <Icon name="objective" /> Primary objective
                                </CardTitle>
                                {/* One payout for the whole thing, however many parts */}
                                <div className="flex justify-between gap-4">
                                    <ul className="space-y-2">
                                        {gig.primaryObjective.map((part, i) => (
                                            <li key={i}>
                                                - <Markdown inline text={part} />
                                            </li>
                                        ))}
                                    </ul>
                                    <span className="flex shrink-0 items-center gap-1 self-start">
                                        <Money amount={gig.pay} />
                                        {gig.splitPay && <span className="text-muted-foreground">split</span>}
                                    </span>
                                </div>
                            </Card>
                        </Live>
                    )}
                    {gig.objectives.length > 0 && (
                        <Live value={gig.objectives}>
                            <Card>
                                <SecondaryObjectives gig={gig} />
                            </Card>
                        </Live>
                    )}
                    {gig.operation && <IntelCard gig={gig} />}
                </div>

                <div className="space-y-5">
                    <Live value={[gig.fixerName, gig.fixerRunnerId, gig.fixerImageId, gig.location, gig.danger, gig.pay, gig.splitPay, gig.objectives, teams.map((t) => [t.pay, t.objectives])]}>
                        <Card className="space-y-2">
                            <CardTitle>Details</CardTitle>
                            <Detail
                                icon="fixer"
                                label="Fixer"
                                value={
                                    gig.fixerRunnerId ? (
                                        <Link to={`/fixers/${gig.fixerRunnerId}`} className="inline-flex items-center gap-2 text-accent hover:underline">
                                            <RunnerAvatar runner={{ handle: gig.fixerName, imageId: gig.fixerImageId }} />
                                            {gig.fixerName}
                                        </Link>
                                    ) : (
                                        gig.fixerName || '-'
                                    )
                                }
                            />
                            <Detail icon="location" label="Location" value={gig.location || '-'} />
                            {gig.danger && <Detail icon="" label="Danger" value={<DangerTag danger={gig.danger} plain />} />}
                            <Detail icon="eb" label="Pay" value={<Pay gig={gig} />} />
                            {gig.splitPay && <PotEstimate gig={gig} />}
                        </Card>
                    </Live>

                    {gig.operation && <TermsCard gig={gig} />}

                    {!gig.operation && (active || gig.status === 'pending' || gig.sessionAt) && <SessionCard key={`${gig.id}-${gig.sessionAt ?? 'none'}-${gig.sessionEndAt ?? ''}`} gig={gig} canSet={me.isAdmin && (active || gig.status === 'pending')} />}

                    {!gig.operation && <Card>
                        <Live value={[gig.slots.filter((s) => s.runner).length, gig.slots.length]}>
                            <CardTitle
                                className="flex items-center gap-2"
                                help="runners hold a slot while the session time is being sorted, then confirm once it's set. when the slots are full, sign-ups wait on the reserves in order."
                            >
                                <Icon name="crew" /> Crew {slotCount(gig.slots)}
                            </CardTitle>
                        </Live>
                        <SlotList
                            gig={gig}
                            onKick={me.isAdmin && active ? (slotId) => kick.mutate(slotId) : undefined}
                            onUnreserve={me.isAdmin && active ? (userId) => unreserve.mutate(userId) : undefined}
                            onOpenCrew={me.isAdmin && active ? (crewId) => openCrew.mutate(crewId) : undefined}
                        />
                        {me.isAdmin && gig.status === 'open' && <AssignRunner gig={gig} />}
                        {/* Your own place on it, and signing up, under the list */}
                        {me.isEdgerunner && active ? (
                            <div className="mt-4 border-t border-border pt-3">
                                <SignUp gig={gig} userId={me.id} />
                            </div>
                        ) : (
                            gig.status === 'open' && <Say className="mt-4">runners can sign up here or on the Discord post.</Say>
                        )}
                    </Card>}

                    {(nextStatuses.length > 0 || canDelete || canEdit) && (
                        <Card>
                            <CardTitle help="status changes are posted in the gig's thread. completing or cancelling locks the post.">Manage</CardTitle>
                            {/* What loses something first, then the rest, and the yellow one last, against the edge */}
                            <div className="flex flex-wrap justify-end gap-2">
                            {canDelete && (
                                <ConfirmButton size="sm" label="Delete" title="Delete this gig?" description="It's gone for good." onConfirm={() => remove.mutate()} />
                            )}
                            {canEdit &&
                                (gig.operation ? (
                                    teams.length === 1 && teams[0].status === gig.status && <ConfirmButton size="sm" variant="outline" label="Make a normal gig" confirmLabel="Change it" title="Make this a normal gig?" description={`${teams[0].team!.name}'s runners, session, objectives and hazard pay become the gig's. The conditions and requirements go.`} disabled={downgrade.isPending} onConfirm={() => downgrade.mutate()} />
                                ) : (
                                    <ConfirmButton size="sm" variant="outline" label="Make an Operation" confirmLabel="Change it" title="Make this an Operation?" description="One job for several teams, each with its own session, slots, objectives and debrief. Everyone on the gig now becomes the first team." disabled={upgrade.isPending} onConfirm={() => upgrade.mutate()} />
                                ))}
                            {keptBack && <ConfirmButton size="sm" variant="outline" label="Show debriefs" title="Show every debrief?" description="Everyone can read what the finished teams did, and it goes up on Discord." disabled={reveal.isPending} onConfirm={() => reveal.mutate()} />}
                            {[...nextStatuses].sort((a, b) => MANAGE_ORDER.indexOf(a) - MANAGE_ORDER.indexOf(b)).map((status) => {
                                const action = status === 'cancelled' && gig.operation ? { ...STATUS_ACTIONS.cancelled, label: 'Cancel Operation' } : STATUS_ACTIONS[status];
                                // Completing has its own form for the debrief and rewards
                                if (status === 'completed' && gig.operation) {
                                    return canPayOut ? (
                                        <Button key={status} asChild size="sm">
                                            <Link to={`/gigs/${gig.ref}/complete`}>Pay out</Link>
                                        </Button>
                                    ) : (
                                        <Button key={status} size="sm" disabled title="Every team has to finish or be called off first">
                                            Pay out
                                        </Button>
                                    );
                                }
                                // A team that's played can't be undone
                                if (status === 'cancelled' && teams.some((t) => t.status === 'completed')) return null;
                                if (status === 'completed') {
                                    return (
                                        <Button key={status} asChild size="sm">
                                            <Link to={`/gigs/${gig.ref}/complete`}>{action.label}</Link>
                                        </Button>
                                    );
                                }
                                return action.confirm ? (
                                    <ConfirmButton
                                        key={status}
                                        size="sm"
                                        label={action.label}
                                        title={`${action.label}?`}
                                        description={action.confirm}
                                        variant={status === 'cancelled' ? 'destructive' : 'default'}
                                        disabled={setStatus.isPending}
                                        onConfirm={() => setStatus.mutate(status)}
                                    />
                                ) : (
                                    <Button key={status} size="sm" variant="outline" disabled={setStatus.isPending} onClick={() => setStatus.mutate(status)}>
                                        {action.label}
                                    </Button>
                                );
                            })}
                            </div>
                        </Card>
                    )}
                </div>
            </div>

            {gig.operation && <Teams gig={gig} />}
        </div>
    );
}

/** Roughly what each runner gets from an overall pay with a full crew, or who's on it so far if there's no limit. */
function PotEstimate({ gig }: { gig: GigView }) {
    const runners = gig.slots.some((s) => s.unlimited) ? gig.slots.filter((s) => s.runner).length : gig.slots.length;
    if (!runners || !gig.pay) return null;
    return (
        <p className="text-xs text-muted-foreground">
            about {Math.floor(gig.pay / runners).toLocaleString('en-GB')} each with {runners} runner{runners === 1 ? '' : 's'}
            {gig.objectives.some((o) => o.bonus) ? ', before bonuses' : ''}. odd eddies go to the oldest characters.
        </p>
    );
}

function Detail({ icon, label, value }: { icon: string; label: string; value: ReactNode }) {
    return (
        <div className="flex items-center gap-3">
            {/* No icon: the space it would take, so the labels still line up */}
            {icon ? <Icon name={icon} /> : <span className="size-4 shrink-0" />}
            <span className="w-20 text-muted-foreground">{label}</span>
            <span>{value}</span>
        </div>
    );
}
