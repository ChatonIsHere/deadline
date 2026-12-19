import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import type { LiveService } from '../live/live.service';
import type { EmojiService } from '../discord/emoji.service';
import type { NotifyService } from '../discord/notify.service';
import { previousPeriod } from '../shared/downtime';
import { cyberwareInstallInput, cyberwareRemoveInput, type Me } from '../shared/schemas';
import { DiscountsService } from '../settings/discounts.service';
import { DowntimeService } from './downtime.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
const admin = person('admin', true);

/** Mid-November in the default zone, and noon on 1 December there (PST is UTC-8). */
const NOV = new Date('2026-11-15T20:00:00Z').getTime();
const DEC = new Date('2026-12-01T20:00:00Z').getTime();
/** Noon on 1 January there: the first month start that asks for long term effects (about December). */
const JAN = new Date('2027-01-01T20:00:00Z').getTime();

let sent: { user: string; message: { embeds: { fields: { name: string; value: string }[] }[]; components: unknown[] } }[] = [];
const notify = {
    send: async (_kind: string, users: string[], message: never) => {
        for (const user of users) sent.push({ user, message });
        return users;
    },
    toAdmins: async (_kind: string, message: never) => {
        sent.push({ user: 'admins', message });
        return ['admins'];
    },
} as unknown as NotifyService;
const emoji = { get: () => '' } as unknown as EmojiService;

describe('DowntimeService', () => {
    let downtime: DowntimeService;
    let bank: BankService;
    let n = 0;

    const runner = (ownerId: string | null, data: object = {}) => {
        n++;
        return prisma.runner.create({ data: { ownerId, handle: `R${n}`, slug: `r${n}`, role: 'Solo', living: 'low-1', lifestyle: 'low', downtimeGrantedFor: '2026-11', ...data } });
    };
    const balance = async (id: string, now: number) => (await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id } }), now)).balance;

    beforeEach(async () => {
        await emptyDb();
        sent = [];
        bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank);
    });

    after(() => prisma.$disconnect());

    describe('month start', () => {
        it('pays once and pings what is due', async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await downtime.run(DEC);
            assert.equal(await balance(r.id, DEC), 17);
            assert.equal(sent.length, 1);
            assert.match(sent[0].message.embeds[0].fields[0].value, /\+17 DT.*1,300eb.*humanity 0/);
        });

        it('does nothing before noon on the 1st', async () => {
            const r = await runner('a');
            await downtime.run(new Date('2026-12-01T19:00:00Z').getTime());
            assert.equal(await balance(r.id, DEC), 0);
            assert.equal(sent.length, 0);
        });

        it('sends one message per player, with a part per character', async () => {
            await runner('a');
            await runner('a');
            await runner('b');
            await downtime.run(DEC);
            assert.deepEqual(sent.map((s) => [s.user, s.message.embeds[0].fields.length]).sort(), [['a', 2], ['b', 1]]);
        });

        it('goes by each player\'s own clock', async () => {
            await prisma.userPrefs.create({ data: { userId: 'b', timezone: 'Asia/Tokyo' } });
            const [la, tokyo] = [await runner('a'), await runner('b')];
            const earlier = new Date('2026-12-01T10:00:00Z').getTime();
            await downtime.run(earlier);
            assert.equal(await balance(tokyo.id, earlier), 17);
            assert.equal(await balance(la.id, earlier), 0);
        });

        it('leaves out NPCs, retired characters and anyone with nothing set', async () => {
            await runner(null);
            const gone = await runner('a', { status: 'retired' });
            const none = await runner('b', { living: null, lifestyle: null });
            await downtime.run(DEC);
            assert.equal(sent.length, 0);
            assert.equal(await balance(gone.id, DEC), 0);
            assert.equal(await balance(none.id, DEC), 0);
            // Coming back later doesn't pay for the months away
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: gone.id } })).downtimeGrantedFor, '2026-12');
        });

        it('starts over each month', async () => {
            const r = await runner('a');
            await prisma.downtimeEntry.create({ data: { runnerId: r.id, month: '2026-11', amount: 9, kind: 'admin' } });
            assert.equal(await balance(r.id, NOV), 9);
            await downtime.run(DEC);
            assert.equal(await balance(r.id, DEC), 17);
        });

        it('keeps earlier months to look back at, for their player and admins', async () => {
            const r = await runner('a');
            await prisma.downtimeEntry.create({ data: { runnerId: r.id, month: '2026-10', amount: 4, kind: 'admin', note: 'Bounty' } });
            await prisma.downtimeEntry.create({ data: { runnerId: r.id, month: '2026-11', amount: 9, kind: 'admin' } });
            await downtime.spend(a, r.id, { amount: 6, note: 'Cyberware repair' }, NOV);
            await downtime.run(DEC);
            const now = await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: r.id } }), DEC);
            assert.deepEqual(now.pastMonths, ['2026-11', '2026-10']);
            // The card's latest three, across months
            assert.deepEqual(
                now.recent.map((e) => [e.month, e.kind, e.amount]),
                [['2026-12', 'monthly', 17], ['2026-11', 'spend', -6], ['2026-11', 'admin', 9]],
            );

            const nov = await downtime.month(a, r.id, '2026-11');
            // What was left when it ended, which didn't carry over
            assert.equal(nov.balance, 3);
            assert.deepEqual(nov.entries.map((e) => [e.kind, e.amount, e.note]), [['spend', -6, 'Cyberware repair'], ['admin', 9, null]]);
            assert.equal(nov.start, null);
            const dec = await downtime.month(admin, r.id, '2026-12');
            assert.equal(dec.start?.dt, 17);
            assert.equal((await downtime.month(a, r.id, '2026-01')).entries.length, 0);
            await assert.rejects(downtime.month(person('b'), r.id, '2026-11'), /Forbidden/);
        });

        it("doesn't pay a month twice if the clock goes back", async () => {
            const r = await runner('a', { downtimeGrantedFor: '2026-12' });
            await downtime.run(DEC);
            assert.equal(await balance(r.id, DEC), 0);
        });
    });

    describe('gigs', () => {
        it('adds DT per gig and counts as having played', async () => {
            const r = await runner('a');
            const earned = await prisma.$transaction((tx) => downtime.forGig(tx, [r], 'Courier Run', NOV));
            assert.equal(earned.get(r.id), 7);
            assert.equal(await balance(r.id, NOV), 7);
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: r.id } })).lastGigMonth, '2026-11');
        });

        it('counts as played even with no DT to give', async () => {
            const r = await runner('a', { living: null, lifestyle: null });
            const earned = await prisma.$transaction((tx) => downtime.forGig(tx, [r], 'Courier Run', NOV));
            assert.equal(earned.size, 0);
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: r.id } })).lastGigMonth, '2026-11');
        });
    });

    describe('spending', () => {
        const paid = async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            return r;
        };

        it('takes it off the balance', async () => {
            const r = await paid();
            await downtime.spend(a, r.id, { amount: 5, note: 'Cyberware repair' }, DEC);
            assert.equal(await balance(r.id, DEC), 12);
        });

        it("can't go below nothing", async () => {
            const r = await paid();
            await assert.rejects(downtime.spend(a, r.id, { amount: 18, note: 'Too much' }, DEC), /17 DT/);
        });

        it('stays safe with two at once', async () => {
            const r = await paid();
            const results = await Promise.allSettled([1, 2].map(() => downtime.spend(a, r.id, { amount: 10, note: 'x' }, DEC)));
            assert.equal(results.filter((x) => x.status === 'fulfilled').length, 1);
            assert.equal(await balance(r.id, DEC), 7);
        });

        it('is for their player or an admin', async () => {
            const r = await paid();
            await assert.rejects(downtime.spend(person('b'), r.id, { amount: 1, note: 'x' }, DEC), /Forbidden/);
            await downtime.spend(admin, r.id, { amount: 1, note: 'x' }, DEC);
            assert.equal(await balance(r.id, DEC), 16);
        });

        it('only lets admins add DT', async () => {
            const r = await paid();
            await assert.rejects(downtime.add(a, r.id, { amount: 3, note: 'x' }, DEC), /Forbidden/);
            await downtime.add(admin, r.id, { amount: 3, note: 'Bounty' }, DEC);
            assert.equal(await balance(r.id, DEC), 20);
        });
    });

    describe('skipping', () => {
        const view = async (id: string) => downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id } }), DEC);

        it('zeroes the month when they had no game', async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            assert.equal((await view(r.id)).canSkip, true);
            await downtime.skip(a, r.id, undefined, DEC);
            const after = await view(r.id);
            assert.deepEqual([after.balance, after.canSkip, after.thisMonth], [0, false, { dt: 0, due: 0, humanity: 0, skipped: true, restore: null, moraleSaved: 0, first: false, found: null, bill: null }]);
        });

        it('is not offered after a month with a game', async () => {
            const r = await runner('a', { lastGigMonth: previousPeriod('2026-12') });
            await downtime.run(DEC);
            assert.equal((await view(r.id)).canSkip, false);
            await assert.rejects(downtime.skip(a, r.id, undefined, DEC), /nothing to skip/);
            assert.equal(sent[0].message.components.length, 1);
        });

        it('offers a button on the ping when it can be skipped', async () => {
            await runner('a');
            await downtime.run(DEC);
            assert.equal(sent[0].message.components.length, 2);
        });

        it('is refused once any has been spent', async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await downtime.spend(a, r.id, { amount: 1, note: 'x' }, DEC);
            assert.equal((await view(r.id)).canSkip, false);
            await assert.rejects(downtime.skip(a, r.id, undefined, DEC), /already spent/);
        });

        it('keeps gig DT from this month', async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await prisma.$transaction((tx) => downtime.forGig(tx, [r], 'Job', DEC));
            await downtime.skip(a, r.id, undefined, DEC);
            assert.equal((await view(r.id)).balance, 7);
        });

        it("won't take last month's button", async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await assert.rejects(downtime.skip(a, r.id, '2026-11', DEC), /month/);
        });

        it("won't skip someone else's", async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await assert.rejects(downtime.skip(person('b'), r.id, undefined, DEC), /Forbidden/);
        });
    });

    describe('humanity', () => {
        // The card's view, with the whole history in place of its latest three
        const hview = async (id: string) => ({ ...(await downtime.humanityView(await prisma.runner.findUniqueOrThrow({ where: { id } }), DEC)), entries: await downtime.humanityHistory(admin, id) });
        // Entries made in the same millisecond have no set order
        const kinds = (entries: { kind: string; amount: number; note: string | null }[]) => entries.map((e) => [e.kind, e.amount, e.note].join(' ')).sort();

        it('moves with where and how they live at the month start, never past the maximum', async () => {
            // High class place (+7) and Upper crust lifestyle (+2)
            const tracked = await runner('a', { living: 'high-3', lifestyle: 'upper', humanity: 40, humanityMax: 45 });
            const untracked = await runner('a', { living: 'high-3', lifestyle: 'upper' });
            await downtime.run(DEC);
            const v = await hview(tracked.id);
            assert.deepEqual([v.current, v.max, v.monthly, kinds(v.entries)], [45, 45, 9, ['monthly 5 Living and lifestyle (+9, kept to the maximum)']]);
            assert.equal((await hview(untracked.id)).current, null);
            const field = sent[0].message.embeds[0].fields.find((f) => f.name === tracked.handle)!;
            assert.match(field.value, /humanity \+9 \(now 45\/45\)/);
        });

        it('records a crew Morale Boost roll once, within its dice, and a skipped month undoes it', async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 50 });
            await downtime.run(DEC);
            await prisma.downtimeEntry.updateMany({ where: { runnerId: r.id, kind: 'monthly' }, data: { restoreDice: '1d6/2' } });
            assert.deepEqual((await hview(r.id)).restore, { dice: '1d6/2', max: 3 });
            await assert.rejects(downtime.restoreHumanity(a, r.id, 4, DEC), /can't come to 4/);
            await downtime.restoreHumanity(a, r.id, 2, DEC);
            await assert.rejects(downtime.restoreHumanity(a, r.id, 1, DEC), /already recorded/);
            let v = await hview(r.id);
            assert.deepEqual([v.current, v.restore, v.restored], [32, null, 2]);
            await downtime.skip(a, r.id, undefined, DEC);
            v = await hview(r.id);
            assert.deepEqual([v.current, v.entries.length], [30, 0]);
        });

        it("applies this month's living change once for a runner tracked after the month started", async () => {
            const r = await runner('a', { living: 'middle-2', lifestyle: 'high' });
            await downtime.run(DEC);
            await assert.rejects(downtime.applyMonthHumanity(a, r.id, DEC), /Set their Humanity first/);
            await downtime.setHumanity(a, r.id, { current: 40, base: 42 }, DEC);
            // Middle class place (+3) and High class lifestyle (+1), kept to the maximum
            assert.equal((await hview(r.id)).pending, 4);
            await downtime.applyMonthHumanity(a, r.id, DEC);
            await assert.rejects(downtime.applyMonthHumanity(a, r.id, DEC), /already applied/);
            const v = await hview(r.id);
            assert.deepEqual([v.current, v.pending], [42, null]);
            assert.ok(kinds(v.entries).includes('monthly 2 Living and lifestyle (+4, kept to the maximum)'));
        });

        it("leaves this month's living change out when told it's already counted, once", async () => {
            const r = await runner('a', { living: 'middle-2', lifestyle: 'high' });
            await downtime.run(DEC);
            await downtime.setHumanity(a, r.id, { current: 40, base: 50 }, DEC);
            await assert.rejects(downtime.dismissMonthHumanity(person('b'), r.id, DEC));
            await downtime.dismissMonthHumanity(a, r.id, DEC);
            await assert.rejects(downtime.applyMonthHumanity(a, r.id, DEC), /already applied or left out/);
            await assert.rejects(downtime.dismissMonthHumanity(a, r.id, DEC), /already applied or left out/);
            const v = await hview(r.id);
            assert.deepEqual([v.current, v.pending], [40, null]);
            assert.ok(kinds(v.entries).includes('monthly 0 Living and lifestyle (+4) left out: already counted'));
        });

        it('records incidents from the table: their dice checked, Loss off, Gain up to the maximum, partying once a week', async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 40 });
            await assert.rejects(downtime.recordIncident(a, r.id, { effect: 'first-kill', amount: 1 }, DEC), /2d6 can't come to 1/);
            await assert.rejects(downtime.recordIncident(person('b'), r.id, { effect: 'first-kill', amount: 7 }, DEC));
            await downtime.recordIncident(a, r.id, { effect: 'first-kill', amount: 7 }, DEC);
            await downtime.recordIncident(a, r.id, { effect: 'life-event', amount: 18, note: 'married Juno' }, DEC);
            await downtime.recordIncident(a, r.id, { effect: 'party', amount: 6 }, DEC);
            await assert.rejects(downtime.recordIncident(a, r.id, { effect: 'party', amount: 6 }, DEC + 6 * 86_400_000), /once a week/);
            await downtime.recordIncident(a, r.id, { effect: 'party', amount: 6 }, DEC + 8 * 86_400_000);
            const v = await hview(r.id);
            assert.deepEqual(
                [v.current, kinds(v.entries)],
                [
                    40,
                    [
                        'incident -7 Killing for the first time: rolled 7 on 2d6',
                        'incident 0 A day partying with up to ten friends: rolled 6 on 2d6',
                        'incident 0 A day partying with up to ten friends: rolled 6 on 2d6',
                        'incident 17 A major life-affirming event (married Juno): rolled 18 on 3d6',
                    ],
                ],
            );
        });

        it('ticks the long term effects it can tell: where and how they lived, a bill unpaid past the week, a month without activities', async () => {
            const kibble = await runner('a', { humanity: 30, humanityMax: 40, living: 'coffin', lifestyle: 'squalid', role: 'Exec', downtimeGrantedFor: '2026-12' });
            const posh = await runner('a', { humanity: 30, humanityMax: 40, living: 'high-3', lifestyle: 'high', downtimeGrantedFor: '2026-12' });
            await bank.open(a, { runnerId: kibble.id, name: 'Main', opening: 0 });
            // December's bill, owed since its start and never paid; a December activity for the other
            await prisma.downtimeEntry.create({ data: { runnerId: kibble.id, month: '2026-12', amount: 1, kind: 'monthly', rent: 600, billed: true, createdAt: new Date(DEC) } });
            await prisma.downtimeEntry.create({ data: { runnerId: posh.id, month: '2026-12', amount: 9, kind: 'monthly', createdAt: new Date(DEC) } });
            await prisma.downtimeEntry.create({ data: { runnerId: posh.id, month: '2026-12', amount: -2, kind: 'spend', note: 'Therapy' } });
            await downtime.run(JAN);
            const due = Object.fromEntries((await downtime.humanityDue('a', JAN)).map((d) => [d.id, d.suggested]));
            assert.deepEqual(due[kibble.id], ['kibble', 'city-prepak', 'cube-hotel', 'corp', 'starvation', 'week-off']);
            assert.deepEqual(due[posh.id], ['fresh-food', 'conapt']);
            assert.deepEqual((await downtime.humanityView(await prisma.runner.findUniqueOrThrow({ where: { id: posh.id } }), JAN)).effectsSuggested, ['fresh-food', 'conapt']);
        });

        it("asks for the month just gone's long term effects once the next has started, until they're done, at the maximum too", async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 40, downtimeGrantedFor: '2026-12' });
            const maxed = await runner('a', { humanity: 40, humanityMax: 40, downtimeGrantedFor: '2026-12' });
            const fresh = await runner('a', { humanity: 20, humanityMax: 40, downtimeGrantedFor: null, living: 'coffin' });
            assert.deepEqual(await downtime.humanityDue('a', DEC), []);
            await assert.rejects(downtime.recordEnvironment(a, r.id, { effects: [] }, DEC), /No long term effects/);
            await downtime.run(JAN);
            const jview = async (id: string) => downtime.humanityView(await prisma.runner.findUniqueOrThrow({ where: { id } }), JAN);
            assert.deepEqual((await downtime.humanityDue('a', JAN)).map((d) => [d.id, d.current, d.max, d.month, d.about]), [[r.id, 30, 40, '2027-01', '2026-12'], [maxed.id, 40, 40, '2027-01', '2026-12']]);
            assert.equal((await jview(r.id)).effectsDue, '2026-12');
            assert.equal((await jview(fresh.id)).effectsDue, null);
            // Kibble (1d6) and wounded (2d6): 3d6 of Loss
            await assert.rejects(downtime.recordEnvironment(a, r.id, { effects: ['kibble', 'wounded'], loss: 2 }, JAN), /3d6 of Loss can't come to 2/);
            // Four Gain with two Loss: the good life (3d6) counts too
            await downtime.recordEnvironment(a, r.id, { effects: ['friend-time', 'family-time', 'week-off', 'fresh-food', 'kibble', 'corp'], loss: 5, gain: 20 }, JAN);
            await assert.rejects(downtime.recordEnvironment(a, r.id, { effects: [] }, JAN), /already recorded/);
            const v = await jview(r.id);
            const history = await downtime.humanityHistory(admin, r.id);
            assert.deepEqual([v.current, v.effectsDue, kinds(history)], [40, null, ['environment 10 Long term effects, December: rolled 5 Loss on 2d6 and 20 Gain on 8d6 (the good life included)']]);
            assert.deepEqual((await downtime.humanityDue('a', JAN)).map((d) => d.id), [maxed.id]);
            // A skipped month takes them back off, and doesn't ask again
            await downtime.skip(a, r.id, undefined, JAN);
            assert.deepEqual([(await jview(r.id)).current, (await downtime.humanityDue('a', JAN)).map((d) => d.id)], [30, [maxed.id]]);
        });

        it("doesn't ask about months before the board did: December's start is about November", async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 40 });
            await downtime.run(DEC);
            assert.deepEqual([await downtime.humanityDue('a', DEC), (await hview(r.id)).effectsDue], [[], null]);
        });

        it('records a month with no long term effects as done', async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 40, downtimeGrantedFor: '2026-12' });
            await downtime.run(JAN);
            await downtime.recordEnvironment(a, r.id, { effects: [] }, JAN);
            const v = await downtime.humanityView(await prisma.runner.findUniqueOrThrow({ where: { id: r.id } }), JAN);
            assert.deepEqual([v.current, v.effectsDue, kinds(await downtime.humanityHistory(admin, r.id))], [30, null, ['environment 0 Long term effects, December: none']]);
        });

        it('is set and changed by their player or an admin, kept within 0 and the maximum', async () => {
            const r = await runner('a');
            await assert.rejects(downtime.changeHumanity(a, r.id, { amount: -5, note: 'Cyberarm' }, DEC), /Set their Humanity first/);
            await assert.rejects(downtime.setHumanity(person('b'), r.id, { current: 40, base: 50 }, DEC));
            await downtime.setHumanity(a, r.id, { current: 40, base: 50 }, DEC);
            await downtime.changeHumanity(a, r.id, { amount: -45, note: 'Full borg' }, DEC);
            await downtime.changeHumanity(admin, r.id, { amount: 70, note: 'Therapy' }, DEC);
            const v = await hview(r.id);
            assert.deepEqual([v.current, kinds(v.entries)], [50, ['change -40 Full borg', 'change 50 Therapy', 'set 0 Set to 40 of 50 (original 50)']]);
            // The card has the latest three, and says when there are more in the history
            const card = () => prisma.runner.findUniqueOrThrow({ where: { id: r.id } }).then((row) => downtime.humanityView(row, DEC));
            assert.deepEqual([(await card()).entries.length, (await card()).more], [3, false]);
            await downtime.changeHumanity(a, r.id, { amount: -1, note: 'Bad night' }, DEC);
            assert.deepEqual([(await card()).entries.length, (await card()).more, (await hview(r.id)).entries.length], [3, true, 4]);
            await assert.rejects(downtime.humanityHistory(person('b'), r.id));
        });

        it('counts cyberware, 2 off the maximum a piece: Humanity Loss off Humanity going in, the maximum back coming out', async () => {
            const r = await runner('a');
            await assert.rejects(downtime.installCyberware(a, r.id, { humanityLoss: 7, note: '', borg: false }, DEC), /Set their Humanity first/);
            // Chrome they already had: counted when it's set
            await downtime.setHumanity(a, r.id, { current: 50, base: 60, cyberware: 2 }, DEC);
            await assert.rejects(downtime.setHumanity(a, r.id, { current: 58, base: 60 }, DEC), /above its maximum \(56\)/);
            await downtime.installCyberware(a, r.id, { humanityLoss: 7, note: 'Mantis Blades', borg: false }, DEC);
            let v = await hview(r.id);
            assert.deepEqual([v.current, v.max, v.base, v.cyberware], [43, 54, 60, 3]);
            assert.ok(kinds(v.entries).includes('change -7 Mantis Blades: 7 Humanity Loss'));
            await downtime.removeCyberware(a, r.id, { note: '', borg: false }, DEC);
            v = await hview(r.id);
            assert.deepEqual([v.current, v.max, v.cyberware], [43, 56, 2]);
            // The card's +: a piece, no Humanity Loss (that's recorded on its own)
            await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({}), DEC);
            v = await hview(r.id);
            assert.deepEqual([v.current, v.max, v.cyberware], [43, 54, 3]);
            // Pieces going in and out aren't history: only the Humanity Loss and the setting
            assert.deepEqual(kinds(v.entries), ['change -7 Mantis Blades: 7 Humanity Loss', 'set 0 Set to 50 of 56 (original 60, less 2 pieces of cyberware)']);
            await downtime.removeCyberware(a, r.id, { note: '', borg: false }, DEC);
            // Fewer pieces on a correction can't leave Humanity above the maximum; more pull the maximum down
            await assert.rejects(downtime.setHumanity(a, r.id, { current: 55, base: 60, cyberware: 3 }, DEC), /above its maximum \(54\)/);
            await downtime.setHumanity(a, r.id, { current: 43, base: 60, cyberware: 0 }, DEC);
            await assert.rejects(downtime.removeCyberware(a, r.id, { note: '', borg: false }, DEC), /No cyberware/);
            await assert.rejects(downtime.installCyberware(person('b'), r.id, { humanityLoss: 1, note: '', borg: false }, DEC));
        });

        it('counts borgware once it is on, 4 off the maximum a piece, and turning it off clears it', async () => {
            const r = await runner('a');
            await downtime.setHumanity(a, r.id, { current: 40, base: 60, cyberware: 2 }, DEC);
            await assert.rejects(downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ borg: true }), DEC), /Turn borgware on/);
            // First set up with it on: 60 less 2 × 2 and 3 × 4
            await downtime.setHumanity(a, r.id, { current: 40, base: 60, cyberware: 2, borgwareOn: true, borgware: 3 }, DEC);
            let v = await hview(r.id);
            assert.deepEqual([v.max, v.cyberware, v.borgware, v.borgwareOn], [44, 2, 3, true]);
            assert.ok(kinds(v.entries).includes('set 0 Set to 40 of 44 (original 60, less 2 pieces of cyberware and 3 pieces of borgware)'));
            // A piece in pulls the maximum down by 4, and Humanity with it if it was above
            await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ borg: true }), DEC);
            v = await hview(r.id);
            assert.deepEqual([v.current, v.max, v.borgware], [40, 40, 4]);
            await downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({ borg: true }), DEC);
            assert.deepEqual([(await hview(r.id)).max, (await hview(r.id)).borgware, (await hview(r.id)).cyberware], [44, 3, 2]);
            // Off: the count goes and the maximum comes back
            await downtime.setHumanity(a, r.id, { current: 40, base: 60, borgwareOn: false }, DEC);
            v = await hview(r.id);
            assert.deepEqual([v.max, v.borgware, v.borgwareOn], [56, 0, false]);
            await assert.rejects(downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({ borg: true }), DEC), /No borgware/);
        });

        it('takes the loss to chrome as set by hand, moved by a piece in or out, until counted again', async () => {
            const r = await runner('a');
            // 5 pieces would be 10 off; cheap chrome takes 3 in all
            await downtime.setHumanity(a, r.id, { current: 50, base: 60, cyberware: 5, chromeLoss: 3 }, DEC);
            let v = await hview(r.id);
            assert.deepEqual([v.max, v.cyberware, v.chromeLoss], [57, 5, 3]);
            assert.ok(kinds(v.entries).includes('set 0 Set to 50 of 57 (original 60, less 3 for chrome, set by hand)'));
            // A piece in or out still moves it by 2, never below 0
            await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({}), DEC);
            v = await hview(r.id);
            assert.deepEqual([v.max, v.cyberware, v.chromeLoss], [55, 6, 5]);
            await downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({}), DEC);
            await downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({}), DEC);
            await downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({}), DEC);
            v = await hview(r.id);
            assert.deepEqual([v.max, v.cyberware, v.chromeLoss], [60, 3, 0]);
            // Left out of a later edit, it stays; more than the original Humanity is refused
            await downtime.setHumanity(a, r.id, { current: 50, base: 60 }, DEC);
            assert.equal((await hview(r.id)).chromeLoss, 0);
            await assert.rejects(downtime.setHumanity(a, r.id, { current: 0, base: 60, chromeLoss: 61 }, DEC), /more than 60 Humanity/);
            // Null: counted from the pieces again
            await downtime.setHumanity(a, r.id, { current: 50, base: 60, chromeLoss: null }, DEC);
            v = await hview(r.id);
            assert.deepEqual([v.max, v.chromeLoss], [54, null]);
        });

        it('takes no more chrome than the maximum has room for', async () => {
            const r = await runner('a');
            await assert.rejects(downtime.setHumanity(a, r.id, { current: 0, base: 10, cyberware: 6 }, DEC), /more than 10 Humanity/);
            // 10 less 2 × 3 and 4 × 1: nothing left, so no piece of either goes in
            await downtime.setHumanity(a, r.id, { current: 0, base: 10, cyberware: 3, borgwareOn: true, borgware: 1 }, DEC);
            await assert.rejects(downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({}), DEC), /no room/);
            await assert.rejects(downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ borg: true }), DEC), /no room/);
            // 2 left: a piece of cyberware fits, borgware doesn't
            await downtime.removeCyberware(a, r.id, cyberwareRemoveInput.parse({}), DEC);
            await assert.rejects(downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ borg: true }), DEC), /no room/);
            await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({}), DEC);
            assert.deepEqual([(await hview(r.id)).max, (await hview(r.id)).cyberware], [0, 3]);
        });
    });

    describe('living costs from the bank', () => {
        // The usual runner: Low class for one (1,000eb) and a Low class lifestyle (300eb)
        // Only a runner's first account opens with money: later ones get theirs from an admin
        const account = async (runnerId: string, opening: number, name = 'Main') => {
            const first = !(await bank.banks(runnerId));
            const id = (await bank.open(a, { runnerId, name, opening: first ? opening : 0 })).accounts.find((x) => x.name === name)!.id;
            if (!first && opening) await bank.adjust(admin, id, { amount: opening, note: 'Test money' }, runnerId);
            return id;
        };
        const owed = async (runnerId: string) => (await bank.forRunner(a, runnerId)).owed;
        const view = async (runnerId: string) => downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } }), DEC);
        const field = (handle: string) => sent[0].message.embeds[0].fields.find((f) => f.name === handle)!.value;

        it('come out of the primary account at the month start, once, and the ping says so', async () => {
            const r = await runner('a');
            const main = await account(r.id, 2000);
            await downtime.run(DEC);
            await downtime.run(DEC);
            assert.equal(await bank.balance(main), 700);
            assert.deepEqual(await owed(r.id), []);
            assert.match(field(r.handle), /1,300eb due \(paid from Main\)/);
            assert.deepEqual((await view(r.id)).thisMonth?.bill, { paidFrom: 'Main' });
        });

        it('are owed when the primary account is short, until paid from any of their accounts, once', async () => {
            const r = await runner('a');
            const main = await account(r.id, 100);
            const stash = await account(r.id, 5000, 'Stash');
            await downtime.run(DEC);
            assert.equal(await bank.balance(main), 100);
            assert.deepEqual((await owed(r.id)).map(({ month, amount }) => ({ month, amount })), [{ month: '2026-12', amount: 1300 }]);
            assert.match(field(r.handle), /Not enough in Main/);
            assert.deepEqual((await view(r.id)).owed.map(({ month, amount }) => ({ month, amount })), [{ month: '2026-12', amount: 1300 }]);

            await assert.rejects(downtime.payBill(a, r.id, { month: '2026-12', accountId: main }, DEC), /Main has 100eb/);
            await assert.rejects(downtime.payBill(person('b'), r.id, { month: '2026-12', accountId: stash }, DEC), /Forbidden/);
            await assert.rejects(downtime.payBill(a, r.id, { month: '2026-11', accountId: stash }, DEC), /Nothing to pay/);
            await downtime.payBill(a, r.id, { month: '2026-12', accountId: stash }, DEC);
            assert.equal(await bank.balance(stash), 3700);
            assert.deepEqual(await owed(r.id), []);
            assert.deepEqual((await view(r.id)).thisMonth?.bill, { paidFrom: 'Stash' });
            await assert.rejects(downtime.payBill(a, r.id, { month: '2026-12', accountId: stash }, DEC), /paid already/);
        });

        it('come out of the account picked for bills instead, and the primary when that is short', async () => {
            const r = await runner('a');
            const main = await account(r.id, 5000);
            const rent = await account(r.id, 1000, 'Rent');
            const stash = await account(r.id, 9000, 'Stash');
            await bank.setBills(a, rent, r.id, true);
            assert.deepEqual((await bank.forRunner(a, r.id)).accounts.map((x) => [x.name, x.bills]), [['Main', false], ['Rent', true], ['Stash', false]]);
            await downtime.run(DEC);
            // Rent is short by 300: the whole bill comes out of the primary instead, never the others
            assert.deepEqual([await bank.balance(main), await bank.balance(rent), await bank.balance(stash)], [3700, 1000, 9000]);
            assert.match(field(r.handle), /paid from Main/);
            assert.deepEqual(await owed(r.id), []);
            assert.deepEqual((await view(r.id)).thisMonth?.bill, { paidFrom: 'Main' });

            // Picking another moves it; turning it off leaves the primary paying
            const other = await account(r.id, 0, 'Other');
            await bank.setBills(a, other, r.id, true);
            assert.deepEqual((await bank.forRunner(a, r.id)).accounts.filter((x) => x.bills).map((x) => x.name), ['Other']);
            await bank.setBills(a, other, r.id, false);
            assert.deepEqual((await bank.forRunner(a, r.id)).accounts.filter((x) => x.bills), []);
        });

        it('are owed when neither the bills account nor the primary covers them, and nothing is split between them', async () => {
            const r = await runner('a');
            const main = await account(r.id, 1000);
            const rent = await account(r.id, 1000, 'Rent');
            await bank.setBills(a, rent, r.id, true);
            await downtime.run(DEC);
            assert.deepEqual([await bank.balance(main), await bank.balance(rent)], [1000, 1000]);
            assert.match(field(r.handle), /Not enough in Rent or Main/);
            assert.deepEqual((await owed(r.id)).map(({ month, amount }) => ({ month, amount })), [{ month: '2026-12', amount: 1300 }]);
            // The admins hear about it, with a link to the runner's bank page
            const told = JSON.stringify(sent.filter((s) => s.user === 'admins').map((s) => s.message));
            assert.ok(told.includes(`Runner: ${r.handle}`) && told.includes('1,300eb for December. Not enough in Rent or Main.'), told);
            assert.ok(told.includes(`/runners/${r.slug}/bank`), told);
        });

        it("set the bills account's goal to a month of them, following where and how the runner lives", async () => {
            const r = await runner('a');
            await account(r.id, 0);
            const rent = await account(r.id, 0, 'Rent');
            await bank.setGoal(a, rent, r.id, 5000);
            const goal = async () => (await bank.forRunner(a, r.id)).accounts.find((x) => x.id === rent)!;
            assert.deepEqual([(await goal()).goal, (await goal()).goalFrom], [5000, 'own']);
            await bank.setBills(a, rent, r.id, true);
            assert.deepEqual([(await goal()).goal, (await goal()).goalFrom], [1300, 'bills']);
            // Moving somewhere cheaper moves it
            await prisma.runner.update({ where: { id: r.id }, data: { lifestyle: 'squalid' } });
            assert.equal((await goal()).goal, 1000 + 100);
            // Its own goal comes back when it stops paying them
            await bank.setBills(a, rent, r.id, false);
            assert.deepEqual([(await goal()).goal, (await goal()).goalFrom], [5000, 'own']);
        });

        it("take the admins' discounts off: a player's own over their crews', over everyone's", async () => {
            const discounts = new DiscountsService(prisma);
            await discounts.onModuleInit();
            downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank, discounts);
            const [mine, crewed, plain] = [await runner('a'), await runner('b'), await runner('c')];
            const crew = await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'b', ranks: ['Boss'], members: { create: { runnerId: crewed.id, rank: 'Boss' } } } });
            await discounts.set(admin, { target: { kind: 'everyone' }, discount: { rent: 10, lifestyle: 10 } });
            await discounts.set(admin, { target: { kind: 'crew', id: crew.id }, discount: { rent: 50, lifestyle: 0 } });
            await discounts.set(admin, { target: { kind: 'player', id: 'a' }, discount: { rent: 0, lifestyle: 100 } });
            await assert.rejects(discounts.set(a, { target: { kind: 'everyone' }, discount: null }), /Forbidden/);
            await downtime.run(DEC);
            const due = async (id: string) => (await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id } }), DEC)).thisMonth?.due;
            // Rent 1,000 and lifestyle 300 each
            assert.deepEqual([await due(mine.id), await due(crewed.id), await due(plain.id)], [1000, 800, 1170]);
            const v = await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: crewed.id } }), DEC);
            assert.deepEqual([v.discount, v.totals.due], [{ rent: 50, lifestyle: 0 }, 800]);
            // Taking the player's off: everyone's applies again
            await discounts.set(admin, { target: { kind: 'player', id: 'a' }, discount: null });
            assert.deepEqual(discounts.forRunner('a', []), { rent: 10, lifestyle: 10 });
        });

        it('come back when the month is skipped, and a skipped month owes nothing', async () => {
            const paid = await runner('a');
            const short = await runner('a');
            const main = await account(paid.id, 2000);
            await account(short.id, 0);
            await downtime.run(DEC);
            assert.match(field(paid.handle), /skip this one and get the money back/);
            await downtime.skip(a, paid.id, undefined, DEC);
            await downtime.skip(a, short.id, undefined, DEC);
            assert.equal(await bank.balance(main), 2000);
            assert.deepEqual(await owed(short.id), []);
            assert.equal((await view(paid.id)).thisMonth?.bill, null);
        });

        it('leave runners who do not bank, or opened an account after their month started, as they were', async () => {
            const none = await runner('a');
            const late = await runner('a');
            await downtime.run(DEC);
            const main = await account(late.id, 5000);
            assert.equal(await bank.balance(main), 5000);
            assert.deepEqual(await owed(late.id), []);
            assert.doesNotMatch(sent[0].message.embeds[0].fields.map((f) => f.value).join('\n'), /paid from|Not enough/);
            const v = await view(none.id);
            assert.equal(v.thisMonth?.bill, null);
            assert.deepEqual(v.owed, []);
        });

        it('are nothing when nothing is due', async () => {
            const r = await runner('a', { living: 'homeless-streets', lifestyle: null });
            const main = await account(r.id, 50);
            await downtime.run(DEC);
            assert.equal(await bank.balance(main), 50);
            assert.equal((await view(r.id)).thisMonth?.bill, null);
        });
    });

    describe('found resources', () => {
        const JAN = new Date('2027-01-01T20:00:00Z').getTime();
        const start = async (id: string, month: string) => prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: id, month, kind: 'monthly' } });
        const account = async (runnerId: string, opening: number, name = 'Main') => {
            const first = !(await bank.banks(runnerId));
            return (await bank.open(a, { runnerId, name, opening: first ? opening : 0 })).accounts.find((x) => x.name === name)!.id;
        };

        it("give the found lifestyle's DT and Humanity at the next month start for no lifestyle cost, then go", async () => {
            const r = await runner('a', { humanity: 40, humanityMax: 50 });
            await assert.rejects(downtime.setFound(a, r.id, 'palace'), /No such lifestyle/);
            await assert.rejects(downtime.setFound(person('b'), r.id, 'high'), /Forbidden/);
            await downtime.setFound(a, r.id, 'high');
            assert.equal((await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: r.id } }), NOV)).found, 'high');
            await downtime.run(DEC);
            // Low class, 1 occupant (14 DT) with High class (9 DT, +1 Humanity): only the rent is due
            const dec = await start(r.id, '2026-12');
            assert.deepEqual([dec.amount, dec.rent, dec.humanity, dec.found], [23, 1000, 1, 'high']);
            assert.match(sent[0].message.embeds[0].fields[0].value, /Found resources: High class, no lifestyle cost/);
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: r.id } })).foundLifestyle, null);
            // Gigs that month earn DT at it too: 5 + 4
            const earned = await prisma.$transaction((tx) => downtime.forGig(tx, [r], 'Job', DEC));
            assert.equal(earned.get(r.id), 9);
            // Then it's back to their own
            await downtime.run(JAN);
            const jan = await start(r.id, '2027-01');
            assert.deepEqual([jan.amount, jan.rent, jan.found], [17, 1300, null]);
        });

        it('count only if still set when the month starts', async () => {
            const r = await runner('a');
            await downtime.setFound(a, r.id, 'upper');
            await downtime.setFound(a, r.id, null);
            await downtime.run(DEC);
            const dec = await start(r.id, '2026-12');
            assert.deepEqual([dec.amount, dec.rent, dec.found], [17, 1300, null]);
        });

        it('come back for next month when the month is skipped', async () => {
            const r = await runner('a');
            await downtime.setFound(a, r.id, 'middle');
            await downtime.run(DEC);
            await downtime.skip(a, r.id, undefined, DEC);
            assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: r.id } })).foundLifestyle, 'middle');
            assert.equal((await start(r.id, '2026-12')).found, null);
        });

        it("take the lifestyle off the bills account's goal while they're waiting", async () => {
            const r = await runner('a');
            await account(r.id, 0);
            const rent = await account(r.id, 0, 'Rent');
            await bank.setBills(a, rent, r.id, true);
            const goal = async () => (await bank.forRunner(a, r.id)).accounts.find((x) => x.id === rent)!.goal;
            assert.equal(await goal(), 1300);
            await downtime.setFound(a, r.id, 'high');
            assert.equal(await goal(), 1000);
        });
    });

    describe('Roll with Quinn', () => {
        // Quinn as a fake: hands out the next faces given, and remembers what it was asked
        let faces: number[][] = [];
        let asked: { userId: string; dice: string; description: string }[] = [];
        let down = false;
        const quinn = {
            roll: async (userId: string, dice: string, description: string) => {
                if (down) throw new Error("Quinn couldn't roll just now");
                asked.push({ userId, dice, description });
                const f = faces.shift() ?? [3];
                return { dice, total: f.reduce((x, y) => x + y, 0), result: `[${f.join(', ')}]`, faces: f, posted: true };
            },
        };
        const humanityOf = async (id: string) => (await prisma.runner.findUniqueOrThrow({ where: { id } })).humanity;
        const hustle = () =>
            prisma.downtimeActivity.create({
                data: { name: 'Hustle', dt: 7, note: 'Hustle (Solo)', role: 'Solo', bandLow: 'Roll 1d6: 1: 100eb, 2: 200eb, 3: 200eb, 4: 100eb, 5: 0eb, 6: 1,100eb', dice: '1d6', rollUse: 'pay' },
            });
        const therapy = () => prisma.downtimeActivity.create({ data: { name: 'Therapy', dt: 7, note: 'Therapy', dice: '2d6', rollUse: 'humanity' } });
        const latest = async (runnerId: string) => (await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } }), DEC)).recent[0];

        beforeEach(() => {
            faces = [];
            asked = [];
            down = false;
            downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank, undefined, quinn);
        });

        it("rolls an incident's dice and the month's long term effects, once, and lets the month go again if Quinn can't roll", async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 40, downtimeGrantedFor: '2026-12' });
            faces = [[4, 5]];
            assert.equal((await downtime.recordIncident(a, r.id, { effect: 'first-kill', roll: true }, JAN))?.total, 9);
            assert.equal(await humanityOf(r.id), 21);
            await downtime.run(JAN);
            down = true;
            await assert.rejects(downtime.recordEnvironment(a, r.id, { effects: ['kibble', 'fresh-food'], roll: true }, JAN), /couldn't roll/);
            assert.equal((await downtime.humanityDue('a', JAN)).length, 1);
            down = false;
            faces = [[2], [6, 6]];
            const done = await downtime.recordEnvironment(a, r.id, { effects: ['kibble', 'fresh-food'], roll: true }, JAN);
            assert.deepEqual([done.loss?.total, done.gain?.total, done.change, await humanityOf(r.id)], [2, 12, 10, 31]);
            assert.deepEqual(
                asked.map((q) => q.dice + ' ' + q.description),
                [`2d6 ${r.handle}: Killing for the first time`, `1d6 ${r.handle}: long term effects, Humanity Loss`, `2d6 ${r.handle}: long term effects, Humanity Gain`],
            );
            await assert.rejects(downtime.recordEnvironment(a, r.id, { effects: [], roll: true }, JAN), /already recorded/);
        });

        it("makes the month's crew Morale Boost roll once, in the player's name", async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 50 });
            await downtime.run(DEC);
            await prisma.downtimeEntry.updateMany({ where: { runnerId: r.id, kind: 'monthly' }, data: { restoreDice: '1d6' } });
            faces = [[5]];
            await assert.rejects(downtime.rollRestore(admin, r.id, DEC), /Only their player/);
            const rolled = await downtime.rollRestore(a, r.id, DEC);
            assert.equal(rolled.total, 5);
            assert.deepEqual(asked, [{ userId: 'a', dice: '1d6', description: `${r.handle}: crew Morale Boost, Humanity back` }]);
            assert.equal(await humanityOf(r.id), 35);
            await assert.rejects(downtime.rollRestore(a, r.id, DEC), /already recorded: 5/);
            await assert.rejects(downtime.restoreHumanity(a, r.id, 2, DEC), /already recorded/);
            assert.equal(asked.length, 1);
        });

        it("lets the roll go again when Quinn can't roll, and hand entry still works", async () => {
            const r = await runner('a', { humanity: 30, humanityMax: 50 });
            await downtime.run(DEC);
            await prisma.downtimeEntry.updateMany({ where: { runnerId: r.id, kind: 'monthly' }, data: { restoreDice: '1d6' } });
            down = true;
            await assert.rejects(downtime.rollRestore(a, r.id, DEC), /couldn't roll/);
            down = false;
            faces = [[2]];
            await downtime.rollRestore(a, r.id, DEC);
            assert.equal(await humanityOf(r.id), 32);
        });

        it('rolls the Humanity Loss for chrome going in, and rolls nothing without room', async () => {
            const r = await runner('a', { humanity: 40, humanityBase: 40, humanityMax: 40 });
            faces = [[4, 3]];
            const rolled = await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ roll: '2d6', note: 'Cyberarm' }), DEC);
            assert.equal(rolled?.total, 7);
            const after = await prisma.runner.findUniqueOrThrow({ where: { id: r.id } });
            assert.deepEqual([after.humanity, after.humanityMax, after.cyberware], [33, 38, 1]);
            const line = await prisma.humanityEntry.findFirstOrThrow({ where: { runnerId: r.id, kind: 'change' } });
            assert.equal(line.note, 'Cyberarm: 7 Humanity Loss (rolled on 2d6 with Quinn)');
            const full = await runner('a', { humanity: 1, humanityBase: 2, humanityMax: 0, cyberware: 1 });
            await assert.rejects(downtime.installCyberware(a, full.id, cyberwareInstallInput.parse({ roll: '1d6' }), DEC), /no room/);
            assert.equal(asked.length, 1);
        });

        it('takes the fixed Humanity Loss in place of rolling, without asking Quinn', async () => {
            const r = await runner('a', { humanity: 40, humanityBase: 40, humanityMax: 40 });
            assert.equal(await downtime.installCyberware(a, r.id, cyberwareInstallInput.parse({ humanityLoss: 7, fixed: true }), DEC), null);
            const after = await prisma.runner.findUniqueOrThrow({ where: { id: r.id } });
            assert.deepEqual([after.humanity, after.humanityMax, after.cyberware], [33, 38, 1]);
            const line = await prisma.humanityEntry.findFirstOrThrow({ where: { runnerId: r.id, kind: 'change' } });
            assert.equal(line.note, 'Cyberware: 7 Humanity Loss (the fixed number, not rolled)');
            assert.equal(asked.length, 0);
        });

        it("rolls a hustle once for the pay at the player's rank; with no account it waits in the log, banked once", async () => {
            const r = await runner('a', { roleRanks: { Solo: 3 } });
            await downtime.run(DEC);
            const act = await hustle();
            await downtime.spend(a, r.id, { amount: 7, note: 'Hustle (Solo)', activityId: act.id }, DEC);
            let e = await latest(r.id);
            assert.deepEqual(e.roll, { dice: '1d6', use: 'pay', total: null, result: null, pay: null, humanity: null, banked: false });
            faces = [[6]];
            await downtime.rollEntry(a, r.id, e.id, DEC);
            await assert.rejects(downtime.rollEntry(a, r.id, e.id, DEC), /Already rolled: 6/);
            e = await latest(r.id);
            assert.deepEqual([e.roll?.total, e.roll?.pay, e.roll?.banked], [6, 1100, false]);
            const main = (await bank.open(a, { runnerId: r.id, name: 'Main', opening: 0 })).accounts[0].id;
            assert.deepEqual(await downtime.bankEntry(a, r.id, e.id), { account: 'Main', amount: 1100 });
            await assert.rejects(downtime.bankEntry(a, r.id, e.id), /Already banked/);
            assert.equal(await bank.balance(main), 1100);
            assert.equal((await latest(r.id)).roll?.banked, true);
        });

        it("banks a hustle's pay into their primary account as Quinn rolls it, when they bank", async () => {
            const r = await runner('a', { roleRanks: { Solo: 3 } });
            await downtime.run(DEC);
            const main = (await bank.open(a, { runnerId: r.id, name: 'Main', opening: 0 })).accounts[0].id;
            const act = await hustle();
            await downtime.spend(a, r.id, { amount: 7, note: 'Hustle (Solo)', activityId: act.id }, DEC);
            const e = await latest(r.id);
            faces = [[6]];
            const rolled = await downtime.rollEntry(a, r.id, e.id, DEC);
            assert.deepEqual([rolled.total, rolled.pay, rolled.banked], [6, 1100, { account: 'Main', amount: 1100 }]);
            assert.equal(await bank.balance(main), 1100);
            assert.deepEqual([(await latest(r.id)).roll?.pay, (await latest(r.id)).roll?.banked], [1100, true]);
            await assert.rejects(downtime.bankEntry(a, r.id, e.id), /Already banked/);
            // Nothing paid, nothing banked
            await downtime.spend(a, r.id, { amount: 7, note: 'Hustle (Solo)', activityId: act.id }, DEC);
            faces = [[5]];
            const nothing = await downtime.rollEntry(a, r.id, (await latest(r.id)).id, DEC);
            assert.deepEqual([nothing.pay, nothing.banked], [0, null]);
            assert.equal(await bank.balance(main), 1100);
        });

        it('gives therapy Humanity back up to the maximum', async () => {
            const r = await runner('a', { humanity: 45, humanityMax: 50 });
            await downtime.run(DEC);
            const act = await therapy();
            await downtime.spend(a, r.id, { amount: 7, note: 'Therapy', activityId: act.id }, DEC);
            const e = await latest(r.id);
            faces = [[6, 4]];
            await downtime.rollEntry(a, r.id, e.id, DEC);
            assert.equal(await humanityOf(r.id), 50);
            assert.deepEqual([(await latest(r.id)).roll?.total, (await latest(r.id)).roll?.humanity], [10, 5]);
            const line = await prisma.humanityEntry.findFirstOrThrow({ where: { runnerId: r.id, kind: 'change' } });
            assert.deepEqual([line.amount, line.note], [5, 'Therapy: rolled 10 on 2d6 (Quinn)']);
        });

        it("won't spend on an activity they can't pick, and an activity with no dice has nothing to roll", async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            const netrunner = await prisma.downtimeActivity.create({ data: { name: 'Hustle', dt: 7, note: 'Hustle (Netrunner)', role: 'Netrunner', dice: '1d6', rollUse: 'pay' } });
            await assert.rejects(downtime.spend(a, r.id, { amount: 7, note: 'Hustle', activityId: netrunner.id }, DEC), /No such activity/);
            const rest = await prisma.downtimeActivity.create({ data: { name: 'Rest', dt: 1, note: 'Rest' } });
            await downtime.spend(a, r.id, { amount: 1, note: 'Rest', activityId: rest.id }, DEC);
            const e = await latest(r.id);
            assert.equal(e.roll, undefined);
            await assert.rejects(downtime.rollEntry(a, r.id, e.id, DEC), /Nothing to roll/);
        });

        describe('one-tap hustle', () => {
            const ready = async (prefs: { quinnDice?: boolean; oneTapHustle?: boolean } = {}) => {
                await prisma.userPrefs.create({ data: { userId: 'a', quinnDice: true, oneTapHustle: true, ...prefs } });
                const r = await runner('a', { roleRanks: { Solo: 3 } });
                await downtime.run(DEC);
                return { r, act: await hustle() };
            };

            it('spends, rolls and banks in one go, once', async () => {
                const { r, act } = await ready();
                const main = (await bank.open(a, { runnerId: r.id, name: 'Main', opening: 0 })).accounts[0].id;
                faces = [[6]];
                assert.deepEqual(await downtime.hustle(a, r.id, act.id, DEC), { dt: 7, roll: { total: 6, result: '[6]', posted: true }, pay: 1100, banked: { account: 'Main', amount: 1100 }, problem: null });
                assert.deepEqual(asked, [{ userId: 'a', dice: '1d6', description: `${r.handle}: Hustle (Solo)` }]);
                assert.equal(await balance(r.id, DEC), 10);
                assert.equal(await bank.balance(main), 1100);
                const e = await latest(r.id);
                assert.deepEqual([e.amount, e.note, e.roll?.total, e.roll?.banked], [-7, 'Hustle (Solo)', 6, true]);
                await assert.rejects(downtime.rollEntry(a, r.id, e.id, DEC), /Already rolled/);
                await assert.rejects(downtime.bankEntry(a, r.id, e.id), /Already banked/);
                // A roll that pays nothing has nothing to bank, and that's not a problem
                faces = [[5]];
                assert.deepEqual(await downtime.hustle(a, r.id, act.id, DEC), { dt: 7, roll: { total: 5, result: '[5]', posted: true }, pay: 0, banked: null, problem: null });
                assert.equal(await balance(r.id, DEC), 3);
                await assert.rejects(downtime.hustle(a, r.id, act.id, DEC), /3 DT/);
            });

            it('is refused, spending nothing, unless switched on with Roll with Quinn, by their player, on a hustle that pays', async () => {
                const { r, act } = await ready({ oneTapHustle: false });
                await assert.rejects(downtime.hustle(a, r.id, act.id, DEC), /One-tap hustle is off/);
                await prisma.userPrefs.update({ where: { userId: 'a' }, data: { oneTapHustle: true, quinnDice: false } });
                await assert.rejects(downtime.hustle(a, r.id, act.id, DEC), /needs Roll with Quinn/);
                await prisma.userPrefs.update({ where: { userId: 'a' }, data: { quinnDice: true } });
                await assert.rejects(downtime.hustle(admin, r.id, act.id, DEC), /Only their player/);
                const t = await therapy();
                await assert.rejects(downtime.hustle(a, r.id, t.id, DEC), /no pay to roll for/);
                const unranked = await runner('a');
                await assert.rejects(downtime.hustle(a, unranked.id, act.id, DEC), /rank first/);
                assert.equal(await balance(r.id, DEC), 17);
                assert.equal(asked.length, 0);
            });

            it("leaves the DT spent and the roll in the log when Quinn can't roll", async () => {
                const { r, act } = await ready();
                down = true;
                const done = await downtime.hustle(a, r.id, act.id, DEC);
                assert.deepEqual([done.roll, done.pay, done.banked], [null, null, null]);
                assert.match(done.problem ?? '', /7 DT spent, but Quinn didn't roll.*roll it from the log/);
                assert.equal(await balance(r.id, DEC), 10);
                const e = await latest(r.id);
                assert.equal(e.roll?.total, null);
                down = false;
                faces = [[2]];
                await downtime.rollEntry(a, r.id, e.id, DEC);
                assert.equal((await latest(r.id)).roll?.pay, 200);
            });

            it("keeps the pay on their sheet when they don't bank, and it can still be banked later", async () => {
                const { r, act } = await ready();
                faces = [[6]];
                const done = await downtime.hustle(a, r.id, act.id, DEC);
                assert.deepEqual([done.roll?.total, done.pay, done.banked, done.problem], [6, 1100, null, null]);
                const e = await latest(r.id);
                assert.deepEqual([e.roll?.pay, e.roll?.banked], [1100, false]);
                await bank.open(a, { runnerId: r.id, name: 'Main', opening: 0 });
                assert.deepEqual(await downtime.bankEntry(a, r.id, e.id), { account: 'Main', amount: 1100 });
            });
        });
    });

    describe('month end warning', () => {
        /** Noon on 31 December in the default zone, a day before January turns over, and just before. */
        const LAST = new Date('2027-01-01T20:00:00Z').getTime() - 24 * 3_600_000;
        const fields = (i = 0) => sent[i].message.embeds[0].fields.map((f) => `${f.name}: ${f.value}`);

        it('pings once, the day before, with what is left', async () => {
            const r = await runner('a');
            await downtime.run(DEC);
            await downtime.spend(a, r.id, { amount: 5, note: 'Cyberware repair' }, DEC);
            sent = [];
            await downtime.warn(LAST - 60_000);
            assert.equal(sent.length, 0);
            await downtime.warn(LAST);
            await downtime.warn(LAST + 3_600_000);
            assert.equal(sent.length, 1);
            assert.deepEqual(fields(), [`${r.handle}: 12 DT left`]);
        });

        it('leaves out characters with nothing left, and players with none', async () => {
            const [spent, left] = [await runner('a'), await runner('a')];
            await runner('b', { status: 'retired' });
            await downtime.run(DEC);
            await downtime.spend(a, spent.id, { amount: 17, note: 'All of it' }, DEC);
            sent = [];
            await downtime.warn(LAST);
            assert.deepEqual(sent.map((s) => s.user), ['a']);
            assert.deepEqual(fields(), [`${left.handle}: 17 DT left`]);
        });

        it("goes by each player's own clock", async () => {
            await prisma.userPrefs.create({ data: { userId: 'b', timezone: 'Asia/Tokyo' } });
            await runner('a');
            await runner('b');
            await downtime.run(DEC);
            sent = [];
            // Noon on 31 December in Tokyo is still the 30th in Night City
            await downtime.warn(new Date('2026-12-31T03:00:00Z').getTime());
            assert.deepEqual(sent.map((s) => s.user), ['b']);
        });
    });
});
