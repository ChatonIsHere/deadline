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
import { analyse, NET_HOUSE, type NetView } from '../shared/net';
import type { Me } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { CrewsService } from './crews.service';
import { HqService } from './hq.service';
import { NetService } from './net.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c, outsider] = [person('a'), person('b'), person('c'), person('d')];

const members = { member: (id: string) => ({ id, name: id, avatar: null }), isEdgerunner: () => true, isFixerRunner: () => false, admins: () => [], dm: async () => [] } as unknown as MembersService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }) } as unknown as GigPostService;
const settings = { get: () => ({ guildId: '1', reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const emoji = { get: () => '' } as unknown as EmojiService;

describe('NetService', () => {
    let crews: CrewsService;
    let net: NetService;
    let crewId: string;
    let ids: Record<string, string>;

    const addRunner = async (ownerId: string, handle: string, role = 'Solo') => (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role, slug: toSlug(handle) } })).id);
    const saveAs = (user: Me, view: NetView, patch: Partial<Pick<NetView, 'design' | 'name'>> = {}) =>
        net.save(user, crewId, view.id, { name: view.name, design: view.design, crafter: view.crafter, updatedAt: view.updatedAt, ...patch });

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        crews = new CrewsService(prisma, members, gigs, notify, library);
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        const downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank);
        net = new NetService(prisma, crews, new HqService(prisma, crews, downtime, library, notify, bank));
        ids = {};
        await addRunner('a', 'Ace');
        await addRunner('b', 'Bix', 'Netrunner');
        await addRunner('c', 'Cog');
        crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: ids.Ace })).id;
        await crews.addMember(admin, crewId, ids.Bix);
        await crews.addMember(admin, crewId, ids.Cog);
    });

    after(() => prisma.$disconnect());

    it("lets founders and the crew's Netrunners design, and the crew look", async () => {
        await assert.rejects(net.create(c, crewId, { kind: 'hq', vehicleId: null, name: '' }), /Netrunners design/);
        const hq = await net.create(b, crewId, { kind: 'hq', vehicleId: null, name: '' });
        assert.equal(hq.floors, 3);
        assert.equal(hq.design.floor0, null);
        await assert.rejects(net.create(a, crewId, { kind: 'hq', vehicleId: null, name: '' }), /already has/);
        assert.equal((await net.list(c, crewId)).length, 1);
        await assert.rejects(net.list(outsider, crewId), /Only the crew/);
    });

    it("gives a vehicle floor 0, and goes when the vehicle does", async () => {
        const vehicle = await prisma.vehicle.create({ data: { crewId, name: 'Van' } });
        const view = await net.create(a, crewId, { kind: 'vehicle', vehicleId: vehicle.id, name: '' });
        assert.equal(view.design.floor0?.driveIce, 0);
        assert.equal(view.vehicle?.name, 'Van');
        await assert.rejects(net.create(a, crewId, { kind: 'vehicle', vehicleId: vehicle.id, name: '' }), /already has/);
        await prisma.vehicle.delete({ where: { id: vehicle.id } });
        assert.deepEqual(await net.list(a, crewId), []);
    });

    it('refuses a save over someone else’s', async () => {
        const view = await net.create(a, crewId, { kind: 'hq', vehicleId: null, name: '' });
        const saved = await saveAs(a, view, { name: 'Stack' });
        assert.equal(saved.name, 'Stack');
        await assert.rejects(saveAs(b, view, { name: 'Other' }), /Someone else saved/);
    });

    it('marks only a passing design bought, then prices what is added', async () => {
        let view = await net.create(a, crewId, { kind: 'hq', vehicleId: null, name: '' });
        const twoNodes = structuredClone(view.design);
        twoNodes.branches[0].floors[0].items = [
            { id: 'n1', kind: 'node', name: '', dv: 6 },
            { id: 'n2', kind: 'node', name: '', dv: 6 },
        ];
        view = await saveAs(a, view, { design: twoNodes });
        assert.equal(view.valid, false);
        await assert.rejects(net.markBought(a, crewId, view.id), /shared-floor upgrade/);

        twoNodes.branches[0].floors[0].shared = true;
        view = await saveAs(a, view, { design: twoNodes });
        view = await net.markBought(a, crewId, view.id);
        assert.deepEqual(view.bought && [view.bought.total, view.bought.by], [3_000 + 500 + 1_000, 'a']);
        await assert.rejects(net.markBought(a, crewId, view.id), /Nothing's been added/);

        const more = structuredClone(view.design);
        more.branches[0].floors.push({ id: 'f4', items: [], shared: false, barrier: null });
        view = await saveAs(a, view, { design: more });
        view = await net.markBought(a, crewId, view.id);
        assert.equal(view.bought?.total, 5_500);
    });

    it("pays the HQ's first setup from the Server Room's budget, then prices changes as normal", async () => {
        await prisma.crewImprovement.create({ data: { crewId, key: 'server-room', upgrades: 0 } });
        let view = await net.create(a, crewId, { kind: 'hq', vehicleId: null, name: '' });
        // Bought with the budget, not crafted
        const crafted = structuredClone(view.design);
        crafted.branches[0].floors[0].items = [{ id: 'w', kind: 'ice', ice: 'wisp', how: 'craft' }];
        view = await saveAs(a, view, { design: crafted });
        await assert.rejects(net.markBought(a, crewId, view.id), /nothing is crafted: Wisp is set to Craft/);
        view = await saveAs(a, view, { design: view.design.branches[0].floors[0].items.length ? { ...crafted, branches: [{ ...crafted.branches[0], floors: crafted.branches[0].floors.map((f) => ({ ...f, items: [] })) }] } : crafted });
        view = await net.markBought(a, crewId, view.id);
        assert.deepEqual(view.bought && [view.bought.budget, view.bought.total], [3_000, 0]);
        const more = structuredClone(view.design);
        more.branches[0].floors.push({ id: 'f4', items: [], shared: false, barrier: null });
        view = await saveAs(a, view, { design: more });
        view = await net.markBought(a, crewId, view.id);
        assert.deepEqual(view.bought && [view.bought.budget, view.bought.total], [3_000, 1_000]);
    });

    it('lets admins mark things crafted, so their time and materials are spent', async () => {
        const vehicle = await prisma.vehicle.create({ data: { crewId, name: 'Van' } });
        let view = await net.create(a, crewId, { kind: 'vehicle', vehicleId: vehicle.id, name: '' });
        const design = structuredClone(view.design);
        design.branches[0].floors[0].items = [{ id: 'w', kind: 'ice', ice: 'wisp', how: 'craft' }, { id: 'n', kind: 'node', name: '', dv: 10, how: 'craft' }];
        view = await saveAs(a, view, { design });
        const left = (v: NetView) => analyse(v.design, NET_HOUSE, { vehicle: true, bought: v.boughtDesign, crafted: v.crafted });
        assert.deepEqual([left(view).days, left(view).toSpend], [28.25, 1_020]);

        await assert.rejects(net.markCrafted(a, crewId, view.id, { keys: ['item:n'], crafted: true }), /Only an admin/);
        await assert.rejects(net.markCrafted(admin, crewId, view.id, { keys: ['floor:nope'], crafted: true }), /not something to craft/);
        const marked = await net.markCrafted(admin, crewId, view.id, { keys: ['item:n'], crafted: true });
        assert.deepEqual([left(marked).days, left(marked).toSpend, marked.total], [0.25, 20, view.total]);
        // Whoever had it open can still save
        assert.equal(marked.updatedAt, view.updatedAt);
        const renamed = structuredClone(design);
        renamed.branches[0].floors[0].items[1] = { id: 'n', kind: 'node', name: 'Brakes', dv: 10, how: 'craft' };
        view = await saveAs(a, view, { design: renamed });
        assert.equal(left(view).days, 0.25);
        // Something else in its place is work to do
        const better = structuredClone(renamed);
        better.branches[0].floors[0].items[1] = { id: 'n', kind: 'node', name: 'Brakes', dv: 12, how: 'craft' };
        view = await saveAs(a, view, { design: better });
        assert.equal(left(view).days > 1, true);
        view = await saveAs(a, view, { design: renamed });

        assert.equal(left(await net.markCrafted(admin, crewId, view.id, { keys: ['item:n', 'item:w'], crafted: true })).days, 0);
        assert.equal(left(await net.markCrafted(admin, crewId, view.id, { keys: ['item:n'], crafted: false })).days, 28);
        assert.equal((await net.list(c, crewId))[0].design.branches[0].floors[0].items.length, 2);
    });

    describe("a player's own", () => {
        it('are only theirs, with admins able to look', async () => {
            const mine = await net.createOwn(c, { name: 'Safehouse', vehicle: false });
            assert.equal(mine.kind, 'personal');
            assert.equal(mine.canEdit, true);
            await net.createOwn(c, { name: 'Rig', vehicle: true });
            assert.deepEqual((await net.mine(c)).map((n) => [n.name, n.forVehicle]).sort(), [['Rig', true], ['Safehouse', false]]);
            assert.deepEqual(await net.mine(a), []);
            await assert.rejects(net.get(a, null, mine.id), /No such/);
            assert.equal((await net.get(admin, null, mine.id)).canEdit, false);
            await assert.rejects(net.save(admin, null, mine.id, { name: 'x', design: mine.design, crafter: mine.crafter, updatedAt: mine.updatedAt }), /Only its owner/);
            // Not through a crew's address either
            await assert.rejects(net.get(c, crewId, mine.id), /No such/);
        });

        it('take only their own runners as the crafter', async () => {
            const mine = await net.createOwn(c, { name: '', vehicle: false });
            const save = (runnerId: string) => net.save(c, null, mine.id, { name: '', design: mine.design, crafter: { runnerId }, updatedAt: mine.updatedAt });
            await assert.rejects(save(ids.Ace), /one of your runners/);
            assert.equal((await save(ids.Cog)).crafterName, 'Cog');
        });

        it('share a view-only link anyone can open and copy, until it is turned off', async () => {
            const mine = await net.createOwn(c, { name: 'Safehouse', vehicle: false });
            const shared = await net.share(c, mine.id, true);
            const token = shared.shareToken!;
            assert.equal(shared.updatedAt, mine.updatedAt);
            const seen = await net.shared(a, token);
            assert.deepEqual([seen.name, seen.canEdit, seen.shareToken, seen.ownerName], ['Safehouse', false, null, 'c']);
            const copy = await net.copy(a, { token });
            assert.deepEqual([copy.name, copy.canEdit, copy.kind], ['Safehouse (copy)', true, 'personal']);
            assert.equal((await net.mine(a)).length, 1);
            await assert.rejects(net.share(a, mine.id, true), /No such/);
            await net.share(c, mine.id, false);
            await assert.rejects(net.shared(a, token), /doesn't work any more/);
        });

        it("copies a crew's into their own, for the crew's players", async () => {
            const crewNet = await net.create(a, crewId, { kind: 'hq', vehicleId: null, name: '' });
            const copy = await net.copy(c, { netId: crewNet.id });
            assert.deepEqual([copy.crewId, copy.name], [null, "The HQ's NET Architecture (copy)"]);
            await assert.rejects(net.copy(outsider, { netId: crewNet.id }), /Only the crew/);
        });
    });
});
