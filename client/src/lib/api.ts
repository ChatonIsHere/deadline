import { keepPreviousData, type QueryClient, type QueryKey, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { NetListed, NetSummary, NetView } from '@shared/net';
import type { PlansView } from '@shared/plans';
import type { CrewAchievementsView } from '@shared/achievements';
import type { SubscriptionsView } from '@shared/subscriptions';
import type { DiceAccount, DiceStatus } from '@shared/dice';
import type { FixerBuyingView } from '@shared/fixer-buying';
import type { GifResults, DowntimeMonthView, HumanityView, BankAccountChoice, BankHistoryView, ChatExpressions, FixerTakings, RunnerBankView, RunnerLoansView, WillView, ChatLinkCard, ChatMessagePage, ChatRunner, ChatSummary, CrewHqView, CrewInvite, CrewView, FixerSummary, GigCrew, GigView, LibraryView, Me, Member, MyAvailability, NewsArticleView, NewsSummary, MySignups, PlayerAvailability, Prefs, RunnerCard, RunnerHqPerks, RunnerSummary, RunnerView, SettingsView, AddonsView, SharingView } from '@shared/schemas';
import { artPreviewFile, artThumbFile, mediumFile, plainFile, thumbFile, type UploadKind, webFile } from '@shared/images';
import { toast } from 'sonner';
import { LIVE_TOPICS } from '@shared/schemas';
import { liveConnected, putRecord, startSave } from '@/lib/live';
import { forgetSavedData, markOffline, markOnline, waitForLink } from '@/lib/offline';
import { reloadKeepingDrafts, useAllowNextNavigation } from '@/lib/unsaved';

/** Which build of the web app this page is running (the server puts it in the page). None in dev. */
const BUILD = document.querySelector<HTMLMetaElement>('meta[name="deadline-build"]')?.content;
let toldOutdated = false;

/** Whether the server has a newer build than this page. */
export const isOutdated = () => toldOutdated;

/** The server says a newer build is out: offer a reload, once. Changes from this page are refused until then. */
function checkBuild(res: Response) {
    const current = res.headers.get('X-Deadline-Build');
    if (!BUILD || !current || current === BUILD || toldOutdated) return;
    toldOutdated = true;
    toast('Deadline has been updated.', {
        description: "Reload to get the new version. Anything you've typed stays. Changes from this page won't save until you do.",
        duration: Infinity,
        action: { label: 'Reload', onClick: reloadKeepingDrafts },
    });
}

/** The server's answer when it says no, with its status: under 500 it would say the same again. */
export class ApiError extends Error {
    constructor(
        message: string,
        readonly status: number,
    ) {
        super(message);
    }
}

/** A save that couldn't go out because the board can't be reached. Chat messages queue on this (see outbox.ts). */
export class OfflineError extends Error {
    constructor() {
        super("no carrier: you're offline, so that didn't go through. Anything you typed is still here.");
    }
}

/**
 * JSON in and out. A FormData body is sent as a file upload.
 *
 * Reading works offline: the service worker answers with the copy saved last time (and the
 * link shows as down), and with nothing saved it waits for the link to come back, so the
 * page shows its loading line instead of "no such gig". Saves don't: they fail at once with
 * an OfflineError, and forms keep what was typed.
 */
export async function api<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
    const json = body !== undefined && !(body instanceof FormData);
    const headers: Record<string, string> = {};
    if (json) headers['Content-Type'] = 'application/json';
    if (BUILD) headers['X-Deadline-Build'] = BUILD;
    const reading = method === 'GET';
    if (!reading && !navigator.onLine) {
        markOffline();
        throw new OfflineError();
    }
    let res: Response;
    try {
        res = await fetch(path, {
            method,
            headers,
            body: json ? JSON.stringify(body) : (body as FormData | undefined),
        });
    } catch {
        markOffline();
        if (!reading) throw new OfflineError();
        // No service worker to answer (the first visit, or a browser without one)
        await waitForLink();
        return api<T>(path, method, body);
    }
    const offline = res.headers.get('X-Deadline-Offline');
    if (offline === 'missing') {
        markOffline();
        await waitForLink();
        return api<T>(path, method, body);
    }
    if (offline) markOffline();
    else {
        markOnline();
        // A saved answer names the build it came from, which says nothing about now
        checkBuild(res);
    }
    if (res.status === 204) return undefined as T;

    const data = await res.json().catch(() => null);
    if (!res.ok) {
        // Signed out (or the session ran out): what's saved on this device was theirs
        if (res.status === 401 && path === '/api/me' && !offline) await forgetSavedData();
        const message = Array.isArray(data?.message) ? data.message.join(', ') : (data?.message ?? res.statusText);
        throw new ApiError(message, res.status);
    }
    return data as T;
}

/**
 * The lists behind the channels, as query options, so the boot screen can load them before
 * the pages ask (lib/boot.ts) and the pages find them ready.
 */
export const queries = {
    me: { queryKey: ['me'], queryFn: () => api<Me>('/api/me') },
    gigs: { queryKey: ['gigs'], queryFn: () => api<GigView[]>('/api/gigs') },
    runners: { queryKey: ['runners'], queryFn: () => api<RunnerSummary[]>('/api/runners') },
    myRunners: { queryKey: ['runners', 'mine'], queryFn: () => api<RunnerCard[]>('/api/runners/mine') },
    fixers: { queryKey: ['fixers'], queryFn: () => api<FixerSummary[]>('/api/fixers') },
    crews: { queryKey: ['crews'], queryFn: () => api<CrewView[]>('/api/crews') },
    news: { queryKey: ['news'], queryFn: () => api<NewsSummary[]>('/api/news') },
    chats: (archived = false, closed = false) => ({
        queryKey: ['chats', archived ? 'archived' : 'live', closed ? 'closed' : 'open'],
        queryFn: () => api<ChatSummary[]>(`/api/chats?${archived ? 'archived=1&' : ''}${closed ? 'closed=1' : ''}`),
    }),
    /** One runner, gig or crew, by whatever the page's address names it (slug, ref or ID). Also for fetching ahead (lib/prefetch.ts). */
    runner: (id: string | undefined) => ({ queryKey: ['runners', id], queryFn: () => api<RunnerView>(`/api/runners/${id}`) }),
    gig: (id: string | undefined) => ({ queryKey: ['gigs', id], queryFn: () => api<GigView>(`/api/gigs/${id}`) }),
    crew: (id: string | undefined) => ({ queryKey: ['crews', id], queryFn: () => api<CrewView>(`/api/crews/${id}`) }),
};

export const useMe = () => useQuery({ ...queries.me, retry: false });

/** The signed in user. Only call inside the layout, which waits for it. */
export const useUser = () => useMe().data!;

/** Crews that were on a gig, for HQ IP at the debrief. Admins only. */
export const useGigCrews = (id: string) => useQuery({ queryKey: ['gigs', id, 'crews'], queryFn: () => api<GigCrew[]>(`/api/gigs/${id}/crews`) });
export const useGigs = () => useQuery(queries.gigs);
export const useGig = (id: string | undefined) => useQuery({ ...queries.gig(id), enabled: !!id });
/** How many live gigs the signed in player is on, and the limit. Under 'gigs' so it refreshes with them. */
export const useMySignups = () => useQuery({ queryKey: ['gigs', 'my-signups'], queryFn: () => api<MySignups>('/api/gigs/my-signups') });
export const useGigTypes = () => useQuery({ queryKey: ['gig-types'], queryFn: () => api<string[]>('/api/gigs/types') });

export const usePrefs = () => useQuery({ queryKey: ['prefs'], queryFn: () => api<Prefs>('/api/prefs') });
/** Roll with Quinn: set up on the board, and on for them. Every place that rolls asks. */
export const useDice = () => useQuery({ queryKey: ['dice'], queryFn: () => api<DiceStatus>('/api/dice'), staleTime: 10 * 60_000 });
/** Whether the board rolls for them through Quinn */
export const useQuinnOn = () => !!useDice().data?.on;
/** Their Dox Box side of Roll with Quinn, for the Me page. Null when Dox Box can't say. */
export const useDiceAccount = (enabled: boolean) => useQuery({ queryKey: ['dice', 'account'], queryFn: () => api<DiceAccount | null>('/api/dice/account'), enabled });
export const useMyAvailability = () => useQuery({ queryKey: ['availability', 'mine'], queryFn: () => api<MyAvailability>('/api/availability/mine') });
/** Everyone's week, for the heatmap. Admins only. */
export const useAvailability = (enabled: boolean) => useQuery({ queryKey: ['availability'], queryFn: () => api<PlayerAvailability[]>('/api/availability'), enabled });

/** Crew invites waiting on the signed in player's runners. */
export const useCrewInvites = () => useQuery({ queryKey: ['crews', 'invites'], queryFn: () => api<CrewInvite[]>('/api/crews/invites') });
export const useCrews = () => useQuery(queries.crews);
export const useCrew = (id: string | undefined) => useQuery({ ...queries.crew(id), enabled: !!id });
/** A crew's HQ: Improvements, rent, accommodation, vehicles. Only its players (and admins) can see it. */
export const useCrewHq = (crewId: string, enabled = true) => useQuery({ queryKey: ['crews', crewId, 'hq'], queryFn: () => api<CrewHqView>(`/api/crews/${crewId}/hq`), retry: false, enabled });
/** A crew's projects. Only its players (and admins) can see them. */
export const useCrewPlans = (crewId: string, enabled = true) => useQuery({ queryKey: ['crews', crewId, 'projects'], queryFn: () => api<PlansView>(`/api/crews/${crewId}/projects`), retry: false, enabled });
/** A crew's NET Architectures. Only its players (and admins) can see them. */
export const useCrewNets = (crewId: string, enabled = true) => useQuery({ queryKey: ['crews', crewId, 'net'], queryFn: () => api<NetListed[]>(`/api/crews/${crewId}/net`), retry: false, enabled });
/** A crew's Achievements: anyone signed in sees them (the row on its page). */
export const useCrewAchievements = (crewId: string | undefined) => useQuery({ queryKey: ['crews', crewId, 'achievements'], queryFn: () => api<CrewAchievementsView>(`/api/crews/${crewId}/achievements`), enabled: !!crewId });
export const netKey = (crewId: string, netId: string) => ['crews', crewId, 'net', netId];
/** A player's own NET Architectures, and ones shared with a view-only link. */
export const useMyNets = () => useQuery({ queryKey: ['net-designs'], queryFn: () => api<NetSummary[]>('/api/net') });
export const ownNetKey = (netId: string) => ['net-designs', netId];
export const useOwnNet = (netId: string | undefined) => useQuery({ queryKey: ownNetKey(netId ?? ''), queryFn: () => api<NetView>(`/api/net/${netId}`), retry: false, enabled: !!netId });
export const useSharedNet = (token: string | undefined) =>
    useQuery({ queryKey: ['net-designs', 'shared', token], queryFn: () => api<NetView>(`/api/net/shared/${token}`), retry: false, enabled: !!token });
export const useNet = (crewId: string | undefined, netId: string | undefined) =>
    useQuery({ queryKey: netKey(crewId ?? '', netId ?? ''), queryFn: () => api<NetView>(`/api/crews/${crewId}/net/${netId}`), retry: false, enabled: !!crewId && !!netId });
/** The bedrooms a runner lets in their place, and the one they live in or are offered at someone else's. Their player and admins. */
/** A runner's subscriptions, on the month start's bill. Their player and admins. */
export const useSubscriptions = (runnerId: string | undefined) => useQuery({ queryKey: ['runners', runnerId, 'subscriptions'], queryFn: () => api<SubscriptionsView>(`/api/runners/${runnerId}/subscriptions`), enabled: !!runnerId, retry: false });
export const useSharing = (runnerId: string | undefined, enabled = true) =>
    useQuery({ queryKey: ['runners', runnerId, 'sharing'], queryFn: () => api<SharingView>(`/api/runners/${runnerId}/sharing`), retry: false, enabled: enabled && !!runnerId });
/** What a runner gets from their crews' HQs, and accommodation they could claim. Their player and admins. */
export const useRunnerHq = (runnerId: string | undefined, enabled = true) =>
    useQuery({ queryKey: ['runners', runnerId, 'hq'], queryFn: () => api<RunnerHqPerks>(`/api/runners/${runnerId}/hq`), retry: false, enabled: enabled && !!runnerId });
/** The add-on books (the table's homebrew) an admin has turned on. Refreshes with the settings topic. */
export const useAddons = (enabled = true) => useQuery({ queryKey: ['settings', 'addons'], queryFn: () => api<AddonsView>('/api/settings/addons'), enabled, staleTime: 5 * 60_000 });

export const useSettings = (enabled = true) =>
    useQuery({ queryKey: ['settings'], queryFn: () => api<SettingsView>('/api/settings'), enabled });
export const useLibrary = () => useQuery({ queryKey: ['library'], queryFn: () => api<LibraryView>('/api/library') });

export const useRunners = () => useQuery(queries.runners);
export const useMyRunners = () => useQuery(queries.myRunners);
export const useRunner = (id: string | undefined) => useQuery({ ...queries.runner(id), enabled: !!id });
export const useFixers = () => useQuery(queries.fixers);
export const useRoles = () => useQuery({ queryKey: ['roles'], queryFn: () => api<string[]>('/api/roles') });
/** Everyone who can be given a runner. Admins only. */
export const usePlayers = (enabled: boolean) => useQuery({ queryKey: ['players'], queryFn: () => api<Member[]>('/api/players'), enabled });

// Chats. Under 'chats' so a chat event refreshes them all; a chat's messages are kept apart
// (see live.ts), since new ones arrive with the event.
export const useChats = (archived = false, closed = false) => useQuery(queries.chats(archived, closed));
export const useChat = (id: string | undefined) => useQuery({ queryKey: ['chats', id], queryFn: () => api<ChatSummary>(`/api/chats/${id}`), enabled: !!id, retry: false });
/** Admins: every chat, players' own included. Polled, since admins don't get live updates for chats that aren't theirs. */
export const useAllChats = (archived = false) =>
    useQuery({ queryKey: ['chats', 'everything', archived ? 'archived' : 'live'], queryFn: () => api<ChatSummary[]>(`/api/chats/everything${archived ? '?archived=1' : ''}`), refetchInterval: 30_000 });
export const useNotifyingChats = () => useQuery({ queryKey: ['chats', 'notifying'], queryFn: () => api<ChatSummary[]>('/api/chats/notifying') });
/** `poll`: refetch every so often, for a chat an admin only reads from All chats (no live updates for those). */
export const useChatMessages = (id: string, poll = false) =>
    useInfiniteQuery({
        queryKey: ['chat-messages', id],
        queryFn: ({ pageParam }) => api<ChatMessagePage>(`/api/chats/${id}/messages${pageParam ? `?before=${pageParam}` : ''}`),
        initialPageParam: null as string | null,
        getNextPageParam: (last) => last.before,
        // New messages arrive over the live connection
        staleTime: Infinity,
        refetchInterval: poll ? 10_000 : false,
    });
/** The Discord server's emoji and stickers, for the composer. */
/** The GIF keyboard: trending with no words, or a search of 3 characters or more, a page at a time. */
export const useGifSearch = (q: string, enabled: boolean) =>
    useInfiniteQuery({
        queryKey: ['gifs', q],
        queryFn: ({ pageParam }) => api<GifResults>(`/api/gifs?${new URLSearchParams({ q, offset: String(pageParam) })}`),
        initialPageParam: 0,
        getNextPageParam: (last) => last.next ?? undefined,
        enabled,
        staleTime: 5 * 60_000,
        retry: false,
    });
export const useChatExpressions = () => useQuery({ queryKey: ['chat-expressions'], queryFn: () => api<ChatExpressions>('/api/chats/expressions'), staleTime: 10 * 60_000 });
/** The card for a link to a runner, fixer, crew or gig in a message. Null for anything else. */
export const useChatCard = (path: string) =>
    useQuery({ queryKey: ['chat-card', path], queryFn: () => api<ChatLinkCard | null>(`/api/chats/card?path=${encodeURIComponent(path)}`), staleTime: 5 * 60_000 });
/** Who you can start chats as, or message. Under 'runners' so it follows changes to them. */
export const useChatCharacters = (side: 'as' | 'to') => useQuery({ queryKey: ['runners', 'chat', side], queryFn: () => api<ChatRunner[]>(`/api/chats/characters?side=${side}`) });

// Banking. Under 'bank', which the server tells the account holders' pages to refresh.
/** A runner's accounts, invites and crew funds. Their player and admins. */
export const useRunnerBank = (runnerId: string | undefined, enabled = true) =>
    useQuery({ queryKey: ['bank', runnerId], queryFn: () => api<RunnerBankView>(`/api/bank/runners/${runnerId}`), retry: false, enabled: enabled && !!runnerId });
/** A page of a runner's bank history; `params` is the query string (see bankHistoryQuery). Keeps the last page up while the next loads. */
export const useBankHistory = (runnerId: string, params: string) =>
    useQuery({ queryKey: ['bank', runnerId, 'history', params], queryFn: () => api<BankHistoryView>(`/api/bank/runners/${runnerId}/history?${params}`), placeholderData: keepPreviousData });
/** The signed in player's runners' open accounts, for picking where money comes from. */
export const useBankChoices = (enabled = true) => useQuery({ queryKey: ['bank', 'choices'], queryFn: () => api<BankAccountChoice[]>('/api/bank/choices'), enabled });
/** A runner's loans, either side, and the accounts they could borrow from. Their player and admins. */
export const useRunnerLoans = (runnerId: string | undefined) => useQuery({ queryKey: ['bank', runnerId, 'loans'], queryFn: () => api<RunnerLoansView>(`/api/bank/runners/${runnerId}/loans`), enabled: !!runnerId });
/** Who a Fixer buys for, and the Fixers who'd buy for a runner. Their player and admins. */
export const useFixerBuying = (runnerId: string | undefined, enabled = true) => useQuery({ queryKey: ['bank', runnerId, 'buying'], queryFn: () => api<FixerBuyingView>(`/api/bank/runners/${runnerId}/buying`), enabled: enabled && !!runnerId });
/** A runner's will, with what it would share out now. Their player and admins. */
export const useRunnerWill = (runnerId: string | undefined, enabled = true) => useQuery({ queryKey: ['bank', runnerId, 'will'], queryFn: () => api<WillView>(`/api/bank/runners/${runnerId}/will`), enabled: enabled && !!runnerId });
/** Admins: money sent to an NPC fixer. */
/** An earlier month of a runner's downtime, when one is picked. Their player and admins. */
/** Every change to a runner's Humanity, newest first. Under the runner, so it follows changes to it. */
export const useHumanityHistory = (runnerId: string) =>
    useQuery({ queryKey: ['runners', runnerId, 'humanity'], queryFn: () => api<HumanityView['entries']>(`/api/runners/${runnerId}/humanity/history`) });
export const useDowntimeMonth = (runnerId: string, month: string | null) =>
    useQuery({ queryKey: ['runners', runnerId, 'downtime', month], queryFn: () => api<DowntimeMonthView>(`/api/runners/${runnerId}/downtime/months/${month}`), enabled: !!month });

export const useFixerTakings = (runnerId: string | undefined, enabled: boolean) =>
    useQuery({ queryKey: ['bank', 'takings', runnerId], queryFn: () => api<FixerTakings>(`/api/bank/fixers/${runnerId}/takings`), enabled: enabled && !!runnerId });

// Night City Today. Players get published articles; admins drafts too.
export const useNews = () => useQuery(queries.news);
export const useNewsArticle = (id: string | undefined) =>
    useQuery({ queryKey: ['news', id], queryFn: () => api<NewsArticleView>(`/api/news/${id}`), enabled: !!id, retry: false });

/** `library` adds it to the picture library (admins). `avatar` makes a square runner picture, `art` a runner's full art. */
export interface UploadOptions {
    library?: boolean;
    regionId?: string | null;
    kind?: UploadKind;
}

/** Uploads a picture and returns its ID. Use UploadButton rather than calling this. */
export async function uploadImage(file: File, opts: UploadOptions = {}): Promise<string> {
    const form = new FormData();
    form.append('file', file);
    if (opts.library) form.append('library', 'true');
    if (opts.regionId) form.append('regionId', String(opts.regionId));
    if (opts.kind) form.append('kind', opts.kind);
    return (await api<{ id: string }>('/api/library/images', 'POST', form)).id;
}

/** The framed picture for the web (frame to the edge), or the plain one. Discord gets a padded copy. */
/**
 * Where pictures live: the S3 bucket (linked directly), or this server in local dev. Set once
 * before the app starts, from the page or /api/config (see main.tsx).
 */
let imageBase = '/';
export async function loadConfig() {
    // The server puts it in the page (src/main.ts), so there's nothing to wait for; dev asks
    const inPage = document.querySelector<HTMLMetaElement>('meta[name="deadline-image-base"]')?.content;
    if (inPage) {
        imageBase = inPage;
        return;
    }
    const res = await fetch('/api/config').catch(() => null);
    if (res?.ok) imageBase = ((await res.json()) as { imageBase: string }).imageBase;
}
const stored = (key: string) => `${imageBase}${key}`;

export const imageUrl = (id: string) => stored(webFile(id));
export const plainImageUrl = (id: string) => stored(plainFile(id));
/** Small copies: thumb for pickers, grids and avatars, medium for gig cards. */
export const thumbUrl = (id: string) => stored(thumbFile(id));
export const mediumUrl = (id: string) => stored(mediumFile(id));
/** A gallery picture at full size, on their profile, and in the row to pick from. */
export const artUrl = plainImageUrl;
export const artPreviewUrl = (id: string) => stored(artPreviewFile(id));
export const artThumbUrl = (id: string) => stored(artThumbFile(id));

/**
 * Queries the live connection keeps fresh: it says what a save changed (for everyone, the one
 * who saved included), so a save needn't refetch them itself. Chat messages arrive over it.
 */
const KEPT_LIVE = new Set<unknown>([...LIVE_TOPICS, 'chat-messages', 'gifs', 'chat-expressions']);

/**
 * After a save: what the live connection doesn't cover (your settings, bank pages, chats,
 * NET designs...) refreshes now, if a page shows it; the rest when the server says what
 * changed, which it does as the save is answered. With the connection down, everything.
 * Fetches already under way carry on rather than start over.
 */
export function refreshAfterSave(queryClient: QueryClient) {
    if (!liveConnected()) void queryClient.invalidateQueries(undefined, { cancelRefetch: false });
    else void queryClient.invalidateQueries({ predicate: (query) => !KEPT_LIVE.has(query.queryKey[0]) }, { cancelRefetch: false });
}

export interface ActionOptions {
    /** More to refresh now, under keys the live connection covers, for a save it doesn't hear about. */
    invalidate?: QueryKey[];
    /** The save answers with the whole runner, gig or crew: it goes straight onto the page, with nothing to fetch. */
    put?: 'runners' | 'gigs' | 'crews';
}

/**
 * A change sent to the server. Every one says what happened, as a notification from the
 * board that stays up across pages and fades after a few seconds. `message` is that line (or
 * made from the result), `then` is anything to do after, like going to the new page.
 * Errors show as notifications too. What it changed refreshes when it lands (refreshAfterSave).
 */
export function useAction<A = void, R = unknown>(fn: (arg: A) => Promise<R>, message: string | ((result: R) => string), then?: (result: R) => void, options: ActionOptions = {}) {
    const queryClient = useQueryClient();
    const allowNavigation = useAllowNextNavigation();
    return useMutation({
        mutationFn: fn,
        // Live word on changes waits for the answer, so nothing is fetched before the save is in
        onMutate: () => ({ done: startSave() }),
        onSettled: (_result, _err, _arg, context) => context?.done(),
        onSuccess: (result) => {
            if (options.put && result && typeof result === 'object' && 'id' in result) putRecord(queryClient, options.put, result as { id: string });
            for (const queryKey of options.invalidate ?? []) void queryClient.invalidateQueries({ queryKey }, { cancelRefetch: false });
            refreshAfterSave(queryClient);
            toast.success(typeof message === 'function' ? message(result) : message);
            // What it saved is saved, so the page it moves on to isn't blocked
            allowNavigation?.();
            then?.(result);
        },
        onError: (err) => toast.error(err.message),
    });
}
