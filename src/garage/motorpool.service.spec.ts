import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { BankService } from '../bank/bank.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import { familyNow, nextMorning } from '../shared/motorpool';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { MotorpoolService } from './motorpool.service';

const a = { id: 'a', name: 'a', avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: 'Europe/London', needsSetup: false } as Me;
const notify = { send: async (_k: string, users: string[]) => users } as unknown as NotifyService;

describe('MotorpoolService', () => {
    beforeEach(() => emptyDb());
    after(() => prisma.$disconnect());

    it('has the following morning where they are', () => {
        // 23:30 in London on the 10th: the morning is the 11th, 08:00
        assert.equal(new Date(nextMorning(Date.UTC(2027, 1, 10, 23, 30), 'Europe/London')).toISOString(), '2027-02-11T08:00:00.000Z');
        assert.equal(new Date(nextMorning(Date.UTC(2027, 1, 28, 12), 'Europe/London')).toISOString(), '2027-03-01T08:00:00.000Z');
    });

    it('keeps one Family Vehicle out below Rank 10, a swap arriving next morning, and repairs a destroyed one in a week', async () => {
        const pool = new MotorpoolService(prisma, new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify));
        const r = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Dusty', slug: 'dusty', role: 'Nomad', roleRanks: { Nomad: 4 } } });
        const bike = await prisma.vehicle.create({ data: { runnerId: r.id, name: 'Roadbike', family: true } });
        const car = await prisma.vehicle.create({ data: { runnerId: r.id, name: 'Compact Groundcar', family: true } });
        const state = async (id: string, now = Date.now()) => {
            const v = await prisma.vehicle.findUniqueOrThrow({ where: { id } });
            return familyNow(v.familyState, v.familyReady, now).state;
        };
        await pool.out(a, r.id, bike.id);
        assert.equal(await state(bike.id), 'out');
        await pool.out(a, r.id, car.id);
        assert.deepEqual([await state(bike.id), await state(car.id), await state(car.id, Date.now() + 2 * 86_400_000)], ['home', 'coming', 'out']);
        await pool.repair(a, r.id, car.id, {});
        assert.equal(await state(car.id), 'repair');
        await assert.rejects(pool.out(a, r.id, car.id), /still repairing/);
        assert.equal(await state(car.id, Date.now() + 8 * 86_400_000), 'home');
    });
});
