import { Inject, Injectable, Logger, UseInterceptors } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
    type AnyThreadChannel,
    type AutocompleteInteraction,
    ButtonStyle,
    ChannelType,
    Client,
    ComponentType,
    type GuildBasedChannel,
    type Message,
    MessageFlags,
    type Webhook,
} from 'discord.js';
import { AutocompleteInterceptor, Button, type ButtonContext, ComponentParam, Context, type ContextOf, createCommandGroupDecorator, On, Options, type SlashCommandContext, StringOption, Subcommand } from 'necord';
import type { Runner } from '@prisma/client';
import { zonesOf } from '../auth/zones';
import { CacheService } from '../cache/cache.service';
import type { Actor } from '../chats/chats.service';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { oocText } from '../shared/chat-text';
import { thumbFile } from '../shared/images';
import { wallTime } from '../shared/time';
import { StorageService } from '../storage/storage.service';
import { hookName } from './chat-relay.service';
import { lineMessage } from './colours';
import { MembersService } from './members.service';
import { voice } from './voice';

const WEBHOOK_NAME = 'Deadline';
/** Discord's limit on a message's text */
const MAX_CONTENT = 2000;
/** How long the "speak as which character?" picker waits */
const PROMPT_SECONDS = 60;
/** How long the daily "speaking as" line stays */
const NOTICE_MS = 8_000;

/** Messages waiting for their player to pick who's speaking, in the order typed. */
interface Waiting {
    userId: string;
    channelId: string;
    messageIds: string[];
    promptId?: string;
}
const waitingKey = (token: string) => `ic-waiting:${token}`;
const askingKey = (userId: string, channelId: string) => `ic-asking:${userId}:${channelId}`;

const short = (text: string) => (text.length > 100 ? `${text.slice(0, 99)}…` : text);

/** Today, on a player's own clock. */
function dayOf(tz: string, now = Date.now()) {
    const w = wallTime(now, tz);
    return `${w.year}-${String(w.month).padStart(2, '0')}-${String(w.day).padStart(2, '0')}`;
}

/** Splits text into pieces Discord takes, at a line break or a space where it can. */
export function pieces(text: string, max = MAX_CONTENT): string[] {
    const out: string[] = [];
    let rest = text;
    while (rest.length > max) {
        const cut = Math.max(rest.lastIndexOf('\n', max), rest.lastIndexOf(' ', max));
        const at = cut > max / 2 ? cut : max;
        out.push(rest.slice(0, at));
        rest = rest.slice(at).replace(/^[\n ]/, '');
    }
    if (rest) out.push(rest);
    return out;
}

/**
 * The in-character category (Settings): in its channels, their threads and forum posts, what a
 * player types is reposted as the character they speak as there, through a webhook, and theirs
 * deleted. Each channel and thread remembers its own character; `/ic as` changes it. With only
 * one character there's nothing to ask. With several and none picked yet, a picker only they can
 * answer holds what they typed until they do. Once a day per channel, a line that goes away
 * says who they are there. "((like this))" stays as the player.
 */
@Injectable()
export class InCharacterService {
    private readonly logger = new Logger(InCharacterService.name);
    /** Each channel's webhook, by the channel's ID (a thread's goes through its parent's) */
    private readonly hooks = new Map<string, Webhook>();

    constructor(
        @Inject(Client) private readonly client: Client,
        private readonly prisma: PrismaService,
        private readonly settings: SettingsService,
        private readonly storage: StorageService,
        private readonly cache: CacheService,
        private readonly members: MembersService,
    ) {}

    /** Where a channel sits: in the category (itself, or the channel its thread is in), or null. */
    place(channel: GuildBasedChannel | null | undefined): { hookChannelId: string; threadId?: string } | null {
        const { icCategoryId, dmChannelId } = this.settings.get();
        if (!icCategoryId || !channel) return null;
        if (channel.isThread()) {
            const parent = channel.parent;
            if (!parent || parent.parentId !== icCategoryId || parent.id === dmChannelId) return null;
            return { hookChannelId: parent.id, threadId: channel.id };
        }
        if (channel.parentId !== icCategoryId || channel.id === dmChannelId) return null;
        if (channel.type !== ChannelType.GuildText && channel.type !== ChannelType.GuildAnnouncement) return null;
        return { hookChannelId: channel.id };
    }

    async actor(userId: string): Promise<Actor> {
        return (await this.members.me(userId)) ?? { id: userId, isAdmin: false };
    }

    /** Who someone can speak as: their own active characters, and for admins the NPCs too. */
    characters(user: Actor, typed = '', own = false): Promise<Runner[]> {
        return this.prisma.runner.findMany({
            where: {
                status: 'active',
                ...(user.isAdmin && !own ? { OR: [{ ownerId: user.id }, { ownerId: null }] } : { ownerId: user.id }),
                ...(typed && { handle: { contains: typed, mode: 'insensitive' as const } }),
            },
            orderBy: [{ ownerId: { sort: 'asc', nulls: 'last' } }, { handle: 'asc' }],
            take: 25,
        });
    }

    private canSpeakAs(user: Actor, r: Pick<Runner, 'ownerId' | 'status'>) {
        return r.status === 'active' && (r.ownerId === user.id || (user.isAdmin && !r.ownerId));
    }

    /** Sets who someone is in a channel or thread, counting as today's reminder. */
    async setVoice(user: Actor, channelId: string, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner || !this.canSpeakAs(user, runner)) throw new Error("you can't speak as that character.");
        const today = dayOf((await zonesOf(this.prisma, [user.id])).get(user.id)!);
        await this.prisma.icVoice.upsert({
            where: { userId_channelId: { userId: user.id, channelId } },
            create: { userId: user.id, channelId, runnerId, confirmedOn: today },
            update: { runnerId, confirmedOn: today },
        });
        return runner;
    }

    @On('messageCreate')
    async onMessage(@Context() [message]: ContextOf<'messageCreate'>) {
        if (message.author.bot || message.webhookId || message.system || !message.inGuild()) return;
        const place = this.place(message.channel);
        if (!place) return;
        // Out of character, stickers and polls stay as they are
        if (oocText(message.content) !== null || message.stickers.size || message.poll) return;
        if (!message.content && !message.attachments.size) return;
        try {
            await this.received(message);
        } catch (err) {
            this.logger.error(`Couldn't repost a message in character in ${message.channelId}: ${err}`);
        }
    }

    private async received(message: Message<true>) {
        const user = await this.actor(message.author.id);
        const said = await this.prisma.icVoice.findUnique({ where: { userId_channelId: { userId: user.id, channelId: message.channelId } }, include: { runner: true } });
        if (said && this.canSpeakAs(user, said.runner)) {
            await this.repost(message, said.runner, user.id);
            await this.remind(message, said.runner, user, said.confirmedOn);
            return;
        }
        const own = await this.characters(user, '', true);
        // No characters of their own: they're typing as themselves (a GM picks an NPC with /ic as)
        if (!own.length) return;
        if (own.length === 1) {
            await this.repost(message, own[0], user.id);
            await this.remind(message, own[0], user, null);
            return;
        }
        await this.ask(message, own);
    }

    /** Once a day per channel: a line that goes away, saying who they are here. */
    private async remind(message: Message<true>, runner: Runner, user: Actor, confirmedOn: string | null) {
        const today = dayOf((await zonesOf(this.prisma, [user.id])).get(user.id)!);
        if (confirmedOn === today) return;
        await this.prisma.icVoice.upsert({
            where: { userId_channelId: { userId: user.id, channelId: message.channelId } },
            create: { userId: user.id, channelId: message.channelId, runnerId: runner.id, confirmedOn: today },
            update: { confirmedOn: today },
        });
        const sent = await message.channel
            .send({ content: `-# <@${user.id}> you're speaking as **${runner.handle}** here. \`/ic as\` changes it.`, allowedMentions: { parse: [] } })
            .catch(() => null);
        if (sent) setTimeout(() => void sent.delete().catch(() => undefined), NOTICE_MS).unref();
    }

    /** Asks which character is speaking, holding this message (and any typed meanwhile) until they pick. */
    private async ask(message: Message<true>, options: Runner[]) {
        const userId = message.author.id;
        const asking = await this.cache.get<string>(askingKey(userId, message.channelId));
        const held = asking ? await this.cache.get<Waiting>(waitingKey(asking)) : null;
        if (asking && held) {
            await this.cache.set(waitingKey(asking), { ...held, messageIds: [...held.messageIds, message.id] } satisfies Waiting, PROMPT_SECONDS);
            return;
        }
        const token = randomUUID();
        const rows = [];
        for (let i = 0; i < Math.min(options.length, 25); i += 5) {
            rows.push({
                type: ComponentType.ActionRow as const,
                components: options.slice(i, i + 5).map((r) => ({ type: ComponentType.Button as const, style: ButtonStyle.Secondary, label: r.handle.slice(0, 80), custom_id: `ic/as/${token}/${r.id}` })),
            });
        }
        const prompt = await message.channel.send({
            content: `<@${userId}> speak as which character here? (just you can answer; \`/ic as\` changes it later)`,
            components: rows,
            allowedMentions: { users: [userId] },
        });
        await this.cache.set(waitingKey(token), { userId, channelId: message.channelId, messageIds: [message.id], promptId: prompt.id } satisfies Waiting, PROMPT_SECONDS);
        await this.cache.set(askingKey(userId, message.channelId), token, PROMPT_SECONDS);
        // Unanswered, what they typed stays as it is
        setTimeout(() => void prompt.delete().catch(() => undefined), PROMPT_SECONDS * 1000).unref();
    }

    /** The answer to the picker: remembers it here and reposts what was held. Returns the character's handle. */
    async picked(token: string, userId: string, runnerId: string, channel: GuildBasedChannel | null): Promise<string> {
        const held = await this.cache.get<Waiting>(waitingKey(token));
        if (!held) throw new Error('that timed out. type it again.');
        if (held.userId !== userId) throw new Error("that's someone else's question.");
        const user = await this.actor(userId);
        const runner = await this.setVoice(user, held.channelId, runnerId);
        await this.cache.del(waitingKey(token));
        await this.cache.del(askingKey(userId, held.channelId));
        if (channel?.isTextBased()) {
            for (const id of held.messageIds) {
                const message = await channel.messages.fetch(id).catch(() => null);
                if (message) await this.repost(message as Message<true>, runner, userId);
            }
            if (held.promptId) await channel.messages.delete(held.promptId).catch(() => undefined);
        }
        return runner.handle;
    }

    /**
     * Posts a message again as a character, then deletes theirs. If the post fails (files too
     * big for a webhook, say), theirs stays.
     */
    private async repost(message: Message<true>, runner: Runner, userId: string) {
        const place = this.place(message.channel);
        if (!place) return;
        const webhook = await this.webhook(place.hookChannelId);
        if (!webhook) return;
        let text = message.content;
        if (message.reference?.messageId) {
            const to = await message.fetchReference().catch(() => null);
            if (to) text = `-# ↪ ${to.webhookId ? to.author.username : (to.member?.displayName ?? to.author.displayName)}: ${to.url}\n${text}`;
        }
        const parts = pieces(text);
        const files = message.attachments.map((a) => ({ attachment: a.url, name: a.name, description: a.description ?? undefined }));
        const count = Math.max(parts.length, 1);
        try {
            for (let i = 0; i < count; i++) {
                const last = i === count - 1;
                const sent = await webhook.send({
                    threadId: place.threadId,
                    username: hookName(runner.handle),
                    avatarURL: runner.imageId ? this.storage.url(thumbFile(runner.imageId)) : undefined,
                    content: parts[i] || undefined,
                    files: last ? files : [],
                    // Their own message pinged whoever it mentions already
                    allowedMentions: { parse: [] },
                });
                await this.prisma.icPost.create({ data: { messageId: sent.id, channelId: place.hookChannelId, threadId: place.threadId ?? null, userId, runnerId: runner.id } });
            }
        } catch (err) {
            if ((err as { code?: number }).code === 10015) this.hooks.delete(place.hookChannelId);
            this.logger.warn(`Couldn't post as ${runner.handle} in ${message.channelId}, so the message stays: ${err}`);
            return;
        }
        await message.delete().catch(() => undefined);
    }

    // Editing and deleting posts made as characters

    post(messageId: string) {
        return this.prisma.icPost.findUnique({ where: { messageId } });
    }

    async edit(user: Actor, messageId: string, content: string) {
        const post = await this.post(messageId);
        if (!post) throw new Error("that isn't a post made as a character.");
        if (post.userId !== user.id) throw new Error('you can only edit your own messages.');
        const webhook = await this.webhook(post.channelId);
        if (!webhook) throw new Error("the bot can't reach that channel.");
        await webhook.editMessage(messageId, { threadId: post.threadId ?? undefined, content: content.slice(0, MAX_CONTENT), allowedMentions: { parse: [] } });
    }

    async remove(user: Actor, messageId: string) {
        const post = await this.post(messageId);
        if (!post) throw new Error("that isn't a post made as a character.");
        if (post.userId !== user.id && !user.isAdmin) throw new Error('you can only delete your own messages.');
        const webhook = await this.webhook(post.channelId);
        if (!webhook) throw new Error("the bot can't reach that channel.");
        await webhook.deleteMessage(messageId, post.threadId ?? undefined).catch((err) => {
            // Already gone is fine
            if ((err as { code?: number }).code !== 10008) throw err;
        });
        await this.prisma.icPost.delete({ where: { messageId } }).catch(() => undefined);
    }

    /** The bot's webhook in a channel, made the first time. */
    private async webhook(channelId: string): Promise<Webhook | null> {
        const known = this.hooks.get(channelId);
        if (known) return known;
        const channel = await this.client.channels.fetch(channelId).catch(() => null);
        if (!channel || !('fetchWebhooks' in channel)) return null;
        try {
            const hooks = await channel.fetchWebhooks();
            const webhook = hooks.find((h) => h.name === WEBHOOK_NAME && h.owner?.id === this.client.user?.id) ?? (await channel.createWebhook({ name: WEBHOOK_NAME, reason: 'Deadline: in character' }));
            this.hooks.set(channelId, webhook as Webhook);
            return webhook as Webhook;
        } catch (err) {
            this.logger.warn(`No webhook in ${channelId} (needs Manage Webhooks): ${err}`);
            return null;
        }
    }
}

/** Suggestions for /ic as: the characters you can speak as. */
@Injectable()
class IcSuggestions extends AutocompleteInterceptor {
    constructor(private readonly ic: InCharacterService) {
        super();
    }

    async transformOptions(interaction: AutocompleteInteraction) {
        const typed = String(interaction.options.getFocused(true).value);
        const user = await this.ic.actor(interaction.user.id);
        const choices = (await this.ic.characters(user, typed)).map((r) => ({ name: short(r.ownerId ? r.handle : `${r.handle} (NPC)`), value: r.id }));
        return interaction.respond(choices);
    }
}

class IcAsOptions {
    @StringOption({ name: 'character', description: 'Which of your characters speaks when you type in this channel or thread', required: true, autocomplete: true })
    character: string;
}

const IcCommand = createCommandGroupDecorator({ name: 'ic', description: 'Speaking in character in the in-character channels' });

/** /ic and the picker's buttons. Answers are private. */
@IcCommand()
@Injectable()
export class InCharacterInteractions {
    constructor(private readonly ic: InCharacterService) {}

    @UseInterceptors(IcSuggestions)
    @Subcommand({ name: 'as', description: 'Pick which character speaks when you type in this channel or thread' })
    async as(@Context() [interaction]: SlashCommandContext, @Options() { character }: IcAsOptions) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        try {
            const channel = interaction.channel as GuildBasedChannel | null;
            if (!this.ic.place(channel)) throw new Error('use this in a channel or thread of the in-character category.');
            const user = await this.ic.actor(interaction.user.id);
            let runnerId = character;
            if (!/^[0-9a-f-]{36}$/i.test(character)) {
                const found = (await this.ic.characters(user, character.trim())).find((r) => r.handle.toLowerCase() === character.trim().toLowerCase());
                if (!found) throw new Error("you can't speak as that character.");
                runnerId = found.id;
            }
            const runner = await this.ic.setVoice(user, interaction.channelId, runnerId);
            const where = (channel as AnyThreadChannel | null)?.isThread() ? 'this thread' : 'this channel';
            await interaction.editReply(lineMessage(voice.chat(`you're **${runner.handle}** in ${where} now.`)));
        } catch (err) {
            await interaction.editReply(lineMessage(voice.error((err as Error).message)));
        }
    }

    @Button('ic/as/:token/:runner')
    async picked(@Context() [interaction]: ButtonContext, @ComponentParam('token') token: string, @ComponentParam('runner') runnerId: string) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        try {
            const handle = await this.ic.picked(token, interaction.user.id, runnerId, interaction.channel as GuildBasedChannel | null);
            await interaction.editReply(lineMessage(voice.chat(`you're **${handle}** here now. \`/ic as\` changes it.`)));
        } catch (err) {
            await interaction.editReply(lineMessage(voice.error((err as Error).message)));
        }
    }
}
