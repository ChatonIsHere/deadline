import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { ChannelType, type Client, DiscordAPIError } from 'discord.js';
import sharp from 'sharp';
import type { LibraryService } from '../library/library.service';
import { NewsService } from '../news/news.service';
import { CouponsService } from '../rewards/coupons.service';
import type { RewardsService } from '../rewards/rewards.service';
import type { SettingsService } from '../settings/settings.service';
import { type CouponInput } from '../shared/rewards';
import { type Me, newsInput } from '../shared/schemas';
import type { StorageService } from '../storage/storage.service';
import { type CouponOnDiscord, couponMessage, NewsPostService } from './news-post.service';

const admin = { id: 'admin', name: 'Admin', isAdmin: true } as Me;
const player = { id: 'a', name: 'A', isAdmin: false } as Me;
const discordError = (code: number) => new DiscordAPIError({ code, message: 'no' }, code, 404, 'GET', 'https://discord.test', {});

interface Sent {
    files?: { name: string; description: string }[];
    embeds?: { title: string; fields: { name: string; value: string }[] }[];
    components?: unknown[];
    content?: string;
}

describe('NewsPostService', () => {
    let posts: NewsPostService;
    let news: NewsService;
    let coupons: CouponsService;
    let picture: Buffer;
    let messages: Map<string, Sent>;
    let edits: string[];
    let failing: number | null;
    let channelId: string | null;
    let n = 0;

    const settled = () => (posts as unknown as { queues: Map<string, Promise<unknown>> }).queues;
    const idle = async () => {
        while (settled().size) await Promise.allSettled([...settled().values()]);
    };
    const input = (published: boolean, list: Partial<CouponInput>[] = [], headline = 'Free stuff') =>
        newsInput.parse({ headline, subheadline: '', tagline: '', section: 'local', desk: '', byline: '', body: 'Read it.', imageCaption: '', slogan: '', breaking: false, published, boxes: [], coupons: list.map((c) => ({ title: 'Coupon', scope: 'player', eb: 100, ...c })) });
    const fail = () => {
        if (failing) throw discordError(failing);
    };

    beforeEach(async () => {
        await emptyDb();
        [n, failing, channelId, edits, messages] = [0, null, 'news', [], new Map()];
        picture = await sharp({ create: { width: 20, height: 30, channels: 3, background: '#fff' } }).png().toBuffer();
        const channel = {
            type: ChannelType.GuildAnnouncement,
            send: async (m: Sent) => {
                fail();
                messages.set(`m${++n}`, m);
                return { id: `m${n}` };
            },
            messages: {
                edit: async (id: string, m: Sent) => {
                    fail();
                    if (!messages.has(id)) throw discordError(10008);
                    edits.push(id);
                    messages.set(id, m);
                    return { id };
                },
                delete: async (id: string) => {
                    fail();
                    if (!messages.delete(id)) throw discordError(10008);
                },
            },
        };
        const client = { channels: { fetch: async () => channel } } as unknown as Client;
        const settings = { get: () => ({ breakingHours: 0, newsChannelId: channelId }) } as unknown as SettingsService;
        posts = new NewsPostService(prisma, client, settings);
        coupons = new CouponsService(prisma, { toRunner: async (_tx: unknown, _by: unknown, r: object) => ({ runner: r, got: {} }), refreshBanks: async () => {} } as unknown as RewardsService, posts);
        news = new NewsService(prisma, { refreshUsage: async () => {} } as unknown as LibraryService, {} as StorageService, settings, coupons, posts);
    });
    after(() => prisma.$disconnect());

    it('posts the tabloid alone in one message, then the coupons in another, once', async () => {
        const story = await news.create(admin, input(true, [{ title: 'Noodles' }, { title: 'Medkit', scope: 'crew', eb: null, hqIp: 5 }]));
        assert.equal(story.onDiscord, false);
        await Promise.all([posts.post(admin, story.id, picture), posts.post(admin, story.id, picture)]);
        assert.deepEqual([...messages.keys()], ['m1', 'm2']);
        const [tabloid, slip] = [...messages.values()];
        assert.deepEqual([tabloid.files!.length, tabloid.files![0].name, tabloid.embeds, tabloid.content], [1, `night-city-today-${story.ref}.png`, undefined, undefined]);
        assert.deepEqual(slip.embeds!.map((e) => e.title), ['Noodles', 'Medkit']);
        const now = await news.get(admin, story.id);
        assert.deepEqual([now.onDiscord, now.updatedAt], [true, story.updatedAt]);
        assert.equal((await news.get(player, story.id)).onDiscord, undefined);
    });

    it('posts no coupon message without coupons, and only what is published, by admins, with a channel and a picture', async () => {
        const draft = await news.create(admin, input(false));
        await assert.rejects(posts.post(admin, draft.id, picture), /Publish it first/);
        const story = await news.create(admin, input(true));
        await assert.rejects(posts.post(player, story.id, picture), /Only admins/);
        await assert.rejects(posts.post(admin, story.id, Buffer.from('<svg/>')), /isn't a picture/);
        channelId = null;
        await assert.rejects(posts.post(admin, story.id, picture), /Pick a news channel/);
        channelId = 'news';
        failing = 50013;
        await assert.rejects(posts.post(admin, story.id, picture), /can't post in the news channel/);
        failing = null;
        assert.equal(messages.size, 0);
        await posts.post(admin, story.id, picture);
        assert.equal(messages.size, 1);
    });

    it('leaves the picture alone when the story is saved, and keeps the coupons up', async () => {
        const story = await news.create(admin, input(true, [{ title: 'Noodles', maxClaims: 3 }]));
        await posts.post(admin, story.id, picture);
        const [c] = story.coupons;
        await news.update(admin, story.id, input(true, [{ ...c, title: 'Free noodles' }], 'New headline'));
        await idle();
        assert.deepEqual(edits, ['m2']);
        assert.equal(messages.get('m2')!.embeds![0].title, 'Free noodles');

        const runner = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Solo' } });
        await coupons.claim(player, c.id, { runnerId: runner.id, crewId: null });
        await idle();
        assert.equal(messages.get('m2')!.embeds![0].fields.find((f) => f.name === 'Left')!.value, '2 of 3');
        await coupons.setOpen(admin, c.id, false);
        await idle();
        assert.equal(messages.get('m2')!.embeds![0].fields.find((f) => f.name === 'Status')!.value, 'Withdrawn');
        assert.deepEqual(messages.get('m2')!.components, []);

        // Taken off: their message goes, the tabloid stays
        await news.update(admin, story.id, input(true));
        await idle();
        assert.deepEqual([...messages.keys()], ['m1']);
    });

    it('posts again when its message was deleted in Discord', async () => {
        const story = await news.create(admin, input(true, [{}]));
        await posts.post(admin, story.id, picture);
        messages.delete('m1');
        await posts.post(admin, story.id, picture);
        assert.deepEqual([...messages.keys()], ['m3', 'm4']);
        messages.delete('m4');
        await posts.post(admin, story.id, picture);
        assert.deepEqual([...messages.keys()], ['m3', 'm5']);
    });

    it('comes down when the story is unpublished or deleted, trying again if Discord was out', async () => {
        const story = await news.create(admin, input(true, [{}]));
        await posts.post(admin, story.id, picture);
        failing = 500;
        await news.update(admin, story.id, input(false));
        await idle();
        assert.equal(messages.size, 2);
        failing = null;
        await news.update(admin, story.id, input(false));
        await idle();
        assert.equal(messages.size, 0);
        assert.equal((await news.get(admin, story.id)).onDiscord, false);

        const other = await news.create(admin, input(true, [{}]));
        await posts.post(admin, other.id, picture);
        await news.delete(admin, other.id);
        await idle();
        assert.equal(messages.size, 0);
    });

    it('says what a coupon gives, who for, when it ends and how many are left', () => {
        const base: CouponOnDiscord = { title: 'Noodles', text: 'On the house.', scope: 'player', ip: null, eb: 1500, dt: null, hqIp: null, endsAt: new Date(2_000_000), maxClaims: 10, open: true, claims: 4 };
        const open = couponMessage([base], 'https://x.test/news/1', 1_000_000);
        assert.equal(open.embeds[0].description, '**1,500eb**\nOn the house.');
        assert.deepEqual(open.embeds[0].fields!.map((f) => [f.name, f.value]), [['Who', 'One per player'], ['Ends', '<t:2000:f> (<t:2000:R>)'], ['Left', '6 of 10']]);
        assert.equal(open.components[0].components[0].url, 'https://x.test/news/1');
        const full = couponMessage([{ ...base, claims: 10 }], 'https://x.test/news/1', 1_000_000);
        assert.equal(full.embeds[0].fields!.at(-1)!.value, 'All gone');
        assert.deepEqual(full.components, []);
    });
});
