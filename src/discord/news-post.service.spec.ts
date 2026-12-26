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
import { type CouponOnDiscord, NewsPostService, storyMessage } from './news-post.service';

const admin = { id: 'admin', name: 'Admin', isAdmin: true } as Me;
const player = { id: 'a', name: 'A', isAdmin: false } as Me;
const discordError = (code: number) => new DiscordAPIError({ code, message: 'no' }, code, 404, 'GET', 'https://discord.test', {});

interface Sent {
    files?: { name: string; description: string }[];
    attachments?: unknown[];
    embeds: { title: string; url: string; image: { url: string }; fields: { name: string; value: string }[] }[];
    components: { components: { label: string; custom_id: string; disabled: boolean }[] }[];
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
                // As Discord has it: an embed's picture is a link, not an attachment
                fetch: async ({ message: id }: { message: string }) => {
                    const m = messages.get(id);
                    if (!m) throw discordError(10008);
                    const name = m.embeds[0].image.url.replace('attachment://', '');
                    return { id, embeds: [{ title: m.embeds[0].title, image: { url: `https://cdn.discordapp.com/attachments/1/2/${name}?ex=1&is=2` } }], attachments: new Map() };
                },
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

    it('posts one embed, once: linked headline, tabloid, and a field and button for each coupon', async () => {
        const story = await news.create(admin, input(true, [{ title: 'Noodles' }, { title: 'Medkit', scope: 'crew', eb: null, hqIp: 5 }]));
        assert.equal(story.onDiscord, false);
        await Promise.all([posts.post(admin, story.id, picture), posts.post(admin, story.id, picture)]);
        assert.deepEqual([...messages.keys()], ['m1']);
        const { embeds, components, files } = messages.get('m1')!;
        assert.equal(embeds.length, 1);
        assert.equal(embeds[0].title, 'Free stuff');
        assert.match(embeds[0].url, new RegExp(`/news/${story.ref}$`));
        assert.equal(embeds[0].image.url, `attachment://${files![0].name}`);
        assert.deepEqual(embeds[0].fields.map((f) => f.name), ['Coupon: Noodles', 'Coupon: Medkit']);
        assert.deepEqual(components[0].components.map((b) => [b.label, b.custom_id]), story.coupons.map((c) => [`Claim ${c.title}`, `coupon/claim/${c.id}`]));
        const now = await news.get(admin, story.id);
        assert.deepEqual([now.onDiscord, now.updatedAt], [true, story.updatedAt]);
        assert.equal((await news.get(player, story.id)).onDiscord, undefined);
    });

    it('posts no buttons without coupons, and only what is published, by admins, with a channel and a picture', async () => {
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
        assert.deepEqual(messages.get('m1')!.components, []);
    });

    it('leaves the picture and headline alone when the story is saved, and keeps the coupons up', async () => {
        const story = await news.create(admin, input(true, [{ title: 'Noodles', maxClaims: 3 }]));
        await posts.post(admin, story.id, picture);
        const image = messages.get('m1')!.embeds[0].image.url;
        const [c] = story.coupons;
        const field = () => messages.get('m1')!.embeds[0].fields[0];
        await news.update(admin, story.id, input(true, [{ ...c, title: 'Free noodles' }], 'New headline'));
        await idle();
        const saved = messages.get('m1')!;
        assert.deepEqual([saved.embeds[0].title, saved.embeds[0].image.url, saved.files, saved.attachments, field().name], ['Free stuff', image, undefined, undefined, 'Coupon: Free noodles']);

        const runner = await prisma.runner.create({ data: { ownerId: 'a', handle: 'Vex', slug: 'vex', role: 'Solo' } });
        await coupons.claim(player, c.id, { runnerId: runner.id, crewId: null });
        await idle();
        assert.match(field().value, /2 of 3 left/);
        await coupons.setOpen(admin, c.id, false);
        await idle();
        assert.match(field().value, /Withdrawn/);
        assert.equal(messages.get('m1')!.components[0].components[0].disabled, true);

        await news.update(admin, story.id, input(true));
        await idle();
        assert.deepEqual([messages.get('m1')!.embeds[0].fields, messages.get('m1')!.components], [[], []]);
        await posts.post(admin, story.id, picture);
        assert.equal(messages.get('m1')!.embeds[0].title, 'Free stuff');
    });

    it('offers who a coupon can be claimed for, and says why not', async () => {
        const story = await news.create(admin, input(true, [{ title: 'One' }, { title: 'All', scope: 'runner' }, { title: 'Crew', scope: 'crew', eb: null, hqIp: 5 }, { title: 'Off', open: false }]));
        const [one, all, crew, off] = story.coupons.map((c) => c.id);
        assert.deepEqual((await coupons.options(player, one)).options, []);
        const make = (slug: string, more = {}) => prisma.runner.create({ data: { ownerId: 'a', handle: slug, slug, role: 'Solo', ...more } });
        const [vex, jax] = [await make('vex'), await make('jax')];
        await make('old', { status: 'dead' });
        assert.deepEqual((await coupons.options(player, one)).options.map((o) => o.id), [vex.id, jax.id]);
        assert.deepEqual(await coupons.options(player, all), { scope: 'runner', options: [] });
        await assert.rejects(coupons.options(player, crew), /founder/);
        await assert.rejects(coupons.options(player, off), /withdrawn/);
        await coupons.claim(player, one, { runnerId: vex.id, crewId: null });
        await assert.rejects(coupons.options(player, one), /Already claimed/);
        const wolves = await prisma.crew.create({ data: { name: 'Wolves', slug: 'wolves', ownerId: 'a', ranks: ['Boss'], members: { create: { runnerId: vex.id, rank: 'Boss' } } } });
        assert.deepEqual((await coupons.options(player, crew)).options, [{ id: wolves.id, name: 'Wolves' }]);
    });

    it('posts again when its message was deleted in Discord, and tidies up a coupon message from before', async () => {
        const story = await news.create(admin, input(true, [{}]));
        await posts.post(admin, story.id, picture);
        messages.set('old', messages.get('m1')!);
        await prisma.newsArticle.update({ where: { id: story.id }, data: { discordCouponsId: 'old' } });
        messages.delete('m1');
        await posts.post(admin, story.id, picture);
        assert.deepEqual([...messages.keys()], ['m2']);
    });

    it('comes down when the story is unpublished or deleted, trying again if Discord was out', async () => {
        const story = await news.create(admin, input(true, [{}]));
        await posts.post(admin, story.id, picture);
        failing = 500;
        await news.update(admin, story.id, input(false));
        await idle();
        assert.equal(messages.size, 1);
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
        const base: CouponOnDiscord = { id: '1', title: 'Noodles', text: 'On the house.', scope: 'player', ip: null, eb: 1500, dt: null, hqIp: null, endsAt: new Date(2_000_000), maxClaims: 10, open: true, claims: 4 };
        const show = (c: CouponOnDiscord) => storyMessage({ headline: 'X', url: 'https://x.test/news/1', image: 'a.png' }, [c], 1_000_000);
        const open = show(base);
        assert.equal(open.embeds[0].fields![0].value, '**1,500eb**\nOn the house.\nOne per player · ends <t:2000:R> · 6 of 10 left');
        assert.deepEqual([open.components[0].components[0].label, open.components[0].components[0].disabled], ['Claim', false]);
        const full = show({ ...base, claims: 10 });
        assert.match(full.embeds[0].fields![0].value, /One per player · \*\*All gone\*\*$/);
        assert.equal(full.components[0].components[0].disabled, true);
    });
});
