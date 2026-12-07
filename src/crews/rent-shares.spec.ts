import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { rentCharged, rentOwed, rentSharesProblem, shareDues } from './rent-shares';

const dues = (rent: number, shares: Parameters<typeof shareDues>[1]) => Object.fromEntries(shareDues(rent, shares));

describe('rent shares', () => {
    it('splits the rest evenly, the odd eddies to the first', () => {
        assert.deepEqual(dues(10_000, ['a', 'b', 'c', 'd'].map((runnerId) => ({ runnerId, mode: 'rest' as const, value: null }))), { a: 2500, b: 2500, c: 2500, d: 2500 });
        assert.deepEqual(dues(1_000, ['a', 'b', 'c'].map((runnerId) => ({ runnerId, mode: 'rest' as const, value: null }))), { a: 334, b: 333, c: 333 });
    });

    it('takes fixed amounts and percents first, and the rest share what is left', () => {
        assert.deepEqual(
            dues(10_000, [
                { runnerId: 'a', mode: 'fixed', value: 4_000 },
                { runnerId: 'b', mode: 'percent', value: 30 },
                { runnerId: 'c', mode: 'rest', value: null },
                { runnerId: 'd', mode: 'rest', value: null },
            ]),
            { a: 4000, b: 3000, c: 1500, d: 1500 },
        );
    });

    it('leaves what no one covers when there are no rest shares, and follows the rent', () => {
        const shares = [
            { runnerId: 'a', mode: 'percent' as const, value: 25 },
            { runnerId: 'b', mode: 'fixed' as const, value: 2_000 },
        ];
        assert.deepEqual(dues(10_000, shares), { a: 2500, b: 2000 });
        assert.deepEqual(dues(12_000, shares), { a: 3000, b: 2000 });
        // The rent went down past what was set: the parts never come to more than the rent
        assert.deepEqual(dues(1_000, shares), { a: 250, b: 750 });
    });

    it('refuses shares that come to more than the rent, or that are set wrong', () => {
        assert.match(rentSharesProblem(10_000, [{ runnerId: 'a', mode: 'fixed', value: 6_000 }, { runnerId: 'b', mode: 'percent', value: 50 }]) ?? '', /11,000eb, more than the 10,000eb rent/);
        assert.match(rentSharesProblem(10_000, [{ runnerId: 'a', mode: 'percent', value: 120 }]) ?? '', /0 to 100/);
        assert.match(rentSharesProblem(10_000, [{ runnerId: 'a', mode: 'rest', value: null }, { runnerId: 'a', mode: 'rest', value: null }]) ?? '', /one share/);
        assert.equal(rentSharesProblem(10_000, [{ runnerId: 'a', mode: 'fixed', value: 10_000 }, { runnerId: 'b', mode: 'rest', value: null }]), null);
    });
});

describe('rentCharged', () => {
    const s = (runnerId: string, before: number, part: number) => ({ runnerId, handle: runnerId, slug: runnerId, ownerId: null, before, part });
    it("shows a short share as owing, and others' credit covering it", () => {
        const r = rentCharged([s('A', 3000, 2500), s('B', 2500, 2500), s('C', 2000, 2500)], 0, 0);
        assert.deepEqual([r.shares.map((x) => x.after), r.owed, r.unassigned], [[500, 0, -500], 500, 0]);
    });
    it('counts unassigned money taken below nothing as owed too', () => {
        assert.deepEqual(rentCharged([s('A', 2000, 2000)], 1000, 2000).owed, 1000);
        assert.deepEqual(rentCharged([s('A', 2000, 2000)], 3000, 2000).owed, 0);
    });
    it('rentOwed adds up what shares and the unassigned money are below nothing', () => {
        assert.equal(rentOwed([500, -500, -200, 0], -100), 800);
        assert.equal(rentOwed([500, 0], 300), 0);
    });
});
