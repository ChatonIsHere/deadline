import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import type { ChatsService } from '../chats/chats.service';
import type { EmojiService } from '../discord/emoji.service';
import type { NotifyService } from '../discord/notify.service';
import type { LiveService } from '../live/live.service';
import type { ChatNoticeView, Me } from '../shared/schemas';
import { emptyDb, prisma } from '../test-db';
import { DowntimeService } from './downtime.service';
import { SubscriptionsService } from './subscriptions.service';

const person = (id: string, isAdmin = false) => ({ id, name: id, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
const b = person('b');

/** Noon on 1 December in the default zone, then a fortnight on */
const DEC = new Date('2026-12-01T20:00:00Z').getTime();
const DAY = 24 * 60 * 60 * 1000;

const notify = { send: async (_k: string, users: string[]) => users, toAdmins: async () => [] } as unknown as NotifyService;
const emoji = { get: () => '' } as unknown as EmojiService;

describe('SubscriptionsService', () => {
    let bank: BankService;
    let downtime: DowntimeService;
    let subs: SubscriptionsService;
    let told: { user: string; notice: ChatNoticeView }[];

    beforeEach(async () => {
        await emptyDb();
        told = [];
        bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        downtime = new DowntimeService(prisma, notify, emoji, { isReady: () => true } as unknown as Client, bank);
        const chats = { system: async (user: string, _b: string, _c: unknown[], notice: ChatNoticeView) => told.push({ user, notice }) } as unknown as ChatsService;
        subs = new SubscriptionsService(prisma, bank, chats);
    });
    after(() => prisma.$disconnect());

    const runner = (data: object = {}) => prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Exec', living: 'low-1', lifestyle: 'low', downtimeGrantedFor: '2026-11', ...data } });
    const due = async (id: string) => (await downtime.view(await prisma.runner.findUniqueOrThrow({ where: { id } }), DEC)).thisMonth?.due;

    it('go on the month start bill, free ones and paid-up yearly ones aside, and a skip puts the year back', async () => {
        const r = await runner({ roleRanks: { Exec: 6 } });
        await assert.rejects(subs.add(b, r.id, { name: 'Brainwasher', cost: 50, period: 'month' }), /Forbidden/);
        await subs.add(a, r.id, { entry: 'gear/brainwasher', name: 'Brainwasher', cost: 50, period: 'month' });
        await subs.add(a, r.id, { entry: 'gear/elflines-online-subscription', name: 'Elflines Online subscription', cost: 20, period: 'month' });
        await subs.add(a, r.id, { entry: 'gear/trauma-team-silver', name: 'Trauma Team (Silver)', cost: 500, period: 'month' });
        await subs.add(a, r.id, { name: "Mum's flowers", cost: 30, period: 'month', covered: true });
        const view = await subs.add(a, r.id, { entry: 'papers/weapon-licence', name: 'Weapon licence', cost: 500, period: 'year' });
        assert.deepEqual(view.subscriptions.map((s) => s.free), [null, 'in every Lifestyle from Generic Prepak up', 'paid by the Corp (Exec Rank 6+)', 'paid for by someone else', null]);
        assert.equal(view.nextMonth, 550);

        await bank.open(a, { runnerId: r.id, name: 'Main', opening: 5000 });
        await downtime.run(DEC);
        // 1,000 rent and 300 lifestyle, then the app and the year's licence
        assert.equal(await due(r.id), 1300 + 50 + 500);
        const licence = await prisma.subscription.findFirstOrThrow({ where: { name: 'Weapon licence' } });
        assert.equal(licence.paidThrough, '2027-11');
        assert.equal((await subs.view(a, r.id)).nextMonth, 50);

        await downtime.skip(a, r.id, undefined, DEC);
        assert.equal((await prisma.subscription.findFirstOrThrow({ where: { id: licence.id } })).paidThrough, null);
    });

    it('tell the player daily once a bill is a week unpaid, but not while the month can be skipped', async () => {
        const skippable = await runner();
        const played = await runner({ handle: 'Jinx', slug: 'jinx', lastGigMonth: '2026-11' });
        await bank.open(a, { runnerId: skippable.id, name: 'Main', opening: 0 });
        await bank.open(a, { runnerId: played.id, name: 'Main', opening: 0 });
        await downtime.run(DEC);
        const at = (await prisma.downtimeEntry.findFirstOrThrow({ where: { runnerId: played.id, kind: 'monthly' } })).createdAt.getTime();
        assert.equal(await subs.starving(at + 6 * DAY), 0);
        assert.equal(await subs.starving(at + 7 * DAY + 1000), 1);
        assert.match(told[0].notice.title, /Jinx's December bills are unpaid/);
        // Once a day
        assert.equal(await subs.starving(at + 7 * DAY + 2 * 60 * 60 * 1000), 0);
        assert.equal(await subs.starving(at + 8 * DAY + 1000), 1);
        // Paid: it stops
        await prisma.downtimeEntry.updateMany({ where: { runnerId: played.id, kind: 'monthly' }, data: { paidAt: new Date() } });
        assert.equal(await subs.starving(at + 9 * DAY + 1000), 0);
    });
});
