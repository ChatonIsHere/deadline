import { type CSSProperties, useDeferredValue, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronDown, Pin, Plus, Search, X } from 'lucide-react';
import { DropdownMenu as M } from 'radix-ui';
import { BOOKS, type BookId, COMPENDIUM_GROUPS, type Column, compendiumUrl, costOf, type Entry, inPlay, KIND_BY_ID, type KindInfo, priceLines, priceText, shown, sourceText } from '@shared/compendium';
import { isHomebrewKind } from '@shared/compendium/homebrew';
import { useHiddenBooks } from '@/lib/addons';
import { useFillHeight } from '@/lib/fill-height';
import { useCompendiumPins } from '@/lib/pins';
import { ConfirmDialog, Help, LinkCard, Loading, Say } from '@/components/common';
import { EntryView, tags, useKinds } from '@/components/compendium-entry';
import { DiceFor, Lines, Text } from '@/components/ref-text';
import { Button } from '@/components/ui/button';
import { headingClass, overlineClass } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MoreMenu } from '@/components/ui/menu';
import { optionClass, panelClass, Select } from '@/components/ui/select';
import { api, useAction, useQuinnOn, useUser } from '@/lib/api';
import { homebrewOf, useHomebrew } from '@/lib/homebrew';
import { useUrlFilters, useUrlText } from '@/lib/url-search';
import { cn, searchable } from '@/lib/utils';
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


/** The URL's filters, the words aside (useUrlText): ?cat= category, ?book= one book, ?all=1 every book, ?sort=label, ?desc=1 */
function useFilters() {
    const { params, setMany } = useUrlFilters();
    const set = (key: string, value: string | null) => setMany({ [key]: value });
    return { cat: params.get('cat') ?? '', book: params.get('book') ?? '', all: params.get('all') === '1', sort: params.get('sort') ?? '', desc: params.get('desc') === '1', set, setMany, search: params.toString() };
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

/** /compendium: the kinds by group, and a search across all of them */
export function CompendiumIndexPage() {
    const { all } = useFilters();
    const [q, setQ] = useUrlText();
    const touch = useTouch();
    const deferred = useDeferredValue(q);
    const query = useMemo(() => words(deferred), [deferred]);
    const hidden = useHiddenBooks();
    const kinds = useKinds();
    const results = useMemo(() => (query.length ? kinds.flatMap((k) => k.entries).filter((e) => shown(e, hidden) && (all || inPlay(e)) && matches(e, query)).slice(0, 100) : []), [kinds, query, all, hidden]);
    return (
        <div className="space-y-3">
            <KindNav />
            <div className="flex flex-wrap items-center gap-3">
                <Input type="search" autoFocus={!touch} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search everything: monowire, smart, borgware..." aria-label="Search the compendium" className="max-w-xl flex-1" />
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
                            <h2 className={headingClass}>{g}</h2>
                            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                {kinds.filter((k) => k.group === g).map((k) => (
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
export function KindNav() {
    const all = useKinds();
    const made = useHomebrew().data?.mine ?? [];
    const { pathname } = useLocation();
    const { kind } = useParams();
    const { search } = useFilters();
    const keep = new URLSearchParams(search).get('all') === '1' ? '?all=1' : '';
    const hidden = useHiddenBooks();
    const count = (k: KindInfo) => (hidden.size ? k.entries.filter((e) => shown(e, hidden)).length : k.entries.length);
    const tab = (active: boolean) =>
        cn('inline-flex cursor-pointer items-center gap-1 border-b-2 px-2 py-1 font-display text-sm tracking-wider whitespace-nowrap uppercase outline-none hover:text-foreground focus-visible:text-foreground focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] pointer-coarse:min-h-8', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground');
    return (
        <nav className="flex flex-wrap items-center gap-x-1 gap-y-1 border-b-2 border-border pb-1" aria-label="Compendium tables">
            {COMPENDIUM_GROUPS.map((g) => {
                const kinds = all.filter((k) => k.group === g);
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
            <div className="ml-auto flex flex-wrap justify-end gap-2">
                {(pathname === compendiumUrl() || isHomebrewKind(kind)) && (
                    <Button asChild variant="outline" size="sm" title="Make one of your own, for an admin to approve">
                        <Link to={`/compendium/entries/new${kind ? `?kind=${kind}` : ''}`}>
                            <Plus aria-hidden /> Add an entry
                        </Link>
                    </Button>
                )}
                {made.length > 0 && (
                    <Button asChild variant="outline" size="sm">
                        <Link to="/compendium/entries">Your entries</Link>
                    </Button>
                )}
                <Button asChild variant={pathname === compendiumUrl() ? 'default' : 'outline'} size="sm">
                    <Link to={`${compendiumUrl()}${keep}`}>
                        <Search className="size-4" aria-hidden /> Search
                    </Link>
                </Button>
            </div>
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
    const info = useKinds().find((k) => k.kind === kind);
    const { isPending } = useHomebrew();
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
                            {open ? <EntryPanel key={`${open.kind}-${open.id}`} entry={open} /> : id?.startsWith('hb-') && isPending ? <Loading>pulling records...</Loading> : <EntrySpace missing={id ? `no ${info.one} by that name.` : null} />}
                        </div>
                    </div>
                </div>
            </div>
        </DiceFor.Provider>
    );
}

function KindTable({ info, openId }: { info: KindInfo; openId?: string }) {
    const [q, setQ] = useUrlText();
    const { cat, book, all, sort, desc, set, setMany, search } = useFilters();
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
                <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${info.title.toLowerCase()}...`} aria-label={`Search ${info.title}`} className="h-9 min-w-44 max-w-xs flex-1" />
                <Select aria-label="Category" value={cat} onChange={(v) => set('cat', v || null)} options={[{ value: '', label: 'Every category' }, ...categories.map((c) => ({ value: c, label: c }))]} className="w-48" />
                <Select aria-label="Book" value={book} onChange={(v) => set('book', v || null)} options={[{ value: '', label: 'Every book' }, ...books.map((b) => ({ value: b, label: BOOKS[b].title }))]} className="w-56" />
                <BooksToggle />
                {filtered && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => {
                            setQ('');
                            setMany({ q: null, cat: null, book: null });
                        }}>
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
                                        <button type="button" onClick={() => sortBy(c.key)} title={`Sort by ${c.label.toLowerCase()}`} className={cn('inline-flex cursor-pointer items-center gap-1 uppercase outline-none hover:text-foreground focus-visible:text-accent pointer-coarse:min-h-8', sort === c.key && 'text-primary')}>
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

function EntryPanel({ entry }: { entry: Entry }) {
    const me = useUser();
    const navigate = useNavigate();
    const { search } = useFilters();
    const { ready, isPinned, toggle } = useCompendiumPins();
    const [removing, setRemoving] = useState(false);
    const pinned = isPinned(entry);
    const homebrew = homebrewOf(entry);
    const remove = useAction(() => api(`/api/compendium/${homebrew!.id}`, 'DELETE'), 'taken out of the compendium.', () => navigate(compendiumUrl(entry.kind)));
    return (
        <article className="cut-frame min-h-0 space-y-3 overflow-y-auto p-4 text-sm">
            <EntryView
                entry={entry}
                actions={
                    <>
                        <MoreMenu
                            size="icon"
                            label="More for this entry"
                            items={[
                                homebrew && (me.isAdmin || homebrew.byId === me.id) && { key: 'edit', label: 'Change it', onSelect: () => navigate(`/compendium/entries/${homebrew.id}`) },
                                isHomebrewKind(entry.kind) && { key: 'copy', label: 'Make one like it', hint: 'A new entry, starting from what this one says', onSelect: () => navigate(`/compendium/entries/new?from=${entry.kind}/${entry.id}`) },
                                homebrew && me.isAdmin && { key: 'remove', label: 'Take it out', danger: true, onSelect: () => setRemoving(true) },
                            ]}
                        />
                        <Button type="button" variant="outline" size="sm" disabled={!ready} aria-pressed={pinned} onClick={() => toggle(entry)} title={pinned ? 'Take it out of the list above' : `Keep it in a list above the ${KIND_BY_ID[entry.kind].title} entries`}>
                            <Pin className={cn(pinned && 'fill-current text-primary')} aria-hidden /> {pinned ? 'Unpin' : 'Pin'}
                        </Button>
                        <Button asChild variant="outline" size="sm">
                            <Link to={{ pathname: compendiumUrl(entry.kind), search }} state={KEEP_SCROLL}>
                                Close
                            </Link>
                        </Button>
                    </>
                }
            />
            <ConfirmDialog open={removing} onOpenChange={setRemoving} title={`Take ${entry.name} out of the compendium?`} description="It's deleted for everyone, along with any change waiting for it. Runners and crews who own one keep it by name." onConfirm={() => remove.mutate()} />
        </article>
    );
}

/** What they've pinned in this table, by name: just the name and where it's printed, to go between a few quickly */
function Pinned({ entries, openId }: { entries: Entry[]; openId?: string }) {
    const { search } = useFilters();
    const { toggle } = useCompendiumPins();
    return (
        <section aria-label="Pinned" className="cut-frame flex shrink-0 flex-col p-2 text-xs [--cut:8px]">
            <h2 className={cn('flex items-center gap-1.5 px-1 pb-1', overlineClass)}>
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
                            className={cn('flex min-w-0 flex-1 items-baseline gap-2 px-1 py-1 outline-none hover:text-primary focus-visible:text-primary focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]', e.id === openId && 'text-primary')}
                        >
                            <span className="min-w-0 flex-1 truncate" title={e.name}>
                                {e.name}
                            </span>
                            <span className="shrink-0 font-mono text-muted-foreground">{sourceText(e.sources[0])}</span>
                        </Link>
                        <button type="button" onClick={() => toggle(e)} aria-label={`Unpin ${e.name}`} title="Unpin" className="grid size-6 shrink-0 cursor-pointer place-items-center text-muted-foreground outline-none hover:text-destructive focus-visible:text-destructive focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] pointer-coarse:size-8">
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

