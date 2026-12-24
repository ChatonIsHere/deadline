import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { BankService } from '../bank/bank.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import { bookDv, hospitalPrice, treatmentCost } from '../shared/injuries';
import { suggestedEffects } from '../shared/humanity-effects';
import type { Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { InjuriesService } from './injuries.service';

const person = (id: string) => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const [a, b] = [person('a'), person('b')];
/** What's in an account: its entries */
const balance = async (accountId: string) => (await prisma.bankEntry.aggregate({ where: { accountId }, _sum: { amount: true } }))._sum.amount ?? 0;
const notify = { send: async (_k: string, users: string[]) => users } as unknown as NotifyService;

describe('critical injuries', () => {
    it("reads the hospital's DV from the book, and charges a visit by its highest", () => {
        assert.equal(bookDv('dismembered-arm'), 17);
        assert.equal(bookDv('broken-arm'), 13); // Paramedic DV15 or Surgery DV13: the easier
        assert.equal(bookDv('concussion'), 13); // the Quick Fix is permanent
        assert.deepEqual([10, 13, 14, 15, 17, 20].map(hospitalPrice), [50, 100, 100, 500, 1000, 1000]);
        assert.equal(treatmentCost('hospital', [13, 17, 15], 2), 1200);
        assert.equal(treatmentCost('trauma-team', [17], 2), 200);
        assert.equal(treatmentCost('medtech', [17], 2), 0);
    });

    it("doesn't suggest a week off while one was open", () => {
        const clues = { lifestyle: 'low', living: 'low-1', roles: [], starved: false, noActivities: true };
        assert.ok(suggestedEffects(clues).includes('week-off'));
        assert.ok(!suggestedEffects({ ...clues, injured: true }).includes('week-off'));
    });
});

describe('InjuriesService', () => {
    beforeEach(() => emptyDb());
    after(() => prisma.$disconnect());

    it('keeps them from a gig until a visit treats them, billed once, from an account', async () => {
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        const injuries = new InjuriesService(prisma, bank);
        const r = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Solo' } });
        const doc = await prisma.runner.create({ data: { ownerId: 'b', handle: 'Patch', slug: 'patch', role: 'Medtech' } });
        const crew = await prisma.crew.create({ data: { name: 'Blackout', slug: 'blackout', ownerId: 'a', ranks: ['Crew'] } });
        await prisma.crewMember.createMany({ data: [{ crewId: crew.id, runnerId: r.id, rank: 'Crew' }, { crewId: crew.id, runnerId: doc.id, rank: 'Crew' }] });
        const gig = await prisma.gig.create({ data: { name: 'The Arasaka job', fixerName: 'Rogue', location: 'Watson', brief: '', pay: 1000, status: 'completed', completedAt: new Date(), createdBy: 'admin' } });
        const other = await prisma.gig.create({ data: { name: 'Elsewhere', fixerName: 'Rogue', location: 'Watson', brief: '', pay: 1000, status: 'completed', createdBy: 'admin' } });
        await prisma.gigSlot.create({ data: { gigId: gig.id, runnerId: r.id, state: 'confirmed', position: 0 } });

        await assert.rejects(injuries.view(b, r.id), /Forbidden/);
        let view = await injuries.view(a, r.id);
        assert.deepEqual([view.medtechs, view.gigs.map((g) => g.name), view.executiveCover], [['Patch'], ['The Arasaka job'], false]);
        await assert.rejects(injuries.add(a, r.id, { injury: 'broken-arm', gigId: other.id }), /weren't on that gig/);
        await injuries.add(a, r.id, { injury: 'broken-arm', gigId: gig.id });
        await injuries.add(a, r.id, { injury: 'dismembered-hand', gigId: gig.id });
        view = await injuries.add(a, r.id, { name: 'Burnt hands', dv: 15, note: 'Incendiary' });
        assert.deepEqual(
            view.open.map((i) => [i.name, i.location, i.dv, i.gig?.name ?? null]).sort(),
            [['Broken Arm', 'Body', 13, 'The Arasaka job'], ['Burnt hands', 'Body', 15, null], ['Dismembered Hand', 'Body', 17, 'The Arasaka job']],
        );
        assert.match(view.open.find((i) => i.name === 'Broken Arm')!.effect, /drop what it held/);

        await assert.rejects(injuries.treat(a, r.id, { ids: view.open.map((i) => i.id), how: 'trauma-team' }), /Trauma Team Executive/);
        const account = (await bank.open(a, { runnerId: r.id, name: 'Main', opening: 2000 })).accounts[0].id;
        const [arm, hand] = ['Broken Arm', 'Dismembered Hand'].map((n) => view.open.find((i) => i.name === n)!.id);
        view = await injuries.treat(a, r.id, { ids: [arm, hand], how: 'hospital', nights: 3, who: 'Watson General', accountId: account });
        assert.deepEqual(view.open.map((i) => i.name), ['Burnt hands']);
        assert.deepEqual(view.treated.map((i) => [i.name, i.treated!.cost, i.treated!.who]).sort(), [['Broken Arm', 0, 'Watson General'], ['Dismembered Hand', 1300, 'Watson General']]);
        assert.equal(await balance(account), 700);
        await assert.rejects(injuries.treat(a, r.id, { ids: [arm], how: 'paid' }), /treated already/);

        // Executive cover takes the Surgery; a Medtech costs nothing
        await prisma.subscription.create({ data: { runnerId: r.id, entry: 'gear/trauma-team-executive', name: 'Trauma Team Executive', cost: 1000, period: 'month' } });
        const burnt = view.open[0].id;
        // Sent twice at once: treated and billed once
        const twice = (await injuries.add(a, r.id, { name: 'Bruised', dv: 13 })).open.find((i) => i.name === 'Bruised')!.id;
        const was = await balance(account);
        const both = await Promise.allSettled([1, 2].map(() => injuries.treat(a, r.id, { ids: [twice], how: 'hospital', accountId: account })));
        assert.deepEqual(both.map((x) => x.status).sort(), ['fulfilled', 'rejected']);
        const { treatedCost } = await prisma.criticalInjury.findUniqueOrThrow({ where: { id: twice } });
        assert.equal(was - (await balance(account)), treatedCost);
        await prisma.criticalInjury.delete({ where: { id: twice } });
        await prisma.bankEntry.deleteMany({ where: { accountId: account, amount: -treatedCost! } });
        view = await injuries.treat(a, r.id, { ids: [burnt], how: 'trauma-team' });
        assert.equal(view.treated.find((i) => i.id === burnt)!.treated!.cost, 0);
        assert.equal(await balance(account), 700);
        assert.equal((await injuries.view(a, r.id, Date.now() + 31 * 86_400_000)).treated.length, 0);
    });
});
