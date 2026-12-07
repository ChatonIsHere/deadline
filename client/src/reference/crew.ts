import { LIFESTYLES, LIVING, signed } from '@shared/downtime';
import { HOME_DISCOUNT, HQ_COST, HQ_PLACES, IMPROVEMENTS, MORALE_LEVELS, MORALE_SAVING, PRACTICE_SKILLS, SERVER_ROOM_BUDGET, WEEK_DT, type Benefit } from '@shared/hq';
import { CRAFT, DV_PRICE, TIERS } from '@shared/net';
import type { RefContent } from './types';

// Built from the board's own rules data, so it always says what the HQ and downtime pages do.

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const who = (b: Benefit) => (b.for === 'all' ? '' : `{pill|${b.for.join(' · ')}} `);
const benefits = (list: Benefit[]) => list.map((b) => `${who(b)}${b.text}`).join(' ');
const NPLH = "No Place Like Home, with the campaign's rules";
/** Improvements whose Upgrades aren't a list of benefits */
const UPGRADE_NOTE: Partial<Record<string, string>> = {
    'morale-boost': 'Up to 10 Upgrades: see [Morale Boost](#morale).',
    'rent-reduction': 'Once per bed the place started with: rent one step cheaper each time.',
};

export const crew: RefContent = {
    eyebrow: 'Campaign rules · No Place Like Home',
    blurb: "The campaign's crew headquarters, downtime and NET Architecture prices: what every Improvement does, where an HQ can be, and what living costs.",
    sections: [
        {
            id: 'hq',
            title: 'How the HQ works',
            source: 'No Place Like Home (R. Talsorian DLC), with the campaign\'s rules',
            blocks: [
                {
                    cards: [
                        { title: 'HQ IP', tone: 'ok', blocks: [{ p: `Crews earn HQ IP from gig debriefs. Every Improvement costs **${HQ_COST} HQ IP**, and so does every Upgrade. Founders (and admins) buy them, on the HQ page.` }] },
                        { title: 'Only what you can use', blocks: [{ p: "An Improvement is only offered if someone in the crew can use one of its benefits, and its Upgrade only if someone can use what the Upgrade adds. Morale Boost and Rent Reduction are always offered." }] },
                        { title: 'Rent', tone: 'note', blocks: [{ p: 'Due on the 1st, Night City time; founders get a DM and mark it paid. **Rent Reduction** drops the rent one step down the living table (a listed property: one below the place on the living table it\'s taken as), once per bed the place started with.' }] },
                        { title: 'Crew accounts', blocks: [{ p: "Founders see every account and choose which ones members see. They can let members take out of a shown account up to an amount **each week**, like petty cash; founders have no limit. **Rent shares** split the rent between members (a percent, a fixed amount, or an even part of what's left) while it comes out of an account other than the primary. What you put in counts as yours, each month's rent takes your part, extra carries over and a shortfall shows as owing. Your share is on your bank page, and gig pay can fill it. Money to the crew as a whole (gig pay split to it, **Contribute to crew** in the Transfer shortcuts on your bank page, money sent to it, wills) goes through the founders' **income split**: accounts filled to their goals first, then percents, the primary getting the rest. A founder keeps hidden accounts on their own bank tab only if they choose to." }] },
                        { title: 'Crew accommodation', blocks: [{ p: `Install a place from the living table for its price **less ${eb(HOME_DISCOUNT)}**; upgrade later for the difference. Members claim a bed: it counts as owned, the place's DT and Humanity with no rent.` }] },
                    ],
                },
            ],
        },
        {
            id: 'improvements',
            title: 'Improvements',
            source: NPLH,
            blocks: [
                { p: 'Benefits tagged with roles are for crew members with those roles; the rest are for everyone. The HQ page only shows those your crew can use.' },
                {
                    table: {
                        head: ['Improvement', 'What it is', 'Bought', 'Upgraded'],
                        rows: IMPROVEMENTS.map((i) => [
                            i.name,
                            i.blurb,
                            benefits(i.benefits.filter((b) => b.level === 0)),
                            UPGRADE_NOTE[i.key] ?? (benefits(i.benefits.filter((b) => b.level >= 1)) || '—'),
                        ]),
                    },
                },
                { p: `A week of downtime is **${WEEK_DT} DT**. Training Area Practice works for: ${PRACTICE_SKILLS.join(', ')}. The Server Room's budget for the HQ's NET Architecture is **${eb(SERVER_ROOM_BUDGET)}** (see [NET Architectures](#net)).`, muted: true },
            ],
        },
        {
            id: 'morale',
            title: 'Morale Boost',
            source: NPLH,
            blocks: [
                { p: `Bought, it takes **${eb(MORALE_SAVING)}** off each member's monthly Lifestyle. Each Upgrade adds the next level; some replace an earlier one. The board tells you what to roll for Humanity (or Quinn rolls it, with Roll with Quinn on).` },
                {
                    table: {
                        head: ['Upgrade', 'Benefit', 'Replaces'],
                        num: [0, 2],
                        rows: MORALE_LEVELS.map((m) => [String(m.level), m.text, m.replaces ? String(m.replaces) : '—']),
                    },
                },
            ],
        },
        {
            id: 'places',
            title: 'Where an HQ can be',
            source: "The living table and the campaign's property listings",
            blocks: [
                { p: 'A place on the living table or one of the listed properties. It sets the rent, the beds (Rent Reduction steps and crew accommodation) and parking. The listings give no beds or parking, so each starts with those of the place on the living table nearest its rent (the industrial ones have no parking), and its founders can change them. A crew can also set its own rent, beds and parking.' },
                {
                    table: {
                        head: ['Place', 'Rent / month', 'To buy', 'Beds', 'Parking', 'HQ potential', 'What\'s there'],
                        num: [3, 4, 5],
                        rows: HQ_PLACES.map((p) => [p.label, eb(p.rent), eb(p.price), p.beds === null ? '—' : String(p.beds), String(p.parking), p.stars ? `${p.stars}/5` : '—', p.features?.join(', ') ?? '']),
                    },
                },
            ],
        },
        {
            id: 'downtime',
            title: 'Downtime and living',
            source: "The campaign's downtime rules",
            blocks: [
                { p: 'Each runner has a living situation and a lifestyle; the two add together. DT comes in on the 1st (it doesn\'t carry over) and with every finished gig. Humanity changes monthly.' },
                { h3: 'Living' },
                {
                    table: {
                        head: ['Place', 'People', 'DT / month', 'DT / gig', 'Rent', 'Humanity / month', 'To buy'],
                        num: [1, 2, 3, 5],
                        rows: LIVING.map((l) => [l.label, l.occupants === null ? '—' : String(l.occupants), String(l.dtMonth), String(l.dtGig), l.rent ? eb(l.rent) : '—', signed(l.humanity), l.price ? eb(l.price) : '—']),
                    },
                },
                { h3: 'Lifestyle' },
                {
                    table: {
                        head: ['Lifestyle', 'DT / month', 'DT / gig', 'Cost / month', 'Humanity / month'],
                        num: [1, 2, 4],
                        rows: LIFESTYLES.map((l) => [l.label, String(l.dtMonth), String(l.dtGig), eb(l.cost), signed(l.humanity)]),
                    },
                },
            ],
        },
        {
            id: 'net',
            title: 'NET Architectures',
            source: "Core Rulebook p. 217, with the campaign's house rules",
            blocks: [
                { p: 'Design and price one in the NET Architecture designer (command palette: NET Architectures); how runs work is on the [Netrunner page](/reference/netrunner). The house rules the designer follows:' },
                {
                    table: {
                        head: ['Floors', 'Price per floor', 'Category', 'Control Nodes', 'Portable'],
                        rows: TIERS.map((t) => [`${t.from}–${t.to}`, eb(t.rate), t.category, t.nodes === null ? 'Any' : `${t.nodes} at most`, t.portable ? 'Yes' : 'No']),
                    },
                },
                {
                    cards: [
                        { title: 'Passwords, Files, Control Nodes', blocks: [{ p: Object.entries(DV_PRICE).map(([dv, price]) => `DV${dv}: ${eb(price)}`).join(' · ') }] },
                        { title: 'Floors', blocks: [{ list: ['Each floor is priced by its own tier: floor 8 costs the 7–12 rate.', 'A floor holds one Control Node or File; the shared-floor upgrade (half the floor\'s rate) makes room for two.', 'A Password can sit before any floor, floor 1 included.', 'Floors can be added later.'] }] },
                        { title: 'Black ICE and Demons', blocks: [{ list: ['Bought Black ICE stacked on a floor costs double or triple each. Crafted ICE costs its materials.', 'One Demon per floor, and one per 6 floors in all.'] }] },
                        { title: 'Crew HQ setup', tone: 'note', blocks: [{ p: `The HQ's first setup is bought from the Server Room's ${eb(SERVER_ROOM_BUDGET)} budget, not crafted. Anything left is lost; after setup, changes cost as normal.` }] },
                    ],
                },
                { h3: 'Crafting by price category' },
                {
                    table: {
                        head: ['Category', 'Up to', 'DV', 'Time', 'Materials'],
                        num: [2],
                        rows: CRAFT.map((c) => [c.name, c.upTo === Infinity ? '—' : eb(c.upTo), String(c.dv), c.time, eb(c.materials)]),
                    },
                },
            ],
        },
    ],
    sources: ["No Place Like Home (R. Talsorian DLC), with the campaign's rules", "The campaign's downtime rules and property listings", "Cyberpunk RED Core Rulebook p. 217 (NET Architecture prices), with the campaign's house rules"],
};
