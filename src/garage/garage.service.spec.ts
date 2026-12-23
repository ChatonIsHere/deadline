import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { ChatsService } from '../chats/chats.service';
import type { CrewsService } from '../crews/crews.service';
import type { MembersService } from '../discord/members.service';
import { FilesService } from '../files/files.service';
import type { LibraryService } from '../library/library.service';
import type { FileOwner } from '../shared/files';
import { blankDesign } from '../shared/net';
import type { CrewView, Me, VehicleInput, VehicleView } from '../shared/schemas';
import { GarageService } from './garage.service';
import { runnerParking } from './vehicles';

const person = (id: string): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false });
const [founder, member, outsider] = ['a', 'b', 'd'].map(person);

const blank: VehicleInput = { name: 'Van', category: '', nickname: '', upgrades: [], note: '', type: 'land', sdp: null, sp: null, seats: null, combatSpeed: null, topSpeed: null, photoIds: [], family: false };
/** A vehicle's view as its edit form would send it back. */
const inputOf = ({ photos, ...v }: VehicleView): VehicleInput => ({ ...blank, ...Object.fromEntries(Object.keys(blank).flatMap((k) => (k in v ? [[k, v[k as keyof typeof v]]] : []))), photoIds: photos, family: !!v.family });

describe('GarageService', () => {
    let garage: GarageService;
    let files: FilesService;
    let crew: FileOwner;
    let vex: FileOwner;
    const told: string[] = [];

    beforeEach(async () => {
        await emptyDb();
        told.length = 0;
        // Middle class for four: 2 parking
        const crewId = (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss', 'Runner'], hqLiving: 'middle-4' } })).id;
        const vexId = (await prisma.runner.create({ data: { ownerId: 'b', handle: 'Vex', slug: 'vex', role: 'Solo', living: 'middle-2' } })).id;
        await prisma.crewMember.create({ data: { crewId, runnerId: vexId, rank: 'Runner' } });
        crew = { kind: 'crews', id: crewId };
        vex = { kind: 'runners', id: vexId };
        const at = (ownerId: string, rank: string) => ({ ownerId, rank, role: 'Solo', extraRoles: [] as string[] });
        const view = { id: crewId, name: 'Moxes', slug: 'moxes', ranks: ['Boss', 'Runner'], inventoryRank: null, members: [at('a', 'Boss'), at('b', 'Runner')] } as unknown as CrewView;
        const library = { exists: async () => true, refreshUsage: async () => {} } as unknown as LibraryService;
        const chats = {
            announce: async (_: string, n: { title: string }) => void told.push(`crew: ${n.title}`),
            system: async (id: string, _: string, __: unknown, n: { title: string }) => void told.push(`${id}: ${n.title}`),
        } as unknown as ChatsService;
        const crews = { get: async () => view } as unknown as CrewsService;
        files = new FilesService(prisma, crews, library, chats);
        garage = new GarageService(prisma, crews, library, files, { member: (id: string) => ({ id, name: `${id}'s name`, avatar: null }) } as unknown as MembersService, chats);
    });
    after(() => prisma.$disconnect());

    it("keeps which of a Family Vehicle's upgrades came through Moto", async () => {
        const upgrades = ['Heavy Chassis', 'Housing Capacity'];
        const van = (await garage.add(member, vex, { ...blank, family: true, upgrades, motoUpgrades: ['Housing Capacity', 'NOS'] })).vehicles[0];
        assert.deepEqual(van.motoUpgrades, ['Housing Capacity']);
        const save = async (patch: object) => (await garage.save(member, vex, van.id, { ...blank, family: true, upgrades, ...patch })).vehicles[0].motoUpgrades;
        // Not said: as it was. Gone with the upgrade, or when the vehicle's their own
        assert.deepEqual(await save({}), ['Housing Capacity']);
        assert.deepEqual(await save({ upgrades: ['Heavy Chassis'] }), []);
        assert.deepEqual(await save({ motoUpgrades: upgrades }), upgrades);
        assert.deepEqual(await save({ family: false, motoUpgrades: upgrades }), []);
    });

    it("keeps a vehicle's model and type apart, the type a book model's where nobody says", async () => {
        await garage.add(founder, crew, { ...blank, name: 'The Zac' });
        await garage.add(founder, crew, { ...blank, name: 'Old Faithful', category: 'Truck & van' });
        const { vehicles } = await garage.add(founder, crew, { ...blank, name: 'Something homemade' });
        // Seats too: a book model's where nobody's said
        assert.deepEqual(
            vehicles.map((v) => [v.name, v.category, v.seats]),
            [
                ['The Zac', 'Compact Groundcar', 4],
                ['Old Faithful', 'Truck & van', null],
                ['Something homemade', '', null],
            ],
        );
    });

    it("keeps the Garage's groundcar a Compact Groundcar, whatever its model, and where it is", async () => {
        const { id } = await prisma.vehicle.create({ data: { crewId: crew.id, name: 'Compact Groundcar', garage: true } });
        await assert.rejects(garage.remove(founder, crew, id), /stays with the Garage/);
        await assert.rejects(garage.give(founder, crew, id, vex), /stays with the Garage/);
        const named = (await garage.save(founder, crew, id, { ...blank, name: 'AmeriCar EconoCompact', category: 'Super Groundcar', nickname: 'Betsy', upgrades: ['Seating Upgrade'], sdp: 70 })).vehicles[0];
        assert.deepEqual([named.name, named.category, named.nickname, named.upgrades, named.sdp], ['AmeriCar EconoCompact', 'Compact Groundcar', 'Betsy', ['Seating Upgrade'], 70]);
        // Pictures, in order
        const pictures = [(await prisma.image.create({ data: { inLibrary: false, kind: 'art' } })).id, (await prisma.image.create({ data: { inLibrary: false, kind: 'art' } })).id];
        const pictured = await garage.save(founder, crew, id, { ...inputOf(named), photoIds: [pictures[1], pictures[0]] });
        assert.deepEqual(pictured.vehicles[0].photos, [pictures[1], pictures[0]]);
    });

    it("lets a crew's players look and its keepers change, and a runner's player only", async () => {
        await assert.rejects(garage.add(member, crew, blank), /sets up the crew's inventory/);
        await garage.add(founder, crew, blank);
        assert.deepEqual([(await garage.show(member, crew)).vehicles.length, (await garage.show(member, crew)).canKeep], [1, false]);
        await assert.rejects(garage.show(outsider, crew), /Only the crew/);
        await garage.add(member, vex, blank);
        await assert.rejects(garage.show(founder, vex), /Only Vex's player/);
    });

    it("counts a runner's own place's parking, or shares the HQ's when they live there", async () => {
        await garage.add(founder, crew, blank);
        await garage.add(member, vex, { ...blank, nickname: 'Midnight', note: 'spare key under the seat' });
        const parking = async () => {
            const { parking, used, hq } = await garage.show(member, vex);
            return [parking, used, hq?.name ?? null];
        };
        assert.deepEqual(await parking(), [1, 1, null]);
        assert.deepEqual((await garage.show(founder, crew)).residents, []);

        // Into accommodation installed in the HQ, which brings a space of its own
        const home = await prisma.crewHome.create({ data: { crewId: crew.id, living: 'middle-2', paid: 0 } });
        await prisma.runner.update({ where: { id: vex.id }, data: { living: 'crew', crewHomeId: home.id } });
        assert.deepEqual(await parking(), [3, 2, 'Moxes']);
        const shown = await garage.show(founder, crew);
        assert.deepEqual([shown.parking, shown.used], [3, 2]);
        // Marked as theirs, without what they wrote about it
        assert.deepEqual(shown.residents.map((r) => [r.runner.handle, r.vehicles.map((v) => [v.nickname, v.note])]), [['Vex', [['Midnight', '']]]]);

        // A room in the HQ: the same spaces
        const account = await prisma.crewAccount.create({ data: { crewId: crew.id, name: 'Rent' } });
        const room = await prisma.crewRentShare.create({ data: { crewAccountId: account.id, runnerId: vex.id, room: 'The loft', mode: 'rest' } });
        await prisma.runner.update({ where: { id: vex.id }, data: { living: 'room', crewHomeId: null, crewRoomId: room.id } });
        assert.deepEqual(await parking(), [3, 2, 'Moxes']);

        // A place of their own numbers, and nowhere
        const at = async (data: object) => {
            const r = await prisma.runner.update({ where: { id: vex.id }, data: { crewRoomId: null, ...data } });
            return (await runnerParking(prisma, r)).parking;
        };
        assert.deepEqual([await at({ living: 'custom', customLiving: { name: 'Loft', parking: 4 } }), await at({ customLiving: { name: 'Loft' } }), await at({ living: 'coffin' })], [4, 0, 0]);
    });

    it("takes what a place's spaces are for, until it's another place", async () => {
        const spaces = async (user: Me, owner: FileOwner) => {
            const g = await garage.show(user, owner);
            return [g.parking, g.spaces.map((s) => `${s.kind} ${s.taken}/${s.count}`).join(', '), g.out.map((id) => [...g.vehicles, ...g.residents.flatMap((r) => r.vehicles)].find((v) => v.id === id)!.name)];
        };
        await garage.add(founder, crew, { ...blank, name: 'Zac', category: 'Compact Groundcar' });
        await garage.add(founder, crew, { ...blank, name: 'Bird', category: 'AV-4', type: 'air' });
        assert.deepEqual(await spaces(founder, crew), [2, 'any 2/2', []]);
        await assert.rejects(garage.setSpaces(member, crew, { spaces: [] }), /sets up the crew's inventory/);
        // More than the place comes with: a bike fits in a corner
        await garage.setSpaces(founder, crew, { spaces: [{ kind: 'compact', count: 5 }, { kind: 'bike', count: 2 }] });
        assert.deepEqual(await spaces(member, crew), [7, 'compact 1/5, bike 0/2', ['Bird']]);

        // Who lives there shares them, and is told about their own
        await garage.add(member, vex, { ...blank, name: 'Hopper', category: 'Gyrocopter', type: 'air' });
        const own = await garage.setSpaces(member, vex, { spaces: [{ kind: 'air', count: 1 }] });
        assert.deepEqual([own.own, own.out], [{ set: [{ kind: 'air', count: 1 }], number: 1, canSet: true }, []]);
        const home = await prisma.crewHome.create({ data: { crewId: crew.id, living: 'middle-2', paid: 0 } });
        await prisma.runner.update({ where: { id: vex.id }, data: { living: 'crew', crewHomeId: home.id } });
        // The accommodation's own space takes anything
        assert.deepEqual(await spaces(member, vex), [8, 'compact 1/5, bike 0/2, any 1/1', ['Hopper']]);
        assert.equal((await garage.show(member, vex)).own.canSet, false);
        await assert.rejects(garage.setSpaces(member, vex, { spaces: null }), /the crew's to change/);

        await prisma.crew.update({ where: { id: crew.id }, data: { hqLiving: 'high-5' } });
        assert.deepEqual((await garage.show(founder, crew)).own, { set: null, number: 5, canSet: true });
        await prisma.crew.update({ where: { id: crew.id }, data: { hqLiving: 'middle-4' } });
        assert.equal((await garage.show(founder, crew)).parking, 8);
        assert.equal((await garage.setSpaces(founder, crew, { spaces: null })).parking, 3);
    });

    it('goes between a runner and their crew with what is on it, its NET becoming the player’s own', async () => {
        const van = (await garage.add(founder, crew, { ...blank, nickname: 'Betsy', upgrades: ['Communications Center'] })).vehicles[0];
        const design = blankDesign(true);
        design.branches[0].floors[0].items.push({ id: 'van', kind: 'file', name: 'van', dv: 6 });
        const net = await prisma.netArchitecture.create({ data: { crewId: crew.id, kind: 'vehicle', vehicleId: van.id, forVehicle: true, design, settings: {} } });
        const put = (place: { netId: string | null; nodeId: string } | { folderId: string }, name: string) => files.addFile(founder, crew, { place, type: 'memo', name, fields: {}, imageId: null });
        const folder = await files.addFolder(founder, crew, { place: { netId: null, nodeId: van.id }, name: 'Routes' });
        await put({ folderId: folder.id }, 'east');
        await put({ netId: net.id, nodeId: 'van' }, 'keys');

        await assert.rejects(garage.give(member, crew, van.id, vex), /sets up the crew's inventory/);
        await assert.rejects(garage.give(founder, crew, van.id, crew), /from a runner to their crew/);
        assert.equal((await garage.give(founder, crew, van.id, vex)).vehicles.length, 0);
        assert.deepEqual((await garage.show(member, vex)).vehicles.map((v) => v.nickname), ['Betsy']);
        const now = await prisma.netArchitecture.findUniqueOrThrow({ where: { id: net.id } });
        assert.deepEqual([now.crewId, now.vehicleId, now.kind, now.ownerId, now.ownerName, now.name], [null, null, 'personal', 'b', "b's name", 'Betsy']);
        assert.deepEqual((await files.list(founder, crew)).files, []);
        const theirs = await files.list(member, vex);
        assert.deepEqual(theirs.drives.map((d) => [d.name, d.group]), [['Inbox', null], ['Holophone', null], ['van', 'Betsy'], ['Onboard Agent', 'Betsy']]);
        assert.deepEqual(theirs.files.map((f) => [f.name, f.drive?.nodeId ?? f.folderId]), [['Routes', van.id], ['east', folder.id], ['keys', 'van']]);

        // And back, with the Agent's files. The architecture stays the player's
        await garage.give(member, vex, van.id, crew);
        assert.deepEqual((await files.list(founder, crew)).files.map((f) => f.name), ['Routes', 'east']);
        assert.deepEqual((await files.list(member, vex)).files.map((f) => f.name), ['keys']);
        assert.deepEqual(told, ['b: Moxes gave Vex a vehicle', 'crew: Vex gave the crew a vehicle']);

        await prisma.crewMember.deleteMany({});
        await assert.rejects(garage.give(founder, crew, van.id, vex), /aren't in Moxes/);
    });
});
