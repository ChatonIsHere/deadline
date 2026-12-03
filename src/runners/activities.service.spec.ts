import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { type ActivityInput, activityInput, type Me } from '../shared/schemas';
import { ActivitiesService, activitiesFor } from './activities.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const admin = person('admin', true);
const a = person('a');

const input = (patch: Partial<ActivityInput> = {}): ActivityInput => activityInput.parse({ name: 'Rest', dt: 1, note: 'A day of rest', ...patch });

describe('ActivitiesService', () => {
    let activities: ActivitiesService;
    let n = 0;
    const runner = (ownerId: string | null, data: object = {}) => {
        n++;
        return prisma.runner.create({ data: { ownerId, handle: `R${n}`, slug: `r${n}`, role: 'Solo', ...data } });
    };
    const names = async (r: Awaited<ReturnType<typeof runner>>) => (await activitiesFor(prisma, await prisma.runner.findUniqueOrThrow({ where: { id: r.id } }))).map((x) => x.name);

    beforeEach(async () => {
        await emptyDb();
        activities = new ActivitiesService(prisma);
    });

    after(() => prisma.$disconnect());

    it('is for admins to make, change, order and delete', async () => {
        await assert.rejects(activities.create(a, input()), /Forbidden/);
        await assert.rejects(activities.list(a), /Forbidden/);
        const rest = await activities.create(admin, input());
        const therapy = await activities.create(admin, input({ name: 'Therapy', dt: 7, note: 'Therapy' }));
        assert.deepEqual((await activities.list(admin)).map((x) => x.name), ['Rest', 'Therapy']);
        await activities.reorder(admin, [therapy.id, rest.id]);
        assert.deepEqual((await activities.list(admin)).map((x) => x.name), ['Therapy', 'Rest']);
        const changed = await activities.update(admin, rest.id, input({ name: 'Sleep', dt: 2, note: 'Slept it off' }));
        assert.deepEqual([changed.name, changed.dt, changed.note], ['Sleep', 2, 'Slept it off']);
        await assert.rejects(activities.update(a, rest.id, input()), /Forbidden/);
        await activities.remove(admin, rest.id);
        assert.deepEqual((await activities.list(admin)).map((x) => x.name), ['Therapy']);
        // Crews or players picked, when it's for them
        assert.throws(() => input({ audience: 'crews' }), /Pick at least one crew/);
        assert.throws(() => input({ audience: 'players' }), /Pick at least one player/);
    });

    it("shows a runner everyone's, their crews' and their player's, and role ones for roles they have", async () => {
        const mine = await runner('a', { extraRoles: ['Medtech'] });
        const theirs = await runner('b', { role: 'Netrunner' });
        const crew = await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss'], members: { create: { runnerId: mine.id, rank: 'Boss' } } } });
        await activities.create(admin, input({ name: 'Everyone' }));
        await activities.create(admin, input({ name: 'Moxes only', audience: 'crews', crewIds: [crew.id] }));
        await activities.create(admin, input({ name: 'For b', audience: 'players', playerIds: ['b'] }));
        await activities.create(admin, input({ name: 'Solo hustle', role: 'Solo' }));
        await activities.create(admin, input({ name: 'Medtech hustle', role: 'Medtech' }));
        await activities.create(admin, input({ name: 'Netrunner hustle', role: 'Netrunner' }));
        assert.deepEqual(await names(mine), ['Everyone', 'Moxes only', 'Solo hustle', 'Medtech hustle']);
        assert.deepEqual(await names(theirs), ['Everyone', 'For b', 'Netrunner hustle']);
        // NPCs have no downtime
        assert.deepEqual(await names(await runner(null)), []);
    });

    it('gives what the runner’s rank in the role gives, and asks for a rank when there is none', async () => {
        await activities.create(admin, input({ name: 'Hustle', role: 'Solo', dt: 7, note: 'Hustle (Solo)', bands: { low: 'low pay', mid: 'mid pay', high: 'high pay' } }));
        await activities.create(admin, input({ name: 'Training', role: 'Solo' }));
        const band = async (ranks: object) => {
            const r = await runner('a', { roleRanks: ranks });
            return (await activitiesFor(prisma, r)).map((x) => [x.name, x.rank, x.band, x.needsRank]);
        };
        assert.deepEqual(await band({ Solo: 4 }), [['Hustle', 4, 'low pay', false], ['Training', 4, null, false]]);
        assert.deepEqual(await band({ Solo: 5 }), [['Hustle', 5, 'mid pay', false], ['Training', 5, null, false]]);
        assert.deepEqual(await band({ Solo: 10 }), [['Hustle', 10, 'high pay', false], ['Training', 10, null, false]]);
        // No rank: nothing to go by, so the hustle asks for one; one without bands doesn't care
        assert.deepEqual(await band({}), [['Hustle', null, null, true], ['Training', null, null, false]]);
    });
});
