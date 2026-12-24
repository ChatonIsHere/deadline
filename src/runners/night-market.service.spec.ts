import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { GOODS, rollMarket, SHELVES } from '../shared/night-market';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { NightMarketService } from './night-market.service';

const person = (id: string) => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
/** Dice that come up as given, then 1s */
const dice = (faces: number[]) => () => faces.shift() ?? 1;

describe('Night Markets', () => {
    beforeEach(() => emptyDb());
    after(() => prisma.$disconnect());

    it('rolls two goods and their items, rerolling repeats', () => {
        // Goods 3, 3 again (rerolled), 6; Weapons gets 2 items: 03 and 04 (same row, rerolled), 97
        const r = rollMarket(dice([3, 2, 3, 4, 97, 3, 6, 1, 50]), true);
        assert.deepEqual(r.goods.map((g) => GOODS[g.goods].label), ['Weapons and Armor', 'Survival Gear']);
        assert.deepEqual(r.goods[0].items.map((i) => i.text), [SHELVES.weapons[0], SHELVES.weapons[19]]);
        assert.deepEqual(r.goods[1].items.map((i) => i.text), [SHELVES.survival[9]]);
        assert.equal(r.midnight, 6);
    });

    it('lets a Fixer of Rank 5+ set one up once a month', async () => {
        const markets = new NightMarketService(prisma);
        const low = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Deal', slug: 'deal', role: 'Fixer', roleRanks: { Fixer: 4 } } });
        await assert.rejects(markets.setUp(a, low.id, {}), /Rank 5/);
        const f = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Broker', slug: 'broker', role: 'Fixer', roleRanks: { Fixer: 6 } } });
        const now = new Date('2027-02-10T12:00:00Z').getTime();
        const v = await markets.setUp(a, f.id, { name: 'Under the bridge' }, now, dice([1, 1, 2, 2, 1, 3]));
        assert.equal(v.current?.name, 'Under the bridge');
        assert.equal(v.current?.rolls.midnight, null);
        assert.equal(v.canSetUp, false);
        await assert.rejects(markets.setUp(a, f.id, {}, now), /already/);
        // The month turns at noon on the 1st in Night City, as downtime does
        assert.equal((await markets.view(a, f.id, new Date('2027-03-01T19:59:00Z').getTime())).canSetUp, false);
        assert.equal((await markets.view(a, f.id, new Date('2027-03-01T20:00:00Z').getTime())).canSetUp, true);
    });
});
