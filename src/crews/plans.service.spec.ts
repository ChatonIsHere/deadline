import { emptyDb, prisma } from '../test-db';
import { BankService } from '../bank/bank.service';
import type { LiveService } from '../live/live.service';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { PrefsService } from '../auth/prefs.service';
import type { EmojiService } from '../discord/emoji.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import { planTotal, type PlansView } from '../shared/plans';
import type { Me } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { CrewsService } from './crews.service';
import { HqService } from './hq.service';
import { PlansService } from './plans.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c, d, outsider] = [person('a'), person('b'), person('c'), person('d'), person('e')];

const members = { member: (id: string) => ({ id, name: id, avatar: null }), isEdgerunner: () => true, isFixerRunner: () => false, admins: () => [], dm: async () => [] } as unknown as MembersService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }) } as unknown as GigPostService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const emoji = { get: () => '' } as unknown as EmojiService;

const items = [
    { name: 'Turret', reason: 'the roof is open', cost: 1500, quantity: 2 },
    { name: 'Wiring', reason: '', cost: 1000, quantity: 1 },
];

describe('PlansService', () => {
    let crews: CrewsService;
    let plans: PlansService;
    let crewId: string;
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string, handle: string) => (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role: 'Solo', slug: toSlug(handle) } })).id);
    const propose = async (user: Me, handle: string, name: string) => (await plans.create(user, crewId, { runnerId: ids[handle], name, description: '', items })).plans.find((p) => p.name === name)!;
    const find = (view: PlansView, id: string) => view.plans.find((p) => p.id === id)!;
    const OWN: Record<string, string> = { a: 'Ace', b: 'Bix', c: 'Cog', d: 'Dee' };
    const vote = async (user: Me, id: string, yes: boolean, version = 1, handle = OWN[user.id]) => find(await plans.vote(user, crewId, id, { runnerId: ids[handle], yes, version }), id);
    const balance = async () => (await prisma.crewFundEntry.aggregate({ where: { crewId }, _sum: { amount: true } }))._sum.amount ?? 0;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        crews = new CrewsService(prisma, members, gigs, notify, library);
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        const downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank);
        plans = new PlansService(prisma, crews, new HqService(prisma, crews, downtime, library, notify, bank), bank);
        ids = {};
        for (const [owner, handle] of [['a', 'Ace'], ['b', 'Bix'], ['c', 'Cog'], ['d', 'Dee']]) await addRunner(owner, handle);
        crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.Ace })).id;
        for (const handle of ['Bix', 'Cog', 'Dee']) await crews.addMember(admin, crewId, ids[handle]);
    });

    after(() => prisma.$disconnect());

    it('takes 75% of the crew to pass, and no more votes after', async () => {
        const plan = await propose(b, 'Bix', 'Roof guns');
        assert.deepEqual(plan.votes.waiting.sort(), ['Ace', 'Bix', 'Cog', 'Dee']);
        await assert.rejects(plans.view(outsider, crewId), /Only the crew/);
        await assert.rejects(plans.vote(admin, crewId, plan.id, { runnerId: ids.Ace, yes: true, version: 1 }), /your own active runners/);
        await vote(a, plan.id, true);
        assert.equal((await vote(b, plan.id, true)).status, 'voting');
        // Changed their mind, and back
        await vote(b, plan.id, false);
        await vote(b, plan.id, true);
        const passed = await vote(c, plan.id, true);
        assert.equal(passed.status, 'approved');
        assert.equal(passed.decidedBy, null);
        await assert.rejects(vote(d, plan.id, false), /over/);
    });

    it('gives each runner a vote, so a player with two votes as each', async () => {
        await addRunner('b', 'Bax');
        await crews.addMember(admin, crewId, ids.Bax);
        const plan = await propose(b, 'Bax', 'Roof guns');
        const view = await plans.view(b, crewId);
        assert.equal(view.voters, 5);
        assert.equal(view.needed, 4);
        assert.deepEqual(view.mine.map((m) => m.name).sort(), ['Bax', 'Bix']);
        await vote(b, plan.id, true);
        const both = await vote(b, plan.id, false, 1, 'Bax');
        assert.deepEqual(both.myVotes, { [ids.Bix]: true, [ids.Bax]: false });
        assert.deepEqual([both.votes.yes, both.votes.no], [['Bix'], ['Bax']]);
        await assert.rejects(vote(a, plan.id, true, 1, 'Bax'), /your own/);
        // One who has retired has no vote, and the one they cast stops counting
        await prisma.runner.update({ where: { id: ids.Bax }, data: { status: 'retired' } });
        assert.deepEqual(find(await plans.view(b, crewId), plan.id).votes.no, []);
        await assert.rejects(vote(b, plan.id, true, 1, 'Bax'), /active/);
    });

    it('is turned down once it cannot pass, and a founder can still approve it', async () => {
        const plan = await propose(b, 'Bix', 'Roof guns');
        await vote(c, plan.id, false);
        assert.equal((await vote(a, plan.id, false)).status, 'declined');
        await assert.rejects(plans.decide(b, crewId, plan.id, { to: 'approved' }), /rank does that/);
        const after = find(await plans.decide(a, crewId, plan.id, { to: 'approved' }), plan.id);
        assert.equal(after.status, 'approved');
        assert.equal(after.decidedBy, 'Ace');
        assert.deepEqual(after.votes.no, ['Cog', 'Ace']);
    });

    it('clears the votes when it changes, and refuses votes on what it was', async () => {
        const plan = await propose(b, 'Bix', 'Roof guns');
        await vote(a, plan.id, true);
        await assert.rejects(plans.edit(c, crewId, plan.id, { name: 'Mine', description: '', items }), /put it forward/);
        const edited = find(await plans.edit(b, crewId, plan.id, { name: 'Bigger guns', description: '', items: [items[0]] }), plan.id);
        assert.equal(edited.votes.yes.length, 0);
        assert.equal(edited.items.length, 1);
        await assert.rejects(vote(a, plan.id, true), /changed while/);
        assert.equal((await vote(a, plan.id, true, 2)).myVotes[ids.Ace], true);
    });

    it('counts the votes again when someone leaves', async () => {
        const plan = await propose(b, 'Bix', 'Roof guns');
        await vote(a, plan.id, true);
        await vote(b, plan.id, true);
        await crews.removeMember(admin, crewId, ids.Dee);
        await plans.recount();
        assert.equal(find(await plans.view(a, crewId), plan.id).status, 'voting');
        await crews.removeMember(admin, crewId, ids.Cog);
        await plans.recount();
        assert.equal(find(await plans.view(a, crewId), plan.id).status, 'approved');
    });

    it('queues approved ones in the crew’s order, and lets a founder put one first', async () => {
        const [one, two, three] = [await propose(b, 'Bix', 'One'), await propose(b, 'Bix', 'Two'), await propose(b, 'Bix', 'Three')];
        for (const p of [one, two, three]) await plans.decide(a, crewId, p.id, { to: 'approved' });
        const names = async () => (await plans.view(a, crewId)).plans.map((p) => p.name);
        assert.deepEqual(await names(), ['One', 'Two', 'Three']);
        await plans.order(b, crewId, { runnerId: ids.Bix, plans: [three.id, one.id, two.id] });
        const view = await plans.order(c, crewId, { runnerId: ids.Cog, plans: [three.id, two.id, one.id] });
        assert.equal(view.orders, 2);
        assert.deepEqual(await names(), ['Three', 'One', 'Two']);
        await assert.rejects(plans.setFirst(b, crewId, two.id, true), /rank does that/);
        await plans.setFirst(a, crewId, two.id, true);
        assert.deepEqual(await names(), ['Two', 'Three', 'One']);
    });

    it('pays costs out of the projects account, puts them back, and finishes with the last', async () => {
        const account = await prisma.crewAccount.create({ data: { crewId, name: 'Works' } });
        await prisma.crewFundEntry.create({ data: { crewId, accountId: account.id, amount: 3500 } });
        const plan = await propose(b, 'Bix', 'Roof guns');
        const [turrets, wiring] = plan.items;
        assert.equal(planTotal(plan.items), 4000);
        await assert.rejects(plans.check(a, crewId, plan.id, turrets.id, { paid: 3000, fromAccount: false }), /approved/);
        await plans.decide(a, crewId, plan.id, { to: 'approved' });
        await assert.rejects(plans.check(a, crewId, plan.id, turrets.id, { paid: 3000, fromAccount: true }), /Pick an account/);
        await assert.rejects(plans.setAccount(b, crewId, account.id), /rank does that/);
        assert.equal((await plans.setAccount(a, crewId, account.id)).account?.balance, 3500);
        // Not shown to members, so they get its name and not what's in it
        assert.equal((await plans.view(b, crewId)).account?.balance, null);
        await assert.rejects(plans.check(c, crewId, plan.id, turrets.id, { paid: 0, fromAccount: false }), /put it forward/);
        await assert.rejects(plans.check(b, crewId, plan.id, turrets.id, { paid: 3000, fromAccount: true }), /pays out/);
        await assert.rejects(plans.check(a, crewId, plan.id, turrets.id, { paid: 9000, fromAccount: true }), /3,500eb/);
        assert.equal(find(await plans.view(a, crewId), plan.id).items[0].done, null);

        const both = await Promise.allSettled([1, 2].map(() => plans.check(a, crewId, plan.id, turrets.id, { paid: 2800, fromAccount: true })));
        assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1);
        assert.equal(await balance(), 700);
        assert.equal((await prisma.crewFundEntry.findFirstOrThrow({ where: { crewId, amount: -2800 } })).note, 'Roof guns: 2× Turret');
        await assert.rejects(plans.edit(b, crewId, plan.id, { name: 'x', description: '', items }), /started/);
        await assert.rejects(plans.remove(b, crewId, plan.id), /on record/);
        // The one who put it forward checks off what moves no money
        const done = find(await plans.check(b, crewId, plan.id, wiring.id, { paid: 900, fromAccount: false }), plan.id);
        assert.equal(done.status, 'done');
        assert.equal(await balance(), 700);

        await assert.rejects(plans.uncheck(b, crewId, plan.id, turrets.id), /rank can undo/);
        const undone = find(await plans.uncheck(a, crewId, plan.id, turrets.id), plan.id);
        assert.equal(undone.status, 'approved');
        assert.equal(await balance(), 3500);
    });
});
