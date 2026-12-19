import { emptyDb, prisma } from '../test-db';
import { BankService } from '../bank/bank.service';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { CrewsService } from '../crews/crews.service';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import type { SettingsService } from '../settings/settings.service';
import { CORE_ROLES, type Me, type RunnerInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { DowntimeService } from './downtime.service';
import { RunnersService } from './runners.service';
import { SharingService } from './sharing.service';
import { monthlyDues } from './living';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const players = [admin, person('a'), person('b')];

const members = {
    me: async (id: string) => players.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: (id: string) => !!players.find((p) => p.id === id)?.isEdgerunner,
    isFixerRunner: (r: { role: string; ownerId: string | null }) => r.role === 'Fixer' && !r.ownerId,
    admins: () => [],
    dm: async () => [],
} as unknown as MembersService;
const settings = { get: () => ({ guildId: '1', runnerRoles: CORE_ROLES, reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }), askToConfirm: async () => {} } as unknown as GigPostService;

const input = (patch: Partial<RunnerInput> = {}): RunnerInput => ({
    handle: 'Vex',
    slug: toSlug(patch.handle ?? 'Vex'),
    role: 'Netrunner',
    extraRoles: [],
    roleRanks: {},
    imageId: null,
    artIds: [],
    tagline: null,
    living: null,
    lifestyle: null,
    customLiving: null,
    crewHomeId: null,
    fixerAlias: null,
    officeLocation: null,
    specialties: null,
    contact: null,
    bio: null,
    ...patch,
});

describe('SharingService', () => {
    let runners: RunnersService;
    let sharing: SharingService;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        const bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        sharing = new SharingService(prisma, downtime);
        runners = new RunnersService(prisma, members, settings, library, gigs, new CrewsService(prisma, members, gigs, notify, library), downtime, sharing);
    });

    after(() => prisma.$disconnect());

    const [, a, b] = players;
    const dues = async (...ids: string[]) => {
        const rows = await prisma.runner.findMany({ where: { id: { in: ids } } });
        const map = await monthlyDues(prisma, undefined, rows);
        return ids.map((id) => map.get(id));
    };
    /** A host in a Middle class place for 3 (6,000eb rent), and two others with nowhere yet */
    const setup = async () => {
        const host = await runners.create(a, input({ living: 'middle-3' }));
        const kit = await runners.create(b, input({ handle: 'Kit', slug: 'kit' }));
        const zed = await runners.create(b, input({ handle: 'Zed', slug: 'zed' }));
        return { host, kit, zed };
    };

    it("lets a spare bedroom for a share of the rent: the tenant pays theirs, the host what's left", async () => {
        const { host, kit } = await setup();
        const offered = await sharing.offer(a, host.id, { runnerId: kit.id, mode: 'fixed', value: 2000 });
        const room = offered.home!.rooms[0];
        assert.deepEqual([room.name, room.offeredTo?.id, room.part, offered.home!.part], ['Bedroom 2', kit.id, 2000, 6000]);
        // Nothing changes until they move in
        assert.deepEqual(await dues(host.id), [6000]);
        const theirs = await sharing.accept(b, room.id, kit.id);
        assert.equal(theirs.room?.host.id, host.id);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: kit.id } })).living, 'shared');
        assert.deepEqual(await dues(host.id, kit.id), [4000, 2000]);
        // Their DT is the host's place's
        const view = await runners.get(b, kit.id);
        assert.equal(view.downtime?.totals.dtMonth, 21);
    });

    it('needs a place of more than one bedroom, and only lets the spare ones', async () => {
        const { host, kit, zed } = await setup();
        const solo = await runners.create(a, input({ handle: 'Solo', slug: 'solo', living: 'low-1' }));
        await assert.rejects(sharing.offer(a, solo.id, { runnerId: kit.id, mode: 'rest' }), /more than one bedroom/);
        await sharing.offer(a, host.id, { runnerId: kit.id, mode: 'rest' });
        await sharing.offer(a, host.id, { runnerId: zed.id, mode: 'rest' });
        const third = await runners.create(a, input({ handle: 'Third', slug: 'third' }));
        await assert.rejects(sharing.offer(a, host.id, { runnerId: third.id, mode: 'rest' }), /all let or offered/);
        await assert.rejects(sharing.offer(a, host.id, { runnerId: kit.id, mode: 'rest' }), /already/);
    });

    it("splits the rest evenly with the host, and won't let fixed shares come to more than the rent", async () => {
        const { host, kit, zed } = await setup();
        const one = (await sharing.offer(a, host.id, { runnerId: kit.id, mode: 'rest' })).home!.rooms[0];
        await sharing.accept(b, one.id, kit.id);
        assert.deepEqual(await dues(host.id, kit.id), [3000, 3000]);
        await assert.rejects(sharing.offer(a, host.id, { runnerId: zed.id, mode: 'fixed', value: 7000 }), /more than/);
        const two = (await sharing.offer(a, host.id, { runnerId: zed.id, mode: 'percent', value: 50 })).home!.rooms[1];
        await sharing.accept(b, two.id, zed.id);
        assert.deepEqual(await dues(host.id, kit.id, zed.id), [1500, 1500, 3000]);
    });

    it('asks the tenant about a new share, which they take or move out over; the old one stands meanwhile', async () => {
        const { host, kit } = await setup();
        const room = (await sharing.offer(a, host.id, { runnerId: kit.id, mode: 'fixed', value: 2000 })).home!.rooms[0];
        await sharing.accept(b, room.id, kit.id);
        const asked = (await sharing.change(a, host.id, room.id, { name: 'The loft', mode: 'fixed', value: 3000 })).home!.rooms[0];
        assert.deepEqual([asked.name, asked.part, asked.ask?.part], ['The loft', 2000, 3000]);
        assert.deepEqual(await dues(kit.id), [2000]);
        await sharing.accept(b, room.id, kit.id);
        assert.deepEqual(await dues(host.id, kit.id), [3000, 3000]);
        await sharing.change(a, host.id, room.id, { name: 'The loft', mode: 'fixed', value: 4000 });
        await sharing.leave(b, room.id, kit.id);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: kit.id } })).living, null);
        assert.deepEqual(await dues(host.id), [6000]);
    });

    it('takes the tenants along when the host moves somewhere with room, and stops a move to somewhere without', async () => {
        const { host, kit, zed } = await setup();
        for (const r of [kit, zed]) {
            const view = await sharing.offer(a, host.id, { runnerId: r.id, mode: 'fixed', value: 1000 });
            await sharing.accept(b, view.home!.rooms.find((x) => x.offeredTo?.id === r.id)!.id, r.id);
        }
        await assert.rejects(runners.setLiving(a, host.id, { living: 'low-2', lifestyle: null, customLiving: null, crewHomeId: null }), /room for 1 besides/);
        await assert.rejects(runners.setLiving(a, host.id, { living: 'coffin', lifestyle: null, customLiving: null, crewHomeId: null }), /Take back the offers/);
        await runners.setLiving(a, host.id, { living: 'high-4', lifestyle: null, customLiving: null, crewHomeId: null });
        const rooms = (await sharing.view(a, host.id)).home!.rooms;
        assert.deepEqual(rooms.map((r) => r.moved), [true, true]);
        assert.deepEqual(await dues(host.id, kit.id), [10000, 1000]);
        const kitRoom = rooms.find((r) => r.tenant?.id === kit.id)!;
        assert.equal((await sharing.accept(b, kitRoom.id, kit.id)).room?.moved, false);
    });

    it("moves a tenant out when they pick somewhere else to live, and everyone out when the host retires", async () => {
        const { host, kit, zed } = await setup();
        await assert.rejects(runners.setLiving(b, kit.id, { living: 'shared', lifestyle: null, customLiving: null, crewHomeId: null }), /accepting their offer/);
        for (const r of [kit, zed]) {
            const view = await sharing.offer(a, host.id, { runnerId: r.id, mode: 'rest' });
            await sharing.accept(b, view.home!.rooms.find((x) => x.offeredTo?.id === r.id)!.id, r.id);
        }
        await runners.setLiving(b, kit.id, { living: 'low-1', lifestyle: null, customLiving: null, crewHomeId: null });
        assert.equal((await sharing.view(a, host.id)).home!.rooms.length, 1);
        assert.deepEqual(await dues(host.id), [3000]);
        await runners.retire(a, host.id, { status: 'retired' });
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: zed.id } })).living, null);
        assert.equal(await prisma.runnerRoom.count(), 0);
    });
});
