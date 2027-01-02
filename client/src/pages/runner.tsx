import type { GigLink, GigStatus, RunnerView } from '@shared/schemas';
import { HandOutButton, LastWill } from '@/components/will';
import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { ArtGallery } from '@/components/art';
import { MessageButton } from '@/components/chat';
import { LinkCard, Live, liveKey, Loading, Person, Say, StatusBadge } from '@/components/common';
import { ShareButton } from '@/components/share';
import { Markdown } from '@/components/markdown';
import { Roles, RunnerAvatar } from '@/components/runner';
import { StaggeredImage } from '@/components/staggered-image';
import { useFormatSession } from '@/lib/time';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { hasPrivatePages, RunnerPage as RunnerFrame } from '@/components/runner-tabs';
import { thumbUrl, useRunner, useUser } from '@/lib/api';
import { usePhone } from '@/lib/media';

/**
 * A runner's profile: roles, player, crews and gigs run. Fixers have their own profile
 * (fixer.tsx), linked from here. Their player and admins also get tabs to the runner's
 * Downtime, Bank and Edit pages (runner-tabs.tsx), what needs doing, and their gigs to come.
 */
export function RunnerPage() {
    const { id } = useParams();
    const me = useUser();
    const { data: runner, isError } = useRunner(id);

    if (isError) return <Say>no such runner.</Say>;
    if (!runner) return <Loading>pulling records...</Loading>;
    // NPC fixers only exist as fixers
    if (!runner.owner) return <Navigate to={`/fixers/${runner.fixerSlug}`} replace />;

    // Their player and admins: the tabs to their private pages. Everything else here is what everyone sees.
    const mine = hasPrivatePages(runner);
    const gone = runner.status !== 'active';
    const hasArt = runner.artIds.length > 0;
    const hasCrews = runner.crews.length > 0;
    // With nothing written, the gigs sit beside the gallery instead of under it
    const hasText = !!(runner.bio || runner.obituary);
    // Gigs still to come go on their own above the rest, soonest first
    const upNext = runner.gigs.filter((g) => UPCOMING.has(g.status)).sort((a, b) => (a.sessionAt ?? Infinity) - (b.sessionAt ?? Infinity));
    const ran = upNext.length ? runner.gigs.filter((g) => !UPCOMING.has(g.status)) : runner.gigs;

    const details = (
        <>
            <p className="text-xs text-muted-foreground">
                played by <Person member={runner.owner} />
            </p>
            {(mine || runner.isFixer || (!gone && runner.ownerId !== me.id)) && (
                // Phones: two to a row (an odd one out across the row). Downtime, Bank and Edit are the tabs at the top.
                <div className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2 max-sm:[&>*:last-child:nth-child(odd)]:col-span-2">
                    <MessageButton runner={runner} />
                    <ShareButton card={{ kind: 'runner', id: runner.id }} name={runner.handle} path={`/runners/${runner.slug}`} size="action" />
                    {me.isAdmin && runner.status === 'dead' && <HandOutButton runner={runner} />}
                    {runner.isFixer && (
                        <Button asChild variant="outline" size="action">
                            <Link to={`/fixers/${runner.fixerSlug}`}>View fixer profile</Link>
                        </Button>
                    )}
                </div>
            )}
        </>
    );

    return (
        <RunnerFrame runner={runner} gap="gap-6">
            {/* The same two columns as below, so the crews sit over the gallery */}
            <div className={cn('grid items-start gap-6', hasCrews && SIDE_COLUMN)}>
                {/* Phones: picture and name side by side, the rest underneath. Wider: all beside the picture. */}
                <Live value={[runner.handle, runner.tagline, runner.role, runner.extraRoles, runner.imageId, runner.owner, runner.isFixer, runner.status]}>
                    <div className="min-w-0 space-y-4" data-tour="profile-header">
                        <div className="flex items-start gap-4 sm:gap-5">
                            <RunnerAvatar runner={runner} framed className={cn('aspect-square h-auto w-28 shrink-0 text-4xl sm:w-52 sm:text-5xl', gone && 'grayscale')} />
                            <div className="min-w-0 flex-1 space-y-2 sm:space-y-3">
                                <p className="text-xs tracking-widest text-muted-foreground">
                                    // RUNNER
                                    {gone && <span className={runner.status === 'dead' ? 'text-destructive' : undefined}>{runner.status === 'dead' ? ' · FLATLINED' : ' · RETIRED'}</span>}
                                </p>
                                <h1 className={cn('text-3xl break-words', gone ? 'text-muted-foreground' : 'text-primary')}>{runner.handle}</h1>
                                <p className="text-sm text-muted-foreground">@{runner.slug}</p>
                                {runner.tagline && <p className="text-accent italic">{runner.tagline}</p>}
                                <Roles runner={runner} />
                                <div className="hidden space-y-3 sm:block">{details}</div>
                            </div>
                        </div>
                        <div className="space-y-3 sm:hidden">{details}</div>
                    </div>
                </Live>
                {hasCrews && <RunnerCrews crews={runner.crews} />}
            </div>
            <div className={cn('grid items-start gap-6', hasArt && SIDE_COLUMN)}>
                {/* Comes first so phones get it under their name. Wider, it's the right-hand column. */}
                {hasArt && (
                    <div className="lg:col-start-2 lg:row-start-1">
                        <ArtGallery artIds={runner.artIds} name={runner.handle} gone={gone} />
                    </div>
                )}
                <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-start-1">
                    {upNext.length > 0 && <GigList title="Up next" gigs={upNext} empty="" />}

                    {runner.obituary && (
                        <Live value={runner.obituary}>
                            <Card className="[--frame:var(--color-destructive)]">
                                <CardTitle>Obituary</CardTitle>
                                <Markdown text={runner.obituary} />
                            </Card>
                        </Live>
                    )}

                    {runner.will && <LastWill will={runner.will} />}

                    {runner.bio && (
                        <Live value={runner.bio}>
                            <Card>
                                <CardTitle>About</CardTitle>
                                <Markdown text={runner.bio} />
                            </Card>
                        </Live>
                    )}

                    {!hasText && <GigTiles title="Gigs run" gigs={ran} tour="profile-gigs" />}
                </div>
            </div>
            {/* The page's full width, for as many in a row as fit */}
            {hasText && <GigTiles title="Gigs run" gigs={ran} tour="profile-gigs" />}
        </RunnerFrame>
    );
}

/** The right-hand column, for crews up top and the gallery under them: wide enough for a crew's name. */
const SIDE_COLUMN = 'lg:grid-cols-[minmax(0,1fr)_22rem] 3xl:grid-cols-[minmax(0,1fr)_28rem]';

/** Gigs still to come (or waiting on approval), for "Up next". */
const UPCOMING = new Set<GigStatus>(['pending', 'open', 'closed']);

/** How many gigs phones show before "show all". */
const PHONE_GIGS = 5;

/** As many as fit at the smallest size, but never more than ten (or six, `large`) across. */
const TILE_GRID = {
    small: 'grid-cols-[repeat(auto-fill,minmax(max(7.5rem,calc((100%_-_9*0.75rem)/10)),1fr))]',
    large: 'grid-cols-[repeat(auto-fill,minmax(max(9.5rem,calc((100%_-_5*0.75rem)/6)),1fr))]',
};

/**
 * Gigs, newest first, as small cards: picture on top, name and status under it. Up to ten in a
 * row, or six bigger ones when `large`. Phones show the latest few until asked for the rest.
 */
export function GigTiles({ title, gigs, empty = 'no gigs yet.', large, tour }: { title: string; gigs: GigLink[]; empty?: string; large?: boolean; /** Marks it for the walkthrough */ tour?: string }) {
    const phone = usePhone();
    const [all, setAll] = useState(false);
    const shown = phone && !all ? gigs.slice(0, PHONE_GIGS) : gigs;
    return (
        <Card className="space-y-3" data-tour={tour}>
            <CardTitle>{title}</CardTitle>
            {gigs.length ? (
                <ul className={cn('grid gap-3', TILE_GRID[large ? 'large' : 'small'])}>
                    {shown.map((g) => (
                        <li key={liveKey(g.id, g)} className="live-in @container">
                            {/* Its corners are cut where the picture's frame is, as on a gig's card */}
                            <LinkCard to={`/gigs/${g.ref}`} className="flex h-full flex-col p-2 [--cut:6.25cqw]">
                                {g.imageId ? (
                                    <StaggeredImage src={thumbUrl(g.imageId)} className="-mx-2 -mt-2 mb-2 aspect-video w-[calc(100%+1rem)] max-w-none object-cover" />
                                ) : (
                                    <span className="cut -mx-2 -mt-2 mb-2 grid aspect-video w-[calc(100%+1rem)] place-items-center bg-muted font-display text-2xl text-primary">{g.name[0]?.toUpperCase()}</span>
                                )}
                                {/* Two lines kept for the name, so the rows line up */}
                                <h3 className={cn('line-clamp-2', large ? 'h-10 text-sm leading-5' : 'h-8 text-xs leading-4')}>{g.name}</h3>
                                <div className="mt-auto pt-2">
                                    <StatusBadge status={g.status} />
                                </div>
                            </LinkCard>
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>{empty}</Say>
            )}
            {shown.length < gigs.length && (
                <Button variant="outline" size="sm" className="w-full" onClick={() => setAll(true)}>
                    Show all {gigs.length}
                </Button>
            )}
        </Card>
    );
}

type RunnerCrew = RunnerView['crews'][number];

/**
 * Beside their picture, as tall as it: one crew fills the space, two stack and take half each.
 * With three or more, the first crew is on top and the rest are logos underneath.
 */
function RunnerCrews({ crews }: { crews: RunnerCrew[] }) {
    const boxes = crews.slice(0, crews.length === 2 ? 2 : 1);
    return (
        <div className="flex flex-col gap-3 lg:self-stretch">
            {boxes.map((c) => (
                <CrewBox key={liveKey(c.id, c)} crew={c} big={crews.length === 1} />
            ))}
            {crews.length > 2 && <CrewLogos crews={crews.slice(1)} />}
        </div>
    );
}

/** Five places: with more crews than that, the last one says how many are left. */
function CrewLogos({ crews }: { crews: RunnerCrew[] }) {
    const shown = crews.slice(0, crews.length > 5 ? 4 : 5);
    return (
        <div className="live-in cut-frame grid grid-cols-[repeat(5,minmax(0,3.5rem))] items-center gap-2 px-4 py-3 [--frame:var(--color-accent)]">
            {shown.map((c) => (
                <Link key={liveKey(c.id, c)} to={`/crews/${c.slug}`} title={`${c.name} · ${c.rank}`} aria-label={`${c.name}, ${c.rank}`} className="hover:opacity-80">
                    <RunnerAvatar runner={{ handle: c.name, imageId: c.imageId }} large className="aspect-square h-auto w-full text-2xl" />
                </Link>
            ))}
            {crews.length > shown.length && <span className="text-center text-xs text-muted-foreground">+{crews.length - shown.length}</span>}
        </div>
    );
}

/** A crew the runner is in: its logo and name, and their rank in it. Wider screens: it grows to fill its share of the column, `big` when it's the only one. */
function CrewBox({ crew, big }: { crew: RunnerCrew; big?: boolean }) {
    return (
        <LinkCard to={`/crews/${crew.slug}`} className={cn('live-in flex min-w-0 items-center gap-3 py-3 [--frame:var(--color-accent)] lg:flex-1', big && 'lg:gap-5 lg:px-5')}>
            <RunnerAvatar runner={{ handle: crew.name, imageId: crew.imageId }} large className={cn('size-14 text-2xl', big && 'lg:size-28 lg:text-4xl')} />
            <div className="min-w-0">
                {/* Up to two lines before it's cut short */}
                <h2 className={cn('line-clamp-2 text-lg leading-tight break-words text-accent', big && 'lg:text-2xl')}>{crew.name}</h2>
                <p className={cn('truncate', overlineClass)}>{crew.rank}</p>
            </div>
        </LinkCard>
    );
}

/**
 * Gigs as a list. `fill`: on wider screens it takes the height of whatever's beside it, never
 * adding to it, and shows as many of the newest as fit there.
 */
export function GigList({ title, gigs, empty, fill }: { title: string; gigs: GigLink[]; empty: string; fill?: boolean }) {
    const formatSession = useFormatSession();
    return (
        <Card className={cn(fill && 'lg:absolute lg:inset-0 lg:flex lg:flex-col')}>
            <CardTitle>{title}</CardTitle>
            {gigs.length ? (
                // Filling: the ones that don't fit wrap into a second column, which is cut off
                <ul className={cn(fill ? 'space-y-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:flex-wrap lg:gap-2 lg:space-y-0 lg:overflow-hidden' : 'space-y-2')}>
                    {gigs.map((g) => (
                        <li key={liveKey(g.id, g)} className="live-in flex flex-wrap items-center gap-2 lg:w-full">
                            <StatusBadge status={g.status} />
                            <Link to={`/gigs/${g.ref}`} className="hover:text-accent">
                                {g.name}
                            </Link>
                            {g.sessionAt && <span className="ml-auto text-xs text-muted-foreground">{formatSession(g.sessionAt)}</span>}
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>{empty}</Say>
            )}
        </Card>
    );
}
