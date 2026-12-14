import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { planOrder, planProgress, votesNeeded, voteOutcome } from './plans';

describe('crew projects', () => {
    it('needs 75% of everyone who can vote, rounded up', () => {
        assert.deepEqual([1, 2, 3, 4, 5, 8].map(votesNeeded), [1, 2, 3, 3, 4, 6]);
    });

    it('settles once the rest of the votes could not change it', () => {
        assert.equal(voteOutcome(4, 2, 1), null);
        assert.equal(voteOutcome(4, 3, 0), 'approved');
        assert.equal(voteOutcome(4, 2, 2), 'declined');
        assert.equal(voteOutcome(3, 0, 1), 'declined');
        assert.equal(voteOutcome(0, 0, 0), null);
    });

    it('counts progress by cost, and only says 100 when everything is done', () => {
        const item = (cost: number, done: boolean, quantity = 1) => ({ cost, done, quantity });
        assert.equal(planProgress([item(100, true), item(300, false)]), 25);
        assert.equal(planProgress([item(100, true, 3), item(100, false)]), 75);
        assert.equal(planProgress([item(100, true), item(0, false)]), 99);
        assert.equal(planProgress([item(0, true), item(0, false)]), 50);
        assert.equal(planProgress([item(0, true), item(5, true)]), 100);
    });

    it('orders by average place, and by approval when nobody has picked', () => {
        assert.deepEqual(planOrder(['a', 'b', 'c'], []), ['a', 'b', 'c']);
        assert.deepEqual(planOrder(['a', 'b', 'c'], [['c', 'a', 'b'], ['c', 'b', 'a'], ['a', 'b', 'c']]), ['c', 'a', 'b']);
        // Ones that aren't there any more don't take a place, and unplaced ones go after
        assert.deepEqual(planOrder(['a', 'b', 'c'], [['gone', 'c']]), ['c', 'a', 'b']);
    });
});
