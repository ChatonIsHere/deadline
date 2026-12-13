import { type CSSProperties, memo, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router';
import { ChevronDown, Search } from 'lucide-react';
import { DropdownMenu as M } from 'radix-ui';
import { useQuinnOn } from '@/lib/api';
import { useStuckHeight } from '@/lib/fill-height';
import { Help, LinkCard, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { optionClass, panelClass } from '@/components/ui/select';
import { headingClass } from '@/components/ui/card';
import { cn, searchable } from '@/lib/utils';
import { referenceUrl } from '@/reference';
import { useReferencePages } from '@/reference/addons';
import type { RefBlock, RefCard, RefPage, RefSection, RefTable, RefText } from '@/reference/types';
import { bareTitle, CARD_FRAMES, DiceFor, JumpLink, Lines, ResultPage, Text } from '@/components/ref-text';
import { useScrollFade, useTouch } from '@/lib/media';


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

/** A subheading's id: its section's, then its words. */
export const subId = (section: string, h3: RefText) =>
    `${section}-${bareTitle(h3)
        .replace(/[`*]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')}`;

/** Every id on a page, sections and subheadings, for sending an old link on to the page that has it now. */
const pageIds = new WeakMap<RefPage, Set<string>>();
function idsOf(page: RefPage) {
    let ids = pageIds.get(page);
    if (!ids) {
        ids = new Set(page.sections.flatMap((s) => [s.id, ...s.blocks.flatMap((b) => ('h3' in b ? [subId(s.id, b.h3)] : []))]));
        pageIds.set(page, ids);
    }
    return ids;
}

/** Columns of prices: they wrap at a set width, one cost per line, so a long one can't take over the table */
const COST_HEAD = /^(cost|price|core price)$/i;

function Table({ head, rows, num = [] }: RefTable) {
    return (
        <div className="overflow-x-auto border-2 border-border" tabIndex={0} role="group" aria-label="Table">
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
                                <td key={i} className={cn('px-3 py-2', i === 0 && 'min-w-36 font-display text-foreground', num.includes(i) && 'text-center font-mono')}>
                                    <Lines cost={i > 0 && COST_HEAD.test(head[i])}>{c}</Lines>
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
const Blocks = memo(function Blocks({ blocks, section }: { blocks: RefBlock[]; section?: string }) {
    return blocks.map((b, i) => {
        if ('p' in b)
            return (
                <p key={i} className={cn('max-w-prose', b.muted && 'text-sm text-muted-foreground')}>
                    <Text>{b.p}</Text>
                </p>
            );
        if ('h3' in b)
            return (
                <h3 key={i} id={section && subId(section, b.h3)} className="scroll-mt-16 pt-3 font-display text-sm tracking-wider text-accent uppercase lg:scroll-mt-4">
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

const tabClass = (active: boolean) =>
    cn('inline-flex cursor-pointer items-center gap-1 border-b-2 px-2 py-1 font-display text-sm tracking-wider whitespace-nowrap uppercase outline-none hover:text-foreground focus-visible:text-foreground', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground');

/** The pages, one row: each group a menu of its pages (a group of one is just its page), then Search. */
function RefNav() {
    const { page: slug } = useParams();
    const { groups } = useReferencePages();
    return (
        <nav className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b-2 border-border pb-1" aria-label="Quick reference pages">
            {groups.map((g) => {
                const active = g.pages.some((p) => p.slug === slug);
                if (g.pages.length === 1)
                    return (
                        <Link key={g.name} to={referenceUrl(g.pages[0])} className={tabClass(active)} aria-current={active ? 'page' : undefined}>
                            {g.pages[0].title}
                        </Link>
                    );
                return (
                    <M.Root key={g.name} modal={false}>
                        <M.Trigger className={tabClass(active)}>
                            {g.name} <ChevronDown className="size-3.5" aria-hidden />
                        </M.Trigger>
                        <M.Portal>
                            <M.Content align="start" sideOffset={4} className="z-50 min-w-56">
                                <div className={panelClass}>
                                    {g.pages.map((p) => (
                                        <M.Item key={p.slug} asChild className={cn(optionClass, p.slug === slug && 'text-primary')}>
                                            <Link to={referenceUrl(p)} aria-current={p.slug === slug ? 'page' : undefined}>
                                                {p.title}
                                            </Link>
                                        </M.Item>
                                    ))}
                                </div>
                            </M.Content>
                        </M.Portal>
                    </M.Root>
                );
            })}
            <Button asChild variant={slug ? 'outline' : 'default'} size="sm" className="ml-auto">
                <Link to={referenceUrl()}>
                    <Search className="size-4" aria-hidden /> Search
                </Link>
            </Button>
        </nav>
    );
}

/** Most sections a search shows at once, so a short word doesn't draw the whole book */
const MAX_RESULTS = 25;

/** /reference: search every page as you type; with nothing typed, the pages there are. */
export function ReferenceIndexPage() {
    const quinnOn = useQuinnOn();
    const { text, setText, deferred, query } = useUrlSearch();
    const touch = useTouch();
    const { pages } = useReferencePages();
    const results = useMemo(() => (query.length ? pages.flatMap((page) => matchingSections(page, query).map((m) => ({ page, ...m }))) : []), [query, pages]);

    return (
        <div className="space-y-4">
            <RefNav />
            <div className="flex flex-wrap items-center gap-2">
                <h1 className="flex items-center gap-2 text-lg text-primary">
                    Quick reference
                    <Help>The rules you reach for at the table: the core rules and combat, a page for each role, kit, the world and your crew. Type to search every page at once, or pick a page from the menus. Every item, program and NPC is in the compendium.</Help>
                </h1>
                <Input type="search" autoFocus={!touch} value={text} onChange={(e) => setText(e.target.value)} placeholder="Search the rules: slide, autofire, death save..." aria-label="Search the quick reference" className="h-9 min-w-44 flex-1" />
            </div>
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
    const { groups } = useReferencePages();
    return (
        <div className="space-y-6">
            {groups.map((g) => (
                <section key={g.name} className="space-y-2">
                    <h2 className={headingClass}>{g.name}</h2>
                    <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                        {g.pages.map((page) => (
                            <li key={page.slug}>
                                <LinkCard to={referenceUrl(page)} className="h-full">
                                    <span className="font-display tracking-wider text-primary uppercase">{page.title}</span>
                                    <span className="mt-1 line-clamp-3 text-sm text-muted-foreground" title={page.blurb}>
                                        {page.blurb}
                                    </span>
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
    const { hash, search } = useLocation();
    const { pages } = useReferencePages();
    const page = pages.find((p) => p.slug === slug);
    const quinnOn = useQuinnOn();
    if (!page) return <Say>no quick reference by that name.</Say>;
    // A link from before a section moved (combat had been on the core rules page)
    const wanted = hash ? decodeURIComponent(hash.slice(1)) : '';
    if (wanted && !idsOf(page).has(wanted)) {
        const there = pages.find((p) => idsOf(p).has(wanted));
        if (there) return <Navigate replace to={{ pathname: referenceUrl(there), search, hash }} />;
    }
    return (
        <DiceFor.Provider value={quinnOn ? page.title : null}>
            <RefPageView key={page.slug} page={page} />
        </DiceFor.Provider>
    );
}

type Outline = { id: string; title: string; subs: { id: string; title: string }[] }[];

/** How far below the top of what scrolls a heading counts as reached: under the phones' sticky row of sections */
const READ_LINE = 96;

/** The section and subheading being read: the last whose heading has come up to the read line, or the last section once the page is scrolled to its end. */
function useReading(outline: Outline) {
    const [at, setAt] = useState<{ section?: string; sub?: string }>({});
    const key = outline.map((o) => [o.id, ...o.subs.map((x) => x.id)].join(',')).join(';');
    useEffect(() => {
        let frame = 0;
        // Phones scroll inside the layout's scroller, under the prompt bar; wide screens scroll the window
        const scroller = () => {
            const inner = document.querySelector('main')?.parentElement;
            return inner && inner.scrollHeight > inner.clientHeight + 1 ? inner : null;
        };
        let line = READ_LINE;
        const reached = (id: string) => {
            const el = document.getElementById(id);
            return !!el && el.getBoundingClientRect().top <= line;
        };
        const atEnd = () => {
            const inner = scroller();
            if (inner) return inner.scrollTop > 0 && inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 2;
            const doc = document.documentElement;
            return window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
        };
        const check = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                line = (scroller()?.getBoundingClientRect().top ?? 0) + READ_LINE;
                let section = outline[0]?.id;
                let sub: string | undefined;
                for (const o of outline) {
                    if (!reached(o.id)) break;
                    section = o.id;
                    sub = undefined;
                    for (const x of o.subs) {
                        if (!reached(x.id)) break;
                        sub = x.id;
                    }
                }
                const last = outline.at(-1);
                if (last && section !== last.id && atEnd()) {
                    section = last.id;
                    sub = undefined;
                }
                setAt((was) => (was.section === section && was.sub === sub ? was : { section, sub }));
            });
        };
        check();
        document.addEventListener('scroll', check, { capture: true, passive: true });
        window.addEventListener('resize', check);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener('scroll', check, { capture: true });
            window.removeEventListener('resize', check);
        };
    }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
    return at;
}

/** A subheading as plain words for the rail */
const plain = (t: RefText) => bareTitle(t).replace(/[`*]/g, '');

function RefPageView({ page }: { page: RefPage }) {
    // A search from the contents page carries on here
    const { text, setText, query } = useUrlSearch();
    const shown = useMemo(() => matchingSections(page, query), [page, query]);
    const outline: Outline = useMemo(() => shown.map(({ s, blocks }) => ({ id: s.id, title: plain(s.title), subs: blocks.flatMap((b) => ('h3' in b ? [{ id: subId(s.id, b.h3), title: plain(b.h3) }] : [])) })), [shown]);
    const at = useReading(outline);
    const railHeight = useStuckHeight(16);
    const rail = useRef<HTMLElement>(null);
    useScrollFade(rail);

    // The section being read stays in sight in the rail, which scrolls on its own (sideways on phones)
    useEffect(() => {
        const r = rail.current;
        const el = at.section ? r?.querySelector<HTMLElement>(`[data-rail="${CSS.escape(at.section)}"]`) : null;
        if (!r || !el) return;
        if (r.scrollWidth > r.clientWidth + 1) {
            if (el.offsetLeft < r.scrollLeft || el.offsetLeft + el.offsetWidth > r.scrollLeft + r.clientWidth) r.scrollLeft = el.offsetLeft - 16;
        } else if (r.scrollHeight > r.clientHeight + 1) {
            if (el.offsetTop < r.scrollTop) r.scrollTop = el.offsetTop - 8;
            else if (el.offsetTop + el.offsetHeight > r.scrollTop + r.clientHeight) r.scrollTop = Math.min(el.offsetTop - 8, el.offsetTop + el.offsetHeight - r.clientHeight + 8);
        }
    }, [at.section]);

    return (
        <div className="space-y-4">
            <RefNav />
            <div className="flex flex-wrap items-center gap-2">
                <h1 className="flex items-center gap-2 text-lg text-primary">
                    {page.title}
                    <Help>{`${page.blurb} The search shows only the rows and cards with every word.`}</Help>
                </h1>
                <Input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search this page..." aria-label="Search this page" className="h-9 min-w-44 max-w-xs flex-1" />
            </div>
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
                {/* Phones: one row that stays at the top and scrolls sideways; wide screens: a rail down the side that scrolls on its own, opening the subheadings of the section being read */}
                <nav
                    ref={rail}
                    style={{ '--rail-h': railHeight ? `${railHeight}px` : '80vh' } as CSSProperties}
                    className="max-lg:scroll-fade sticky top-0 z-10 -mx-4 flex gap-1 overflow-x-auto border-b-2 border-border bg-background px-4 py-2 [scrollbar-width:none] lg:top-4 lg:mx-0 lg:block lg:max-h-(--rail-h) lg:overflow-x-hidden lg:overflow-y-auto lg:border-0 lg:p-0 lg:[scrollbar-width:thin]"
                    aria-label="Sections"
                >
                    {outline.map((o) => {
                        const on = at.section === o.id;
                        return (
                            <div key={o.id} data-rail={o.id} className="shrink-0">
                                <JumpLink
                                    id={o.id}
                                    aria-current={on ? 'location' : undefined}
                                    className={cn(
                                        'block border px-2 py-1 font-display text-xs tracking-wider whitespace-nowrap uppercase lg:border-0 lg:border-l-2 lg:whitespace-normal',
                                        on ? 'border-primary text-primary' : 'border-border text-muted-foreground hover:text-foreground lg:border-transparent lg:hover:border-primary/50',
                                    )}
                                >
                                    {o.title}
                                </JumpLink>
                                {on && o.subs.length > 0 && (
                                    <div className="mb-1 hidden lg:block">
                                        {o.subs.map((x) => (
                                            <JumpLink
                                                key={x.id}
                                                id={x.id}
                                                aria-current={at.sub === x.id ? 'location' : undefined}
                                                className={cn('block border-l-2 py-0.5 pr-2 pl-5 text-xs', at.sub === x.id ? 'border-accent text-foreground' : 'border-border text-muted-foreground hover:text-foreground')}
                                            >
                                                {x.title}
                                            </JumpLink>
                                        ))}
                                    </div>
                                )}
                            </div>
                        );
                    })}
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
                                <Blocks blocks={blocks} section={s.id} />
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
