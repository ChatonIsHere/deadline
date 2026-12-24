import { ForbiddenException } from '@nestjs/common';
import { emptyDb, prisma, withLimits } from '../test-db';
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
import { CORE_ROLES, type Me, type RunnerInput, runnerInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { DowntimeService } from './downtime.service';
import { RunnersService } from './runners.service';
import { runnerParking } from '../garage/vehicles';
import { checkVehicleHome } from '../properties/homes';
import { SharingService } from './sharing.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const players = [admin, person('a'), person('b')];

const members = {
    me: async (id: string) => players.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: (id: string) => !!players.find((p) => p.id === id)?.isEdgerunner,
    isFixerRunner: (r: { role: string; ownerId: string | null }) => r.role === 'Fixer' && (!r.ownerId || playerFixers.has(r.ownerId)),
    admins: () => [],
    dm: async () => [],
} as unknown as MembersService;
/** Players with the Fixer role on the server */
const playerFixers = new Set<string>();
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

describe('RunnersService', () => {
    let runners: RunnersService;
    let gigs: GigsService;
    let bank: BankService;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        runners = new RunnersService(prisma, members, settings, library, gigs, new CrewsService(prisma, members, gigs, notify, library), downtime, new SharingService(prisma, downtime));
    });

    after(() => prisma.$disconnect());

    it('lists their crews with the logo and their rank', async () => {
        const vex = await runners.create(players[1], input());
        const logo = await prisma.image.create({ data: { inLibrary: false, kind: 'avatar' } });
        await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss', 'Kid'], imageId: logo.id, members: { create: { runnerId: vex.id, rank: 'Kid' } } } });
        const [crew] = (await runners.get(players[2], vex.id)).crews;
        assert.deepEqual([crew.name, crew.imageId, crew.rank], ['Moxes', logo.id, 'Kid']);
    });

    it("keeps a rank for each of the runner's roles, and drops ranks for roles they don't have", async () => {
        const vex = await runners.create(players[1], input({ extraRoles: ['Tech'], roleRanks: { Netrunner: 6, Tech: 2, Solo: 9 } }));
        assert.deepEqual(vex.ranks, { Netrunner: 6, Tech: 2 });
        const after = await runners.update(players[1], vex.id, input({ role: 'Solo', extraRoles: [], roleRanks: { Netrunner: 6, Tech: 2, Solo: 9 } }));
        assert.deepEqual(after.ranks, { Solo: 9 });
        assert.throws(() => runnerInput.parse({ ...input({ handle: 'Zed' }), roleRanks: { Netrunner: 11 } }));
    });

    it("makes a player's new runner at Rank 4 or more in their main role, and lets it come down later", async () => {
        await assert.rejects(runners.create(players[1], input({ handle: 'Low', slug: 'low', roleRanks: { Netrunner: 3 } })), /main role starts at Rank 4/);
        const vex = await runners.create(players[1], input({ extraRoles: ['Tech'], roleRanks: { Tech: 1 } }));
        assert.deepEqual(vex.ranks, { Netrunner: 4, Tech: 1 });
        const after = await runners.update(players[1], vex.id, input({ extraRoles: ['Tech'], roleRanks: { Netrunner: 2, Tech: 1 } }));
        assert.equal(after.ranks.Netrunner, 2);
    });

    it('keeps the roles in the order their player put them, the main one anywhere, each once', async () => {
        const vex = await runners.create(players[1], input({ role: 'Tech', extraRoles: ['Solo', 'Medtech'], roleOrder: ['Solo', 'Tech', 'Medtech'] }));
        assert.deepEqual([vex.role, vex.extraRoles, vex.roles], ['Tech', ['Solo', 'Medtech'], ['Solo', 'Tech', 'Medtech']]);
        // No ranks given: the main role starts at Rank 4 (the table's rule), the rest at 1
        assert.deepEqual(vex.ranks, { Tech: 4, Solo: 1, Medtech: 1 });
        // An order that isn't their roles is ignored: the main one first
        const after = await runners.update(players[1], vex.id, input({ role: 'Tech', extraRoles: ['Solo'], roleOrder: ['Solo', 'Nomad'] }));
        assert.deepEqual(after.roles, ['Tech', 'Solo']);
        await assert.rejects(runners.update(players[1], vex.id, input({ role: 'Tech', extraRoles: ['Solo', 'Tech'] })), /Each role only once/);
    });

    describe('gallery', () => {
        const pictures = () => Promise.all([1, 2, 3].map(async () => (await prisma.image.create({ data: { inLibrary: false, kind: 'art' } })).id));

        it('keeps pictures in the order given', async () => {
            const [one, two, three] = await pictures();
            const vex = await runners.create(players[1], input({ artIds: [three, one, two] }));
            assert.deepEqual((await runners.get(players[1], vex.id)).artIds, [three, one, two]);
        });

        it('replaces the set on saving', async () => {
            const [one, two, three] = await pictures();
            const vex = await runners.create(players[1], input({ artIds: [one, two] }));
            await runners.update(players[1], vex.id, input({ artIds: [three, one] }));
            assert.deepEqual((await runners.get(players[1], vex.id)).artIds, [three, one]);
            await runners.update(players[1], vex.id, input());
            assert.deepEqual((await runners.get(players[1], vex.id)).artIds, []);
        });

        it('shows to everyone', async () => {
            const [one] = await pictures();
            const vex = await runners.create(players[1], input({ artIds: [one] }));
            assert.deepEqual((await runners.get(players[2], vex.id)).artIds, [one]);
        });

        it('checks the pictures exist', async () => {
            const exists = library.exists;
            library.exists = async () => false;
            await assert.rejects(runners.create(players[1], input({ artIds: ['aaaaaaaa-0000-4000-8000-000000000000'] })), /Upload it again/);
            library.exists = exists;
        });

        it('takes at most twelve, once each', () => {
            const ids = Array.from({ length: 13 }, (_, i) => `aaaaaaaa-0000-4000-8000-${String(i).padStart(12, '0')}`);
            const base = { handle: 'Vex', role: 'Solo', extraRoles: [], imageId: null, fixerAlias: null, officeLocation: null, specialties: null, contact: null, bio: null };
            assert.equal(runnerInput.safeParse({ ...base, artIds: ids }).success, false);
            assert.deepEqual(runnerInput.parse({ ...base, artIds: [ids[0], ids[0]] }).artIds, [ids[0]]);
        });
    });

    describe('downtime', () => {
        it('only shows it to their player and admins', async () => {
            const vex = await runners.create(players[1], input({ living: 'low-1', lifestyle: 'low' }));
            assert.equal((await runners.get(players[1], vex.id)).downtime?.totals.dtMonth, 17);
            assert.equal((await runners.get(admin, vex.id)).downtime?.living, 'low-1');
            assert.equal((await runners.get(players[2], vex.id)).downtime, null);
        });

        it('has none for NPCs', async () => {
            const npc = await runners.create(admin, input({ ownerId: null, role: 'Fixer', handle: 'Mr Blue' }));
            assert.equal((await runners.get(admin, npc.id)).downtime, null);
        });

        it('starts paying the month after it is set up', async () => {
            const vex = await runners.create(players[1], input());
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } })).downtimeGrantedFor, null);
            // A lifestyle with nowhere to live waits for a place: its first rent is still to come
            await runners.update(players[1], vex.id, input({ lifestyle: 'squalid' }));
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } })).downtimeGrantedFor, null);
            await runners.update(players[1], vex.id, input({ living: 'coffin', lifestyle: 'squalid' }));
            const month = (await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } })).downtimeGrantedFor;
            assert.match(month!, /^\d{4}-\d{2}$/);
            await prisma.runner.update({ where: { id: vex.id }, data: { downtimeGrantedFor: '2020-01' } });
            await runners.update(players[1], vex.id, input({ living: 'coffin', lifestyle: 'low' }));
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } })).downtimeGrantedFor, '2020-01');
        });

        it('starts them free in a cube hotel, or asks for the first month of rent anywhere else', async () => {
            const vex = await runners.create(players[1], input({ living: 'coffin', lifestyle: 'low' }));
            const free = (await runners.get(players[1], vex.id)).downtime!;
            assert.equal(free.starting, false);
            assert.equal(free.thisMonth, null);
            assert.equal(await prisma.downtimeEntry.count({ where: { runnerId: vex.id } }), 0);

            // Somewhere paid: only its rent, no lifestyle or DT, and just once
            const kit = await runners.create(players[1], input({ handle: 'Kit', living: 'low-1', lifestyle: 'middle' }));
            const paid = (await runners.get(players[1], kit.id)).downtime!;
            assert.deepEqual(paid.thisMonth && { dt: paid.thisMonth.dt, due: paid.thisMonth.due, first: paid.thisMonth.first, bill: paid.thisMonth.bill }, { dt: 0, due: 1000, first: true, bill: null });
            assert.equal(paid.balance, 0);
            assert.equal(paid.entries[0].note, "First month's rent");
            await runners.update(players[1], kit.id, input({ handle: 'Kit', living: 'middle-2', lifestyle: 'middle' }));
            assert.equal(await prisma.downtimeEntry.count({ where: { runnerId: kit.id } }), 1);
        });

        it('starts them in any place listed for runners, a cube still free with its rent changed', async () => {
            const template = (data: object) => prisma.propertyTemplate.create({ data: { name: 'Loft', rent: 1500, dtMonth: 14, dtGig: 5, humanity: 1, takers: 'both', rooms: [{ name: 'Bedroom', purposes: ['bedroom'], count: 1, beds: 1, note: '' }], parking: [], ...data } });
            const loft = await template({});
            const kit = await runners.create(players[1], input({ handle: 'Kit', living: 'coffin', lifestyle: 'low', templateId: loft.id }));
            const d = (await runners.get(players[1], kit.id)).downtime!;
            assert.deepEqual([d.living, d.customLiving?.name, d.totals.dtMonth, d.thisMonth?.first, d.thisMonth?.due], ['custom', 'Loft', 17, true, 1500]);
            assert.deepEqual((await prisma.property.findMany({ where: { runnerId: kit.id } })).map((p) => [p.name, p.home, p.owned]), [['Loft', true, false]]);

            const cube = await template({ name: 'Cube', key: 'coffin', rent: 700 });
            const vex = await runners.create(players[1], input({ templateId: cube.id }));
            assert.equal(await prisma.downtimeEntry.count({ where: { runnerId: vex.id } }), 0);
            assert.equal((await runners.get(players[1], vex.id)).downtime!.starting, false);

            const shut = await template({ listed: false });
            await assert.rejects(runners.create(players[1], input({ handle: 'Nix', templateId: shut.id })), /isn't there to rent/);
            await prisma.propertyTemplate.deleteMany();
        });

        it('lives in a vehicle of theirs with Housing Capacity, or sleeps in any enclosed one', async () => {
            const vex = await runners.create(players[1], input({ living: 'coffin', lifestyle: 'low' }));
            const live = (living: 'vehicle' | 'homeless-vehicle', vehicleId?: string) => runners.setLiving(players[1], vex.id, { living, lifestyle: 'low', customLiving: null, crewHomeId: null, ...(vehicleId && { vehicleId }) });
            const now = async () => { const r = await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } }); return [r.living, r.homeVehicleId]; };
            const gives = (d: { totals: { dtMonth: number; dtGig: number; rent: number; humanity: number } }) => [d.totals.dtMonth, d.totals.dtGig, d.totals.rent, d.totals.humanity];

            // Not on a bike, whatever's fitted
            await prisma.vehicle.create({ data: { runnerId: vex.id, name: 'Roadbike', upgrades: ['Housing Capacity'] } });
            await assert.rejects(live('homeless-vehicle'), /enclosed vehicle/);
            await assert.rejects(live('vehicle'), /Housing Capacity/);

            const car = await prisma.vehicle.create({ data: { runnerId: vex.id, name: 'Compact Groundcar', upgrades: ['Heavy Chassis'] } });
            await assert.rejects(live('vehicle'), /Housing Capacity/);
            assert.deepEqual(gives((await live('homeless-vehicle')).downtime!), [10, 6, 0, -1]);
            assert.deepEqual(await now(), ['homeless-vehicle', car.id]);
            // Its lease ended with the move
            assert.equal(await prisma.property.count({ where: { runnerId: vex.id } }), 0);

            const van = await prisma.vehicle.create({ data: { runnerId: vex.id, name: 'Compact Groundcar', upgrades: ['Heavy Chassis', 'Housing Capacity'], family: true } });
            // With the Family, not with them
            await assert.rejects(live('vehicle'), /Housing Capacity/);
            await prisma.vehicle.update({ where: { id: van.id }, data: { familyState: 'out' } });
            await assert.rejects(live('vehicle', car.id), /Housing Capacity/);
            assert.deepEqual(gives((await live('vehicle', van.id)).downtime!), [17, 7, 0, 0]);
            assert.deepEqual(await now(), ['vehicle', van.id]);
            // It isn't parked anywhere: the bike and the car are, with nowhere to
            const parked = await runnerParking(prisma, await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } }));
            assert.deepEqual([parked.used, parked.out.length, parked.mine], [2, 2, 3]);
            // A change of lifestyle leaves them in it
            await live('vehicle');
            assert.deepEqual(await now(), ['vehicle', van.id]);
            assert.equal(await checkVehicleHome(prisma, vex.id), null);

            // Without Housing Capacity they're homeless in it; without it, in the car; without that, on the streets
            await prisma.vehicle.update({ where: { id: van.id }, data: { upgrades: ['Heavy Chassis'] } });
            assert.equal((await checkVehicleHome(prisma, vex.id))!.living, 'homeless-vehicle');
            assert.deepEqual(await now(), ['homeless-vehicle', van.id]);
            await prisma.vehicle.delete({ where: { id: van.id } });
            await checkVehicleHome(prisma, vex.id);
            assert.deepEqual(await now(), ['homeless-vehicle', car.id]);
            await prisma.vehicle.delete({ where: { id: car.id } });
            assert.deepEqual(await checkVehicleHome(prisma, vex.id), { living: 'homeless-streets', vehicle: null });
            assert.deepEqual(await now(), ['homeless-streets', null]);
            assert.equal(await checkVehicleHome(prisma, vex.id), null);
        });

        it("takes the first month's rent from the bank, or owes it when that's short", async () => {
            const rich = await runners.create(players[1], input({ handle: 'Rich' }));
            const poor = await runners.create(players[1], input({ handle: 'Poor' }));
            const richBank = await bank.open(players[1], { runnerId: rich.id, name: 'Main', opening: 5000 });
            await bank.open(players[1], { runnerId: poor.id, name: 'Main', opening: 500 });
            assert.equal((await runners.get(players[1], rich.id)).downtime?.starting, true);

            await runners.update(players[1], rich.id, input({ handle: 'Rich', living: 'low-2' }));
            const account = richBank.accounts[0].id;
            assert.equal(await bank.balance(account), 3500);
            const entry = await prisma.bankEntry.findFirstOrThrow({ where: { accountId: account, kind: 'bills' } });
            assert.match(entry.note!, /^First month's rent, /);
            assert.ok((await runners.get(players[1], rich.id)).downtime?.thisMonth?.bill?.paidFrom);

            await runners.update(players[1], poor.id, input({ handle: 'Poor', living: 'low-1' }));
            assert.deepEqual((await bank.forRunner(players[1], poor.id)).owed.map((o) => o.amount), [1000]);
        });

        it('only keeps custom numbers while living is custom', async () => {
            const customLiving = { name: 'Flat', dtMonth: 14, dtGig: 5, rent: 500, humanity: 0, parking: 1 };
            const vex = await runners.create(players[1], input({ living: 'custom', customLiving }));
            assert.deepEqual((await runners.get(players[1], vex.id)).downtime?.customLiving, customLiving);
            await runners.update(players[1], vex.id, input({ living: 'coffin', customLiving }));
            assert.equal((await runners.get(players[1], vex.id)).downtime?.customLiving, null);
        });

        it('changes only where and how they live from the downtime page, starting the month the first time', async () => {
            const vex = await runners.create(players[1], input({ tagline: 'Quiet one', bio: 'Netrunner.' }));
            const kept = await runners.setLiving(players[1], vex.id, { living: 'low-1', lifestyle: 'low', customLiving: null, crewHomeId: null });
            assert.deepEqual([kept.downtime?.living, kept.downtime?.lifestyle, kept.tagline, kept.bio], ['low-1', 'low', 'Quiet one', 'Netrunner.']);
            assert.match((await prisma.runner.findUniqueOrThrow({ where: { id: vex.id } })).downtimeGrantedFor!, /^\d{4}-\d{2}$/);
            assert.equal(kept.downtime?.thisMonth?.first, true);

            await assert.rejects(runners.setLiving(players[2], vex.id, { living: 'coffin', lifestyle: null, customLiving: null, crewHomeId: null }), /Forbidden/);
            const customLiving = { name: 'Flat', dtMonth: 14, dtGig: 5, rent: 500, humanity: 0, parking: 1 };
            assert.deepEqual((await runners.setLiving(admin, vex.id, { living: 'custom', lifestyle: 'low', customLiving, crewHomeId: null })).downtime?.customLiving, customLiving);
            assert.equal((await runners.setLiving(players[1], vex.id, { living: 'coffin', lifestyle: 'low', customLiving, crewHomeId: null })).downtime?.customLiving, null);
        });
    });

    it("makes a player's runner their own", async () => {
        assert.equal((await runners.create(players[1], input())).ownerId, 'a');
    });

    it('lets admins make runners for a player, or NPC fixers', async () => {
        assert.equal((await runners.create(admin, input({ ownerId: 'b' }))).ownerId, 'b');
        assert.equal((await runners.create(admin, input({ ownerId: null, role: 'Fixer', handle: 'Mr Blue' }))).ownerId, null);
        await assert.rejects(runners.create(admin, input({ ownerId: null, handle: 'Mr Green' })), /NPC needs the Fixer role/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'stranger', handle: 'Mr Red' })), /isn't on the server/);
    });

    it('ties gigs posted with a typed fixer name to the fixer made later by that name', async () => {
        const typed = await prisma.gig.create({ data: { name: 'Wrong Box', fixerName: 'jay', location: 'Watson', brief: '', pay: 1000, status: 'completed', createdBy: 'admin' } });
        const other = await prisma.gig.create({ data: { name: 'Soup Run', fixerName: 'Mother Ember', location: 'Watson', brief: '', pay: 1000, status: 'completed', createdBy: 'admin' } });
        const jay = await runners.create(admin, input({ ownerId: null, role: 'Fixer', handle: 'Jay' }));
        const linked = await prisma.gig.findUniqueOrThrow({ where: { id: typed.id } });
        assert.deepEqual([linked.fixerRunnerId, linked.fixerName], [jay.id, 'Jay']);
        assert.equal((await prisma.gig.findUniqueOrThrow({ where: { id: other.id } })).fixerRunnerId, null);
        // A player making a fixer by that name gets the finished ones, never one that's still running
        const live = await prisma.gig.create({ data: { name: 'Live', fixerName: 'Padre', location: 'Watson', brief: '', pay: 1000, status: 'open', createdBy: 'admin' } });
        const done = await prisma.gig.create({ data: { name: 'Done', fixerName: 'Padre', location: 'Watson', brief: '', pay: 1000, status: 'completed', createdBy: 'admin' } });
        playerFixers.add(players[1].id);
        const padre = await runners.create(players[1], input({ role: 'Fixer', handle: 'Padre', slug: 'padre' })).finally(() => playerFixers.clear());
        assert.deepEqual(await Promise.all([live, done].map(async (g) => (await prisma.gig.findUniqueOrThrow({ where: { id: g.id } })).fixerRunnerId)), [null, padre.id]);
        // An alias set later links gigs under that name too
        await prisma.gig.update({ where: { id: other.id }, data: { fixerName: 'The Jaybird' } });
        await runners.update(admin, jay.id, input({ ownerId: null, role: 'Fixer', handle: 'Jay', fixerAlias: 'The Jaybird' }));
        assert.equal((await prisma.gig.findUniqueOrThrow({ where: { id: other.id } })).fixerRunnerId, jay.id);
    });

    it("lists fixers with when their latest gig went out or was played", async () => {
        const jay = await runners.create(admin, input({ ownerId: null, role: 'Fixer', handle: 'Jay' }));
        const gig = (data: object) => prisma.gig.create({ data: { name: 'Job', fixerName: 'Jay', fixerRunnerId: jay.id, location: 'Watson', brief: '', pay: 1000, createdBy: 'admin', ...data } });
        const lastGigAt = async () => (await runners.fixers()).find((f) => f.id === jay.id)?.lastGigAt;
        assert.equal(await lastGigAt(), null);
        await gig({ status: 'draft', createdAt: new Date(5_000) });
        assert.equal(await lastGigAt(), null);
        await gig({ status: 'completed', createdAt: new Date(1_000), sessionAt: new Date(3_000) });
        await gig({ status: 'open', createdAt: new Date(2_000) });
        assert.equal(await lastGigAt(), 3_000);
    });

    it('limits active runners per player, but not retired ones or admins', async () => {
        await withLimits({ MAX_ACTIVE_RUNNERS: 2 }, async () => {
            const first = await runners.create(players[1], input({ handle: 'One' }));
            await runners.create(players[1], input({ handle: 'Two' }));
            await assert.rejects(runners.create(players[1], input({ handle: 'Three' })), /2 active runners/);
            await runners.retire(players[1], first.id, { status: 'retired' });
            await runners.create(players[1], input({ handle: 'Three' }));
            await assert.rejects(runners.retire(players[1], first.id, { status: 'active' }), /2 active runners/);
            await runners.create(admin, input({ ownerId: 'a', handle: 'Four' }));
        });
    });

    it('keeps aliases one of a kind, as links compare them', async () => {
        await runners.create(players[1], input({ handle: 'Mr. B', slug: 'mrb' }));
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'mr b', slug: 'other' })), /alias is taken/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: '2077', slug: 'other' })), /can't be used/);
        // One letter is fine for an alias
        assert.equal((await runners.create(admin, input({ ownerId: 'b', handle: 'V', slug: 'vee' }))).handle, 'V');
    });

    it('keeps fixer aliases one of a kind with the aliases, and puts the fixer page at the handle', async () => {
        const vex = await runners.create(players[1], input({ handle: 'Vex', fixerAlias: 'Mr. Hands' }));
        assert.equal(vex.fixerName, 'Mr. Hands');
        assert.equal(vex.fixerSlug, 'vex');
        // The link from before still finds them
        assert.equal(await runners.resolve('mr-hands'), vex.id);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Mr Hands', slug: 'hands' })), /taken/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Kit', fixerAlias: 'vex' })), /taken/);
        // The same as their own alias is no fixer alias
        const same = await runners.update(players[1], vex.id, input({ handle: 'Vex', fixerAlias: 'VEX' }));
        assert.equal(same.fixerAlias, null);
        assert.equal(same.fixerSlug, 'vex');
    });

    it('picks the handle once, when the runner is made, and keeps it through a new alias', async () => {
        const vex = await runners.create(players[1], input({ handle: 'Vex', slug: 'vex' }));
        assert.equal(vex.slug, 'vex');
        assert.equal(await runners.resolve('vex'), vex.id);
        assert.equal(await runners.resolve('VEX'), vex.id);
        assert.equal(await runners.resolve(vex.id), vex.id);
        const renamed = await runners.update(players[1], vex.id, input({ handle: 'Vex Prime', slug: 'vex-prime' }));
        assert.equal(renamed.handle, 'Vex Prime');
        assert.equal(renamed.slug, 'vex');
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Kit', slug: 'vex' })), /taken/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Kit', slug: 'k' })), /a handle is/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Kit', slug: 'new' })), /already uses/);
        await assert.rejects(runners.create(admin, input({ ownerId: 'b', handle: 'Kit', slug: undefined })), /Pick a handle/);
        assert.deepEqual(await runners.unsetHandles('a'), []);
    });

    it('asks once for the handle of a runner made before handles were fixed', async () => {
        const vex = await runners.create(players[1], input({ handle: 'Vex', slug: 'vex' }));
        await prisma.runner.update({ where: { id: vex.id }, data: { handleSetAt: null } });
        assert.deepEqual((await runners.unsetHandles('a')).map((r) => r.slug), ['vex']);
        assert.deepEqual(await runners.unsetHandles('b'), []);
        assert.deepEqual(await runners.checkHandle('vex', vex.id), { free: true, reason: null });
        await assert.rejects(runners.setHandle(players[2], vex.id, 'nope'), /Forbidden/);
        const set = await runners.setHandle(players[1], vex.id, 'vex-v');
        assert.equal(set.slug, 'vex-v');
        // The old link still finds them, and nobody else can take it
        assert.equal(await runners.resolve('vex'), vex.id);
        assert.equal((await runners.checkHandle('vex')).free, false);
        assert.deepEqual(await runners.unsetHandles('a'), []);
        await assert.rejects(runners.setHandle(players[1], vex.id, 'vex-w'), /Only an admin/);
        // An admin can, and every link it had still finds them
        assert.equal((await runners.setHandle(admin, vex.id, 'vex-w')).slug, 'vex-w');
        assert.equal(await runners.resolve('vex'), vex.id);
        assert.equal(await runners.resolve('vex-v'), vex.id);
        // Keeping today's link is a pick too
        const kit = await runners.create(players[1], input({ handle: 'Kit', slug: 'kit' }));
        await prisma.runner.update({ where: { id: kit.id }, data: { handleSetAt: null } });
        assert.equal((await runners.setHandle(players[1], kit.id, 'kit')).slug, 'kit');
        assert.equal(await prisma.runnerOldSlug.count({ where: { runnerId: kit.id } }), 0);
    });

    it("won't let players make runners for someone else", async () => {
        await assert.rejects(runners.create(players[1], input({ ownerId: 'b' })), /Forbidden/);
        await assert.rejects(runners.create(players[1], input({ ownerId: null, role: 'Fixer' })), /Forbidden/);
    });

    it('lets admins hand a runner to another player, but not mid-gig', async () => {
        const vex = await runners.create(players[1], input());
        assert.equal((await runners.update(admin, vex.id, input({ ownerId: 'b' }))).ownerId, 'b');

        const gig = await gigs.create(admin, {
            name: 'Job',
            fixerName: 'Rogue',
            fixerRunnerId: null,
            location: 'Watson',
            type: null,
            pay: 100,
            splitPay: false,
            brief: 'Go.',
            primaryObjective: ['Go.'],
            imageId: null,
            objectives: [],
            slots: [{ crewId: null, count: 1 }],
        });
        await gigs.join('b', gig.id);
        await assert.rejects(runners.update(admin, vex.id, input({ ownerId: 'a' })), /off their live gigs/);
        // Editing other things is fine
        assert.equal((await runners.update(admin, vex.id, input({ handle: 'Vex Prime' }))).handle, 'Vex Prime');
    });

    it("keeps a Neuroport for a runner's player, tab or no tab, and shows it to nobody else", async () => {
        const vex = await runners.create(person('a'), input());
        assert.deepEqual(vex.neuroport, { on: false, design: { parts: [], deck: true } });
        const design = { parts: [{ id: 'w', kind: 'passwall' as const, from: 'self-ice' as const, firewall: null }], deck: false };
        assert.deepEqual((await runners.setNeuroport(person('a'), vex.id, { on: true })).neuroport?.on, true);
        assert.deepEqual((await runners.setNeuroport(person('a'), vex.id, { design })).neuroport, { on: true, design });
        // Off and on again, it's as they left it
        assert.deepEqual((await runners.setNeuroport(person('a'), vex.id, { on: false })).neuroport, { on: false, design });
        // Saving the rest of them leaves it alone
        assert.deepEqual((await runners.update(person('a'), vex.id, input({ tagline: 'new' }))).neuroport, { on: false, design });

        assert.equal((await runners.get(person('b'), vex.id)).neuroport, null);
        assert.deepEqual((await runners.get(admin, vex.id)).neuroport?.design, design);
        await assert.rejects(runners.setNeuroport(person('b'), vex.id, { on: true }), ForbiddenException);
        const npc = await runners.create(admin, input({ handle: 'Padre', role: 'Fixer', ownerId: null }));
        assert.equal(npc.neuroport, null);
        await assert.rejects(runners.setNeuroport(admin, npc.id, { on: true }), /NPC/);
    });

    it("leaves the HQ bedroom they had to the crew when they die, retire or are deleted", async () => {
        const crew = await prisma.crew.create({ data: { name: 'Rust', slug: 'rust', ownerId: 'a', ranks: ['Boss'], hqLiving: 'abandoned-factory' } });
        const account = await prisma.crewAccount.create({ data: { crewId: crew.id, name: 'Rent', bills: true } });
        const bedroom = { id: 'den', name: 'Den', purposes: ['bedroom'], beds: 1, note: '', for: [], class: 'high' };
        const hq = await prisma.property.create({ data: { crewId: crew.id, key: 'abandoned-factory', name: 'Factory', open: true, rent: 7500, dtMonth: 21, dtGig: 8, humanity: 3, home: true, rooms: [bedroom] } });
        for (const end of ['dead', 'retired', 'deleted'] as const) {
            const vex = await runners.create(players[1], input({ handle: `Vex ${end}`, slug: `vex-${end}` }));
            const share = await prisma.crewRentShare.create({ data: { crewAccountId: account.id, runnerId: vex.id, room: 'Den', mode: 'rest' } });
            await prisma.runner.update({ where: { id: vex.id }, data: { living: 'room', crewRoomId: share.id } });
            if (end === 'deleted') await runners.delete(admin, vex.id);
            else await runners.retire(admin, vex.id, { status: end, obituary: '' } as never);
            assert.deepEqual([end, (await prisma.crewRentShare.findUnique({ where: { id: share.id } }))?.runnerId], [end, null]);
            assert.deepEqual((await prisma.property.findUniqueOrThrow({ where: { id: hq.id } })).rooms, [bedroom]);
            await prisma.crewRentShare.delete({ where: { id: share.id } });
        }
    });
});
