import type { GigView, OldGigs } from '@shared/schemas';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useDeferredValue } from 'react';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { api } from '@/lib/api';

/**
 * The board's list (/api/gigs) carries every unfinished gig but only the newest OLD_GIGS_PAGE
 * finished ones. These fetch the rest: older pages for the Old gigs tab, and a search for the
 * pickers and command palette. Under ['gigs'], so live updates refresh them with the board.
 */

/** Finished gigs older than `oldest` (the oldest the board has), a page at a time, once `on`. */
export function useOlderGigs(oldest: string | undefined, on: boolean) {
    const query = useInfiniteQuery({
        queryKey: ['gigs', 'old', oldest],
        queryFn: ({ pageParam }) => api<OldGigs>(`/api/gigs/old?before=${encodeURIComponent(pageParam)}`),
        initialPageParam: oldest ?? '',
        getNextPageParam: (last) => (last.more ? last.gigs.at(-1)?.id : undefined),
        enabled: on && !!oldest,
        // When a gig finishes the board's oldest changes; keep showing these until the new ones are in
        placeholderData: keepPreviousData,
    });
    const gigs: GigView[] = query.data?.pages.flatMap((p) => p.gigs) ?? [];
    return { gigs, more: query.hasNextPage, loading: query.isFetching, next: () => query.fetchNextPage() };
}

const NONE: GigView[] = [];

/** Finished gigs matching what's typed, from MIN_SEARCH characters, for finding ones the board's list no longer has. */
export function useOldGigSearch(typed: string, on = true) {
    const q = useDeferredValue(typed.trim());
    const query = useQuery({
        queryKey: ['gigs', 'old', 'search', q],
        queryFn: () => api<OldGigs>(`/api/gigs/old?q=${encodeURIComponent(q)}`),
        enabled: on && q.length >= MIN_SEARCH,
        placeholderData: keepPreviousData,
    });
    return (q.length >= MIN_SEARCH && query.data?.gigs) || NONE;
}

/** The board's gigs and older finished ones found, without the same gig twice. */
export const withOlder = (gigs: GigView[] | undefined, older: GigView[]) => {
    const have = new Set((gigs ?? []).map((g) => g.id));
    return [...(gigs ?? []), ...older.filter((g) => !have.has(g.id))];
};
