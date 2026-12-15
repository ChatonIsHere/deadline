import { ActionRowBuilder, type APIEmbedField, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';
import { BOOKS, CHECK_WITH_GM, checkWithGm, compendiumUrl, type Entry, inPlay, KIND_BY_ID, priceText } from '../shared/compendium';
import { SITE } from './colours';

// /compendium: finding an entry as it's typed, and posting it as a card.

/** Discord lists this many suggestions at most */
const MAX_SUGGESTIONS = 25;
/** As on the site, suggestions start at three letters */
export const MIN_TYPED = 3;

/** How an entry is named in suggestions: "Heavy Pistol (weapon, Core)" */
export const suggestionName = (e: Entry) => cut(`${e.name} (${KIND_BY_ID[e.kind].one}, ${BOOKS[e.sources[0].book].tag})`, 100);
/** What a suggestion sends back: its kind and id */
export const entryKey = (e: Entry) => `${e.kind}/${e.id}`;

/** How well an entry's name fits what's typed: lower is better, undefined is not at all */
function fit(e: Entry, typed: string): number | undefined {
    const name = e.name.toLowerCase();
    if (name === typed) return 0;
    if (name.startsWith(typed)) return 1;
    if (name.split(/[\s\-/(]+/).some((word) => word.startsWith(typed))) return 2;
    if (name.includes(typed)) return 3;
    if (e.aka?.some((a) => a.toLowerCase().includes(typed))) return 4;
    return undefined;
}

/** The entries that fit what's typed, best first: closest name, then books the campaign uses, then shortest */
export function findEntries(entries: readonly Entry[], typed: string, max = MAX_SUGGESTIONS): Entry[] {
    const t = typed.trim().toLowerCase();
    if (t.length < MIN_TYPED) return [];
    return entries
        .flatMap((e) => {
            const score = fit(e, t);
            return score === undefined ? [] : [{ e, score: score * 2 + (inPlay(e) ? 0 : 1) }];
        })
        .sort((a, b) => a.score - b.score || a.e.name.length - b.e.name.length || a.e.name.localeCompare(b.e.name))
        .slice(0, max)
        .map(({ e }) => e);
}

/** The entry a suggestion names, or the best fit for what someone typed and sent without picking one */
export const pickEntry = (entries: readonly Entry[], value: string): Entry | undefined => entries.find((e) => entryKey(e) === value) ?? findEntries(entries, value, 1)[0];

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The quick reference's markup (components/ref-text.tsx) as Discord's: rolls, bold and emphasis stay, links go to the site, tags are plain words */
export const discordRef = (text: string, boardUrl: string) =>
    text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, to: string) => (to.startsWith('/') ? `[${label}](${boardUrl}${to})` : label)).replace(/\{[a-z]+\|([^}]+)\}/g, '$1');

const STAT_ORDER = ['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'] as const;

/** What only some kinds have: an NPC's stat block, a martial art's moves, an architecture's floors... */
function ownFields(e: Entry, ref: (text: string, max: number) => string): APIEmbedField[] {
    const field = (name: string, value: string | undefined, inline = false): APIEmbedField[] => (value ? [{ name, value: ref(value, 1024), inline }] : []);
    switch (e.kind) {
        case 'npcs':
            return [
                // Short-format blocks (Night City 2045) print only some STATs: the rest are 0 and left out
                { name: 'STATs', value: `\`${STAT_ORDER.filter((s) => e.stats[s]).map((s) => `${s} ${e.stats[s]}`).join(' · ')}\``, inline: false },
                { name: 'HP', value: `${e.hp} (Seriously Wounded ${e.seriouslyWounded})`, inline: true },
                { name: 'Death Save', value: String(e.deathSave), inline: true },
                { name: 'SP', value: `head ${e.armor.head} / body ${e.armor.body}${e.armor.text ? ` (${e.armor.text})` : ''}`, inline: true },
                ...field('Weapons', e.weapons.join('; ')),
                ...field('Skills', e.skills),
                ...field('Abilities', e.abilities),
                ...field('Cyberware', e.cyberware),
                ...field('Gear', e.gear),
            ];
        case 'martial-arts':
            return e.moves.slice(0, 10).map((m) => ({ name: cut(`${m.name} (${m.roll})`, 256), value: ref(`*${m.needs}*\n${m.effect}`, 1024), inline: false }));
        case 'net-architectures':
            return [
                ...field(
                    'Floors',
                    e.floors
                        .map((f, i) => {
                            // A branch's floors carry the label the book prints ("7a Dragon"); the main line comes first
                            const [, label, rest] = /^(\d+[a-z])\s+(.*)$/.exec(f) ?? [, String(i + 1), f];
                            return `\`${label.padStart(3)}\` ${rest}`;
                        })
                        .join('\n'),
                ),
                ...field('Control Nodes', e.controls),
            ];
        case 'music':
            return field('Tracks', e.tracks);
        case 'spells':
            return field('Enhanced', e.enhanced);
        default:
            return [];
    }
}

/** Discord turns down a message whose embed is longer than this in all */
const EMBED_MAX = 6000;

/**
 * An entry as a card, as its page on the site shows it: what it is, its facts, what it does, the
 * rest of its parts, any errata, and where it's printed. `by` is whoever made a player's entry.
 */
export function compendiumCard(e: Entry, boardUrl: string, imageUrl: string | null, by?: string) {
    const info = KIND_BY_ID[e.kind];
    const url = `${boardUrl}${compendiumUrl(e.kind, e.id)}`;
    const ref = (text: string, max: number) => cut(discordRef(text, boardUrl), max);
    const price = priceText(e);
    const facts: APIEmbedField[] =
        e.kind === 'npcs'
            ? []
            : [
                  ...info.columns.flatMap(({ label, value }) => {
                      const v = value(e);
                      return v == null || v === '' ? [] : [{ name: label, value: ref(String(v), 1024), inline: true }];
                  }),
                  ...(price ? [{ name: 'Cost', value: cut(price, 1024), inline: true }] : []),
              ];
    const tags = [...(e.tags ?? []), ...(checkWithGm(e) ? [CHECK_WITH_GM] : [])];
    const own = ownFields(e, ref);
    const fields: APIEmbedField[] = [
        // The table's short form of a part shown in full below ("Floors: 7") goes
        ...facts.filter((f) => !own.some((o) => o.name === f.name)),
        ...(tags.length ? [{ name: 'Tags', value: cut(tags.join(', '), 1024), inline: false }] : []),
        ...own,
        ...(e.errata ? [{ name: 'Errata', value: ref(e.errata, 1024), inline: false }] : []),
    ];
    const kindLine = e.kind === 'npcs' ? [info.one, e.category, e.level, e.role] : [info.one, e.category];
    const author = cut(
        kindLine
            .filter(Boolean)
            .join(' · ')
            .replace(/^./, (c) => c.toUpperCase()),
        256,
    );
    const footer = cut(
        [
            e.sources.map((s) => `${BOOKS[s.book].title}${s.page ? ` p. ${s.page}` : ''}`).join(' · ') + (by ? ` by ${by}` : ''),
            !inPlay(e) && "From a book the campaign doesn't use: at the GM's say.",
            checkWithGm(e) && 'Check with the GM first: it may be above the campaign.',
        ]
            .filter(Boolean)
            .join('\n'),
        2048,
    );
    const description = [e.aka?.length && `*Also: ${e.aka.join(', ')}*`, discordRef(e.text, boardUrl)].filter(Boolean).join('\n\n');
    // The text gets what's left once everything else is in, and at least a little: past that, the last parts go
    const size = (list: APIEmbedField[]) => author.length + e.name.length + footer.length + list.reduce((n, f) => n + f.name.length + f.value.length, 0);
    fields.splice(25);
    while (fields.length && size(fields) > EMBED_MAX - 200) fields.pop();
    const rest = size(fields);
    const embed = new EmbedBuilder()
        .setColor(SITE.cyan)
        .setAuthor({ name: author })
        .setTitle(cut(e.name, 256))
        .setURL(url)
        .setDescription(cut(description, Math.max(200, Math.min(4096, EMBED_MAX - rest))) || null)
        .addFields(fields)
        .setFooter({ text: footer });
    // People stand, so a portrait beside the text; things are mostly wide, so underneath
    if (imageUrl) (e.kind === 'npcs' ? embed.setThumbnail(imageUrl) : embed.setImage(imageUrl));
    return { embeds: [embed], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('Open in the compendium').setStyle(ButtonStyle.Link).setURL(url))] };
}
