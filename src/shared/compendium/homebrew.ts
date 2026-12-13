import { z } from 'zod';
import { toSlug } from '../slug';
import type { Entry } from './types';

// The compendium's entries players make. An admin approves each one, and each change to one; then
// it's in its table like any other, from the "homebrew" book. The fields of each kind are listed
// once, here: the server checks an entry against them and the form is drawn from them.
// Types only from the compendium itself, so this doesn't load its data.

/** The tables players can add to: things you can own */
export const HOMEBREW_KINDS = ['weapons', 'ammo', 'attachments', 'armor', 'cyberware', 'gear', 'drugs', 'vehicles', 'drones', 'vehicle-upgrades', 'programs', 'hardware'] as const satisfies readonly Entry['kind'][];
export type HomebrewKind = (typeof HOMEBREW_KINDS)[number];
export const isHomebrewKind = (kind: string | null | undefined): kind is HomebrewKind => (HOMEBREW_KINDS as readonly (string | null | undefined)[]).includes(kind);

/** Most entries (new ones and changes) one player can have waiting for an admin */
export const MAX_WAITING = 10;
export const MAX_REASON = 500;

export interface EntryField {
    key: string;
    label: string;
    /** line: one line. text: several. number: a whole one. choice: one of `options`. yes: a tick box. list: several short ones. */
    type: 'line' | 'text' | 'number' | 'choice' | 'yes' | 'list';
    required?: boolean;
    /** line, text: characters. number: the most it can be. list: characters for each. */
    max?: number;
    options?: readonly string[];
    /** line: offer what other entries of the table say as it's typed */
    suggest?: boolean;
    placeholder?: string;
    help?: string;
}

const line = (key: string, label: string, more: Partial<EntryField> = {}): EntryField => ({ key, label, type: 'line', max: 80, ...more });
const number = (key: string, label: string, max: number, more: Partial<EntryField> = {}): EntryField => ({ key, label, type: 'number', max, ...more });

/** Most things in a list (tags, what ammunition fits) */
const MAX_LIST = 12;

const FIRST: EntryField[] = [line('name', 'Name', { required: true }), line('category', 'Category', { required: true, suggest: true, max: 60, help: 'the group it goes in, like the ones already in the table. type three letters to see them.' })];
const LAST: EntryField[] = [
    number('cost', 'Price', 100_000_000, { help: "in eddies. leave it empty if it isn't for sale." }),
    line('unit', 'Price is for', { suggest: true, placeholder: 'e.g. per 10', help: "only when the price isn't for one: per 10, a month." }),
    { key: 'tags', label: 'Tags', type: 'list', max: 30, placeholder: 'e.g. Exotic, Smart', help: 'keywords shown beside its name, with a comma between each.' },
    { key: 'text', label: 'What it does', type: 'text', required: true, max: 4000, help: 'the rules for it. **two stars** make bold, *one* makes italics, and [a name](/compendium/weapons/heavy-pistol) links to another entry.' },
];

const OWN: Record<HomebrewKind, EntryField[]> = {
    weapons: [
        line('dmg', 'Damage', { required: true, max: 40, placeholder: 'e.g. 3d6' }),
        line('skill', 'Skill', { required: true, suggest: true, placeholder: 'e.g. Handgun' }),
        number('rof', 'ROF', 10, { required: true }),
        number('mag', 'Magazine', 10_000, { help: 'leave it empty for melee and thrown weapons.' }),
        { key: 'hands', label: 'Hands', type: 'choice', options: ['1', '2'], required: true },
        { key: 'concealable', label: 'Can be concealed', type: 'yes' },
    ],
    ammo: [{ key: 'fits', label: 'Fits', type: 'list', required: true, max: 60, placeholder: 'e.g. Heavy Pistol, SMG', help: 'what loads it, with a comma between each.' }],
    attachments: [line('fits', 'Fits', { required: true, suggest: true, max: 200, placeholder: 'e.g. Any ranged weapon' }), number('slots', 'Slots it takes', 20, { required: true })],
    armor: [
        number('sp', 'SP', 100, { required: true }),
        number('penalty', 'Penalty', 20, { required: true, help: 'what it takes off REF, DEX and MOVE. 0 for none.' }),
        { key: 'location', label: 'Worn', type: 'choice', options: ['Body', 'Head', 'Body or head', 'Shield'], required: true },
        number('hp', 'HP', 1000, { help: 'shields only.' }),
    ],
    cyberware: [
        line('install', 'Install', { required: true, suggest: true, placeholder: 'e.g. Clinic', help: 'where it goes in: Mall, Clinic, Hospital or N/A.' }),
        line('hl', 'Humanity Loss', { required: true, max: 40, placeholder: 'e.g. 7 (2d6)' }),
        number('slots', 'Slots it takes', 20),
        number('holds', 'Slots it has', 50, { help: 'for a foundation, like a Cyberarm.' }),
        line('needs', 'Needs', { suggest: true, max: 200, placeholder: 'e.g. Neural Link' }),
    ],
    gear: [],
    drugs: [
        { key: 'primary', label: 'Effect', type: 'text', required: true, max: 1000, help: 'what a dose does while it lasts.' },
        { key: 'secondary', label: 'Secondary', type: 'text', max: 1000, help: 'the DV to resist addiction or side effects, and what failing does.' },
        line('duration', 'Lasts', { suggest: true }),
    ],
    vehicles: [
        { key: 'medium', label: 'Medium', type: 'choice', options: ['Land', 'Sea', 'Air', 'Space'], required: true },
        number('sdp', 'SDP', 10_000, { required: true }),
        number('sp', 'SP', 100),
        number('seats', 'Seats', 1000),
        number('combatSpeed', 'Combat speed', 1000, { help: 'its MOVE in combat.' }),
        line('topSpeed', 'Top speed', { suggest: true, placeholder: 'e.g. 100 mph (161 kph)' }),
    ],
    drones: [{ key: 'stats', label: 'Stats', type: 'text', required: true, max: 1000, placeholder: 'e.g. SDP 20, MOVE 6, Combat Number 12' }],
    'vehicle-upgrades': [line('fits', 'Fits', { required: true, suggest: true, max: 200, placeholder: 'e.g. Any land vehicle' })],
    programs: [
        number('atk', 'ATK', 100, { required: true }),
        number('def', 'DEF', 100, { required: true }),
        number('rez', 'REZ', 1000, { required: true }),
        number('per', 'PER', 100, { help: 'Black ICE only.' }),
        number('spd', 'SPD', 100, { help: 'Black ICE only.' }),
    ],
    hardware: [number('slots', 'Slots', 50, { help: "what it takes in a cyberdeck, or a deck's own." })],
};

/** A kind's fields, in the order the form asks for them */
export const entryFields = (kind: HomebrewKind): EntryField[] => [...FIRST, ...OWN[kind], ...LAST];

export type EntryValue = string | number | boolean | string[];
/** What an entry says, by field. Fields left empty aren't in it. */
export type EntryData = Record<string, EntryValue>;

const tidy = (value: string, lines: boolean) => (lines ? value.replace(/\r\n?/g, '\n') : value.replace(/\s+/g, ' ')).trim();

/**
 * One field's value, checked and tidied: what's kept, or what's wrong with it. Nothing for an
 * empty one that needn't be filled in. Takes what the form has (numbers as text) and what's stored.
 */
function readField(f: EntryField, raw: unknown): { value?: EntryValue; error?: string } {
    if (f.type === 'yes') return { value: raw === true };
    if (f.type === 'list') {
        const items = (Array.isArray(raw) ? raw : typeof raw === 'string' ? raw.split(',') : [])
            .filter((i): i is string => typeof i === 'string')
            .map((i) => tidy(i, false))
            .filter(Boolean);
        const list = items.filter((i, at) => items.indexOf(i) === at);
        if (!list.length) return f.required ? { error: 'Fill this in.' } : {};
        if (list.length > MAX_LIST) return { error: `${MAX_LIST} at most.` };
        if (list.some((i) => i.length > f.max!)) return { error: `${f.max} characters at most for each.` };
        return { value: list };
    }
    const text = typeof raw === 'number' ? String(raw) : typeof raw === 'string' ? tidy(raw, f.type === 'text') : '';
    if (!text) return f.required ? { error: f.type === 'choice' ? 'Pick one.' : 'Fill this in.' } : {};
    if (f.type === 'number') {
        if (!/^\d+$/.test(text)) return { error: 'A whole number, 0 or more.' };
        const n = Number(text);
        return n > f.max! ? { error: `${f.max!.toLocaleString('en-GB')} at most.` } : { value: n };
    }
    if (f.type === 'choice') return f.options!.includes(text) ? { value: text } : { error: 'Pick one.' };
    return text.length > f.max! ? { error: `${f.max} characters at most.` } : { value: text };
}

/** Checks what was filled in: what to keep, and what's wrong by field (empty when it's all fine). Anything that isn't one of the kind's fields is dropped. */
export function readEntry(kind: HomebrewKind, raw: Record<string, unknown>): { data: EntryData; errors: Record<string, string> } {
    const data: EntryData = {};
    const errors: Record<string, string> = {};
    for (const f of entryFields(kind)) {
        const { value, error } = readField(f, raw[f.key]);
        if (error) errors[f.key] = error;
        else if (value !== undefined) data[f.key] = value;
    }
    return { data, errors };
}

/** Sending one in, or a change to one. */
export const homebrewInput = z
    .object({
        kind: z.enum(HOMEBREW_KINDS),
        data: z.record(z.string(), z.unknown()),
        imageId: z.uuid().nullable(),
        /** A change: the version it was made from, so it doesn't undo one made since */
        version: z.number().int().optional(),
    })
    .transform((input, ctx) => {
        const { data, errors } = readEntry(input.kind, input.data);
        const fields = entryFields(input.kind);
        for (const [key, message] of Object.entries(errors)) ctx.addIssue({ code: 'custom', path: [key], message: `${fields.find((f) => f.key === key)!.label}: ${message}` });
        return { ...input, data };
    });
export type HomebrewInput = z.infer<typeof homebrewInput>;

/** Answering one: `version` is the one the admin was looking at, so a change sent in meanwhile isn't answered unseen. */
export const homebrewApproval = z.object({ version: z.number().int() });
export type HomebrewApproval = z.infer<typeof homebrewApproval>;
export const homebrewRefusal = homebrewApproval.extend({ reason: z.string().trim().min(1, 'Say why, so they can fix it.').max(MAX_REASON) });
export type HomebrewRefusal = z.infer<typeof homebrewRefusal>;

/** "hb-silent-judge": what its link ends in. The start keeps it clear of the books' entries. */
export const homebrewSlug = (name: string) => `hb-${toSlug(name).replace(/[_-]+/g, '-').replace(/^-|-$/g, '') || 'entry'}`;

/** One version of an entry: what it says, and its picture */
export interface HomebrewVersion {
    data: EntryData;
    imageId: string | null;
}

/** An approved entry, as everyone sees it */
export interface HomebrewLive extends HomebrewVersion {
    id: string;
    kind: HomebrewKind;
    slug: string;
    by: string;
    byId: string;
    version: number;
}

/** An entry as its player and the admins see it: what's in the compendium, and what's sent in */
export interface HomebrewMade {
    id: string;
    kind: HomebrewKind;
    slug: string;
    by: string;
    byId: string;
    /** In the compendium now. Null until it's approved the first time. */
    live: HomebrewVersion | null;
    /** Sent in: a new entry, or a change to the one that's live. Kept when it's turned down, to fix and send again. */
    sent: HomebrewVersion | null;
    /** live: nothing sent in. waiting: for an admin. refused: turned down, with a reason. */
    state: 'live' | 'waiting' | 'refused';
    reason: string | null;
    version: number;
    /** When it last changed */
    at: number;
}

/** `waiting`: everyone's, for admins. Empty for anyone else. */
export interface HomebrewView {
    live: HomebrewLive[];
    mine: HomebrewMade[];
    waiting: HomebrewMade[];
}

/** It as a compendium entry, for the tables. A weapon counts as the type it's grouped under. */
export function homebrewEntry(e: { kind: HomebrewKind; slug: string; data: EntryData }): Entry {
    return {
        ...e.data,
        ...(e.kind === 'weapons' && { type: e.data.category, hands: e.data.hands === undefined ? undefined : Number(e.data.hands) }),
        kind: e.kind,
        id: e.slug,
        sources: [{ book: 'homebrew' }],
    } as unknown as Entry;
}
