import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import { CrewsService } from '../crews/crews.service';
import type { EmojiService } from '../discord/emoji.service';
import type { MembersService } from '../discord/members.service';
import type { NotifyService } from '../discord/notify.service';
import { FilesService } from '../files/files.service';
import type { GigsService } from '../gigs/gigs.service';
import { InventoryService } from '../inventory/inventory.service';
import { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import { DowntimeService } from '../runners/downtime.service';
import { projectStart, type ProjectStartRaw, type ProjectView } from '../shared/projects';
import type { Me } from '../shared/schemas';
import type { StorageService } from '../storage/storage.service';
import { ProjectsService } from './projects.service';
import { SchematicsService } from './schematics.service';

const person = (id: string, isAdmin = false) => ({ id, name: id.toUpperCase(), avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const members = { member: (id: string) => ({ id, name: id, avatar: null }) } as unknown as MembersService;
const gigs = { gigsForCrew: async () => [], refresh: () => {}, refill: async () => {} } as unknown as GigsService;
const a = person('a');
const b = person('b');
const c = person('c');
const admin = person('admin', true);

describe('ProjectsService', () => {
    let projects: ProjectsService;
    let downtime: DowntimeService;
    let addons: string[] = [];
    let sent: { to: string[]; text: string }[] = [];
    let n = 0;

    beforeEach(async () => {
        await emptyDb();
        sent = [];
        addons = [];
        const notify = { fire: (_: string, to: string[], message: unknown) => sent.push({ to, text: JSON.stringify(message) }), toAdmins: async () => {} } as unknown as NotifyService;
        const library = new LibraryService(prisma, {} as StorageService);
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        downtime = new DowntimeService(prisma, notify, { get: () => '' } as unknown as EmojiService, { isReady: () => true } as unknown as Client, bank);
        const inventory = new InventoryService(prisma, new CrewsService(prisma, members, gigs, notify, library));
        projects = new ProjectsService(prisma, notify, new SchematicsService(prisma, new FilesService(prisma, {} as CrewsService, library)), downtime, inventory, bank, { addons: () => addons });
    });
    after(() => prisma.$disconnect());

    const runner = async (ownerId: string | null, role = 'Tech', more: object = {}) => {
        n++;
        const r = await prisma.runner.create({ data: { ownerId, handle: `R${n}`, slug: `r${n}`, role, ...more } });
        if (ownerId) await downtime.add(admin, r.id, { amount: 60, note: 'test' });
        return r;
    };
    const account = async (runnerId: string, amount: number, name = 'Main') => {
        const made = await prisma.bankAccount.create({ data: { name, holders: { create: { runnerId, primary: true } } } });
        await prisma.bankEntry.create({ data: { accountId: made.id, amount, kind: 'opening', byName: 'x' } });
        return made.id;
    };
    const balance = async (accountId: string) => (await prisma.bankEntry.aggregate({ where: { accountId }, _sum: { amount: true } }))._sum.amount;
    const box = async (runnerId: string) => {
        const made = await prisma.inventoryContainer.create({ data: { runnerId, name: 'Box' } });
        return { id: made.id, ref: { owner: { kind: 'runners' as const, id: runnerId }, id: made.id } };
    };
    const start = (user: Me, input: ProjectStartRaw) => projects.start(user, projectStart.parse(input));
    const put = async (user: Me, p: ProjectView, amount: number) => {
        await projects.putDt(user, { runnerId: p.runner.id, puts: [{ id: p.id, version: p.version, amount }], studio: [] });
        return projects.get(user, p.id);
    };
    const roll = (user: Me, p: ProjectView, bonus: number, rolls: number[]) => projects.roll(user, p.id, { version: p.version, bonus, rolls });
    const spent = async (runnerId: string) => (await prisma.downtimeEntry.findMany({ where: { runnerId, kind: 'spend' }, orderBy: { createdAt: 'asc' } })).map((e) => [e.amount, e.note]);
    /** One they know how to make or fit, invented already */
    const known = (runnerId: string, more: object = {}) =>
        prisma.invention.create({ data: { runnerId, byUserId: 'a', byName: 'A', route: 'invent', inventAs: 'Tech', upgrade: false, kind: 'drugs', status: 'known', data: { name: 'Glow', category: 'Street drug', text: 'A blue inhaler.' }, proposal: { skill: 'Basic Tech' }, pricing: { category: 'expensive', price: 500, dose: 100, batch: 1 }, ...more } });
    const upgrade = { upgrade: true, kind: 'gear', data: { name: 'Grip Capacitor' }, proposal: { fits: 'Any firearm', skill: 'Weaponstech' }, pricing: { category: 'premium', price: 100 } };
    const van = (runnerId: string, more: object = {}): ProjectStartRaw => ({ from: 'custom', runnerId, name: 'Van', dt: 5, costs: [{ name: 'Engine', cost: 400, quantity: 2 }, { name: 'Paint', cost: 200 }], ...more });

    it('makes batches of a drug into a container: a roll for each batch, the doses its admin set', async () => {
        const r = await runner('a');
        const { id, ref } = await box(r.id);
        const i = await known(r.id, { pricing: { category: 'expensive', price: 500, dose: 50, batch: 3 } });
        await assert.rejects(start(a, { from: 'invention', inventionId: i.id, quantity: 2 }), /where/);
        await assert.rejects(start(b, { from: 'invention', inventionId: i.id, quantity: 2, container: ref }), /isn't yours/);
        let p = await start(a, { from: 'invention', inventionId: i.id, quantity: 2, container: ref, money: 0 });
        // A dose is Costly: DV13, 6 hours and 20eb a batch. Two batches: 12 hours, 1 DT
        assert.deepEqual([p.dv, p.dtNeed, p.spec.materials, p.spec.yields, p.spec.container!.name, p.spec.bonus], [13, 1, 40, 6, `Box (${r.handle})`, 'TECH + Basic Tech + Fabrication']);
        await assert.rejects(roll(a, p, 14, [9, 9]), /1 DT more/);
        p = await put(a, p, 1);
        await assert.rejects(roll(a, p, 12, [4]), /1 roll. It needs 2/);
        p = await roll(a, p, 12, [4, 8]);
        assert.equal(p.status, 'done');
        const items = await prisma.inventoryItem.findMany({ where: { containerId: id } });
        assert.deepEqual(items.map((x) => [x.name, x.quantity]), [['Glow', 6]]);
        assert.deepEqual(p.history!.map((e) => e.action), ['start', 'dt', 'roll', 'done']);
        assert.match(p.history!.at(-1)!.note!, /Made 6 doses of Glow, into Box/);
        assert.equal((await prisma.invention.findUniqueOrThrow({ where: { id: i.id } })).made, 1);
        assert.deepEqual(await spent(r.id), [[-1, 'Making 6 doses of Glow']]);
    });

    it('rolls again only for the ones that failed, which lose their part of the half', async () => {
        const rolled: [string, string][] = [];
        (projects as unknown as { dice: unknown }).dice = { roll: async (_: string, d: string, about: string) => (rolled.push([d, about]), d.startsWith('4') ? { dice: d, total: 0, result: '', faces: [10, 4, 1, -7, 5, 9], posted: true } : { dice: d, total: 17, result: '', faces: [5], posted: true }) };
        const r = await runner('a');
        const { id, ref } = await box(r.id);
        const i = await known(r.id);
        let p = await start(a, { from: 'invention', inventionId: i.id, quantity: 4, container: ref, money: 0 });
        assert.deepEqual([p.dv, p.dtNeed], [17, 4]);
        p = await put(a, p, 2);
        // All four in one post, each with its extra die: 14, -6, 5 and 9
        assert.deepEqual((await projects.quinn(a, p.id, { bonus: 12 })).checks, [14, -6, 5, 9]);
        assert.equal(rolled[0][0], '4d10!b');
        assert.match(rolled[0][1], /4 rolls \(DV17, \+12 to each\)/);
        // 5 + 12 only meets DV17: it has to beat it
        p = await roll(a, p, 12, [14, -6, 5, 9]);
        assert.deepEqual([p.worked, p.rolled, p.dtPut, p.failures, p.bonus], [2, false, 1, 2, 12]);
        assert.match(p.history!.at(-1)!.note!, /2 of 4 work \(rolled 26, 6, 17, 21\)\. 1 DT lost/);
        await assert.rejects(roll(a, p, 12, [9, 9]), /1 DT more/);
        p = await roll(a, await put(a, p, 1), 12, [1, 9]);
        assert.deepEqual([p.worked, p.dtPut], [3, 1]);
        p = await put(a, p, 1);
        assert.deepEqual((await projects.quinn(a, p.id, { bonus: 12 })).checks, [5]);
        assert.equal(rolled[1][0], '1d10!b+12');
        p = await put(a, await roll(a, p, 12, [9]), 2);
        assert.equal(p.status, 'done');
        assert.equal((await prisma.inventoryItem.findFirstOrThrow({ where: { containerId: id } })).quantity, 4);
    });

    it("finishes with its last roll or DT, or neither is saved; a container that's gone doesn't stop it", async () => {
        const r = await runner('a');
        const { id, ref } = await box(r.id);
        const i = await known(r.id);
        let p = await start(a, { from: 'invention', inventionId: i.id, quantity: 4, container: ref, money: 0 });
        p = await roll(a, await put(a, p, 2), 20, [9, 9, 9, 9]);
        const before = await spent(r.id);
        const inside = projects as unknown as { finish: () => Promise<void> };
        inside.finish = async () => {
            throw new Error('Power cut');
        };
        await assert.rejects(put(a, p, 2), /Power cut/);
        delete (inside as { finish?: unknown }).finish;
        assert.deepEqual([(await projects.get(a, p.id)).dtPut, await spent(r.id)], [2, before]);
        await prisma.inventoryContainer.delete({ where: { id } });
        p = await put(a, p, 2);
        assert.equal(p.status, 'done');
        assert.match(p.history!.at(-1)!.note!, /wouldn't go into Box .*by hand/);
    });

    it("fits an upgrade at the item's DV and time, several from one invention at once", async () => {
        const r = await runner('a');
        const i = await known(r.id, upgrade);
        const on = (item: string): ProjectStartRaw => ({ from: 'invention', inventionId: i.id, item, itemPrice: 500, money: 0 });
        await assert.rejects(start(a, { from: 'invention', inventionId: i.id, item: 'Gun' }), /price/);
        let p = await start(a, on('Militech Avenger'));
        const second = await start(a, on('Dai Lung Streetmaster'));
        // A 500eb pistol: Expensive, DV21 and a week. Cost #1 500eb and Cost #2 100eb
        assert.deepEqual([p.kind, p.dv, p.dtNeed, p.spec.materials], ['fit', 21, 7, 600]);
        p = await roll(a, await put(a, p, 4), 14, [-2]);
        assert.deepEqual([p.dtPut, p.failures], [0, 1]);
        assert.match(p.history!.at(-1)!.note!, /4 DT lost; the materials are kept/);
        assert.equal((await projects.ofInventions(a, [i.id])).get(i.id)!.length, 2);
        p = await projects.drop(a, p.id, { version: p.version, note: '' });
        assert.equal(p.status, 'dropped');
        assert.equal((await projects.get(a, second.id)).status, 'open');
        const solo = await runner('a', 'Solo');
        const theirs = await known(solo.id, upgrade);
        await assert.rejects(start(a, { from: 'invention', inventionId: theirs.id, item: 'Gun', itemPrice: 100 }), /Only a Tech can fit it/);
    });

    it('takes no DT until its money is in, from its runner and whoever they ask', async () => {
        const [r, friend, other] = [await runner('a'), await runner('b', 'Solo'), await runner('c')];
        const [mine, theirs] = [await account(r.id, 1_000), await account(friend.id, 1_000)];
        let p = await start(a, van(r.id, { pay: { accountId: mine, amount: 300 } }));
        assert.deepEqual([p.money, p.given, await balance(mine)], [1_000, 300, 700]);
        await assert.rejects(put(a, p, 1), /needs 700eb more/);

        await assert.rejects(projects.get(b, p.id), /gone/);
        await assert.rejects(projects.pay(b, p.id, { runnerId: friend.id, accountId: theirs, amount: 100 }), /gone/);
        await projects.invite(a, p.id, friend.id);
        assert.deepEqual(sent.at(-1)!.to, ['b']);
        // What a helper sees: the project and its money, not where it goes or how it's going
        const seen = await projects.get(b, p.id);
        assert.deepEqual([seen.access, seen.history, seen.payments[0].account], ['helper', undefined, null]);
        assert.equal((await projects.list(c)).projects.length, 0);
        await assert.rejects(put(b, seen, 1), /Only its runner/);
        await assert.rejects(projects.invite(b, p.id, other.id), /Only its runner/);
        // Only into what they're asked to, from what they hold, and no more than it needs
        await assert.rejects(projects.pay(b, p.id, { runnerId: friend.id, accountId: mine, amount: 100 }), /doesn't hold/);
        await assert.rejects(projects.pay(b, p.id, { runnerId: friend.id, accountId: theirs, amount: 701 }), /only needs 700eb/);
        await assert.rejects(projects.pay(b, p.id, { runnerId: r.id, accountId: mine, amount: 1 }), /hold|Forbidden/);
        await projects.pay(b, p.id, { runnerId: friend.id, accountId: theirs, amount: 700 });
        assert.equal(await balance(theirs), 300);
        assert.match(sent.at(-1)!.text, /all paid for/);

        p = await put(a, await projects.get(a, p.id), 5);
        await assert.rejects(projects.takeBack(b, p.id, p.payments[1].id), /spent/);
        assert.equal(p.status, 'open');
        p = await projects.close(a, p.id, { version: p.version, note: '' });
        assert.equal(p.status, 'done');
        assert.deepEqual(await spent(r.id), [[-5, 'Working on Van']]);
    });

    it("gives everyone their own money back when it's dropped before any work, and none after", async () => {
        const [r, friend] = [await runner('a'), await runner('b', 'Solo')];
        const [mine, theirs] = [await account(r.id, 2_000), await account(friend.id, 1_000)];
        let p = await start(a, van(r.id, { pay: { accountId: mine, amount: 300 } }));
        await projects.invite(a, p.id, friend.id);
        await projects.pay(b, p.id, { runnerId: friend.id, accountId: theirs, amount: 100 });
        await projects.pay(b, p.id, { runnerId: friend.id, accountId: theirs, amount: 200 });
        const [, first] = (await projects.get(b, p.id)).payments;
        await assert.rejects(projects.takeBack(b, p.id, (await projects.get(b, p.id)).payments[0].id), /whoever put it in/);
        await projects.takeBack(b, p.id, first.id);
        await assert.rejects(projects.takeBack(b, p.id, first.id), /changed/);
        assert.equal(await balance(theirs), 800);
        // The account it came from is closed: it goes into their primary
        await prisma.bankHolder.update({ where: { accountId_runnerId: { accountId: theirs, runnerId: friend.id } }, data: { primary: false } });
        const next = await prisma.bankAccount.create({ data: { name: 'New', holders: { create: { runnerId: friend.id, primary: true } } } });
        await prisma.bankAccount.update({ where: { id: theirs }, data: { closedAt: new Date() } });
        p = await projects.drop(a, p.id, { version: (await projects.get(a, p.id)).version, note: 'Sold it.' });
        assert.deepEqual([await balance(mine), await balance(next.id)], [2_000, 200]);
        assert.match(p.history!.at(-1)!.note!, /Sold it\. 300eb back into R\d+'s Main\. 200eb back into R\d+'s New\./);
        assert.deepEqual(sent.at(-1)!.to, ['b']);

        p = await start(a, van(r.id, { pay: { accountId: mine, amount: 1_000 } }));
        p = await put(a, p, 1);
        p = await projects.drop(a, p.id, { version: p.version, note: '' });
        assert.equal(await balance(mine), 1_000);
    });

    it('starts with nothing taken when it can’t be paid, or is a changed amount', async () => {
        const r = await runner('a');
        const mine = await account(r.id, 1_000);
        const i = await known(r.id, upgrade);
        await assert.rejects(start(a, { from: 'invention', inventionId: i.id, item: 'Gun', itemPrice: 5_000, pay: { accountId: mine, amount: 5_100 } }), /Main has 1,000eb/);
        assert.deepEqual([await prisma.project.count(), await balance(mine)], [0, 1_000]);
        let p = await start(a, { from: 'invention', inventionId: i.id, item: 'Gun', itemPrice: 500, money: 450, pay: { accountId: mine, amount: 200 } });
        assert.equal(p.money, 450);
        await assert.rejects(projects.need(a, p.id, { version: p.version, money: 100 }), /200eb is in it/);
        p = await projects.need(a, p.id, { version: p.version, money: 200 });
        p = await put(a, p, 1);
        await assert.rejects(projects.need(a, p.id, { version: p.version, money: 300 }), /started/);
    });

    it('puts DT into several at once: all of it, or none', async () => {
        const r = await runner('a', 'Rockerboy', { extraRoles: ['Tech'] });
        const i = await known(r.id, upgrade);
        const crew = await prisma.crew.create({ data: { name: 'Wolves', slug: 'wolves', ownerId: 'a', ranks: ['Boss'], improvements: { create: { key: 'studio', upgrades: 1 } }, members: { create: { runnerId: r.id, rank: 'Boss' } } } });
        const song = await prisma.crewProject.create({ data: { crewId: crew.id, runnerId: r.id, name: 'Neon' } });
        const gun = await start(a, { from: 'invention', inventionId: i.id, item: 'Gun', itemPrice: 500, money: 0 });
        const shed = await start(a, { from: 'custom', runnerId: r.id, name: 'Shed', dt: 40 });
        const puts = (x: number, y: number) => [
            { id: gun.id, version: gun.version, amount: x },
            { id: shed.id, version: shed.version, amount: y },
        ];
        const studio = [{ id: song.id, weeks: 2 }];
        await assert.rejects(projects.putDt(a, { runnerId: r.id, puts: puts(5, 1), studio: [] }), /Gun\. 4 DT more at most until the roll/);
        // 4 + 14 fit in 60, and 43 more don't: nothing's spent
        await assert.rejects(projects.putDt(a, { runnerId: r.id, puts: [...puts(4, 40)], studio: [{ id: song.id, weeks: 3 }] }), /DT/);
        assert.deepEqual([await spent(r.id), (await projects.get(a, gun.id)).dtPut], [[], 0]);
        await projects.putDt(a, { runnerId: r.id, puts: puts(4, 10), studio });
        assert.deepEqual((await spent(r.id)).map(([x]) => x), [-4, -10, -14]);
        const list = await projects.list(a);
        assert.deepEqual([list.studio[0].weeks, list.projects.map((p) => p.dtPut)], [2, [10, 4]]);
        // An old copy of the page
        await assert.rejects(projects.putDt(a, { runnerId: r.id, puts: puts(1, 1), studio: [] }), /changed/);
        await prisma.crewImprovement.deleteMany({});
        await assert.rejects(projects.putDt(a, { runnerId: r.id, puts: [], studio }), /Upgraded/);
    });

    it("makes what's in the compendium, by its price category", async () => {
        const r = await runner('a');
        const { id, ref } = await box(r.id);
        let p = await start(a, { from: 'entry', runnerId: r.id, kind: 'weapons', id: 'heavy-pistol', quantity: 2, container: ref, money: 0 });
        // Premium: DV17, a day and 50eb each
        assert.deepEqual([p.dv, p.dtNeed, p.spec.materials, p.spec.bonus], [17, 2, 100, 'TECH + Weaponstech + Fabrication']);
        p = await put(a, await roll(a, await put(a, p, 1), 20, [5, 5]), 1);
        assert.equal(p.status, 'done');
        assert.equal((await prisma.inventoryItem.findFirstOrThrow({ where: { containerId: id } })).quantity, 2);
        await assert.rejects(start(a, { from: 'entry', runnerId: r.id, kind: 'drugs', id: 'speedheal', container: ref }), /isn't something/);
        await assert.rejects(start(a, { from: 'entry', runnerId: r.id, kind: 'weapons', id: 'nope', container: ref }), /any more/);
    });

    it("fits one of the book's upgrades: at the item's price, or a vehicle upgrade's own", async () => {
        const r = await runner('a');
        const p = await start(a, { from: 'upgrade', runnerId: r.id, upgrade: 'slot', item: 'Tetra Deck', itemPrice: 1_000 });
        assert.deepEqual([p.name, p.dv, p.dtNeed, p.money], ['+1 slot', 24, 14, 1_000]);
        const bike = await start(a, { from: 'upgrade', runnerId: r.id, upgrade: 'vehicle', which: 'NOS', item: 'Roadbike' });
        assert.deepEqual([bike.name, bike.dv, bike.dtNeed, bike.money], ['NOS', 24, 14, 1_000]);
    });

    it('lets a Medtech or Netrunner work at rank 5 while Corgo 77 is on, and only in their tables', async () => {
        const four = await runner('a', 'Netrunner', { roleRanks: { Netrunner: 4 } });
        const five = await runner('a', 'Netrunner', { roleRanks: { Netrunner: 5 } });
        const { ref } = await box(five.id);
        const make = (runnerId: string, kind: 'programs' | 'weapons', id: string) => start(a, { from: 'entry', runnerId, kind, id, container: ref });
        await assert.rejects(make(five.id, 'programs', 'sword'), /Upgraded Server Room/);
        addons = ['corgo77'];
        await assert.rejects(make(four.id, 'programs', 'sword'), /Interface 5, or/);
        assert.equal((await make(five.id, 'programs', 'sword')).spec.bonus, 'TECH + Electronics/Security Tech + Interface (5)');
        await assert.rejects(make(five.id, 'weapons', 'heavy-pistol'), /Only a Tech/);
        await assert.rejects(start(a, { from: 'upgrade', runnerId: five.id, upgrade: 'sp', item: 'Vest', itemPrice: 100 }), /takes a Tech/);
    });

    it('changes a custom one, never below what it has', async () => {
        const r = await runner('a');
        const mine = await account(r.id, 1_000);
        let p = await start(a, van(r.id, { pay: { accountId: mine, amount: 1_000 } }));
        p = await put(a, p, 3);
        const next = { name: 'Truck', description: '', costs: p.costs };
        await assert.rejects(projects.edit(a, p.id, { version: p.version, ...next, dt: 2 }), /3 DT is in it/);
        await assert.rejects(projects.edit(a, p.id, { version: p.version, ...next, dt: 3, costs: [{ name: 'x', cost: 10, quantity: 1 }] }), /1,000eb is in it/);
        await assert.rejects(projects.edit(a, p.id, { version: p.version, ...next, dt: 3, costs: [{ name: 'x', cost: 2_000, quantity: 1 }] }), /can't cost more/);
        await assert.rejects(projects.close(a, p.id, { version: p.version, note: '' }), /isn't all in/);
        p = await projects.edit(a, p.id, { version: p.version, ...next, dt: 3 });
        assert.equal((await projects.close(a, p.id, { version: p.version, note: '' })).name, 'Truck');
        assert.equal(projectStart.safeParse({ from: 'custom', runnerId: r.id, name: 'x', dt: 0 }).success, false);
    });
});
