import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { readWill } from './will';

describe('readWill', () => {
    it('pays fixed sums first, in order, then percentages of what is left', () => {
        assert.deepEqual(readWill(10_000, [{ kind: 'percent', amount: 50 }, { kind: 'fixed', amount: 2000 }, { kind: 'percent', amount: 25 }, { kind: 'fixed', amount: 1000 }]), [3500, 2000, 1750, 1000]);
    });

    it('runs out on the fixed sums when there is not enough, the later ones getting less or nothing', () => {
        assert.deepEqual(readWill(2500, [{ kind: 'fixed', amount: 2000 }, { kind: 'fixed', amount: 1000 }, { kind: 'fixed', amount: 500 }, { kind: 'percent', amount: 100 }]), [2000, 500, 0, 0]);
    });

    it('rounds shares down and never pays out more than there is', () => {
        const paid = readWill(1001, [{ kind: 'percent', amount: 33 }, { kind: 'percent', amount: 33 }, { kind: 'percent', amount: 34 }]);
        assert.deepEqual(paid, [330, 330, 340]);
        assert.ok(paid.reduce((a, b) => a + b, 0) <= 1001);
    });

    it("leaves what an heir can't take where it is, without passing it on", () => {
        assert.deepEqual(readWill(5000, [{ kind: 'fixed', amount: 1000, ok: false }, { kind: 'percent', amount: 50 }, { kind: 'percent', amount: 50, ok: false }]), [0, 2000, 0]);
        assert.deepEqual(readWill(0, [{ kind: 'fixed', amount: 100 }, { kind: 'percent', amount: 100 }]), [0, 0]);
    });
});
