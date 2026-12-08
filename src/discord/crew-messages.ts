import { type APIEmbed, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { periodName } from '../shared/downtime';
import type { CrewView, RunnerCard } from '../shared/schemas';
import { packEmbeds } from './embed-pack';
import type { EmojiLookup } from './emoji.service';
import { COLOURS, lineEmbed } from './colours';
import { voice } from './voice';

/** A role's emoji (role_solo, role_netrunner...), or '' for roles without one. */
export const roleIcon = (emoji: EmojiLookup, role: string) => emoji(`role_${role.toLowerCase().replace(/\W+/g, '_')}`);

/** "<icon> **Handle** · Role". */
export const runnerLine = (emoji: EmojiLookup, r: RunnerCard) => `${roleIcon(emoji, r.role)} **${r.handle}** · ${r.role}`.trim();

/** The DM a runner's player gets when a crew invites them. */
export function inviteMessage(crew: { id: string; slug: string; name: string; tagline: string }, runner: RunnerCard, from: string, boardUrl: string) {
    const line = lineEmbed(voice.crewInvite(crew.name, runner.handle, from));
    const embed = { ...line, title: crew.name, url: `${boardUrl}/crews/${crew.slug}`, description: [line.description, crew.tagline && `*${crew.tagline}*`].filter(Boolean).join('\n\n') };
    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(`crew/accept/${crew.id}/${runner.id}`).setLabel('Join').setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`crew/decline/${crew.id}/${runner.id}`).setLabel('Decline').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setLabel('See the crew').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/crews/${crew.slug}`),
    );
    return { embeds: [embed], components: [buttons] };
}

/** Rent that didn't come out at a month start, for the admins: who, how much, and why. */
export interface UnpaidRent {
    /** The runner's alias, or the crew's name */
    name: string;
    kind: 'runner' | 'crew';
    due: number;
    period: string;
    /** Why it didn't come out: "Not enough in Rent or Main" */
    why: string;
    /** Board path to open: /runners/slug/bank or /crews/slug/bank */
    path: string;
}

/** The admins' DM at a month start: rent and living costs that didn't come out. */
export function unpaidRentMessage(items: UnpaidRent[], boardUrl: string) {
    const lines = items.slice(0, 25).map((i) => ({ name: `${i.kind === 'crew' ? 'Crew' : 'Runner'}: ${i.name}`, value: `${eb(i.due)} for ${periodName(i.period)}. ${i.why}. [Open](${boardUrl}${i.path})` }));
    const embed: APIEmbed = {
        color: COLOURS.cancelled,
        title: `Unpaid rent // ${items.length} ${items.length === 1 ? 'bill' : 'bills'}`,
        description: "These didn't come out at the month start. Nothing is locked out: they see a red warning until it's paid.",
        fields: lines,
        ...(items.length > 25 && { footer: { text: `And ${items.length - 25} more.` } }),
    };
    return { embeds: [embed] };
}

/** Founders' DM at the turn of the Night City month: the HQ's rent is due. */
export function rentDueMessage(crew: { slug: string; name: string }, hqName: string, due: number, period: string, boardUrl: string, fund = 0, account = 'Crew fund') {
    const line = lineEmbed(voice.rentDue(crew.name));
    const embed = {
        ...line,
        color: COLOURS.cancelled,
        title: `Rent due // ${periodName(period)}`,
        url: `${boardUrl}/crews/${crew.slug}/bank`,
        description: [
            line.description,
            `**${hqName || `${crew.name} HQ`}**: ${eb(due)} for ${periodName(period)}. A founder marks it paid on the crew's Banking tab.`,
            `${account}, which pays the rent, has ${eb(fund)}: ${eb(due - fund)} short. A founder can pay from any of the crew's accounts once one covers it, on the Banking tab.`,
        ].join('\n\n'),
    };
    const open = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('Open crew banking').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/crews/${crew.slug}/bank`));
    return { embeds: [embed], components: [open] };
}

/** Founders' DM at the turn of the Night City month when the crew fund covered the rent. */
export function rentFromFundMessage(crew: { slug: string; name: string }, hqName: string, due: number, period: string, left: number, boardUrl: string, account = 'Crew fund', owing?: string) {
    const line = lineEmbed(voice.rentFromFund(crew.name));
    const embed = {
        ...line,
        title: `Rent paid // ${periodName(period)}`,
        url: `${boardUrl}/crews/${crew.slug}/bank`,
        description: [line.description, `**${hqName || `${crew.name} HQ`}**: ${eb(due)} for ${periodName(period)}, from ${account}. ${eb(left)} left in it.`, owing].filter(Boolean).join('\n\n'),
    };
    const open = new ActionRowBuilder<ButtonBuilder>().addComponents(new ButtonBuilder().setLabel('Open crew banking').setStyle(ButtonStyle.Link).setURL(`${boardUrl}/crews/${crew.slug}/bank`));
    return { embeds: [embed], components: [open] };
}

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/** /crew: one field per rank with its runners, then allies. Big crews spill into more messages. */
export function crewCard(crew: CrewView, emoji: EmojiLookup, boardUrl: string, logoUrl: string | null = null): { embeds: APIEmbed[] }[] {
    const fields = crew.ranks
        .map((rank) => ({ name: rank, value: crew.members.filter((m) => m.rank === rank).map((m) => runnerLine(emoji, m)).join('\n') }))
        .filter((f) => f.value);
    if (crew.allies.length) fields.push({ name: 'Allies', value: crew.allies.map((a) => runnerLine(emoji, a)).join('\n') });

    const head: APIEmbed = {
        color: COLOURS.closed,
        title: crew.name,
        url: `${boardUrl}/crews/${crew.slug}`,
        thumbnail: logoUrl ? { url: logoUrl } : undefined,
        description: [crew.tagline, `${emoji('crew')} ${crew.members.length} runner${crew.members.length === 1 ? '' : 's'}`.trim()].filter(Boolean).join('\n'),
    };
    return packEmbeds(head, fields, { color: COLOURS.closed }).map((embeds) => ({ embeds }));
}
