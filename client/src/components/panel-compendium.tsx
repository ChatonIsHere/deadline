import { type Entry, type KindInfo, priceText } from '@shared/compendium';
import { entryRows, entryText, plain } from '@shared/panel';
import { useDeferredValue, useMemo, useState } from 'react';
import { Say } from '@/components/common';
import { useKinds } from '@/components/compendium-entry';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { searchable } from '@/lib/utils';
import { CopyButton } from '@/pages/panel';
import { ReferenceResults } from '@/pages/reference';

// The sidebar's books (pages/panel.tsx): find a compendium entry and copy it, or search the quick
// reference. Its own file, as both are big: it loads when the tab's opened.

/** Most entries listed for one search */
const MOST = 30;

interface Found {
    entry: Entry;
    info: KindInfo;
}

export default function PanelBooks() {
    const [book, setBook] = useState(() => localStorage.getItem('deadline-panel-book') ?? 'compendium');
    return (
        <Tabs
            value={book}
            onValueChange={(b) => {
                setBook(b);
                localStorage.setItem('deadline-panel-book', b);
            }}
        >
            <TabsList className="mb-3">
                {/* Two, so they share the width */}
                <TabsTrigger value="compendium" className="flex-1">
                    Compendium
                </TabsTrigger>
                <TabsTrigger value="reference" className="flex-1">
                    Quick reference
                </TabsTrigger>
            </TabsList>
            <TabsContent value="compendium">
                <Compendium />
            </TabsContent>
            <TabsContent value="reference">
                <Reference />
            </TabsContent>
        </Tabs>
    );
}

function Compendium() {
    const kinds = useKinds();
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState<Found | null>(null);
    const q = searchable(search).trim();
    const found = useMemo(() => {
        if (q.length < MIN_SEARCH) return [];
        const words = q.split(/\s+/);
        const hits: (Found & { rank: number })[] = [];
        for (const info of kinds)
            for (const entry of info.entries) {
                const name = searchable(entry.name);
                const all = `${name} ${searchable([...(entry.aka ?? []), entry.category].join(' '))}`;
                if (!words.every((w) => all.includes(w))) continue;
                hits.push({ entry, info, rank: name.startsWith(q) ? 0 : words.every((w) => name.includes(w)) ? 1 : 2 });
            }
        return hits.sort((a, b) => a.rank - b.rank || a.entry.name.localeCompare(b.entry.name, 'en')).slice(0, MOST);
    }, [kinds, q]);

    return (
        <div className="space-y-3">
            <div>
                <Label htmlFor="panel-compendium">Search the compendium</Label>
                <Input
                    id="panel-compendium"
                    type="search"
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setOpen(null);
                    }}
                    placeholder="e.g. Heavy Pistol"
                />
            </div>
            {open ? (
                <EntryCard found={open} onBack={() => setOpen(null)} />
            ) : q.length < MIN_SEARCH ? (
                <Say>type three letters or more.</Say>
            ) : !found.length ? (
                <Say>nothing like that in the books.</Say>
            ) : (
                <ul className="divide-y divide-border border-y border-border">
                    {found.map((f) => (
                        <li key={`${f.info.kind}/${f.entry.id}`}>
                            <button
                                type="button"
                                onClick={() => setOpen(f)}
                                className="flex min-h-10 w-full cursor-pointer flex-col items-start px-2 py-1.5 text-left outline-none hover:bg-muted focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]"
                            >
                                <span className="break-words text-primary">{f.entry.name}</span>
                                <span className="text-xs text-muted-foreground">
                                    {f.info.one}, {f.entry.category}
                                </span>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function EntryCard({ found: { entry, info }, onBack }: { found: Found; onBack: () => void }) {
    const rows = entryRows(entry, info, priceText(entry));
    return (
        <Card className="space-y-3">
            <CardTitle>{entry.name}</CardTitle>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                {rows.map(([label, value]) => (
                    <div key={label} className="contents">
                        <dt className={overlineClass}>{label}</dt>
                        <dd className="min-w-0 break-words">{value}</dd>
                    </div>
                ))}
            </dl>
            <p className="whitespace-pre-line">{plain(entry.text)}</p>
            <div className="flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={onBack}>
                    Back
                </Button>
                <CopyButton text={entryText(entry, rows)}>Copy text</CopyButton>
            </div>
        </Card>
    );
}

/** The quick reference, searched as on its own page. Its links open it on Deadline. */
function Reference() {
    const [search, setSearch] = useState('');
    const deferred = useDeferredValue(search);
    return (
        <div className="space-y-3">
            <div>
                <Label htmlFor="panel-reference">Search the quick reference</Label>
                <Input id="panel-reference" type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="e.g. autofire" />
            </div>
            {searchable(deferred).trim().length < MIN_SEARCH ? <Say>type three letters or more.</Say> : <ReferenceResults text={deferred} dice={false} />}
        </div>
    );
}
