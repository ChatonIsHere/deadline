import { HttpException, Injectable, Logger, UseInterceptors } from '@nestjs/common';
import { type AutocompleteInteraction, type ChatInputCommandInteraction, LabelBuilder, MessageFlags, ModalBuilder, TextInputBuilder, TextInputStyle } from 'discord.js';
import {
    AutocompleteInterceptor,
    IntegerOption,
    Button,
    type ButtonContext,
    ComponentParam,
    Context,
    createCommandGroupDecorator,
    MessageCommand,
    type MessageCommandContext,
    Modal,
    type ModalContext,
    ModalParam,
    Options,
    SlashCommand,
    type SlashCommandContext,
    StringOption,
    Subcommand,
} from 'necord';
import { BankService } from '../bank/bank.service';
import { CacheService } from '../cache/cache.service';
import { type Actor, canTalkOoc, ChatsService, senderHandle, speakable } from '../chats/chats.service';
import { config } from '../config';
import { decodeText, oocText } from '../shared/chat-text';
import { MAX_BANK_AMOUNT, MAX_BANK_NOTE, MAX_CHAT_NAME, MAX_MESSAGE } from '../shared/schemas';
import { isUuid } from '../shared/slug';
import { ChatRelayService, type Pending, pendingKey } from './chat-relay.service';
import { InCharacterService } from './in-character.service';
import { lineMessage } from './colours';
import { voice } from './voice';
import { eb } from '../shared/money';

const short = (text: string) => (text.length > 100 ? `${text.slice(0, 99)}…` : text);

/** Suggestions for /dm: characters to message, characters to speak as, and in a thread, the ones you have there. */
@Injectable()
class CharacterSuggestions extends AutocompleteInterceptor {
    constructor(
        private readonly chats: ChatsService,
        private readonly relay: ChatRelayService,
    ) {
        super();
    }

    async transformOptions(interaction: AutocompleteInteraction) {
        const focused = interaction.options.getFocused(true);
        const typed = String(focused.value);
        const user = await this.relay.actor(interaction.user.id);
        const sub = interaction.options.getSubcommand(false);
        let choices: { name: string; value: string }[] = [];
        if (focused.name === 'as' && sub !== 'new') {
            // In a thread: the characters they can speak as there
            const chat = interaction.channel?.isThread() ? await this.chats.byThread(interaction.channelId) : null;
            choices = chat ? speakable(user, chat).filter((r) => r.handle.toLowerCase().includes(typed.toLowerCase())).map((r) => ({ name: short(r.handle), value: r.id })) : [];
        } else {
            const side = focused.name === 'as' ? 'as' : 'to';
            choices = (await this.chats.characters(user, side, typed)).map((r) => ({ name: short(r.isNpc ? `${r.handle} (NPC)` : r.handle), value: r.id }));
        }
        return interaction.respond(choices.slice(0, 25));
    }
}

/** Suggestions for /dm pay: the accounts the character you speak as here holds. */
@Injectable()
class AccountSuggestions extends AutocompleteInterceptor {
    constructor(
        private readonly chats: ChatsService,
        private readonly relay: ChatRelayService,
        private readonly bank: BankService,
    ) {
        super();
    }

    async transformOptions(interaction: AutocompleteInteraction) {
        const typed = String(interaction.options.getFocused(true).value).toLowerCase();
        const user = await this.relay.actor(interaction.user.id);
        const chat = interaction.channel?.isThread() ? await this.chats.byThread(interaction.channelId) : null;
        const as = chat ? await speaker(this.chats, user, chat) : undefined;
        const accounts = as ? (await this.bank.choices(user)).filter((a) => a.runnerId === as.id && a.name.toLowerCase().includes(typed)) : [];
        return interaction.respond(accounts.slice(0, 25).map((a) => ({ name: short(`${a.name} (${eb(a.balance)})${a.primary ? ' ★' : ''}`), value: a.id })));
    }
}

/** Who someone speaks as in a chat: their only character there, or the one they picked. */
async function speaker(chats: ChatsService, user: Actor, chat: NonNullable<Awaited<ReturnType<ChatsService['byThread']>>>) {
    const options = speakable(user, chat);
    if (options.length === 1) return options[0];
    const voiced = await chats.voice(chat.id, user.id);
    return options.find((r) => r.id === voiced);
}

class PayOptions {
    @IntegerOption({ name: 'amount', description: 'How much, in eb', required: true, min_value: 1, max_value: MAX_BANK_AMOUNT })
    amount: number;
    @StringOption({ name: 'for', description: "What it's for", required: true, max_length: MAX_BANK_NOTE })
    note: string;
    @StringOption({ name: 'account', description: 'Which account it comes out of, if your character banks', required: false, autocomplete: true })
    account?: string;
}

class NewOptions {
    @StringOption({ name: 'to', description: 'Who to message. Start typing an alias or handle.', required: true, autocomplete: true })
    to: string;
    @StringOption({ name: 'as', description: 'Which of your characters is speaking. Needed if you have more than one.', required: false, autocomplete: true })
    as?: string;
    @StringOption({ name: 'and', description: 'Someone else, for a group chat', required: false, autocomplete: true })
    and?: string;
    @StringOption({ name: 'and2', description: 'Someone else, for a group chat', required: false, autocomplete: true })
    and2?: string;
    @StringOption({ name: 'and3', description: 'Someone else, for a group chat', required: false, autocomplete: true })
    and3?: string;
    @StringOption({ name: 'name', description: "A group chat's name", required: false, max_length: MAX_CHAT_NAME })
    name?: string;
}

class AsOptions {
    @StringOption({ name: 'as', description: 'Which of your characters speaks when you type here', required: true, autocomplete: true })
    as: string;
}

class SayOptions {
    @StringOption({ name: 'as', description: 'Which character says it', required: true, autocomplete: true })
    as: string;
    @StringOption({ name: 'text', description: 'What they say', required: true, max_length: MAX_MESSAGE })
    text: string;
}

class OocOptions {
    @StringOption({ name: 'text', description: 'What you say, as yourself', required: true, max_length: MAX_MESSAGE })
    text: string;
}

class AddOptions {
    @StringOption({ name: 'who', description: 'Start typing an alias or handle', required: true, autocomplete: true })
    who: string;
}

class LeaveOptions {
    @StringOption({ name: 'as', description: 'Which of your characters leaves. Needed if you have more than one here.', required: false, autocomplete: true })
    as?: string;
}

const DmCommand = createCommandGroupDecorator({ name: 'dm', description: 'Chats between characters, here and on the web' });

/**
 * /dm and the message menus for chat threads. Everything goes through ChatsService, so the
 * rules are the web's. Answers are private.
 */
@DmCommand()
@Injectable()
export class ChatInteractions {
    private readonly logger = new Logger(ChatInteractions.name);

    constructor(
        private readonly chats: ChatsService,
        private readonly relay: ChatRelayService,
        private readonly cache: CacheService,
        private readonly bank: BankService,
        private readonly ic: InCharacterService,
    ) {}

    /** Opens your direct chat with someone (or starts a group with several) and links its thread. */
    @UseInterceptors(CharacterSuggestions)
    @Subcommand({ name: 'new', description: 'Message a character, or start a group chat' })
    async new(@Context() [interaction]: SlashCommandContext, @Options() options: NewOptions) {
        await this.run(interaction, async () => {
            const user = await this.relay.actor(interaction.user.id);
            const own = await this.chats.characters(user, 'as');
            const as = options.as ? await this.pick(options.as, own) : own.length === 1 ? own[0].id : undefined;
            if (!as) return own.length ? 'say which of your characters is speaking, with `as`.' : "you need an active character first. make one on the web.";
            const others = await this.chats.characters(user, 'to');
            const recipientIds: string[] = [];
            for (const typed of [options.to, options.and, options.and2, options.and3]) {
                if (!typed) continue;
                const id = await this.pick(typed, others);
                if (!id) return `no character called "${typed}".`;
                recipientIds.push(id);
            }
            const summary = await this.chats.create(user, { asRunnerId: as, recipientIds, name: options.name?.trim() || null });
            const chat = await this.chats.find(summary.id);
            const thread = chat && (await this.relay.ensureThread(chat));
            const web = `${config.PUBLIC_URL}/messages/${summary.id}`;
            return thread ? `**${summary.title}**: <#${thread.id}> (or [on the web](${web})).` : `**${summary.title}** is [on the web](${web}). chats only reach Discord once an admin picks a DM channel.`;
        });
    }

    /** Which character you are when you type in this thread. */
    @UseInterceptors(CharacterSuggestions)
    @Subcommand({ name: 'as', description: 'Pick which of your characters speaks when you type in this chat' })
    async as(@Context() [interaction]: SlashCommandContext, @Options() { as }: AsOptions) {
        await this.run(interaction, async () => {
            const { user, chat } = await this.here(interaction);
            const runner = speakable(user, chat).find((r) => r.id === as || r.handle.toLowerCase() === as.trim().toLowerCase());
            if (!runner) return "you can't speak as that character here.";
            await this.chats.setVoice(chat.id, user.id, runner.id);
            return `you're **${runner.handle}** in this chat now.`;
        });
    }

    /** One message as another of your characters, without changing who you are here. */
    @UseInterceptors(CharacterSuggestions)
    @Subcommand({ name: 'say', description: 'Send one message here as a different character' })
    async say(@Context() [interaction]: SlashCommandContext, @Options() { as, text }: SayOptions) {
        await this.run(interaction, async () => {
            const { user, chat } = await this.here(interaction);
            const runner = speakable(user, chat).find((r) => r.id === as || r.handle.toLowerCase() === as.trim().toLowerCase());
            if (!runner) return "you can't speak as that character here.";
            // A slash command's text pings nobody, so the posted copy does
            await this.chats.send(user, chat.id, { asRunnerId: runner.id, body: await this.relay.fromDiscord(chat, text.trim()), imageIds: [], stickerIds: [] });
            return `sent as **${runner.handle}**.`;
        });
    }

    @UseInterceptors(CharacterSuggestions)
    @Subcommand({ name: 'add', description: 'Bring another character into this group chat' })
    async add(@Context() [interaction]: SlashCommandContext, @Options() { who }: AddOptions) {
        await this.run(interaction, async () => {
            const { user, chat } = await this.here(interaction);
            const id = await this.pick(who, await this.chats.characters(user, 'to'));
            if (!id) return `no character called "${who}".`;
            const summary = await this.chats.addMember(user, chat.id, id);
            return `**${summary.members.find((m) => m.id === id)?.handle}** is in the chat.`;
        });
    }

    @UseInterceptors(CharacterSuggestions)
    @Subcommand({ name: 'leave', description: 'Take one of your characters out of this group chat' })
    async leave(@Context() [interaction]: SlashCommandContext, @Options() { as }: LeaveOptions) {
        await this.run(interaction, async () => {
            const { user, chat } = await this.here(interaction);
            const mine = chat.members.map((m) => m.runner).filter((r) => r.ownerId === user.id || (user.isAdmin && !r.ownerId));
            const runner = as ? mine.find((r) => r.id === as || r.handle.toLowerCase() === as.trim().toLowerCase()) : mine.length === 1 ? mine[0] : undefined;
            if (!runner) return mine.length ? 'say which character leaves, with `as`.' : "you've no character in this chat.";
            await this.chats.leave(user, chat.id, runner.id);
            return `**${runner.handle}** left the chat.`;
        });
    }

    /** Sends money in a direct chat, as the character you speak as here. */
    @UseInterceptors(AccountSuggestions)
    @Subcommand({ name: 'pay', description: 'Send money to the other character in this direct chat' })
    async pay(@Context() [interaction]: SlashCommandContext, @Options() { amount, note, account }: PayOptions) {
        await this.run(interaction, async () => {
            const { user, chat } = await this.here(interaction);
            if (chat.kind !== 'direct') return 'money can only be sent in a direct chat.';
            const as = await speaker(this.chats, user, chat);
            if (!as) return speakable(user, chat).length ? 'pick who you are here first, with `/dm as`.' : "you can't speak in this chat.";
            let fromAccountId: string | null = null;
            if (account) {
                const mine = (await this.bank.choices(user)).filter((a) => a.runnerId === as.id);
                fromAccountId = (isUuid(account) ? mine.find((a) => a.id === account) : mine.find((a) => a.name.toLowerCase() === account.trim().toLowerCase()))?.id ?? null;
                if (!fromAccountId) return `**${as.handle}** has no account called "${account}".`;
            }
            const message = await this.chats.send(user, chat.id, { asRunnerId: as.id, body: '', imageIds: [], stickerIds: [], transfer: { amount, note: note.trim(), fromAccountId } });
            return `sent ${eb(amount)} to **${message.transfer?.to.handle}** as **${as.handle}**.`;
        });
    }

    /** The answer to "speak as which character?": sends the held message, and remembers the pick for this chat. */
    @Button('chat/as/:token/:runner')
    async speakAs(@Context() [interaction]: ButtonContext, @ComponentParam('token') token: string, @ComponentParam('runner') runnerId: string) {
        const pending = await this.cache.get<Pending>(pendingKey(token));
        if (!pending) return interaction.reply({ ...lineMessage(voice.error('that message timed out. send it again.')), flags: MessageFlags.Ephemeral });
        if (pending.userId !== interaction.user.id) return interaction.reply({ ...lineMessage(voice.error("that's someone else's question.")), flags: MessageFlags.Ephemeral });
        try {
            const user = await this.relay.actor(interaction.user.id);
            await this.chats.setVoice(pending.chatId, user.id, runnerId);
            await this.cache.del(pendingKey(token));
            await this.relay.sendFrom(user, pending.chatId, runnerId, pending);
            const handle = 'label' in interaction.component ? interaction.component.label : null;
            await interaction.reply({ ...lineMessage(voice.chat(`you're **${handle ?? 'them'}** in this chat now. \`/dm as\` changes it.`)), flags: MessageFlags.Ephemeral });
            await interaction.message.delete().catch(() => undefined);
        } catch (err) {
            await interaction.reply({ ...lineMessage(explain(err, this.logger)), flags: MessageFlags.Ephemeral });
        }
    }

    /** Players can't edit the webhook's copies of their messages, so this does it for them. */
    @MessageCommand({ name: 'Edit message' })
    async editMenu(@Context() [interaction]: MessageCommandContext) {
        const message = await this.chats.byDiscordMessage(interaction.targetMessage.id);
        const post = message ? null : await this.ic.post(interaction.targetMessage.id);
        if (post) {
            if (post.userId !== interaction.user.id) return interaction.reply({ ...lineMessage(voice.error('you can only edit your own messages.')), flags: MessageFlags.Ephemeral });
            const text = new TextInputBuilder().setCustomId('body').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(2000).setValue(interaction.targetMessage.content.slice(0, 2000));
            const modal = new ModalBuilder()
                .setCustomId(`ic/edit/${post.messageId}`)
                .setTitle(`Edit ${interaction.targetMessage.author.username}'s message`.slice(0, 45))
                .addLabelComponents(new LabelBuilder().setLabel('Message').setTextInputComponent(text));
            return interaction.showModal(modal);
        }
        if (!message || message.deletedAt) return interaction.reply({ ...lineMessage(voice.error("that isn't a chat message.")), flags: MessageFlags.Ephemeral });
        if (message.sentBy !== interaction.user.id) return interaction.reply({ ...lineMessage(voice.error('you can only edit your own messages.')), flags: MessageFlags.Ephemeral });
        // As it would be typed: "@Handle" and ":name:", turned back when it's saved
        const typed = decodeText(message.body, await this.chats.handles(message.body));
        const body = new TextInputBuilder().setCustomId('body').setStyle(TextInputStyle.Paragraph).setRequired(!message.transfer).setMaxLength(MAX_MESSAGE).setValue(typed.slice(0, MAX_MESSAGE));
        const modal = new ModalBuilder()
            .setCustomId(`chat/edit/${message.id}`)
            .setTitle(`Edit ${senderHandle(message)}'s message`.slice(0, 45))
            .addLabelComponents(new LabelBuilder().setLabel('Message').setTextInputComponent(body));
        await interaction.showModal(modal);
    }

    @Modal('chat/edit/:id')
    async edited(@Context() [interaction]: ModalContext, @ModalParam('id') id: string) {
        try {
            const message = isUuid(id) ? await this.chats.messageById(id) : null;
            if (!message) throw new Error('gone');
            const chat = await this.chats.find(message.chatId);
            if (!chat) throw new Error('gone');
            const body = await this.relay.fromDiscord(chat, interaction.fields.getTextInputValue('body').trim());
            await this.chats.edit(await this.relay.actor(interaction.user.id), message.chatId, id, body);
            await interaction.reply({ ...lineMessage(voice.chat('edited.')), flags: MessageFlags.Ephemeral });
        } catch (err) {
            await interaction.reply({ ...lineMessage(explain(err, this.logger)), flags: MessageFlags.Ephemeral });
        }
    }

    @Modal('ic/edit/:id')
    async icEdited(@Context() [interaction]: ModalContext, @ModalParam('id') id: string) {
        try {
            await this.ic.edit(await this.ic.actor(interaction.user.id), id, interaction.fields.getTextInputValue('body').trim());
            await interaction.reply({ ...lineMessage(voice.chat('edited.')), flags: MessageFlags.Ephemeral });
        } catch (err) {
            await interaction.reply({ ...lineMessage(err instanceof Error && !(err instanceof HttpException) ? voice.error(err.message) : explain(err, this.logger)), flags: MessageFlags.Ephemeral });
        }
    }

    @MessageCommand({ name: 'Delete message' })
    async deleteMenu(@Context() [interaction]: MessageCommandContext) {
        try {
            if (await this.ic.post(interaction.targetMessage.id)) {
                await this.ic.remove(await this.ic.actor(interaction.user.id), interaction.targetMessage.id).catch((err: Error) => {
                    throw new HttpException(err.message, 400);
                });
                return interaction.reply({ ...lineMessage(voice.chat('deleted.')), flags: MessageFlags.Ephemeral });
            }
            const message = await this.chats.byDiscordMessage(interaction.targetMessage.id);
            if (!message || message.deletedAt) return interaction.reply({ ...lineMessage(voice.error("that isn't a chat message.")), flags: MessageFlags.Ephemeral });
            await this.chats.remove(await this.relay.actor(interaction.user.id), message.chatId, message.id);
            await interaction.reply({ ...lineMessage(voice.chat('deleted, here and on the web.')), flags: MessageFlags.Ephemeral });
        } catch (err) {
            await interaction.reply({ ...lineMessage(explain(err, this.logger)), flags: MessageFlags.Ephemeral });
        }
    }

    /** The chat whose thread the command was used in. */
    private async here(interaction: ChatInputCommandInteraction) {
        const chat = interaction.channel?.isThread() ? await this.chats.byThread(interaction.channelId) : null;
        if (!chat) throw new HttpException("use this in a chat's thread.", 400);
        const user: Actor = await this.relay.actor(interaction.user.id);
        return { user, chat };
    }

    /** A suggested ID, or a typed handle, among these characters. */
    private async pick(typed: string, among: { id: string; handle: string }[]): Promise<string | undefined> {
        if (isUuid(typed)) return among.find((r) => r.id === typed.toLowerCase())?.id;
        return among.find((r) => r.handle.toLowerCase() === typed.trim().toLowerCase())?.id;
    }

    /** Runs a command and answers privately with how it went. */
    private async run(interaction: ChatInputCommandInteraction, action: () => Promise<string>) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        try {
            await interaction.editReply(lineMessage(voice.chat(await action())));
        } catch (err) {
            await interaction.editReply(lineMessage(explain(err, this.logger)));
        }
    }
}

/**
 * /ooc in a chat's thread: one message from the player, out of character. Typing "((like this))"
 * in the thread does the same. It goes under the character they speak as there (or their first; an
 * admin with none there talks as themselves),
 * marked OOC, and the web tucks it away after a day.
 */
@Injectable()
export class OocCommand {
    private readonly logger = new Logger(OocCommand.name);

    constructor(
        private readonly chats: ChatsService,
        private readonly relay: ChatRelayService,
    ) {}

    @SlashCommand({ name: 'ooc', description: "Say something out of character in this chat's thread" })
    async ooc(@Context() [interaction]: SlashCommandContext, @Options() { text }: OocOptions) {
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        try {
            const chat = interaction.channel?.isThread() ? await this.chats.byThread(interaction.channelId) : null;
            if (!chat) throw new HttpException("use this in a chat's thread.", 400);
            const user = await this.relay.actor(interaction.user.id);
            const as = (await speaker(this.chats, user, chat)) ?? speakable(user, chat)[0];
            if (!as && !canTalkOoc(user, chat)) throw new HttpException("you can't speak in this chat.", 403);
            const words = oocText(text) ?? text;
            await this.chats.send(user, chat.id, { asRunnerId: as?.id ?? null, body: await this.relay.fromDiscord(chat, words.trim()), imageIds: [], stickerIds: [], ooc: true });
            await interaction.editReply(lineMessage(voice.chat('sent, out of character.')));
        } catch (err) {
            await interaction.editReply(lineMessage(explain(err, this.logger)));
        }
    }
}

function explain(err: unknown, logger: Logger) {
    if (err instanceof HttpException) return voice.error(err.message.charAt(0).toLowerCase() + err.message.slice(1));
    logger.error(err);
    return voice.error(voice.broken);
}
