import { emptyDb, prisma, withLimits } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { CrewsService } from '../crews/crews.service';
import type { MembersService } from '../discord/members.service';
import type { NotifyService } from '../discord/notify.service';
import { FilesService } from '../files/files.service';
import { GarageService } from '../garage/garage.service';
import type { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import type { AccessRule } from '../shared/access';
import type { FileOwner } from '../shared/files';
import { type ContainerInput, containerInput, type InventoryView, kindName, roomLabel } from '../shared/inventory';
import { type Me, MAX_ITEM_QUANTITY, vehicleInput } from '../shared/schemas';
import { InventoryService } from './inventory.service';

const person = (id: string, isAdmin = false): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false });
const [boss, keeper, medic, kid, outsider] = ['boss', 'keeper', 'medic', 'kid', 'outsider'].map((id) => person(id));
const admin = person('admin', true);

const members = { member: (id: string) => ({ id, name: id, avatar: null }) } as unknown as MembersService;
const library = { exists: async () => true, refreshUsage: async () => {} } as unknown as LibraryService;
const gigs = { gigsForCrew: async () => [], refresh: () => {}, refill: async () => {} } as unknown as GigsService;

describe('InventoryService', () => {
    let crews: CrewsService;
    let inventory: InventoryService;
    let crew: FileOwner;
    /** Runners by their player */
    let runner: Record<string, FileOwner>;

    const box = (name: string, access?: AccessRule[], room = 'main'): ContainerInput => ({ room, kind: 'shelves', name, note: '', access });
    const thing = (name: string, quantity = 1, description = '') => ({ name, quantity, description });
    /** "Shelves: 2 Rope, 1 Axe", or "Shelves: ?" for one they can store in without seeing */
    const show = (view: InventoryView) => view.containers.map((c) => `${c.name}: ${c.items ? c.items.map((i) => `${i.quantity} ${i.name}${i.description ? ` (${i.description})` : ''}`).join(', ') : '?'}`);
    const idOf = (view: InventoryView, name: string) => view.containers.find((c) => c.name === name)!.id;
    const itemOf = (view: InventoryView, name: string) => view.containers.flatMap((c) => c.items ?? []).find((i) => i.name === name)!.id;
    /** A container of the crew's with these rules, and its ID */
    const add = async (name: string, access: AccessRule[], room = 'main') => idOf(await inventory.addContainer(boss, crew, box(name, access, room)), name);

    beforeEach(async () => {
        await emptyDb();
        crews = new CrewsService(prisma, members, gigs, {} as NotifyService, library);
        inventory = new InventoryService(prisma, crews);
        crew = { kind: 'crews', id: (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'boss', ranks: ['Boss', 'Keeper', 'Kid'], inventoryRank: 'Keeper' } })).id };
        runner = {};
        for (const [ownerId, rank, role] of [['boss', 'Boss', 'Solo'], ['keeper', 'Keeper', 'Tech'], ['medic', 'Kid', 'Medtech'], ['kid', 'Kid', 'Solo']]) {
            const { id } = await prisma.runner.create({ data: { ownerId, handle: ownerId, slug: ownerId, role } });
            await prisma.crewMember.create({ data: { crewId: crew.id, runnerId: id, rank } });
            runner[ownerId] = { kind: 'runners', id };
        }
        runner.outsider = { kind: 'runners', id: (await prisma.runner.create({ data: { ownerId: 'outsider', handle: 'outsider', slug: 'outsider', role: 'Solo' } })).id };
    });
    after(() => prisma.$disconnect());

    it('shows each one what they can use, and nothing of the rest', async () => {
        const fridge = await add('Fridge', [{ to: 'role:Medtech', can: ['take'] }, { to: 'everyone', can: ['store'] }]);
        const safe = await add('Safe', []);
        await inventory.store(boss, crew, safe, thing('Gold', 3));
        await inventory.store(kid, crew, fridge, thing('Speedheal', 2));

        assert.deepEqual(show(await inventory.show(boss, crew)), ['Fridge: 2 Speedheal', 'Safe: 3 Gold']);
        assert.deepEqual(show(await inventory.show(admin, crew)), ['Fridge: 2 Speedheal', 'Safe: 3 Gold']);
        assert.deepEqual(show(await inventory.show(medic, crew)), ['Fridge: 2 Speedheal']);
        // Storing without seeing: what's in it isn't shown
        const seen = await inventory.show(kid, crew);
        assert.deepEqual(show(seen), ['Fridge: ?']);
        assert.equal(seen.containers[0].access, null);
        // The rank that sets things up goes by the permissions like anyone else
        assert.deepEqual(show(await inventory.show(keeper, crew)), ['Fridge: ?']);
        await assert.rejects(inventory.show(outsider, crew), /Only the crew/);

        const speedheal = itemOf(await inventory.show(boss, crew), 'Speedheal');
        await assert.rejects(inventory.removeItem(kid, crew, speedheal), /not there any more/);
        await assert.rejects(inventory.store(kid, crew, safe, thing('Rocks')), /isn't there any more/);
        await assert.rejects(inventory.saveContainer(medic, crew, fridge, { name: 'Mine' }), /can't change Fridge/);
        await inventory.removeItem(medic, crew, speedheal);
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Fridge: ', 'Safe: 3 Gold']);
    });

    it('keeps storing and taking apart', async () => {
        const locker = await add('Locker', [{ to: 'rank:Kid', can: ['see', 'store'] }, { to: 'rank:Keeper', can: ['take'] }]);
        const rope = itemOf(await inventory.store(kid, crew, locker, thing('Rope', 3)), 'Rope');
        await inventory.count(kid, crew, rope, 1);
        await assert.rejects(inventory.count(kid, crew, rope, -1), /can't take things out of Locker/);
        await assert.rejects(inventory.saveItem(kid, crew, rope, thing('String')), /can't take/);
        await inventory.count(keeper, crew, rope, -2);
        await assert.rejects(inventory.count(keeper, crew, rope, 1), /can't put things in Locker/);
        assert.deepEqual(show(await inventory.show(keeper, crew)), ['Locker: 2 Rope']);
    });

    it('counts from what is there, adds the same thing to itself, and never goes below one', async () => {
        const shelf = await add('Shelf', []);
        const id = itemOf(await inventory.store(boss, crew, shelf, thing('Grenade (Basic)', 3)), 'Grenade (Basic)');
        await Promise.all([inventory.count(boss, crew, id, -1), inventory.count(boss, crew, id, -1)]);
        await assert.rejects(inventory.count(boss, crew, id, -1), /There's 1 of it/);
        await Promise.all([inventory.store(boss, crew, shelf, thing('grenade (basic)', 2)), inventory.store(boss, crew, shelf, thing('Rope')), inventory.store(boss, crew, shelf, thing('Rope'))]);
        await inventory.store(boss, crew, shelf, thing('Rope', 1, 'the spare'));
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Shelf: 3 Grenade (Basic), 2 Rope, 1 Rope (the spare)']);
        await assert.rejects(inventory.store(boss, crew, shelf, thing('Rope', MAX_ITEM_QUANTITY)), /at most/);
    });

    it('has the main room, the improvements that are rooms, named ones and vehicles, and tells others only of those they use', async () => {
        await prisma.crewImprovement.createMany({ data: ['medbay', 'morale-boost', 'garage'].map((key) => ({ crewId: crew.id, key })) });
        const van = (await prisma.vehicle.create({ data: { crewId: crew.id, name: 'Van', nickname: 'Betsy' } })).id;
        await assert.rejects(inventory.addRoom(kid, crew, 'Den'), /Only the Boss and Keeper ranks/);
        const { rooms } = await inventory.addRoom(keeper, crew, 'Panic room');
        assert.deepEqual(rooms.map((r) => r.name), ['Main room', 'Garage', 'Medbay', 'Panic room', 'Betsy']);
        const panic = rooms[3].key;

        await add('Hidden', [], panic);
        await add('Trunk', [{ to: 'everyone', can: ['see'] }], `vehicle:${van}`);
        const seen = await inventory.show(kid, crew);
        assert.deepEqual([seen.rooms.map((r) => r.name), show(seen), seen.canBuild], [['Main room', 'Betsy'], ['Trunk: '], false]);
        await assert.rejects(inventory.addContainer(boss, crew, box('Desk', [], 'workshop')), /room isn't there/);

        // What was in them isn't lost with them
        await inventory.renameRoom(boss, crew, panic.slice(5), 'Vault');
        await inventory.removeRoom(boss, crew, panic.slice(5));
        await prisma.vehicle.delete({ where: { id: van } });
        const left = await inventory.show(boss, crew);
        assert.deepEqual(left.containers.map((c) => [c.name, c.room]), [['Hidden', 'main'], ['Trunk', 'main']]);
    });

    it('lets whoever makes a container use it, and whoever manages it say who else can', async () => {
        await assert.rejects(inventory.addContainer(kid, crew, box('Mine')), /Only the Boss/);
        const made = await inventory.addContainer(keeper, crew, box('Workbench', [{ to: 'role:Tech', can: ['see'] }]));
        const id = idOf(made, 'Workbench');
        assert.deepEqual(made.containers[0].access, [{ to: 'role:Tech', can: ['see'] }, { to: 'rank:Keeper', can: ['see', 'store', 'take', 'manage'] }]);
        // Without saying: everyone can use it
        assert.deepEqual((await inventory.addContainer(boss, crew, box('Box'))).containers[0].access, [{ to: 'everyone', can: ['see', 'store', 'take'] }]);

        await inventory.saveContainer(keeper, crew, id, { access: [{ to: `runner:${runner.kid.id}`, can: ['manage'] }] });
        assert.deepEqual(show(await inventory.show(keeper, crew)), ['Box: ']);
        assert.deepEqual((await inventory.saveContainer(kid, crew, id, { name: 'Kid bench', kind: 'desk' })).containers.map((c) => [c.name, c.kind]), [['Box', 'shelves'], ['Kid bench', 'desk']]);
        await assert.rejects(inventory.saveContainer(kid, crew, id, { access: [{ to: 'rank:Boss', can: [] as never[] }] }), /always/);
        await inventory.removeContainer(kid, crew, id);
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Box: ']);
    });

    it('follows renamed ranks, and forgets a runner who leaves', async () => {
        await add('Locker', [{ to: 'rank:Kid', can: ['see'] }, { to: `runner:${runner.medic.id}`, can: ['take'] }]);
        const ranks = (...names: [string, string | null][]) => crews.update(boss, crew.id, { name: 'Moxes', tagline: '', imageId: null, ranks: names.map(([name, was]) => ({ name, was })) });
        const access = async () => (await inventory.show(boss, crew)).containers[0].access!.map((r) => r.to);
        assert.equal((await ranks(['Boss', 'Boss'], ['Quartermaster', 'Keeper'], ['Rookie', 'Kid'])).inventoryRank, 'Quartermaster');
        assert.deepEqual(await access(), ['rank:Rookie', `runner:${runner.medic.id}`]);
        assert.deepEqual(show(await inventory.show(kid, crew)), ['Locker: ']);

        await crews.removeMember(boss, crew.id, runner.medic.id);
        await crews.addMember(admin, crew.id, runner.medic.id);
        assert.deepEqual(await access(), ['rank:Rookie']);
        await ranks(['Boss', 'Boss'], ['Newbie', null]);
        assert.deepEqual(await access(), []);
        assert.deepEqual(show(await inventory.show(kid, crew)), []);
    });

    it('keeps the usual kinds of container by key, and any other as typed', async () => {
        const kind = (typed: string) => containerInput.parse({ room: 'main', kind: typed, name: 'Box' }).kind;
        assert.deepEqual(['  medical   FRIDGE ', 'trunk', 'Coffin', 'Hollow  book', 'constructor'].map(kind), ['medical-fridge', 'trunk', 'Coffin', 'Hollow book', 'constructor']);
        assert.throws(() => kind('  '), /Say what kind/);
        await inventory.addContainer(boss, crew, { ...box('Under the floor'), kind: kind('Hollow book') });
        const [made] = (await inventory.show(boss, crew)).containers;
        assert.deepEqual([made.kind, kindName(made.kind), kindName('medical-fridge'), kindName('other')], ['Hollow book', 'Hollow book', 'Medical fridge', 'Something else']);
    });

    it('lets founders pick a rank to set things up with them', async () => {
        await assert.rejects(inventory.setRank(kid, crew.id, 'Kid'), /Forbidden/);
        await assert.rejects(inventory.setRank(boss, crew.id, 'Nobody'), /No such rank/);
        assert.equal((await inventory.setRank(boss, crew.id, 'Boss')).inventoryRank, null);
        assert.equal((await inventory.show(keeper, crew)).canBuild, false);
        assert.equal((await inventory.setRank(boss, crew.id, 'Kid')).inventoryRank, 'Kid');
        assert.equal((await inventory.show(kid, crew)).canBuild, true);
    });

    it("is a runner's player's alone: rooms in a place of their own, a bedroom in an HQ", async () => {
        const mine = runner.kid;
        await assert.rejects(inventory.show(boss, mine), /Only kid's player/);
        await inventory.addRoom(kid, mine, 'Attic');
        const attic = (await inventory.show(kid, mine)).rooms[1].key;
        await inventory.addContainer(kid, mine, box('Chest', undefined, attic));
        const home = await inventory.show(kid, mine);
        assert.deepEqual([home.rooms.map((r) => r.name), home.containers[0].room, home.containers[0].access, home.canAddRooms], [['Main room', 'Attic'], attic, null, true]);

        // Moving into the HQ: it's all in the bedroom, and back in its room if they move out again
        await prisma.runner.update({ where: { id: mine.id }, data: { living: 'crew' } });
        const hq = await inventory.show(kid, mine);
        assert.deepEqual([hq.rooms.map((r) => r.name), hq.containers[0].room, hq.canAddRooms], [['Bedroom'], 'main', false]);
        await assert.rejects(inventory.addRoom(kid, mine, 'Den'), /bedroom at the HQ/);
        await prisma.runner.update({ where: { id: mine.id }, data: { living: 'low-1' } });
        assert.equal((await inventory.show(kid, mine)).containers[0].room, attic);
    });

    describe('in properties', () => {
        const room = (id: string, name: string, purpose: string, o = {}) => ({ id, name, purposes: [purpose], beds: purpose === 'bedroom' ? 1 : 0, note: '', for: [], ...o });
        const place = (name: string, rooms: object[], o: object) => prisma.property.create({ data: { name, rooms: rooms as never, parking: [], rent: 1000, dtMonth: 0, dtGig: 0, humanity: 0, ...o } });
        const listed = async (user: Me, owner: FileOwner) => (await inventory.show(user, owner)).rooms.map((r) => `${r.key}: ${roomLabel(r)}`);
        const flat = [room('k', 'Kitchen', 'kitchen'), room('b1', 'Master', 'bedroom'), room('b2', 'Spare', 'bedroom')];
        const live = (id: string, data: object) => prisma.runner.update({ where: { id }, data });
        const custom = { living: 'custom', customLiving: { name: 'Flat', dtMonth: 0, dtGig: 0, rent: 1000, humanity: 0, parking: 0, bedrooms: 2 } };

        it('lists the rooms of every place of their own, the one they live in first', async () => {
            const { id } = runner.kid;
            await live(id, custom);
            await place('Safehouse', [room('s', 'Den', 'living'), room('sb', 'Cot', 'bedroom')], { runnerId: id });
            await place('Flat', flat, { runnerId: id, home: true });
            assert.deepEqual(await listed(kid, runner.kid), ['main: Master, Flat', 'place:k: Kitchen, Flat', 'place:b2: Spare, Flat', 'place:s: Den, Safehouse', 'place:sb: Cot, Safehouse']);

            // A tenant's bedroom is the tenant's: they have it and the shared rooms, and not the host's other places
            await prisma.runnerRoom.create({ data: { hostId: id, name: 'Spare', mode: 'fixed', tenantId: runner.medic.id } });
            await live(runner.medic.id, { living: 'shared' });
            assert.deepEqual((await listed(kid, runner.kid)).slice(0, 3), ['main: Master, Flat', 'place:k: Kitchen, Flat', 'place:s: Den, Safehouse']);
            assert.deepEqual(await listed(medic, runner.medic), ['main: Spare, Flat', 'place:k: Kitchen, Flat']);
            await assert.rejects(inventory.addContainer(medic, runner.medic, box('Box', undefined, 'place:s')), /room isn't there/);

            // Both keep things in the kitchen, and neither sees the other's
            await inventory.addContainer(medic, runner.medic, box('Tin', undefined, 'place:k'));
            assert.deepEqual((await inventory.show(kid, runner.kid)).containers, []);
        });

        it("lists an HQ's shared rooms with their bedroom, and brings things along when they leave", async () => {
            const { id } = runner.kid;
            await prisma.crew.update({ where: { id: crew.id }, data: { hqLiving: 'custom', hqRent: 1000, hqBeds: 2 } });
            await place('The Pit', [...flat, room('v', 'Vault', 'storage', { for: [runner.boss.id] })], { crewId: crew.id, home: true });
            const account = await prisma.crewAccount.create({ data: { crewId: crew.id, name: 'Rent' } });
            const share = await prisma.crewRentShare.create({ data: { crewAccountId: account.id, position: 0, mode: 'fixed', room: 'Spare' } });
            await live(id, { living: 'room', crewRoomId: share.id });
            assert.deepEqual(await listed(kid, runner.kid), ['main: Spare, The Pit', 'place:k: Kitchen, The Pit']);
            const places = await inventory.places(kid, runner.kid);
            assert.deepEqual(places[0].rooms, [{ key: 'main', name: 'Spare, The Pit', kind: 'wardrobe' }, { key: 'place:k', name: 'Kitchen, The Pit', kind: 'fridge' }]);
            const tin = idOf(await inventory.addContainer(kid, runner.kid, box('Tin', undefined, 'place:k')), 'Tin');
            const item = itemOf(await inventory.store(kid, runner.kid, tin, thing('Jack')), 'Jack');
            await inventory.move(kid, runner.kid, item, { quantity: 1, to: { owner: runner.kid, room: 'main' } });
            const at = async () => (await inventory.show(kid, runner.kid)).containers.map((c) => `${c.name} ${c.kind} ${c.room}`);
            assert.deepEqual(await at(), ['Tin shelves place:k', 'Wardrobe wardrobe main']);
            await live(id, { living: 'homeless-streets', crewRoomId: null });
            assert.deepEqual(await listed(kid, runner.kid), ['main: Belongings']);
            assert.deepEqual(await at(), ['Tin shelves main', 'Wardrobe wardrobe main']);
        });
    });

    it('moves things between containers, and between a crew and your runner in it', async () => {
        const shelf = await add('Shelf', [{ to: 'everyone', can: ['take'] }]);
        const crate = await add('Crate', [{ to: 'everyone', can: ['store'] }]);
        const pocket = idOf(await inventory.addContainer(kid, runner.kid, box('Pocket')), 'Pocket');
        const stranger = idOf(await inventory.addContainer(outsider, runner.outsider, box('Theirs')), 'Theirs');
        const ammo = itemOf(await inventory.store(boss, crew, shelf, thing('Ammo', 10, 'AP')), 'Ammo');
        const to = (owner: FileOwner, container: string) => ({ owner, container });

        assert.deepEqual((await inventory.places(kid, crew)).map((p) => [p.name, p.containers.map((c) => c.name)]), [['Moxes', ['Crate']], ['kid', ['Pocket']]]);
        assert.deepEqual((await inventory.places(kid, runner.kid)).map((p) => p.name), ['kid', 'Moxes']);

        await inventory.move(kid, crew, ammo, { quantity: 4, to: to(runner.kid, pocket) });
        await assert.rejects(inventory.move(kid, crew, ammo, { quantity: 7, to: to(crew, crate) }), /only 6/);
        await assert.rejects(inventory.move(kid, crew, ammo, { quantity: 1, to: to(crew, shelf) }), /in there already/);
        await assert.rejects(inventory.move(kid, crew, ammo, { quantity: 1, to: to(runner.outsider, stranger) }), /between a crew and your runners/);
        await inventory.move(kid, crew, ammo, { quantity: 6, to: to(crew, crate) });
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Crate: 6 Ammo (AP)', 'Shelf: ']);
        const mine = await inventory.show(kid, runner.kid);
        assert.deepEqual(show(mine), ['Pocket: 4 Ammo (AP)']);
        // Back again, on top of what's there
        await inventory.move(kid, runner.kid, itemOf(mine, 'Ammo'), { quantity: 4, to: to(crew, crate) });
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Crate: 10 Ammo (AP)', 'Shelf: ']);
        assert.deepEqual(show(await inventory.show(kid, runner.kid)), ['Pocket: ']);
    });

    it('moves things to a vehicle or room with no container, which gets one', async () => {
        await prisma.crewImprovement.create({ data: { crewId: crew.id, key: 'medbay' } });
        const van = `vehicle:${(await prisma.vehicle.create({ data: { crewId: crew.id, name: 'Van', nickname: 'Betsy' } })).id}`;
        const bike = `vehicle:${(await prisma.vehicle.create({ data: { runnerId: runner.keeper.id, name: 'Bike' } })).id}`;
        const fridge = await add('Fridge', [{ to: 'role:Medtech', can: ['take', 'store'] }, { to: 'rank:Keeper', can: ['take'] }], 'medbay');
        const med = itemOf(await inventory.store(boss, crew, fridge, thing('Speedheal', 6)), 'Speedheal');
        const rooms = async (user: Me) => (await inventory.places(user, crew)).map((p) => [p.name, p.rooms.map((r) => r.name)]);

        // Only those who can add a container are offered it
        assert.deepEqual(await rooms(boss), [['Moxes', ['Main room', 'Betsy']], ['boss', ['Main room']]]);
        assert.deepEqual(await rooms(medic), [['Moxes', []], ['medic', ['Main room']]]);
        await assert.rejects(inventory.move(medic, crew, med, { quantity: 1, to: { owner: crew, room: van } }), /Only the Boss and Keeper/);
        await assert.rejects(inventory.move(boss, crew, med, { quantity: 1, to: { owner: crew, room: bike } }), /room isn't there/);

        // Not enough of it: no empty trunk is left behind
        await assert.rejects(inventory.move(keeper, crew, med, { quantity: 9, to: { owner: crew, room: van } }), /only 6/);
        assert.deepEqual(show(await inventory.show(boss, crew)), ['Fridge: 6 Speedheal']);

        await inventory.move(keeper, crew, med, { quantity: 2, to: { owner: crew, room: van } });
        const trunk = (await inventory.show(boss, crew)).containers.find((c) => c.name === 'Trunk')!;
        assert.deepEqual([trunk.room, trunk.kind, trunk.items!.map((i) => [i.name, i.quantity])], [van, 'trunk', [['Speedheal', 2]]]);
        // For whoever could use the fridge, and whoever moved it
        assert.deepEqual(show(await inventory.show(medic, crew)), ['Fridge: 4 Speedheal', 'Trunk: 2 Speedheal']);
        assert.deepEqual(show(await inventory.show(kid, crew)), []);
        assert.equal((await inventory.show(keeper, crew)).containers.find((c) => c.name === 'Trunk')!.can.manage, true);
        assert.deepEqual(await rooms(boss), [['Moxes', ['Main room']], ['boss', ['Main room']]]);

        // To a runner's own vehicle
        await inventory.move(keeper, crew, med, { quantity: 4, to: { owner: runner.keeper, room: bike } });
        const mine = await inventory.show(keeper, runner.keeper);
        assert.deepEqual([show(mine), mine.containers[0].room], [['Trunk: 4 Speedheal'], bike]);
    });

    it('goes with a vehicle that changes hands, but for what the giver has no say over', async () => {
        const garage = new GarageService(prisma, crews, library, new FilesService(prisma, crews, library), members);
        const van = (await prisma.vehicle.create({ data: { runnerId: runner.keeper.id, name: 'Van' } })).id;
        await inventory.addContainer(keeper, runner.keeper, { ...box('Trunk', undefined, `vehicle:${van}`), kind: 'trunk' });
        // The one they put in themselves is its trunk
        await garage.onApplicationBootstrap();
        const mine = await inventory.show(keeper, runner.keeper);
        assert.deepEqual(mine.containers.map((c) => [c.name, c.fixed]), [['Trunk', true]]);
        await inventory.store(keeper, runner.keeper, idOf(mine, 'Trunk'), thing('Jack'));

        await garage.give(keeper, runner.keeper, van, crew);
        const theirs = await inventory.show(kid, crew);
        assert.deepEqual([show(theirs), theirs.containers[0].room, theirs.containers[0].can.take], [['Trunk: 1 Jack'], `vehicle:${van}`, true]);
        assert.deepEqual(show(await inventory.show(keeper, runner.keeper)), []);

        await add('Secret', [], `vehicle:${van}`);
        await garage.give(keeper, crew, van, runner.keeper);
        assert.deepEqual(show(await inventory.show(keeper, runner.keeper)), ['Trunk: 1 Jack']);
        const left = await inventory.show(boss, crew);
        assert.deepEqual([show(left), left.containers[0].room], [['Secret: '], 'main']);

        // Given without its trunk, it has an empty one
        await garage.give(keeper, runner.keeper, van, crew);
        await prisma.inventoryContainer.updateMany({ where: { vehicleId: van }, data: { access: [] } });
        await garage.give(keeper, crew, van, runner.keeper);
        assert.deepEqual(show(await inventory.show(keeper, runner.keeper)), ['Trunk: ']);
        const kept = (await inventory.show(boss, crew)).containers.find((c) => c.name === 'Trunk')!;
        assert.deepEqual([kept.items!.length, kept.room, kept.fixed], [1, 'main', false]);
    });

    it('gives an enclosed vehicle a trunk, and any vehicle a compartment for each Smuggling Upgrade', async () => {
        const garage = new GarageService(prisma, crews, library, new FilesService(prisma, crews, library), members);
        const mine = runner.keeper;
        const vehicle = (name: string, category: string, upgrades: string[] = []) => vehicleInput.parse({ name, category, upgrades });
        const inside = async () => (await inventory.show(keeper, mine)).containers.map((c) => c.name);
        const car = (await garage.add(keeper, mine, vehicle('EconoCompact', 'Compact Groundcar', ['Smuggling Upgrade']))).vehicles[0].id;
        assert.deepEqual(await inside(), ['Smuggling compartment', 'Trunk']);
        const bike = (await garage.add(keeper, mine, vehicle('Kusanagi', 'Superbike'))).vehicles[1].id;
        assert.equal((await inside()).length, 2);

        // They're part of it, though they can be renamed
        const id = idOf(await inventory.show(keeper, mine), 'Smuggling compartment');
        await assert.rejects(inventory.removeContainer(keeper, mine, id), /part of its vehicle/);
        await assert.rejects(inventory.saveContainer(keeper, mine, id, { room: 'main' }), /part of its vehicle/);
        await inventory.saveContainer(keeper, mine, id, { name: 'Under the seat', room: `vehicle:${car}` });
        await garage.save(keeper, mine, car, vehicle('EconoCompact', 'Compact Groundcar', ['Smuggling Upgrade ×3']));
        await garage.onApplicationBootstrap();
        assert.deepEqual(await inside(), ['Smuggling compartment 2', 'Smuggling compartment 3', 'Trunk', 'Under the seat']);

        // The upgrades out: only what has something in it is left, and it's an ordinary container now
        await inventory.store(keeper, mine, id, thing('Lace'));
        await garage.save(keeper, mine, car, vehicle('EconoCompact', 'Compact Groundcar'));
        const left = (await inventory.show(keeper, mine)).containers;
        assert.deepEqual(left.map((c) => [c.name, c.fixed]), [['Trunk', true], ['Under the seat', false]]);

        await garage.save(keeper, mine, bike, vehicle('Kusanagi', 'Superbike', ['Smuggling Upgrade']));
        assert.equal((await inside()).length, 3);
        // Gone for good: the empty ones go too, and what's kept goes to the main room
        await garage.remove(keeper, mine, bike);
        await garage.remove(keeper, mine, car);
        assert.deepEqual((await inventory.show(keeper, mine)).containers.map((c) => [c.name, c.room]), [['Under the seat', 'main']]);
    });

    describe('history', () => {
        /** "boss stored 3 Rope in Shelf", newest first */
        const told = async (user: Me, owner: FileOwner, container?: string) =>
            (await inventory.history(user, owner, { container })).entries.map((e) => [e.by, e.action, e.quantity || '', e.item, e.was && `(${e.was})`, e.container, e.other && `> ${e.other}`].filter(Boolean).join(' '));

        it('says who stored, took, changed and moved what', async () => {
            const shelf = await add('Shelf', [{ to: 'everyone', can: ['take', 'store'] }]);
            const crate = await add('Crate', [{ to: 'everyone', can: ['take', 'store'] }]);
            const rope = itemOf(await inventory.store(kid, crew, shelf, thing('Rope', 5)), 'Rope');
            // One after another is one line, until something else happens
            await inventory.count(medic, crew, rope, -1);
            await inventory.count(medic, crew, rope, -1);
            await inventory.saveItem(medic, crew, rope, thing('Rope', 4));
            await inventory.saveItem(medic, crew, rope, thing('Thin rope', 4));
            await inventory.move(boss, crew, rope, { quantity: 1, to: { owner: crew, container: crate } });
            await inventory.removeItem(kid, crew, rope);
            const expected = ['kid took 3 Thin rope Shelf', 'boss out 1 Thin rope Shelf > Crate', 'medic changed 4 Thin rope (4 Rope) Shelf', 'medic stored 1 Rope Shelf', 'medic took 2 Rope Shelf', 'kid stored 5 Rope Shelf'];
            assert.deepEqual(await told(kid, crew), [...expected, 'boss added Crate', 'boss added Shelf']);
            assert.deepEqual(await told(kid, crew, crate), ['boss in 1 Thin rope Crate > Shelf', 'boss added Crate']);
        });

        it('tells each one only about what they can see into', async () => {
            const safe = await add('Safe', []);
            const slot = await add('Slot', [{ to: 'everyone', can: ['store'] }]);
            const shelf = await add('Shelf', [{ to: 'everyone', can: ['take'] }]);
            await inventory.store(kid, crew, slot, thing('Note'));
            const gold = itemOf(await inventory.store(boss, crew, safe, thing('Gold', 3)), 'Gold');
            await inventory.move(boss, crew, gold, { quantity: 1, to: { owner: crew, container: shelf } });
            // Where it came from isn't theirs to know
            assert.deepEqual(await told(kid, crew), ['boss in 1 Gold Shelf', 'boss added Shelf']);
            await assert.rejects(inventory.history(kid, crew, { container: slot }), /can't/);
            await assert.rejects(inventory.history(kid, crew, { container: safe }), /isn't there/);
            await assert.rejects(inventory.history(outsider, crew, {}), /Only the crew/);
            await inventory.removeContainer(boss, crew, safe);
            assert.deepEqual((await told(boss, crew)).slice(0, 2), ['boss removed 2 Safe', 'boss out 1 Gold Safe > Shelf']);
            assert.deepEqual(await told(keeper, crew), ['boss in 1 Gold Shelf', 'boss added Shelf']);
        });

        it('is told on both sides between a crew and a runner, and stays behind when a vehicle goes', async () => {
            const garage = new GarageService(prisma, crews, library, new FilesService(prisma, crews, library), members);
            const van = (await prisma.vehicle.create({ data: { crewId: crew.id, name: 'Van' } })).id;
            const trunk = await add('Trunk', [], `vehicle:${van}`);
            const pocket = idOf(await inventory.addContainer(boss, runner.boss, box('Pocket')), 'Pocket');
            const jack = itemOf(await inventory.store(boss, crew, trunk, thing('Jack', 3)), 'Jack');
            await inventory.move(boss, crew, jack, { quantity: 1, to: { owner: runner.boss, container: pocket } });
            await garage.give(boss, crew, van, runner.boss);
            assert.deepEqual((await told(boss, crew)).slice(0, 2), ['boss left 2 Trunk > Van', 'boss out 1 Jack Trunk > boss']);
            assert.deepEqual(await told(boss, runner.boss), ['boss added 2 Trunk > Van', 'boss in 1 Jack Pocket > Moxes', 'boss added Pocket']);
            assert.deepEqual(await told(boss, runner.boss, trunk), ['boss added 2 Trunk > Van']);
        });

        it('comes a page at a time', async () => {
            const shelf = await add('Shelf', []);
            for (let i = 0; i < 31; i++) await inventory.store(boss, crew, shelf, thing(`Thing ${i}`));
            const first = await inventory.history(boss, crew, {});
            assert.deepEqual([first.entries.length, first.more], [30, true]);
            const rest = await inventory.history(boss, crew, { after: first.entries[29].id });
            assert.deepEqual([rest.entries.map((e) => e.item || e.action), rest.more], [['Thing 0', 'added'], false]);
        });
    });

    it('holds so much', async () => {
        await withLimits({ MAX_CREW_ITEMS: 2, MAX_CONTAINERS: 1, MAX_INVENTORY_ROOMS: 1 }, async () => {
            const shelf = await add('Shelf', []);
            await assert.rejects(add('Another', []), /1 containers at most/);
            await inventory.addRoom(boss, crew, 'Den');
            await assert.rejects(inventory.addRoom(boss, crew, 'Den 2'), /1 rooms/);
            await inventory.store(boss, crew, shelf, thing('Rope'));
            await inventory.store(boss, crew, shelf, thing('Tape'));
            // More of something already there is fine
            await inventory.store(boss, crew, shelf, thing('Rope', 2));
            await assert.rejects(inventory.store(boss, crew, shelf, thing('Torch')), /2 different things at most/);
            await inventory.store(admin, crew, shelf, thing('Torch'));
        });
    });
});
