import type { ReactNode } from 'react';
import { BOOKS, CHECK_WITH_GM, checkWithGm, type Entry, inPlay, KIND_BY_ID, KINDS, type MartialArt, type Npc, priceText } from '@shared/compendium';
import { Gallery, type GalleryPicture } from '@/components/art';
import { Text } from '@/components/ref-text';
import { headingClass, overlineClass } from '@/components/ui/card';
import { artPreviewUrl, artThumbUrl, artUrl } from '@/lib/api';
import { homebrewOf, useWithHomebrew } from '@/lib/homebrew';
import { COMPENDIUM_ART } from '@/reference/compendium-art';

// One entry in full: beside its table, as a player writes one, and as an admin looks one over.

/** The compendium's tables, with players' approved entries in them */
export const useKinds = () => useWithHomebrew(KINDS);

/** Its tags, and Check with GM on anything above the campaign's level (Solo of Fortune) */
export const tags = (e: Entry) => (e.tags ?? []).map((t) => ` {pill|${t}}`).join('') + (checkWithGm(e) ? ` {warn|${CHECK_WITH_GM}}` : '');

/** An entry's pictures: the one its player gave it, or the book's, in assets/compendium-art (the first <id>.webp, then <id>~2.webp...) */
function pictures(entry: Entry): GalleryPicture[] {
    const homebrew = homebrewOf(entry);
    if (homebrew) return homebrew.imageId ? [{ key: homebrew.imageId, full: artUrl(homebrew.imageId), preview: artPreviewUrl(homebrew.imageId), thumb: artThumbUrl(homebrew.imageId) }] : [];
    return Array.from({ length: COMPENDIUM_ART[`${entry.kind}/${entry.id}`] ?? 0 }, (_, i) => {
        const url = `/compendium-art/${entry.kind}/${entry.id}${i ? `~${i + 1}` : ''}.webp`;
        return { key: url, full: url, preview: url, thumb: url };
    });
}

/** The whole entry, with any buttons for it beside its name */
export function EntryView({ entry, actions }: { entry: Entry; actions?: ReactNode }) {
    const info = KIND_BY_ID[entry.kind];
    const price = priceText(entry);
    const homebrew = homebrewOf(entry);
    return (
        <>
            <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1 basis-40 wrap-anywhere">
                    <p className={overlineClass}>
                        {info.one} · {entry.category}
                    </p>
                    <h2 className="text-xl text-primary">
                        <Text>{entry.name + tags(entry)}</Text>
                    </h2>
                    {entry.aka?.length ? <p className="text-xs text-muted-foreground">Also: {entry.aka.join(', ')}</p> : null}
                </div>
                {actions && <div className="ml-auto flex shrink-0 gap-2">{actions}</div>}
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
            <p className="font-mono text-xs text-muted-foreground">{entry.sources.map((s) => `${BOOKS[s.book].title}${s.page ? ` p. ${s.page}` : ''}`).join(' · ') + (homebrew ? ` by ${homebrew.by}` : '')}</p>
            {!inPlay(entry) && <p className="text-xs text-accent">From a book the campaign doesn't use: at the GM's say.</p>}
            {/* As wide as the side column even when the entry has the page to itself */}
            <div className={entry.kind === 'npcs' ? 'max-w-xs' : 'max-w-md'}>
                {/* NPCs are people, standing: the runner pages' tall frame. Things are mostly wide */}
                <Gallery bare title fit={entry.kind !== 'npcs'} pictures={pictures(entry)} name={entry.name} />
            </div>
        </>
    );
}

/** A martial art's special moves, each with what it needs, its roll and what it does */
function Moves({ moves }: { moves: MartialArt['moves'] }) {
    return (
        <section className="space-y-2">
            <h3 className={headingClass}>Special moves</h3>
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
            <h3 className={headingClass}>Floors</h3>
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

