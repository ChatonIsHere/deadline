import { useEffect, useMemo, useState } from 'react';
import type { Entry } from '@shared/compendium';
import type { BookId } from '@shared/compendium/books';
import { homebrewEntry } from '@shared/compendium/homebrew';
import { useHiddenBooks } from './addons';
import { useHomebrew } from './homebrew';
import foundryUrl from './cpr-items.json?url';

// Cyberpunk RED's items, for the board's name boxes to suggest: everything in the compendium
// (src/shared/compendium), then names from the Foundry VTT system's item lists that the compendium
// doesn't have (cpr-items.json, from scripts/cpr-items.mjs: Core's example melee weapons, Elflines
// props and the like). Suggestions only: any name typed is still fine. Both load when first needed,
// so they aren't in the main bundle.

export type ItemKind = 'weapon' | 'ammo' | 'armor' | 'cyberware' | 'cyberdeck' | 'program' | 'gear' | 'drug' | 'upgrade' | 'fashion' | 'vehicle';

export interface CatalogItem {
    name: string;
    kind: ItemKind;
    /** Market price in eb. 0 where the book doesn't give one. */
    price: number;
    /** How many the price is for: ammo comes by the box. */
    per: number;
    book: string;
    /** Its compendium entry, /compendium/<kind>/<id>. None for names only Foundry has. */
    entry?: { kind: Entry['kind']; id: string };
    /** Cyberware: its Humanity Loss as printed ("2d6", "7") */
    hl?: string;
    /** Vehicles: seats, the driver's included */
    seats?: number;
    /** The books it's in, for hiding an add-on that's off. None for names only Foundry has. */
    books?: BookId[];
}

export interface Catalog {
    items: CatalogItem[];
    /** By itemKey(name). The first, where two kinds share a name. */
    byName: Map<string, CatalogItem>;
}

/** How the inventory groups and names them, in this order. */
export const KINDS: Record<ItemKind | 'other', { one: string; many: string }> = {
    weapon: { one: 'Weapon', many: 'Weapons' },
    ammo: { one: 'Ammo', many: 'Ammo' },
    armor: { one: 'Armor', many: 'Armor' },
    cyberware: { one: 'Cyberware', many: 'Cyberware' },
    cyberdeck: { one: 'Cyberdeck', many: 'Cyberdecks' },
    program: { one: 'Program', many: 'Programs' },
    gear: { one: 'Gear', many: 'Gear' },
    drug: { one: 'Drug', many: 'Drugs and drinks' },
    upgrade: { one: 'Upgrade', many: 'Upgrades' },
    fashion: { one: 'Fashion', many: 'Fashion' },
    vehicle: { one: 'Vehicle', many: 'Vehicles' },
    other: { one: 'Other', many: 'Everything else' },
};

/** A name as matching sees it: no case, accents or symbols ("Kevlar®" is "kevlar"). */
export const itemKey = (name: string) =>
    name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

/** By name, the first where two share one */
function byNameOf(items: CatalogItem[]) {
    const byName = new Map<string, CatalogItem>();
    for (const item of items) if (!byName.has(itemKey(item.name))) byName.set(itemKey(item.name), item);
    return byName;
}

let catalog: Catalog | null = null;
let loading: Promise<Catalog> | null = null;
/** A compendium entry as the name boxes list it, or null for one nobody can own. Set once the compendium loads. */
let itemOf: (e: Entry) => CatalogItem | null = () => null;

/** The compendium's kinds as the inventory groups them. NPCs aren't things you keep. */
function kindOf(e: Entry): ItemKind | null {
    switch (e.kind) {
        case 'weapons':
            return 'weapon';
        case 'ammo':
            return 'ammo';
        case 'armor':
            return 'armor';
        case 'cyberware':
            return 'cyberware';
        case 'gear':
            return e.category === 'Fashion' ? 'fashion' : 'gear';
        case 'drugs':
            return 'drug';
        case 'vehicles':
        case 'drones':
            return 'vehicle';
        case 'attachments':
        case 'vehicle-upgrades':
            return 'upgrade';
        case 'programs':
            return 'program';
        case 'hardware':
            return 'cyberdeck';
        default:
            return null;
    }
}

/** Foundry's names, or none if they don't load: the compendium is enough. */
function foundry(): Promise<CatalogItem[]> {
    return fetch(foundryUrl)
        .then((res) => (res.ok ? (res.json() as Promise<{ books: string[]; items: [string, ItemKind, number, number, number?][] }>) : null))
        .then((raw) => (raw ? raw.items.map(([name, kind, price, book, per = 1]) => ({ name, kind, price, per, book: raw.books[book] ?? '' })) : []))
        .catch(() => []);
}

function load(): Promise<Catalog> {
    loading ??= Promise.all([import('@shared/compendium'), foundry()])
        .then(([{ ALL_ENTRIES, BOOKS, PRICE_CATEGORIES, inPlay, checkWithGm }, extra]) => {
            // Books the campaign uses first, so their spelling of a name wins
            const entries = [...ALL_ENTRIES].sort((a, b) => Number(inPlay(b)) - Number(inPlay(a)));
            itemOf = (e) => {
                const kind = kindOf(e);
                if (!kind) return null;
                const per = Number(/^per (\d+)/.exec(e.unit ?? '')?.[1] ?? 1);
                return {
                    name: e.name,
                    kind,
                    price: e.cost ?? (e.price ? PRICE_CATEGORIES[e.price] : 0),
                    per,
                    book: BOOKS[e.sources[0].book].title + (checkWithGm(e) ? ' (check with GM)' : ''),
                    books: e.sources.map((s) => s.book),
                    entry: { kind: e.kind, id: e.id },
                    hl: e.kind === 'cyberware' ? e.hl : undefined,
                    seats: e.kind === 'vehicles' ? e.seats : undefined,
                };
            };
            const items = entries.map(itemOf).filter((i): i is CatalogItem => !!i);
            const byName = byNameOf(items);
            // Foundry's, unless the compendium has it, or has it without Foundry's "(Body)", "(Poor)" or "(Basic)"
            for (const item of extra) {
                const key = itemKey(item.name);
                if (byName.has(key) || byName.has(itemKey(item.name.replace(/\s*\([^)]*\)$/, '')))) continue;
                items.push(item);
                byName.set(key, item);
            }
            return (catalog = { items, byName });
        })
        .catch((error: unknown) => {
            // Try again next time. Names are free text, so the board works without it.
            loading = null;
            throw error;
        });
    return loading;
}

/** The item list, or null while it loads (or if it couldn't): with players' own approved entries, and without add-on books that are off. */
export function useItemCatalog(): Catalog | null {
    const [loaded, setLoaded] = useState(catalog);
    const hidden = useHiddenBooks();
    const homebrew = useHomebrew().data?.live;
    useEffect(() => {
        if (loaded) return;
        let live = true;
        load().then(
            (c) => live && setLoaded(c),
            () => undefined,
        );
        return () => {
            live = false;
        };
    }, [loaded]);
    return useMemo(() => {
        if (!loaded) return loaded;
        const off = (item: CatalogItem) => !!item.books?.length && item.books.every((b) => hidden.has(b));
        // After the books', so theirs is the one a shared name means
        const own = (homebrew ?? []).map((e) => itemOf(homebrewEntry(e))).filter((i): i is CatalogItem => !!i);
        if (!own.length && !loaded.items.some(off)) return loaded;
        const items = [...loaded.items.filter((item) => !off(item)), ...own];
        return { items, byName: byNameOf(items) };
    }, [loaded, hidden, homebrew]);
}

/** "500eb", "10eb per 10", or nothing where the book gives no price. */
export const ebPrice = (item: Pick<CatalogItem, 'price' | 'per'>) => (item.price ? `${item.price.toLocaleString('en-GB')}eb${item.per > 1 ? ` per ${item.per}` : ''}` : '');

/** "Weapon · 500eb", and the book when asked for. */
export const itemFacts = (item: CatalogItem, book = false) =>
    [KINDS[item.kind].one, item.seats !== undefined && `${item.seats} seat${item.seats === 1 ? '' : 's'}`, ebPrice(item), book ? item.book : ''].filter(Boolean).join(' · ');
