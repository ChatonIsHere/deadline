import { type Entry, type KindInfo, priceText } from '@shared/compendium';
import { entryCard, entryRows, entryText, plain } from '@shared/panel';
import { useMemo, useState } from 'react';
import { Say } from '@/components/common';
import { useKinds } from '@/components/compendium-entry';
import { Button } from '@/components/ui/button';
import { Card, CardTitle, overlineClass } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { MIN_SEARCH } from '@/components/ui/tag-input';
import { searchable } from '@/lib/utils';
import { CopyButton } from '@/pages/panel';

// The Roll20 panel's compendium (pages/panel.tsx): find an entry and copy it, as text or as a card
// for Roll20's chat. Its own file, as the compendium is big: it loads when the tab's opened.

/** Most entries listed for one search */
const MOST = 30;

interface Found {
    entry: Entry;
    info: KindInfo;
}

export default function PanelCompendium() {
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
            {/* Plain: its links would take the panel away from itself */}
            <p className="whitespace-pre-line">{plain(entry.text)}</p>
            <div className="flex flex-wrap justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={onBack}>
                    Back
                </Button>
                <CopyButton text={entryText(entry, rows)}>Copy text</CopyButton>
                <CopyButton text={entryCard(entry, rows)} variant="default" toastText="copied. paste it in Roll20's chat.">
                    Copy for Roll20
                </CopyButton>
            </div>
        </Card>
    );
}
