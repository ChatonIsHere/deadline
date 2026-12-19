import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { DiceRoller } from '../dice/quinn.service';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { RumoursService } from './rumours.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const [a, admin] = [person('a'), person('admin', true)];
const quinn = (faces: number[]): DiceRoller => ({ roll: async (_u, dice) => ({ dice, total: faces.shift()!, result: '', faces: [], posted: false }) });
const MON = new Date('2027-02-08T18:00:00Z').getTime();

describe('RumoursService', () => {
    beforeEach(() => emptyDb());
    after(() => prisma.$disconnect());

    it('asks Media runners twice a week, and a roll tells the rumour with the highest DV beaten, more each time', async () => {
        const rumours = new RumoursService(prisma, undefined, quinn([9]));
        const media = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Scoop', slug: 'scoop', role: 'Media', roleRanks: { Media: 4 } } });
        await prisma.runner.create({ data: { ownerId: 'b', handle: 'Vex', slug: 'vex', role: 'Solo' } });
        await assert.rejects(rumours.save(a, null, { title: 'x', texts: { vague: 'y' } }), /Forbidden/);
        assert.equal(await rumours.ask(MON), 0);
        await rumours.save(admin, null, { title: 'Docks', texts: { vague: 'Something at the docks.', typical: 'Tyger Claws, pier 9.', detailed: 'Thursday, 2am, a Militech crate.' } });
        await rumours.save(admin, null, { title: 'Mayor', texts: { substantial: 'The mayor meets a Voodoo Boy at the Afterlife.' } });
        assert.equal(await rumours.ask(MON), 1);
        assert.equal(await rumours.ask(MON), 0);
        let view = await rumours.view(a, media.id);
        // 4 + 6 = 10: beats Vague (7) and Typical (9), not Substantial (11)
        view = await rumours.roll(a, media.id, view.checks[0].id, { roll: 6 });
        assert.deepEqual(view.heard.map((h) => [h.level, h.texts.map((t) => t.text)]), [['typical', ['Something at the docks.', 'Tyger Claws, pier 9.']]]);
        await assert.rejects(rumours.roll(a, media.id, view.checks[0].id, { roll: 6 }), /rolled already/);
        // Thursday, with Quinn: 13 beats Substantial, the mayor
        await rumours.ask(MON + 3 * 24 * 3600_000);
        view = await rumours.view(a, media.id);
        view = await rumours.roll(a, media.id, view.checks.find((c) => c.roll === null)!.id, { roll: null });
        assert.deepEqual(view.checks[0].told?.level, 'substantial');
        assert.equal(view.heard.length, 2);
        const listed = await rumours.list(admin);
        assert.deepEqual(listed.map((r) => [r.title, r.heard.map((h) => h.level)]), [['Mayor', ['substantial']], ['Docks', ['typical']]]);
    });
});
