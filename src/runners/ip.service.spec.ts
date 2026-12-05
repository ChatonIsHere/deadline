import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { ipSetInput, type Me } from '../shared/schemas';
import { ImprovementService, ipView } from './ip.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const admin = person('admin', true);
const [a, b] = [person('a'), person('b')];

describe('ImprovementService', () => {
    let ip: ImprovementService;
    let runnerId: string;
    const now = async () => {
        const r = await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } });
        return { ip: r.ip, earned: r.ipEarned, ranks: r.roleRanks };
    };

    beforeEach(async () => {
        await emptyDb();
        ip = new ImprovementService(prisma);
        runnerId = (await prisma.runner.create({ data: { ownerId: 'a', handle: 'Ace', slug: 'ace', role: 'Solo', extraRoles: ['Medtech'], roleRanks: { Solo: 4 } } })).id;
    });

    after(() => prisma.$disconnect());

    it("is set once by the player, what they have being all they've earned; then only admins correct it", async () => {
        await assert.rejects(ip.spend(a, runnerId, { kind: 'spend', amount: 1, note: 'x' }), /Set their IP first/);
        await assert.rejects(ip.set(b, runnerId, { current: 5 }), /Forbidden/);
        await ip.set(a, runnerId, { current: 30, earned: 900 });
        assert.deepEqual(await now(), { ip: 30, earned: 30, ranks: { Solo: 4 } });
        await assert.rejects(ip.set(a, runnerId, { current: 300 }), /Only an admin/);
        await ip.set(admin, runnerId, { current: 25, earned: 200 });
        assert.deepEqual([(await now()).ip, (await now()).earned], [25, 200]);
        assert.throws(() => ipSetInput.parse({ current: 10, earned: 5 }), /more than they've earned/);
        const npc = await prisma.runner.create({ data: { ownerId: null, handle: 'Npc', slug: 'npc', role: 'Fixer' } });
        await assert.rejects(ip.set(admin, npc.id, { current: 1 }), /NPCs have no IP/);
        const view = await ipView(prisma, await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } }));
        assert.deepEqual(view.entries.map((e) => [e.kind, e.amount, e.note]), [['correct', -5, 'Corrected to 25, 200 earned'], ['set', 30, 'Started at 30']]);
    });

    it("spends what they have and no more; what they've earned stays", async () => {
        await ip.set(a, runnerId, { current: 100 });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'spend', amount: 101, note: 'Handgun to 6' }), /Ace has 100 IP/);
        await ip.spend(a, runnerId, { kind: 'spend', amount: 60, note: 'Handgun to 3' });
        assert.deepEqual([(await now()).ip, (await now()).earned], [40, 100]);
    });

    it("raises a role's rank by one for 60 × the new rank, and only a rank it has", async () => {
        await ip.set(a, runnerId, { current: 400 });
        await ip.spend(a, runnerId, { kind: 'role', role: 'Solo' });
        assert.deepEqual(await now(), { ip: 100, earned: 400, ranks: { Solo: 5 } });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Solo' }), /Solo 6 costs 360 IP. Ace has 100/);
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Medtech' }), /Pick the Medtech rank/);
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Netrunner' }), /Pick the Netrunner rank/);
        await prisma.runner.update({ where: { id: runnerId }, data: { roleRanks: { Solo: 10 }, ip: 1000, ipEarned: 1000 } });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Solo' }), /Solo 10 already/);
        const view = await ipView(prisma, await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } }));
        assert.deepEqual(view.entries[0], { ...view.entries[0], kind: 'role', amount: -300, note: 'Solo 4 → 5' });
    });

    it("buys a rank straight up for that rank's cost alone", async () => {
        await ip.set(a, runnerId, { current: 1000 });
        await ip.spend(a, runnerId, { kind: 'role', role: 'Solo', rank: 10 });
        assert.deepEqual(await now(), { ip: 400, earned: 1000, ranks: { Solo: 10 } });
        await prisma.runner.update({ where: { id: runnerId }, data: { roleRanks: { Solo: 6 } } });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Solo', rank: 6 }), /Solo 6 already/);
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Solo', rank: 3 }), /Solo 6 already/);
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Solo', rank: 8 }), /Solo 8 costs 480 IP. Ace has 400/);
    });

    it('buys a new role outright at any rank, not Fixer and not one the board lacks', async () => {
        await ip.set(a, runnerId, { current: 1000 });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Fixer', rank: 2 }), /fixer profile/);
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Wizard', rank: 2 }), /isn't one of the board's roles/);
        await ip.spend(a, runnerId, { kind: 'role', role: 'Netrunner', rank: 10 });
        const row = await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } });
        assert.deepEqual([row.ip, row.extraRoles, row.roleRanks], [400, ['Medtech', 'Netrunner'], { Solo: 4, Netrunner: 10 }]);
        const view = await ipView(prisma, row);
        assert.deepEqual(view.entries[0], { ...view.entries[0], kind: 'role', amount: -600, note: 'Netrunner 10, a new role' });
    });

    it('buys any rank outright for a role with no rank yet', async () => {
        await ip.set(a, runnerId, { current: 400 });
        await assert.rejects(ip.spend(a, runnerId, { kind: 'role', role: 'Medtech', rank: 7 }), /Medtech 7 costs 420 IP. Ace has 400/);
        await ip.spend(a, runnerId, { kind: 'role', role: 'Medtech', rank: 3 });
        assert.deepEqual(await now(), { ip: 220, earned: 400, ranks: { Solo: 4, Medtech: 3 } });
        const view = await ipView(prisma, await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } }));
        assert.deepEqual(view.entries[0], { ...view.entries[0], kind: 'role', amount: -180, note: 'Medtech 3, bought outright' });
    });
});
