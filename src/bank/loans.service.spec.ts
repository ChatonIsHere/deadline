import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { LiveService } from '../live/live.service';
import type { NotifyService } from '../discord/notify.service';
import type { LoanPoolInput, Me, PlanOfferInput } from '../shared/schemas';
import { toSlug } from '../shared/slug';
import { BankService } from './bank.service';
import { LoansService, MAX_OWED } from './loans.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });
const admin = person('admin', { isAdmin: true, isEdgerunner: false });
const [a, b, c] = [person('a'), person('b'), person('c')];
const live = { toUsers: () => {}, isViewing: () => false, changed: () => {} } as unknown as LiveService;
const utc = (s: string) => Date.parse(`${s}Z`);
const terms = (patch: Partial<LoanPoolInput> = {}): LoanPoolInput => ({ fee: 0, interest: 10, interestStyle: 'compound', termWeeks: 2, repayment: 'weekly', max: 1000, autoMax: null, note: '', ...patch });

describe('LoansService', () => {
    let bank: BankService;
    let loans: LoansService;
    let told: { kind: string; users: string[] }[];
    let ids: Record<string, string>;
    /** Account IDs: each runner's "Main", and a's "Lend" with 1,000eb */
    let acct: Record<string, string>;

    const addRunner = async (ownerId: string, handle: string) => (ids[handle] = (await prisma.runner.create({ data: { ownerId, handle, role: 'Solo', slug: toSlug(handle) } })).id);
    const balance = (id: string) => bank.balance(id);
    const only = async (runner: string) => (await loans.forRunner(admin, ids[runner])).loans[0];

    beforeEach(async () => {
        await emptyDb();
        told = [];
        const notify = { fire: (kind: string, users: string[]) => void told.push({ kind, users }) } as unknown as NotifyService;
        bank = new BankService(prisma, live, notify);
        loans = new LoansService(prisma, bank, notify);
        ids = {};
        acct = {};
        for (const [p, user] of [['a', a], ['b', b], ['c', c]] as const) {
            await addRunner(p, p);
            acct[p] = (await bank.open(user, { runnerId: ids[p], name: 'Main', opening: 100 })).accounts[0].id;
            await prisma.userPrefs.create({ data: { userId: p, timezone: 'UTC' } });
        }
        acct.lend = (await bank.open(a, { runnerId: ids.a, name: 'Lend', opening: 0 })).accounts.find((x) => x.name === 'Lend')!.id;
        await bank.adjust(admin, acct.lend, { amount: 1000, note: 'Test money' }, ids.a);
    });

    after(() => prisma.$disconnect());

    it("shows borrowers the accounts that lend, but not their own, and no more than what's in it", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms({ max: 5000 }));
        const pools = (await loans.forRunner(b, ids.b)).pools;
        assert.deepEqual(pools.map((p) => [p.name, p.max, p.available]), [['Lend', 5000, 1000]]);
        assert.deepEqual((await loans.forRunner(a, ids.a)).pools, []);
        await assert.rejects(loans.request(a, { runnerId: ids.a, accountId: acct.lend, amount: 100, note: '' }), /holds Lend/);
        await assert.rejects(loans.forRunner(b, ids.a), /No such runner/);
        await assert.rejects(loans.setPool(b, acct.lend, ids.a, terms()), /Forbidden/);
        await assert.rejects(loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 6000, note: '' }), /5,000eb at most/);
        // Stopping takes it off the list
        await loans.setPool(a, acct.lend, ids.a, null);
        assert.deepEqual((await loans.forRunner(b, ids.b)).pools, []);
    });

    it('goes through without asking under the limit when the money is there, and waits when it is not', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms({ autoMax: 300 }));
        assert.deepEqual(await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 200, note: 'Ammo' }), { status: 'active' });
        let loan = await only('b');
        assert.deepEqual([loan.status, loan.owed, loan.side], ['active', 200, 'borrower']);
        assert.equal(await balance(acct.lend), 800);
        assert.equal(await balance(acct.b), 300);
        // Nobody hears about what they did themselves
        assert.deepEqual(told.map((t) => t.users), [['a']]);
        // Over the limit: the lender is asked, and only one request at a time
        told = [];
        await loans.request(c, { runnerId: ids.c, accountId: acct.lend, amount: 500, note: '' });
        await assert.rejects(loans.request(c, { runnerId: ids.c, accountId: acct.lend, amount: 400, note: '' }), /already asked/);
        loan = await only('c');
        assert.deepEqual([loan.status, loan.turn], ['requested', 'lender']);
        assert.deepEqual(told.map((t) => [t.kind, t.users]), [['loans', ['a']]]);
        // Under the limit but not enough in it: it waits too
        await loans.setPool(a, acct.lend, ids.a, terms({ autoMax: 1000 }));
        await bank.adjust(admin, acct.lend, { amount: -700, note: 'Gone' }, ids.a);
        await prisma.loan.updateMany({ where: { borrowerId: ids.c }, data: { status: 'cancelled' } });
        await loans.request(c, { runnerId: ids.c, accountId: acct.lend, amount: 200, note: '' });
        assert.equal((await only('c')).status, 'requested');
        await assert.rejects(loans.approve(a, (await only('c')).id, ids.a), /Lend has 100eb/);
    });

    it("doesn't lend more than is in it when two approvals race", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 700, note: '' });
        await loans.request(c, { runnerId: ids.c, accountId: acct.lend, amount: 700, note: '' });
        const [lb, lc] = [await only('b'), await only('c')];
        const results = await Promise.allSettled([loans.approve(a, lb.id, ids.a), loans.approve(a, lc.id, ids.a)]);
        assert.deepEqual(results.map((r) => r.status).sort(), ['fulfilled', 'rejected']);
        assert.equal(await balance(acct.lend), 300);
        // Approving twice doesn't pay twice
        const done = results[0].status === 'fulfilled' ? lb : lc;
        await assert.rejects(loans.approve(a, done.id, ids.a), /active now/);
    });

    it('sends new terms for the borrower to take, each side only on its turn', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 800, note: '' });
        const { id } = await only('b');
        await assert.rejects(loans.approve(b, id, ids.b), /Only Lend's holders/);
        await assert.rejects(loans.accept(b, id, { runnerId: ids.b }), /requested now/);
        await loans.counter(a, id, { runnerId: ids.a, amount: 500, fee: 5, interest: 20, interestStyle: 'simple', termWeeks: 3, repayment: 'end', note: 'Half' });
        let loan = await only('b');
        assert.deepEqual([loan.status, loan.turn, loan.amount, loan.interest, loan.termWeeks, loan.repayment, loan.counterNote], ['countered', 'borrower', 500, 20, 3, 'end', 'Half']);
        await assert.rejects(loans.approve(a, id, ids.a), /countered now/);
        await assert.rejects(loans.accept(a, id, { runnerId: ids.a }), /Only b's player/);
        // The terms on their screen, not ones changed since
        const terms_ = { amount: 500, fee: 5, interest: 20, interestStyle: 'simple' as const, termWeeks: 3, repayment: 'end' as const };
        await assert.rejects(loans.accept(b, id, { runnerId: ids.b, terms: { ...terms_, interest: 10 } }), /just changed the terms/);
        await loans.accept(b, id, { runnerId: ids.b, terms: terms_ });
        loan = await only('b');
        // Its new fee is owed on top from the start
        assert.deepEqual([loan.status, loan.fee, loan.interestStyle, loan.owed, loan.dueDates.length], ['active', 5, 'simple', 525, 3]);
        assert.equal(await balance(acct.lend), 500);
        // The borrower saying no to terms declines; taking back their own request cancels
        await loans.request(c, { runnerId: ids.c, accountId: acct.lend, amount: 100, note: '' });
        await loans.decline(c, (await only('c')).id, ids.c);
        assert.equal((await only('c')).status, 'cancelled');
    });

    it("keeps the no-asking limit from borrowers, and won't offer or take more than the account holds", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms({ autoMax: 300 }));
        assert.equal('autoMax' in (await loans.forRunner(b, ids.b)).pools[0], false);
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 900, note: '' });
        const { id } = await only('b');
        await assert.rejects(loans.counter(a, id, { runnerId: ids.a, amount: 1200, fee: 0, interest: 5, interestStyle: 'compound', termWeeks: 3, repayment: 'weekly', note: '' }), /Lend has 1,000eb/);
        await loans.counter(a, id, { runnerId: ids.a, amount: 800, fee: 0, interest: 5, interestStyle: 'compound', termWeeks: 3, repayment: 'weekly', note: '' });
        // The account runs short before the borrower takes the terms: they don't see its balance, the lender hears
        await bank.adjust(admin, acct.lend, { amount: -500, note: 'Gone' }, ids.a);
        told = [];
        await assert.rejects(loans.accept(b, id, { runnerId: ids.b }), (err: Error) => /doesn't have that much/.test(err.message) && !/500eb/.test(err.message));
        assert.deepEqual(told.map((t) => [t.kind, t.users]), [['loans', ['a']]]);
        assert.equal((await only('b')).status, 'countered');
    });

    it('is paid back by hand, in parts, and closes when it is all paid; a closed account is paid to the lender', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 400, note: '' });
        const { id } = await only('b');
        await loans.approve(a, id, ids.a);
        await assert.rejects(loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 401 }), /owes 400eb/);
        await assert.rejects(loans.repay(a, id, { runnerId: ids.a, accountId: acct.a, amount: 10 }), /Only b's player/);
        await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 150 });
        assert.deepEqual([(await only('b')).owed, (await only('b')).repaid], [250, 150]);
        assert.equal(await balance(acct.lend), 750);
        // Closed since: it goes to the primary of the holder who approved it
        await bank.close(admin, acct.lend, ids.a);
        await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 250 });
        assert.equal((await only('b')).status, 'repaid');
        assert.equal(await balance(acct.a), 350);
        assert.equal(await balance(acct.b), 100);
    });

    it("won't take a payment with nowhere to go: the account closed and the lender doesn't bank", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 400, note: '' });
        const { id } = await only('b');
        await loans.approve(a, id, ids.a);
        await bank.close(admin, acct.lend, ids.a);
        await bank.close(admin, acct.a, ids.a);
        await assert.rejects(loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 100 }), /nowhere to pay it back to/);
        // Nothing moved
        assert.equal(await balance(acct.b), 500);
        assert.deepEqual([(await only('b')).owed, (await only('b')).status], [400, 'active']);
        // The lender can still let them off it
        await loans.forgive(a, id, ids.a);
        assert.equal((await only('b')).status, 'forgiven');
    });

        it('can be forgiven by the lender', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 400, note: '' });
        const { id } = await only('b');
        await loans.approve(a, id, ids.a);
        await assert.rejects(loans.forgive(b, id, ids.b), /Only Lend's holders/);
        await loans.forgive(a, id, ids.a);
        assert.deepEqual([(await only('b')).status, (await only('b')).owed], ['forgiven', 0]);
    });

    it('closing the account declines what is still being asked for', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 400, note: '' });
        await bank.close(admin, acct.lend, ids.a);
        assert.equal((await only('b')).status, 'declined');
        assert.deepEqual((await loans.forRunner(b, ids.b)).pools, []);
    });

    it("won't move money on from an account the lender doesn't hold any more", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 600, note: '' });
        const { id } = await only('b');
        await loans.approve(a, id, ids.a);
        const chat = await prisma.chat.create({ data: { kind: 'group' } });
        const m = await prisma.chatMessage.create({ data: { chatId: chat.id, runnerId: ids.b, sentBy: 'b', body: '' } });
        // It landed in an account that's c's now
        const { id: transferId } = await prisma.bankTransfer.create({ data: { fromRunnerId: ids.b, toRunnerId: ids.a, amount: 50, note: '', fromAccountId: acct.b, toAccountId: acct.c, chatMessageId: m.id, byUserId: 'b' } });
        await assert.rejects(loans.towards(a, id, { runnerId: ids.a, transferId }), /doesn't hold the account/);
        assert.deepEqual([await balance(acct.c), (await only('b')).owed, (await prisma.bankTransfer.findUniqueOrThrow({ where: { id: transferId } })).loanId], [100, 600, null]);
    });

    it('stops interest at the most the board can hold, and one loan failing leaves the rest running', async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        for (const who of ['b', 'c'] as const) {
            await loans.request(who === 'b' ? b : c, { runnerId: ids[who], accountId: acct.lend, amount: 100, note: '' });
            await loans.approve(a, (await only(who)).id, ids.a);
        }
        const [first, second] = [(await only('b')).id, (await only('c')).id];
        await prisma.loan.updateMany({ data: { interest: 100, interestStyle: 'compound' } });
        await prisma.loanEntry.create({ data: { loanId: first, kind: 'interest', amount: 1_999_999_000 } });
        await loans.run(Date.now() + 15 * 86_400_000);
        assert.equal((await only('b')).owed, MAX_OWED);
        assert.equal((await only('c')).owed, 400);
        // One whose week is in already can't be worked out: the other still is
        await prisma.loanEntry.create({ data: { loanId: second, kind: 'interest', amount: 1, period: 'w003' } });
        await prisma.loan.update({ where: { id: first }, data: { interestWeeks: 0 } });
        await loans.run(Date.now() + 22 * 86_400_000);
        assert.equal((await prisma.loan.findUniqueOrThrow({ where: { id: first } })).interestWeeks, 3);
    });

    it("lets the lender count money the borrower sent in a chat as a payment, once, moving it into the lending account", async () => {
        await loans.setPool(a, acct.lend, ids.a, terms());
        await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 600, note: '' });
        const { id } = await only('b');
        await loans.approve(a, id, ids.a);
        // b sends a 250eb in their chat: it lands in a's primary
        const sent = async (from: string, amount: number) => {
            const chat = await prisma.chat.create({ data: { kind: 'group' } });
            const m = await prisma.chatMessage.create({ data: { chatId: chat.id, runnerId: ids[from], sentBy: from, body: '' } });
            await bank.adjust(admin, acct[from], { amount: -amount, note: 'Sent' }, ids[from]);
            await bank.adjust(admin, acct.a, { amount, note: 'Got' }, ids.a);
            return (await prisma.bankTransfer.create({ data: { fromRunnerId: ids[from], toRunnerId: ids.a, amount, note: 'for you', fromAccountId: acct[from], toAccountId: acct.a, chatMessageId: m.id, byUserId: from } })).id;
        };
        const transferId = await sent('b', 250);
        assert.equal(await balance(acct.a), 350);
        await assert.rejects(loans.towards(c, id, { runnerId: ids.c, transferId }), /holders/);
        told = [];
        await loans.towards(a, id, { runnerId: ids.a, transferId });
        const loan = await only('b');
        assert.deepEqual([loan.owed, loan.status], [350, 'active']);
        assert.equal(await balance(acct.a), 100);
        assert.equal(await balance(acct.lend), 650);
        assert.equal((await prisma.bankTransfer.findUniqueOrThrow({ where: { id: transferId } })).loanId, id);
        assert.deepEqual(told.map((t) => t.users), [['b']]);
        await assert.rejects(loans.towards(a, id, { runnerId: ids.a, transferId }), /already/);
        // Only money from the borrower; and no more than is owed, the rest staying the lender's
        await assert.rejects(loans.towards(a, id, { runnerId: ids.a, transferId: await sent('c', 50) }), /isn't money b sent/);
        await bank.adjust(admin, acct.b, { amount: 500, note: 'Pay' }, ids.b);
        await loans.towards(a, id, { runnerId: ids.a, transferId: await sent('b', 500) });
        assert.deepEqual([(await only('b')).status, await balance(acct.a), await balance(acct.lend)], ['repaid', 300, 1000]);
    });

    describe('payment plans', () => {
        /** a sells b something from a's Main account: 1,000eb, 100 down, 10% a week over two weeks */
        const offer = (patch: Partial<PlanOfferInput> = {}) =>
            loans.offerPlan(a, { runnerId: ids.a, accountId: acct.a, buyerId: ids.b, amount: 1000, deposit: 100, fee: 0, interest: 10, interestStyle: 'compound', termWeeks: 2, repayment: 'weekly', onDelivery: false, note: 'Custom Malorian', ...patch });
        const plan = async () => (await loans.forRunner(admin, ids.b)).loans.find((l) => l.status !== 'cancelled' && l.status !== 'declined')!;

        it("moves only the deposit when the buyer agrees, then is owed and paid back like a loan, into the seller's account", async () => {
            await offer();
            let p = await plan();
            assert.deepEqual([p.kind, p.status, p.turn, p.owed, p.side], ['plan', 'offered', 'borrower', 0, 'borrower']);
            assert.equal(await balance(acct.a), 100);
            await assert.rejects(loans.acceptPlan(a, p.id, { runnerId: ids.a, accountId: acct.a }), /Only b's player/);
            await loans.acceptPlan(b, p.id, { runnerId: ids.b, accountId: acct.b });
            p = await plan();
            assert.deepEqual([p.status, p.owed, p.deposit, p.next?.amount], ['active', 900, 100, 450]);
            assert.equal(await balance(acct.b), 0);
            assert.equal(await balance(acct.a), 200);
            await bank.adjust(admin, acct.b, { amount: 500, note: 'Pay' }, ids.b);
            await loans.repay(b, p.id, { runnerId: ids.b, accountId: acct.b, amount: 450 });
            assert.equal(await balance(acct.a), 650);
            assert.equal((await plan()).owed, 450);
            // Interest is on what's left to pay, not the whole price
            // A week on, a week's interest
            await loans.run(Date.now() + 8 * 86_400_000);
            assert.equal((await plan()).owed, 495);
        });

        it('owes a week of interest from the start when the seller ticks it (sent as the fee)', async () => {
            await offer({ fee: 10 });
            const p = await plan();
            await loans.acceptPlan(b, p.id, { runnerId: ids.b, accountId: acct.b });
            assert.equal((await plan()).owed, 990);
        });

        it("can't be sold to a holder of the account, and is taken back or declined before it's agreed", async () => {
            await assert.rejects(loans.offerPlan(a, { runnerId: ids.a, accountId: acct.a, buyerId: ids.a, amount: 100, deposit: 0, fee: 0, interest: 0, interestStyle: 'compound', termWeeks: 1, repayment: 'end', onDelivery: false, note: 'x' }), /holds Main/);
            await assert.rejects(loans.offerPlan(b, { runnerId: ids.a, accountId: acct.a, buyerId: ids.b, amount: 100, deposit: 0, fee: 0, interest: 0, interestStyle: 'compound', termWeeks: 1, repayment: 'end', onDelivery: false, note: 'x' }), /Forbidden/);
            await offer();
            await loans.decline(a, (await plan()).id, ids.a);
            assert.equal((await loans.forRunner(admin, ids.b)).loans[0].status, 'cancelled');
            await offer();
            await loans.decline(b, (await plan()).id, ids.b);
            assert.deepEqual((await loans.forRunner(admin, ids.b)).loans.map((l) => l.status).sort(), ['cancelled', 'declined']);
            assert.equal(await balance(acct.b), 100);
        });

        it('starting on delivery: nothing owed, no interest or reminders until the seller delivers', async () => {
            await offer({ onDelivery: true });
            await loans.acceptPlan(b, (await plan()).id, { runnerId: ids.b, accountId: acct.b });
            let p = await plan();
            assert.deepEqual([p.status, p.owed, p.next, p.turn], ['building', 0, null, null]);
            told = [];
            await loans.run(Date.now() + 90 * 86_400_000);
            assert.deepEqual([(await plan()).entries.length, told.length], [0, 0]);
            await assert.rejects(loans.deliver(b, p.id, ids.b), /Only Main's holders/);
            await loans.deliver(a, p.id, ids.a);
            p = await plan();
            assert.deepEqual([p.status, p.owed, !!p.deliveredAt, !!p.startedAt], ['active', 900, true, true]);
            await assert.rejects(loans.callOff(b, p.id, { runnerId: ids.b, note: 'Changed my mind', refund: 0, accountId: null }), /delivered/);
        });

        it('called off before delivery by either side: nothing more owed, and the seller keeps or gives back the deposit', async () => {
            await offer({ onDelivery: true });
            let p = await plan();
            await loans.acceptPlan(b, p.id, { runnerId: ids.b, accountId: acct.b });
            await loans.callOff(b, p.id, { runnerId: ids.b, note: 'Found one cheaper', refund: 100, accountId: null });
            p = await plan();
            // The buyer can't give themselves the deposit back: the seller says
            assert.deepEqual([p.status, p.calledOffBy, p.callOffNote, p.depositRefunded, p.turn, p.owed], ['calledOff', 'borrower', 'Found one cheaper', null, 'lender', 0]);
            assert.equal(await balance(acct.b), 0);
            await assert.rejects(loans.refundDeposit(a, p.id, { runnerId: ids.a, amount: 150, accountId: null }), /was 100eb/);
            await loans.refundDeposit(a, p.id, { runnerId: ids.a, amount: 60, accountId: null });
            assert.deepEqual([await balance(acct.b), await balance(acct.a), (await plan()).depositRefunded, (await plan()).turn], [60, 140, 60, null]);
            await assert.rejects(loans.refundDeposit(a, p.id, { runnerId: ids.a, amount: 0, accountId: null }), /no deposit to decide/);

            // The seller calling it off says then; keeping it is the default
            await prisma.loan.deleteMany();
            await offer({ onDelivery: true, deposit: 50 });
            p = await plan();
            await loans.acceptPlan(b, p.id, { runnerId: ids.b, accountId: acct.b });
            await loans.callOff(a, p.id, { runnerId: ids.a, note: "Can't get the parts", refund: 0, accountId: null });
            p = await plan();
            assert.deepEqual([p.status, p.calledOffBy, p.depositRefunded, p.turn], ['calledOff', 'lender', 0, null]);
            assert.equal(await balance(acct.b), 10);
        });
    });

    describe('each week', () => {
        /** b borrows 1,000eb from Lend, started 10 January 2027 at 15:00 UTC */
        const borrow = async (patch: Partial<LoanPoolInput> = {}) => {
            await bank.adjust(admin, acct.lend, { amount: 1000, note: 'More' }, ids.a);
            await loans.setPool(a, acct.lend, ids.a, terms({ max: 2000, ...patch }));
            await loans.request(b, { runnerId: ids.b, accountId: acct.lend, amount: 1000, note: '' });
            const { id } = await only('b');
            await loans.approve(a, id, ids.a);
            await prisma.loan.update({ where: { id }, data: { startedAt: new Date(utc('2027-01-10T15:00:00')), interestWeeks: 0 } });
            told = [];
            return id;
        };

        it('adds interest each week at noon on the day it started, once, on what is owed, so it compounds', async () => {
            const id = await borrow();
            await loans.run(utc('2027-01-17T11:59:00'));
            assert.equal((await only('b')).owed, 1000);
            await loans.run(utc('2027-01-17T12:00:00'));
            await loans.run(utc('2027-01-17T12:05:00'));
            assert.equal((await only('b')).owed, 1100);
            await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 100 });
            await loans.run(utc('2027-01-24T12:00:00'));
            assert.equal((await only('b')).owed, 1100);
            assert.deepEqual((await only('b')).entries.map((e) => [e.kind, e.amount]), [['principal', 1000], ['interest', 100], ['repayment', -100], ['interest', 100]]);
        });

        it("charges the fee up front, so paying it back the next day still costs it, and it's due with the first payment", async () => {
            const id = await borrow({ fee: 10, interest: 10 });
            let loan = await only('b');
            assert.deepEqual([loan.owed, loan.next?.amount], [1100, 600]);
            assert.deepEqual(loan.entries.map((e) => [e.kind, e.amount]), [['principal', 1000], ['fee', 100]]);
            // Paying back the 1,000 the next day leaves the fee owed
            await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 1000 });
            loan = await only('b');
            assert.deepEqual([loan.status, loan.owed], ['active', 100]);
            await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 100 });
            loan = await only('b');
            assert.deepEqual([loan.status, loan.owed], ['repaid', 0]);
        });

        it('adds every week missed while the board was down', async () => {
            await borrow();
            await loans.run(utc('2027-01-31T12:00:00'));
            assert.equal((await only('b')).owed, 1331);
            assert.deepEqual((await prisma.loanEntry.findMany({ where: { kind: 'interest' }, orderBy: { period: 'asc' } })).map((e) => e.period), ['w001', 'w002', 'w003']);
        });

        it('compounds on everything owed, or (simple) adds a percent of what is left of the loan itself', async () => {
            await borrow({ fee: 10, interest: 10 });
            await loans.run(utc('2027-01-17T12:00:00'));
            await loans.run(utc('2027-01-24T12:00:00'));
            assert.equal((await only('b')).owed, 1331);
            await prisma.loan.updateMany({ data: { status: 'repaid' } });
            await prisma.loanPool.update({ where: { accountId: acct.lend }, data: { interestStyle: 'simple' } });
            const id = await borrow({ fee: 10, interest: 10, interestStyle: 'simple' });
            await loans.run(utc('2027-01-17T12:00:00'));
            await loans.run(utc('2027-01-24T12:00:00'));
            assert.equal((await only('b')).owed, 1300);
            // Payments clear the fee and interest first: with 700 paid, 600 is left, all of it the loan, so 60 a week
            await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 700 });
            await loans.run(utc('2027-01-31T12:00:00'));
            assert.equal((await only('b')).owed, 660);
        });

        it("adds none while the borrower isn't active, and runs on the borrower's clock", async () => {
            await borrow();
            await prisma.userPrefs.update({ where: { userId: 'b' }, data: { timezone: 'Asia/Tokyo' } });
            // It started on Monday 11 January in Tokyo, where noon is 03:00 UTC
            await loans.run(utc('2027-01-17T12:00:00'));
            assert.equal((await only('b')).owed, 1000);
            await loans.run(utc('2027-01-18T03:00:00'));
            assert.equal((await only('b')).owed, 1100);
            await prisma.runner.update({ where: { id: ids.b }, data: { status: 'retired' } });
            await loans.run(utc('2027-01-25T03:00:00'));
            assert.equal((await only('b')).owed, 1100);
        });

        it('reminds the day before and on the day, once each, and both sides hear when it is late', async () => {
            await borrow({ interest: 0 });
            const notes = () => told.map((t) => t.users.join());
            await loans.run(utc('2027-01-15T12:00:00'));
            assert.deepEqual(notes(), []);
            await loans.run(utc('2027-01-16T12:00:00'));
            await loans.run(utc('2027-01-16T18:00:00'));
            assert.deepEqual(notes(), ['b']);
            await loans.run(utc('2027-01-17T12:00:00'));
            assert.deepEqual(notes(), ['b', 'b']);
            assert.equal((await loans.forRunner(a, ids.a, utc('2027-01-18T12:00:00'))).loans[0].overdue, false);
            await loans.run(utc('2027-01-18T12:01:00'));
            await loans.run(utc('2027-01-19T12:00:00'));
            assert.deepEqual(notes(), ['b', 'b', 'b', 'a']);
            // Late in both views
            const now = utc('2027-01-19T12:00:00');
            assert.equal((await loans.forRunner(a, ids.a, now)).loans[0].overdue, true);
            assert.equal((await loans.forRunner(b, ids.b, now)).loans[0].overdue, true);
            // Paying it moves on to the next payment, and nothing more is said until the day before it
            await loans.repay(b, (await only('b')).id, { runnerId: ids.b, accountId: acct.b, amount: 500 });
            told = [];
            await loans.run(utc('2027-01-20T12:00:00'));
            assert.deepEqual(notes(), []);
            assert.equal((await loans.forRunner(b, ids.b, now)).loans[0].overdue, false);
            await loans.run(utc('2027-01-23T12:00:00'));
            assert.deepEqual(notes(), ['b']);
        });

        it('says nothing ahead when it is paid ahead', async () => {
            const id = await borrow({ interest: 0 });
            await loans.repay(b, id, { runnerId: ids.b, accountId: acct.b, amount: 1000 });
            told = [];
            await loans.run(utc('2027-01-17T12:00:00'));
            assert.deepEqual(told, []);
        });
    });
});
