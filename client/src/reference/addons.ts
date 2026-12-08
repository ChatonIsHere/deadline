import { useMemo } from 'react';
import { BOOKS, type BookId } from '@shared/compendium/books';
import { useHiddenTags } from '@/lib/addons';
import { REFERENCE_BY_GROUP, REFERENCE_PAGES } from './index';
import { pageAddon } from './list';
import type { RefBlock, RefCard, RefPage, RefSection, RefText } from './types';

// The quick reference without the add-on books an admin has turned off. Anything an add-on adds
// carries its tag ({pill|<its tag>}): a section, subheading or card titled with it, a table row,
// list item or paragraph holding it. A page can belong to one whole (`addon` in list.ts).

const TAG = /\{\w+\|([^}]+)\}/g;
const hides = (hidden: ReadonlySet<string>, ...texts: RefText[]) => texts.some((t) => t.includes('{') && [...t.matchAll(TAG)].some((m) => hidden.has(m[1])));

function stripCard(c: RefCard, hidden: ReadonlySet<string>): RefCard | null {
    if (hides(hidden, c.title)) return null;
    const blocks = stripBlocks(c.blocks, hidden);
    return blocks.length ? { ...c, blocks } : null;
}

function stripBlock(b: RefBlock, hidden: ReadonlySet<string>): RefBlock | null {
    if ('table' in b) {
        const rows = b.table.rows.filter((r) => !hides(hidden, ...r));
        return rows.length ? (rows.length === b.table.rows.length ? b : { table: { ...b.table, rows } }) : null;
    }
    if ('cards' in b) {
        const cards = b.cards.flatMap((c) => stripCard(c, hidden) ?? []);
        return cards.length ? { cards } : null;
    }
    if ('list' in b) {
        const list = b.list.filter((t) => !hides(hidden, t));
        return list.length ? { ...b, list } : null;
    }
    if ('steps' in b) {
        const steps = b.steps.filter((t) => !hides(hidden, t));
        return steps.length ? { steps } : null;
    }
    if ('p' in b) return hides(hidden, b.p) ? null : b;
    if ('callout' in b) return hides(hidden, b.callout) ? null : b;
    return b;
}

/** Blocks without the hidden add-ons'. A subheading with an add-on's tag takes everything under it. */
function stripBlocks(blocks: RefBlock[], hidden: ReadonlySet<string>): RefBlock[] {
    const out: RefBlock[] = [];
    let skipping = false;
    for (const b of blocks) {
        if ('h3' in b) skipping = hides(hidden, b.h3);
        if (skipping) continue;
        const kept = stripBlock(b, hidden);
        if (kept) out.push(kept);
    }
    // A subheading left with nothing under it goes too
    return out.filter((b, i) => !('h3' in b) || (i + 1 < out.length && !('h3' in out[i + 1])));
}

function stripSection(s: RefSection, hidden: ReadonlySet<string>): RefSection | null {
    if (hides(hidden, s.title)) return null;
    const blocks = stripBlocks(s.blocks, hidden);
    return blocks.length ? (blocks.length === s.blocks.length && blocks.every((b, i) => b === s.blocks[i]) ? s : { ...s, blocks }) : null;
}

/** The pages without what the hidden add-ons (by tag) add. A page left empty, or an add-on's own, goes. */
export function withoutAddons(pages: RefPage[], hidden: ReadonlySet<string>): RefPage[] {
    if (!hidden.size) return pages;
    const hiddenBooks = new Set((Object.keys(BOOKS) as BookId[]).filter((id) => hidden.has(BOOKS[id].tag)));
    return pages.flatMap((p) => {
        const addon = pageAddon(p.slug);
        if (addon && hiddenBooks.has(addon)) return [];
        const sections = p.sections.flatMap((s) => stripSection(s, hidden) ?? []);
        return sections.length ? [{ ...p, sections }] : [];
    });
}

/** The quick reference as this board has it: its pages, and the same by group */
export function useReferencePages() {
    const hidden = useHiddenTags();
    return useMemo(() => {
        if (!hidden.size) return { pages: REFERENCE_PAGES, groups: REFERENCE_BY_GROUP };
        const pages = withoutAddons(REFERENCE_PAGES, hidden);
        const slugs = new Set(pages.map((p) => p.slug));
        const bySlug = new Map(pages.map((p) => [p.slug, p]));
        return { pages, groups: REFERENCE_BY_GROUP.map((g) => ({ ...g, pages: g.pages.filter((p) => slugs.has(p.slug)).map((p) => bySlug.get(p.slug)!) })).filter((g) => g.pages.length) };
    }, [hidden]);
}
