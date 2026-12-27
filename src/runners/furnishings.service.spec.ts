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
import { FurnishingsService } from './furnishings.service';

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

describe('FurnishingsService', () => {
    let runners: RunnersService;
    let bank: BankService;
    let furnishings: FurnishingsService;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        runners = new RunnersService(prisma, members, settings, library, gigs, new CrewsService(prisma, members, gigs, notify, library), downtime, new SharingService(prisma, downtime));
        furnishings = new FurnishingsService(prisma, bank);
    });

    after(() => prisma.$disconnect());

    const [, a, b] = players;

    it('furnishes a bedroom, paid from an account or not, and needs somewhere to live', async () => {
        const vex = await runners.create(a, input());
        await assert.rejects(furnishings.add(a, vex.id, { entry: null, name: 'Beanbag' }), /no bedroom/);
        await runners.setLiving(a, vex.id, { living: 'low-1', lifestyle: null, customLiving: null, crewHomeId: null });
        const account = (await bank.open(a, { runnerId: vex.id, name: 'Main', opening: 1500 })).accounts[0];
        await assert.rejects(furnishings.add(a, vex.id, { entry: 'gear/soundproofing', name: 'All-Purpose Soundproofing', cost: 2000, accountId: account.id }), /has 1,500eb/);
        const room = await furnishings.add(a, vex.id, { entry: 'gear/soundproofing', name: 'All-Purpose Soundproofing', cost: 1000, accountId: account.id });
        await furnishings.add(a, vex.id, { entry: null, name: 'Neon sign', cost: 50 });
        assert.equal(await bank.balance(account.id), 500);
        const [sound, sign] = (await furnishings.view(a, vex.id)).furnishings;
        assert.match(sound.effect ?? '', /soundproofed/);
        assert.equal(sign.effect, null);
        assert.equal(room.place, 'Low class, 1 occupant');
        await assert.rejects(furnishings.view(b, vex.id), /Forbidden/);
    });

    it('puts a Hidden Compartment in their inventory, and only takes it out empty', async () => {
        const vex = await runners.create(a, input({ living: 'low-1' }));
        const view = await furnishings.add(a, vex.id, { entry: 'gear/hidden-compartment', name: 'Hidden Compartment', cost: 100 });
        const f = view.furnishings[0];
        const container = await prisma.inventoryContainer.findUniqueOrThrow({ where: { id: f.container!.id } });
        assert.deepEqual([container.runnerId, container.name, container.kind], [vex.id, 'Hidden compartment', 'Hidden compartment']);
        // In a room of the place, it's in that room of the inventory too
        const at = async () => (await prisma.inventoryContainer.findUniqueOrThrow({ where: { id: container.id } })).roomKey;
        const kitchen = (await furnishings.view(a, vex.id)).rooms.find((r) => !r.bedroom)!;
        await furnishings.place(a, vex.id, f.id, kitchen);
        assert.equal(await at(), `place:${kitchen.roomId}`);
        await furnishings.place(a, vex.id, f.id, { propertyId: null, roomId: null });
        assert.equal(await at(), 'main');
        await prisma.inventoryItem.create({ data: { containerId: container.id, runnerId: vex.id, name: 'Data shard' } });
        await assert.rejects(furnishings.remove(a, vex.id, f.id), /Empty the Hidden compartment first/);
        await prisma.inventoryItem.deleteMany({});
        assert.equal((await furnishings.remove(a, vex.id, f.id)).furnishings.length, 0);
        assert.equal(await prisma.inventoryContainer.count(), 0);
    });
});
