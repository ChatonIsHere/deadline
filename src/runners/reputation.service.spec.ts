import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { AchievementsService } from '../crews/achievements.service';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { ReputationService } from './reputation.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const [a, b, admin] = [person('a'), person('b'), person('admin', true)];

describe('ReputationService', () => {
    let rep: ReputationService;
    beforeEach(async () => {
        await emptyDb();
        rep = new ReputationService(prisma);
    });
    after(() => prisma.$disconnect());

    it('starts once from the sheet, then only deeds and admins move it: higher replaces, uncool always does', async () => {
        const r = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Solo' } });
        await assert.rejects(rep.view(b, r.id), /Forbidden/);
        assert.equal((await rep.set(a, r.id, { level: 3 })).level, 3);
        await assert.rejects(rep.set(a, r.id, { level: 9 }), /tracked already/);
        await assert.rejects(rep.deed(a, r.id, { level: 5, deed: 'Bragged' }), /Only admins/);
        assert.equal((await rep.deed(admin, r.id, { level: 2, deed: 'Fixed a bike' })).level, 3);
        assert.equal((await rep.deed(admin, r.id, { level: 7, deed: 'Shot a Maelstrom boss on the news' })).level, 7);
        const ran = await rep.deed(admin, r.id, { level: 4, deed: 'Ran from a fight', uncool: true });
        assert.deepEqual([ran.level, ran.uncool], [4, true]);
        assert.deepEqual(ran.entries.map((e) => [e.kind, e.level, e.replaced]), [['deed', 4, true], ['deed', 7, true], ['deed', 2, false], ['set', 3, true]]);
    });

    it("gives the crew 15 Minutes of Fame at 7, and Night City Legend at 10", async () => {
        const r = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Solo', reputation: 7 } });
        const crew = await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss'], members: { create: { runnerId: r.id, rank: 'Boss' } } } });
        assert.deepEqual((await new AchievementsService(prisma).list(crew.id)).unlocked.map((u) => u.key), ['15-minutes-of-fame']);
        await rep.deed(admin, r.id, { level: 10, deed: 'Blew up Arasaka Tower again' });
        assert.deepEqual((await new AchievementsService(prisma).list(crew.id)).unlocked.map((u) => u.key).sort(), ['15-minutes-of-fame', 'night-city-legend']);
    });
});
