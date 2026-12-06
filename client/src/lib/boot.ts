import type { QueryClient } from '@tanstack/react-query';
import { type ChatSummary, type GigView, isLive, type NewsSummary } from '@shared/schemas';
import { queries } from '@/lib/api';
import { countNew } from '@/lib/seen';
import { linkUp } from '@/lib/offline';

/** What the boot screen (assets/boot.js) listens for. Missing when it was skipped. */
interface BootScreen {
    /** The app is running (the short version, later in a session, goes soon after). Missing from an old boot.js. */
    started?(): void;
    auth(name: string | null): void;
    progress(done: number, total: number): void;
    /** A line of its own: `warn` in red (the default), `info` in cyan. */
    note(text: string, tone?: 'warn' | 'info'): void;
    ready(): void;
}

const screen = () => (window as { __deadlineBoot?: BootScreen }).__deadlineBoot;

/** 'offline' after `ms` if the link is down by then; never otherwise. */
const offlineAfter = (ms: number) => new Promise<'offline'>((resolve) => setTimeout(() => !linkUp() && resolve('offline'), ms));

/** What's waiting: new contracts and stories since this device last showed them, and unread messages. */
function report(queryClient: QueryClient, userId: string): string {
    const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
    const gigs = queryClient.getQueryData<GigView[]>(queries.gigs.queryKey) ?? [];
    const news = queryClient.getQueryData<NewsSummary[]>(queries.news.queryKey) ?? [];
    const chats = queryClient.getQueryData<ChatSummary[]>(queries.chats().queryKey) ?? [];
    const newGigs = countNew(userId, 'gigs', gigs.filter((g) => isLive(g.status)).map((g) => g.id));
    const newStories = countNew(userId, 'news', news.filter((a) => a.published).map((a) => a.id));
    const unread = chats.reduce((n, c) => n + c.unread, 0);
    const parts = [newGigs && plural(newGigs, 'NEW CONTRACT', 'NEW CONTRACTS'), newStories && plural(newStories, 'NEW STORY', 'NEW STORIES'), unread && `${unread} UNREAD`].filter(Boolean);
    return parts.length ? parts.join(' // ') : 'NO NEW TRAFFIC';
}

const within = <T>(promise: Promise<T>, ms: number) => Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);

/**
 * While the boot screen is up: who's signed in and the fonts (so nothing jumps when the
 * screen goes), which is all it waits for. Every channel's list loads alongside, so the next
 * few pages open with their data there, and the screen shows them syncing while it's up,
 * but doesn't wait for them. The app renders behind the screen meanwhile.
 */
export async function warmUp(queryClient: QueryClient) {
    const boot = screen();
    boot?.started?.();
    if (!linkUp()) boot?.note('LINK DOWN // LOCAL CACHE');
    // Offline with nothing saved, this waits for the link: the screen doesn't
    const asking = queryClient.fetchQuery({ ...queries.me, staleTime: 10_000 }).catch(() => null);
    const me = await Promise.race([asking, offlineAfter(3000)]);
    if (me === 'offline') {
        boot?.ready();
        return;
    }
    boot?.auth(me?.name ?? null);

    if (me && !me.needsSetup) {
        const lists = [queries.gigs, queries.myRunners, queries.runners, queries.fixers, queries.crews, queries.news, queries.chats()];
        let done = 0;
        boot?.progress(0, lists.length);
        // Not waited for: the screen says what's waiting if they're in while it's still up
        void Promise.allSettled(
            lists.map((q) =>
                queryClient.prefetchQuery(q as Parameters<QueryClient['prefetchQuery']>[0]).then(() => {
                    done += 1;
                    boot?.progress(done, lists.length);
                }),
            ),
        ).then(() => boot?.note(report(queryClient, me.id), 'info'));
    }
    await within(document.fonts.ready, 800);
    boot?.ready();

    // The rules text is big: fetched (or read from the saved copy) and parsed now, so the
    // first reference page opens at once
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 2000));
    if (me) idle(() => void import('@/pages/reference').catch(() => undefined));
}
