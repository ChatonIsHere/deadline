import { emptyDb, prisma } from '../test-db';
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
import { NET_HOUSE, type NetView } from '../shared/net';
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
    const saveAs = (user: Me, view: NetView, patch: Partial<Pick<NetView, 'design' | 'settings' | 'name'>> = {}) =>
        net.save(user, crewId, view.id, { name: view.name, design: view.design, settings: view.settings, crafter: view.crafter, updatedAt: view.updatedAt, ...patch });

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        crews = new CrewsService(prisma, members, gigs, notify, library);
        const downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client);
        net = new NetService(prisma, crews, new HqService(prisma, crews, downtime, library, notify));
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
        const vehicle = await prisma.crewVehicle.create({ data: { crewId, name: 'Van' } });
        const view = await net.create(a, crewId, { kind: 'vehicle', vehicleId: vehicle.id, name: '' });
        assert.equal(view.design.floor0?.driveIce, 0);
        assert.equal(view.vehicle?.name, 'Van');
        await assert.rejects(net.create(a, crewId, { kind: 'vehicle', vehicleId: vehicle.id, name: '' }), /already has/);
        await prisma.crewVehicle.delete({ where: { id: vehicle.id } });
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
        view = await saveAs(a, view, { design: twoNodes, settings: NET_HOUSE });
        view = await net.markBought(a, crewId, view.id);
        assert.deepEqual(view.bought && [view.bought.total, view.bought.by], [3_000 + 500 + 1_000, 'a']);
        await assert.rejects(net.markBought(a, crewId, view.id), /Nothing's been added/);

        const more = structuredClone(view.design);
        more.branches[0].floors.push({ id: 'f4', items: [], shared: false, barrier: null });
        view = await saveAs(a, view, { design: more });
        view = await net.markBought(a, crewId, view.id);
        assert.equal(view.bought?.total, 5_500);
    });
});
