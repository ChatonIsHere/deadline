import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import type { ChatsService } from '../chats/chats.service';
import type { EmojiService } from '../discord/emoji.service';
import { NewsPostService } from '../discord/news-post.service';
import type { NotifyService } from '../discord/notify.service';
import { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import { NewsService } from '../news/news.service';
import { DowntimeService } from '../runners/downtime.service';
import type { SettingsService } from '../settings/settings.service';
import type { StorageService } from '../storage/storage.service';
import { type CouponInput, couponInput, grantInput } from '../shared/rewards';
import { type Me, newsInput } from '../shared/schemas';
import { CouponsService } from './coupons.service';
import { RewardsService } from './rewards.service';

const person = (id: string, isAdmin = false) => ({ id, name: id.toUpperCase(), avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
const b = person('b');
const admin = person('admin', true);

describe('RewardsService', () => {
    let rewards: RewardsService;
    let coupons: CouponsService;
    let news: NewsService;
    let bank: BankService;
    let told: { to: string; fields: { name: string; value: string }[]; lines: string[] }[] = [];
    let n = 0;
    const runner = async (ownerId: string | null, more: object = {}) => {
        n++;
        return prisma.runner.create({ data: { ownerId, handle: `R${n}`, slug: `r${n}`, role: 'Solo', ...more } });
    };
    const dtOf = async (runnerId: string) => (await prisma.downtimeEntry.aggregate({ where: { runnerId }, _sum: { amount: true } }))._sum.amount ?? 0;
    const ipOf = async (runnerId: string) => (await prisma.runner.findUniqueOrThrow({ where: { id: runnerId } })).ip;
    const banked = async (runnerId: string) => {
        const holder = await prisma.bankHolder.findFirst({ where: { runnerId, primary: true } });
        return holder ? (await prisma.bankEntry.aggregate({ where: { accountId: holder.accountId }, _sum: { amount: true } }))._sum.amount : null;
    };
    const crewOf = async (name: string, members: { runnerId: string; rank: string }[]) => prisma.crew.create({ data: { name, slug: name.toLowerCase(), ownerId: 'a', ranks: ['Boss', 'Ganger'], members: { create: members } } });
    const article = (published: boolean, list: Partial<CouponInput>[]) =>
        news.create(
            admin,
            newsInput.parse({
                headline: 'Free stuff',
                subheadline: '',
                tagline: '',
                section: 'local',
                desk: '',
                byline: '',
                body: 'Read all about it.',
                imageCaption: '',
                slogan: '',
                breaking: false,
                published,
                boxes: [],
                coupons: list.map((c) => ({ title: 'Coupon', scope: 'player', ...c })),
            }),
        );

    beforeEach(async () => {
        await emptyDb();
        told = [];
        n = 0;
        const notify = { fire: () => {}, toAdmins: async () => {} } as unknown as NotifyService;
        bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        const downtime = new DowntimeService(prisma, notify, { get: () => '' } as unknown as EmojiService, { isReady: () => true } as unknown as Client, bank);
        const chats = { system: async (to: string, _body: string, _cards: unknown, notice: { fields: never[]; lines: string[] }) => void told.push({ to, fields: notice.fields, lines: notice.lines }) } as unknown as ChatsService;
        rewards = new RewardsService(prisma, downtime, bank, chats);
        const settings = { get: () => ({ breakingHours: 0 }) } as unknown as SettingsService;
        const posts = new NewsPostService(prisma, {} as Client, settings);
        coupons = new CouponsService(prisma, rewards, posts);
        news = new NewsService(prisma, new LibraryService(prisma, {} as StorageService), {} as StorageService, settings, coupons, posts);
    });
    after(() => prisma.$disconnect());

    it('gives one runner IP, eddies and DT through their ledgers, and tells their player', async () => {
        const r = await runner('a', { ip: 10, ipEarned: 30 });
        await bank.open(a, { runnerId: r.id, name: 'Main', opening: 100 });
        const result = await rewards.grant(admin, grantInput.parse({ to: 'runner', runnerId: r.id, ip: 5, eb: 1000, dt: 2, note: 'For the art' }));
        assert.deepEqual(result, { runners: 1, crews: 0, unbanked: [], untracked: [] });
        assert.equal(await ipOf(r.id), 15);
        assert.equal((await prisma.runner.findUniqueOrThrow({ where: { id: r.id } })).ipEarned, 35);
        assert.equal(await banked(r.id), 1100);
        assert.equal(await dtOf(r.id), 2);
        const entry = await prisma.ipEntry.findFirstOrThrow({ where: { runnerId: r.id, kind: 'grant' } });
        assert.equal(entry.note, 'For the art');
        assert.equal((await prisma.bankEntry.findFirstOrThrow({ where: { kind: 'reward' } })).note, 'For the art');
        await new Promise((done) => setTimeout(done, 20));
        assert.deepEqual(told, [{ to: 'a', fields: [{ name: '@r1', value: '+5 IP, 1,000eb into Main, +2 DT' }], lines: ['For the art'] }]);
        assert.equal((await rewards.grants(admin))[0].label, '@r1');
    });

    it("says what isn't tracked: IP for a runner who hasn't set it, eddies for one who doesn't bank", async () => {
        const r = await runner('a');
        const result = await rewards.grant(admin, grantInput.parse({ to: 'runner', runnerId: r.id, ip: 5, eb: 500, note: 'x' }));
        assert.deepEqual(result, { runners: 1, crews: 0, unbanked: ['@r1'], untracked: ['@r1'] });
        assert.equal(await ipOf(r.id), null);
        assert.equal(await prisma.ipEntry.count(), 0);
        await new Promise((done) => setTimeout(done, 20));
        assert.equal(told[0].fields[0].value, '+5 IP (by hand), 500eb (by hand)');
        assert.equal(told[0].lines.length, 2);
    });

    it('is for admins, with something to give, and HQ IP only for crews', async () => {
        const r = await runner('a');
        await assert.rejects(rewards.grant(a, grantInput.parse({ to: 'runner', runnerId: r.id, ip: 5, note: 'x' })), /Forbidden/);
        await assert.rejects(rewards.grant(admin, grantInput.parse({ to: 'runner', runnerId: r.id, note: 'x' })), /Give something/);
        await assert.rejects(rewards.grant(admin, grantInput.parse({ to: 'runner', runnerId: r.id, hqIp: 5, note: 'x' })), /HQ IP goes to crews/);
        const dead = await runner('a', { status: 'dead' });
        await assert.rejects(rewards.grant(admin, grantInput.parse({ to: 'runner', runnerId: dead.id, dt: 1, note: 'x' })), /dead/);
        assert.throws(() => grantInput.parse({ to: 'runner', runnerId: r.id, dt: 5, note: ' ' }), /Say what it is for/);
    });

    it("gives a crew HQ IP, and its eddies to each member or into the crew's accounts", async () => {
        const r1 = await runner('a', { ip: 0, ipEarned: 0 });
        const r2 = await runner('b', { ip: 0, ipEarned: 0 });
        const gone = await runner('b', { status: 'retired', ip: 0, ipEarned: 0 });
        await bank.open(a, { runnerId: r1.id, name: 'Main', opening: 0 });
        const crew = await crewOf('Wolves', [
            { runnerId: r1.id, rank: 'Boss' },
            { runnerId: r2.id, rank: 'Ganger' },
            { runnerId: gone.id, rank: 'Ganger' },
        ]);
        let result = await rewards.grant(admin, grantInput.parse({ to: 'crew', crewId: crew.id, ip: 3, eb: 200, hqIp: 4, note: 'Good job' }));
        assert.deepEqual(result, { runners: 2, crews: 1, unbanked: ['@r2'], untracked: [] });
        assert.deepEqual([await ipOf(r1.id), await ipOf(r2.id), await ipOf(gone.id)], [3, 3, 0]);
        assert.equal(await banked(r1.id), 200);
        assert.equal((await prisma.crewHqEntry.aggregate({ where: { crewId: crew.id }, _sum: { amount: true } }))._sum.amount, 4);
        await new Promise((done) => setTimeout(done, 20));
        assert.deepEqual(told.find((t) => t.to === 'b')!.fields, [
            { name: '@r2', value: '+3 IP, 200eb (by hand)' },
            { name: 'Wolves', value: '+4 HQ IP' },
        ]);

        result = await rewards.grant(admin, grantInput.parse({ to: 'crew', crewId: crew.id, crewEb: 'account', eb: 5000, note: 'Kitty' }));
        assert.deepEqual(result, { runners: 0, crews: 1, unbanked: [], untracked: [] });
        assert.equal(await banked(r1.id), 200);
        assert.equal((await prisma.crewFundEntry.aggregate({ where: { crewId: crew.id }, _sum: { amount: true } }))._sum.amount, 5000);
        assert.equal((await rewards.grants(admin))[0].crewEb, 'account');
    });

    it('gives everyone: every active runner with a player, and every crew', async () => {
        const r1 = await runner('a');
        const r2 = await runner('b');
        await runner(null);
        await runner('b', { status: 'dead' });
        await crewOf('Wolves', [{ runnerId: r1.id, rank: 'Boss' }]);
        await crewOf('Owls', []);
        const result = await rewards.grant(admin, grantInput.parse({ to: 'everyone', dt: 1, hqIp: 2, note: 'Merry Xmas' }));
        assert.equal(result.runners, 2);
        assert.equal(result.crews, 2);
        assert.deepEqual([await dtOf(r1.id), await dtOf(r2.id)], [1, 1]);
        assert.equal(await prisma.crewHqEntry.count(), 2);
    });

    it('a player coupon goes to the runner its player picks, once, and keeps its claims when the article is saved', async () => {
        const r1 = await runner('a', { ip: 0, ipEarned: 0 });
        const r2 = await runner('a', { ip: 0, ipEarned: 0 });
        const other = await runner('b');
        let story = await article(true, [{ title: 'Free drink', ip: 10, dt: 1 }]);
        const [c] = story.coupons;
        assert.equal(c.state, 'open');
        await assert.rejects(coupons.claim(a, c.id, { runnerId: null, crewId: null }), /Pick the runner/);
        await assert.rejects(coupons.claim(a, c.id, { runnerId: other.id, crewId: null }), /isn't one of your/);
        assert.deepEqual(await coupons.claim(a, c.id, { runnerId: r2.id, crewId: null }), { got: '@r2: +10 IP, +1 DT' });
        assert.deepEqual([await ipOf(r1.id), await ipOf(r2.id)], [0, 10]);
        await assert.rejects(coupons.claim(a, c.id, { runnerId: r1.id, crewId: null }), /Already claimed/);

        story = await news.get(a, story.id);
        assert.deepEqual(story.coupons[0].mine, ['@r2: +10 IP, +1 DT']);
        assert.equal(story.coupons[0].claimants, undefined);
        assert.equal((await news.get(admin, story.id)).coupons[0].claimants!.length, 1);

        // Saved again with the coupon changed, and another added: the claim stays with it
        const input = newsInput.parse({
            ...story,
            published: true,
            coupons: [
                { ...couponInput.parse({ ...story.coupons[0] }), title: 'Free drinks' },
                { title: 'New one', scope: 'runner', eb: 50 },
            ],
        });
        story = await news.update(admin, story.id, input);
        assert.deepEqual(
            story.coupons.map((x) => [x.id === c.id, x.title, x.claims]),
            [
                [true, 'Free drinks', 1],
                [false, 'New one', 0],
            ],
        );
        await assert.rejects(coupons.claim(a, c.id, { runnerId: r1.id, crewId: null }), /Already claimed/);
    });

    it('a runner coupon goes to every active runner the player has', async () => {
        const r1 = await runner('a');
        const r2 = await runner('a');
        await runner('a', { status: 'retired' });
        const story = await article(true, [{ scope: 'runner', dt: 2 }]);
        await coupons.claim(a, story.coupons[0].id, { runnerId: null, crewId: null });
        assert.deepEqual([await dtOf(r1.id), await dtOf(r2.id)], [2, 2]);
        await assert.rejects(coupons.claim(b, story.coupons[0].id, { runnerId: null, crewId: null }), /no active runners/);
    });

    it('stops at its end date, its last claim, by hand, or while the story is a draft', async () => {
        const r1 = await runner('a');
        const r2 = await runner('b');
        const now = Date.now();
        let story = await article(true, [
            { title: 'Old', dt: 1, endsAt: now - 1000 },
            { title: 'One', dt: 1, maxClaims: 1 },
            { title: 'Off', dt: 1, open: false },
        ]);
        const [old, one, off] = story.coupons;
        assert.deepEqual(
            story.coupons.map((c) => [c.state, c.left]),
            [
                ['ended', null],
                ['open', 1],
                ['off', null],
            ],
        );
        await assert.rejects(coupons.claim(a, old.id, { runnerId: r1.id, crewId: null }), /expired/);
        await assert.rejects(coupons.claim(a, off.id, { runnerId: r1.id, crewId: null }), /withdrawn/);
        await coupons.claim(a, one.id, { runnerId: r1.id, crewId: null });
        await assert.rejects(coupons.claim(b, one.id, { runnerId: r2.id, crewId: null }), /Every one/);
        await coupons.setOpen(admin, off.id, true);
        await coupons.claim(b, off.id, { runnerId: r2.id, crewId: null });
        await assert.rejects(coupons.setOpen(a, off.id, false), /Forbidden/);

        story = await article(false, [{ dt: 1 }]);
        assert.equal(story.coupons[0].state, 'draft');
        await assert.rejects(coupons.claim(admin, story.coupons[0].id, { runnerId: r1.id, crewId: null }), /isn't out/);
    });

    it('a crew coupon gives HQ IP once per crew, claimed by a founder', async () => {
        const boss = await runner('a');
        const ganger = await runner('b');
        const crew = await crewOf('Wolves', [
            { runnerId: boss.id, rank: 'Boss' },
            { runnerId: ganger.id, rank: 'Ganger' },
        ]);
        await assert.rejects(article(true, [{ scope: 'crew', ip: 5 }]), /give it HQ IP/);
        await assert.rejects(article(true, [{ scope: 'player', hqIp: 5 }]), /make it a crew's coupon/);
        const story = await article(true, [{ scope: 'crew', hqIp: 5 }]);
        const c = story.coupons[0];
        assert.deepEqual((await news.get(a, story.id)).coupons[0].crews, [{ id: crew.id, name: 'Wolves' }]);
        assert.deepEqual((await news.get(b, story.id)).coupons[0].crews, []);
        await assert.rejects(coupons.claim(b, c.id, { runnerId: null, crewId: crew.id }), /founders/);
        assert.deepEqual(await coupons.claim(a, c.id, { runnerId: null, crewId: crew.id }), { got: 'Wolves: +5 HQ IP' });
        await assert.rejects(coupons.claim(a, c.id, { runnerId: null, crewId: crew.id }), /Already claimed/);
        assert.deepEqual((await news.get(b, story.id)).coupons[0].mine, ['Wolves: +5 HQ IP']);
        assert.equal((await prisma.crewHqEntry.findFirstOrThrow({ where: { crewId: crew.id } })).note, 'Coupon: Coupon');
    });
});
