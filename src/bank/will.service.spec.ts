import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import { type Me, willInput, type WillInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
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
    const toRunner = (id: string) => ({ kind: 'runner' as const, id });

    beforeEach(async () => {
        await emptyDb();
        bank = new BankService(prisma, live, notify);
        wills = new WillService(prisma, bank);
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
        assert.deepEqual([saved.note, saved.bequests.map((x) => [x.kind, x.amount, x.heir.kind])], ['My bike goes to **B**.', [['fixed', 300, 'runner'], ['percent', 50, 'crew']]]);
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
        await wills.read(ids.a, admin);
        await wills.read(ids.a, admin);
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
        assert.deepEqual(saved.bequests.map((x) => (x.heir.kind === 'crew' ? x.heir.account?.name ?? null : 'runner')), ['Gear', null]);
        await wills.read(ids.a, admin);
        assert.deepEqual([await bank.crewBalance(gear.id), await bank.crewBalance(fund.id)], [100, 50]);

        // Closed before it's read: the primary takes it
        await wills.reopen(ids.a);
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 100, heir: { kind: 'crew', id: crewId, accountId: gear.id } }] }));
        await prisma.crewAccount.update({ where: { id: gear.id }, data: { closedAt: new Date() } });
        await wills.read(ids.a, admin);
        assert.equal(await bank.crewBalance(fund.id), 150);
        // No account named: the crew as a whole, through its income split
        const savings = await prisma.crewAccount.create({ data: { crewId, name: 'Savings', goal: 30 } });
        await prisma.crewIncomeSplit.create({ data: { crewId, crewAccountId: savings.id, kind: 'priority' } });
        await wills.reopen(ids.a);
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 100, heir: { kind: 'crew', id: crewId } }] }));
        await wills.read(ids.a, admin);
        assert.deepEqual([await bank.crewBalance(savings.id), await bank.crewBalance(fund.id)], [30, 220]);
    });

    it('can be changed again once an admin brings them back', async () => {
        await wills.set(a, ids.a, will({ bequests: [{ kind: 'fixed', amount: 300, heir: toRunner(ids.b) }] }));
        await wills.read(ids.a, admin);
        await wills.reopen(ids.a);
        const view = await wills.set(a, ids.a, will({ note: 'Second chance.' }));
        assert.deepEqual([view.note, view.bequests.length, view.readAt], ['Second chance.', 0, null]);
    });
});
