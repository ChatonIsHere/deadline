import type { Column, KindInfo } from './compendium';
import type { Entry } from './compendium/types';
import { shownText } from './mentions';
import type { CrewItem } from './schemas';

// The sidebar (pages/panel.tsx): what it copies, as plain text.

/** The quick reference's inline markup (components/ref-text.tsx) as plain text: `a roll`, **bold**, *emphasis*, [a link](/x), {tone|a tag} */
export const plain = (text: string) =>
    text
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*(.+?)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\{(?:ice|good|warn|pill)\|([^}]+)\}/g, '$1');

/** A fact about an entry: a label and its value */
export type FactRow = [label: string, value: string];

/** A compendium entry's facts, as its table shows them: its category, columns and price */
export function entryRows(entry: Entry, info: Pick<KindInfo, 'one' | 'columns'>, price: string | undefined): FactRow[] {
    const columns = info.columns as Column[];
    return [
        ['Type', `${info.one[0].toUpperCase()}${info.one.slice(1)}${entry.category ? `, ${entry.category}` : ''}`],
        ...columns.flatMap(({ label, value }): FactRow[] => {
            const v = value(entry);
            return v == null || v === '' ? [] : [[label, plain(String(v))]];
        }),
        ...(price ? ([['Cost', price]] as FactRow[]) : []),
    ];
}

export function entryText(entry: Entry, rows: FactRow[]): string {
    return [entry.name, ...rows.map(([label, value]) => `${label}: ${value}`), '', plain(entry.text)].join('\n').trim();
}

/** "3× Heavy Pistol (the spare)" */
export const itemText = (item: Pick<CrewItem, 'name' | 'quantity' | 'description'>) => `${item.quantity}× ${item.name}${item.description.trim() ? ` (${shownText(item.description.trim())})` : ''}`;
