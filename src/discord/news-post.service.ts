import { BadRequestException, ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type APIEmbed, ButtonStyle, ChannelType, Client, ComponentType, DiscordAPIError, type NewsChannel, RESTJSONErrorCodes, type TextChannel } from 'discord.js';
import sharp from 'sharp';
import { config } from '../config';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { type CouponScope, couponState, type CouponState, givesText, SCOPE_TEXT } from '../shared/rewards';
import type { Me } from '../shared/schemas';
import { newsRef } from '../shared/slug';
import { SITE } from './colours';

type Channel = TextChannel | NewsChannel;
/** Where a story's message is. Stories posted before its coupons were in the same message have them in a second one. */
export interface NewsPostRef {
    discordChannelId: string | null;
    discordMessageId: string | null;
    discordCouponsId: string | null;
}

const NO_POST: NewsPostRef = { discordChannelId: null, discordMessageId: null, discordCouponsId: null };
const REF = { discordChannelId: true, discordMessageId: true, discordCouponsId: true } as const;
const FORMATS: Record<string, string> = { png: 'png', jpeg: 'jpg', webp: 'webp' };

const SHUT: Record<Exclude<CouponState, 'open'>, string> = { draft: 'Not out yet', off: 'Withdrawn', ended: 'Expired', full: 'All gone' };

const codeOf = (err: unknown) => (err instanceof DiscordAPIError ? Number(err.code) : 0);
const isGone = (err: unknown) => ([RESTJSONErrorCodes.UnknownMessage, RESTJSONErrorCodes.UnknownChannel] as number[]).includes(codeOf(err));
const isBarred = (err: unknown) => ([RESTJSONErrorCodes.MissingAccess, RESTJSONErrorCodes.MissingPermissions] as number[]).includes(codeOf(err));

export interface CouponOnDiscord {
    id: string;
    title: string;
    text: string;
    scope: string;
    ip: number | null;
    eb: number | null;
    dt: number | null;
    hqIp: number | null;
    endsAt: Date | null;
    maxClaims: number | null;
    open: boolean;
    claims: number;
}

/**
 * A story as its message: the headline linking to it, its tabloid (`image`, a file on the
 * message), and a field and a Claim button for each coupon. The buttons are answered in
 * coupon.interactions.ts; one that can't be claimed any more is greyed out.
 */
export function storyMessage(story: { headline: string; url: string; image: string }, coupons: CouponOnDiscord[], now = Date.now()) {
    const states = coupons.map((c) => couponState({ endsAt: c.endsAt?.getTime() ?? null, maxClaims: c.maxClaims, open: c.open }, c.claims, true, now));
    const embed: APIEmbed = {
        color: SITE.red,
        title: story.headline,
        url: story.url,
        image: { url: `attachment://${story.image}` },
        fields: coupons.map((c, i) => {
            const state = states[i];
            const ends = c.endsAt && Math.floor(c.endsAt.getTime() / 1000);
            const left = c.maxClaims !== null && `${(c.maxClaims - c.claims).toLocaleString('en-GB')} of ${c.maxClaims.toLocaleString('en-GB')} left`;
            const terms = [SCOPE_TEXT[c.scope as CouponScope].replace(/^./, (l) => l.toUpperCase()), ...(state === 'open' ? [ends && `ends <t:${ends}:R>`, left] : [`**${SHUT[state]}**`])];
            return { name: `Coupon: ${c.title}`, value: [`**${givesText(c)}**`, c.text, terms.filter(Boolean).join(' · ')].filter(Boolean).join('\n') };
        }),
    };
    const buttons = coupons.map((c, i) => ({
        type: ComponentType.Button as const,
        style: ButtonStyle.Success as const,
        // Which one, when there are several
        label: coupons.length > 1 ? `Claim ${c.title}` : 'Claim',
        custom_id: `coupon/claim/${c.id}`,
        disabled: states[i] !== 'open',
    }));
    return { embeds: [embed], components: buttons.length ? [{ type: ComponentType.ActionRow as const, components: buttons }] : [], allowedMentions: { parse: [] } };
}

/**
 * Night City Today in Discord: a story as one message with its tabloid (drawn in the admin's
 * browser) and its coupons, in the news channel picked in Settings. Posted once: posting again
 * edits what's there. The coupons keep up by themselves; the picture and headline change when it's sent again.
 */
@Injectable()
export class NewsPostService {
    private readonly logger = new Logger(NewsPostService.name);
    /** One thing at a time to a story's messages, so two at once don't post it twice */
    private readonly queues = new Map<string, Promise<unknown>>();
    private readonly waiting = new Set<string>();

    constructor(
        private readonly prisma: PrismaService,
        @Inject(Client) private readonly client: Client,
        private readonly settings: SettingsService,
    ) {}

    /** Posts a published story, or updates what's posted. Admins only. */
    async post(user: Me, articleId: string, picture: Buffer): Promise<void> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins post the news.');
        const { format } = await sharp(picture)
            .metadata()
            .catch(() => ({ format: undefined }));
        const ext = format && FORMATS[format];
        if (!ext) throw new BadRequestException("That isn't a picture.");
        await this.queued(articleId, async () => {
            const row = await this.story(articleId);
            if (!row) throw new NotFoundException('No such article.');
            if (!row.publishedAt) throw new BadRequestException('Publish it first.');
            const image = `night-city-today-${newsRef(row)}.${ext}`;
            const message = { ...this.message(row, row.headline, image), files: [{ attachment: picture, name: image, description: row.headline }] };
            try {
                if (row.discordChannelId && row.discordMessageId) {
                    const channel = await this.channel(row.discordChannelId);
                    const edited = channel && (await channel.messages.edit(row.discordMessageId, { ...message, attachments: [] }).catch(ifGone));
                    if (channel) await this.dropOld(channel, articleId, row.discordCouponsId);
                    if (edited) return;
                    // Deleted in Discord: a new one
                    await this.save(articleId, NO_POST);
                }
                const to = this.settings.get().newsChannelId;
                if (!to) throw new BadRequestException('Pick a news channel in Settings first.');
                const channel = await this.channel(to);
                if (!channel) throw new BadRequestException("The news channel isn't there any more. Pick another in Settings.");
                const sent = await channel.send(message);
                await this.save(articleId, { discordChannelId: to, discordMessageId: sent.id, discordCouponsId: null });
            } catch (err) {
                if (isBarred(err)) throw new BadRequestException("The bot can't post in the news channel. Give it View Channel, Send Messages, Embed Links and Attach Files there.");
                if (err instanceof DiscordAPIError) {
                    this.logger.error(`Couldn't post story ${articleId}: ${err}`);
                    throw new BadRequestException("Discord wouldn't take it. Try again in a minute.");
                }
                throw err;
            }
        });
    }

    /** What the posted coupons say, brought up to date after a claim or an edit. In the background, and several at once count as one. */
    refresh(articleId: string): void {
        if (this.waiting.has(articleId)) return;
        this.waiting.add(articleId);
        this.queued(articleId, () => {
            this.waiting.delete(articleId);
            return this.putCoupons(articleId);
        }).catch((err) => this.logger.warn(`Couldn't update the coupons of story ${articleId}: ${err}`));
    }

    /** Takes a story that isn't out any more off Discord. If that fails its messages are kept track of, and the next save tries again. */
    takeDown(articleId: string): Promise<void> {
        return this.queued(articleId, async () => {
            const row = await this.prisma.newsArticle.findUnique({ where: { id: articleId }, select: { ...REF, publishedAt: true } });
            // Published again while this waited
            if (!row || row.publishedAt) return;
            await this.erase(row);
            await this.save(articleId, NO_POST);
        }).catch((err) => this.logger.error(`Couldn't take story ${articleId} off Discord: ${err}`));
    }

    /** Takes down the messages of a story that's been deleted. */
    deleted(articleId: string, ref: NewsPostRef): Promise<void> {
        return this.queued(articleId, () => this.erase(ref)).catch((err) => this.logger.error(`Couldn't take deleted story ${articleId} off Discord: ${err}`));
    }

    private async erase({ discordChannelId, discordMessageId, discordCouponsId }: NewsPostRef) {
        const channel = discordChannelId && (await this.channel(discordChannelId));
        if (!channel) return;
        for (const id of [discordCouponsId, discordMessageId]) if (id) await this.drop(channel, id);
    }

    /** Its coupons as they are now, on the message there is. The headline and picture stay as they were posted. */
    private async putCoupons(articleId: string) {
        const row = await this.story(articleId);
        if (!row?.publishedAt || !row.discordChannelId || !row.discordMessageId) return;
        const channel = await this.channel(row.discordChannelId);
        const posted = channel && (await channel.messages.fetch({ message: row.discordMessageId, force: true }).catch(ifGone));
        if (!posted) return;
        // An embed's picture is only in its link: https://cdn.discordapp.com/.../night-city-today-x.png?...
        const link = posted.embeds[0]?.image?.url;
        const image = link ? decodeURIComponent(new URL(link).pathname.split('/').pop()!) : posted.attachments.first()?.name;
        if (!image) return;
        // Without `attachments`, the message keeps the file it has
        await channel.messages.edit(posted.id, this.message(row, posted.embeds[0]?.title ?? row.headline, image)).catch(ifGone);
        await this.dropOld(channel, articleId, row.discordCouponsId);
    }

    private story(id: string) {
        return this.prisma.newsArticle.findUnique({ where: { id }, include: { coupons: { orderBy: { position: 'asc' }, include: { _count: { select: { claims: true } } } } } });
    }

    private message(row: NonNullable<Awaited<ReturnType<NewsPostService['story']>>>, headline: string, image: string) {
        return storyMessage(
            { headline, url: `${config.PUBLIC_URL}/news/${newsRef(row)}`, image },
            row.coupons.map(({ _count, ...c }) => ({ ...c, claims: _count.claims })),
        );
    }

    /** The second message coupons used to be in */
    private async dropOld(channel: Channel, articleId: string, couponsId: string | null) {
        if (!couponsId) return;
        await this.drop(channel, couponsId);
        await this.save(articleId, { discordCouponsId: null });
    }

    /** Where it is, without counting as an edit of the story. It can have been deleted meanwhile. */
    private async save(id: string, ref: Partial<NewsPostRef>) {
        const row = await this.prisma.newsArticle.findUnique({ where: { id }, select: { updatedAt: true } });
        if (row) await this.prisma.newsArticle.updateMany({ where: { id }, data: { ...ref, updatedAt: row.updatedAt } });
    }

    private async channel(id: string): Promise<Channel | null> {
        const channel = await this.client.channels.fetch(id).catch(ifGone);
        return channel?.type === ChannelType.GuildText || channel?.type === ChannelType.GuildAnnouncement ? channel : null;
    }

    private async drop(channel: Channel, messageId: string) {
        await channel.messages.delete(messageId).catch(ifGone);
    }

    private queued<T>(articleId: string, work: () => Promise<T>): Promise<T> {
        const next = (this.queues.get(articleId) ?? Promise.resolve()).then(work, work);
        this.queues.set(articleId, next);
        const done = () => void (this.queues.get(articleId) === next && this.queues.delete(articleId));
        next.then(done, done);
        return next;
    }
}

/** For a message or channel someone deleted in Discord: null. Anything else still fails. */
function ifGone(err: unknown): null {
    if (isGone(err)) return null;
    throw err;
}
