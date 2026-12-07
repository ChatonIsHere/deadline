// What a chat message's words can hold besides text, shared by the server, the web and the
// Discord relay. Messages are stored the way Discord writes them where it has a way:
// custom emoji as <:name:id> (<a:name:id> animated), links as plain URLs. Characters have no
// Discord form, so a mention of one is <@r:runner-id>; the relay turns it into a ping of their
// player in the thread. Stickers aren't in the words at all (ChatMessageView.stickers).

/** A custom emoji in a message: <:name:id>, or <a:name:id> for an animated one. */
export const EMOJI_RE = /<(a?):(\w{2,32}):(\d{15,25})>/g;

/** A mention of a character. */
export const MENTION_RE = /<@r:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})>/gi;

export const mentionToken = (runnerId: string) => `<@r:${runnerId}>`;

export interface ChatEmoji {
    id: string;
    name: string;
    animated: boolean;
}

/** Sticker formats, as Discord numbers them. Lottie ones are drawn by Discord's own player, so they show by name. */
export const STICKER_FORMAT = { png: 1, apng: 2, lottie: 3, gif: 4 } as const;

export interface ChatSticker {
    id: string;
    name: string;
    format: number;
}

export const emojiUrl = (e: Pick<ChatEmoji, 'id' | 'animated'>, size = 48) => `https://cdn.discordapp.com/emojis/${e.id}.${e.animated ? 'gif' : 'webp'}?size=${size}`;

/** A sticker's picture, or null for Lottie ones. */
export const stickerUrl = (s: Pick<ChatSticker, 'id' | 'format'>, size = 160) =>
    s.format === STICKER_FORMAT.lottie ? null : `https://media.discordapp.net/stickers/${s.id}.${s.format === STICKER_FORMAT.gif ? 'gif' : 'png'}?size=${size}`;

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Typed text to stored form: "@Alias" or "@handle" for a character in the chat becomes a mention,
 * and ":name:" for one of the server's emoji becomes the emoji. Longer names go first, so
 * "@Mr Hands" isn't taken for "@Mr". Emoji already written out are left alone.
 * (`handle` here is the alias, `slug` the fixed handle.)
 */
export function encodeText(text: string, members: { id: string; handle: string; slug?: string }[], emojis: ChatEmoji[] = []): string {
    let out = text;
    const names = members.flatMap((m) => [m.handle, m.slug].filter((n): n is string => !!n).map((name) => ({ id: m.id, name })));
    for (const m of names.sort((a, b) => b.name.length - a.name.length)) {
        out = out.replace(new RegExp(`(^|[^\\w<])@${escape(m.name)}(?![\\w-])`, 'gi'), (_, before: string) => `${before}${mentionToken(m.id)}`);
    }
    if (emojis.length) {
        const byName = new Map(emojis.map((e) => [e.name.toLowerCase(), e]));
        out = out.replace(/(<a?)?:(\w{2,32}):(\d+>)?/g, (whole, open: string | undefined, name: string, close: string | undefined) => {
            if (open || close) return whole;
            const e = byName.get(name.toLowerCase());
            return e ? `<${e.animated ? 'a' : ''}:${e.name}:${e.id}>` : whole;
        });
    }
    return out;
}

/** Stored form back to what someone would type, for editing: "@Handle" and ":name:". */
export function decodeText(body: string, handleOf: (runnerId: string) => string | undefined): string {
    return body.replace(MENTION_RE, (_, id: string) => `@${handleOf(id.toLowerCase()) ?? 'someone'}`).replace(EMOJI_RE, (_, _a, name: string) => `:${name}:`);
}

/** The runner IDs a message mentions. */
export const mentionedIds = (body: string) => [...new Set([...body.matchAll(MENTION_RE)].map((m) => m[1].toLowerCase()))];

/** Links in a message to the board's runners, fixers, crews and gigs, as paths ("/runners/rook"). The first few. */
export function boardLinks(body: string, boardUrl: string, max = 3): string[] {
    const base = escape(boardUrl.replace(/\/$/, ''));
    // A page itself, not one under it ("/runners/rook/edit")
    const re = new RegExp(`${base}(/(?:runners|fixers|crews|gigs|news)/[\\w%-]+)(?![\\w%/-])`, 'gi');
    return [...new Set([...body.matchAll(re)].map((m) => m[1]))].slice(0, max);
}

/**
 * Out-of-character text as people type it, in Discord or on the web: "((like this))" or
 * "/ooc like this". The words without the marks, or null when it's in character.
 */
export function oocText(text: string): string | null {
    // One pair around the lot: "((a)) and ((b))" is in character
    const wrapped = /^\s*\(\(((?:(?!\)\))[\s\S])*)\)\)\s*$/.exec(text);
    if (wrapped) return wrapped[1].trim();
    const command = /^\s*\/ooc(?:\s+([\s\S]*))?$/i.exec(text);
    return command ? (command[1] ?? '').trim() : null;
}
