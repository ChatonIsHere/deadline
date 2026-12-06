import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bandPay, DICE_IN_TEXT, DICE_NOTATION, hustlePay, quinnExpression } from './dice';
import { activityInput } from './schemas';

describe('Roll with Quinn dice', () => {
    it("writes the board's dice the way Quinn's roller reads them", () => {
        assert.deepEqual(['1d6/2', 'best of 2d6', '2d6', 'd10', '1d10+2', 'd6/2'].map(quinnExpression), ['ceil(1d6/2)', '2d6kh1', '2d6', '1d10', '1d10+2', 'ceil(1d6/2)']);
    });

    it('takes plain dice notation only', () => {
        for (const ok of ['1d6', '2d6', 'd10', '1d10+2', '3d6-1', '1d6/2', '10d10']) assert.ok(DICE_NOTATION.test(ok), ok);
        for (const bad of ['1d7', '2d6kh1', 'ceil(1d6/2)', '100d6', '1d6+1000', 'd', '1d6 + 2', '{1d6}']) assert.ok(!DICE_NOTATION.test(bad), bad);
    });

    it('finds dice in reference text, and only dice', () => {
        const found = (s: string) => [...s.matchAll(DICE_IN_TEXT)].map((m) => m[0]);
        assert.deepEqual(found('TECH + Medical Tech + 1d10 against DV15'), ['1d10']);
        assert.deepEqual(found('HL 7 (2d6), or 1d6/2 for options; 3d6+2 damage'), ['2d6', '1d6/2', '3d6+2']);
        assert.deepEqual(found('1d10x10 eb, 2d6s, ID6'), []);
    });

    it("reads a band's pay by face", () => {
        assert.deepEqual(bandPay('Roll 1d6: 1: 200eb, 2: 0eb, 3: 1,000eb'), { 1: 200, 2: 0, 3: 1000 });
        assert.equal(bandPay('A week of rest'), null);
        assert.equal(bandPay(null), null);
    });

    it("pays a hustle's face, the better of two with Morale Boost 6, and both at 8", () => {
        const pay = { 1: 100, 2: 300, 3: 0 };
        assert.equal(hustlePay([2], pay, null), 300);
        assert.equal(hustlePay([1, 2], pay, 6), 300);
        assert.equal(hustlePay([3, 1], pay, 7), 100);
        assert.equal(hustlePay([1, 2], pay, 8), 400);
        assert.equal(hustlePay([9], pay, null), 0);
    });

    it('wants an activity that pays from its roll to say the pay, and drops the use with no dice', () => {
        const base = { name: 'Gig', dt: 7, note: 'Gig' };
        assert.ok(!activityInput.safeParse({ ...base, dice: '1d6', rollUse: 'pay', bands: { low: 'some money' } }).success);
        assert.ok(activityInput.safeParse({ ...base, dice: '1d6', rollUse: 'pay', bands: { low: '1: 100eb, 2: 200eb' } }).success);
        assert.equal(activityInput.parse({ ...base, dice: null, rollUse: 'humanity' }).rollUse, 'none');
        assert.ok(!activityInput.safeParse({ ...base, dice: '2d6kh1' }).success);
    });
});
