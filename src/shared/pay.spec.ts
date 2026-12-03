import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { splitGigPay, splitPot } from './pay';

describe('splitPot', () => {
    it('divides evenly when it can', () => {
        assert.deepEqual(splitPot(600, 6), [100, 100, 100, 100, 100, 100]);
    });

    it('gives what is left over to the front of the list', () => {
        assert.deepEqual(splitPot(605, 6), [101, 101, 101, 101, 101, 100]);
    });

    it('never pays out more or less than the pot', () => {
        assert.equal(splitPot(1001, 7).reduce((a, b) => a + b, 0), 1001);
    });

    it('copes with a pot smaller than the crew and with nobody on the gig', () => {
        assert.deepEqual(splitPot(2, 4), [1, 1, 0, 0]);
        assert.deepEqual(splitPot(500, 0), []);
    });
});

describe('splitGigPay', () => {
    const total = (s: ReturnType<typeof splitGigPay>) => [...s.priority, ...s.shares, s.primary].reduce((a, b) => a + b, 0);

    it('fills the goal first, then splits what is left', () => {
        assert.deepEqual(splitGigPay(4000, [1500], [{ percent: 20, room: null }, { percent: 10, room: null }]), { priority: [1500], shares: [500, 250], primary: 1750 });
    });

    it('gives what a nearly full account cannot take to the other shares and the primary', () => {
        assert.deepEqual(splitGigPay(4000, [1500], [{ percent: 20, room: null }, { percent: 10, room: 100 }]), { priority: [1500], shares: [533, 100], primary: 1867 });
    });

    it('fills full accounts round after round', () => {
        // 1000 at 40/40 with 20 own: 400 each wanted; the first takes 50, which leaves 950 over 60%
        // (633 for the second, more than its 300), then 650 over the primary's 20% alone
        assert.deepEqual(splitGigPay(1000, [], [{ percent: 40, room: 50 }, { percent: 40, room: 300 }]), { priority: [], shares: [50, 300], primary: 650 });
    });

    it('stops at the pay when it is less than the first goal needs', () => {
        assert.deepEqual(splitGigPay(800, [1500, 200], [{ percent: 50, room: null }]), { priority: [800, 0], shares: [0], primary: 0 });
    });

    it('skips priority accounts with no goal or a goal reached', () => {
        assert.deepEqual(splitGigPay(1000, [null, -50, 0, 300], []), { priority: [0, 0, 0, 300], shares: [], primary: 700 });
    });

    it('is plain percentages of the pay with no goals', () => {
        assert.deepEqual(splitGigPay(1001, [], [{ percent: 34, room: null }, { percent: 33, room: null }]), { priority: [], shares: [340, 330], primary: 331 });
        assert.deepEqual(splitGigPay(500, [], [{ percent: 100, room: null }]), { priority: [], shares: [500], primary: 0 });
    });

    it('gives the primary the lot when every share is full, even at 100%', () => {
        assert.deepEqual(splitGigPay(900, [], [{ percent: 60, room: 0 }, { percent: 40, room: 100 }]), { priority: [], shares: [0, 100], primary: 800 });
    });

    it('always adds up to the pay and never overfills a goal', () => {
        let seed = 7;
        const rand = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
        for (let run = 0; run < 2000; run++) {
            const pay = rand(20000);
            const priority = Array.from({ length: rand(4) }, () => (rand(3) ? rand(5000) - 500 : null));
            let budget = 100;
            const shares = Array.from({ length: rand(5) }, () => {
                const percent = 1 + rand(Math.max(1, budget));
                budget = Math.max(0, budget - percent);
                return { percent: Math.min(percent, 100), room: rand(2) ? rand(3000) - 200 : null };
            }).filter((_, i, all) => all.slice(0, i + 1).reduce((s, x) => s + x.percent, 0) <= 100);
            const s = splitGigPay(pay, priority, shares);
            assert.equal(total(s), pay);
            s.priority.forEach((p, i) => assert.ok(p >= 0 && p <= Math.max(0, priority[i] ?? 0)));
            s.shares.forEach((p, i) => assert.ok(p >= 0 && (shares[i].room == null || p <= Math.max(0, shares[i].room!))));
            assert.ok(s.primary >= 0);
        }
    });
});
