import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { LiveService } from './live.service';

describe('LiveService viewing', () => {
    it('counts every chat a page has in view, across its pages, until it says otherwise', () => {
        const live = new LiveService();
        live.setViewing('s1', 'a', ['c1', 'c2']);
        live.setViewing('s2', 'a', ['c3']);
        assert.deepEqual(['c1', 'c2', 'c3', 'c4'].map((c) => live.isViewing('a', c)), [true, true, true, false]);
        assert.equal(live.isViewing('b', 'c1'), false);
        live.setViewing('s1', 'a', ['c2']);
        assert.deepEqual(['c1', 'c2'].map((c) => live.isViewing('a', c)), [false, true]);
        live.setViewing('s1', 'a', []);
        live.setViewing('s2', 'a', []);
        assert.equal(live.isViewing('a', 'c3'), false);
    });
});
