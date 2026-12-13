import { z } from 'zod';

// Mentions in free-form text: gigs, runners, fixers, crews and news stories, wherever the board
// takes a description or a story. They're stored as markdown links to the record by its ID,
// "[@Rook](/runners/<id>)", so they read the same in markdown and plain text, and keep working
// when the record is renamed. (Chat has its own way to ping a character: see chat-text.ts.)

export const MENTION_KINDS = { gigs: 'Gig', runners: 'Runner', fixers: 'Fixer', crews: 'Crew', news: 'News' } as const;
export type MentionKind = keyof typeof MENTION_KINDS;

const LINK = String.raw`\[@([^\]\n]+)\]\((/(?:gigs|runners|fixers|crews|news)/[\w-]+)\)`;
/** A mention anywhere in text: its label, then the page it's of. A new one each time, for its place in the text. */
export const mentionRe = () => new RegExp(LINK, 'g');
/** A mention with a line to itself: it shows as a card. */
const CARD_RE = new RegExp(`^[ \\t]*${LINK}[ \\t]*$`, 'gm');

/** Longest a mention's label gets, so a long headline doesn't fill the text */
const MAX_LABEL = 60;
/** A record's name as a mention can hold it: nothing that means something in markdown. */
export const mentionLabel = (name: string) => {
    const plain = name.replace(/[[\]()<>*`~\\@|]/g, '').replace(/\s+/g, ' ').trim();
    return plain.length > MAX_LABEL ? `${plain.slice(0, MAX_LABEL - 1).trimEnd()}…` : plain || 'record';
};
export const mentionLink = (label: string, path: string) => `[@${label}](${path})`;

/** The text as it's read and typed: mentions as "@Rook". */
export const shownText = (text: string) => text.replace(mentionRe(), '@$1');
/** How long it is to whoever's writing: a mention counts as its name, not its address. */
export const shownLength = (text: string) => shownText(text).length;

/** The mentions in a text, by the label each shows. */
export const mentionsIn = (text: string) => new Map([...text.matchAll(mentionRe())].map((m) => [m[1], m[2]]));

/** Typed text back to how it's stored: "@Rook" becomes the mention it was picked as. Longer names first, so "@Rook Vale" isn't taken for "@Rook". */
export function storedText(shown: string, mentions: Map<string, string>): string {
    if (!mentions.size) return shown;
    const names = [...mentions.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return shown.replace(new RegExp(`@(${names.join('|')})(?![\\p{L}\\p{N}_])`, 'gu'), (_, label: string) => mentionLink(label, mentions.get(label)!));
}

/** A text in pieces: what's written, and the mentions on a line of their own, which show as cards. */
export function cardParts(text: string): ({ text: string } | { label: string; path: string })[] {
    const parts: ({ text: string } | { label: string; path: string })[] = [];
    const words = (piece: string) => {
        const trimmed = piece.replace(/^\s*\n|\n\s*$/g, '');
        if (trimmed.trim()) parts.push({ text: trimmed });
    };
    let at = 0;
    for (const m of text.matchAll(CARD_RE)) {
        words(text.slice(at, m.index));
        parts.push({ label: m[1], path: m[2] });
        at = m.index + m[0].length;
    }
    words(text.slice(at));
    return parts;
}

/** What someone's typing after an @, before the caret, and where the @ is. Null when they aren't. */
export function mentionBeing(before: string): { start: number; query: string } | null {
    const m = /(?:^|[\s("'])@((?:[^\s@][^@\n]{0,39})?)$/.exec(before);
    return m && { start: before.length - m[1].length - 1, query: m[1] };
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ' };

/** For Discord, whose links need the board's whole address. Where that's more than `max`, mentions are only their names; then it's cut. The rich text editor writes & and < as &amp; and &lt;, which Discord would show. */
export function discordText(written: string, boardUrl: string, max: number): string {
    const text = written.replace(/&(amp|lt|gt|quot|nbsp);/g, (_, name: string) => ENTITIES[name]);
    const linked = text.replace(mentionRe(), (_, label: string, path: string) => `[@${label}](${boardUrl}${path})`);
    if (linked.length <= max) return linked;
    const plain = shownText(text);
    return plain.length > max ? `${plain.slice(0, max - 1)}…` : plain;
}

/** Room for the addresses of mentions, past what someone's written */
export const MENTION_ROOM = 4_000;
/** Text that can hold mentions, up to `max` characters as whoever wrote it sees it. */
export const prose = (max: number) =>
    z
        .string()
        .trim()
        .max(max + MENTION_ROOM)
        .refine((s) => shownLength(s) <= max, `${max.toLocaleString('en-GB')} characters at most`);
