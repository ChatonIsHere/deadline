import { useDeferredValue, useMemo } from 'react';
import { Link, NavLink, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowDown, ArrowUp, X } from 'lucide-react';
import { ALL_ENTRIES, BOOKS, type BookId, CHECK_WITH_GM, checkWithGm, COMPENDIUM_GROUPS, type Column, compendiumUrl, costOf, type Entry, inPlay, KIND_BY_ID, KINDS, type Kind, type KindInfo, type Npc, priceLines, priceText, shown, sourceText } from '@shared/compendium';
import { useHiddenBooks } from '@/lib/addons';
import { LinkCard, Say } from '@/components/common';
import { DiceFor, Lines, Text } from '@/components/ref-text';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useQuinnOn } from '@/lib/api';
import { cn, searchable } from '@/lib/utils';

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

/** The URL's filters: ?q= words, ?cat= category, ?book= one book, ?all=1 every book, ?sort=label, ?desc=1 */
function useFilters() {
    const [params, setParams] = useSearchParams();
    const set = (key: string, value: string | null) =>
        setParams(
            (p) => {
                const next = new URLSearchParams(p);
                if (value) next.set(key, value);
                else next.delete(key);
                return next;
            },
            { replace: true },
        );
    return { q: params.get('q') ?? '', cat: params.get('cat') ?? '', book: params.get('book') ?? '', all: params.get('all') === '1', sort: params.get('sort') ?? '', desc: params.get('desc') === '1', set, search: params.toString() };
}

type FullColumn = Column & { key: string };

/** Name and category first, the kind's own columns, then price and source */
function columnsOf(info: KindInfo): FullColumn[] {
    return [
        { key: 'Category', label: 'Category', value: (e) => e.category },
        ...info.columns.map((c) => ({ ...c, key: c.label })),
        { key: 'Cost', label: 'Cost', value: (e) => priceText(e), sort: costOf },
        { key: 'Source', label: 'Source', value: (e) => sourceText(e.sources[0]) },
    ];
}

/** Its tags, and Check with GM on anything above the campaign's level (Solo of Fortune) */
const tags = (e: Entry) => (e.tags ?? []).map((t) => ` {pill|${t}}`).join('') + (checkWithGm(e) ? ` {warn|${CHECK_WITH_GM}}` : '');

/** /compendium: the kinds by group, and a search across all of them */
export function CompendiumIndexPage() {
    const { q, all, set } = useFilters();
    const deferred = useDeferredValue(q);
    const query = useMemo(() => words(deferred), [deferred]);
    const hidden = useHiddenBooks();
    const results = useMemo(() => (query.length ? ALL_ENTRIES.filter((e) => shown(e, hidden) && (all || inPlay(e)) && matches(e, query)).slice(0, 100) : []), [query, all, hidden]);
    return (
        <div className="space-y-5">
            <Header />
            <KindLinks />
            <div className="flex flex-wrap items-center gap-3">
                <Input type="search" autoFocus value={q} onChange={(e) => set('q', e.target.value)} placeholder="search everything: monowire, smart, borgware..." aria-label="Search the compendium" className="max-w-xl flex-1" />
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

function Header() {
    return (
        <div>
            <p className="text-xs tracking-widest text-muted-foreground">// COMPENDIUM</p>
            <h1 className="text-2xl text-primary">Compendium</h1>
            <p className="max-w-prose text-sm text-muted-foreground">
                Everything in the books, one table per kind. Sort by any column, filter, and open a row for the whole entry. The rules live in the <Link to="/reference" className="text-primary underline underline-offset-2">quick reference</Link>.
            </p>
        </div>
    );
}

function KindLinks() {
    const { search } = useFilters();
    const keep = new URLSearchParams(search).get('all') === '1' ? '?all=1' : '';
    return (
        <nav className="flex flex-wrap items-baseline gap-x-5 gap-y-1 border-b-2 border-border pb-2" aria-label="Compendium tables">
            <NavLink to={`${compendiumUrl()}${keep}`} end className={({ isActive }) => cn('font-display text-sm tracking-wider uppercase hover:text-foreground', isActive ? 'text-primary' : 'text-muted-foreground')}>
                Search
            </NavLink>
            {COMPENDIUM_GROUPS.map((g) => (
                <div key={g} className="flex flex-wrap items-baseline gap-x-1">
                    <span className="mr-1 text-xs tracking-widest text-muted-foreground/70 uppercase">{g}</span>
                    {KINDS.filter((k) => k.group === g).map((k) => (
                        <NavLink
                            key={k.kind}
                            to={`${compendiumUrl(k.kind)}${keep}`}
                            className={({ isActive }) => cn('border-b-2 border-transparent px-1.5 py-0.5 font-display text-sm tracking-wider whitespace-nowrap text-muted-foreground uppercase hover:text-foreground', isActive && 'border-primary text-primary')}
                        >
                            {k.title}
                        </NavLink>
                    ))}
                </div>
            ))}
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
    if (!info) return <Say>no compendium table by that name.</Say>;
    const open = id ? info.entries.find((e) => e.id === id && shown(e, hidden)) : undefined;
    return (
        <DiceFor.Provider value={quinnOn ? info.title : null}>
            <div className="space-y-5">
                <Header />
                <KindLinks />
                {/* The entry beside the table only when the page itself is wide enough (it sits between the side panels); otherwise on its own, with Close */}
                <div className="@container">
                    <div className={cn('grid grid-cols-1 items-start gap-6', open && '@6xl:grid-cols-[minmax(0,1fr)_26rem]')}>
                        <div className={cn('min-w-0', open && 'hidden @6xl:block')}>
                            <KindTable key={info.kind} info={info} openId={id} />
                        </div>
                        {open ? <EntryPanel entry={open} /> : id ? <Say>no {info.one} by that name.</Say> : null}
                    </div>
                </div>
            </div>
        </DiceFor.Provider>
    );
}

function KindTable({ info, openId }: { info: KindInfo; openId?: string }) {
    const { q, cat, book, all, sort, desc, set, search } = useFilters();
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

    const sortBy = (key: string) => {
        if (sort === key) set('desc', desc ? null : '1');
        else {
            set('sort', key);
            set('desc', null);
        }
    };
    const filtered = !!(q || cat || book);

    return (
        <div className="space-y-3">
            <div>
                <h2 className="text-lg text-primary">{info.title}</h2>
                <p className="text-sm text-muted-foreground">{info.blurb}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
                <Input type="search" value={q} onChange={(e) => set('q', e.target.value)} placeholder={`search ${info.title.toLowerCase()}...`} aria-label={`Search ${info.title}`} className="h-9 max-w-xs flex-1" />
                <Select aria-label="Category" value={cat} onChange={(v) => set('cat', v || null)} options={[{ value: '', label: 'Every category' }, ...categories.map((c) => ({ value: c, label: c }))]} className="w-48" />
                <Select aria-label="Book" value={book} onChange={(v) => set('book', v || null)} options={[{ value: '', label: 'Every book' }, ...books.map((b) => ({ value: b, label: BOOKS[b].title }))]} className="w-56" />
                <BooksToggle />
                {filtered && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => ['q', 'cat', 'book'].forEach((k) => set(k, null))}>
                        <X className="size-4" /> Clear
                    </Button>
                )}
            </div>
            <p className="text-xs text-muted-foreground">
                {rows.length} of {pool.length}
                {rows.length > MAX_ROWS && `, the first ${MAX_ROWS} shown. Search or filter to narrow it down.`}
            </p>
            {rows.length ? (
                <div className="overflow-x-auto border-2 border-border">
                    <table className="w-full text-sm tabular-nums">
                        <thead className="bg-muted/50 text-left font-display text-xs tracking-wider text-muted-foreground uppercase">
                            <tr>
                                {[{ key: 'Name', label: 'Name', num: false }, ...columns].map((c) => (
                                    <th key={c.key} className={cn('px-3 py-2 align-bottom whitespace-nowrap', c.num && 'text-center')} aria-sort={sort === c.key ? (desc ? 'descending' : 'ascending') : undefined}>
                                        <button type="button" onClick={() => sortBy(c.key)} className="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-foreground">
                                            {c.label}
                                            {sort === c.key && (desc ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
                                        </button>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {rows.slice(0, MAX_ROWS).map((e) => (
                                <tr
                                    key={e.id}
                                    onClick={() => navigate({ pathname: compendiumUrl(info.kind, e.id), search })}
                                    className={cn('cursor-pointer border-t border-border align-top hover:bg-muted/40', e.id === openId && 'bg-primary/10')}
                                >
                                    <td className="px-3 py-2 font-display text-foreground">
                                        <Link to={{ pathname: compendiumUrl(info.kind, e.id), search }} onClick={(ev) => ev.stopPropagation()} className="hover:text-primary">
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
                </div>
            ) : (
                <Say>nothing here matches{all ? '' : ' in the books we use'}.</Say>
            )}
        </div>
    );
}

function EntryPanel({ entry }: { entry: Entry }) {
    const info = KIND_BY_ID[entry.kind];
    const { search } = useFilters();
    const price = priceText(entry);
    return (
        <article className="cut-frame space-y-3 p-4 text-sm @6xl:sticky @6xl:top-4">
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
                <Button asChild variant="outline" size="sm">
                    <Link to={{ pathname: compendiumUrl(entry.kind), search }}>Close</Link>
                </Button>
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
            {checkWithGm(entry) && (
                <p className="border-l-3 border-destructive bg-destructive/10 px-3 py-2 text-xs">
                    <Text>{"**Check with the GM first.** Solo of Fortune 2045's own GM WARNING: its gear is above most Street Level campaigns. Allowing it pushes the game toward mercenary stories, so the GM may keep it to a one-off or rule it out (Interface RED vol. 5 p. 105)."}</Text>
                </p>
            )}
            {entry.errata && <p className="border-l-3 border-accent bg-muted/40 px-3 py-2 text-xs"><Text>{`**Errata:** ${entry.errata}`}</Text></p>}
            <p className="font-mono text-xs text-muted-foreground">{entry.sources.map((s) => `${BOOKS[s.book].title}${s.page ? ` p. ${s.page}` : ''}`).join(' · ')}</p>
            {!inPlay(entry) && <p className="text-xs text-accent">From a book the campaign doesn't use: at the GM's say.</p>}
        </article>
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
