import { type APIEmbed, type APIEmbedField, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, StringSelectMenuBuilder } from 'discord.js';
import { DANGER } from '../shared/gig-danger';
import type { FixerCut, Payout } from '../gigs/debrief.service';
import { type CutNow, percentText } from '../shared/admin-cut';
import { periodName, signed } from '../shared/downtime';
import { groupSlots, slotCount } from '../shared/slots';
import { discordText } from '../shared/mentions';
import { type GigView, payRange, type RunnerCard } from '../shared/schemas';
import { layoutEmbeds, packEmbeds, toMessages } from './embed-pack';
import type { EmojiLookup } from './emoji.service';
import { COLOURS, lineEmbed, SITE } from './colours';
import { plainStars, type Said, voice } from './voice';

/** "2,000eb", or the eb emoji followed by the number when it's uploaded. */
export function money(amount: number, emoji: EmojiLookup): string {
    const n = amount.toLocaleString('en-GB');
    const eb = emoji('eb');
    return eb ? `${eb} ${n}` : `${n}eb`;
}

/**
 * "€$ 2,000", or a range when secondary objectives pay bonuses: "€$ 2,000 – 2,500". A + on
 * the end means per-each bonuses can take it higher.
 */
export function payText(gig: GigView, emoji: EmojiLookup): string {
    const { min, max, open } = payRange(gig);
    return (max > min ? `${money(min, emoji)} – ${max.toLocaleString('en-GB')}` : money(min, emoji)) + (open ? '+' : '') + (gig.splitPay ? ' split' : ' per head');
}

/** A secondary objective's bonus: "+€$ 500", or "+€$ 50 each" when it's paid per time. */
const bonusText = (o: GigView['objectives'][number], emoji: EmojiLookup) => (o.bonus ? ` · +${money(o.bonus, emoji)}${o.each ? ' each' : ''}` : '');

/** The primary objective: one part with its pay on the line, or a list of parts and the pay under them. */
function primaryText(gig: GigView, emoji: EmojiLookup, icon: string): string {
    const parts = gig.primaryObjective;
    const pay = `${money(gig.pay, emoji)}${gig.splitPay ? ' split' : ''}`;
    if (parts.length === 1) return `${icon} ${parts[0]} · ${pay}`.trim();
    return [...parts.map((p) => `${icon} ${p}`.trim()), `**Pays** ${pay}`].join('\n');
}

export const openSlots = (gig: GigView) => gig.slots.filter((s) => !s.runner).length;

/** The gig with what it mentions linked to the board, as Discord needs. Nothing's cut: these are the limits they're written to. */
const linked = (gig: GigView, boardUrl: string): GigView => ({
    ...gig,
    brief: discordText(gig.brief, boardUrl, 4000),
    primaryObjective: gig.primaryObjective.map((p) => discordText(p, boardUrl, 800)),
    objectives: gig.objectives.map((o) => ({ ...o, text: discordText(o.text, boardUrl, 800) })),
    summary: gig.summary && discordText(gig.summary, boardUrl, 4000),
    operation: gig.operation && { ...gig.operation, teams: gig.operation.teams.map((t) => linked({ ...t, brief: cut(t.brief, 300) }, boardUrl)) },
});

const cut = (text: string, max = 1024) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

/** The GM's summary and the crew's rewards, once a gig is complete. */
function debriefFields(gig: GigView, emoji: EmojiLookup): APIEmbedField[] {
    if (gig.status !== 'completed' || !gig.crewRewards) return [];
    const r = gig.crewRewards;
    const runners = gig.slots.filter((s) => s.runner).length;
    const rewards = [r.eb ? `${money(r.eb, emoji)}${gig.splitPay ? ` split between ${runners}` : ''}` : '', r.ip ? `${r.ip} IP` : '', r.hqIp ? `${r.hqIp} HQ IP` : '', r.text ?? ''].filter(Boolean);
    const extra = gig.runnerRewards.map((x) => `**${x.runner.handle}**: ${[x.share ? money(x.share, emoji) : '', x.eb ? `+${money(x.eb, emoji)}` : '', x.ip ? `+${x.ip} IP` : '', x.hqIp ? `+${x.hqIp} HQ IP` : '', x.text ?? ''].filter(Boolean).join(' · ')}`);
    const hq = gig.crewHqIp.map((c) => `**${c.crew.name}**: +${c.hqIp} HQ IP`);
    return [
        ...(gig.summary ? [{ name: 'Debrief', value: gig.summary }] : []),
        ...(rewards.length || extra.length ? [{ name: 'Crew rewards', value: [rewards.join(' · ') || 'none', ...extra].join('\n') }] : []),
        ...(hq.length ? [{ name: 'HQ IP', value: cut(hq.join('\n')) }] : []),
    ];
}

/**
 * The forum post. `first` is the starter message: the brief as the description, the
 * details as fields, and the buttons. Nothing gets cut: whatever doesn't fit Discord's
 * limits goes in `more`, follow-up messages in the thread.
 */
/**
 * The pictures already uploaded to a message. Discord leaves anything an embed shows out of the
 * message's attachments, so they're read from the embeds' links: .../attachments/<channel>/<id>/<name>.
 */
export function embedUploads(embeds: { image: { url: string } | null; thumbnail: { url: string } | null }[]): { id: string; name: string }[] {
    return embeds.flatMap((e) => [e.image, e.thumbnail]).flatMap((picture) => {
        const [, id, name] = /\/attachments\/\d+\/(\d+)\/([^/?]+)/.exec(picture?.url ?? '') ?? [];
        return id ? [{ id, name }] : [];
    });
}

export function gigMessage(plain: GigView, emoji: EmojiLookup, boardUrl: string, images: { gig: string | null; fixer: string | null } = { gig: null, fixer: null }) {
    const gig = linked(plain, boardUrl);
    const icon = (name: string, fallback = '') => emoji(name) || fallback;
    const typeIcon = gig.type ? emoji(`type_${gig.type.toLowerCase().replace(/\W+/g, '_')}`) : '';

    // Once a time is set, say who has confirmed. Before that everyone is just interested.
    const runnerLine = (s: GigView['slots'][number], at = gig.sessionAt) => {
        if (!s.runner) return `${icon('slot_open', '□')} open${s.unlimited ? ', no limit' : ''}`;
        const state = at && s.state !== 'confirmed' ? ` · *${s.state}*` : '';
        return `${icon('slot_filled', '▣')} **${s.runner.handle}**${state}`;
    };
    // One field per crew (and one for anyone), side by side, with how many of its slots are taken
    const slotFields: APIEmbedField[] = groupSlots(gig.slots).map((group) => ({
        name: `${group.crew ? group.crew.name : 'Freelance'} · ${slotCount(group.slots)}`,
        value: group.slots.map((s) => runnerLine(s)).join('\n'),
        inline: true,
    }));
    const active = gig.status === 'open' || gig.status === 'closed';

    const fields: APIEmbedField[] = [
        { name: 'Fixer', value: `${icon('fixer')} ${gig.fixerName}`.trim(), inline: true },
        { name: 'Location', value: `${icon('location')} ${gig.location}`.trim(), inline: true },
        { name: 'Pay', value: payText(gig, emoji), inline: true },
        ...(gig.type ? [{ name: 'Type', value: `${typeIcon} ${gig.type}`.trim(), inline: true }] : []),
        ...(gig.danger ? [{ name: 'Danger', value: DANGER[gig.danger].name, inline: true }] : []),
        ...operationFields(gig, emoji),
        ...(gig.primaryObjective.length ? [{ name: 'Primary objective', value: primaryText(gig, emoji, icon('objective', '-')) }] : []),
        ...(gig.objectives.length
            ? [
                  {
                      name: 'Secondary objectives',
                      // Undisclosed ones keep their place in the list, but not what they are or pay
                      value: gig.objectives.map((o) => `${icon('bonus', '-')} ${o.secret ? '`[ NOT DISCLOSED ]`' : `${o.text}${bonusText(o, emoji)}`}`).join('\n'),
                  },
              ]
            : []),
        ...debriefFields(gig, emoji),
    ];
    const signupFields: APIEmbedField[] = gig.operation ? teamFields(gig.operation.teams, runnerLine, emoji) : [
        { name: 'Session', value: gig.sessionAt ? voice.when(gig.sessionAt, gig.sessionEndAt) : 'Not scheduled yet. Sign up to show interest.' },
        ...slotFields,
        ...(gig.reserves.length ? [{ name: 'Reserves', value: gig.reserves.map((r, i) => `${i + 1}. ${r.handle}`).join('\n') }] : []),
    ];

    // Two embeds: the job (brief, details, picture), then sign-ups (session, crew) with the status underneath
    const colour = { color: COLOURS[gig.status] };
    const head: APIEmbed = {
        ...colour,
        title: gig.name,
        url: `${boardUrl}/gigs/${gig.ref}`,
        description: gig.brief,
        // Footers can't hold links, so the link to the board goes on the author line, which can
        author: { name: gig.operation ? 'Gig board // Operation' : 'Gig board', url: `${boardUrl}/gigs`, icon_url: `${boardUrl}/logo.png` },
        thumbnail: images.fixer ? { url: images.fixer } : undefined,
        image: images.gig ? { url: images.gig } : undefined,
    };
    const signups: APIEmbed = { ...colour, title: gig.operation ? 'Teams' : 'Sign-ups', footer: { text: voice.footer(gig.status) }, timestamp: new Date(gig.createdAt).toISOString() };
    const [embeds, ...more] = toMessages([...layoutEmbeds(head, fields, colour), ...layoutEmbeds(signups, signupFields, colour)]);

    // Full gigs still take sign-ups: they go on the reserves.
    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
            .setCustomId(`gig/join/${gig.id}`)
            .setLabel(gig.sessionAt ? 'Take the job' : "I'm interested")
            .setStyle(ButtonStyle.Primary)
            .setDisabled(gig.status !== 'open'),
        ...(gig.sessionAt ? [confirmButton(gig.id).setDisabled(!active)] : []),
        dropButton(gig.id).setDisabled(!active),
        new ButtonBuilder().setLabel('Open on board').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/gigs/${gig.ref}`),
    );

    return { first: { embeds, components: gig.operation ? operationButtons(gig, gig.operation.teams, boardUrl) : [buttons] }, more: more.map((embeds) => ({ embeds })) };
}

/**
 * The last message in a finished gig's thread: the GM's summary, the rewards and who went.
 * The post itself keeps the same details in its fields.
 */
export function debriefMessages(plain: GigView, emoji: EmojiLookup, boardUrl: string): { embeds: APIEmbed[] }[] {
    const gig = linked(plain, boardUrl);
    const crew = gig.slots.filter((s) => s.runner).map((s) => `**${s.runner!.handle}**`);
    const fields: APIEmbedField[] = [
        ...debriefFields(gig, emoji).filter((f) => f.name !== 'Debrief'),
        ...(crew.length ? [{ name: 'Crew', value: crew.join(', ') }] : []),
    ];
    const head: APIEmbed = { color: COLOURS.completed, title: `Debrief // ${gig.name}`, description: gig.summary ?? undefined };
    const [first, ...more] = packEmbeds(head, fields, { color: COLOURS.completed });
    return [first, ...more].map((embeds) => ({ embeds }));
}

/** What an Operation asks of whoever signs up, and its bonus. */
function operationFields(gig: GigView, emoji: EmojiLookup): APIEmbedField[] {
    const o = gig.operation;
    if (!o) return [];
    const entry = [o.inviteOnly && 'Invite only', o.needRoles.length > 0 && o.needRoles.join(' or '), o.minIp && `${o.minIp.toLocaleString('en-GB')} IP earned`].filter(Boolean).join(' · ');
    return [
        ...(entry ? [{ name: 'Requires', value: entry, inline: true }] : []),
        ...(o.conditions.length ? [{ name: 'Conditions', value: o.conditions.join(' · ') }] : []),
        ...(o.allBonus ? [{ name: 'Every team succeeds', value: `+${money(o.allBonus, emoji)}${gig.splitPay ? ' split' : ' each'}`, inline: true }] : []),
    ];
}

/** An Operation's teams, a field each: when they play, what's theirs and who's on them. */
function teamFields(teams: GigView[], runnerLine: (s: GigView['slots'][number], at: number | null) => string, emoji: EmojiLookup): APIEmbedField[] {
    return teams.map((t) => {
        const state = t.status === 'completed' ? (t.team?.failed ? 'didn\'t pull it off' : 'done') : t.status === 'cancelled' ? 'called off' : t.sessionAt ? voice.when(t.sessionAt, t.sessionEndAt) : 'not scheduled yet';
        const own = [
            t.pay > 0 && `Hazard pay: +${money(t.pay, emoji)}${t.splitPay ? ' split' : ''}`,
            ...t.objectives.map((o) => `${emoji('bonus') || '-'} ${o.secret ? '`[ NOT DISCLOSED ]`' : `${o.text}${bonusText(o, emoji)}`}`),
        ];
        const crew = t.slots.map((s) => `${runnerLine(s, t.sessionAt)}${s.crew && !s.runner ? ` (${s.crew.name})` : ''}`);
        const reserves = t.reserves.length ? [`Reserves: ${t.reserves.map((r) => r.handle).join(', ')}`] : [];
        const lines = [state, t.brief, ...own, ...(t.status === 'cancelled' ? [] : [...crew, ...reserves])].filter(Boolean);
        return { name: `${t.team?.name ?? t.name} · ${slotCount(t.slots)}`, value: cut(lines.join('\n')) };
    });
}

/** A button to join each team, then the usual ones, which find the team a player is on by themselves. */
function operationButtons(gig: GigView, teams: GigView[], boardUrl: string): ActionRowBuilder<ButtonBuilder>[] {
    const live = gig.status === 'open' || gig.status === 'closed';
    const going = teams.filter((t) => t.status === 'open' || t.status === 'closed');
    const join = going.map((t) =>
        new ButtonBuilder()
            .setCustomId(`gig/join/${t.id}`)
            .setLabel(`Join ${t.team?.name ?? t.name}`)
            .setStyle(ButtonStyle.Primary)
            .setDisabled(t.status !== 'open' || !!gig.operation?.inviteOnly),
    );
    const rest = [
        ...(going.some((t) => t.sessionAt) ? [confirmButton(gig.id)] : []),
        dropButton(gig.id).setDisabled(!live || !going.length),
        new ButtonBuilder().setLabel('Open on board').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/gigs/${gig.ref}`),
    ];
    const rows = [];
    for (let i = 0; i < join.length; i += 5) rows.push(join.slice(i, i + 5));
    return [...rows, rest].map((row) => new ActionRowBuilder<ButtonBuilder>().addComponents(row));
}

const confirmButton = (id: string) => new ButtonBuilder().setCustomId(`gig/confirm/${id}`).setLabel('Confirm').setStyle(ButtonStyle.Success);
const dropButton = (id: string) => new ButtonBuilder().setCustomId(`gig/leave/${id}`).setLabel('Pull out').setStyle(ButtonStyle.Secondary);

/** Confirm and Pull out buttons, for asking runners about a session. */
export const confirmButtons = (id: string) => new ActionRowBuilder<ButtonBuilder>().addComponents(confirmButton(id), dropButton(id));

const postButton = (threadUrl: string) => new ButtonBuilder().setLabel('Gig post').setStyle(ButtonStyle.Link).setURL(threadUrl);
const boardButton = (gig: GigView, boardUrl: string) => new ButtonBuilder().setLabel('Open on board').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/gigs/${gig.ref}`);

/** Links every gig DM carries: the forum post (once there is one) and the gig on the board. */
const gigLinks = (gig: GigView, threadUrl: string | null, boardUrl: string) => [...(threadUrl ? [postButton(threadUrl)] : []), boardButton(gig, boardUrl)];

/** A gig DM that's just a line, such as being dropped for not confirming. */
export function gigLineMessage(gig: GigView, said: Said, threadUrl: string | null, boardUrl: string) {
    return { embeds: [lineEmbed(said)], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(gigLinks(gig, threadUrl, boardUrl))] };
}

/** A DM asking a runner to confirm the session time (or nudging them to). */
export function confirmMessage(gig: GigView, said: Said, threadUrl: string, boardUrl: string) {
    return { embeds: [lineEmbed(said)], components: [confirmButtons(gig.id).addComponents(gigLinks(gig, threadUrl, boardUrl))] };
}

/**
 * A runner's payout DM: what they earned, and a star rating menu for the fixer when the
 * gig had a fixer character.
 */
export function payoutMessage(gig: GigView, payout: Payout, emoji: EmojiLookup, threadUrl: string | null, boardUrl: string) {
    const embed = new EmbedBuilder()
        // Yellow: it's money, and it's yours
        .setColor(SITE.yellow)
        .setTitle(`Payout // ${gig.name}`)
        .setURL(`${boardUrl}/gigs/${gig.ref}`)
        .setDescription(gig.summary ? discordText(gig.summary, boardUrl, 2000) : null)
        .addFields(
            { name: 'Runner', value: payout.handle, inline: true },
            { name: 'Pay', value: payout.eb ? `${money(payout.eb, emoji)}${payout.banked ? `\ninto ${cut(payout.banked, 200)}` : ''}${payout.held ? "\npaid when every team's done" : ''}` : '-', inline: true },
            { name: 'IP', value: String(payout.ip || '-'), inline: true },
            ...(payout.dt ? [{ name: 'DT', value: `+${payout.dt}`, inline: true }] : []),
            ...(payout.hq.length ? [{ name: 'HQ IP', value: cut(payout.hq.join('\n')), inline: true }] : []),
            ...(payout.records ? [{ name: 'Records', value: cut(payout.records.text) }] : []),
            ...(payout.extras.length ? [{ name: 'Extras', value: cut(payout.extras.map((e) => `- ${e}`).join('\n')) }] : []),
        );

    const rows: ActionRowBuilder<StringSelectMenuBuilder | ButtonBuilder>[] = [];
    // Money that came later: they've been asked already, as their team finished
    if (gig.fixerRunnerId && !payout.later) {
        const menu = new StringSelectMenuBuilder()
            .setCustomId(`rate/${gig.id}`)
            .setPlaceholder(voice.rateFixer(gig.fixerName))
            .addOptions([5, 4, 3, 2, 1].map((n) => ({ label: plainStars(n), value: String(n) })));
        rows.push(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu));
    }
    const links = gigLinks(gig, threadUrl, boardUrl);
    // To the folder they went in, or the window that saves some
    const open = payout.records?.path;
    if (payout.runnerId) links.push(new ButtonBuilder().setLabel(open ? 'Open records' : 'Save records').setStyle(ButtonStyle.Link).setURL(`${boardUrl}${open ?? `/gigs/${gig.ref}?records=${payout.runnerId}`}`));
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(links));
    return { embeds: [embed], components: rows };
}

/** A player fixer's cut of a completed gig: that it's done and what they got, nothing of anyone else's. */
export function fixerCutMessage(gig: GigView, fixerCut: FixerCut, emoji: EmojiLookup, boardUrl: string) {
    const embed = new EmbedBuilder()
        .setColor(SITE.yellow)
        .setTitle(`Fixer's cut // ${gig.name}`)
        .setURL(`${boardUrl}/gigs/${gig.ref}`)
        .setDescription('Gig closed. The crew got paid, and so do you.')
        .addFields(
            { name: 'Fixer', value: fixerCut.handle, inline: true },
            { name: 'Cut', value: `${fixerCut.percent}%`, inline: true },
            { name: 'Pay', value: `${money(fixerCut.eb, emoji)}${fixerCut.banked ? `\ninto ${cut(fixerCut.banked, 200)}` : ''}`, inline: true },
        );
    return { embeds: [embed], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(boardButton(gig, boardUrl))] };
}

/** DEADLINE's administrative cut, for the player whose runner gets it: at their month's turnover. */
export function cutMessage(handle: string, month: CutNow, banked: string | null, emoji: EmojiLookup, url: string) {
    const embed = new EmbedBuilder()
        .setColor(SITE.yellow)
        .setTitle(`DEADLINE's cut // ${periodName(month.month)}`)
        .setURL(url)
        .setDescription('Somebody keeps the board running. The board pays.')
        .addFields(
            { name: 'Runner', value: cut(handle, 200), inline: true },
            { name: 'Cut', value: `${percentText(month.percent)} of ${money(month.total, emoji)}\nfrom ${month.gigs === 1 ? '1 gig' : `${month.gigs} gigs`}`, inline: true },
            { name: 'Pay', value: `${money(month.eb, emoji)}${banked ? `\ninto ${cut(banked, 200)}` : ''}`, inline: true },
        );
    return { embeds: [embed] };
}

/** One character's start of the month. */
export interface MonthlyLine {
    runnerId: string;
    handle: string;
    dt: number;
    due: number;
    /** Of what's due, how much is subscriptions */
    subscriptions?: number;
    humanity: number;
    skippable: boolean;
    period: string;
    /** Lifestyle a crew Morale Boost took off what's due */
    moraleSaved?: number;
    /** The Humanity roll a crew Morale Boost gives them to make, "1d6" */
    restore?: string | null;
    /** Their Humanity after the month's change, when it's tracked */
    humanityNow?: { current: number; max: number } | null;
    /** When they bank: the account (or accounts, by name) what's due came out of, or that didn't cover it, what's still owed, and every account money moved in */
    bill?: { accountId: string; account: string; paid: boolean; owed: number; accountIds: string[] } | null;
    /** Found resources: the lifestyle they lived on this month, for nothing */
    found?: string | null;
}

/** For a runner who banks: the account what's due came out of, or ''. */
const paidFrom = (l: MonthlyLine) => (l.bill?.paid ? ` (paid from ${l.bill.account})` : '');
/** For a runner who banks: a line when their primary account didn't cover what's due, or ''. */
const unpaidLine = (l: MonthlyLine) => (l.bill && !l.bill.paid ? `\n**Not enough in ${l.bill.account} for ${l.bill.owed < l.due ? `${l.bill.owed.toLocaleString('en-GB')}eb of it` : 'that'}.** Pay it from their bank page.` : '');

/** What a crew Morale Boost did for a character's month, as a line, or ''. */
const moraleLine = (l: MonthlyLine) => {
    const parts = [l.moraleSaved ? `${l.moraleSaved}eb off Lifestyle` : '', l.restore ? `roll ${l.restore} and record it on your runner's Lifestyle page to restore that much Humanity` : ''].filter(Boolean);
    return parts.length ? `\nCrew Morale Boost: ${parts.join(', ')}.` : '';
};

/** A player's DT and what's due for the new month, a part per character. */
export function monthlyMessage(period: string, lines: MonthlyLine[], emoji: EmojiLookup, boardUrl: string) {
    const said = voice.monthStart();
    const fields = lines.slice(0, 25).map((l) => ({ name: l.handle, value: `+${l.dt} DT · ${money(l.due, emoji)} due${l.subscriptions ? ` (${money(l.subscriptions, emoji)} of it subscriptions)` : ''}${paidFrom(l)} · humanity ${signed(l.humanity)}${l.humanityNow ? ` (now ${l.humanityNow.current}/${l.humanityNow.max})` : ''}${unpaidLine(l)}${moraleLine(l)}${l.found ? `\nFound resources: ${l.found}, no lifestyle cost this month.` : ''}${l.skippable ? `\n*No game last month, so you can skip this one${l.bill?.paid ? ' and get the money back' : ''}.*` : ''}` }));
    const embed: APIEmbed = { color: SITE.yellow, title: `Month start // ${periodName(period)}`, description: said.text.replace(/^./, (c) => c.toUpperCase()), fields };

    const skips = lines.filter((l) => l.skippable).slice(0, 19);
    const rows: ActionRowBuilder<ButtonBuilder>[] = [];
    for (let i = 0; i < skips.length; i += 5) {
        rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(skips.slice(i, i + 5).map((l) => new ButtonBuilder().setCustomId(`downtime/skip/${l.runnerId}/${l.period}`).setLabel(`Skip: ${l.handle}`.slice(0, 80)).setStyle(ButtonStyle.Secondary))));
    }
    rows.push(new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('Open on board').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/runners`)));
    return { embeds: [embed], components: rows };
}

/** A character with DT left the day before the month turns over. */
export interface LeftoverLine {
    handle: string;
    balance: number;
}

/** A player's warning that the month ends tomorrow, a part per character with DT left. */
export function monthEndMessage(period: string, lines: LeftoverLine[], boardUrl: string) {
    const said = voice.monthEnd();
    const fields = lines.slice(0, 25).map((l) => ({ name: l.handle, value: `${l.balance} DT left` }));
    const embed: APIEmbed = { color: SITE.yellow, title: `Month end // ${periodName(period)}`, description: said.text.replace(/^./, (c) => c.toUpperCase()), fields };
    const open = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('Open on board').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/runners`));
    return { embeds: [embed], components: [open] };
}

/** Lets a player pick which of their runners signs up. */
export function pickRunnerMessage(gigId: string, choices: RunnerCard[]) {
    const menu = new StringSelectMenuBuilder()
        .setCustomId(`gig/pick/${gigId}`)
        .setPlaceholder('Pick a runner')
        .addOptions(choices.slice(0, 25).map((r) => ({ label: r.handle, description: [r.role, ...r.extraRoles].join(', ').slice(0, 100), value: String(r.id) })));
    return { embeds: [lineEmbed(voice.pickRunnerPrompt())], components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu)] };
}

/** A session reminder DM, with a way to turn reminders off. */
export function reminderMessage(gig: GigView, said: Said, threadUrl: string, boardUrl: string) {
    const stop = new ButtonBuilder().setCustomId('prefs/reminders/off').setLabel('Stop reminders').setStyle(ButtonStyle.Secondary);
    return { embeds: [lineEmbed(said)], components: [new ActionRowBuilder<ButtonBuilder>().addComponents(...gigLinks(gig, threadUrl, boardUrl), stop)] };
}
