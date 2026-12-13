import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Entry, KindInfo } from '@shared/compendium';
import { homebrewEntry, type HomebrewKind, type HomebrewVersion, type HomebrewView } from '@shared/compendium/homebrew';
import { api } from '@/lib/api';

// Compendium entries players made. The compendium itself is passed in by what uses it (its page
// loads it), since the name boxes and the admin tabs need these without all of that.

/** What's in the compendium, what they've made, and for admins what's waiting. Refreshes with the compendium topic. */
export const useHomebrew = () => useQuery({ queryKey: ['compendium'], queryFn: () => api<HomebrewView>('/api/compendium'), staleTime: 5 * 60_000 });

/** What the page needs of one beside what it says: whose it is, and its picture. No `id` for one that's still being written. */
export interface Homebrew {
    id?: string;
    by: string;
    byId: string;
    imageId: string | null;
}
const marks = new WeakMap<Entry, Homebrew>();

/** Whose entry it is, if a player made it */
export const homebrewOf = (e: Entry): Homebrew | undefined => marks.get(e);

/** One as a compendium entry, for the tables and the entry view */
export function asEntry(of: { id?: string; kind: HomebrewKind; slug: string; by: string; byId: string }, { data, imageId }: HomebrewVersion): Entry {
    const entry = homebrewEntry({ kind: of.kind, slug: of.slug, data });
    marks.set(entry, { id: of.id, by: of.by, byId: of.byId, imageId });
    return entry;
}

/** The compendium's tables with players' approved entries in them */
export function withHomebrew(kinds: KindInfo[], live: HomebrewView['live'] | undefined): KindInfo[] {
    if (!live?.length) return kinds;
    return kinds.map((k) => {
        const own = live.filter((e) => e.kind === k.kind);
        return own.length ? { ...k, entries: [...k.entries, ...own.map((e) => asEntry(e, e))] } : k;
    });
}

export function useWithHomebrew(kinds: KindInfo[]): KindInfo[] {
    const live = useHomebrew().data?.live;
    return useMemo(() => withHomebrew(kinds, live), [kinds, live]);
}
