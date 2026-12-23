import { LIFESTYLES, LIVING, signed } from '@shared/downtime';
import { HOME_DISCOUNT, HQ_COST, HQ_PLACES, IMPROVEMENTS, MORALE_LEVELS, MORALE_SAVING, PRACTICE_SKILLS, SERVER_ROOM_BUDGET, WEEK_DT, type Benefit } from '@shared/hq';
import { CRAFT, DV_PRICE, materialsText, TIERS } from '@shared/net';
import type { RefContent } from './types';

// Built from the board's own rules data, so it always says what the HQ and downtime pages do.

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const who = (b: Benefit) => (b.for === 'all' ? '' : `{pill|${b.for.join(' · ')}} `);
const benefits = (list: Benefit[]) => list.map((b) => `${who(b)}${b.text}`).join(' ');
const NPLH = "No Place Like Home, with the campaign's rules";
/** Improvements whose Upgrades aren't a list of benefits */
const UPGRADE_NOTE: Partial<Record<string, string>> = {
    'morale-boost': 'Up to 10 Upgrades: see [Morale Boost](#morale).',
    'rent-reduction': 'Up to once per bed the place started with: each adds a bed without raising the rent.',
};

export const crew: RefContent = {
    eyebrow: 'Campaign rules · No Place Like Home',
    blurb: "The campaign's crew headquarters, downtime and NET Architecture prices: what every Improvement does, where an HQ can be, and what living costs; plus the book's own rules (losing the HQ, NPC faction HQs) where the board doesn't follow them.",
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
                        { title: 'Rent', tone: 'note', blocks: [{ p: 'Due on the 1st, Night City time: it comes out of the crew\'s bills account at noon, or founders mark it paid. **Rent Reduction** drops the rent one step down the living table (a listed property: one below the place on the living table it\'s taken as); each of its Upgrades adds a bed without raising the rent, up to double the beds the place started with.' }] },
                        { title: 'Crew accounts', blocks: [{ p: "Founders see every account and choose which ones members see. They can let members take out of a shown account up to an amount **each week**, like petty cash; founders have no limit. **Rent shares** split the rent between members (a percent, a fixed amount, or an even part of what's left) while it comes out of an account other than the primary. What you put in counts as yours, each month's rent takes your part, extra carries over and a shortfall shows as owing. Your share is on your bank page, and gig pay can fill it. Money to the crew as a whole (gig pay split to it, **Contribute to crew** in the Transfer shortcuts on your bank page, money sent to it, wills) goes through the founders' **income split**: accounts filled to their goals first, then percents, the primary getting the rest. A founder keeps hidden accounts on their own bank tab only if they choose to." }] },
                        { title: 'Crew accommodation', blocks: [{ p: `Install a place from the living table for its price **less ${eb(HOME_DISCOUNT)}**; upgrade later for the difference. Members claim a bed: it counts as owned, the place's DT and Humanity with no rent.` }, { p: `In an open building bedrooms are installed instead, one runner to each, from the crew's account: cheapest place of the class **less ${eb(HOME_DISCOUNT)}** unless the admins set another cost, the difference to upgrade. Living in one gives its class's DT and Humanity; the building's rent is split as usual. The bedroom belongs to the crew: it stays when its runner dies, retires or leaves, and adds what its class costs to the HQ's full price if they sell.` }] },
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
        // Hand-written: No Place Like Home's own rules where the board doesn't track them or does it differently.
        {
            id: 'book',
            title: 'The book\'s own rules',
            source: 'No Place Like Home (R. Talsorian DLC) pp. 2–6, as printed',
            blocks: [
                { p: 'What No Place Like Home itself says, beside the campaign\'s rules above. Where they differ, the campaign\'s rules stand.', muted: true },
                {
                    cards: [
                        { title: 'Losing the HQ', tone: 'threat', blocks: [{ p: 'Lose access to the HQ (unpaid rent is the classic way) and the crew **loses every Improvement\'s benefits** until it gets back in, and may lose them for good. If the HQ is **destroyed**, the crew starts again from nothing. The board doesn\'t switch Improvements off by itself: that\'s the GM\'s call.' }] },
                        { title: 'Buying', blocks: [{ p: 'Each Improvement once per HQ, and Upgraded once, unless it says otherwise (Morale Boost up to 10, Rent Reduction several times). Spending HQ IP is meant to be a **team decision**. The book gives HQ IP equal to the Group IP of each mission; the campaign gives it from gig debriefs, and founders buy.' }] },
                        { title: 'Living there', blocks: [{ p: 'The book has members who live in the HQ pay their Housing as normal. The campaign uses crew accommodation instead: a claimed bed counts as owned, with no rent.' }] },
                        { title: 'Workstation', blocks: [{ p: 'The Improved Team Member is loyal to their **Exec, not the Corporation**, and follows the Exec to a new company. The GM decides how the IP and cash they get are spent. If the crew loses the Workstation, the Team Member stops gaining IP and pay from jobs but keeps what was already bought.' }] },
                        { title: 'Studio', blocks: [{ p: 'A rolled 1 wipes the stacked project bonus, and a Solo\'s Fumble Recovery doesn\'t save it. **Legendary (DV29)** art always changes the world in some unexpected way; the GM should make it count, in the story and the rules.' }] },
                        { title: 'Morale Boost', blocks: [{ p: 'Any recreational or decorative touch counts: arcade games, a liquor cabinet, a pool or ping-pong table, a sauna, a home theatre, murals, a garden. Upgrade 3\'s +1 LUCK is one of the very few ways an NPC ever gets a LUCK pool.' }] },
                        { title: 'Lockup', tone: 'note', blocks: [{ p: 'A prisoner\'s friends may well come looking for them.' }] },
                    ],
                },
            ],
        },
        {
            id: 'places',
            title: 'Where an HQ can be',
            source: "The living table and the campaign's property listings",
            blocks: [
                { p: 'A place on the living table or one of the listed properties. It sets the rent, the beds (how many Rent Reduction Upgrades it can take, and crew accommodation) and parking. The listings give no beds or parking, so each has the beds of the place on the living table nearest its rent and its parking (the industrial ones have none, the Abandoned Motel\'s lot holds 20). The open buildings, the Industrial Unit, Abandoned Motel and Abandoned Factory, start with no bedrooms: any number can be installed, each at a class.' },
                { h3: 'Renting, buying and moving' },
                { list: [
                    'Founders find a place on the HQ\'s **Property** tab; runners on their **Lifestyle** page. Admins decide what\'s listed.',
                    '**Renting** costs nothing on the day: rent starts on the next 1st. **Buying** is paid at once, and has no rent.',
                    'A home or HQ moves **once a month**. DT and Humanity for the month change to match the new place straight away.',
                    'More than one place can be kept. Only the one lived in gives anything.',
                    'Moving somewhere bigger, tenants can come along; somewhere smaller, whoever isn\'t brought moves out.',
                    '**Selling** a place they own goes to the admins, who say what it goes for.',
                    'An Improvement needs a room that suits it before it\'s bought. One without a room (the HQ moved, say) still works, and waits to be put in one.',
                ] },
                {
                    table: {
                        head: ['Place', 'Rent / month', 'To buy', 'Beds', 'Parking', 'HQ potential', 'What\'s there'],
                        num: [3, 4, 5],
                        rows: HQ_PLACES.map((p) => [p.label, eb(p.rent), eb(p.price), p.open ? 'Built' : p.beds === null ? '—' : String(p.beds), String(p.parking), p.stars ? `${p.stars}/5` : '—', p.features?.join(', ') ?? '']),
                    },
                },
            ],
        },
        // Hand-written: the book's rule, not tracked by the board.
        {
            id: 'faction-hq',
            title: 'NPC faction HQs',
            source: 'No Place Like Home (R. Talsorian DLC) p. 7, as printed',
            blocks: [
                { p: 'Nomad camps, gang hangouts and corporate offices are HQs too, owned by NPC factions: a way to show a character\'s soft power inside their faction (Execs, Lawmen and Nomads above all). With the GM\'s say-so, a character can use a faction HQ\'s benefits **even if they also have a crew HQ**.' },
                {
                    cards: [
                        { title: 'The GM weighs', blocks: [{ list: ['Is the resource there for them?', 'Are they in good standing?', 'Does using it help the faction? (Your pack won\'t lend you a car for a street race.)'] }] },
                        { title: 'Not yours', tone: 'note', blocks: [{ p: 'You **can\'t spend HQ IP** on a faction\'s HQ, and which benefits it offers is always the GM\'s call. The board doesn\'t track faction HQs.' }] },
                    ],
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
                        { title: 'Black ICE and Demons', blocks: [{ list: ['Black ICE stacked on a floor costs double or triple each: its price when bought, its materials when crafted.', 'One Demon per floor, and one per 6 floors in all.'] }] },
                        { title: 'Crew HQ setup', tone: 'note', blocks: [{ p: `The HQ's first setup is bought from the Server Room's ${eb(SERVER_ROOM_BUDGET)} budget, not crafted. Anything left is lost; after setup, changes cost as normal.` }] },
                    ],
                },
                { h3: 'Crafting by price category' },
                {
                    table: {
                        head: ['Category', 'Up to', 'DV', 'Time', 'Materials'],
                        num: [2],
                        rows: CRAFT.map((c) => [c.name, c.upTo === Infinity ? '—' : eb(c.upTo), String(c.dv), c.time, materialsText(c)]),
                    },
                },
            ],
        },
    ],
    sources: ["No Place Like Home (R. Talsorian DLC), with the campaign's rules", "No Place Like Home pp. 2–7 (the book's own rules, as printed)", "The campaign's downtime rules and property listings", "Cyberpunk RED Core Rulebook p. 217 (NET Architecture prices), with the campaign's house rules"],
};
