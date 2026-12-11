import { BOOKS, CHECK_WITH_GM, checkWithGm, compendiumUrl, type Entry, inPlay, KIND_BY_ID, type Kind, priceLines } from '@shared/compendium';
import type { RefBlock, RefTable } from './types';

// Item tables for the quick reference, built from the compendium so both always agree.

type Of<K extends Kind> = Extract<Entry, { kind: K }>;

export interface ItemTableOptions<K extends Kind> {
    /** Which entries: by default every entry of the kind from a book the campaign uses */
    filter?: (e: Of<K>) => boolean;
    /** The kind's columns to show, by label (default all of them) */
    columns?: string[];
    /** Show the description too (default true) */
    text?: boolean;
    /** Show the price (default true) */
    cost?: boolean;
    /** Order (default: as listed in the data) */
    sort?: (a: Of<K>, b: Of<K>) => number;
    /** Include entries from books the campaign doesn't use */
    allBooks?: boolean;
    /** The first column's heading (default Name) and the description's (default Notes) */
    nameHead?: string;
    textHead?: string;
}

/** The book tag after a name, unless it's Core */
const bookTag = (e: Entry) => {
    const b = e.sources[0]?.book;
    return b && b !== 'core' ? ` {pill|${BOOKS[b].tag}}` : '';
};

/** "[Name](/compendium/kind/id) {pill|Exotic} {pill|BC}", and {warn|Check with GM} on Solo of Fortune's */
export const itemName = (e: Entry) => {
    const book = bookTag(e);
    // A tag that only repeats the book's isn't shown twice
    const tags = (e.tags ?? []).filter((t) => ` {pill|${t}}` !== book);
    const gm = checkWithGm(e) ? ` {warn|${CHECK_WITH_GM}}` : '';
    return `[${e.name}](${compendiumUrl(e.kind, e.id)})${tags.map((t) => ` {pill|${t}}`).join('')}${book}${gm}`;
};

/** The entries of a kind, as a quick reference table. Each name links to its compendium entry. */
export function itemTable<K extends Kind>(kind: K, opts: ItemTableOptions<K> = {}): RefTable {
    const info = KIND_BY_ID[kind];
    let entries = (info.entries as Of<K>[]).filter((e) => (opts.allBooks || inPlay(e)) && (!opts.filter || opts.filter(e)));
    if (opts.sort) entries = [...entries].sort(opts.sort);
    const cols = opts.columns ? info.columns.filter((c) => opts.columns!.includes(c.label)) : info.columns;
    const showCost = opts.cost !== false;
    const showText = opts.text !== false;
    const head = [opts.nameHead ?? 'Name', ...cols.map((c) => c.label), ...(showCost ? ['Cost'] : []), ...(showText ? [opts.textHead ?? 'Notes'] : [])];
    const rows = entries.map((e) => [
        itemName(e),
        ...cols.map((c) => {
            const v = c.value(e);
            return v == null || v === '' ? '–' : String(v);
        }),
        ...(showCost ? [priceLines(e).join('\n') || '–'] : []),
        ...(showText ? [e.text] : []),
    ]);
    const num = cols.flatMap((c, i) => (c.num ? [i + 1] : []));
    return { head, rows, num };
}

/** The same, as a block */
export const itemBlock = <K extends Kind>(kind: K, opts?: ItemTableOptions<K>): RefBlock => ({ table: itemTable(kind, opts) });
