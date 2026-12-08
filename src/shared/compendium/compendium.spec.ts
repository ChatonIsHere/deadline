import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ALL_ENTRIES, BOOKS, KINDS, priceText } from './index';

describe('compendium', () => {
    it('gives every entry an id of its own within its kind', () => {
        const seen = new Set<string>();
        const twice = ALL_ENTRIES.map((e) => `${e.kind}/${e.id}`).filter((key) => seen.size === seen.add(key).size);
        assert.deepEqual(twice, []);
    });

    it('uses lowercase-with-dashes ids, so they make clean URLs', () => {
        assert.deepEqual(
            ALL_ENTRIES.filter((e) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(e.id)).map((e) => `${e.kind}/${e.id}`),
            [],
        );
    });

    it('cites only books it knows', () => {
        assert.deepEqual(
            ALL_ENTRIES.flatMap((e) => e.sources.filter((s) => !(s.book in BOOKS)).map((s) => `${e.kind}/${e.id}: ${s.book}`)),
            [],
        );
        assert.deepEqual(ALL_ENTRIES.filter((e) => e.sources.length === 0).map((e) => `${e.kind}/${e.id}`), []);
    });

    it('lists every kind with entries', () => {
        for (const k of KINDS) assert.ok(k.entries.length > 0, k.kind);
    });

    it('prices in eb with the category, or what the book prints instead', () => {
        const base = { id: 'x', name: 'X', category: 'Test', text: '', sources: [{ book: 'core' as const }] };
        assert.equal(priceText({ ...base, kind: 'gear', cost: 50 } as never), '50eb (Costly)');
        assert.equal(priceText({ ...base, kind: 'gear', price: 'Premium' } as never), '100eb (Premium)');
        assert.equal(priceText({ ...base, kind: 'gear', cost: 0 } as never), 'Free');
        assert.equal(priceText({ ...base, kind: 'gear' } as never), undefined);
    });
});
