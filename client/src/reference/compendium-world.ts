import { compendiumUrl, type Entry, findEntry, inPlay, KIND_BY_ID, type Kind } from '@shared/compendium';
import { itemName } from './from-compendium';
import type { RefBlock, RefTable } from './types';

// Tables for the setting pages (factions, people, music, lore, spells), built from the compendium so each fact
// lives once. An entry's text can hold labelled paragraphs, one per line: "**2045**: …", "**Colours and marks**: …";
// the first, unlabelled paragraph is its summary. A table picks the parts it shows.

type Of<K extends Kind> = Extract<Entry, { kind: K }>;

/** The paragraphs of an entry's text after its label, by label: "**2070s**: Santo Domingo…" is part 2070s */
function parts(text: string): { summary: string; parts: Map<string, string> } {
    const out = new Map<string, string>();
    const summary: string[] = [];
    for (const line of text.split('\n')) {
        // "**Label**: …" or "**Label** {warn|Mission Kit}: …"
        const m = /^\*\*([^*]+)\*\*(?: \{[^}]*\})*: (.*)$/.exec(line);
        if (m) out.set(m[1], m[2]);
        else if (!out.size) summary.push(line);
    }
    return { summary: summary.join('\n'), parts: out };
}

/** The paragraph labelled `label`, without the label */
export const part = (e: Entry, label: string): string | undefined => parts(e.text).parts.get(label);

/** Whether the text has the labelled paragraph */
export const hasPart = (e: Entry, label: string) => part(e, label) != null;

/** The first, unlabelled paragraph */
export const summary = (e: Entry): string => parts(e.text).summary;

/** "2045: North Heywood. 2070s: Santo Domingo" → the bit for one era (the whole when it names no era) */
export function eraOf(s: string | undefined, era: string): string | undefined {
    if (!s) return s;
    if (!/(^|\. )\d{4}s?: /.test(s)) return s;
    const m = new RegExp(`(?:^|\\. )${era}: (.*?)(?=\\. \\d{4}s?: |$)`).exec(s);
    return m?.[1];
}

/** Sort by name, ignoring a leading "The" and quotes */
export const byName = (a: Entry, b: Entry) => sortKey(a.name).localeCompare(sortKey(b.name), 'en');
const sortKey = (s: string) => s.replace(/^(The |the )/, '').replace(/^["“']/, '');

/** The entries of a kind (in play), filtered */
export const entriesOf = <K extends Kind>(kind: K, filter?: (e: Of<K>) => boolean): Of<K>[] => (KIND_BY_ID[kind].entries as Of<K>[]).filter((e) => inPlay(e) && (!filter || filter(e)));

/** Entries by kind and id, in this order; a missing one is a mistake, so it throws */
export function pick(...refs: [Kind, string][]): Entry[] {
    return refs.map(([kind, id]) => {
        const e = findEntry(kind, id);
        if (!e) throw new Error(`No compendium entry ${kind}/${id}`);
        return e;
    });
}

export interface WorldColumn<E extends Entry = Entry> {
    head: string;
    /** Text (inline markup) or nothing, which shows a dash */
    cell: (e: E) => string | number | undefined;
}

export interface WorldTableOptions {
    /** Columns of numbers, centred (counting the name column) */
    num?: number[];
    /** Where the name column goes (default first) */
    nameAt?: number;
}

/** A table of entries of any kind: the linked name, then the columns */
export function worldTable<E extends Entry>(entries: E[], nameHead: string, columns: WorldColumn<E>[], opts: WorldTableOptions = {}): RefTable {
    const at = opts.nameAt ?? 0;
    const insert = <T>(list: T[], v: T) => [...list.slice(0, at), v, ...list.slice(at)];
    return {
        head: insert(
            columns.map((c) => c.head),
            nameHead,
        ),
        rows: entries.map((e) =>
            insert(
                columns.map((c) => {
                    const v = c.cell(e);
                    return v == null || v === '' ? '—' : String(v);
                }),
                itemName(e),
            ),
        ),
        ...(opts.num ? { num: opts.num } : {}),
    };
}

/** The same, as a block */
export const worldBlock = <E extends Entry>(entries: E[], nameHead: string, columns: WorldColumn<E>[], opts?: WorldTableOptions): RefBlock => ({ table: worldTable(entries, nameHead, columns, opts) });

// ---- The setting page's tables (night-city.ts) ----

type Faction = Of<'factions'>;
const factions = (filter: (e: Faction) => boolean) => entriesOf('factions', filter).sort(byName);
const baseOf = (e: Entry) => ('base' in e ? e.base : undefined) ?? part(e, 'Base');
const leaderOf = (e: Entry) => ('leader' in e ? e.leader : undefined);

/** The 2070s gangs: turf and what they are now */
export const gangsNowBlock = (): RefBlock =>
    worldBlock(factions((e) => e.category === 'Gang' && hasPart(e, '2070s')), 'Gang', [
        { head: 'Turf', cell: (e) => eraOf(e.base, '2070s') },
        { head: 'What they are', cell: (e) => part(e, '2070s') },
    ]);

const eraLabel = (e: Entry) => (hasPart(e, '2070s') ? (hasPart(e, '2045') ? '2045 → 2070s' : '2070s') : '2045');

/** Every gang, both eras (and the nomad packs that run like gangs) */
export const gangsBlock = (): RefBlock =>
    worldBlock(factions((e) => e.category === 'Gang' || hasPart(e, 'Colours and marks')), 'Gang', [
        { head: 'Era', cell: eraLabel },
        { head: 'Turf', cell: (e) => e.base },
        {
            head: 'What they do',
            cell: (e) => {
                const then = part(e, '2045');
                if (!hasPart(e, '2070s')) return then ?? summary(e);
                return then ? `${then} {warn|Mission Kit} In the 2070s: [more](#gangs-now).` : `${summary(e)} [More](#gangs-now).`;
            },
        },
        { head: 'Colours and marks', cell: (e) => part(e, 'Colours and marks') },
    ]);

/** The Danger Gal Dossier's other factions: crews, a band, a news team */
export const othersOnFileBlock = (): RefBlock =>
    worldBlock(
        pick(['factions', 'danger-gal-puma-squad'], ['music', 'the-digital-divas'], ['factions', 'edgerunners'], ['factions', 'team-monster'], ['factions', 'trauma-team-squad-nc4-2'], ['factions', 'fiona-hayes-net54-team']),
        'Faction',
        [
            { head: 'What they are', cell: (e) => [summary(e), part(e, 'Danger Gal Dossier')].filter(Boolean).join(' ') },
            { head: 'Base', cell: baseOf },
            { head: 'Want', cell: (e) => part(e, 'Want') },
        ],
    );

/** The syndicates, 2045 */
export const crimeBlock = (): RefBlock =>
    worldBlock(factions((e) => e.category === 'Organised crime'), 'Outfit', [
        { head: 'Leader', cell: (e) => e.leader },
        { head: 'Business', cell: (e) => part(e, '2045') ?? summary(e) },
        { head: 'Where', cell: (e) => e.base },
        { head: 'Marks', cell: (e) => part(e, 'Marks') },
        { head: 'Enforcers', cell: (e) => part(e, 'Enforcers') },
    ]);

/** Everyone with police powers somewhere, 2045 */
export const securityBlock = (): RefBlock =>
    worldBlock(factions((e) => hasPart(e, 'Policing')), 'Provider', [
        { head: 'Leader, HQ', cell: (e) => part(e, 'Leader, HQ') ?? [e.leader, part(e, 'HQ')].filter(Boolean).join(', ') },
        { head: 'Covers', cell: (e) => part(e, 'Policing') },
        { head: "How they're armed", cell: (e) => part(e, 'Armed') },
    ]);

/** The major Corps of the Time of the Red */
export const corpsBlock = (): RefBlock =>
    worldBlock(factions((e) => hasPart(e, 'Staff')), 'Corp', [
        { head: 'Business', cell: (e) => e.business },
        { head: 'HQ and offices', cell: (e) => e.base },
        { head: 'Chief / Face', cell: (e) => e.leader },
        { head: 'Staff', cell: (e) => part(e, 'Staff') },
        { head: 'Worth knowing', cell: (e) => part(e, '2045') ?? summary(e) },
    ]);

/** The 2070s megacorps, as cards */
export const corpsNowBlock = (): RefBlock => ({
    cards: factions((e) => e.category === 'Megacorp' && hasPart(e, '2070s')).map((e) => ({ title: `[${e.name}](${compendiumUrl(e.kind, e.id)})`, blocks: [{ p: part(e, '2070s') ?? summary(e) }] })),
});

/** 100 Logos' names (and a screamsheet and a toy maker it missed) */
export const brandsBlock = (): RefBlock => {
    const logos = (e: Entry) => e.sources.some((s) => s.book === 'logos');
    const entries = [...entriesOf('factions', (e) => logos(e) || e.id === 'augmented-eye' || e.id === 'concept-mechanics'), ...entriesOf('music', logos)].sort(byName);
    return worldBlock(entries, 'Name', [
        { head: 'Kind', cell: (e) => (e.kind === 'music' ? 'Band' : e.category) },
        { head: 'What it is', cell: summary },
    ]);
};

/** The City Council's Advisory Seats, 2045 */
export const advisorySeatsBlock = (): RefBlock =>
    worldBlock(factions((e) => hasPart(e, 'Council seat')), 'Advisory Seat', [
        { head: 'What it is', cell: summary },
        { head: 'Seat held by', cell: (e) => part(e, 'Council seat') },
    ]);

/** The nomad nations, 2045 */
export const nomadNationsBlock = (): RefBlock =>
    worldBlock(factions((e) => e.category === 'Nomad nation'), 'Nation', [{ head: 'What they do {pill|SPM}', cell: (e) => [summary(e), part(e, '2045')].filter(Boolean).join(' ') }]);

/** A person's role, and what they're known for in an era; an NPC's from the reference, since its entry is a stat block */
type Known = Record<string, { role?: string; known: string }>;
const role = (e: Entry, npc: Known) => npc[e.id]?.role ?? ('role' in e ? e.role : undefined);
const known = (e: Entry, era: string, npc: Known) => (e.kind === 'npcs' ? npc[e.id]?.known : (part(e, era) ?? summary(e)));

/** People, by kind and id in order: Name, (Role), Known for */
export const peopleBlock = (refs: [Kind, string][], era: string, npc: Known = {}, withRole = true): RefBlock =>
    worldBlock(pick(...refs), 'Name', [...(withRole ? [{ head: 'Role', cell: (e: Entry) => role(e, npc) }] : []), { head: 'Known for', cell: (e: Entry) => known(e, era, npc) }]);

/** Bylines: the Media and their beat */
export const bylinesBlock = (refs: [Kind, string][], npc: Known = {}): RefBlock => worldBlock(pick(...refs), 'Media', [{ head: 'Beat', cell: (e) => (e.kind === 'npcs' ? npc[e.id]?.known : summary(e)) }]);

/** The radio dial, frequency first */
export const radioBlock = (): RefBlock =>
    worldBlock(
        entriesOf('music', (e) => e.category === 'Radio station'),
        'Station',
        [
            { head: 'FM', cell: (e) => part(e, 'FM') },
            { head: 'Plays', cell: (e) => e.genre },
            { head: 'Where, who', cell: (e) => part(e, 'Where') },
        ],
        { nameAt: 1, num: [0] },
    );
