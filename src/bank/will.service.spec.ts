import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import { type EstateInput, type Me, willInput, type WillInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import type { EstateLine, WillHeir } from '../shared/will';
import type { CrewsService } from '../crews/crews.service';
import { FilesService } from '../files/files.service';
import type { LibraryService } from '../library/library.service';
import { BankService } from './bank.service';
import { publicWill, WillService } from './will.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c] = [person('a'), person('b'), person('c')];
const live = { toUsers: () => {}, isViewing: () => false, changed: () => {} } as unknown as LiveService;
const notify = { fire: () => {} } as unknown as NotifyService;

describe('WillService', () => {
    let bank: BankService;
    let wills: WillService;
    let ids: Record<string, string>;
    let crewId: string;
    const will = (patch: Partial<WillInput>) => willInput.parse({ note: '', bequests: [], ...patch });
    /** An admin takes it all as the will has it, but for what `change` says */
    const handOut = async (id: string, change: (l: EstateLine) => Partial<EstateInput['lines'][number]> = () => ({})) => {
        const e = (await wills.waiting(admin)).find((w) => w.runner.id === id)!;
        const to = (h: WillHeir | null) => h && (h.kind === 'runner' ? { kind: h.kind, id: h.runner.id } : { kind: h.kind, id: h.crew.id, accountId: h.account?.id });
        await wills.settle(admin, id, { money: e.money, lines: e.lines.map((l) => ({ kind: l.kind, id: l.id, do: l.do, to: to(l.to), ...change(l) })) });
    };
    const die = async (id: string) => {
        await wills.hold(id, admin);
        if ((await wills.waiting(admin)).some((w) => w.runner.id === id)) await handOut(id);
    };
    const toRunner = (id: string) => ({ kind: 'runner' as const, id });

    beforeEach(async () => {
        await emptyDb();
        bank = new BankService(prisma, live, notify);
        wills = new WillService(prisma, bank, new FilesService(prisma, {} as CrewsService, { refreshUsage: async () => {} } as unknown as LibraryService));
        ids = {};
        for (const p of ['a', 'b', 'c']) ids[p] = (await prisma.runner.create({ data: { ownerId: p, handle: p.toUpperCase(), role: 'Solo', slug: toSlug(p) } })).id;
        crewId = (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'b', ranks: ['Boss'] } })).id;
    });

    after(() => prisma.$disconnect());

    it('takes fixed sums and shares to player runners and crews, from their player or an admin, while they live', async () => {
        await assert.rejects(wills.set(b, ids.a, will({})), /Forbidden/);
        await assert.rejects(wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 10, heir: toRunner(ids.a) }] })), /to themselves/);
        const npc = await prisma.runner.create({ data: { ownerId: null, handle: 'Npc', slug: 'npc', role: 'Fixer' } });
        await assert.rejects(wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 10, heir: toRunner(npc.id) }] })), /player runners and crews/);
        await prisma.runner.update({ where: { id: ids.c }, data: { status: 'dead' } });
        await assert.rejects(wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 10, heir: toRunner(ids.c) }] })), /C is dead/);
        assert.throws(() => will({ bequests: [{ kind: 'percent', amount: 60, heir: toRunner(ids.b) }, { kind: 'percent', amount: 50, heir: { kind: 'crew', id: crewId } }] }), /more than 100%/);
        const saved = await wills.set(admin, ids.a, will({ note: 'My bike goes to **B**.', bequests: [{ kind: 'fixed', amount: 300, heir: toRunner(ids.b) }, { kind: 'percent', amount: 50, heir: { kind: 'crew', id: crewId } }] }));
        assert.deepEqual([saved.note, saved.bequests.map((x) => [x.kind, x.amount, x.heir?.kind])], ['My bike goes to **B**.', [['fixed', 300, 'runner'], ['percent', 50, 'crew']]]);
        // Private while they live
        assert.equal(await publicWill(prisma, ids.a), null);
    });

    it('is read when they die: fixed first, then shares of what is left; what nobody can take stays, and shared accounts go to the others', async () => {
        const main = (await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 100 })).accounts[0].id;
        const stash = (await bank.open(a, { runnerId: ids.a, name: 'Stash', opening: 0 })).accounts.find((x) => x.name === 'Stash')!.id;
        await bank.adjust(admin, stash, { amount: 900, note: 'Savings' }, ids.a);
        const joint = (await bank.open(a, { runnerId: ids.a, name: 'Joint', opening: 0 })).accounts.find((x) => x.name === 'Joint')!.id;
        await bank.adjust(admin, joint, { amount: 500, note: 'Shared' }, ids.a);
        const bMain = (await bank.open(b, { runnerId: ids.b, name: 'Main', opening: 0 })).accounts[0].id;
        await bank.invite(a, joint, ids.a, ids.b);
        await bank.answer(b, joint, ids.b, true);
        // c doesn't bank, so can't take theirs
        await wills.set(a, ids.a, will({ note: 'The rest is junk.', bequests: [{ kind: 'percent', amount: 50, heir: { kind: 'crew', id: crewId } }, { kind: 'fixed', amount: 300, heir: toRunner(ids.b) }, { kind: 'percent', amount: 25, heir: toRunner(ids.c) }] }));
        assert.equal((await wills.view(a, ids.a)).estate, 1000);

        await prisma.runner.update({ where: { id: ids.a }, data: { status: 'dead' } });
        await wills.hold(ids.a, admin);
        // Nothing moves until an admin's been through it
        assert.deepEqual([await bank.balance(bMain), await publicWill(prisma, ids.a)], [0, null]);
        await handOut(ids.a);
        await assert.rejects(wills.settle(admin, ids.a, { money: 0, lines: [] }), /handed out already/);
        assert.equal(await bank.balance(bMain), 300);
        const fund = await prisma.crewAccount.findFirstOrThrow({ where: { crewId } });
        assert.equal(await bank.crewBalance(fund.id), 350);
        // Out of the primary first: 650 paid, 350 stays
        assert.deepEqual([await bank.balance(main), await bank.balance(stash)], [0, 350]);
        // The joint account is b's now, untouched
        assert.equal(await bank.balance(joint), 500);
        assert.deepEqual((await prisma.bankHolder.findMany({ where: { accountId: joint } })).map((h) => h.runnerId), [ids.b]);
        const read = await publicWill(prisma, ids.a);
        assert.deepEqual(read?.bequests.map((x) => x.paid), [350, 300, 0]);
        assert.equal(read?.note, 'The rest is junk.');
        assert.ok(read?.readAt);
        await assert.rejects(wills.set(a, ids.a, will({})), /has been read/);
        assert.deepEqual(
            (await prisma.bankEntry.findMany({ where: { kind: 'inheritance' }, orderBy: { createdAt: 'asc' } })).map((e) => [e.accountId, e.amount]),
            [[main, -100], [stash, -250], [stash, -300], [bMain, 300]],
        );
    });

    it("pays a crew's part into the account picked, or its primary if that one has closed", async () => {
        await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 1000 });
        const fund = await bank.crewAccount(prisma, crewId, null);
        const gear = await prisma.crewAccount.create({ data: { crewId, name: 'Gear' } });
        const other = (await prisma.crew.create({ data: { name: 'Others', slug: 'others', ownerId: 'c', ranks: ['Boss'] } })).id;
        await assert.rejects(wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 10, heir: { kind: 'crew', id: other, accountId: gear.id } }] })), /open accounts/);
        const saved = await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 100, heir: { kind: 'crew', id: crewId, accountId: gear.id } }, { kind: 'fixed', amount: 50, heir: { kind: 'crew', id: crewId } }] }));
        assert.deepEqual(saved.bequests.map((x) => (x.heir?.kind === 'crew' ? x.heir.account?.name ?? null : 'runner')), ['Gear', null]);
        await die(ids.a);
        assert.deepEqual([await bank.crewBalance(gear.id), await bank.crewBalance(fund.id)], [100, 50]);

        // Closed before it's read: the primary takes it
        await wills.reopen(ids.a);
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 100, heir: { kind: 'crew', id: crewId, accountId: gear.id } }] }));
        await prisma.crewAccount.update({ where: { id: gear.id }, data: { closedAt: new Date() } });
        await die(ids.a);
        assert.equal(await bank.crewBalance(fund.id), 150);
        // No account named: the crew as a whole, through its income split
        const savings = await prisma.crewAccount.create({ data: { crewId, name: 'Savings', goal: 30 } });
        await prisma.crewIncomeSplit.create({ data: { crewId, crewAccountId: savings.id, kind: 'priority' } });
        await wills.reopen(ids.a);
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 100, heir: { kind: 'crew', id: crewId } }] }));
        await die(ids.a);
        assert.deepEqual([await bank.crewBalance(savings.id), await bank.crewBalance(fund.id)], [30, 220]);
    });

    it('can be changed again once an admin brings them back', async () => {
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 300, heir: toRunner(ids.b) }] }));
        await die(ids.a);
        await wills.reopen(ids.a);
        const view = await wills.set(a, ids.a, will({ note: 'Second chance.' }));
        assert.deepEqual([view.note, view.bequests.length, view.readAt], ['Second chance.', 0, null]);
    });

    it("goes to the backup when the heir's been deleted, and is handed out once however many admins do it", async () => {
        const main = (await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 1000 })).accounts[0].id;
        const bMain = (await bank.open(b, { runnerId: ids.b, name: 'Main', opening: 0 })).accounts[0].id;
        const gone = await prisma.crew.create({ data: { name: 'Gone', slug: 'gone', ownerId: 'b', ranks: ['Boss'], accounts: { create: { name: 'Fund', primary: true } } }, include: { accounts: true } });
        await wills.set(a, ids.a, will({ bequests: [
            { kind: 'fixed', amount: 300, heir: toRunner(ids.c), backup: toRunner(ids.b) },
            { kind: 'fixed', amount: 200, heir: { kind: 'crew', id: gone.id, accountId: gone.accounts[0].id }, backup: toRunner(ids.b) },
        ] }));
        await prisma.runner.delete({ where: { id: ids.c } });
        await prisma.crew.delete({ where: { id: gone.id } });
        assert.deepEqual((await wills.view(a, ids.a)).bequests.map((x) => [x.heir, x.backup?.kind]), [[null, 'runner'], [null, 'runner']]);
        await prisma.runner.update({ where: { id: ids.a }, data: { status: 'dead' } });
        await wills.hold(ids.a, admin);
        const tries = await Promise.allSettled([handOut(ids.a), handOut(ids.a), handOut(ids.a)]);
        assert.equal(tries.filter((t) => t.status === 'fulfilled').length, 1);
        assert.deepEqual([await bank.balance(bMain), await bank.balance(main)], [500, 500]);
    });

    it("gets back what's in projects nobody's worked on, each to whoever paid, and closes them once it's handed out", async () => {
        const main = (await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 0 })).accounts[0].id;
        const bMain = (await bank.open(b, { runnerId: ids.b, name: 'Main', opening: 0 })).accounts[0].id;
        const project = (name: string, dtPut: number, paid: [string, string, number][]) => prisma.project.create({ data: { runnerId: ids.a, kind: 'custom', name, money: 500, dtNeed: 10, dtPut, byName: 'a', payments: { create: paid.map(([who, accountId, amount]) => ({ runnerId: ids[who], byName: who, accountId, accountName: 'Main', amount })) } } });
        const fresh = await project('Fresh', 0, [['a', main, 300], ['b', bMain, 200]]);
        const started = await project('Started', 3, [['a', main, 500]]);
        await prisma.runner.update({ where: { id: ids.a }, data: { status: 'dead' } });
        await wills.hold(ids.a, admin);
        // Brought back now, they'd only have to pay again
        assert.deepEqual([await bank.balance(main), await bank.balance(bMain), (await prisma.project.findUnique({ where: { id: fresh.id } }))!.status], [300, 200, 'open']);
        assert.equal((await wills.waiting(admin))[0].money, 300);
        await handOut(ids.a, () => ({ do: 'give', to: toRunner(ids.b) }));
        assert.equal(await bank.balance(bMain), 500);
        for (const p of [fresh, started]) assert.equal((await prisma.project.findUnique({ where: { id: p.id } }))!.status, 'dropped');
        assert.equal(await prisma.projectPayment.count({ where: { returnedAt: null } }), 1);
    });

    describe('belongings', () => {
        const toCrew = () => ({ kind: 'crew' as const, id: crewId });
        const holder = (row: { runnerId: string | null; crewId: string | null } | null) => (row ? (row.crewId ? 'crew' : Object.keys(ids).find((k) => ids[k] === row.runnerId)) : 'gone');
        const box = (name: string, items: string[], data = {}) => prisma.inventoryContainer.create({ data: { runnerId: ids.a, name, kind: 'shelves', ...data, items: { create: items.map((x) => ({ name: x, runnerId: ids.a })) } }, include: { items: true } });
        const file = (name: string, data = {}) => prisma.storedFile.create({ data: { runnerId: ids.a, type: 'memo', name, nodeId: 'agent', byUserId: 'a', byName: 'a', ...data } });
        const line = async (key: string) => (await wills.waiting(admin))[0].lines.find((l) => `${l.kind}:${l.id}` === key);
        const dead = (id = ids.a) => prisma.runner.update({ where: { id }, data: { status: 'dead' } });
        const join = () => prisma.crewMember.create({ data: { crewId, runnerId: ids.a, rank: 'Boss' } });

        it('go where the will says, what is in them too, and the rest to their crew', async () => {
            await join();
            const shelves = await box('Shelves', ['Knife', 'Medkit']);
            const wardrobe = await box('Wardrobe', ['Jacket']);
            await box('Empty', []);
            const bike = await prisma.vehicle.create({ data: { runnerId: ids.a, name: 'Roadbike' } });
            const car = await prisma.vehicle.create({ data: { runnerId: ids.a, name: 'Compact Groundcar' } });
            const family = await prisma.vehicle.create({ data: { runnerId: ids.a, name: 'Superbike', family: true } });
            const trunk = await box('Trunk', ['Shotgun'], { vehicleId: car.id, vehicleSlot: 'trunk' });
            await wills.set(a, ids.a, will({ gifts: [
                { kind: 'item', id: shelves.items.find((i) => i.name === 'Knife')!.id, erase: false, heir: toRunner(ids.b) },
                { kind: 'vehicle', id: car.id, erase: false, heir: toRunner(ids.b) },
            ] }));
            await dead();
            await wills.hold(ids.a, admin);
            const lines = (await wills.waiting(admin))[0].lines;
            assert.deepEqual(lines.map((l) => [l.name, l.written]).sort(), [['Compact Groundcar', true], ['Knife', true], ['Roadbike', false], ['Shelves', false], ['Wardrobe', false]]);
            await handOut(ids.a);
            assert.equal(holder(await prisma.vehicle.findUnique({ where: { id: car.id } })), 'b');
            assert.equal(holder(await prisma.inventoryContainer.findUnique({ where: { id: trunk.id } })), 'b');
            assert.equal(holder(await prisma.inventoryItem.findFirst({ where: { name: 'Shotgun' } })), 'b');
            const knife = await prisma.inventoryItem.findFirst({ where: { name: 'Knife' }, include: { container: true } });
            assert.deepEqual([holder(knife), knife?.container.name], ['b', 'From A']);
            for (const row of [await prisma.inventoryContainer.findUnique({ where: { id: wardrobe.id } }), await prisma.inventoryItem.findFirst({ where: { name: 'Medkit' } }), await prisma.vehicle.findUnique({ where: { id: bike.id } })]) assert.equal(holder(row), 'crew');
            // The Family's isn't theirs to leave
            assert.equal(holder(await prisma.vehicle.findUnique({ where: { id: family.id } })), 'a');
        });

        it('go to the backup, then everything else, when an heir cannot have them, and an admin can send them elsewhere or say they are lost', async () => {
            await join();
            const [one, two, three, four] = [await box('One', ['1']), await box('Two', ['2']), await box('Three', ['3']), await box('Four', ['4'])];
            await wills.set(a, ids.a, will({ rest: toRunner(ids.b), gifts: [
                { kind: 'container', id: one.id, erase: false, heir: toRunner(ids.c), backup: toCrew() },
                { kind: 'container', id: two.id, erase: false, heir: toRunner(ids.c) },
            ] }));
            await dead(ids.c);
            await dead();
            await wills.hold(ids.a, admin);
            assert.match((await line(`container:${one.id}`))!.why!, /C is dead/);
            await handOut(ids.a, (l) => (l.id === three.id ? { do: 'lost', to: null } : l.id === four.id ? { do: 'keep', to: null } : {}));
            const now = async (id: string) => holder(await prisma.inventoryContainer.findUnique({ where: { id } }));
            assert.deepEqual(await Promise.all([one, two, three, four].map((c) => now(c.id))), ['crew', 'b', 'gone', 'a']);
            // What stayed can still be handed out
            await wills.again(admin, ids.a);
            await handOut(ids.a, () => ({ do: 'give', to: toCrew() }));
            assert.equal(await now(four.id), 'crew');
            await assert.rejects(wills.again(admin, ids.a), /nothing left/);
            assert.deepEqual((await publicWill(prisma, ids.a))!.outcome.map((o) => [o.name, o.do, o.to]), [['One', 'give', 'Moxes'], ['Two', 'give', 'B'], ['Three', 'lost', null], ['Four', 'give', 'Moxes']]);
        });

        it('stay with them without a crew or a will, and anyone but an admin is kept out', async () => {
            const c = await box('Shelves', ['Knife']);
            await dead();
            await wills.hold(ids.a, admin);
            assert.equal((await line(`container:${c.id}`))!.do, 'keep');
            await assert.rejects(wills.waiting(a), /Forbidden/);
            await assert.rejects(wills.settle(a, ids.a, { money: 0, lines: [] }), /Forbidden/);
            // Changed since the admin looked
            await assert.rejects(wills.settle(admin, ids.a, { money: 0, lines: [] }), /has changed/);
            await handOut(ids.a);
            assert.equal(holder(await prisma.inventoryContainer.findUnique({ where: { id: c.id } })), 'a');
        });

        it('include files: sent to an Inbox with their folders, or deleted, and nobody else hears which', async () => {
            const folder = await file('Blackmail', { type: 'folder' });
            const inside = await file('Photos', { nodeId: null, folderId: folder.id });
            const kept = await file('Passwords', { nodeId: null, folderId: folder.id });
            const shard = await prisma.fileStorage.create({ data: { runnerId: ids.a, kind: 'shard', name: 'Shard', byUserId: 'a', byName: 'a' } });
            const onShard = await file('Map', { nodeId: shard.id });
            const diary = await file('Diary');
            await wills.set(a, ids.a, will({ gifts: [
                { kind: 'file', id: folder.id, erase: true },
                { kind: 'file', id: kept.id, erase: false, heir: toRunner(ids.b) },
                { kind: 'storage', id: shard.id, erase: false, heir: toCrew() },
                { kind: 'drive', id: 'main', erase: false, heir: toRunner(ids.b) },
            ] }));
            await dead();
            await wills.hold(ids.a, admin);
            await handOut(ids.a);
            const at = (id: string) => prisma.storedFile.findUnique({ where: { id } });
            assert.deepEqual([await at(folder.id), await at(inside.id)], [null, null]);
            for (const id of [kept.id, diary.id]) {
                const f = await at(id);
                assert.deepEqual([holder(f), f!.nodeId, f!.folderId, f!.fromName], ['b', 'inbox', null, 'A']);
            }
            assert.deepEqual([holder(await at(onShard.id)), (await at(onShard.id))!.nodeId, holder(await prisma.fileStorage.findUnique({ where: { id: shard.id } }))], ['crew', shard.id, 'crew']);
            assert.equal(await publicWill(prisma, ids.a), null);
            assert.equal((await wills.view(a, ids.a)).outcome.length, 4);
        });

        it('include a place they own, with what is kept in it, and inventions with their schematics', async () => {
            const rooms = [{ id: '11111111-1111-4111-8111-111111111111', name: 'Bedroom 1', beds: 1, purposes: ['bedroom'], for: [] }];
            const flat = await prisma.property.create({ data: { runnerId: ids.a, name: 'Flat', owned: true, home: true, dtMonth: 0, dtGig: 0, humanity: 0, rooms } });
            const rented = await prisma.property.create({ data: { runnerId: ids.a, name: 'Lockup', rent: 500, dtMonth: 0, dtGig: 0, humanity: 0 } });
            await prisma.runner.update({ where: { id: ids.a }, data: { living: 'custom', customLiving: { name: 'Flat', dtMonth: 0, dtGig: 0, rent: 0, humanity: 0, parking: 0, bedrooms: 1 } } });
            const safe = await box('Safe', ['Gold'], { roomKey: `place:${rooms[0].id}` });
            const sofa = await prisma.furnishing.create({ data: { runnerId: ids.a, name: 'Sofa', propertyId: flat.id, roomId: rooms[0].id } });
            const schematic = await file('Gun', { type: 'schematic' });
            const gun = await prisma.invention.create({ data: { runnerId: ids.a, byUserId: 'a', byName: 'a', route: 'invent', upgrade: false, kind: 'gear', status: 'known', data: { name: 'Gun' }, fileId: schematic.id } });
            await assert.rejects(async () => will({ gifts: [{ kind: 'invention', id: gun.id, erase: false, heir: toCrew() }] }), /go to a runner/);
            await wills.set(a, ids.a, will({ gifts: [{ kind: 'property', id: flat.id, erase: false, heir: toRunner(ids.b) }, { kind: 'container', id: safe.id, erase: false, heir: toRunner(ids.b) }, { kind: 'invention', id: gun.id, erase: false, heir: toRunner(ids.b) }] }));
            await dead();
            await wills.hold(ids.a, admin);
            await handOut(ids.a);
            const now = await prisma.property.findUnique({ where: { id: flat.id } });
            assert.deepEqual([holder(now), now!.home, holder(await prisma.property.findUnique({ where: { id: rented.id } }))], ['b', false, 'a']);
            assert.equal((await prisma.inventoryContainer.findUnique({ where: { id: safe.id } }))!.roomKey, `place:${rooms[0].id}`);
            const couch = await prisma.furnishing.findUnique({ where: { id: sofa.id } });
            assert.deepEqual([couch!.runnerId, couch!.propertyId], [ids.b, flat.id]);
            assert.equal((await prisma.invention.findUnique({ where: { id: gun.id } }))!.runnerId, ids.b);
            assert.equal(holder(await prisma.storedFile.findUnique({ where: { id: schematic.id } })), 'b');
            assert.equal((await prisma.runner.findUnique({ where: { id: ids.a } }))!.living, null);
        });

        it('pays what was short when more money turns up, then the shares', async () => {
            const main = (await bank.open(a, { runnerId: ids.a, name: 'Main', opening: 100 })).accounts[0].id;
            const bMain = (await bank.open(b, { runnerId: ids.b, name: 'Main', opening: 0 })).accounts[0].id;
            await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 300, heir: toRunner(ids.b) }, { kind: 'percent', amount: 50, heir: toCrew() }] }));
            await dead();
            await die(ids.a);
            assert.equal(await bank.balance(bMain), 100);
            await bank.adjust(admin, main, { amount: 1000, note: 'Gig pay' }, ids.a);
            await wills.again(admin, ids.a);
            await handOut(ids.a);
            const fund = await prisma.crewAccount.findFirstOrThrow({ where: { crewId } });
            assert.deepEqual([await bank.balance(bMain), await bank.crewBalance(fund.id), await bank.balance(main)], [300, 400, 400]);
        });
    });
});
