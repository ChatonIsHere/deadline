import { canManageCrew, canSeeInventory, isFounderRank } from '@shared/permissions';
import { isOpenPlan } from '@shared/plans';
import type { CrewView, RunnerCard } from '@shared/schemas';
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { ChatLink } from '@/components/chat';
import { ConfirmButton, Eb, Icon, Live, liveKey, Loading, Money, Say, Help } from '@/components/common';
import { RoleIcon, RunnerAvatar, RunnerChip, RunnerTile } from '@/components/runner';
import { FramePicker } from '@/components/frame-picker';
import { UploadButton } from '@/components/upload-button';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, headingClass, overlineClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { TagInput } from '@/components/ui/tag-input';
import { api, useAction, useCrew, useCrewAchievements, useCrewHq, useCrewPlans, useFixers, useRunners, useUser } from '@/lib/api';
import { useFiles } from '@/lib/files';
import { cn } from '@/lib/utils';
import { Inventory } from '@/components/inventory';
import { Homes } from '@/components/crew-hq/homes';
import { Garage } from '@/components/garage';
import { hqUrl, IMPROVEMENT_TABS, ImprovementTab, Improvements } from '@/components/crew-hq/improvements';
import { CrewAccounts, CrewHistory, CrewManageCard, CrewMoneyCard, HqRecord, RentCard, RentWarning } from '@/components/crew-hq/record';
import { CrewProjects } from '@/components/crew-projects';
import { FileBrowser } from '@/components/files/file-browser';
import { NetList } from '@/components/net/net-list';
import { PropertyCard, WaitingImprovements } from '@/components/property';
import { PageFrame, PageHeader, PageNav } from '@/components/page-nav';
import { HqCard } from '@/components/crew-hq/hq-ip';
import { GigList } from '@/pages/runner';
import { useDraft, useUnsavedChanges } from '@/lib/unsaved';
import { RoleBonuses } from '@/components/crew-hq/role-bonuses';
import { AchievementRow, CrewAchievements } from '@/components/crew-achievements';
import { eb } from '@shared/money';

/**
 * A crew's page: its members, then membership, the HQ and banking, as tabs. Everyone sees the
 * members and the HQ's IP; the crew's players (and admins) also get Membership (founders run the
 * crew there; anyone else leaves it), the HQ's record sheet, Banking, Projects, Improvements, the
 * inventory, the garage, the Improvements' own tabs and the crew's NET Architectures.
 * Members is /crews/<crew>, and every other tab /crews/<crew>/<tab>: membership, headquarters, bank,
 * improvements... (the old /crews/<crew>/hq/<tab> addresses still open theirs).
 */
/** Keyed by crew, so what's typed on one crew's page never lands on another's */
export function Crew() {
    const { id } = useParams();
    return <CrewPage key={id} />;
}

function CrewPage() {
    const { id, tab: tabParam } = useParams();
    const me = useUser();
    const { data: crew, isError } = useCrew(id);
    const inside = !!crew && canSeeInventory(me, crew);
    const { data: hq } = useCrewHq(crew?.id ?? '', inside);
    const { data: plans } = useCrewPlans(crew?.id ?? '', inside);
    const { data: achievements } = useCrewAchievements(crew?.id);

    if (isError) return <Say>no such crew.</Say>;
    if (!crew) return <Loading>pulling records...</Loading>;

    const canManage = canManageCrew(me, crew);
    // Tabs of their own for what bought Improvements keep track of: prisoners, practice, projects.
    // Each only for players with a runner in the crew who can use it (and admins)
    const mine = crew.members.filter((m) => m.ownerId === me.id && m.status === 'active');
    const extraTabs = IMPROVEMENT_TABS.filter((t) => {
        const have = hq?.improvements.find((i) => i.key === t.key);
        const able = !t.roles || me.isAdmin || mine.some((m) => t.roles!.some((r) => m.role === r || m.extraRoles.includes(r)));
        return !!have && t.shown(have) && able;
    });
    // Only the crew's players (and admins) have the other pages
    if (tabParam && !inside) return <Navigate to={`/crews/${crew.slug}`} replace />;
    // The HQ's page was /hq; Living's accommodation is on the HQ's page now, its vehicles in Garage
    if (tabParam === 'hq' || tabParam === 'living') return <Navigate to={hqUrl(crew)} replace />;
    const known = HQ_TABS.includes(tabParam ?? '') || extraTabs.some((t) => t.path === tabParam);
    // Members, unless the address names a tab; an Improvement's tab only once the HQ shows the crew has it
    const tab = !tabParam ? 'members' : tabParam === 'headquarters' ? 'overview' : tabParam === 'bank' || tabParam === 'membership' || tabParam === 'achievements' || !hq || known ? tabParam : 'members';
    const url = `/api/crews/${crew.id}`;
    // Beside the record sheet for the crew, stacked; in the side column for everyone else
    const ipCard = (
        <Live value={[crew.hqIp, crew.hqLog.length]}>
            <HqCard crew={crew} url={url} canSpend={canManage} canAdd={me.isAdmin} />
        </Live>
    );
    const at = (t: string) => hqUrl(crew, t === 'overview' ? undefined : t);
    // The crew's players (and admins): Members, Membership, then the HQ and its pages, pinned to the top like a runner's tabs
    const nav = inside && (
        <PageNav
            label={`${crew.name}'s pages`}
            items={[
                { to: `/crews/${crew.slug}`, label: 'Members', extra: crew.members.length, active: tab === 'members' },
                { to: at('membership'), label: 'Membership', active: tab === 'membership' },
                { to: at('achievements'), label: 'Achievements', extra: achievements?.unlocked.length || undefined, waiting: achievements?.unlocked.filter((a) => !a.spent && a.runners.some((r) => r.ownerId === me.id)).map((a) => `open the box for ${a.name}`), active: tab === 'achievements' },
                { to: at('overview'), label: 'HQ', active: tab === 'overview' },
                { to: at('bank'), label: 'Banking', extra: hq ? <Eb amount={hq.fund.balance} className="font-normal" /> : undefined, waiting: hq && !hq.rentPaid && canManage ? [`rent due: ${eb(hq.rent.due)}`] : undefined, active: tab === 'bank' },
                ...(hq
                    ? [
                          { to: at('property'), label: 'Property', active: tab === 'property' },
                          {
                              to: at('projects'),
                              label: 'Projects',
                              extra: plans?.plans.filter((p) => isOpenPlan(p.status)).length || undefined,
                              waiting: plans?.plans.filter((p) => p.status === 'voting' && plans.mine.some((m) => p.myVotes[m.id] === undefined)).map((p) => `vote on ${p.name}`),
                              active: tab === 'projects',
                          },
                          { to: at('improvements'), label: 'Improvements', extra: hq.improvements.length, active: tab === 'improvements' },
                          { to: at('inventory'), label: 'Inventory', active: tab === 'inventory' },
                          { to: at('garage'), label: 'Garage', extra: hq.vehicles.length, active: tab === 'garage' },
                          ...extraTabs.map((t) => ({ to: at(t.path), label: t.label, extra: t.key === 'lockup' ? hq.prisoners.length : undefined, active: tab === t.path })),
                          { to: at('net'), label: 'NET', active: tab === 'net' },
                          { to: at('files'), label: 'Files', active: tab === 'files' },
                      ]
                    : []),
            ]}
        />
    );
    const label = HQ_LABELS[tab] ?? extraTabs.find((t) => t.path === tab)?.label.toUpperCase() ?? 'HEADQUARTERS';

    return (
        <PageFrame nav={nav}>
            {tab !== 'members' && (
                <PageHeader
                    to={`/crews/${crew.slug}`}
                    picture={<CrewLogo crew={crew} className="size-12 text-xl" />}
                    label={label}
                    name={crew.name}
                    aside={
                        tab === 'bank' && hq ? (
                            <div className="sm:text-right">
                                <Money roll amount={hq.fund.balance} className="text-2xl" />
                                <p className="text-xs text-muted-foreground">
                                    across {hq.accounts.length} account{hq.accounts.length === 1 ? '' : 's'}
                                </p>
                            </div>
                        ) : (
                            <p className="sm:text-right">
                                <span className="font-display text-2xl text-primary">{crew.hqIp}</span> <span className="text-xs text-muted-foreground">HQ IP</span>
                            </p>
                        )
                    }
                />
            )}
            {inside && hq && <RentWarning crew={crew} hq={hq} />}

            {tab === 'members' ? (
                <Members crew={crew} side={!inside && ipCard} />
            ) : tab === 'membership' ? (
                <Membership crew={crew} />
            ) : tab === 'achievements' ? (
                <CrewAchievements crew={crew} />
            ) : !hq ? (
                <Loading>opening the door...</Loading>
            ) : tab === 'overview' ? (
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                    <HqRecord crew={crew} hq={hq} />
                    <div className="space-y-5">
                        {ipCard}
                        <Homes crew={crew} hq={hq} />
                    </div>
                </div>
            ) : tab === 'bank' ? (
                // Laid out like a runner's bank page: accounts, history and the money card, about 1 : 3 : 1
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(11rem,1fr)_minmax(0,3fr)_minmax(18.5rem,1fr)]">
                    <CrewAccounts crew={crew} hq={hq} />
                    <CrewHistory crew={crew} hq={hq} className="order-3 lg:order-2" />
                    <div className="order-2 space-y-5 lg:order-3">
                        <CrewMoneyCard crew={crew} hq={hq} />
                        <CrewManageCard crew={crew} hq={hq} />
                        <RentCard crew={crew} hq={hq} />
                    </div>
                </div>
            ) : tab === 'projects' ? (
                <CrewProjects crew={crew} hq={hq} />
            ) : tab === 'property' ? (
                <div className="space-y-5">
                    <WaitingImprovements crewId={crew.id} hq={hq} founder={canManage} />
                    <PropertyCard holder={{ kind: 'crews', id: crew.id, name: crew.name, hq }} />
                </div>
            ) : tab === 'improvements' ? (
                <Improvements crew={crew} hq={hq} />
            ) : tab === 'inventory' ? (
                <Inventory owner={{ kind: 'crews', id: crew.id }} crew={crew} />
            ) : tab === 'garage' ? (
                <Garage owner={{ kind: 'crews', id: crew.id }} takers={crew.members.filter((m) => m.status === 'active' && m.ownerId).map((m) => ({ kind: 'runners' as const, id: m.id, name: m.handle }))} />
            ) : tab === 'files' ? (
                <CrewFiles crew={crew} />
            ) : tab === 'net' ? (
                <NetList crew={crew} hq={hq} />
            ) : (
                <ImprovementTab crew={crew} hq={hq} tab={extraTabs.find((t) => t.path === tab)!.key} />
            )}
        </PageFrame>
    );
}

function CrewLogo({ crew, framed, className }: { crew: CrewView; framed?: boolean; className?: string }) {
    return crew.imageId ? (
        <RunnerAvatar runner={{ handle: crew.name, imageId: crew.imageId }} large={!framed} framed={framed} className={className} />
    ) : (
        <span className={cn('cut grid shrink-0 place-items-center bg-muted', className)}>
            <Icon name="crew" className="size-1/2" />
        </span>
    );
}

/**
 * The Members tab, what everyone sees: who the crew is (name, tagline, counts, crew chat) at the
 * top of the left column, then the runners by rank, three to a row, and your HQ bonuses; the logo,
 * gigs and allies down the right. Phones have the logo beside the name. `side`: more for the right
 * column (the HQ IP card, for outsiders).
 */
function Members({ crew, side }: { crew: CrewView; side?: ReactNode }) {
    // Gigs a member has been on and finished (the list below also has ones they're signed up for)
    const done = crew.gigs.filter((g) => g.status === 'completed').length;
    return (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem] 3xl:grid-cols-[minmax(0,1fr)_28rem]">
            <div className="space-y-5">
                <Live value={[crew.name, crew.tagline, crew.imageId, crew.members.length, crew.gigs.length, crew.hqIp]}>
                    <div className="flex items-start gap-4 sm:gap-5">
                        <CrewLogo crew={crew} framed className="aspect-square h-auto w-24 shrink-0 text-3xl sm:w-32 lg:hidden" />
                        <div className="min-w-0 flex-1 space-y-2">
                            <p className="text-xs tracking-widest text-muted-foreground">// CREW</p>
                            <h1 className="text-3xl break-words text-primary">{crew.name}</h1>
                            {crew.tagline && <p className="text-accent italic">"{crew.tagline}"</p>}
                            <p className={overlineClass}>
                                {crew.members.length} runner{crew.members.length === 1 ? '' : 's'} · {done} gig{done === 1 ? '' : 's'} done · <span className="text-primary">{crew.hqIp} HQ IP</span>
                            </p>
                            <AchievementRow crew={crew} />
                            <ChatLink crewId={crew.id} label="Crew chat" />
                        </div>
                    </div>
                </Live>
                {!crew.members.length && <Say>no runners yet.</Say>}
                {crew.ranks.map((rank) => {
                    const members = crew.members.filter((m) => m.rank === rank);
                    if (!members.length) return null;
                    return (
                        <section key={rank} className="@container space-y-3">
                            <h2 className={cn('flex items-center gap-3', headingClass)}>
                                <span>{rank}</span>
                                <span className="h-0.5 flex-1 bg-border" />
                            </h2>
                            <div className="grid grid-cols-1 gap-3 @[28rem]:grid-cols-2 @[44rem]:grid-cols-3">
                                {members.map((m) => (
                                    <RunnerTile key={liveKey(m.id, m)} runner={m} compact />
                                ))}
                            </div>
                        </section>
                    );
                })}
                <RoleBonuses crew={crew} />
            </div>

            <div className="space-y-5">
                {/* The crew's emblem at the top of the column. Phones have it beside the name instead. */}
                <Live value={crew.imageId}>
                    <CrewLogo crew={crew} framed className="aspect-square h-auto w-full text-5xl max-lg:hidden" />
                </Live>
                <GigList title="Crew gigs" gigs={crew.gigs} empty="none of the crew has been on a gig yet." />
                <Card className="space-y-3">
                    <CardTitle help="runners and fixers the crew knows and trusts, without them being in it.">Allies</CardTitle>
                    {!crew.allies.length && <Say>no allies on file.</Say>}
                    <ul className="space-y-1">
                        {crew.allies.map((a) => (
                            <RunnerRow key={liveKey(a.id, a)} runner={a} />
                        ))}
                    </ul>
                </Card>
                {side}
            </div>
        </div>
    );
}

/**
 * The Membership tab, for the crew's players (and admins). Founders run the crew here: the crew's
 * name, logo and ranks and disbanding it on the left; ranks, removing runners, invites and allies on
 * the right. Anyone
 * else can take their own runners out, and their own runners off the allies list.
 */
function Membership({ crew }: { crew: CrewView }) {
    const me = useUser();
    const navigate = useNavigate();
    const canManage = canManageCrew(me, crew);
    const url = `/api/crews/${crew.id}`;
    const setRank = useAction(({ runnerId, rank }: { runnerId: string; rank: string }) => api(`${url}/members/${runnerId}`, 'PATCH', { rank }), 'rank changed.');
    const removeMember = useAction((runnerId: string) => api(`${url}/members/${runnerId}`, 'DELETE'), 'out of the crew.');
    const removeAlly = useAction((runnerId: string) => api(`${url}/allies/${runnerId}`, 'DELETE'), 'ally removed.');
    const cancelInvite = useAction((runnerId: string) => api(`${url}/invites/${runnerId}`, 'DELETE'), 'invite cancelled.');
    const invite = useInvite(url);
    const disband = useAction(() => api(url, 'DELETE'), 'crew disbanded.', () => navigate('/crews'));

    return (
        // Founders: running the crew on the left, who's in it on the right. Anyone else: just who's in it
        <div className={cn('grid items-start gap-5', canManage ? 'lg:grid-cols-2' : 'max-w-3xl')}>
            {canManage && (
                <div className="space-y-5">
                    <EditCrew key={`${crew.id}:${crew.ranks.join()}`} crew={crew} />
                    <Card className="space-y-3">
                        <CardTitle>Disband the crew</CardTitle>
                        <ConfirmButton label="Disband crew" title={`Disband ${crew.name}?`} description="Gig slots reserved for this crew open up to anyone." onConfirm={() => disband.mutate()} />
                    </Card>
                </div>
            )}
            <div className="space-y-5">
                <Card className="space-y-3">
                    <CardTitle help={canManage ? 'the top rank runs the crew. a founder can only be taken out by another founder or an admin.' : "you can take your own runners out of the crew. founders can't leave on their own: another founder or an admin does it."}>
                        Members
                    </CardTitle>
                    <ul className="space-y-1">
                        {crew.ranks.flatMap((rank) =>
                            crew.members
                                .filter((m) => m.rank === rank)
                                .map((m) => {
                                    const leave = !canManage && m.ownerId === me.id && !isFounderRank(crew, m.rank);
                                    return (
                                        <RunnerRow key={liveKey(m.id, m)} runner={m} tight={canManage}>
                                            {canManage ? (
                                                <>
                                                    <Select aria-label={`${m.handle}'s rank`} className="w-36" value={m.rank} onChange={(rank) => setRank.mutate({ runnerId: m.id, rank })} options={crew.ranks.map((r) => ({ value: r, label: r }))} />
                                                    <ConfirmButton
                                                        size="sm"
                                                        label="Remove"
                                                        title={`Take ${m.handle} out of ${crew.name}?`}
                                                        description="They lose the crew's HQ, accounts and chat. They can be invited back."
                                                        onConfirm={() => removeMember.mutate(m.id)}
                                                    />
                                                </>
                                            ) : (
                                                <>
                                                    <span className="text-xs tracking-wider text-muted-foreground uppercase">{m.rank}</span>
                                                    {leave && (
                                                        <ConfirmButton
                                                            size="sm"
                                                            label="Leave"
                                                            title={`Take ${m.handle} out of ${crew.name}?`}
                                                            description="They lose the crew's HQ, accounts and chat. A founder can invite them back."
                                                            onConfirm={() => removeMember.mutate(m.id)}
                                                        />
                                                    )}
                                                </>
                                            )}
                                        </RunnerRow>
                                    );
                                }),
                        )}
                    </ul>
                </Card>
                {canManage && (
                    <Card className="space-y-3">
                        <CardTitle help="they get a DM to say yes or no, or find it on their Me page.">Invite a runner</CardTitle>
                        <InviteRunner crew={crew} isAdmin={me.isAdmin} onInvite={(runnerId) => invite.mutate(runnerId)} />
                        {crew.invites.length > 0 && (
                            <div className="space-y-1">
                                <p className={overlineClass}>waiting on an answer</p>
                                <ul className="space-y-1">
                                    {crew.invites.map((r) => (
                                        <RunnerRow key={liveKey(r.id, r)} runner={r}>
                                            <Button variant="outline" size="sm" onClick={() => cancelInvite.mutate(r.id)}>
                                                Cancel invite
                                            </Button>
                                        </RunnerRow>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </Card>
                )}
                <Card className="space-y-3">
                    <CardTitle help="runners and fixers the crew knows and trusts, without them being in it. founders keep the list and can invite an ally to join; a player can take their own runner off it.">Allies</CardTitle>
                    {!crew.allies.length && <Say>no allies on file.</Say>}
                    <ul className="space-y-1">
                        {crew.allies.map((a) => {
                            const invited = crew.invites.some((i) => i.id === a.id);
                            return (
                                <RunnerRow key={liveKey(a.id, a)} runner={a} tight={canManage}>
                                    {canManage && a.ownerId && (
                                        <Button variant="outline" size="sm" disabled={invited || invite.isPending} onClick={() => invite.mutate(a.id)}>
                                            {invited ? 'Invited' : 'Invite to crew'}
                                        </Button>
                                    )}
                                    {(canManage || a.ownerId === me.id) && (
                                        <ConfirmButton size="sm" label="Remove" title={`Take ${a.handle} off the allies list?`} description="They stay where they are; the crew just doesn't list them." onConfirm={() => removeAlly.mutate(a.id)} />
                                    )}
                                </RunnerRow>
                            );
                        })}
                    </ul>
                    {canManage && <AddAlly crew={crew} />}
                </Card>
            </div>
        </div>
    );
}

/** The crew's files, on the File nodes of its HQ's and vehicles' NET Architectures, its vehicles' onboard Agents, and shards. Until there's a primary storage, what makes one. */
function CrewFiles({ crew }: { crew: CrewView }) {
    const owner = { kind: 'crews' as const, id: crew.id, name: crew.name, slug: crew.slug };
    const { data } = useFiles(owner);
    const none = data && !data.drives.some((d) => d.primary);
    return (
        <FileBrowser
            key={crew.id}
            owner={owner}
            noDrives={
                none && (
                    <div className="space-y-3 text-sm text-muted-foreground">
                        <div className="flex items-start justify-between gap-2">
                            <p>No primary storage yet, so no Inbox.</p>
                            <Help end>{"a File node in the HQ's or a vehicle's NET Architecture can be it, or the onboard Agent of a vehicle with a Communications Center. a shard can't. what's sent before then waits under Unsorted."}</Help>
                        </div>
                        <Button asChild size="sm" variant="outline">
                            <Link to={hqUrl(crew, 'net')}>Open NET</Link>
                        </Button>
                    </div>
                )
            }
        />
    );
}

/** The old addresses, /crews/<crew>/hq/<tab>: the tab's own address now */
export function OldCrewTab() {
    const { id, tab } = useParams();
    return <Navigate to={`/crews/${id}/${tab}`} replace />;
}

/** The HQ tabs that are always there for the crew, by their place in the address. */
const HQ_TABS = ['property', 'projects', 'improvements', 'inventory', 'garage', 'net', 'files'];
/** What each HQ page is, under the tabs */
const HQ_LABELS: Record<string, string> = { overview: 'HEADQUARTERS', property: 'PROPERTY', bank: 'BANKING', membership: 'MEMBERSHIP', achievements: 'ACHIEVEMENTS', projects: 'PROJECTS', improvements: 'IMPROVEMENTS', inventory: 'INVENTORY', garage: 'GARAGE', net: 'NET', files: 'FILES' };

/** Invites by DM. Says so when the player's DMs are closed: they'll find it on their Me page. */
function useInvite(url: string) {
    return useAction(
        (runnerId: string) => api<{ dm: boolean }>(`${url}/invites`, 'POST', { runnerId }),
        ({ dm }) => (dm ? 'invite sent.' : "invite saved. it didn't go by DM (closed, or turned off), so they'll see it on their Me page."),
    );
}

/** `tight`: just the role's icon, to leave the row to its buttons */
function RunnerRow({ runner, tight, children }: { runner: RunnerCard; tight?: boolean; children?: ReactNode }) {
    return (
        <li className="live-in flex min-h-9 flex-wrap items-center gap-2">
            <RoleIcon role={runner.role} />
            <RunnerChip runner={runner} />
            <span className={tight ? 'sr-only' : 'text-xs text-muted-foreground'}>{runner.role}</span>
            <span className="ml-auto flex items-center gap-1">{children}</span>
        </li>
    );
}

/** Founders invite a player's runner. Admins can also put them straight in. */
function InviteRunner({ crew, isAdmin, onInvite }: { crew: CrewView; isAdmin: boolean; onInvite: (runnerId: string) => void }) {
    const runners = useRunners().data ?? [];
    const [runnerId, setRunnerId] = useState('');
    const add = useAction(() => api(`/api/crews/${crew.id}/members`, 'POST', { runnerId }), 'runner added to the crew.', () => setRunnerId(''));
    const taken = new Set([...crew.members, ...crew.invites].map((r) => r.id));
    const options = runners.filter((r) => r.status === 'active' && !taken.has(r.id));

    return (
        <div className="flex flex-wrap justify-end gap-2">
            <div className={isAdmin ? 'min-w-full flex-1' : 'min-w-0 flex-1'}>
                <TagInput
                    id="invite-runner"
                    aria-label="Runner to invite"
                    value={runnerId ? [runnerId] : []}
                    onChange={(keys) => setRunnerId(keys.at(-1) ?? '')}
                    placeholder="Runner"
                    options={options.map((r) => ({ key: String(r.id), label: r.handle, handle: r.slug, kind: r.owner?.name ?? '' }))}
                />
            </div>
            {isAdmin && (
                <Button variant="outline" disabled={!runnerId || add.isPending} title="Admins only: no invite needed" onClick={() => add.mutate()}>
                    Add now
                </Button>
            )}
            <Button
                disabled={!runnerId}
                onClick={() => {
                    onInvite(runnerId);
                    setRunnerId('');
                }}
            >
                Invite
            </Button>
        </div>
    );
}

/** Any runner, or an NPC fixer. */
function AddAlly({ crew }: { crew: CrewView }) {
    const runners = useRunners().data ?? [];
    const npcs = (useFixers().data ?? []).filter((f) => !f.ownerId);
    const [runnerId, setRunnerId] = useState('');
    const add = useAction(() => api(`/api/crews/${crew.id}/allies`, 'POST', { runnerId }), 'ally added.', () => setRunnerId(''));
    const taken = new Set([...crew.members, ...crew.allies].map((r) => r.id));
    const options = [...runners, ...npcs].filter((r) => r.status === 'active' && !taken.has(r.id)).sort((a, b) => a.handle.localeCompare(b.handle));

    return (
        <div className="flex gap-2">
            <div className="min-w-0 flex-1">
                <TagInput
                    id="add-ally"
                    aria-label="Runner or fixer to add"
                    value={runnerId ? [runnerId] : []}
                    onChange={(keys) => setRunnerId(keys.at(-1) ?? '')}
                    placeholder="Runner or fixer"
                    options={options.map((r) => ({ key: String(r.id), label: r.handle, handle: r.slug, kind: r.owner?.name ?? 'NPC' }))}
                />
            </div>
            <Button disabled={!runnerId || add.isPending} onClick={() => add.mutate()}>
                Add
            </Button>
        </div>
    );
}

/** Name, tagline, logo and ranks. The top rank can be renamed but stays on top. */
function EditCrew({ crew }: { crew: CrewView }) {
    const [name, setName, name0] = useDraft('name', crew.name);
    const [tagline, setTagline, tagline0] = useDraft('tagline', crew.tagline);
    const [imageId, setImageId, imageId0] = useDraft('logo', crew.imageId);
    const [ranks, setRanks, ranks0] = useDraft('ranks', () => crew.ranks.map((r) => ({ name: r, was: r as string | null })));
    // Typed here, and not what the crew has by now (saved, or someone else made the same change)
    useUnsavedChanges(
        (name !== name0 && name !== crew.name) ||
            (tagline !== tagline0 && tagline !== crew.tagline) ||
            (imageId !== imageId0 && imageId !== crew.imageId) ||
            (JSON.stringify(ranks) !== JSON.stringify(ranks0) && ranks.map((r) => r.name).join() !== crew.ranks.join()),
    );
    const save = useAction(() => api(`/api/crews/${crew.id}`, 'PATCH', { name, tagline, imageId, ranks }), 'crew saved.');
    // A copy of the logo in another frame. It takes effect on Save, like a new upload.
    const copyInFrame = async (variant: number) => (await api<{ imageId: string }>(`/api/crews/${crew.id}/frame`, 'POST', { imageId, variant })).imageId;

    const setRank = (i: number, value: string) => setRanks(ranks.map((r, j) => (j === i ? { ...r, name: value } : r)));
    const move = (i: number, by: number) => {
        const next = [...ranks];
        [next[i], next[i + by]] = [next[i + by], next[i]];
        setRanks(next);
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        save.mutate();
    };

    return (
        <Card>
            <CardTitle>Edit crew</CardTitle>
            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label help="a square picture, shown on the crew's page, the crew list, runner profiles and /crew in Discord.">Logo</Label>
                    <div className="flex items-center gap-3">
                        <RunnerAvatar runner={{ handle: name || '?', imageId }} large className="size-20 text-3xl" />
                        <div className="space-y-1">
                            <UploadButton options={{ kind: 'avatar' }} onUploaded={([id]) => setImageId(id)} />
                            {imageId && (
                                <Button type="button" variant="ghost" size="sm" onClick={() => setImageId(null)}>
                                    Remove logo
                                </Button>
                            )}
                        </div>
                    </div>
                    {imageId && (
                        <div className="mt-3 space-y-1.5">
                            <p className={overlineClass}>Frame</p>
                            <FramePicker imageId={imageId} copy={copyInFrame} onChange={setImageId} disabled={save.isPending} />
                        </div>
                    )}
                </div>
                <div>
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
                </div>
                <div>
                    <Label htmlFor="tagline">Tagline</Label>
                    <Input id="tagline" value={tagline} onChange={(e) => setTagline(e.target.value)} maxLength={120} />
                </div>
                <div className="space-y-2">
                    <Label help="the top rank runs the crew. new members join at the bottom rank. runners in a removed rank drop to the bottom.">Ranks</Label>
                    {ranks.map((r, i) => (
                        <div key={i} className="flex items-center gap-1">
                            <Input value={r.name} onChange={(e) => setRank(i, e.target.value)} maxLength={30} aria-label={`Rank ${i + 1}`} />
                            {i > 0 && (
                                <>
                                    <Button type="button" variant="ghost" size="icon" title="Up" disabled={i === 1} onClick={() => move(i, -1)}>
                                        <ArrowUp className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Down" disabled={i === ranks.length - 1} onClick={() => move(i, 1)}>
                                        <ArrowDown className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Remove" disabled={ranks.length <= 2} onClick={() => setRanks(ranks.filter((_, j) => j !== i))}>
                                        <X className="size-4" />
                                    </Button>
                                </>
                            )}
                        </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" disabled={ranks.length >= 10} onClick={() => setRanks([...ranks, { name: '', was: null }])}>
                        <Plus className="size-4" /> Add rank
                    </Button>
                </div>
                <div className="flex justify-end">
                    <Button type="submit" disabled={save.isPending || !name.trim() || ranks.some((r) => !r.name.trim())}>
                        Save
                    </Button>
                </div>
            </form>
        </Card>
    );
}

