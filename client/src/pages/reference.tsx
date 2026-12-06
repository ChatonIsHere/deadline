import { createContext, memo, type ReactNode, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useParams, useSearchParams } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DICE_IN_TEXT, type QuinnRoll } from '@shared/dice';
import { api, useQuinnOn } from '@/lib/api';
import { LinkCard, Say } from '@/components/common';
import { Input } from '@/components/ui/input';
import { cn, searchable } from '@/lib/utils';
import { REFERENCE_BY_GROUP, REFERENCE_PAGES, referenceUrl } from '@/reference';
import type { RefBlock, RefCard, RefPage, RefSection, RefTable, RefText } from '@/reference/types';

const TONES = { ice: 'border-destructive bg-destructive/15 text-destructive', good: 'border-success bg-success/15 text-success', warn: 'border-accent bg-accent/15 text-accent', pill: 'border-border text-muted-foreground' } as const;
const CARD_FRAMES = { threat: '[--frame:var(--color-destructive)]', ok: '[--frame:var(--color-success)]', note: '[--frame:var(--color-accent)]' } as const;
const LINK = 'text-primary underline underline-offset-2';

/** In search results, the page a block came from: its links to a section go to that page, not this one. */
const ResultPage = createContext<string | null>(null);

/** Roll with Quinn is on for them: what the rolls are for (the page), or null to leave dice as text */
const DiceFor = createContext<string | null>(null);

/** Dice in a `roll`, for Quinn to roll: posted to the table's Dox Box campaign, nothing kept here. */
function DiceChip({ dice }: { dice: string }) {
    const where = useContext(DiceFor);
    const roll = useMutation({
        mutationFn: () => api<QuinnRoll>('/api/dice/roll', 'POST', { dice, description: where ?? '' }),
        onSuccess: (r) => toast.success(`${dice}: ${r.total}`, { description: `${r.result}${r.posted ? ' · posted to Discord' : ''}` }),
        onError: (err) => toast.error(err.message),
    });
    return (
        <button type="button" title={`Roll ${dice} with Quinn`} disabled={roll.isPending} onClick={() => roll.mutate()} className="cut cursor-pointer bg-primary px-1 text-primary-foreground [--cut:3px] hover:brightness-110 disabled:opacity-60">
            {dice}
        </button>
    );
}

/** A `roll`'s text, its dice as chips to roll when Roll with Quinn is on. */
function RollText({ text }: { text: string }) {
    const on = useContext(DiceFor) !== null;
    if (!on) return <>{text}</>;
    const parts: ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(DICE_IN_TEXT)) {
        if (m.index > last) parts.push(text.slice(last, m.index));
        parts.push(<DiceChip key={m.index} dice={m[0]} />);
        last = m.index + m[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return <>{parts}</>;
}

/** A title without its tags, for links and the section list. */
const bareTitle = (t: RefText) => t.replace(/\s*\{[^}]*\}/g, '');

/**
 * A link to a section of this page. The layout scrolls to whatever the URL's #hash names, so this
 * only changes the hash (keeping any search), and Back doesn't fill up with section jumps.
 */
function JumpLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
    const { search } = useLocation();
    return (
        <Link to={{ search, hash: id }} replace className={className}>
            {children}
        </Link>
    );
}

// `roll`, **bold**, *em*, [label](#id or /reference/...), {tone|tag}
const INLINE = /(`[^`]+`)|(\*\*.+?\*\*)|(\*[^*]+\*)|\[([^\]]+)\]\(((?:#|\/reference)[^)]+)\)|(\{(?:ice|good|warn|pill)\|[^}]+\})/g;

/** The inline markup: `roll`, **bold**, *em*, [link](#id), {tone|tag}. */
function Text({ children }: { children: RefText }) {
    const resultPage = useContext(ResultPage);
    const parts: ReactNode[] = [];
    let last = 0;
    for (const m of children.matchAll(INLINE)) {
        if (m.index > last) parts.push(children.slice(last, m.index));
        const t = m[0];
        const key = m.index;
        if (m[1])
            parts.push(
                <code key={key} className="bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-primary [box-decoration-break:clone]">
                    <RollText text={t.slice(1, -1)} />
                </code>,
            );
        else if (m[2]) parts.push(<strong key={key} className="font-semibold text-foreground"><Text>{t.slice(2, -2)}</Text></strong>);
        else if (m[3]) parts.push(<em key={key}>{t.slice(1, -1)}</em>);
        else if (m[4]) {
            const [label, target] = [m[4], m[5]];
            // A section on this page, or another page (and maybe one of its sections)
            parts.push(
                target.startsWith('#') && !resultPage ? (
                    <JumpLink key={key} id={target.slice(1)} className={LINK}>
                        {label}
                    </JumpLink>
                ) : (
                    <Link key={key} to={target.startsWith('#') ? `/reference/${resultPage}${target}` : target} className={LINK}>
                        {label}
                    </Link>
                ),
            );
        } else {
            const [tone, label] = t.slice(1, -1).split('|') as [keyof typeof TONES, string];
            parts.push(<span key={key} className={cn('ml-1 inline-block border px-1.5 align-middle font-mono text-[11px] leading-4 font-normal tracking-normal whitespace-nowrap normal-case', TONES[tone])}>{label}</span>);
        }
        last = m.index + t.length;
    }
    if (last < children.length) parts.push(children.slice(last));
    return <>{parts}</>;
}

// ---- Search: every word somewhere in a row or card, in any order, matched as the combobox matches

type Query = string[];
const toQuery = (text: string): Query => searchable(text).split(' ').filter(Boolean);

/** Each row's, card's and block's searchable text, worked out the first time it's searched. */
const searchTexts = new WeakMap<object, string>();
function searchTextOf(key: object, texts: () => RefText[]) {
    let text = searchTexts.get(key);
    if (text === undefined) {
        // Tag tones and link targets aren't words anyone reads
        text = searchable(texts().join(' ').replace(/\{\w+\|/g, ' ').replace(/\]\([^)]+\)/g, ' '));
        searchTexts.set(key, text);
    }
    return text;
}
const hasWords = (q: Query, ...texts: string[]) => q.every((w) => texts.some((t) => t.includes(w)));

function blockTexts(b: RefBlock): RefText[] {
    if ('p' in b) return [b.p];
    if ('h3' in b) return [b.h3];
    if ('callout' in b) return [b.callout];
    if ('steps' in b) return b.steps;
    if ('list' in b) return b.list;
    if ('table' in b) return [...b.table.head, ...b.table.rows.flat()];
    return b.cards.flatMap(cardTexts);
}
const cardTexts = (c: RefCard): RefText[] => [c.title, ...c.blocks.flatMap(blockTexts)];

/** What of a block a search keeps, or null. A table keeps its matching rows; its header counts with each, so naming a column keeps them all. */
function filterBlock(b: RefBlock, q: Query): RefBlock | null {
    if ('table' in b) {
        const head = searchTextOf(b.table.head, () => b.table.head);
        const rows = b.table.rows.filter((r) => hasWords(q, head, searchTextOf(r, () => r)));
        return rows.length ? { table: { ...b.table, rows } } : null;
    }
    if ('cards' in b) {
        const cards = b.cards.filter((c) => hasWords(q, searchTextOf(c, () => cardTexts(c))));
        return cards.length ? { cards } : null;
    }
    return hasWords(q, searchTextOf(b, () => blockTexts(b))) ? b : null;
}

/** A section's blocks for a search, or null to hide it. A matching title or subheading keeps everything under it. */
function filterSection(s: RefSection, q: Query): RefBlock[] | null {
    if (!q.length || hasWords(q, searchTextOf(s, () => [s.title]))) return s.blocks;
    const out: RefBlock[] = [];
    // A subheading that doesn't match shows only if something under it does
    let heading: RefBlock | null = null;
    let headingMatched = false;
    for (const b of s.blocks) {
        if ('h3' in b) {
            headingMatched = hasWords(q, searchTextOf(b, () => [b.h3]));
            heading = null;
            if (headingMatched) out.push(b);
            else heading = b;
            continue;
        }
        const kept = headingMatched ? b : filterBlock(b, q);
        if (!kept) continue;
        if (heading) out.push(heading);
        heading = null;
        out.push(kept);
    }
    return out.length ? out : null;
}

const matchingSections = (page: RefPage, q: Query) =>
    page.sections.flatMap((s) => {
        const blocks = filterSection(s, q);
        return blocks ? [{ s, blocks }] : [];
    });

/**
 * A search kept in the URL's ?q, so Back comes back to it. The box answers every key; the results
 * and the URL follow the deferred text, and a change from elsewhere (the palette, Back) comes in.
 */
function useUrlSearch() {
    const [params, setParams] = useSearchParams();
    const inUrl = params.get('q') ?? '';
    const [text, setText] = useState(inUrl);
    const deferred = useDeferredValue(text);
    const written = useRef(inUrl);
    useEffect(() => {
        if (inUrl === written.current) return;
        written.current = inUrl;
        setText(inUrl);
    }, [inUrl]);
    useEffect(() => {
        if (deferred === written.current) return;
        written.current = deferred;
        setParams(deferred.trim() ? { q: deferred } : {}, { replace: true });
    }, [deferred, setParams]);
    const query = useMemo(() => toQuery(deferred), [deferred]);
    return { text, setText, deferred, query };
}

// ---- Rendering

function Table({ head, rows, num = [] }: RefTable) {
    return (
        <div className="overflow-x-auto border-2 border-border">
            <table className="w-full text-sm tabular-nums">
                <thead className="bg-muted/50 text-left font-display text-xs tracking-wider text-muted-foreground uppercase">
                    <tr>
                        {head.map((h, i) => (
                            <th key={i} className={cn('px-3 py-2 align-bottom whitespace-nowrap', num.includes(i) && 'text-center')}>
                                <Text>{h}</Text>
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((r, ri) => (
                        <tr key={ri} className="border-t border-border align-top">
                            {r.map((c, i) => (
                                <td key={i} className={cn('px-3 py-2', i === 0 && 'font-display whitespace-nowrap text-foreground', num.includes(i) && 'text-center font-mono')}>
                                    <Text>{c}</Text>
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

function Card({ card }: { card: RefCard }) {
    return (
        <div className={cn('cut-frame min-w-0 space-y-2 p-4 text-sm', card.tone && CARD_FRAMES[card.tone])}>
            <h4 className="font-display text-sm tracking-wider text-foreground uppercase">
                <Text>{card.title}</Text>
            </h4>
            <Blocks blocks={card.blocks} />
        </div>
    );
}

/** Memoised: typing re-renders the page at once, and this skips the thousands of rows that haven't changed. */
const Blocks = memo(function Blocks({ blocks }: { blocks: RefBlock[] }) {
    return blocks.map((b, i) => {
        if ('p' in b)
            return (
                <p key={i} className={cn('max-w-prose', b.muted && 'text-sm text-muted-foreground')}>
                    <Text>{b.p}</Text>
                </p>
            );
        if ('h3' in b)
            return (
                <h3 key={i} className="pt-3 font-display text-sm tracking-wider text-accent uppercase">
                    <Text>{b.h3}</Text>
                </h3>
            );
        if ('table' in b) return <Table key={i} {...b.table} />;
        if ('cards' in b)
            return (
                <div key={i} className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(15rem,1fr))]">
                    {b.cards.map((c, ci) => (
                        <Card key={ci} card={c} />
                    ))}
                </div>
            );
        if ('steps' in b)
            return (
                <ol key={i} className="max-w-prose space-y-2">
                    {b.steps.map((s, si) => (
                        <li key={si} className="flex gap-3">
                            <span className="cut grid size-6 shrink-0 place-items-center bg-primary font-display text-sm text-primary-foreground [--cut:5px]">{si + 1}</span>
                            <span>
                                <Text>{s}</Text>
                            </span>
                        </li>
                    ))}
                </ol>
            );
        if ('list' in b) {
            const L = b.ordered ? 'ol' : 'ul';
            return (
                <L key={i} className={cn('space-y-1 pl-5', b.ordered ? 'list-decimal' : 'list-disc marker:text-primary')}>
                    {b.list.map((t, ti) => (
                        <li key={ti}>
                            <Text>{t}</Text>
                        </li>
                    ))}
                </L>
            );
        }
        return (
            <p key={i} className={cn('max-w-prose border-l-3 bg-muted/40 px-4 py-2.5 text-sm', b.tone === 'ice' ? 'border-destructive' : 'border-primary')}>
                <Text>{b.callout}</Text>
            </p>
        );
    });
});

/** The pages there are, by group, each its own URL. They wrap rather than scroll, so every page is in sight. */
function PageLinks() {
    return (
        <nav className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b-2 border-border pb-2" aria-label="Quick reference pages">
            <Link to={referenceUrl()} className="font-display text-sm tracking-wider text-muted-foreground uppercase hover:text-foreground">
                Search
            </Link>
            {REFERENCE_BY_GROUP.map((g) => (
                <div key={g.name} className="flex flex-wrap items-baseline gap-x-1">
                    <span className="mr-1 text-[11px] tracking-widest text-muted-foreground/70 uppercase">{g.name}</span>
                    {g.pages.map((p) => (
                        <NavLink
                            key={p.slug}
                            to={referenceUrl(p)}
                            className={({ isActive }) => cn('border-b-2 border-transparent px-1.5 py-0.5 font-display text-sm tracking-wider whitespace-nowrap text-muted-foreground uppercase hover:text-foreground', isActive && 'border-primary text-primary')}
                        >
                            {p.title}
                        </NavLink>
                    ))}
                </div>
            ))}
        </nav>
    );
}

/** Most sections a search shows at once, so a short word doesn't draw the whole book */
const MAX_RESULTS = 25;

/** /reference: search every page as you type; with nothing typed, the pages there are. */
export function ReferenceIndexPage() {
    const quinnOn = useQuinnOn();
    const { text, setText, deferred, query } = useUrlSearch();
    const results = useMemo(() => (query.length ? REFERENCE_PAGES.flatMap((page) => matchingSections(page, query).map((m) => ({ page, ...m }))) : []), [query]);

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// QUICK REFERENCE</p>
                <h1 className="text-2xl text-primary">Quick reference</h1>
                <p className="text-sm text-muted-foreground">The rules you reach for at the table: what everyone can do, and a page for each role. Type to search all of them at once.</p>
            </div>
            <Input type="search" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="search the rules: slide, autofire, death save..." aria-label="Search the quick reference" />
            {query.length > 0 ? (
                results.length ? (
                    <div className="space-y-8">
                        <p className="text-xs text-muted-foreground">
                            {results.length} section{results.length === 1 ? '' : 's'}
                            {results.length > MAX_RESULTS && `, the first ${MAX_RESULTS} shown. More words narrow it down.`}
                        </p>
                        {results.slice(0, MAX_RESULTS).map(({ page, s, blocks }) => (
                            <section key={`${page.slug}-${s.id}`} className="min-w-0 space-y-3">
                                <Link to={`${referenceUrl(page)}?q=${encodeURIComponent(deferred.trim())}#${s.id}`} className="group block">
                                    <span className="font-display text-xs tracking-wider text-muted-foreground uppercase">{page.title} ›</span>{' '}
                                    <span className="font-display text-lg text-primary group-hover:underline">{bareTitle(s.title)}</span>
                                </Link>
                                <ResultPage.Provider value={page.slug}>
                                    <DiceFor.Provider value={quinnOn ? page.title : null}>
                                        <Blocks blocks={blocks} />
                                    </DiceFor.Provider>
                                </ResultPage.Provider>
                            </section>
                        ))}
                    </div>
                ) : (
                    <Say>nothing in the quick reference matches.</Say>
                )
            ) : (
                <Contents />
            )}
        </div>
    );
}

/** Every page, by group. */
function Contents() {
    return (
        <div className="space-y-6">
            {REFERENCE_BY_GROUP.map((g) => (
                <section key={g.name} className="space-y-2">
                    <h2 className="text-xs tracking-widest text-accent uppercase">{g.name}</h2>
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {g.pages.map((page) => (
                            <li key={page.slug}>
                                <LinkCard to={referenceUrl(page)} className="h-full">
                                    <span className="font-display tracking-wider text-primary uppercase">{page.title}</span>
                                    <span className="mt-1 block text-sm text-muted-foreground">{page.blurb}</span>
                                </LinkCard>
                            </li>
                        ))}
                    </ul>
                </section>
            ))}
        </div>
    );
}

/** /reference/:page: one page, its sections down the side, and a search for every table on it. */
export function ReferencePage() {
    const { page: slug } = useParams();
    const page = REFERENCE_PAGES.find((p) => p.slug === slug);
    const quinnOn = useQuinnOn();
    if (!page) return <Say>no quick reference by that name.</Say>;
    return (
        <DiceFor.Provider value={quinnOn ? page.title : null}>
            <RefPageView key={page.slug} page={page} />
        </DiceFor.Provider>
    );
}

function RefPageView({ page }: { page: RefPage }) {
    // A search from the contents page carries on here
    const { text, setText, query } = useUrlSearch();
    const shown = useMemo(() => matchingSections(page, query), [page, query]);
    const shownIds = useMemo(() => new Set(shown.map((x) => x.s.id)), [shown]);
    const searchBox = <Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="search this page..." aria-label="Search this page" className="h-8 text-sm" />;

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// QUICK REFERENCE · {page.eyebrow.toUpperCase()}</p>
                <h1 className="text-2xl text-primary">{page.title}</h1>
                <p className="max-w-prose text-sm text-muted-foreground">{page.blurb}</p>
            </div>
            <PageLinks />
            {/* Phones: the search above the page; wide screens: in the rail */}
            <div className="lg:hidden">{searchBox}</div>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
                {/* Phones: one row that stays at the top and scrolls sideways; wide screens: a rail down the side */}
                <nav className="sticky top-0 z-10 -mx-4 flex gap-1 overflow-x-auto border-b-2 border-border bg-background px-4 py-2 [scrollbar-width:none] lg:top-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:border-0 lg:p-0" aria-label="Sections">
                    {page.sections.map((s) => (
                        <JumpLink
                            key={s.id}
                            id={s.id}
                            className={cn(
                                'shrink-0 border border-border px-2 py-1 font-display text-xs tracking-wider whitespace-nowrap text-muted-foreground uppercase hover:text-foreground lg:border-0 lg:border-l-2 lg:border-transparent lg:whitespace-normal lg:hover:border-primary',
                                query.length > 0 && !shownIds.has(s.id) && 'opacity-40',
                            )}
                        >
                            {bareTitle(s.title)}
                        </JumpLink>
                    ))}
                    <div className="mt-3 hidden lg:block">
                        {searchBox}
                        <p className="mt-1 text-xs text-muted-foreground">
                            Shows only the rows and cards with every word.{' '}
                            <Link to={referenceUrl()} className={LINK}>
                                Search every page
                            </Link>
                            .
                        </p>
                    </div>
                </nav>
                <div className="min-w-0 space-y-10">
                    {shown.length ? (
                        shown.map(({ s, blocks }) => (
                            <section key={s.id} id={s.id} className="min-w-0 scroll-mt-16 space-y-3 lg:scroll-mt-4">
                                <div>
                                    <h2 className="text-lg text-primary">
                                        <Text>{s.title}</Text>
                                    </h2>
                                    {s.source && <p className="font-mono text-xs text-muted-foreground">{s.source}</p>}
                                </div>
                                <Blocks blocks={blocks} />
                            </section>
                        ))
                    ) : (
                        <Say>nothing on this page matches.</Say>
                    )}
                    <footer className="space-y-2 border-t-2 border-border pt-4 text-xs text-muted-foreground">
                        <p>A table reference, not an official R. Talsorian product. Check page numbers against your own books; anything outside the Core Rulebook is at the GM's say.</p>
                        <ul className="list-disc space-y-0.5 pl-5">
                            {page.sources.map((s) => (
                                <li key={s}>
                                    <Text>{s}</Text>
                                </li>
                            ))}
                        </ul>
                    </footer>
                </div>
            </div>
        </div>
    );
}
