import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { DiceRoller } from '../dice/quinn.service';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { AchievementsService } from './achievements.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b] = [person('a'), person('b')];

/** Quinn, rolling what it's told to */
const quinn = (faces: number[]): DiceRoller => ({ roll: async (_u, dice) => ({ dice, total: faces.shift()!, result: '', faces: [], posted: false }) });

describe('AchievementsService', () => {
    let crewId: string;
    let vex: string;
    let jinx: string;

    beforeEach(async () => {
        await emptyDb();
        const crew = await prisma.crew.create({ data: { name: 'Blackout', slug: 'blackout', ownerId: a.id, ranks: ['Boss', 'Crew'] } });
        crewId = crew.id;
        vex = (await prisma.runner.create({ data: { handle: 'Vex', slug: 'vex', role: 'solo', ownerId: a.id, lifestyle: 'high', cyberware: 2, roleRanks: { solo: 4 } } })).id;
        jinx = (await prisma.runner.create({ data: { handle: 'Jinx', slug: 'jinx', role: 'tech', ownerId: b.id, lifestyle: 'upper', roleRanks: { tech: 10 } } })).id;
        await prisma.crewMember.createMany({ data: [{ crewId, runnerId: vex, rank: 'Boss' }, { crewId, runnerId: jinx, rank: 'Crew' }] });
    });
    after(() => prisma.$disconnect());

    it('unlocks what the crew meets, credited to who meets it, once', async () => {
        await prisma.humanityEntry.createMany({ data: [{ runnerId: jinx, amount: 8, kind: 'change', note: 'Therapy' }, { runnerId: jinx, amount: 6, kind: 'change', note: 'therapy, week 2' }, { runnerId: vex, amount: 20, kind: 'change', note: 'Rest' }] });
        const service = new AchievementsService(prisma);
        const { unlocked } = await service.list(crewId);
        const by = Object.fromEntries(unlocked.map((u) => [u.key, u.runners.map((r) => r.handle).sort()]));
        assert.deepEqual(by, { 'chippin-in': ['Vex'], 'high-life': ['Jinx', 'Vex'], 'inner-peace': ['Jinx'], 'night-city-legend': ['Jinx'] });
        assert.ok(unlocked.every((u) => u.auto && !u.spent));
        assert.equal(await service.detect(crewId), 0);
    });

    it('spots a finished Badlands gig, and a wardrobe of every style', async () => {
        await prisma.runner.update({ where: { id: vex }, data: { lifestyle: 'low', cyberware: 0 } });
        await prisma.runner.update({ where: { id: jinx }, data: { roleRanks: { tech: 3 } } });
        const gig = await prisma.gig.create({ data: { name: 'Run', fixerName: 'Rogue', location: 'The Badlands, out past Rancho', brief: '', pay: 1000, status: 'completed', createdBy: admin.id } });
        await prisma.gigSlot.create({ data: { gigId: gig.id, runnerId: vex, state: 'confirmed', position: 0 } });
        const container = await prisma.inventoryContainer.create({ data: { runnerId: jinx, name: 'Wardrobe' } });
        const styles = ['Bag Lady Chic jacket', 'Gang Colours jacket', 'Generic Chic top', 'Bohemian skirt', 'Leisurewear hoodie', 'Nomad Leathers boots', 'Asia Pop hat', 'Urban Flash sneakers', 'Businesswear suit', 'High Fashion gown'];
        await prisma.inventoryItem.createMany({ data: styles.map((name) => ({ containerId: container.id, runnerId: jinx, name })) });
        const { unlocked } = await new AchievementsService(prisma).list(crewId);
        assert.deepEqual(unlocked.map((u) => [u.key, u.runners.map((r) => r.handle)]).sort(), [['clotheshorse', ['Jinx']], ['road-warrior', ['Vex']]]);
    });

    it('spots a paid Dangerous job, and a Typical one with no combat', async () => {
        await prisma.runner.update({ where: { id: vex }, data: { lifestyle: 'low', cyberware: 0 } });
        await prisma.runner.update({ where: { id: jinx }, data: { lifestyle: 'low', roleRanks: { tech: 3 } } });
        const gig = (data: object) => prisma.gig.create({ data: { name: 'Job', fixerName: 'Rogue', location: 'Watson', brief: '', pay: 1000, status: 'completed', createdBy: admin.id, ...data } });
        const on = (gigId: string, runnerId: string) => prisma.gigSlot.create({ data: { gigId, runnerId, state: 'confirmed', position: 0 } });
        const service = new AchievementsService(prisma);

        // Unpaid, Easy with no combat, and a fight on a Typical one: none of them count
        await on((await gig({ danger: 'dangerous', rewardEb: null })).id, vex);
        await on((await gig({ danger: 'easy', noCombat: true, rewardEb: 500 })).id, jinx);
        await on((await gig({ danger: 'typical', noCombat: false, rewardEb: 1000 })).id, jinx);
        await on((await gig({ status: 'open', danger: 'dangerous', rewardEb: 2000 })).id, jinx);
        assert.deepEqual((await service.list(crewId)).unlocked, []);

        // A runner's own pay on a Dangerous one counts for them
        const paid = await gig({ danger: 'dangerous', rewardEb: null });
        await on(paid.id, jinx);
        await prisma.gigReward.create({ data: { gigId: paid.id, runnerId: jinx, eb: 500 } });
        await on((await gig({ danger: 'typical', noCombat: true, rewardEb: 1000 })).id, vex);
        const { unlocked } = await service.list(crewId);
        assert.deepEqual(unlocked.map((u) => [u.key, u.runners.map((r) => r.handle)]).sort(), [['going-dark', ['Vex']], ['payday', ['Jinx']]]);
    });

    it('admins give one, and a credited runner opens its box, by hand or with Quinn', async () => {
        const service = new AchievementsService(prisma, undefined, quinn([3, 5]));
        await assert.rejects(service.grant(a, crewId, { key: 'payday', runnerIds: [vex] }), /Only admins/);
        const outsider = (await prisma.runner.create({ data: { handle: 'Nobody', slug: 'nobody', role: 'solo' } })).id;
        await assert.rejects(service.grant(admin, crewId, { key: 'payday', runnerIds: [outsider] }), /in the crew/);
        const payday = await service.grant(admin, crewId, { key: 'payday', runnerIds: [vex, jinx], note: 'the Arasaka job' });
        assert.equal(payday.auto, false);
        await assert.rejects(service.grant(admin, crewId, { key: 'payday', runnerIds: [vex] }), /already/);

        await assert.rejects(service.open(b, crewId, payday.id, { runnerId: vex, box: 1, item: 1 }), /players/);
        await assert.rejects(service.open(a, crewId, payday.id, { runnerId: vex, box: 2, item: null }), /both rolls/);
        const opened = await service.open(a, crewId, payday.id, { runnerId: vex });
        assert.deepEqual(opened.spent && opened.spent.how === 'box' && [opened.spent.box, opened.spent.item, opened.spent.quinn, opened.spent.by], [3, 5, true, 'Vex']);
        await assert.rejects(service.reroll(b, crewId, payday.id, jinx), /used already/);

        const vip = await service.grant(admin, crewId, { key: 'vip', runnerIds: [jinx] });
        const typed = await service.open(b, crewId, vip.id, { runnerId: jinx, box: 10, item: 6 });
        assert.equal(typed.spent?.how === 'box' && typed.spent.quinn, false);

        // Who used it stays credited when an admin changes the credits
        const edited = await service.edit(admin, crewId, payday.id, { runnerIds: [jinx] });
        assert.deepEqual(edited.runners.map((r) => r.handle).sort(), ['Jinx', 'Vex']);
        await service.revoke(admin, crewId, vip.id);
        assert.equal((await prisma.crewAchievement.count({ where: { crewId, key: { in: ['payday', 'vip'] } } })), 1);
    });
});
