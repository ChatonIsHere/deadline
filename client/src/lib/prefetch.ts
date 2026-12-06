import type { QueryClient } from '@tanstack/react-query';
import { queries } from '@/lib/api';
import { type Pages, preloadPage } from '@/lib/pages';

/** The pages a card can link to: the page's file, and the runner, gig or crew it shows. */
const ROUTES: { match: RegExp; page: keyof Pages; query?: (id: string) => { queryKey: unknown[]; queryFn: () => Promise<unknown> } }[] = [
    { match: /^\/runners\/([^/?#]+)$/, page: 'runner', query: queries.runner },
    { match: /^\/fixers\/([^/?#]+)$/, page: 'fixer', query: queries.runner },
    { match: /^\/gigs\/([^/?#]+)$/, page: 'gig', query: queries.gig },
    { match: /^\/crews\/([^/?#]+)$/, page: 'crew', query: queries.crew },
    { match: /^\/net\/([^/?#]+)$/, page: 'net' },
];
const RESERVED = new Set(['new']);

/**
 * Starts loading what a link opens (its page's file, and the runner, gig or crew it shows) so
 * it's there, or nearly, by the time it's clicked. Nothing is fetched that's still fresh.
 * `seed`: what the card already has of it (a gig from the list), shown at once while the rest comes.
 */
export function prefetchPath(queryClient: QueryClient, to: string, seed?: unknown) {
    for (const route of ROUTES) {
        const id = route.match.exec(to)?.[1];
        if (!id || RESERVED.has(id)) continue;
        preloadPage(route.page);
        if (!route.query) return;
        const query = route.query(decodeURIComponent(id));
        // Older than anything, so it's still fetched
        if (seed !== undefined && queryClient.getQueryData(query.queryKey) === undefined) queryClient.setQueryData(query.queryKey, seed, { updatedAt: 0 });
        void queryClient.prefetchQuery(query);
        return;
    }
}

/** How long a pointer rests on a card before it's taken as heading there, so sweeping across a grid doesn't fetch it all. */
const HOVER_MS = 90;

/** Handlers for a link that fetch ahead: on a resting pointer, focus, or a press (a tap on a phone). */
export function prefetchHandlers(queryClient: QueryClient, to: string, seed?: unknown) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => {
        clearTimeout(timer);
        prefetchPath(queryClient, to, seed);
    };
    return {
        onPointerEnter: (e: React.PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            clearTimeout(timer);
            timer = setTimeout(go, HOVER_MS);
        },
        onPointerLeave: () => clearTimeout(timer),
        onPointerDown: go,
        onFocus: go,
    };
}
