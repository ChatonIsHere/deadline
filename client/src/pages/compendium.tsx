import { type CSSProperties, useDeferredValue, useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Pin, Search, X } from 'lucide-react';
import { DropdownMenu as M } from 'radix-ui';
import { ALL_ENTRIES, BOOKS, type BookId, CHECK_WITH_GM, checkWithGm, COMPENDIUM_GROUPS, type Column, compendiumUrl, costOf, type Entry, inPlay, KIND_BY_ID, KINDS, type Kind, type KindInfo, type MartialArt, type Npc, priceLines, priceText, shown, sourceText } from '@shared/compendium';
import { useHiddenBooks } from '@/lib/addons';
import { useFillHeight } from '@/lib/fill-height';
import { useCompendiumPins } from '@/lib/pins';
import { Gallery, type GalleryPicture } from '@/components/art';
import { Help, LinkCard, Say } from '@/components/common';
import { DiceFor, Lines, Text } from '@/components/ref-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { optionClass, panelClass, Select } from '@/components/ui/select';
import { useQuinnOn } from '@/lib/api';
import { cn, searchable } from '@/lib/utils';
import { COMPENDIUM_ART } from '@/reference/compendium-art';
import { useTouch } from '@/lib/media';


// The compendium: every item, program, vehicle and NPC in the books, one sortable table per kind.

/** Most rows a table draws at once: more words or a filter narrow it */
const MAX_ROWS = 400;

const words = (text: string) => searchable(text).split(' ').filter(Boolean);
const searchTexts = new WeakMap<Entry, string>();
function searchText(e: Entry) {
    let t = searchTexts.get(e);
    if (t === undefined) {
        t = searchable([e.name, e.category, ...(e.aka ?? []), ...(e.tags ?? []), e.text.replace(/\{\w+\|/g, ' ').replace(/\]\([^)]+\)/g, ' ')].join(' '));
        searchTexts.set(e, t);
    }
    return t;
}
const matches = (e: Entry, q: string[]) => q.every((w) => searchText(e).includes(w));

/** Opening or closing an entry from the table: the page stays where it is (useScrollMemory) */
const KEEP_SCROLL = { keepScroll: true };


/** The URL's filters: ?q= words, ?cat= category, ?book= one book, ?all=1 every book, ?sort=label, ?desc=1 */
function useFilters() {
    const [params, setParams] = useSearchParams();
    // Several keys in one go: two setParams calls in a row each start from the same params, so the second undid the first (a sort was cleared by its own desc)
    const setMany = (values: Record<string, string | null>) =>
        setParams(
            (p) => {
                const next = new URLSearchParams(p);
                for (const [key, value] of Object.entries(values)) {
                    if (value) next.set(key, value);
                    else next.delete(key);
                }
                return next;
            },
            { replace: true },
        );
    const set = (key: string, value: string | null) => setMany({ [key]: value });
    return { q: params.get('q') ?? '', cat: params.get('cat') ?? '', book: params.get('book') ?? '', all: params.get('all') === '1', sort: params.get('sort') ?? '', desc: params.get('desc') === '1', set, setMany, search: params.toString() };
}

type FullColumn = Column & { key: string };

/** Name and category first, the kind's own columns, then price (where the kind has any) and source */
function columnsOf(info: KindInfo): FullColumn[] {
    return [
        { key: 'Category', label: 'Category', value: (e) => e.category },
        ...info.columns.map((c) => ({ ...c, key: c.label })),
        ...(info.entries.some((e) => priceText(e)) ? [{ key: 'Cost', label: 'Cost', value: (e: Entry) => priceText(e), sort: costOf }] : []),
        { key: 'Source', label: 'Source', value: (e) => sourceText(e.sources[0]) },
    ];
}

/** Its tags, and Check with GM on anything above the campaign's level (Solo of Fortune) */
const tags = (e: Entry) => (e.tags ?? []).map((t) => ` {pill|${t}}`).join('') + (checkWithGm(e) ? ` {warn|${CHECK_WITH_GM}}` : '');

/** /compendium: the kinds by group, and a search across all of them */
export function CompendiumIndexPage() {
    const { q, all, set } = useFilters();
    const touch = useTouch();
    const deferred = useDeferredValue(q);
    const query = useMemo(() => words(deferred), [deferred]);
    const hidden = useHiddenBooks();
    const results = useMemo(() => (query.length ? ALL_ENTRIES.filter((e) => shown(e, hidden) && (all || inPlay(e)) && matches(e, query)).slice(0, 100) : []), [query, all, hidden]);
    return (
        <div className="space-y-3">
            <KindNav />
            <div className="flex flex-wrap items-center gap-3">
                <Input type="search" autoFocus={!touch} value={q} onChange={(e) => set('q', e.target.value)} placeholder="search everything: monowire, smart, borgware..." aria-label="Search the compendium" className="max-w-xl flex-1" />
                <BooksToggle />
            </div>
            {query.length ? (
                results.length ? (
                    <ul className="divide-y divide-border border-2 border-border">
                        {results.map((e) => (
                            <li key={`${e.kind}-${e.id}`}>
                                <Link to={compendiumUrl(e.kind, e.id)} className="flex flex-wrap items-baseline gap-x-3 px-3 py-2 hover:bg-muted/40">
                                    <span className="font-display text-foreground">
                                        <Text>{e.name + tags(e)}</Text>
                                    </span>
                                    <span className="text-xs text-muted-foreground">
                                        {KIND_BY_ID[e.kind].one} · {e.category}
                                        {priceText(e) ? ` · ${priceText(e)}` : ''}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <Say>nothing in the compendium matches{all ? '' : ' in the books we use'}.</Say>
                )
            ) : (
                <div className="space-y-6">
                    {COMPENDIUM_GROUPS.map((g) => (
                        <section key={g} className="space-y-2">
                            <h2 className="text-xs tracking-widest text-accent uppercase">{g}</h2>
                            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {KINDS.filter((k) => k.group === g).map((k) => (
                                    <li key={k.kind}>
                                        <LinkCard to={compendiumUrl(k.kind)} className="h-full">
                                            <span className="font-display tracking-wider text-primary uppercase">{k.title}</span>
                                            <span className="ml-2 text-xs text-muted-foreground">{hidden.size ? k.entries.filter((e) => shown(e, hidden)).length : k.entries.length}</span>
                                            <span className="mt-1 block text-sm text-muted-foreground">{k.blurb}</span>
                                        </LinkCard>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            )}
        </div>
    );
}

/**
 * The tables by group in one row: a group with one table is a tab, one with more opens a menu of
 * them. Search (every table at once) at the end.
 */
function KindNav() {
    const { kind } = useParams();
    const { search } = useFilters();
    const keep = new URLSearchParams(search).get('all') === '1' ? '?all=1' : '';
    const hidden = useHiddenBooks();
    const count = (k: KindInfo) => (hidden.size ? k.entries.filter((e) => shown(e, hidden)).length : k.entries.length);
    const tab = (active: boolean) =>
        cn('inline-flex cursor-pointer items-center gap-1 border-b-2 px-2 py-1 font-display text-sm tracking-wider whitespace-nowrap uppercase outline-none hover:text-foreground focus-visible:text-foreground', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground');
    return (
        <nav className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b-2 border-border pb-1" aria-label="Compendium tables">
            {COMPENDIUM_GROUPS.map((g) => {
                const kinds = KINDS.filter((k) => k.group === g);
                const active = kinds.some((k) => k.kind === kind);
                if (kinds.length === 1)
                    return (
                        <Link key={g} to={`${compendiumUrl(kinds[0].kind)}${keep}`} className={tab(active)} aria-current={active ? 'page' : undefined}>
                            {kinds[0].title}
                        </Link>
                    );
                return (
                    <M.Root key={g} modal={false}>
                        <M.Trigger className={tab(active)}>
                            {g} <ChevronDown className="size-3.5" aria-hidden />
                        </M.Trigger>
                        <M.Portal>
                            <M.Content align="start" sideOffset={4} className="z-50 min-w-60">
                                <div className={panelClass}>
                                    {kinds.map((k) => (
                                        <M.Item key={k.kind} asChild className={cn(optionClass, k.kind === kind && 'text-primary')}>
                                            <Link to={`${compendiumUrl(k.kind)}${keep}`} aria-current={k.kind === kind ? 'page' : undefined}>
                                                <span className="flex-1">{k.title}</span>
                                                <span className="text-xs text-muted-foreground group-data-highlighted:text-primary-foreground/70">{count(k)}</span>
                                            </Link>
                                        </M.Item>
                                    ))}
                                </div>
                            </M.Content>
                        </M.Portal>
                    </M.Root>
                );
            })}
            <Button asChild variant={kind ? 'outline' : 'default'} size="sm" className="ml-auto">
                <Link to={`${compendiumUrl()}${keep}`}>
                    <Search className="size-4" aria-hidden /> Search
                </Link>
            </Button>
        </nav>
    );
}

/** Books we use, or every book */
function BooksToggle() {
    const { all, set } = useFilters();
    return (
        <Button type="button" variant="outline" size="sm" onClick={() => set('all', all ? null : '1')} title="Some books and DLCs aren't used in the campaign: show their entries too, or hide them">
            {all ? 'Every book' : 'Books we use'}
        </Button>
    );
}

/** /compendium/:kind and /compendium/:kind/:id: the table, and the open entry beside it */
export function CompendiumKindPage() {
    const { kind, id } = useParams();
    const info = KIND_BY_ID[kind as Kind] as KindInfo | undefined;
    const quinnOn = useQuinnOn();
    const hidden = useHiddenBooks();
    const { isPinned } = useCompendiumPins();
    const [side, height] = useFillHeight<HTMLDivElement>();
    if (!info) return <Say>no compendium table by that name.</Say>;
    const open = id ? info.entries.find((e) => e.id === id && shown(e, hidden)) : undefined;
    const pinned = info.entries.filter((e) => isPinned(e) && shown(e, hidden)).sort((a, b) => a.name.localeCompare(b.name));
    return (
        <DiceFor.Provider value={quinnOn ? info.title : null}>
            <div className="space-y-3">
                <KindNav />
                {/* Wide enough (between the side panels): the entry's column is always there, so opening one doesn't move the table. Narrower: the entry on its own, with Close, or the table, each under what's pinned */}
                <div className="@container">
                    <div className="grid grid-cols-1 items-start gap-4 @6xl:grid-cols-[minmax(0,1fr)_26rem]">
                        <div className={cn('min-w-0', id && 'hidden @6xl:block')}>
                            <KindTable key={info.kind} info={info} openId={id} />
                        </div>
                        {/* Down to the bottom of the window: the entry scrolls in what the pins leave it */}
                        <div
                            ref={side}
                            style={{ '--side': height ? `${height}px` : undefined } as CSSProperties}
                            className={cn('min-w-0 flex-col gap-3 @6xl:order-none @6xl:flex @6xl:h-(--side)', id ? 'flex h-(--side)' : pinned.length ? 'order-first flex' : 'hidden')}
                        >
                            {pinned.length > 0 && <Pinned entries={pinned} openId={id} />}
                            {open ? <EntryPanel key={`${open.kind}-${open.id}`} entry={open} /> : <EntrySpace missing={id ? `no ${info.one} by that name.` : null} />}
                        </div>
                    </div>
                </div>
            </div>
        </DiceFor.Provider>
    );
}

function KindTable({ info, openId }: { info: KindInfo; openId?: string }) {
    const { q, cat, book, all, sort, desc, set, setMany, search } = useFilters();
    const navigate = useNavigate();
    const deferred = useDeferredValue(q);
    const query = useMemo(() => words(deferred), [deferred]);
    const columns = useMemo(() => columnsOf(info), [info]);
    const hidden = useHiddenBooks();
    const pool = useMemo(() => info.entries.filter((e) => shown(e, hidden) && (all || inPlay(e))), [info, all, hidden]);
    const categories = useMemo(() => [...new Set(pool.map((e) => e.category))].sort(), [pool]);
    const books = useMemo(() => [...new Set(pool.flatMap((e) => e.sources.map((s) => s.book)))].sort((a, b) => BOOKS[a].title.localeCompare(BOOKS[b].title)), [pool]);
    const rows = useMemo(() => {
        const shown = pool.filter((e) => (!cat || e.category === cat) && (!book || e.sources.some((s) => s.book === book)) && matches(e, query));
        const col = columns.find((c) => c.key === sort);
        if (col) {
            const key = col.sort ?? col.value;
            shown.sort((a, b) => {
                const [x, y] = [key(a), key(b)];
                const order = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true });
                return desc ? -order : order;
            });
        } else if (sort === 'Name') shown.sort((a, b) => (desc ? -1 : 1) * a.name.localeCompare(b.name));
        return shown;
    }, [pool, cat, book, query, columns, sort, desc]);

    const sortBy = (key: string) => (sort === key ? set('desc', desc ? null : '1') : setMany({ sort: key, desc: null }));
    const filtered = !!(q || cat || book);
    const [box, height] = useFillHeight<HTMLDivElement>();

    return (
        <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
                <h1 className="flex items-center gap-2 text-lg text-primary">
                    {info.title}
                    <span className="font-mono text-xs text-muted-foreground" title={rows.length > MAX_ROWS ? `the first ${MAX_ROWS} shown: search or filter to narrow it down` : undefined}>
                        {rows.length === pool.length ? pool.length : `${rows.length} of ${pool.length}`}
                        {rows.length > MAX_ROWS && `, first ${MAX_ROWS}`}
                    </span>
                    <Help>{`${info.blurb} Sort by any column; pick a row for the whole entry. Pin an entry to keep it in a short list above the entries, on every device you use.`}</Help>
                </h1>
                <Input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder={`search ${info.title.toLowerCase()}...`} aria-label={`Search ${info.title}`} className="h-9 min-w-44 max-w-xs flex-1" />
                <Select aria-label="Category" value={cat} onChange={(v) => set('cat', v || null)} options={[{ value: '', label: 'Every category' }, ...categories.map((c) => ({ value: c, label: c }))]} className="w-48" />
                <Select aria-label="Book" value={book} onChange={(v) => set('book', v || null)} options={[{ value: '', label: 'Every book' }, ...books.map((b) => ({ value: b, label: BOOKS[b].title }))]} className="w-56" />
                <BooksToggle />
                {filtered && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => setMany({ q: null, cat: null, book: null })}>
                        <X className="size-4" /> Clear
                    </Button>
                )}
            </div>
            {/* Down to the bottom of the window and no further: it scrolls inside, its header row stays put */}
            <div ref={box} style={{ maxHeight: height }} className={cn('overflow-auto', rows.length > 0 && 'border-2 border-border')}>
                {rows.length ? (
                    <table className="w-full text-sm tabular-nums">
                        <thead className="sticky top-0 z-10 bg-background text-left font-display text-xs tracking-wider text-muted-foreground uppercase">
                            <tr className="bg-muted/50">
                                {[{ key: 'Name', label: 'Name', num: false }, ...columns].map((c) => (
                                    <th key={c.key} className={cn('px-3 py-2 align-bottom whitespace-nowrap', c.num && 'text-center')} aria-sort={sort === c.key ? (desc ? 'descending' : 'ascending') : undefined}>
                                        <button type="button" onClick={() => sortBy(c.key)} title={`Sort by ${c.label.toLowerCase()}`} className={cn('inline-flex cursor-pointer items-center gap-1 uppercase hover:text-foreground', sort === c.key && 'text-primary')}>
                                            {c.label}
                                            {sort === c.key ? desc ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden /> : <ArrowUpDown className="size-3 opacity-40" aria-hidden />}
                                        </button>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.slice(0, MAX_ROWS).map((e) => (
                                <tr
                                    key={e.id}
                                    onClick={() => navigate({ pathname: compendiumUrl(info.kind, e.id), search }, { state: KEEP_SCROLL })}
                                    className={cn('cursor-pointer border-t border-border align-top hover:bg-muted/40', e.id === openId && 'bg-primary/10')}
                                >
                                    <td className="px-3 py-2 font-display text-foreground">
                                        <Link to={{ pathname: compendiumUrl(info.kind, e.id), search }} state={KEEP_SCROLL} onClick={(ev) => ev.stopPropagation()} className="hover:text-primary">
                                            <Text>{e.name + tags(e)}</Text>
                                        </Link>
                                    </td>
                                    {columns.map((c) => {
                                        const v = c.value(e);
                                        return (
                                            <td key={c.key} className={cn('px-3 py-2', c.num && 'text-center font-mono')}>
                                                {v == null || v === '' ? <span className="text-muted-foreground">–</span> : c.key === 'Cost' ? <Lines cost>{priceLines(e).join('\n')}</Lines> : <Text>{String(v)}</Text>}
                                            </td>
                                        );
                                    })}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                ) : (
                    <Say>nothing here matches{all ? '' : ' in the books we use'}.</Say>
                )}
            </div>
        </div>
    );
}

/** What they've pinned in this table, by name: just the name and where it's printed, to go between a few quickly */
function Pinned({ entries, openId }: { entries: Entry[]; openId?: string }) {
    const { search } = useFilters();
    const { toggle } = useCompendiumPins();
    return (
        <section aria-label="Pinned" className="cut-frame flex shrink-0 flex-col p-2 text-xs [--cut:8px]">
            <h2 className="flex items-center gap-1.5 px-1 pb-1 text-2xs tracking-wider text-muted-foreground uppercase">
                <Pin className="size-3" aria-hidden /> Pinned <span className="font-mono">{entries.length}</span>
            </h2>
            {/* A few rows and half the next, so it shows there are more, then it scrolls: the entry keeps most of the column */}
            <ul className="max-h-29 divide-y divide-border overflow-y-auto @6xl:max-h-47">
                {entries.map((e) => (
                    <li key={e.id} className={cn('flex items-center hover:bg-muted/40', e.id === openId && 'bg-primary/10')}>
                        <Link
                            to={{ pathname: compendiumUrl(e.kind, e.id), search }}
                            state={KEEP_SCROLL}
                            aria-current={e.id === openId ? 'page' : undefined}
                            className={cn('flex min-w-0 flex-1 items-baseline gap-2 px-1 py-1 outline-none hover:text-primary focus-visible:text-primary', e.id === openId && 'text-primary')}
                        >
                            <span className="min-w-0 flex-1 truncate" title={e.name}>
                                {e.name}
                            </span>
                            <span className="shrink-0 font-mono text-muted-foreground">{sourceText(e.sources[0])}</span>
                        </Link>
                        <button type="button" onClick={() => toggle(e)} aria-label={`Unpin ${e.name}`} title="Unpin" className="grid size-6 shrink-0 cursor-pointer place-items-center text-muted-foreground outline-none hover:text-destructive focus-visible:text-destructive pointer-coarse:size-8">
                            <X className="size-3.5" aria-hidden />
                        </button>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** The entry's column with nothing open: kept, so the table doesn't widen and narrow as entries open and close */
function EntrySpace({ missing }: { missing: string | null }) {
    return (
        <div className={cn('min-h-0 flex-1 place-items-center border-2 border-dashed border-border p-4 text-center', missing ? 'grid' : 'hidden @6xl:grid')}>
            <Say>{missing ?? 'pick a row for the whole entry.'}</Say>
        </div>
    );
}

/** An entry's pictures from the book, in assets/compendium-art (the first <id>.webp, then <id>~2.webp...) */
function pictures(entry: Entry): GalleryPicture[] {
    return Array.from({ length: COMPENDIUM_ART[`${entry.kind}/${entry.id}`] ?? 0 }, (_, i) => {
        const url = `/compendium-art/${entry.kind}/${entry.id}${i ? `~${i + 1}` : ''}.webp`;
        return { key: url, full: url, preview: url, thumb: url };
    });
}

function EntryPanel({ entry }: { entry: Entry }) {
    const info = KIND_BY_ID[entry.kind];
    const { search } = useFilters();
    const price = priceText(entry);
    const { ready, isPinned, toggle } = useCompendiumPins();
    const pinned = isPinned(entry);
    return (
        <article className="cut-frame min-h-0 space-y-3 overflow-y-auto p-4 text-sm">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <p className="text-xs tracking-widest text-muted-foreground uppercase">
                        {info.one} · {entry.category}
                    </p>
                    <h2 className="text-xl text-primary">
                        <Text>{entry.name + tags(entry)}</Text>
                    </h2>
                    {entry.aka?.length ? <p className="text-xs text-muted-foreground">Also: {entry.aka.join(', ')}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                    <Button type="button" variant="outline" size="sm" disabled={!ready} aria-pressed={pinned} onClick={() => toggle(entry)} title={pinned ? 'Take it out of the list above' : `Keep it in a list above the ${info.title} entries`}>
                        <Pin className={cn(pinned && 'fill-current text-primary')} aria-hidden /> {pinned ? 'Unpin' : 'Pin'}
                    </Button>
                    <Button asChild variant="outline" size="sm">
                        <Link to={{ pathname: compendiumUrl(entry.kind), search }} state={KEEP_SCROLL}>
                            Close
                        </Link>
                    </Button>
                </div>
            </div>
            {entry.kind === 'npcs' ? (
                <NpcBlock npc={entry} />
            ) : (
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                    {info.columns.map((c) => {
                        const v = c.value(entry);
                        return v == null || v === '' ? null : (
                            <div key={c.label} className="contents">
                                <dt className="text-2xs leading-5 tracking-wider text-muted-foreground uppercase">{c.label}</dt>
                                <dd>
                                    <Text>{String(v)}</Text>
                                </dd>
                            </div>
                        );
                    })}
                    {price && (
                        <>
                            <dt className="text-2xs leading-5 tracking-wider text-muted-foreground uppercase">Cost</dt>
                            <dd>{price}</dd>
                        </>
                    )}
                </dl>
            )}
            <p className="whitespace-pre-line">
                <Text>{entry.text}</Text>
            </p>
            {entry.kind === 'martial-arts' && entry.moves.length > 0 && <Moves moves={entry.moves} />}
            {entry.kind === 'music' && entry.tracks && <p><Text>{`**Tracks:** ${entry.tracks}`}</Text></p>}
            {entry.kind === 'spells' && entry.enhanced && <p><Text>{`**Enhanced:** ${entry.enhanced}`}</Text></p>}
            {entry.kind === 'net-architectures' && <Floors floors={entry.floors} controls={entry.controls} />}
            {checkWithGm(entry) && (
                <p className="border-l-3 border-destructive bg-destructive/10 px-3 py-2 text-xs">
                    <Text>{"**Check with the GM first.** Solo of Fortune 2045's own GM WARNING: its gear is above most Street Level campaigns. Allowing it pushes the game toward mercenary stories, so the GM may keep it to a one-off or rule it out (Interface RED vol. 5 p. 105)."}</Text>
                </p>
            )}
            {entry.errata && <p className="border-l-3 border-accent bg-muted/40 px-3 py-2 text-xs"><Text>{`**Errata:** ${entry.errata}`}</Text></p>}
            <p className="font-mono text-xs text-muted-foreground">{entry.sources.map((s) => `${BOOKS[s.book].title}${s.page ? ` p. ${s.page}` : ''}`).join(' · ')}</p>
            {!inPlay(entry) && <p className="text-xs text-accent">From a book the campaign doesn't use: at the GM's say.</p>}
            {/* As wide as the side column even when the entry has the page to itself */}
            <div className={entry.kind === 'npcs' ? 'max-w-xs' : 'max-w-md'}>
                {/* NPCs are people, standing: the runner pages' tall frame. Things are mostly wide */}
                <Gallery bare title fit={entry.kind !== 'npcs'} pictures={pictures(entry)} name={entry.name} />
            </div>
        </article>
    );
}

/** A martial art's special moves, each with what it needs, its roll and what it does */
function Moves({ moves }: { moves: MartialArt['moves'] }) {
    return (
        <section className="space-y-2">
            <h3 className="text-2xs tracking-wider text-muted-foreground uppercase">Special moves</h3>
            <ul className="space-y-2">
                {moves.map((m) => (
                    <li key={m.name} className="border-l-3 border-border pl-3">
                        <p className="font-display text-primary">
                            {m.name} <span className="font-mono text-xs text-muted-foreground">{m.roll}</span>
                        </p>
                        <p className="text-xs text-muted-foreground">
                            <Text>{m.needs}</Text>
                        </p>
                        <p>
                            <Text>{m.effect}</Text>
                        </p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** A NET Architecture's floors, the lobby first, and what its Control Nodes run */
function Floors({ floors, controls }: { floors: string[]; controls?: string }) {
    return (
        <section className="space-y-2">
            <h3 className="text-2xs tracking-wider text-muted-foreground uppercase">Floors</h3>
            <ol className="divide-y divide-border border-2 border-border font-mono text-xs">
                {floors.map((f, i) => {
                    // A branch's floors carry the label the book prints ("7a Dragon"); the main line comes first
                    const [, label, rest] = /^(\d+[a-z])\s+(.*)$/.exec(f) ?? [, String(i + 1), f];
                    return (
                        <li key={i} className="flex gap-3 px-2 py-1">
                            <span className="w-6 shrink-0 text-right text-muted-foreground">{label}</span>
                            <Text>{rest}</Text>
                        </li>
                    );
                })}
            </ol>
            {controls && (
                <p className="text-xs">
                    <span className="text-2xs tracking-wider text-muted-foreground uppercase">Control Nodes </span>
                    <Text>{controls}</Text>
                </p>
            )}
        </section>
    );
}

const STAT_ORDER = ['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'] as const;

function NpcBlock({ npc }: { npc: Npc }) {
    const line = (label: string, text?: string) =>
        text ? (
            <p>
                <span className="text-2xs tracking-wider text-muted-foreground uppercase">{label} </span>
                <Text>{text}</Text>
            </p>
        ) : null;
    return (
        <div className="space-y-2">
            <p className="text-xs text-muted-foreground">{[npc.level, npc.role].filter(Boolean).join(' · ')}</p>
            <div className="grid grid-cols-5 border-2 border-border text-center font-mono text-xs sm:grid-cols-10">
                {/* Short-format blocks (Night City 2045) print only some STATs: the rest are 0 and left out */}
                {STAT_ORDER.filter((s) => npc.stats[s]).map((s) => (
                    <div key={s} className="border-border px-1 py-1 not-last:border-r">
                        <div className="text-2xs text-muted-foreground">{s}</div>
                        <div className="text-foreground">{npc.stats[s]}</div>
                    </div>
                ))}
            </div>
            <p className="font-mono text-xs">
                HP {npc.hp} · Seriously Wounded {npc.seriouslyWounded} · Death Save {npc.deathSave} · SP head {npc.armor.head} / body {npc.armor.body}
                {npc.armor.text ? ` (${npc.armor.text})` : ''}
            </p>
            {line('Weapons', npc.weapons.join('; '))}
            {line('Skills', npc.skills)}
            {line('Abilities', npc.abilities)}
            {line('Cyberware', npc.cyberware)}
            {line('Gear', npc.gear)}
        </div>
    );
}

/** Books, for anything that wants their titles */
export const bookTitle = (b: BookId) => BOOKS[b].title;
