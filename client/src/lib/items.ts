import { useEffect, useState } from 'react';
import catalogUrl from './cpr-items.json?url';

// Cyberpunk RED's items, for the crew inventory to suggest: the core rulebook, Black Chrome, the
// free DLC and Elflines Online. Names, kinds, prices and books only (scripts/cpr-items.mjs makes
// the file). It's fetched when first needed, so it isn't in the main bundle.

export type ItemKind = 'weapon' | 'ammo' | 'armor' | 'cyberware' | 'cyberdeck' | 'program' | 'gear' | 'drug' | 'upgrade' | 'fashion' | 'vehicle';

export interface CatalogItem {
    name: string;
    kind: ItemKind;
    /** Market price in eb. 0 where the book doesn't give one. */
    price: number;
    /** How many the price is for: ammo comes by the box. */
    per: number;
    book: string;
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

let catalog: Catalog | null = null;
let loading: Promise<Catalog> | null = null;

function load(): Promise<Catalog> {
    loading ??= fetch(catalogUrl)
        .then((res) => {
            if (!res.ok) throw new Error(`Item list: ${res.status}`);
            return res.json() as Promise<{ books: string[]; items: [string, ItemKind, number, number, number?][] }>;
        })
        .then((raw) => {
            const items = raw.items.map(([name, kind, price, book, per = 1]) => ({ name, kind, price, per, book: raw.books[book] ?? '' }));
            const byName = new Map<string, CatalogItem>();
            for (const item of items) if (!byName.has(itemKey(item.name))) byName.set(itemKey(item.name), item);
            return (catalog = { items, byName });
        })
        .catch((error: unknown) => {
            // Try again next time. Names are free text, so the inventory works without it.
            loading = null;
            throw error;
        });
    return loading;
}

/** The item list, or null while it loads (or if it couldn't). */
export function useItemCatalog(): Catalog | null {
    const [loaded, setLoaded] = useState(catalog);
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
    return loaded;
}

/** "500eb", "10eb per 10", or nothing where the book gives no price. */
export const ebPrice = (item: Pick<CatalogItem, 'price' | 'per'>) => (item.price ? `${item.price.toLocaleString('en-GB')}eb${item.per > 1 ? ` per ${item.per}` : ''}` : '');

/** "Weapon · 500eb", and the book when asked for. */
export const itemFacts = (item: CatalogItem, book = false) => [KINDS[item.kind].one, ebPrice(item), book ? item.book : ''].filter(Boolean).join(' · ');
