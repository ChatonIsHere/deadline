import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { splitColumns } from './columns';

const keys = (n: number) => Array.from({ length: n }, (_, i) => `k${i}`);
const cols = (split: Record<string, number>) => Object.values(split);

describe('splitColumns', () => {
    it('ends the columns as close together as it can', () => {
        // 400 + 300 against 200 + 200 + 300: 720 and 740 with the gaps
        assert.deepEqual(cols(splitColumns(keys(5), [400, 200, 300, 200, 300], 2, 20)), [0, 1, 0, 1, 1]);
    });

    it('reads in order, first column first, when that is about as good', () => {
        assert.deepEqual(cols(splitColumns(keys(4), [100, 100, 100, 100], 2, 20)), [0, 0, 1, 1]);
        // 300 alone, or 300 then 10: within the tolerance, so the first column takes both
        assert.deepEqual(cols(splitColumns(keys(3), [300, 10, 300], 2, 0)), [0, 0, 1]);
    });

    it('gives cards that show nothing no room', () => {
        assert.deepEqual(cols(splitColumns(keys(3), [200, 0, 200], 2, 20)), [0, 0, 1]);
    });

    it('puts everything in one column when there is one, and falls back to greedy past what it can try', () => {
        assert.deepEqual(cols(splitColumns(keys(3), [1, 2, 3], 1, 20)), [0, 0, 0]);
        const many = splitColumns(keys(20), Array.from({ length: 20 }, () => 100), 2, 0);
        assert.equal(cols(many).filter((c) => c === 0).length, 10);
    });
});
