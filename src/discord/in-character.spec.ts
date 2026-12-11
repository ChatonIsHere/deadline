import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { pieces } from './in-character.service';

describe('in-character pieces', () => {
    it('leaves a message that fits as it is', () => {
        assert.deepEqual(pieces('hello choom'), ['hello choom']);
        assert.deepEqual(pieces(''), []);
    });

    it('splits a long one at a line break or space, losing nothing but that break', () => {
        const words = Array.from({ length: 900 }, (_, i) => `w${i}`).join(' ');
        const parts = pieces(words);
        assert.ok(parts.length > 1);
        assert.ok(parts.every((p) => p.length <= 2000));
        assert.equal(parts.join(' '), words);
    });

    it('cuts mid-word only when there is nowhere better', () => {
        const solid = 'x'.repeat(4500);
        const parts = pieces(solid);
        assert.deepEqual(parts.map((p) => p.length), [2000, 2000, 500]);
    });
});
