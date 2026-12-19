import type { Entry } from '@shared/compendium';
import { homebrewEntry } from '@shared/compendium/homebrew';
import { useEffect, useMemo, useState } from 'react';
import { useHiddenBooks } from '@/lib/addons';
import { useHomebrew } from '@/lib/homebrew';

/** A compendium entry to pick, with the price it fills in */
export interface PickedEntry {
    entry: Entry;
    price: number;
}

/** An entry's place, "gear/fire-safe", as the board keeps it */
export const pathOf = (e: Entry) => `${e.kind}/${e.id}`;

/**
 * The compendium's entries that pass `test`, from the books in play and players' approved own,
 * or null while the compendium loads (it's loaded on demand). `test` should be stable (module level).
 */
export function useEntriesWhere(test: (e: Entry) => boolean): PickedEntry[] | null {
    const [book, setBook] = useState<PickedEntry[] | null>(null);
    const hidden = useHiddenBooks();
    const live = useHomebrew().data?.live;
    useEffect(() => {
        let on = true;
        void import('@shared/compendium').then(({ ALL_ENTRIES, PRICE_CATEGORIES }) => {
            if (on) setBook(ALL_ENTRIES.filter(test).map((entry) => ({ entry, price: entry.cost ?? (entry.price ? PRICE_CATEGORIES[entry.price] : 0) })));
        });
        return () => {
            on = false;
        };
    }, [test]);
    return useMemo(() => {
        if (!book) return null;
        const own = (live ?? []).map(homebrewEntry).filter(test).map((entry) => ({ entry, price: entry.cost ?? 0 }));
        return [...book.filter((g) => !g.entry.sources.every((s) => hidden.has(s.book))), ...own];
    }, [book, hidden, live, test]);
}
