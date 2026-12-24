import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { BankService } from '../bank/bank.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { ExecTeamService, teamSessionEnd } from './exec-team.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const [a, b] = [person('a'), person('b')];
const notify = { send: async (_k: string, users: string[]) => users } as unknown as NotifyService;

describe('ExecTeamService', () => {
    let team: ExecTeamService;
    let bank: BankService;
    beforeEach(async () => {
        await emptyDb();
        bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        team = new ExecTeamService(prisma, bank);
    });
    after(() => prisma.$disconnect());

    it('hires to the Rank, tracks Loyalty, costs 1 for a session with no gain, caps at 10 and replaces at 1', async () => {
        const exec = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Suit', slug: 'suit', role: 'Exec', roleRanks: { Exec: 5 } } });
        await assert.rejects(team.view(b, exec.id), /Forbidden/);
        let v = await team.add(a, exec.id, { name: 'Brick', job: 'bodyguard', row: 2, loyaltyRoll: 4 });
        assert.deepEqual([v.slots, v.members[0].loyalty, v.members[0].stats], [2, 5, [5, 8, 6, 2, 7, 8, 4, 8, 2]]);
        v = await team.add(a, exec.id, { name: 'Wheels', job: 'driver', row: 1, loyaltyRoll: 1 });
        await assert.rejects(team.add(a, exec.id, { name: 'Ghost', job: 'netrunner', row: 1, loyaltyRoll: 1 }), /room for 2/);
        const [brick, wheels] = v.members;

        // A session: Brick was hired during it (a gain), so nothing lost yet
        await prisma.$transaction((tx) => teamSessionEnd(tx, [exec], '00000000-0000-0000-0000-000000000001', new Date(Date.now() + 1000)));
        assert.deepEqual((await team.view(a, exec.id)).members.map((m) => m.loyalty), [5, 2]);
        // Next session: Brick gets a 20% cut and risk, Wheels nothing
        await new Promise((r) => setTimeout(r, 1100));
        await team.loyalty(a, exec.id, brick.id, { change: 'cut' });
        await team.loyalty(a, exec.id, brick.id, { change: 'risk' });
        const leaving = await prisma.$transaction((tx) => teamSessionEnd(tx, [exec], '00000000-0000-0000-0000-000000000002', new Date(Date.now() + 1000)));
        v = await team.view(a, exec.id);
        assert.deepEqual(v.members.map((m) => m.loyalty), [10, 1]);
        assert.deepEqual(leaving, []);
        assert.match(v.members[0].log[0].note, /Capped at 10/);

        // Wheels goes; HR sends a replacement at Loyalty 1
        v = await team.replace(a, exec.id, wheels.id, { name: 'Wheels II', job: 'driver', row: 3 });
        assert.deepEqual(v.members.map((m) => [m.name, m.loyalty, m.gone]), [['Brick', 10, false], ['Wheels II', 1, false], ['Wheels', 1, true]]);
        // Pressed again, there's no room for a second one
        await assert.rejects(team.replace(a, exec.id, wheels.id, { name: 'Wheels III', job: 'driver', row: 3 }), /room for 2/);
        const both = await Promise.allSettled([1, 2].map((n) => team.replace(a, exec.id, brick.id, { name: `Brick ${n}`, job: 'bodyguard', row: 3 })));
        assert.deepEqual(both.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
        assert.equal((await team.view(a, exec.id)).members.filter((m) => !m.gone).length, 2);
    });
});
