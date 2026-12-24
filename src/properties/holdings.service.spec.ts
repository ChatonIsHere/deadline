import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import { BankService } from '../bank/bank.service';
import { CrewsService } from '../crews/crews.service';
import { hqRent } from '../crews/rent';
import { HqService } from '../crews/hq.service';
import type { GigPostService } from '../discord/gig-post.service';
import type { MembersService } from '../discord/members.service';
import { NotifyService } from '../discord/notify.service';
import { crewParking, runnerParking } from '../garage/vehicles';
import { GigsService } from '../gigs/gigs.service';
import type { LibraryService } from '../library/library.service';
import { DowntimeService } from '../runners/downtime.service';
import { FurnishingsService } from '../runners/furnishings.service';
import { monthlyDues } from '../runners/living';
import { SharingService } from '../runners/sharing.service';
import type { SettingsService } from '../settings/settings.service';
import { livingFor, periodAt } from '../shared/downtime';
import { roomForImprovement } from '../shared/properties';
import { CORE_ROLES, type Me } from '../shared/schemas';
import { adoptCrew, adoptRunner, cityMonth, nameBedrooms, roomsOf, shift, withBeds } from './homes';
import { HoldingsService } from './holdings.service';
import { PropertiesService } from './properties.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true });
const [a, b, c] = ['a', 'b', 'c'].map((id) => person(id));
const players = [admin, a, b, c];
const members = {
    me: async (id: string) => players.find((p) => p.id === id) ?? null,
    member: (id: string) => ({ id, name: id, avatar: null }),
    isEdgerunner: () => true,
    isFixerRunner: () => false,
    admins: () => ['admin'],
    dm: async () => [],
} as unknown as MembersService;
const settings = { get: () => ({ guildId: '1', runnerRoles: CORE_ROLES, reminderHours: 8, confirmHours: 48 }) } as unknown as SettingsService;
const library = { exists: async () => true, pick: async () => null, refreshUsage: async () => {} } as unknown as LibraryService;
const posts = { sync: async () => ({ threadId: 'thread', overflowIds: [] }), askToConfirm: async () => {} } as unknown as GigPostService;

const MONTH = periodAt(Date.now(), 'UTC');
const R = (id: string) => ({ kind: 'runners' as const, id });
const C = (id: string) => ({ kind: 'crews' as const, id });

describe('homes', () => {
    it('carries what a change could not do, and takes it off the next one the other way', () => {
        // 21 DT more, then 21 less with 5 left: 16 it couldn't take
        assert.deepEqual(shift(-21, 0, 5, 0, Infinity), { change: -5, carry: -16 });
        // So 21 back is only 5: moving out and in again makes nothing
        assert.deepEqual(shift(21, -16, 0, 0, Infinity), { change: 5, carry: 0 });
        assert.deepEqual(shift(10, -16, 0, 0, Infinity), { change: 0, carry: -6 });
        // Humanity at its maximum
        assert.deepEqual(shift(3, 0, 50, 0, 50), { change: 0, carry: 3 });
        assert.deepEqual(shift(-3, 3, 50, 0, 50), { change: 0, carry: 0 });
        // Above it already, put there by hand: it isn't pulled down
        assert.deepEqual(shift(2, 0, 55, 0, 50), { change: 0, carry: 2 });
    });

    it('names bedrooms after who has them, and adds and takes out beds without touching those', () => {
        const room = (name: string, beds = 1) => ({ id: name, name, purposes: [beds ? 'bedroom' : 'living'] as never, beds, note: '', for: [] });
        const rooms = [room('Master suite'), room('Bedroom 1'), room('Bedroom 2'), room('Lounge', 0)];
        assert.deepEqual(nameBedrooms(rooms, ['Loft', 'bedroom 1']).map((r) => r.name), ['Master suite', 'Bedroom 1', 'Loft', 'Lounge']);
        assert.deepEqual(nameBedrooms(rooms, ['A', 'B', 'C', 'D']).map((r) => [r.name, r.note]), [['C', 'Master suite'], ['B', ''], ['A', ''], ['Lounge', '']]);
        assert.deepEqual(withBeds(rooms, 1, ['Bedroom 1']).map((r) => r.name), ['Bedroom 1', 'Lounge']);
        assert.equal(withBeds(rooms, 5).filter((r) => r.beds).length, 5);
        assert.equal(withBeds([], 500).reduce((n, r) => n + r.beds, 0), 500);
    });

    it('puts an Improvement in the room most plainly for it', () => {
        const rooms = [
            { id: 'floor', purposes: ['open' as const] },
            { id: 'both', purposes: ['medbay' as const, 'workshop' as const] },
        ];
        assert.deepEqual([roomForImprovement(rooms, 'medbay')?.id, roomForImprovement(rooms, 'workshop')?.id, roomForImprovement(rooms, 'server-room')?.id, roomForImprovement([], 'medbay')], ['both', 'both', 'floor', null]);
    });
});

describe('HoldingsService', () => {
    let holdings: HoldingsService;
    let templates: PropertiesService;
    let sharing: SharingService;
    let hq: HqService;
    let crews: CrewsService;
    let furnishings: FurnishingsService;
    let bank: BankService;
    let vex: string;
    let kit: string;
    let zed: string;

    beforeEach(async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        await emptyDb();
        const prefs = new PrefsService(prisma);
        const notify = new NotifyService(prefs, members, prisma);
        const gigs = new GigsService(prisma, members, posts, settings, library, prefs, notify);
        crews = new CrewsService(prisma, members, gigs, notify, library);
        bank = new BankService(prisma, { toUsers: () => {} } as never, notify);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as never, {} as never, bank);
        sharing = new SharingService(prisma, downtime);
        hq = new HqService(prisma, crews, downtime, library, notify, bank);
        templates = new PropertiesService(prisma);
        furnishings = new FurnishingsService(prisma, bank);
        holdings = new HoldingsService(prisma, templates, bank, crews, hq, downtime, sharing, notify);
        await templates.addDefaults();
        [vex, kit, zed] = await Promise.all([make('a', 'Vex'), make('b', 'Kit'), make('c', 'Zed')]);
    });
    after(() => prisma.$disconnect());

    const make = async (ownerId: string, handle: string, data: object = {}) =>
        (await prisma.runner.create({ data: { ownerId, handle, slug: handle.toLowerCase(), role: 'Solo', living: 'middle-3', lifestyle: null, downtimeGrantedFor: MONTH, ...data } })).id;
    const runner = (id: string) => prisma.runner.findUniqueOrThrow({ where: { id } });
    const template = async (key: string) => (await prisma.propertyTemplate.findUniqueOrThrow({ where: { key } })).id;
    /** The month they're in, as the 1st gave it for where they live */
    const month = async (id: string, home = { dtMonth: 21, dtGig: 8, humanity: 3 }) => {
        await prisma.downtimeEntry.create({ data: { runnerId: id, month: MONTH, amount: home.dtMonth, kind: 'monthly', rent: 6000, humanity: home.humanity, home } });
    };
    const dt = async (id: string) => (await prisma.downtimeEntry.aggregate({ where: { runnerId: id, month: MONTH }, _sum: { amount: true } }))._sum.amount ?? 0;
    const due = async (id: string) => (await monthlyDues(prisma, undefined, [await runner(id)])).get(id);
    /** Kit in Vex's Bedroom 2, for a share */
    const share = async (tenant: string, user: Me, extra: object = {}) => {
        const view = await sharing.offer(a, vex, { runnerId: tenant, mode: 'rest', ...extra });
        const room = view.home!.rooms.at(-1)!;
        await sharing.accept(user, room.id, tenant);
        return room.id;
    };
    const account = async (runnerId: string, amount: number) => {
        const row = await prisma.bankAccount.create({ data: { name: 'Main', holders: { create: { runnerId, primary: true } } } });
        await prisma.bankEntry.create({ data: { accountId: row.id, amount, kind: 'opening' } });
        return row.id;
    };
    const take = async (user: Me, holder: ReturnType<typeof R> | ReturnType<typeof C>, key: string, extra: object = {}) => holdings.take(user, holder, { templateId: await template(key), how: 'rent', home: true, ...extra });

    it('gives homes and HQs set before their property without changing what they cost or give', async () => {
        const custom = { name: 'Loft', dtMonth: 20, dtGig: 7, rent: 1234, humanity: 1, parking: 4, bedrooms: 2 };
        const loft = await make('a', 'Loft', { living: 'custom', customLiving: custom, parkingSpaces: { for: 'custom:4', spaces: [{ kind: 'bike', count: 4 }] } });
        const street = await make('a', 'Street', { living: 'homeless-streets' });
        const crew = await crews.create(a, { name: 'Moxes', tagline: '', runnerId: vex });
        await prisma.crew.update({ where: { id: crew.id }, data: { hqLiving: 'luxury-penthouse', hqSpaces: { for: 'luxury-penthouse:5', spaces: [{ kind: 'car', count: 5 }, { kind: 'air', count: 1 }] } } });
        for (const key of ['medbay', 'workshop', 'garage', 'server-room', 'rent-reduction']) await prisma.crewImprovement.create({ data: { crewId: crew.id, key } });
        const before = { runners: await prisma.runner.findMany({ orderBy: { id: 'asc' } }), crew: await prisma.crew.findUniqueOrThrow({ where: { id: crew.id } }) };
        await templates.adoptAll();
        await templates.adoptAll();
        assert.equal(await prisma.property.count(), 5);
        assert.equal(await prisma.property.count({ where: { runnerId: street } }), 0);
        // Written back through, the columns are what they were
        const { writeRunner, writeCrew } = await import('./homes');
        for (const r of before.runners) await writeRunner(prisma, r.id);
        await writeCrew(prisma, crew.id);
        const strip = <T extends object>(o: T) => ({ ...o, updatedAt: null, rentRemindedFor: null });
        assert.deepEqual((await prisma.runner.findMany({ orderBy: { id: 'asc' } })).map(strip), before.runners.map(strip));
        assert.deepEqual(strip(await prisma.crew.findUniqueOrThrow({ where: { id: crew.id } })), strip(before.crew));
        const home = (await prisma.property.findFirst({ where: { crewId: crew.id } }))!;
        assert.deepEqual((home.parking as { access: string }[]).map((p) => p.access), ['private', 'private']);
        const placed = Object.fromEntries((await prisma.crewImprovement.findMany()).map((i) => [i.key, roomsOf(home).find((r) => r.id === i.roomId)?.name ?? null]));
        // One room is both; there's nowhere for a server room, so it's bought and waiting
        assert.deepEqual(placed, { medbay: 'Medbay/workshop', workshop: 'Medbay/workshop', garage: 'Private garage', 'server-room': null, 'rent-reduction': null });
        void loft;
    });

    it('rents a place to live in: once a month, rent from the next 1st, DT and Humanity from now', async () => {
        await prisma.runner.update({ where: { id: vex }, data: { humanity: 30, humanityMax: 50 } });
        await prisma.humanityEntry.create({ data: { runnerId: vex, amount: 3, kind: 'monthly', month: MONTH } });
        await month(vex);
        await prisma.downtimeEntry.create({ data: { runnerId: vex, month: MONTH, amount: 8, kind: 'gig' } });
        const view = await take(a, R(vex), 'high-3');
        const r = await runner(vex);
        // The template's roof pad is for air vehicles, so the place's spaces are set
        assert.deepEqual([r.living, view.properties.length, view.properties[0].home, view.movedThisMonth], ['high-3', 1, true, true]);
        const place = livingFor('high-3', null)!;
        assert.equal(await dt(vex), place.dtMonth + place.dtGig);
        assert.equal(r.humanity, 30 + place.humanity - 3);
        assert.equal(await due(vex), place.rent);
        assert.equal((await prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: vex, kind: 'monthly' } })).rent, 6000);
        await assert.rejects(take(a, R(vex), 'low-1'), /moved this month already/);
        await assert.rejects(take(b, R(vex), 'low-1'));
        // An admin can, and it's all put back to what the smaller place gives
        await take(admin, R(vex), 'low-1');
        const low = livingFor('low-1', null)!;
        assert.equal(await dt(vex), low.dtMonth + low.dtGig);
        assert.equal((await runner(vex)).humanity, 30 + low.humanity - 3);
    });

    it('makes nothing out of moving back and forth with DT spent', async () => {
        await month(vex);
        await prisma.downtimeEntry.create({ data: { runnerId: vex, month: MONTH, amount: -20, kind: 'spend' } });
        await take(admin, R(vex), 'low-1');
        assert.equal(await dt(vex), 0);
        await take(admin, R(vex), 'middle-3');
        assert.equal(await dt(vex), 1);
    });

    it('leaves places with no bedrooms, unlisted or not for sale alone', async () => {
        await assert.rejects(take(a, R(vex), 'industrial-unit'), /isn't there to take/);
        await prisma.propertyTemplate.update({ where: { key: 'low-1' }, data: { listed: false, price: null } });
        await assert.rejects(take(a, R(vex), 'low-1'), /isn't there to take/);
        await assert.rejects(take(admin, R(vex), 'low-1', { how: 'buy' }), /isn't for sale/);
    });

    it('buys from an account, keeps several, and sells through the admins', async () => {
        const main = await account(vex, 200_000);
        await assert.rejects(take(a, R(vex), 'high-5', { how: 'buy', accountId: main }), /has 200,000eb/);
        await assert.rejects(take(a, R(vex), 'low-1', { how: 'buy' }), /Pick which account/);
        assert.equal(await prisma.property.count({ where: { runnerId: vex, owned: true } }), 0);
        let view = await take(a, R(vex), 'low-1', { how: 'buy', accountId: main, home: false });
        const price = view.properties[1].price!;
        assert.equal(await bank.balance(main), 200_000 - price);
        // Bought: no rent on top. Rented as well: it's on the same bill
        assert.equal(await due(vex), 6000);
        view = await take(a, R(vex), 'low-2', { home: false });
        assert.equal(await due(vex), 6000 + view.properties[2].rent!);
        // Moving into the one that's theirs, and letting the old one go
        view = await holdings.move(a, view.properties[1].id, {});
        assert.deepEqual(view.properties.map((p) => [p.home, p.owned]), [[true, true], [false, false]]);
        assert.equal(await due(vex), view.properties[1].rent);
        const own = view.properties[0];
        await assert.rejects(holdings.leave(a, own.id), /put it up for sale/);
        await assert.rejects(holdings.sell(a, view.properties[1].id, {}), /is rented/);
        await holdings.sell(a, own.id, { accountId: main, note: 'Moving on' });
        await assert.rejects(holdings.sell(a, own.id, { accountId: main }), /up for sale already/);
        const [order] = await holdings.sales(admin);
        assert.deepEqual([order.whose, order.price, order.note, order.account, order.home], ['Vex', price, 'Moving on', 'Main', true]);
        await assert.rejects(holdings.finishSale(a, own.id, 5000));
        assert.deepEqual(await holdings.finishSale(admin, own.id, 5000), []);
        assert.equal(await bank.balance(main), 205_000 - price);
        assert.deepEqual([(await runner(vex)).living, await prisma.property.count({ where: { runnerId: vex } })], [null, 1]);
        await assert.rejects(holdings.finishSale(admin, own.id, 5000));
    });

    it('keeps a place when the admins turn the sale down', async () => {
        const view = await take(admin, R(vex), 'low-1', { how: 'buy' });
        await holdings.sell(a, view.properties[0].id, {});
        await holdings.finishSale(admin, view.properties[0].id, null);
        assert.deepEqual((await holdings.view(a, R(vex))).properties.map((p) => [p.owned, p.selling]), [[true, null]]);
    });

    it('takes tenants along to a new place, and moves out whoever is not brought', async () => {
        await share(kit, b);
        await share(zed, c, { parking: 1 });
        await month(zed);
        assert.deepEqual([await due(vex), await due(kit), await due(zed)], [2000, 2000, 2000]);
        await assert.rejects(take(a, R(vex), 'low-2', { bring: [kit, zed] }), /has room for 1 besides Vex/);
        const view = await take(a, R(vex), 'low-2', { bring: [kit] });
        assert.deepEqual(view.residents.map((r) => r.handle), ['Kit']);
        assert.deepEqual([(await runner(kit)).living, (await runner(zed)).living], ['shared', null]);
        // Kit is asked to stay or go; Zed's month is without a home from now
        assert.equal((await prisma.runnerRoom.findFirstOrThrow({ where: { tenantId: kit } })).moved, true);
        assert.equal(await dt(zed), 0);
        const beds = view.properties[0].rooms.filter((r) => r.beds);
        assert.deepEqual(beds.map((r) => [r.name, r.sleeps.map((s) => s.handle)]), [['Bedroom 1', ['Vex']], ['Bedroom 2', ['Kit']]]);
    });

    it('hands the place over to a tenant who agrees, everyone paying what they did', async () => {
        await share(kit, b, { mode: 'fixed', value: 1500 });
        await share(zed, c, { mode: 'percent', value: 20 });
        const [p] = (await holdings.view(a, R(vex))).properties;
        await assert.rejects(holdings.handover(b, p.id, kit));
        await holdings.handover(a, p.id, kit);
        assert.equal((await holdings.view(b, R(kit))).handover?.from.handle, 'Vex');
        await assert.rejects(holdings.answerHandover(c, p.id, true));
        const before = [await due(vex), await due(kit), await due(zed)];
        const view = await holdings.answerHandover(b, p.id, true);
        assert.deepEqual([await due(vex), await due(kit), await due(zed)], before);
        assert.deepEqual([(await runner(vex)).living, (await runner(kit)).living, (await runner(zed)).living], ['shared', 'middle-3', 'shared']);
        assert.deepEqual(view.properties.map((x) => [x.id, x.home]), [[p.id, true]]);
        // The old renter moves out like any tenant
        const room = await prisma.runnerRoom.findFirstOrThrow({ where: { tenantId: vex } });
        await sharing.leave(a, room.id, vex);
        assert.equal((await runner(vex)).living, null);
    });

    it('stops anyone owing rent on a place that is bought', async () => {
        await share(kit, b, { mode: 'fixed', value: 1500 });
        const main = await account(vex, 1_000_000);
        const [p] = (await holdings.view(a, R(vex))).properties;
        await holdings.buy(a, p.id, main);
        assert.deepEqual([await due(vex), await due(kit)], [0, 0]);
        assert.deepEqual([(await runner(vex)).living, (await runner(kit)).living], ['custom', 'shared']);
    });

    it("shares the host's parking, or gives a tenant spaces of their own", async () => {
        await take(admin, R(vex), 'high-3');
        const id = await share(kit, b, { parking: 1 });
        const car = (runnerId: string, name: string) => prisma.vehicle.create({ data: { runnerId, name, type: 'land', category: 'Groundcar' } });
        await car(kit, 'Kit 1');
        await car(kit, 'Kit 2');
        await car(vex, 'Vex 1');
        const at = async (x: string) => { const p = await runnerParking(prisma, await runner(x)); return [p.parking, p.used, p.out.length]; };
        // 3 with the roof pad: one is Kit's alone
        assert.deepEqual([await at(kit), await at(vex)], [[1, 2, 1], [2, 1, 0]]);
        await assert.rejects(sharing.change(a, vex, id, { name: 'Bedroom 2', mode: 'rest', parking: 4 }), /has 3 parking spaces/);
        await sharing.change(a, vex, id, { name: 'Bedroom 2', mode: 'rest', parkingShared: true });
        // Two spaces a car fits in between the three of them
        assert.deepEqual([await at(kit), await at(vex)], [[3, 3, 1], [3, 3, 0]]);
    });

    describe("a crew's", () => {
        let crewId: string;
        beforeEach(async () => {
            crewId = (await crews.create(a, { name: 'Moxes', tagline: '', runnerId: vex })).id;
            await crews.addMember(admin, crewId, kit);
        });
        const rent = async () => { const row = await prisma.crew.findUniqueOrThrow({ where: { id: crewId }, include: { improvements: true } }); return hqRent(row, row.improvements).due; };
        const improvement = (key: string) => prisma.crewImprovement.findUniqueOrThrow({ where: { crewId_key: { crewId, key } } });
        const roomsAccount = async () => {
            await prisma.crewAccount.updateMany({ where: { crewId }, data: { bills: false } });
            return (await prisma.crewAccount.create({ data: { crewId, name: 'Rent', bills: true } })).id;
        };

        it('HQ is rented by founders, its rent from next month, with other places on the same bill', async () => {
            await assert.rejects(take(b, C(crewId), 'middle-4'), /founders run its property|founder/i);
            await take(a, C(crewId), 'middle-4');
            const crew = await prisma.crew.findUniqueOrThrow({ where: { id: crewId } });
            assert.deepEqual([crew.hqLiving, await rent()], ['middle-4', 8000]);
            assert.ok(crew.rentFrom! > cityMonth());
            const view = await take(a, C(crewId), 'industrial-unit', { home: false });
            assert.equal(await rent(), 8000 + 3500);
            // Members see it and can't change it
            assert.deepEqual([(await holdings.view(b, C(crewId))).canManage, (await holdings.view(b, C(crewId))).properties.length], [false, 2]);
            // The first place a crew has isn't a move: this is, and then no more
            await holdings.move(a, view.properties[1].id, {});
            assert.equal(await rent(), 3500);
            await assert.rejects(take(a, C(crewId), 'middle-4'), /moved this month already/);
        });

        it("rent for this month is paid before it changes", async () => {
            await prisma.crew.update({ where: { id: crewId }, data: { hqLiving: 'middle-2', rentFrom: '2020-01' } });
            await assert.rejects(take(a, C(crewId), 'middle-4'), /Pay this month's rent first/);
        });

        it('Improvements need a room they suit, wait when the HQ moves, and work meanwhile', async () => {
            await prisma.crewHqEntry.create({ data: { crewId, amount: 400 } });
            await assert.rejects(hq.buy(a, crewId, 'garage', { level: 0 }), /has no HQ yet/);
            const view = await take(a, C(crewId), 'middle-4');
            await assert.rejects(hq.buy(a, crewId, 'garage', { level: 0 }), /needs a room for it/);
            const p = view.properties[0];
            const input = (change: (r: (typeof p.rooms)[number]) => object) => ({ name: p.name, rooms: p.rooms.map((r) => ({ id: r.id, name: r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: r.for.map((x) => x.id), ...change(r) })) });
            const storage = p.rooms.find((r) => r.name === 'Storage')!;
            await assert.rejects(holdings.setRooms(a, p.id, input((r) => (r.id === storage.id ? { purposes: ['garage', 'workshop', 'medbay'] } : {}))), /2 things at once/);
            await holdings.setRooms(a, p.id, input((r) => (r.id === storage.id ? { purposes: ['garage', 'workshop'] } : {})));
            await hq.buy(a, crewId, 'garage', { level: 0 });
            await hq.buy(a, crewId, 'rent-reduction', { level: 0 });
            assert.deepEqual([(await improvement('garage')).roomId, (await improvement('rent-reduction')).roomId], [storage.id, null]);
            // The room isn't for it any more
            await holdings.setRooms(a, p.id, input(() => ({})));
            assert.equal((await improvement('garage')).roomId, null);
            await assert.rejects(holdings.placeImprovement(a, p.id, 'garage', storage.id), /can't go in Storage/);
            const moved = await take(admin, C(crewId), 'abandoned-factory');
            const floor = moved.properties[0].rooms.find((r) => r.purposes.includes('open'))!;
            assert.equal((await improvement('garage')).roomId, null);
            const placed = await holdings.placeImprovement(a, moved.properties[0].id, 'garage', floor.id);
            assert.deepEqual(placed.properties[0].rooms.find((r) => r.id === floor.id)!.improvements, ['Garage']);
        });

        it('bedrooms are built in an open building only, and rooms go by who is in them', async () => {
            const [flat] = (await take(a, C(crewId), 'middle-2')).properties;
            const as = (p: typeof flat, extra: object[] = [], change: (r: (typeof flat.rooms)[number]) => object = () => ({})) => ({ name: p.name, rooms: [...p.rooms.map((r) => ({ id: r.id, name: r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: [], ...change(r) })), ...extra] as Parameters<HoldingsService['setRooms']>[2]['rooms'] });
            const bed = { name: 'New bedroom', purposes: ['bedroom'], beds: 1 };
            await assert.rejects(holdings.setRooms(a, flat.id, as(flat, [bed])), /isn't an open building/);
            await assert.rejects(holdings.setRooms(a, flat.id, as(flat, [], (r) => (r.name === 'Storage' ? { purposes: ['bedroom'], beds: 1 } : {}))), /can't be made a bedroom/);
            const [unit] = (await take(admin, C(crewId), 'industrial-unit')).properties;
            const accountId = await roomsAccount();
            await assert.rejects(hq.setRentShares(a, crewId, { shares: [{ room: 'Loft', runnerId: kit, mode: 'rest' }] }), /sleeps 0/);
            await assert.rejects(holdings.setRooms(a, unit.id, as(unit, [bed])), /Install New bedroom instead/);
            await holdings.installBedroom(admin, unit.id, { name: 'New bedroom', class: 'middle', cost: 70_000 });
            assert.equal((await prisma.crew.findUniqueOrThrow({ where: { id: crewId } })).hqBeds, 1);
            const { shares } = await hq.setRentShares(a, crewId, { shares: [{ room: 'Loft', runnerId: kit, mode: 'rest' }] });
            await month(kit);
            await hq.moveIn(b, crewId, shares[0].id, kit);
            // The Industrial Unit gives what Middle class for two does: the same as Kit's own place
            assert.deepEqual([(await runner(kit)).living, await prisma.property.count({ where: { runnerId: kit } })], ['room', 0]);
            const there = await holdings.view(b, R(kit));
            assert.equal(there.livingIn?.whose, "Moxes's HQ");
            const loft = there.livingIn!.property.rooms.find((r) => r.name === 'Loft')!;
            assert.deepEqual(loft.sleeps.map((r) => r.handle), ['Kit']);
            const now = (await holdings.view(a, C(crewId))).properties[0];
            await holdings.setRooms(a, unit.id, as(now, [], (r) => (r.name === 'Loft' ? { name: 'Attic' } : {})));
            assert.equal((await prisma.crewRentShare.findFirstOrThrow({ where: { crewAccountId: accountId } })).room, 'Attic');
            await assert.rejects(holdings.setRooms(a, unit.id, { name: now.name, rooms: as(now).rooms.filter((r) => !r.beds) }), /let or shared out/);
            // Moving without them: they're out, and still pay their part
            const out = await take(admin, C(crewId), 'middle-4');
            assert.deepEqual([(await runner(kit)).living, out.residents.length], [null, 0]);
            assert.deepEqual((await prisma.crewRentShare.findMany()).map((s) => [s.room, s.runnerId]), [[null, kit]]);
        });

        it('installed bedrooms are paid for by class, and give whoever lives in one what it does', async () => {
            const accountId = await roomsAccount();
            const [flat] = (await take(admin, C(crewId), 'middle-2')).properties;
            await assert.rejects(holdings.installBedroom(admin, flat.id, { name: 'Loft', class: 'low', cost: 10_000 }), /isn't a crew's open building/);
            const view = await take(admin, C(crewId), 'abandoned-factory');
            const [factory] = view.properties;
            assert.deepEqual([factory.installs, view.installCosts], [true, { cube: 5_000, low: 10_000, middle: 70_000, high: 220_000 }]);
            const pay = { accountId };
            await assert.rejects(holdings.installBedroom(b, factory.id, { name: 'Loft', class: 'low', cost: 10_000, ...pay }), /founders/);
            await assert.rejects(holdings.installBedroom(a, factory.id, { name: 'Loft', class: 'low', cost: 10_000 }), /Pick which/);
            await assert.rejects(holdings.installBedroom(a, factory.id, { name: 'Loft', class: 'low', cost: 10_000, ...pay }));
            const fund = async (amount: number) => { await prisma.crewFundEntry.create({ data: { crewId, accountId, amount, note: 'In', byName: 'a' } }); };
            await fund(300_000);
            const left = async () => (await prisma.crewFundEntry.aggregate({ where: { accountId }, _sum: { amount: true } }))._sum.amount;
            await holdings.installBedroom(a, factory.id, { name: 'Loft', class: 'low', cost: 10_000, ...pay });
            await holdings.installBedroom(a, factory.id, { name: 'Den', class: 'middle', cost: 70_000, ...pay });
            assert.equal(await left(), 220_000);
            await assert.rejects(holdings.installBedroom(a, factory.id, { name: 'loft', class: 'low', cost: 10_000, ...pay }), /own name/);
            // Whoever lives in it gets its class, not the building's
            const { shares } = await hq.setRentShares(a, crewId, { shares: [{ room: 'Loft', runnerId: kit, mode: 'rest' }] });
            await month(kit);
            await hq.moveIn(b, crewId, shares[0].id, kit);
            const before = await dt(kit);
            const choice = async () => (await prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: kit, kind: 'monthly' } })).home as { dtMonth: number; humanity: number };
            assert.deepEqual([(await choice()).dtMonth, (await choice()).humanity], [14, 0]);
            const loft = (await holdings.view(a, C(crewId))).properties[0].rooms.find((r) => r.name === 'Loft')!;
            // Up for the difference, by way of a cost the admins changed
            await assert.rejects(templates.setInstallCosts(a, { cube: 0, low: 10_000, middle: 50_000, high: 220_000 }));
            await templates.setInstallCosts(admin, { cube: 0, low: 10_000, middle: 50_000, high: 220_000 });
            await assert.rejects(holdings.setBedroomClass(a, factory.id, loft.id, { class: 'middle', cost: 60_000, ...pay }), /costs 40,000eb now/);
            await holdings.setBedroomClass(a, factory.id, loft.id, { class: 'middle', cost: 40_000, ...pay });
            assert.equal(await left(), 180_000);
            assert.deepEqual([(await choice()).dtMonth, (await dt(kit)) - before], [21, 7]);
            await assert.rejects(holdings.setBedroomClass(a, factory.id, loft.id, { class: 'low', cost: 0, ...pay }), /better class/);
            // Renamed it's still the class it was, and an admin can put it down
            const now = (await holdings.view(a, C(crewId))).properties[0];
            await holdings.setRooms(a, factory.id, { name: now.name, rooms: now.rooms.map((r) => ({ id: r.id, name: r.name === 'Loft' ? 'Attic' : r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: [] })) });
            assert.equal((await choice()).dtMonth, 21);
            await holdings.setBedroomClass(admin, factory.id, loft.id, { class: 'low', cost: 0 });
            assert.deepEqual([(await choice()).dtMonth, await dt(kit), await left()], [14, before, 180_000]);
            await assert.rejects(hq.installHome(a, crewId, 'low-1'), /open building/);
            // The bedrooms are the building's: they stay without their runner, and count in what it's worth
            await crews.removeMember(admin, crewId, kit);
            const empty = (await holdings.view(a, C(crewId))).properties[0];
            assert.deepEqual(empty.rooms.filter((r) => r.beds).map((r) => [r.name, r.class, r.sleeps.length]), [['Attic', 'low', 0], ['Den', 'middle', 0]]);
            assert.equal(empty.installed, 60_000);
            await holdings.buy(admin, factory.id, null);
            await holdings.sell(a, factory.id, pay);
            assert.deepEqual((await holdings.sales(admin)).map((s) => [s.price, s.installed]), [[100_000, 60_000]]);
        });

        it('parking is set aside for members, in their spaces first', async () => {
            const [p] = (await take(a, C(crewId), 'luxury-penthouse')).properties;
            await assert.rejects(holdings.setSpots(a, p.id, { spots: [{ runnerId: kit, kind: 'any', count: 6 }] }), /There are 5/);
            await assert.rejects(holdings.setSpots(a, p.id, { spots: [{ runnerId: zed, kind: 'any', count: 1 }] }), /Only the crew's runners/);
            const view = await holdings.setSpots(a, p.id, { spots: [{ runnerId: kit, kind: 'any', count: 5 }] });
            assert.deepEqual(view.properties[0].spots.map((s) => [s.runner.handle, s.count]), [['Kit', 5]]);
            await prisma.vehicle.create({ data: { crewId, name: 'Van', type: 'land', category: 'Groundcar' } });
            assert.equal((await crewParking(prisma, crewId)).out.length, 1);
            await holdings.setSpots(a, p.id, { spots: [{ runnerId: kit, kind: 'any', count: 4 }] });
            assert.equal((await crewParking(prisma, crewId)).out.length, 0);
        });

        it('is bought out of a crew account, and has no rent then', async () => {
            const primary = await prisma.crewAccount.findFirst({ where: { crewId, primary: true } }) ?? (await prisma.crewAccount.create({ data: { crewId, name: 'Fund', primary: true } }));
            await prisma.crewFundEntry.create({ data: { crewId, accountId: primary.id, amount: 100_000 } });
            await assert.rejects(take(a, C(crewId), 'industrial-unit', { how: 'buy' }), /Pick which/);
            const [p] = (await take(a, C(crewId), 'industrial-unit', { how: 'buy', accountId: primary.id })).properties;
            assert.deepEqual([await rent(), await bank.crewBalance(primary.id)], [0, 50_000]);
            await holdings.sell(a, p.id, { accountId: primary.id });
            await holdings.finishSale(admin, p.id, 30_000);
            assert.deepEqual([await bank.crewBalance(primary.id), (await prisma.crew.findUniqueOrThrow({ where: { id: crewId } })).hqLiving], [80_000, null]);
        });

        it("doesn't put back a room someone took out, or lose one they built, while the form was open", async () => {
            const [p] = (await take(a, C(crewId), 'industrial-unit')).properties;
            const rooms = p.rooms.map((r) => ({ id: r.id, name: r.name, purposes: r.purposes, beds: r.beds, note: r.note, for: [] }));
            const had = rooms.map((r) => r.id);
            const built = (await holdings.setRooms(a, p.id, { name: p.name, had, rooms: [...rooms, { name: 'Lab', purposes: ['workshop'], beds: 0, note: '', for: [] }] })).properties[0];
            await assert.rejects(holdings.setRooms(a, p.id, { name: 'The Den', had, rooms }), /Someone else changed the rooms/);
            assert.deepEqual(((await prisma.property.findUniqueOrThrow({ where: { id: p.id } })).rooms as { name: string }[]).map((r) => r.name), built.rooms.map((r) => r.name));
        });

        it("lets an admin settle a sale by a runner who has died since", async () => {
            const main = await account(vex, 200_000);
            const [own] = (await take(a, R(vex), 'low-1', { how: 'buy', accountId: main, home: false })).properties.filter((x) => x.owned);
            await holdings.sell(a, own.id, { accountId: main });
            await prisma.runner.update({ where: { id: vex }, data: { status: 'dead' } });
            assert.deepEqual(await holdings.finishSale(admin, own.id, 1000), []);
            assert.equal(await prisma.property.count({ where: { id: own.id } }), 0);
        });

        it("an admin's own numbers for a place count for those living there", async () => {
            const [p] = (await take(a, C(crewId), 'middle-4')).properties;
            await roomsAccount();
            const { shares } = await hq.setRentShares(a, crewId, { shares: [{ room: 'Loft', runnerId: kit, mode: 'rest' }] });
            await month(kit);
            await hq.moveIn(b, crewId, shares[0].id, kit);
            await assert.rejects(holdings.adjust(a, p.id, { rent: 1, price: 1, owned: false, dtMonth: 25, dtGig: 8, humanity: 3, parking: [] }));
            await holdings.adjust(admin, p.id, { rent: 9000, price: 1, owned: false, dtMonth: 25, dtGig: 8, humanity: 3, parking: [] });
            assert.equal(await dt(kit), 25);
            assert.equal(await rent(), 9000);
        });
    });

    it('puts furnishings in rooms, and has them wait after a move', async () => {
        await share(kit, b);
        const home = (await adoptRunner(prisma, vex))!;
        const id = (name: string) => roomsOf(home).find((r) => r.name === name)!.id;
        await furnishings.add(b, kit, { name: 'Sofa', propertyId: home.id, roomId: id('Living room') });
        await furnishings.add(b, kit, { name: 'Bed', propertyId: home.id, roomId: id('Bedroom 2') });
        await assert.rejects(furnishings.add(b, kit, { name: 'Prank', propertyId: home.id, roomId: id('Bedroom 1') }), /isn't theirs to furnish/);
        await assert.rejects(furnishings.add(a, vex, { name: 'Prank', propertyId: home.id, roomId: id('Bedroom 2') }), /isn't theirs to furnish/);
        let view = await furnishings.view(b, kit);
        assert.deepEqual(view.furnishings.map((f) => f.room?.name), ['Living room', 'Bedroom 2']);
        const sofa = view.furnishings[0].id;
        view = await furnishings.place(b, kit, sofa, { propertyId: home.id, roomId: id('Kitchen') });
        assert.equal(view.furnishings[0].room?.name, 'Kitchen');
        const room = await prisma.runnerRoom.findFirstOrThrow({ where: { tenantId: kit } });
        await sharing.leave(b, room.id, kit);
        assert.deepEqual((await prisma.furnishing.findMany()).map((f) => [f.runnerId, f.propertyId, f.roomId]), [[kit, null, null], [kit, null, null]]);
    });

    it("follows a home set on the runner's page, and lets a rented one go", async () => {
        await adoptRunner(prisma, vex);
        await prisma.runner.update({ where: { id: vex }, data: { living: 'homeless-streets' } });
        assert.equal(await adoptRunner(prisma, vex), null);
        assert.equal(await prisma.property.count(), 0);
        await prisma.crew.create({ data: { name: 'X', slug: 'x', ownerId: 'a', ranks: ['Boss'], hqLiving: 'custom', hqRent: 600, hqBeds: 2 } }).then(async (x) => {
            const p = (await adoptCrew(prisma, x.id))!;
            assert.deepEqual([p.rent, roomsOf(p).filter((r) => r.beds).length, p.open], [600, 2, true]);
        });
    });
});
