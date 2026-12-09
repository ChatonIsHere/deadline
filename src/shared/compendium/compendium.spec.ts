import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ADDONS, ALL_ENTRIES, type Book, BOOKS, type BookId, checkWithGm, hiddenAddons, KINDS, priceLines, priceText, shown } from './index';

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

    it('puts each cost on a line of its own for tables', () => {
        const base = { id: 'x', name: 'X', category: 'Test', text: '', sources: [{ book: 'core' as const }] };
        assert.deepEqual(priceLines({ ...base, kind: 'gear', cost: 20, unit: 'Basic or Rubber; 50eb (Costly) loaded with AP' } as never), ['20eb (Everyday) Basic or Rubber', '50eb (Costly) loaded with AP']);
        assert.deepEqual(priceLines({ ...base, kind: 'gear' } as never), []);
    });

    it("tags Solo of Fortune's entries Check with GM, and nothing from other books", () => {
        const sof = ALL_ENTRIES.filter((e) => e.sources.some((s) => s.book === 'sof'));
        assert.ok(sof.length > 0);
        assert.ok(sof.every(checkWithGm));
        assert.ok(!ALL_ENTRIES.filter((e) => !e.sources.some((s) => s.book === 'sof')).some(checkWithGm));
    });

    it("hides what's only in an add-on that's off, and keeps what another book prints too", () => {
        const hidden = new Set(['bc'] as BookId[]);
        const base = { id: 'x', name: 'X', category: 'Test', text: '', kind: 'gear' as const };
        assert.equal(shown({ ...base, sources: [{ book: 'bc' }] } as never, hidden), false);
        assert.equal(shown({ ...base, sources: [{ book: 'bc' }, { book: 'core' }] } as never, hidden), true);
        assert.equal(shown({ ...base, sources: [{ book: 'bc' }] } as never, new Set()), true);
        // Every add-on is hidden until it's turned on, and only add-ons ever are
        assert.deepEqual([...hiddenAddons([])].sort(), [...ADDONS].sort());
        assert.deepEqual([...hiddenAddons(ADDONS)], []);
        assert.deepEqual([...hiddenAddons(['core'])].sort(), [...ADDONS].sort());
    });

    it("gives each add-on a tag no other book uses, since the quick reference hides an add-on's rows by its tag", () => {
        for (const id of ADDONS) {
            const others = (Object.keys(BOOKS) as BookId[]).filter((b) => b !== id && (BOOKS[b] as Book).tag === BOOKS[id].tag);
            assert.deepEqual(others, [], id);
        }
    });

    it("lists a vehicle's built-in upgrades so they fit a crew vehicle's (20 at most, 80 characters each)", () => {
        const vehicles = ALL_ENTRIES.filter((e) => e.kind === 'vehicles');
        for (const e of vehicles) {
            if (e.kind !== 'vehicles' || !e.fitted) continue;
            assert.ok(e.fitted.length > 0 && e.fitted.length <= 20, e.id);
            for (const u of e.fitted) assert.ok(u.length > 0 && u.length <= 80, `${e.id}: ${u}`);
        }
        // The book's lists, where it prints them, and none where a vehicle comes bare
        const fitted = (id: string) => {
            const e = vehicles.find((x) => x.id === id);
            return e?.kind === 'vehicles' ? e.fitted : undefined;
        };
        assert.deepEqual(fitted('americar-family-star-van'), ['Seating Upgrade']);
        assert.deepEqual(fitted('rayfield-honoree-c77'), ['Autopilot Terminal', 'Bulletproof Glass', 'Improved Engine', 'Sealed Environment', 'Security Upgrade (Complex)']);
        assert.equal(fitted('compact-groundcar'), undefined);
    });
});
