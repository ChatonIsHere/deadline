import { LIFESTYLES, livingFor } from '@shared/downtime';
import type { FileOwner } from '@shared/files';
import { type InventoryView, roomLabel } from '@shared/inventory';
import { itemText } from '@shared/panel';
import { type GigView, isLive, type RunnerCard } from '@shared/schemas';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowLeftRight, BookOpen, Briefcase, Copy, ExternalLink, LogOut, type LucideIcon, MessageSquare, Package, Plus, Search, Settings, User } from 'lucide-react';
import { lazy, type ReactNode, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { ChatIcon, NewChatDialog, UnreadBadge, useUnreadCount } from '@/components/chat';
import { Eb, Loading, Say } from '@/components/common';
import { GigCard } from '@/components/gig-card';
import { inventoryKey, inventoryUrl } from '@/components/inventory-items';
import { Roles, RunnerAvatar } from '@/components/runner';
import { RunnerWheel } from '@/components/runner-wheel';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { api, ApiError, queries, useChat, useChats, useGigs, useMe, useMyRunners, useRunner, useRunnerBank, useUser } from '@/lib/api';
import { itemKey } from '@/lib/items';
import { useLiveUpdates } from '@/lib/live';
import { useMinute } from '@/lib/ooc';
import { askForAddress, inExtension, tellExtensionReady, useLinksOut } from '@/lib/panel';
import { cn } from '@/lib/utils';
import { ChatRow } from '@/pages/messages';
import { MiniChatView, OocToggle, SpeakingAs } from '@/pages/chat';

// The sidebar: Deadline in a browser extension's side panel, beside whatever else is open. It
// shows things and sends messages; anything else is done on Deadline itself, which its links
// open in a window of their own. It has a session of its own (AuthService.panelUser), started
// from /panel/connect in a window of its own, where the board's sign-in is.

const PanelBooks = lazy(() => import('@/components/panel-compendium'));

/** What the Connect window says when it's done: the code to start the sidebar's session with */
interface Connected {
    type: 'deadline-panel';
    code: string;
}

/** Puts text on the clipboard, and says so. In the extension's frame that needs its say-so, which the extension gives. */
export async function copy(text: string, what = 'copied.') {
    try {
        await navigator.clipboard.writeText(text);
        // One at a time: the sidebar's narrow, and copying again shouldn't stack them up
        toast.success(what, { id: 'panel-copy' });
    } catch {
        toast.error("couldn't copy. select the text and copy it yourself.", { id: 'panel-copy' });
    }
}

/** A search box with no label over it: its magnifying glass at the right says what it's for */
export function SearchBox({ value, onChange, label, placeholder }: { value: string; onChange: (text: string) => void; /** What it searches, for screen readers */ label: string; placeholder: string }) {
    return (
        <div className="relative">
            <Input value={value} onChange={(e) => onChange(e.target.value)} aria-label={label} placeholder={placeholder} className="pr-9" />
            <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        </div>
    );
}

/** A few choices side by side, one picked, filling the width: each as wide as its words need, and the room left shared out */
function Choices({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
    return (
        <div role="radiogroup" aria-label={label} className="flex gap-1.5">
            {options.map((o) => (
                <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={o.value === value}
                    title={o.label}
                    onClick={() => onChange(o.value)}
                    className={cn(
                        'cut min-w-0 flex-auto cursor-pointer truncate px-2.5 py-2 text-sm outline-none [--cut:6px] focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                        o.value === value ? 'bg-primary text-primary-foreground' : 'bg-muted hover:text-primary',
                    )}
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
}

/** A button that copies, with what it copies as its name */
export function CopyButton({ text, children = 'Copy' }: { text: string; children?: ReactNode }) {
    return (
        <Button size="sm" variant="outline" onClick={() => void copy(text)}>
            <Copy /> {children}
        </Button>
    );
}

export function PanelPage() {
    const me = useMe();
    useLiveUpdates(!!me.data);
    useLinksOut();
    // The extension keeps the address it was given once a Deadline answers it
    useEffect(tellExtensionReady, []);
    if (me.data) return <Board />;
    return (
        <main className="min-h-dvh p-3">{me.isError && !(me.error instanceof ApiError && me.error.status === 401) ? <Say>{me.error.message}</Say> : me.isError ? <Connect /> : <Loading>connecting...</Loading>}</main>
    );
}

/** Not signed in here yet: the Connect window, where the board's sign-in is, gives the sidebar a session of its own */
function Connect() {
    const queryClient = useQueryClient();
    // The Connect window, while it's open and can still answer
    const [popup, setPopup] = useState<Window | null>(null);
    // It went without a code: most likely it logged in through Discord, which cuts it off from
    // here (a window that goes to another site and back can't answer whoever opened it). Already
    // logged in, the next one stays on Deadline and can.
    const [again, setAgain] = useState(false);
    const [error, setError] = useState('');
    useEffect(() => {
        const heard = (e: MessageEvent<Connected>) => {
            if (e.origin !== location.origin || e.data?.type !== 'deadline-panel' || typeof e.data.code !== 'string') return;
            setError('');
            setPopup(null);
            setAgain(false);
            api('/api/panel/session', 'POST', { code: e.data.code })
                .then(() => queryClient.invalidateQueries({ queryKey: queries.me.queryKey }))
                .catch((err: Error) => setError(err.message));
        };
        window.addEventListener('message', heard);
        return () => window.removeEventListener('message', heard);
    }, [queryClient]);
    useEffect(() => {
        if (!popup) return;
        const timer = setInterval(() => {
            if (!popup.closed) return;
            setPopup(null);
            setAgain(true);
        }, 500);
        return () => clearInterval(timer);
    }, [popup]);
    return (
        <Card className="space-y-4">
            <CardTitle help="the sidebar shows your runners, their inventory, gigs and messages, and the compendium and quick reference. it sends messages too; everything else is done on Deadline itself.">
                Connect to Deadline
            </CardTitle>
            <p>{again ? 'Logged in? Press Connect again to finish.' : 'Log in once, in a window of its own, and the sidebar stays connected.'}</p>
            {error && <p className="text-destructive">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
                {/* The wrong Deadline: another group's, say */}
                {inExtension && (
                    <Button variant="outline" onClick={askForAddress}>
                        Change address
                    </Button>
                )}
                <Button disabled={!!popup} onClick={() => setPopup(window.open('/panel/connect', 'deadline-connect', 'popup,width=480,height=640'))}>
                    {popup ? 'Waiting for the window' : again ? 'Connect again' : 'Connect'}
                </Button>
            </div>
        </Card>
    );
}

/**
 * The Connect window: opened by the sidebar, signed in as the board is. Hands the sidebar a code
 * as soon as it can, then closes. Nothing to agree to: the code only goes to the page that opened
 * it, and only if that's one of Deadline's (the sidebar's frame), so no other site can get one.
 */
export function PanelConnectPage() {
    const me = useMe();
    const [done, setDone] = useState(false);
    const [error, setError] = useState('');
    const opener = window.opener as Window | null;
    // Once, though React runs effects twice in development
    const asked = useRef(false);
    const signedIn = !!me.data;
    useEffect(() => {
        if (!signedIn || !opener || asked.current) return;
        asked.current = true;
        api<{ code: string }>('/api/panel/code', 'POST')
            .then(({ code }) => {
                opener.postMessage({ type: 'deadline-panel', code } satisfies Connected, location.origin);
                setDone(true);
                window.close();
            })
            .catch((err: Error) => setError(err.message));
    }, [signedIn, opener]);
    return (
        <main className="mx-auto max-w-md p-5">
            {me.isPending ? (
                <Loading>connecting...</Loading>
            ) : !me.data ? (
                <Card className="space-y-4">
                    <CardTitle>Log in to connect the sidebar</CardTitle>
                    <div className="flex justify-end">
                        <Button asChild>
                            <a href="/auth/login?next=/panel/connect">Log in with Discord</a>
                        </Button>
                    </div>
                </Card>
            ) : !opener ? (
                // Back from logging in through Discord, which cuts the window off from the sidebar that opened it
                <Card className="space-y-4">
                    <CardTitle>Logged in</CardTitle>
                    <p>Close this window and press Connect in the sidebar again to finish.</p>
                </Card>
            ) : error ? (
                <Say>{error}</Say>
            ) : done ? (
                <Say>connected. you can close this window.</Say>
            ) : (
                <Loading>connecting the sidebar...</Loading>
            )}
        </main>
    );
}

const TABS: { key: string; label: string; short: string; icon: LucideIcon }[] = [
    { key: 'runner', label: 'Runner', short: 'RNR', icon: User },
    { key: 'inventory', label: 'Inventory', short: 'INV', icon: Package },
    { key: 'gigs', label: 'Gigs', short: 'GIG', icon: Briefcase },
    { key: 'messages', label: 'Messages', short: 'MSG', icon: MessageSquare },
    { key: 'books', label: 'Compendium and quick reference', short: 'REF', icon: BookOpen },
    { key: 'settings', label: 'Settings', short: 'SET', icon: Settings },
];

/**
 * The gig a runner's on right now: one they have a place on that's started and isn't finished.
 * The latest to start, if there's more than one.
 */
function currentGig(gigs: GigView[] | undefined, runnerId: string, now: number): GigView | undefined {
    return (gigs ?? [])
        .flatMap((g) => g.operation?.teams ?? [g])
        .filter((g) => isLive(g.status) && g.sessionAt != null && g.sessionAt <= now && g.slots.some((s) => s.runner?.id === runnerId))
        .sort((a, b) => b.sessionAt! - a.sessionAt!)[0];
}

/** Signed in: their runners on a wheel at the top, the tab's page, and the tabs along the bottom */
function Board() {
    const { data: runners } = useMyRunners();
    const gigs = useGigs();
    const { data: chats } = useChats();
    const unread = useUnreadCount();
    const now = useMinute();
    // Picked here since it opened; until then, whoever's on a gig now, or whoever was picked last time
    const [runnerId, setRunnerId] = useState<string | null>(null);
    const [saved, setTab] = useState(() => localStorage.getItem('deadline-panel-tab') ?? 'runner');
    const tab = TABS.some((t) => t.key === saved) ? saved : 'runner';
    const queryClient = useQueryClient();
    const active = useMemo(() => (runners ?? []).filter((r) => r.status === 'active'), [runners]);
    const onGig = active.find((r) => currentGig(gigs.data, r.id, now));
    const lastTime = localStorage.getItem('deadline-panel-runner');
    const runner = active.find((r) => r.id === runnerId) ?? onGig ?? active.find((r) => r.id === lastTime) ?? active[0] ?? null;
    const ready = !!runners && !gigs.isPending;
    // Each runner's unread messages, for their place on the wheel
    const unreadBy = useMemo(() => {
        const by: Record<string, number> = {};
        for (const c of chats ?? []) if (c.unread && !c.watching) for (const m of c.members) by[m.id] = (by[m.id] ?? 0) + c.unread;
        return by;
    }, [chats]);
    const pick = (id: string) => {
        setRunnerId(id);
        localStorage.setItem('deadline-panel-runner', id);
    };
    const go = (key: string) => {
        setTab(key);
        localStorage.setItem('deadline-panel-tab', key);
    };
    const logOut = () => void api('/api/panel/logout', 'POST').then(() => queryClient.resetQueries());
    const shown = TABS.find((t) => t.key === tab)!;
    const gig = runner ? currentGig(gigs.data, runner.id, now) : undefined;

    return (
        <div className="flex h-dvh flex-col">
            <header className="shrink-0 border-b-2 border-primary/40 px-3 pt-3 pb-2">
                {!ready ? (
                    <Loading>finding your runners...</Loading>
                ) : (
                    <>
                        {active.length > 1 ? <RunnerWheel runners={active} current={runner!.id} onPick={pick} unread={unreadBy} /> : runner && <RunnerAvatar runner={runner} large className="mx-auto size-20 text-2xl" />}
                        <p className="mt-2 truncate text-center font-display text-lg text-primary uppercase">{runner?.handle ?? 'Deadline'}</p>
                    </>
                )}
            </header>
            <main id="panel-page" role="tabpanel" aria-label={shown.label} className="min-h-0 flex-1 overflow-y-auto p-3">
                {!ready ? null : tab === 'settings' ? (
                    <SettingsTab runner={runner} onDisconnect={logOut} />
                ) : tab === 'books' ? (
                    <Suspense fallback={<Loading>opening the books...</Loading>}>
                        <PanelBooks />
                    </Suspense>
                ) : tab === 'gigs' ? (
                    <GigsTab />
                ) : !runner ? (
                    <Say>no active runner yet. make one on Deadline.</Say>
                ) : tab === 'inventory' ? (
                    <InventoryTab runner={runner} />
                ) : tab === 'messages' ? (
                    <MessagesTab key={runner.id} runner={runner} />
                ) : (
                    <RunnerTab runner={runner} gig={gig} />
                )}
            </main>
            <nav role="tablist" aria-label="Sidebar" className="flex shrink-0 border-t-2 border-primary/40 bg-background pb-[env(safe-area-inset-bottom)]">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        role="tab"
                        aria-selected={t.key === tab}
                        aria-controls="panel-page"
                        aria-label={t.label}
                        title={t.label}
                        onClick={() => go(t.key)}
                        className={cn(
                            'flex h-16 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-t-3 outline-none transition-colors duration-150 focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                            t.key === tab ? 'border-primary bg-primary/20 text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
                        )}
                    >
                        <span className="relative">
                            <t.icon className="size-5" aria-hidden />
                            {t.key === 'messages' && <UnreadBadge count={unread} className="absolute -top-2 left-3.5" />}
                        </span>
                        <span className="font-display text-sm tracking-widest">{t.short}</span>
                    </button>
                ))}
            </nav>
        </div>
    );
}

/** `gig`: the one they're on right now, if they are */
function RunnerTab({ runner, gig }: { runner: RunnerCard; gig: GigView | undefined }) {
    const { data: profile } = useRunner(runner.slug);
    const { data: bank } = useRunnerBank(runner.id);
    if (!profile) return <Loading>reading {runner.handle}...</Loading>;
    const humanity = profile.humanity?.current != null ? `${profile.humanity.current}/${profile.humanity.max ?? '?'}` : 'not set';
    const ip = profile.ip?.current;
    const accounts = (bank?.accounts ?? []).filter((a) => !a.closed);
    const d = profile.downtime;
    const home = d && livingFor(d.living, d.customLiving, d.crewHome, d.shared);
    const lifestyle = d && LIFESTYLES.find((l) => l.key === d.lifestyle);
    return (
        <div className="space-y-3">
            {gig && (
                <section className="space-y-2" aria-label="Current gig">
                    <p className={overlineClass}>Current gig</p>
                    <GigCard gig={gig} />
                </section>
            )}
            <Card className="space-y-3">
                <div className="space-y-1">
                    <Roles runner={runner} />
                    {runner.tagline && <p className="text-muted-foreground italic">{runner.tagline}</p>}
                </div>
                <dl className="grid grid-cols-2 gap-3">
                    <Fact label="Humanity" value={humanity} />
                    <Fact label="IP" value={ip != null ? ip.toLocaleString('en-GB') : 'not set'} />
                    {d && <Fact label="DT left" value={d.balance} />}
                    {bank && <Fact label="Bank" value={<Eb amount={accounts.reduce((n, a) => n + a.balance, 0)} />} />}
                </dl>
            </Card>
            {d && (
                <Card className="space-y-2">
                    <CardTitle>Living</CardTitle>
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
                        <dt className={overlineClass}>Home</dt>
                        <dd className="break-words">{home?.label ?? (d.starting ? 'a cube hotel, to start' : 'nowhere yet')}</dd>
                        <dt className={overlineClass}>Lifestyle</dt>
                        <dd className="break-words">{lifestyle?.label ?? 'not picked'}</dd>
                        <dt className={overlineClass}>A month</dt>
                        <dd>
                            <Eb amount={d.totals.due} />
                        </dd>
                    </dl>
                </Card>
            )}
            {profile.crews.length > 0 && (
                <Card className="space-y-2">
                    <CardTitle>Crews</CardTitle>
                    <ul className="-mx-2">
                        {profile.crews.map((c) => (
                            <li key={c.id}>
                                <a href={`/crews/${c.slug}`} className="flex items-center gap-3 px-2 py-1.5 outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]">
                                    <RunnerAvatar runner={{ handle: c.name, imageId: c.imageId }} className="size-8" />
                                    <span className="min-w-0 flex-1 break-words text-primary">{c.name}</span>
                                    <span className="shrink-0 text-muted-foreground">{c.rank}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
            {bank && (
                <Card className="space-y-2">
                    <CardTitle>Bank</CardTitle>
                    {accounts.length ? (
                        <ul className="divide-y divide-border">
                            {accounts.map((a) => (
                                <li key={a.id} className="flex items-center justify-between gap-3 py-1.5">
                                    <span className="min-w-0 break-words">{a.name}</span>
                                    <Eb amount={a.balance} />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <Say>no accounts.</Say>
                    )}
                </Card>
            )}
        </div>
    );
}

/** Opening Deadline itself, and disconnecting */
function SettingsTab({ runner, onDisconnect }: { runner: RunnerCard | null; onDisconnect: () => void }) {
    const me = useUser();
    return (
        <Card className="space-y-4">
            <CardTitle help="the sidebar has a sign-in of its own. disconnecting logs it out; Deadline stays logged in.">Sidebar</CardTitle>
            <p>
                Connected as <span className="text-primary">{me.name}</span>, on <span className="text-primary">{location.host}</span>.
            </p>
            <div className="flex flex-col gap-2">
                {runner && (
                    <Button asChild variant="outline" className="w-full">
                        <a href={`/runners/${runner.slug}`}>
                            <ExternalLink /> <span className="truncate">Open {runner.handle} on Deadline</span>
                        </a>
                    </Button>
                )}
                <Button asChild variant="outline" className="w-full">
                    {/* The whole board, in a tab: not a popout */}
                    <a href="/gigs" target="_blank" rel="noreferrer">
                        <ExternalLink /> Open Deadline
                    </a>
                </Button>
                {inExtension && (
                    <Button variant="outline" className="w-full" onClick={askForAddress}>
                        <ArrowLeftRight /> Change address
                    </Button>
                )}
                <Button variant="danger" className="w-full" onClick={onDisconnect}>
                    <LogOut /> Disconnect
                </Button>
            </div>
        </Card>
    );
}

function Fact({ label, value }: { label: string; value: ReactNode }) {
    return (
        <div>
            <dt className={overlineClass}>{label}</dt>
            <dd className="font-display text-lg text-primary tabular-nums">{value}</dd>
        </div>
    );
}

/** Theirs, and each crew's they're in */
function InventoryTab({ runner }: { runner: RunnerCard }) {
    const { data: profile } = useRunner(runner.slug);
    const owners = useMemo(() => [{ value: `runners:${runner.id}`, label: runner.handle }, ...(profile?.crews ?? []).map((c) => ({ value: `crews:${c.id}`, label: c.name }))], [runner, profile?.crews]);
    const [picked, setPicked] = useState('');
    const [search, setSearch] = useState('');
    const key = owners.some((o) => o.value === picked) ? picked : owners[0].value;
    const [kind, id] = key.split(':') as [FileOwner['kind'], string];
    const owner: FileOwner = { kind, id };
    const { data: view, error } = useQuery({ queryKey: inventoryKey(owner), queryFn: () => api<InventoryView>(inventoryUrl(owner)), retry: false });
    // Every word, anywhere in its name or note
    const words = itemKey(search).split(/\s+/).filter(Boolean);
    const rooms = new Map(view?.rooms.map((r) => [r.key, roomLabel(r)]));
    const containers = (view?.containers ?? [])
        .map((c) => ({ ...c, items: (c.items ?? []).filter((i) => words.every((w) => itemKey(`${i.name} ${i.description}`).includes(w))) }))
        .filter((c) => c.items.length);
    return (
        <div className="space-y-3">
            {/* Theirs and their crews': a row of them, unless there are more than fit */}
            {owners.length > 4 ? <Select aria-label="Whose" value={key} onChange={setPicked} options={owners} /> : owners.length > 1 && <Choices label="Whose" value={key} onChange={setPicked} options={owners} />}
            <SearchBox value={search} onChange={setSearch} label="Search the inventory" placeholder="e.g. Grenade" />
            {error ? (
                <Say>{error.message}</Say>
            ) : !view ? (
                <Loading>counting...</Loading>
            ) : !containers.length ? (
                <Say>{words.length ? 'nothing like that.' : 'nothing kept here yet.'}</Say>
            ) : (
                containers.map((c) => (
                    <Card key={c.id} className="space-y-1 p-3">
                        <p className={overlineClass}>
                            {c.name}
                            {rooms.get(c.room) ? `, ${rooms.get(c.room)}` : ''}
                        </p>
                        <ul className="divide-y divide-border">
                            {c.items.map((i) => (
                                <li key={i.id} className="flex items-center gap-2 py-1">
                                    <span className="min-w-0 flex-1 break-words">{itemText(i)}</span>
                                    <Button variant="ghost" size="icon-sm" title="Copy" aria-label={`Copy ${i.name}`} onClick={() => void copy(itemText(i))}>
                                        <Copy />
                                    </Button>
                                </li>
                            ))}
                        </ul>
                    </Card>
                ))
            )}
        </div>
    );
}

const isDone = (g: GigView) => g.status === 'completed' || g.status === 'cancelled';

const GIG_LISTS: { value: string; label: string; filter: (g: GigView, me: string) => boolean }[] = [
    { value: 'live', label: 'Live', filter: (g) => isLive(g.status) },
    // Live gigs one of their runners is on, or waiting for a place on
    { value: 'mine', label: 'Signed up', filter: (g, me) => isLive(g.status) && [...g.slots.map((s) => s.runner), ...g.reserves].some((r) => r?.ownerId === me) },
    { value: 'old', label: 'Old gigs', filter: isDone },
];

/** The board's gigs, a card each, one under another. A card opens the gig on Deadline, in a window of its own. */
function GigsTab() {
    const me = useUser();
    const { data: gigs, isPending } = useGigs();
    const [list, setList] = useState(() => localStorage.getItem('deadline-panel-gigs') ?? 'live');
    const shown = GIG_LISTS.find((l) => l.value === list) ?? GIG_LISTS[0];
    const cards = (gigs ?? []).filter((g) => shown.filter(g, me.id));
    return (
        <div className="space-y-3">
            <Choices
                label="Gigs to show"
                value={shown.value}
                onChange={(v) => {
                    setList(v);
                    localStorage.setItem('deadline-panel-gigs', v);
                }}
                options={GIG_LISTS.map((l) => ({ value: l.value, label: l.label }))}
            />
            {isPending ? (
                <Loading>pulling records...</Loading>
            ) : cards.length ? (
                cards.map((g) => <GigCard key={g.id} gig={g} />)
            ) : (
                <Say>{shown.value === 'mine' ? 'not signed up for anything.' : 'nothing on the wire.'}</Say>
            )}
        </div>
    );
}

/** Their chats as the runner on the wheel, and any that aren't any of their characters' (DEADLINE's), newest first. One opens in place. */
function MessagesTab({ runner }: { runner: RunnerCard }) {
    const me = useUser();
    const { data: chats, isPending } = useChats();
    const [open, setOpen] = useState<string | null>(null);
    const [starting, setStarting] = useState(false);
    if (open) return <OpenChat id={open} onBack={() => setOpen(null)} />;
    const live = (chats ?? []).filter((c) => !c.watching);
    const shown = live
        .filter((c) => c.members.some((m) => m.id === runner.id) || !c.members.some((m) => m.ownerId === me.id || c.speakable.includes(m.id)))
        .sort((a, b) => b.lastMessageAt - a.lastMessageAt);
    const openChat = (c: { id: string; speakable: string[] }) => {
        // Speaking as the runner on the wheel, where they can
        if (c.speakable.includes(runner.id)) localStorage.setItem(`chat-as:${c.id}`, runner.id);
        setOpen(c.id);
    };
    return (
        // Room at the bottom for the + over it
        <div className="pb-20">
            {isPending ? (
                <Loading>opening channels...</Loading>
            ) : shown.length ? (
                <ul className="space-y-1">
                    {shown.map((c) => (
                        <li key={c.id}>
                            <ChatRow chat={c} active={false} onOpen={() => openChat(c)} />
                        </li>
                    ))}
                </ul>
            ) : (
                <Say>no chats for {runner.handle} yet.</Say>
            )}
            {/* Above the tabs, in the corner, as the board's + is */}
            <Button size="icon" className="fixed right-4 bottom-20 z-30 size-14 [--cut:12px]" aria-label="New chat" title="New chat" onClick={() => setStarting(true)}>
                <Plus className="size-6" />
            </Button>
            <NewChatDialog open={starting} onOpenChange={setStarting} onStarted={(c) => openChat(c)} />
        </div>
    );
}

/** One chat, filling the sidebar's page, as it is beside the side tab on the board */
function OpenChat({ id, onBack }: { id: string; onBack: () => void }) {
    const { data: chat, isError } = useChat(id);
    const title = chat?.title ?? (isError ? 'Chat' : '...');
    return (
        <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center gap-2 border-b-2 border-primary/40 pb-2">
                <Button variant="ghost" size="icon" aria-label="Back to the chats" title="Back to the chats" onClick={onBack}>
                    <ArrowLeft />
                </Button>
                {chat && <ChatIcon chat={chat} />}
                <span className="min-w-0 flex-1 truncate font-display text-sm tracking-wider text-primary">{title}</span>
                {chat && <SpeakingAs chat={chat} className="max-w-[45%]" />}
                <OocToggle />
            </div>
            <div className="flex min-h-0 flex-1 flex-col">{chat ? <MiniChatView key={chat.id} chat={chat} /> : isError ? <Say className="py-3">no such chat. it may have been closed to you.</Say> : <Loading>opening channel...</Loading>}</div>
        </div>
    );
}
