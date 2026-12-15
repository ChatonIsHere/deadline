import type { Column, KindInfo } from './compendium';
import type { Entry } from './compendium/types';
import { shownText } from './mentions';
import type { CrewItem, GigView } from './schemas';

// The Roll20 panel (pages/panel.tsx): what it copies, as plain text, and as Roll20's default roll
// template for its chat. Nothing here touches Roll20: the player pastes it there themselves.

/** The quick reference's inline markup (components/ref-text.tsx) as plain text: `a roll`, **bold**, *emphasis*, [a link](/x), {tone|a tag} */
export const plain = (text: string) =>
    text
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\{(?:ice|good|warn|pill)\|([^}]+)\}/g, '$1');

/** A row of a Roll20 card: a label and its value */
export type CardRow = [label: string, value: string];

/** A dice roll on its own ("3d6", "2d6+2"): Roll20 rolls it in the card when it's wrapped as an inline roll */
const DICE = /^\d*d\d+(?:\s*[+-]\s*\d+)?$/i;

/** What can't go in a template's {{label=value}}: braces that would end it early, and new lines, which would send it half done */
const safe = (text: string) => text.replace(/\{\{|\}\}/g, (b) => b.split('').join(' ')).replace(/\[\[|\]\]/g, (b) => b.split('').join(' ')).replace(/\s*\n\s*/g, ' ').trim();

/**
 * A card for Roll20's chat in its default roll template: `&{template:default} {{name=…}} {{Label=value}}`.
 * Dice in a value are rolled when it's sent.
 */
export function roll20Card(name: string, rows: CardRow[]): string {
    const cells = rows.filter(([, v]) => v.trim()).map(([label, value]) => {
        const v = safe(value);
        return `{{${safe(label)}=${DICE.test(v) ? `[[${v.replace(/\s+/g, '')}]]` : v}}}`;
    });
    return [`&{template:default} {{name=${safe(name)}}}`, ...cells].join(' ');
}

/** A compendium entry's facts, as its table shows them: its category, columns and price */
export function entryRows(entry: Entry, info: Pick<KindInfo, 'one' | 'columns'>, price: string | undefined): CardRow[] {
    const columns = info.columns as Column[];
    return [
        ['Type', `${info.one[0].toUpperCase()}${info.one.slice(1)}${entry.category ? `, ${entry.category}` : ''}`],
        ...columns.flatMap(({ label, value }): CardRow[] => {
            const v = value(entry);
            return v == null || v === '' ? [] : [[label, plain(String(v))]];
        }),
        ...(price ? ([['Cost', price]] as CardRow[]) : []),
    ];
}

export function entryText(entry: Entry, rows: CardRow[]): string {
    return [entry.name, ...rows.map(([label, value]) => `${label}: ${value}`), '', plain(entry.text)].join('\n').trim();
}

export function entryCard(entry: Entry, rows: CardRow[]): string {
    return roll20Card(entry.name, [...rows, ['Notes', plain(entry.text)]]);
}

/** "3× Heavy Pistol (the spare)" */
export const itemText = (item: Pick<CrewItem, 'name' | 'quantity' | 'description'>) => `${item.quantity}× ${item.name}${item.description.trim() ? ` (${shownText(item.description.trim())})` : ''}`;

/** The objectives a player can read: the primary ones, then the others with their bonuses. Secret ones are left out. */
function objectives(gig: Pick<GigView, 'primaryObjective' | 'objectives'>): string[] {
    const bonus = (o: GigView['objectives'][number]) => (o.bonus ? ` (+${o.bonus.toLocaleString('en-GB')}eb${o.each ? ' each' : ''})` : '');
    return [...gig.primaryObjective.map((o) => `- ${shownText(o)}`), ...gig.objectives.filter((o) => !o.secret && o.text.trim()).map((o) => `- ${shownText(o.text)}${bonus(o)}`)];
}

export function gigText(gig: Pick<GigView, 'name' | 'location' | 'brief' | 'primaryObjective' | 'objectives'>): string {
    const list = objectives(gig);
    return [gig.name, ...(gig.location ? [`Where: ${shownText(gig.location)}`] : []), '', shownText(gig.brief).trim(), ...(list.length ? ['', 'Objectives:', ...list] : [])]
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

export function gigCard(gig: Pick<GigView, 'name' | 'location' | 'primaryObjective' | 'objectives'>): string {
    return roll20Card(gig.name, [
        ['Where', shownText(gig.location ?? '')],
        ['Objectives', objectives(gig).map((o) => o.slice(2)).join('; ')],
    ]);
}
