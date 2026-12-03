import type { QueryClient } from '@tanstack/react-query';
import { queries } from '@/lib/api';
import { linkUp } from '@/lib/offline';

/** What the boot screen (assets/boot.js) listens for. Missing when it was skipped. */
interface BootScreen {
    auth(name: string | null): void;
    progress(done: number, total: number): void;
    note(text: string): void;
    ready(): void;
}

const screen = () => (window as { __deadlineBoot?: BootScreen }).__deadlineBoot;

/** 'offline' after `ms` if the link is down by then; never otherwise. */
const offlineAfter = (ms: number) => new Promise<'offline'>((resolve) => setTimeout(() => !linkUp() && resolve('offline'), ms));

const within = <T>(promise: Promise<T>, ms: number) => Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);

/**
 * While the boot screen is up: who's signed in, then every channel's list, so the first
 * page and the next few open with their data already there. The fonts too, so nothing
 * jumps when the screen goes. Tells the screen as it goes, and when it's ready.
 * The app renders behind the screen meanwhile, so the page's own data loads as well.
 */
export async function warmUp(queryClient: QueryClient) {
    const boot = screen();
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
        await within(
            Promise.allSettled(
                lists.map((q) =>
                    queryClient.prefetchQuery(q as Parameters<QueryClient['prefetchQuery']>[0]).then(() => {
                        done += 1;
                        boot?.progress(done, lists.length);
                    }),
                ),
            ),
            linkUp() ? 5000 : 1500,
        );
    }
    await within(document.fonts.ready, 1500);
    boot?.ready();

    // The rules text is big: fetched (or read from the saved copy) and parsed now, so the
    // first reference page opens at once
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 2000));
    if (me) idle(() => void import('@/pages/reference').catch(() => undefined));
}
