import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useParams } from 'react-router';
import { Say } from '@/components/common';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { REFERENCE_PAGES, REFERENCE_PLANNED, referenceUrl } from '@/reference';
import type { RefBlock, RefCard, RefPage, RefSection, RefText } from '@/reference/types';

const TONES = { ice: 'border-destructive bg-destructive/15 text-destructive', good: 'border-success bg-success/15 text-success', warn: 'border-accent bg-accent/15 text-accent', pill: 'border-border text-muted-foreground' } as const;
const CARD_FRAMES = { threat: '[--frame:var(--color-destructive)]', ok: '[--frame:var(--color-success)]', note: '[--frame:var(--color-accent)]' } as const;

/** Section ids are prefixed on the page, so they can't clash with anything else's. */
const anchor = (id: string) => `ref-${id}`;

function jumpTo(id: string) {
    document.getElementById(anchor(id))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    history.replaceState(history.state, '', `#${id}`);
}

const INLINE = /(`[^`]+`)|(\*\*.+?\*\*)|(\*[^*]+\*)|(\[[^\]]+\]\(#[^)]+\))|(\{(?:ice|good|warn|pill)\|[^}]+\})/g;

/** The inline markup: `roll`, **bold**, *em*, [link](#id), {tone|tag}. */
function Text({ children }: { children: RefText }) {
    const parts: ReactNode[] = [];
    let last = 0;
    for (const m of children.matchAll(INLINE)) {
        if (m.index > last) parts.push(children.slice(last, m.index));
        const t = m[0];
        const key = m.index;
        if (m[1]) parts.push(<code key={key} className="bg-muted px-1.5 py-0.5 font-mono text-[0.85em] whitespace-nowrap text-primary">{t.slice(1, -1)}</code>);
        else if (m[2]) parts.push(<strong key={key} className="font-semibold text-foreground"><Text>{t.slice(2, -2)}</Text></strong>);
        else if (m[3]) parts.push(<em key={key}>{t.slice(1, -1)}</em>);
        else if (m[4]) {
            const [, label, id] = t.match(/^\[([^\]]+)\]\(#([^)]+)\)$/)!;
            parts.push(
                <a key={key} href={`#${id}`} className="text-primary underline underline-offset-2" onClick={(e) => (e.preventDefault(), jumpTo(id))}>
                    {label}
                </a>,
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

// The filter: what a block shows for a search, or null if nothing in it matches
const plain = (t: RefText) => t.toLowerCase();
const hasText = (q: string, ...texts: RefText[]) => texts.some((t) => plain(t).includes(q));
const blockText = (b: RefBlock): string[] =>
    'p' in b ? [b.p] : 'h3' in b ? [b.h3] : 'callout' in b ? [b.callout] : 'steps' in b ? b.steps : 'list' in b ? b.list : 'table' in b ? b.table.rows.flat() : b.cards.flatMap((c) => [c.title, ...c.blocks.flatMap(blockText)]);

function filterBlock(b: RefBlock, q: string): RefBlock | null {
    if (!q) return b;
    if ('table' in b) {
        const rows = b.table.rows.filter((r) => hasText(q, ...r));
        return rows.length ? { table: { ...b.table, rows } } : null;
    }
    if ('cards' in b) {
        const cards = b.cards.filter((c) => hasText(q, c.title, ...c.blocks.flatMap(blockText)));
        return cards.length ? { cards } : null;
    }
    if ('steps' in b) return hasText(q, ...b.steps) ? b : null;
    if ('list' in b) return hasText(q, ...b.list) ? b : null;
    return hasText(q, ...blockText(b)) ? b : null;
}

/** A section's blocks for a search; a heading stays if anything under it does. Null: hide the section. */
function filterSection(s: RefSection, q: string): RefBlock[] | null {
    if (!q || hasText(q, s.title)) return s.blocks;
    const out: RefBlock[] = [];
    let heading: RefBlock | null = null;
    for (const b of s.blocks) {
        if ('h3' in b) {
            heading = hasText(q, b.h3) ? null : b;
            if (!heading) out.push(b);
            continue;
        }
        const kept = filterBlock(b, q);
        if (!kept) continue;
        if (heading) out.push(heading);
        heading = null;
        out.push(kept);
    }
    return out.length ? out : null;
}

function Table({ head, rows, num = [] }: { head: RefText[]; rows: RefText[][]; num?: number[] }) {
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

function Blocks({ blocks }: { blocks: RefBlock[] }) {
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
}

/** The pages there are, as tabs: each its own URL. */
function PageLinks() {
    return (
        <nav className="flex gap-1 overflow-x-auto shadow-[inset_0_-2px_0_var(--color-border)] [scrollbar-width:none]" aria-label="Quick reference pages">
            {REFERENCE_PAGES.map((p) => (
                <NavLink
                    key={p.slug}
                    to={referenceUrl(p)}
                    className={({ isActive }) =>
                        cn('shrink-0 border-b-3 border-transparent px-3 py-2 font-display text-sm tracking-wider whitespace-nowrap text-muted-foreground uppercase hover:text-foreground', isActive && 'border-primary text-primary')
                    }
                >
                    {p.title}
                </NavLink>
            ))}
        </nav>
    );
}

/** /reference: what there is, and what's still to be written. */
export function ReferenceIndexPage() {
    const written = new Map(REFERENCE_PAGES.map((p) => [p.title, p]));
    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// QUICK REFERENCE</p>
                <h1 className="text-2xl text-primary">Quick reference</h1>
                <p className="text-sm text-muted-foreground">The rules you reach for at the table: what everyone can do, and a page for each role.</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {REFERENCE_PLANNED.map((title) => {
                    const page = written.get(title);
                    return (
                        <li key={title}>
                            {page ? (
                                <Link to={referenceUrl(page)} className="cut-frame block p-4 hover:[--frame:var(--color-primary)]">
                                    <span className="font-display tracking-wider text-primary uppercase">{title}</span>
                                    <span className="mt-1 block text-sm text-muted-foreground">{page.sections.length} sections</span>
                                </Link>
                            ) : (
                                <div className="cut-frame p-4 opacity-60">
                                    <span className="font-display tracking-wider text-muted-foreground uppercase">{title}</span>
                                    <span className="mt-1 block text-sm text-muted-foreground">Not written yet</span>
                                </div>
                            )}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

/** /reference/:page: one page, its sections down the side, and a filter for every table on it. */
export function ReferencePage() {
    const { page: slug } = useParams();
    const page = REFERENCE_PAGES.find((p) => p.slug === slug);
    if (!page) return <Say>no quick reference by that name.</Say>;
    return <RefPageView key={page.slug} page={page} />;
}

function RefPageView({ page }: { page: RefPage }) {
    const [query, setQuery] = useState('');
    const q = query.trim().toLowerCase();
    const shown = useMemo(() => page.sections.map((s) => ({ s, blocks: filterSection(s, q) })).filter((x) => x.blocks), [page, q]);
    const { hash } = useLocation();

    // Opening a link to a section goes to it
    useEffect(() => {
        if (hash) document.getElementById(anchor(hash.slice(1)))?.scrollIntoView({ block: 'start' });
        // Only on arriving, not while reading
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page.slug]);

    return (
        <div className="space-y-5">
            <div>
                <p className="text-xs tracking-widest text-muted-foreground">// QUICK REFERENCE · {page.eyebrow.toUpperCase()}</p>
                <h1 className="text-2xl text-primary">{page.title}</h1>
                <p className="max-w-prose text-sm text-muted-foreground">{page.blurb}</p>
            </div>
            <PageLinks />
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[12rem_minmax(0,1fr)]">
                {/* Phones: a strip that stays at the top; wide screens: a rail down the side */}
                <nav className="sticky top-0 z-10 -mx-4 flex flex-wrap gap-1 border-b-2 border-border bg-background px-4 py-2 lg:top-4 lg:mx-0 lg:flex-col lg:gap-0.5 lg:border-0 lg:p-0" aria-label="Sections">
                    {page.sections.map((s) => {
                        const off = q && !shown.some((x) => x.s.id === s.id);
                        return (
                            <a
                                key={s.id}
                                href={`#${s.id}`}
                                onClick={(e) => (e.preventDefault(), jumpTo(s.id))}
                                className={cn(
                                    'border border-border px-2 py-1 font-display text-xs tracking-wider text-muted-foreground uppercase hover:text-foreground lg:border-0 lg:border-l-2 lg:border-transparent lg:hover:border-primary',
                                    off && 'opacity-40',
                                )}
                            >
                                {s.title.replace(/\s*\{[^}]*\}/g, '')}
                            </a>
                        );
                    })}
                    <div className="mt-1 basis-full lg:mt-3">
                        <Input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="filter..." aria-label="Filter the page" className="h-8 text-sm" />
                        <p className="mt-1 hidden text-xs text-muted-foreground lg:block">Shows only the rows and cards that match.</p>
                    </div>
                </nav>
                <div className="min-w-0 space-y-10">
                    {shown.length ? (
                        shown.map(({ s, blocks }) => (
                            <section key={s.id} id={anchor(s.id)} className="min-w-0 scroll-mt-16 space-y-3 lg:scroll-mt-4">
                                <div>
                                    <h2 className="text-lg text-primary">
                                        <Text>{s.title}</Text>
                                    </h2>
                                    {s.source && <p className="font-mono text-xs text-muted-foreground">{s.source}</p>}
                                </div>
                                <Blocks blocks={blocks!} />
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
