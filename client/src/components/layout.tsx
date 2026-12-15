import { canCreateCrew, canCreateGig } from '@shared/permissions';
import { isLive } from '@shared/schemas';
import { Briefcase, Handshake, type LucideIcon, MessageSquare, Newspaper, Plus, Shield, User, UsersRound } from 'lucide-react';
import { NavTray, useSwipeUp } from '@/components/nav-pins';
import { useIsFetching, useIsMutating } from '@tanstack/react-query';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { ChatTab, UnreadBadge, useChatToasts, useUnreadCount } from '@/components/chat';
import { ChatFlyout } from '@/components/chat-flyout';
import { CommandPalette } from '@/components/command-palette';
import { Avatar, Loading, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { NightCityClock, ShortcutsDialog, useAppBadge, useChannelKeys, useMessageBlip, useScrollMemory, useSoundPrompt } from '@/components/board-extras';
import { api, isOutdated, useCrew, useGig, useGigs, useMe, useNews, useRunner, useSettings } from '@/lib/api';
import { useNewCount } from '@/lib/seen';
import { useLiveUpdates } from '@/lib/live';
import { inPopout, useLinksOut } from '@/lib/panel';
import { forgetSavedData, quickBootNext, useOffline } from '@/lib/offline';
import { useOutbox } from '@/lib/outbox';
import { startPush } from '@/lib/push';
import { cn } from '@/lib/utils';
// Last: they reach into lib/api, which has to load in the order the rest of the imports give it
import { CanonicalRunnerPath } from '@/components/canonical-path';
import { HandlePrompt } from '@/components/handle-prompt';
import { EffectsPrompt } from '@/components/humanity-effects';
import { Tour } from '@/components/tour/tour';

/** Signs out, and wipes what this device saved of the board for offline use. */
export const logout = async () => {
    try {
        await api('/auth/logout', 'POST');
    } catch (err) {
        return toast.error((err as Error).message);
    }
    await forgetSavedData();
    quickBootNext();
    location.href = '/login';
};

/** Nags admins until there's a server and forum to post to. */
function SetupReminder() {
    const { data } = useSettings();
    const { pathname } = useLocation();
    if (!data || pathname.startsWith('/admin/settings') || (data.settings.guildId && data.settings.forumId)) return null;
    return (
        <div className="cut-frame mb-6 flex flex-wrap items-center gap-3 p-4 [--frame:var(--color-primary)]">
            <Say className="flex-1">not configured. pick a server and a gig forum before posting gigs.</Say>
            <Button asChild size="sm">
                <Link to="/admin/settings">Settings</Link>
            </Button>
        </div>
    );
}

/** Night City Today's own pages (not its editor), which show as a window rather than a page. */
export const isNewsSite = (pathname: string) => /^\/news(\/(?!new\/?$)[^/]+)?\/?$/.test(pathname);

const LIST_TITLES: Record<string, string> = { '/gigs': 'Gigs', '/runners': 'Runners', '/fixers': 'Fixers', '/crews': 'Crews', '/compendium': 'Compendium' };

/** Where someone can be before they've finished first-time setup. */
const SETUP_PATHS = ['/setup', '/runners/new'];

interface Channel {
    to: string;
    label: string;
    /** Three letters for the phone bar, and the icon over them */
    short: string;
    icon?: LucideIcon;
    /** Unread messages and the like */
    badge?: number;
    /** New since you were last here, in cyan */
    fresh?: number;
    /** Lit for everything under this, when `to` is one page of it (Admin opens on its settings tab) */
    section?: string;
}

/** Whether a channel is the one you're in. */
const inChannel = (pathname: string, c: { to: string; section?: string }) => {
    const root = c.section ?? c.to;
    return pathname === root || pathname.startsWith(`${root}/`);
};

/**
 * The board's terminal. Desktop (1280px and up): a channel tab stuck to the left edge. Phones and tablets: the channels along the bottom (easier to reach with a thumb) and a
 * floating button for new gigs. Everyone gets the prompt bar (top on phones, bottom on desktop), which shows where
 * you are and opens the command palette (Ctrl+K).
 */
/**
 * Once an update is out, moving to another page loads it fresh, so it runs the new version.
 * Nothing's lost: forms with unsaved changes ask before letting you leave.
 */
function useReloadWhenOutdated(pathname: string) {
    const first = useRef(pathname);
    useEffect(() => {
        if (pathname !== first.current && isOutdated()) {
            quickBootNext();
            window.location.reload();
        }
        first.current = pathname;
    }, [pathname]);
}

export function Layout() {
    const { data: me, isPending, isError } = useMe();
    useLiveUpdates(!!me);
    const { pathname } = useLocation();
    useReloadWhenOutdated(pathname);
    // A popout (lib/panel.ts): its links to other records open popouts of their own
    useLinksOut(inPopout);
    const [palette, setPalette] = useState(false);
    // On phones the page scrolls inside this (see useScrollMemory)
    const scroller = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // A popout shows one record: no jumping elsewhere
        if (inPopout) return;
        const onKey = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPalette((open) => !open);
            }
        };
        // Pin more, on the Navigation page and tray (lib/pins.ts)
        const onAsk = () => setPalette(true);
        window.addEventListener('keydown', onKey);
        window.addEventListener('deadline:palette', onAsk);
        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('deadline:palette', onAsk);
        };
    }, []);

    if (isError) return <Navigate to="/login" replace />;
    if (isPending) return <Loading className="p-6">connecting to the board...</Loading>;
    // First time in: setup comes first (making a runner is part of it)
    if (me.needsSetup && !SETUP_PATHS.includes(pathname)) return <Navigate to="/setup" replace />;
    return <SignedIn palette={palette} setPalette={setPalette} scroller={scroller} />;
}

/** The signed in board, once who you are is known. */
function SignedIn({ palette, setPalette, scroller }: { palette: boolean; setPalette: (open: boolean) => void; scroller: RefObject<HTMLDivElement | null> }) {
    const me = useMe().data!;
    const { pathname } = useLocation();
    const navigate = useNavigate();
    const unread = useUnreadCount();
    useOutbox(me.id);
    useLinkToasts();
    useScrollMemory(scroller);
    useAppBadge(unread);
    const [keys, setKeys] = useState(false);
    // Phones: the pins, in a tray swiped up out of the channel bar
    const [tray, setTray] = useState(false);
    const swipeUp = useSwipeUp(() => setTray(true));
    // What's new since you were last here, counted on the channels (lib/seen.ts)
    const { data: gigs } = useGigs();
    const { data: news } = useNews();
    const freshGigs = useNewCount(me.id, 'gigs', gigs?.filter((g) => isLive(g.status)).map((g) => g.id));
    const freshNews = useNewCount(me.id, 'news', news?.filter((a) => a.published).map((a) => a.id));
    useEffect(() => {
        if (!inPopout) void startPush(navigate);
    }, [navigate]);

    // 00 is Navigation, your pins: a channel on desktop, the tray under the channel bar on phones
    const channels: Channel[] = [
        { to: '/nav', label: 'Navigation', short: 'NAV' },
        { to: '/gigs', label: 'Gigs', short: 'GIG', icon: Briefcase, fresh: freshGigs },
        { to: '/runners', label: 'Runners', short: 'RNS', icon: User },
        { to: '/fixers', label: 'Fixers', short: 'FIX', icon: Handshake },
        { to: '/crews', label: 'Crews', short: 'CRW', icon: UsersRound },
        { to: '/news', label: 'News', short: 'NWS', icon: Newspaper, fresh: freshNews },
        { to: '/messages', label: 'Messages', short: 'MSG', icon: MessageSquare, badge: unread },
        // Settings, the picture library and player availability, as tabs
        // Straight to its first tab: /admin redirects there, and the prompt showed both
        ...(me.isAdmin ? [{ to: '/admin/settings', section: '/admin', label: 'Admin', short: 'ADM', icon: Shield }] : []),
    ];

    useChannelKeys(inPopout ? [] : channels, () => setKeys(true));

    // The corner + makes whatever the list page shows. Nowhere else.
    const fab =
        pathname === '/gigs' && canCreateGig(me)
            ? { to: '/gigs/new', label: 'New gig' }
            : pathname === '/runners'
              ? { to: '/runners/new', label: 'New runner' }
              : pathname === '/fixers' && me.isAdmin
                ? { to: '/fixers/new', label: 'New NPC fixer' }
                : pathname === '/crews' && canCreateCrew(me)
                  ? { to: '/crews/new', label: 'Register a crew' }
                  : null;

    return (
        // Phones: the whole app is pinned to the screen's edges, so the page itself never scrolls;
        // only the content inside does, with the prompt bar and channel bar as the last rows. A
        // page that could scroll even a little let Firefox slide its toolbar away and took our
        // bars with it. Desktop scrolls the page, and the prompt bar sticks to the bottom of the
        // window, like a terminal's command line.
        <div className="fixed inset-0 flex flex-col xl:static xl:block xl:min-h-screen">
            {/* A popout (lib/panel.ts) is one record and nothing else: none of the board around it, and the board's windows (other tabs, the sidebar) say what's new */}
            {!inPopout && (
                <>
                    <Rail channels={channels} />
                    <ChatTab />
                    <ChatFlyout />
                    <Alerts />
                    {/* Runners from before handles were fixed: their handles, picked once */}
                    <HandlePrompt />
                    {/* The month's long term Humanity effects for each runner, the first time in after it turns over */}
                    <EffectsPrompt />
                    {/* The walkthrough: everyone's first visit, and whenever they ask for it again */}
                    <Tour />
                </>
            )}
            {/* An old runner or fixer link: the address swaps to their handle's */}
            <CanonicalRunnerPath />
            {/* A new page: a refresh line rolls down the screen (motion.css) */}
            <div key={pathname} className="route-sweep" aria-hidden />

            <div className="flex min-h-0 min-w-0 flex-1 flex-col xl:min-h-screen">
                <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto xl:overflow-visible">
                    {/* Night City Today is a window of its own (see NewsSite), not a page in the middle */}
                    {isNewsSite(pathname) ? (
                        <Outlet />
                    ) : (
                        <>
                            {/* Bottom padding keeps content clear of the corner + on phones. Desktop pads evenly, so the page centres on the same line as the channel tab. */}
                            {/* Desktop: centred on the whole window, and narrow enough to clear the channel tab on the left (13rem tab, then the 2rem padding as a gap). Very wide screens give every page more room. */}
                            {/* Desktop: pages sit in the middle of the space above the prompt bar, and taller ones start at the top. A page with tabs fills it instead (xl:flex-1), keeping its tab bar up top and centring what's under it. */}
                            {/* A popout: the window's full width, with no channel tab to clear */}
                            <main
                                className={cn(
                                    'mx-auto flex w-full flex-1 flex-col px-4 pt-6 md:px-8 xl:pb-6',
                                    inPopout ? 'pb-6' : 'max-w-6xl pb-24 xl:w-[min(72rem,calc(100%-26rem))] 3xl:w-[min(96rem,calc(100%-26rem))] 3xl:max-w-[96rem]',
                                )}
                            >
                                {/* The prompt bar says where you are; this says it to a screen reader on the lists, which have no heading */}
                                {LIST_TITLES[pathname] && <h1 className="sr-only">{LIST_TITLES[pathname]}</h1>}
                                {me.isAdmin && <SetupReminder />}
                                {/* A page that's only a line from the board (nothing here yet, no such gig) centres it */}
                                <div className="flex flex-1 flex-col [&>p]:text-center xl:*:my-auto xl:*:w-full">
                                    <Outlet />
                                </div>
                            </main>
                        </>
                    )}
                </div>
                <PromptBar onOpen={inPopout ? undefined : () => setPalette(true)} />
            </div>

            {fab && !inPopout && (
                <Button
                    asChild
                    size="icon"
                    // Above the channel bar on phones, and the prompt bar on desktop
                    className="fixed right-4 bottom-20 z-30 size-14 [--cut:12px] xl:right-8 xl:bottom-16"
                >
                    <Link to={fab.to} aria-label={fab.label} title={fab.label}>
                        <Plus className="size-6" />
                    </Link>
                </Button>
            )}

            {/* Swipe it up (or tap the handle) for the Navigation tray. touch-none: the swipe is ours, not the browser's */}
            <nav aria-label="Channels" data-tour="channels" {...swipeUp} className={cn('relative shrink-0 touch-none border-t-2 border-primary/40 bg-background xl:hidden', inPopout && 'hidden')}>
                <button type="button" onClick={() => setTray(true)} aria-label="Navigation: your pins" title="Navigation" className="group absolute -top-4 left-1/2 flex h-6 w-28 -translate-x-1/2 cursor-pointer items-start justify-center outline-none">
                    <span className="mt-2.5 h-1 w-10 bg-primary/60 group-focus-visible:bg-accent" />
                </button>
                <div className="flex">
                    {channels.map((c) => c.icon && <BarLink key={c.to} channel={c} icon={c.icon} />)}
                </div>
            </nav>

            {!inPopout && (
                <>
                    <CommandPalette open={palette} onOpenChange={setPalette} />
                    <NavTray open={tray} onOpenChange={setTray} />
                    <ShortcutsDialog open={keys} onOpenChange={setKeys} channels={channels} />
                </>
            )}
        </div>
    );
}

/** New messages as toasts and a blip, and asking about sound: the board's, not a popout's */
function Alerts() {
    useChatToasts();
    useMessageBlip();
    useSoundPrompt();
    return null;
}

const channelNo = (n: number) => String(n).padStart(2, '0');

/**
 * Desktop: the channel tab, a panel stuck to the left edge of the window halfway down, with
 * its right-hand corners cut. Logo and numbered
 * channels. It floats beside the page rather than taking a column, so the page centres on
 * the whole window and the prompt bar runs the full width under it. You are in the prompt bar.
 */
function Rail({ channels }: { channels: Channel[] }) {
    const { data: me } = useMe();
    const { pathname } = useLocation();
    if (!me) return null;
    return (
        <aside aria-label="Deadline" className="tab-frame fixed top-[calc(50%-1.5rem)] left-0 z-30 hidden w-52 -translate-y-1/2 flex-col pb-4 [--cut:16px] [--frame:color-mix(in_oklab,var(--color-primary)_40%,transparent)] xl:flex">
            <Link to="/gigs" className="flex h-12 items-center gap-2 border-b-2 border-primary/40 px-4">
                <img src="/logo.svg" alt="" className="size-6" />
                <span className="font-display text-lg font-bold tracking-[0.2em] text-primary">DEADLINE</span>
            </Link>

            <p className="px-4 pt-5 pb-2 text-xs tracking-widest text-muted-foreground">// CHANNELS</p>
            <nav aria-label="Channels" data-tour="channels" className="flex flex-col">
                {channels.map((c, i) => (
                    <NavLink
                        key={c.to}
                        to={c.to}
                        end={c.to === '/'}
                        className={() =>
                            cn(
                                'flex items-center gap-3 border-l-3 px-4 py-2 font-display tracking-wider uppercase transition-colors duration-150',
                                inChannel(pathname, c) ? 'border-primary bg-primary/20 text-primary' : 'border-transparent text-muted-foreground hover:border-primary/60 hover:bg-muted hover:text-foreground',
                            )
                        }
                    >
                        <span className="w-6 shrink-0 text-xs tabular-nums opacity-80">{channelNo(i)}</span>
                        {c.label}
                        <UnreadBadge count={c.badge ?? 0} className="ml-auto" />
                        {!c.badge && <UnreadBadge count={c.fresh ?? 0} className="ml-auto bg-accent text-accent-foreground" />}
                    </NavLink>
                ))}
            </nav>
        </aside>
    );
}

/**
 * Where you are, as a shell prompt (name@DEADLINE:~/gigs$), in place of page titles. Your
 * picture, name and @DEADLINE go to your settings. The rest of the bar (or Ctrl+K) opens
 * the jump-anywhere palette. Without `onOpen` (a popout), it only says where you are.
 */
function PromptBar({ onOpen }: { onOpen?: () => void }) {
    const { data: me } = useMe();
    const path = usePath();
    const typed = useRetyped(path ? `/${path}` : '');
    const offline = useOffline();
    const prompt = (
        <span className="min-w-0 truncate">
            <span className="text-muted-foreground">:</span>
            <span className="text-accent">
                ~{typed.text.slice(0, typed.text.length - typed.selected)}
                {typed.selected > 0 && <span className="bg-primary text-primary-foreground">{typed.text.slice(typed.text.length - typed.selected)}</span>}
            </span>
            <span className="text-muted-foreground">$</span>
            <span className={cn('blink ml-1.5 inline-block h-4 w-2 translate-y-0.5', offline ? 'bg-destructive' : 'bg-primary')} />
        </span>
    );
    return (
        // Phones: the first row, under the browser bar. Desktop: stuck to the bottom of the window.
        // Offline, it goes red and says so.
        <header
            data-tour="prompt-bar"
            className={cn(
                'relative order-first flex h-12 w-full shrink-0 items-center gap-2 border-b-2 bg-background px-4 text-sm transition-colors duration-200 xl:sticky xl:bottom-0 xl:z-20 xl:order-none xl:border-t xl:border-b-0 xl:px-8',
                offline ? 'border-destructive/80' : 'border-primary/40',
            )}
        >
            <LoadingBar hidden={offline} />
            <span className="flex min-w-0 flex-1 items-center self-stretch">
                {me && (
                    // Picture, name and @DEADLINE go to your settings, highlighting like a button over the bar's full height
                    <Link
                        to="/me"
                        title="Your settings"
                        className={cn(
                            '-ml-2 flex max-w-[60%] shrink-0 items-center gap-2 self-stretch px-2 outline-none transition-colors duration-200 hover:bg-primary/15 focus-visible:bg-primary/15 focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                            offline ? 'text-destructive' : 'text-primary',
                        )}
                    >
                        <Avatar member={me} />
                        <span className="flex min-w-0">
                            <span className="truncate">{me.name}</span>
                            <span>@DEADLINE</span>
                        </span>
                    </Link>
                )}
                {onOpen ? (
                    <button type="button" onClick={onOpen} aria-label="Jump to... (Ctrl+K)" className="flex min-w-0 flex-1 cursor-text items-center self-stretch text-left outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]">
                        {prompt}
                    </button>
                ) : (
                    <span className="flex min-w-0 flex-1 items-center self-stretch">{prompt}</span>
                )}
            </span>
            {offline && (
                <span
                    role="status"
                    title="Can't reach the board. Pages show what this device saved; chat messages queue, other changes wait until it's back."
                    className="link-down cut shrink-0 bg-destructive px-2 py-0.5 font-display text-xs font-bold tracking-widest text-destructive-foreground [--cut:4px]"
                >
                    NO CARRIER
                </span>
            )}
            <NightCityClock />
            {/* Desktop only: on phones the prompt itself is the button */}
            {onOpen && (
                <button type="button" onClick={onOpen} aria-label="Jump to... (Ctrl+K)" className="group hidden shrink-0 cursor-pointer items-center self-stretch text-muted-foreground outline-none xl:flex">
                    <kbd className="cut bg-muted px-2 py-0.5 text-xs tracking-widest [--cut:4px] group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-accent group-focus-visible:text-accent-foreground">CTRL K</kbd>
                </button>
            )}
        </header>
    );
}

/**
 * The prompt's path, retyped when it changes, in the moment the next page takes to load:
 * the part that differs is selected (in yellow), deleted, and the new part typed in. What
 * stays the same stays put, so gigs → gigs/ABC only types "/ABC". `selected` is how many
 * characters at the end are highlighted. At once for people who turn motion off.
 */
function useRetyped(target: string): { text: string; selected: number } {
    const [state, setState] = useState({ text: target, selected: 0 });
    const shown = useRef(target);
    useEffect(() => {
        const from = shown.current;
        if (from === target) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            shown.current = target;
            return setState({ text: target, selected: 0 });
        }
        let same = 0;
        while (same < from.length && same < target.length && from[same] === target[same]) same++;
        const tail = target.slice(same);
        // Select, hold a beat, delete, then type: about 150ms in all
        const selectMs = from.length > same ? 60 : 0;
        const typeMs = Math.min(110, tail.length * 12);
        setState({ text: from, selected: from.length - same });
        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const t = now - start - selectMs;
            if (t < 0) {
                frame = requestAnimationFrame(step);
                return;
            }
            const n = typeMs ? Math.min(tail.length, Math.ceil((t / typeMs) * tail.length)) : tail.length;
            shown.current = target.slice(0, same + n);
            setState({ text: shown.current, selected: 0 });
            if (n < tail.length) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [target]);
    return state;
}

/**
 * A thin line along the prompt bar's inside edge while a page loads for the first time or
 * something saves, so a slow request doesn't look frozen. Waits a beat, so quick ones don't flash it.
 */
function LoadingBar({ hidden }: { hidden: boolean }) {
    // Background refreshes of something already on screen don't count
    const loading = useIsFetching({ predicate: (q) => q.state.data === undefined }) + useIsMutating() > 0 && !hidden;
    const [shown, setShown] = useState(false);
    useEffect(() => {
        if (!loading) return setShown(false);
        const timer = setTimeout(() => setShown(true), 150);
        return () => clearTimeout(timer);
    }, [loading]);
    return <span aria-hidden className={cn('loading-bar pointer-events-none absolute inset-x-0 -bottom-0.5 h-0.5 overflow-hidden xl:top-0 xl:bottom-auto', shown && 'loading-bar-on')} />;
}

/** One notification when the link drops (if it stays down a moment) and one when it's back. */
function useLinkToasts() {
    const offline = useOffline();
    const told = useRef(false);
    useEffect(() => {
        if (offline) {
            const timer = setTimeout(() => {
                told.current = true;
                toast.error("link down. showing what this device saved. chat messages queue; other changes won't go through until it's back.", { id: 'link', duration: 8000 });
            }, 1500);
            return () => clearTimeout(timer);
        }
        if (told.current) {
            told.current = false;
            toast.success('link restored.', { id: 'link' });
        }
    }, [offline]);
}

/**
 * The current path, with a record's readable link in place of whatever got you there (UUID,
 * link or old numeric ID) once it's loaded. Gig links show in capitals:
 * gigs/3F2A9C1B-OVERZEALOUS-SQUANCH.
 */
function usePath(): string {
    const { pathname } = useLocation();
    const parts = pathname.split('/').filter(Boolean);
    const [kind, id] = parts;
    const record = !!id && id !== 'new';
    // Same queries as the pages, so these come from the cache
    const gig = useGig(kind === 'gigs' && record ? id : undefined).data;
    const runner = useRunner((kind === 'runners' || kind === 'fixers') && record ? id : undefined).data;
    const crew = useCrew(kind === 'crews' && record ? id : undefined).data;
    const name = gig ? gig.ref.toUpperCase() : runner ? (kind === 'fixers' ? runner.fixerSlug : runner.slug) : crew?.slug;
    if (record && name) parts[1] = name;
    return parts.join('/');
}

/** One channel in the phone bar: its icon over its short name, with what's unread or new there at the icon's corner. The active one gets a bar on top. */
function BarLink({ channel: { to, section, label, short, badge = 0, fresh = 0 }, icon: Icon }: { channel: Channel; icon: LucideIcon }) {
    const { pathname } = useLocation();
    return (
        <NavLink
            to={to}
            end={to === '/'}
            aria-label={label}
            title={label}
            className={() =>
                cn(
                    'flex h-16 flex-1 flex-col items-center justify-center gap-1 border-t-3 transition-colors duration-150',
                    inChannel(pathname, { to, section }) ? 'border-primary bg-primary/20 text-primary' : 'border-transparent text-muted-foreground',
                )
            }
        >
            <span className="relative">
                <Icon className="size-5" aria-hidden />
                <UnreadBadge count={badge || fresh} className={cn('absolute -top-2 left-3.5', !badge && 'bg-accent text-accent-foreground')} />
            </span>
            <span className="font-display text-sm tracking-widest">{short}</span>
        </NavLink>
    );
}
