import { useMemo } from 'react';
import { ADDONS, BOOKS, type BookId, hiddenAddons } from '@shared/compendium/books';
import { useAddons } from './api';

// Add-on books: the table's homebrew, shown everywhere books are (the compendium, the quick
// reference, the name boxes' suggestions) once an admin turns one on in Settings.

/** The add-on books that are off, so hidden. All of them until the board says, so nothing flashes up. */
export function useHiddenBooks(): ReadonlySet<BookId> {
    const { data } = useAddons(ADDONS.length > 0);
    const enabled = data?.enabled;
    return useMemo(() => hiddenAddons(enabled ?? []), [enabled]);
}

/** Their tags, as the quick reference marks what comes from them ({pill|tag}) */
export function useHiddenTags(): ReadonlySet<string> {
    const hidden = useHiddenBooks();
    return useMemo(() => new Set([...hidden].map((id) => BOOKS[id].tag)), [hidden]);
}
