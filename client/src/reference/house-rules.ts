import { CUSTOM_LIMITS, FREE_START, LIFESTYLES, LIVING } from '@shared/downtime';
import { HOME_DISCOUNT, HQ_LISTINGS, reducedRent, SERVER_ROOM_BUDGET, WEEK_DT } from '@shared/hq';
import { roleCost, skillCost } from '@shared/ip';
import { LOAN_GRACE } from '@shared/loans';
import { DRIVE_ICE_MAX, DRIVE_ICE_PRICE, driveIceDv, MONTH_DAYS, NET_HOUSE, type NetSettings, TIERS, VEHICLE_MAX_FLOORS } from '@shared/net';
import { DEFAULT_FIXER_CUT, MAX_ACCOUNTS, MAX_LOAN_WEEKS } from '@shared/schemas';
import { MAIN_ROLE_START } from '@shared/roles';
import { YEARS_AHEAD } from '@shared/time';
import { MAX_BEQUESTS } from '@shared/will';
import type { RefContent } from './types';

// Every house rule and GM decision, each against the rule it changes. Numbers come from the
// board's own rules code (src/shared), so the page says what the board does.

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;
const span = (ns: number[]) => {
    const lo = Math.min(...ns);
    const hi = Math.max(...ns);
    return lo === hi ? String(lo) : `${lo}–${hi}`;
};
const ebSpan = (ns: number[]) => `${eb(Math.min(...ns))}–${eb(Math.max(...ns))}`;
const signedSpan = (ns: number[]) => {
    const s = (n: number) => (n > 0 ? `+${n}` : String(n));
    return `${s(Math.min(...ns))} to ${s(Math.max(...ns))}`;
};

const HEAD = ['Rule', 'The books', 'Here', 'More'];
const NPLH = 'No Place Like Home';

const rented = LIVING.filter((l) => l.rent > 0);
const owned = LIVING.filter((l) => l.price > 0);
const cube = LIVING.find((l) => l.key === FREE_START)!;
/** The least and most DT a month and a gig, home and lifestyle together */
const both = (k: 'dtMonth' | 'dtGig') => [Math.min(...LIVING.map((l) => l[k])) + Math.min(...LIFESTYLES.map((l) => l[k])), Math.max(...LIVING.map((l) => l[k])) + Math.max(...LIFESTYLES.map((l) => l[k]))];
const dtMonth = both('dtMonth');
const dtGig = both('dtGig');
const penthouse = HQ_LISTINGS.reduce((a, b) => (b.rent > a.rent ? b : a));

/** The NET house rules, each shown only while the designer follows it. */
const NET_ROWS: [keyof NetSettings, string, string, string, string][] = [
    ['tieredPricing', 'Floor prices', "Every floor costs the rate for the whole architecture's size (Core p. 217).", `Each floor costs its own tier's rate: ${TIERS.map((t) => `floors ${t.from}–${t.to} ${eb(t.rate)}`).join(', ')}. Floor 8 of 8 costs the 7–12 rate; floors 1–6 still cost the first.`, '[Prices](/reference/crew#net)'],
    ['addFloorsLater', 'Adding floors', 'An architecture is bought at its size (Core).', "Floors can be added later, paying for what's new.", '[Floors](/reference/crew#net)'],
    ['twoNodes', 'Two on a floor', 'A floor holds one thing (Core).', "A Control Node or File fills a floor; the shared-floor upgrade (half the floor's rate) fits two, in any mix (two Files too). Black ICE and a Demon don't take that room.", '[Floors](/reference/crew#net)'],
    ['passwordBarriers', 'Passwords', 'A Password takes a floor of its own (Core).', 'A Password sits between floors, before floor 1 too.', '[Floors](/reference/crew#net)'],
    ['iceSharing', 'Black ICE with company', 'Black ICE waits on an open floor (Core).', 'Up to three Black ICE can share a floor with a Password, File, Control Node or Demon.', '[Floors](/reference/crew#net)'],
    ['vehicleCap', 'Vehicle architectures', 'No architectures for vehicles.', `A vehicle's has to be portable: ${VEHICLE_MAX_FLOORS} floors at most.`, '[Vehicle quickhacking](/reference/netrunner#vehicles)'],
    ['floorZero', 'Floor 0 and Drive-ICE', 'No floor 0.', `A vehicle has a floor 0 for up to ${DRIVE_ICE_MAX} Drive-ICE (${eb(DRIVE_ICE_PRICE)} each; breach DV ${Array.from({ length: DRIVE_ICE_MAX }, (_, i) => driveIceDv(i + 1)).join(' / ')}), modelled on Self-ICE (Mission Kit p. 36).`, '[Drive-ICE](/reference/netrunner#crafting)'],
    ['netrunnerCrafting', 'Netrunners crafting', 'Only a Tech (Maker) makes these (Core p. 148).', "A Netrunner can craft Black ICE, Demons, Drive-ICE and deck programs, and Control Nodes, Files and Passwords priced by their DV: `Interface + Electronics/Security Tech + 1d10` (Interface takes TECH's place) vs the price category's DV. Failing shows halfway: half the time lost, the materials kept.", '[Crafting](/reference/netrunner#crafting)'],
    ['materials', 'Materials', "The Maker's table (Core p. 148).", 'Materials cost one price category below the item (5eb for Cheap, 10eb for Everyday, half the price for Super Luxury); the GM may waive them. Crafted items cost their materials, not their price. Stacked Black ICE doubles or triples its materials, as it does its price when bought.', '[Crafting](/reference/netrunner#crafting)'],
];

export const houseRules: RefContent = {
    eyebrow: 'Campaign rules',
    blurb: 'Every house rule and GM decision in one place: what the campaign does differently from the books, each set against the rule it changes.',
    sections: [
        {
            id: 'setting',
            title: 'Setting & books in play',
            source: "The campaign's planning chats; Edgerunners Mission Kit pp. 6–15, 25–29",
            blocks: [
                { p: 'Decided at the table and in planning chats; ask the GM if something here seems off.', muted: true },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['When', 'Core is set in 2045.', "**The 2070s.** The Mission Kit's Night City is how it is now; Night City 2045 is background where the Mission Kit gives no numbers (prices, licences, travel times, the courts).", '[Night City in the 2070s](/reference/night-city#now)'],
                            ['The date', '—', `The board's date is the real one plus **${YEARS_AHEAD} years**, Night City time: 2026 is 2077. News stories are dated by it.`, '[Night City in the 2070s](/reference/night-city#now)'],
                            ['Edgerunners Mission Kit', 'A box set with its own cut-down Core, plus carryovers for Core games (p. 25).', 'Only its five carryovers: **Neuroports** (with quickhacking), the **2070s Role Tweaks**, **expanded availability**, the **Humanity Loss and Gain** update, and **its gear**. Tagged {warn|Mission Kit}.', '[Mission Kit rules](/reference/general#missionkit)'],
                            ['Box-set rules', '1d6 Critical Injury tables, Facedown without Reputation, Mortally Wounded at 0 HP, Get Up as a Move Action and the rest (pp. 6–15).', 'Not in play: the **Core rule stands**. Noted where they differ, tagged {pill|Mission Kit box set}.', '[Box set only](/reference/general#missionkit)'],
                        ],
                    },
                },
                { h3: 'Books' },
                {
                    list: [
                        "**In use:** the Core Rulebook (with errata v1.25 and FAQ v1.3), the Edgerunners Mission Kit (as above), Black Chrome, Interface RED 1–5, the free DLCs, Danger Gal Dossier, Tales of the RED (Street Stories and Hope Reborn), the Data Pack, Night City 2045 (as background), and No Place Like Home (with the campaign's changes: [Crews & HQs](#crews)).",
                        '**Not used:** Single Player Mode, Easy Mode, the Jumpstart Kit and the April Fools DLC.',
                    ],
                },
            ],
        },
        {
            id: 'character',
            title: 'Character rules',
            source: 'Core Rulebook pp. 143, 411; Edgerunners Mission Kit pp. 28–29',
            blocks: [
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['Raising a Skill {good|Table rule}', 'Pay for the next Level only; no skipping (Core p. 411).', `Buy it straight up to any Level for **that Level's cost alone**: Level 6 is ${skillCost(6, false)} IP (${skillCost(6, true)} for a ×2 Skill) from any Level below.`, '[Improvement Points](/reference/living#ip)'],
                            ['Raising a Rank {good|Table rule}', 'One Rank at a time, 60 IP × the new Rank (Core p. 411).', `Any higher Rank for that Rank's cost alone: Rank 10 is ${roleCost(10)} IP from Rank 4 or Rank 9.`, '[Improvement Points](/reference/living#ip)'],
                            ['Roles', 'One Role; a second through multiclassing (Core p. 143).', `A runner has one or more Roles, each once and each with its own Rank. One is starred as the profession others see; none is "primary". A new runner's starred Role starts at **Rank ${MAIN_ROLE_START}** or higher (picked at character creation), so the Rank 4 a second Role needs is always there; others start at 1.`, '[A second Role](/reference/living#ip)'],
                            ['A new Role', 'At Rank 4+, buy Rank 1 of another Role\'s Ability for 60 IP (Core p. 143).', 'Buy any Rank of it outright, 1 to 10, for 60 IP × that Rank. Fixer comes with a fixer profile instead (added on the edit page).', '[A second Role](/reference/living#ip)'],
                            [
                                'Monthly Humanity',
                                'Roll Loss and Gain for each long-term effect you qualify for, after paying Lifestyle (Mission Kit pp. 28–29).',
                                `A fixed change each month from where you live (${signedSpan(LIVING.map((l) => l.humanity))}) and how (${signedSpan(LIFESTYLES.map((l) => l.humanity))}), never above your maximum, applied on the 1st if you track Humanity. **And** the book's long-term effects, from January 2027: each month the board asks which applied in the month just gone, and you roll them.`,
                                '[Living table](/reference/crew#downtime)',
                            ],
                        ],
                    },
                },
            ],
        },
        {
            id: 'money',
            title: 'Money, lifestyle & housing',
            source: "Core Rulebook pp. 377–378; the campaign's living table and downtime rules",
            blocks: [
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['Housing', 'Named places: Cube Hotel 500eb a month up to a Luxury Penthouse at 15,000eb (Core p. 378).', `**The campaign's living table:** homeless, a cube hotel, or low, middle or high class for 1–5 people, ${ebSpan(rented.map((l) => l.rent))} a month. Each gives DT and Humanity; any with rent can be bought (${ebSpan(owned.map((l) => l.price))}).`, '[Living](/reference/crew#downtime)'],
                            ['Lifestyle', 'Kibble 100eb, Generic Prepak 300eb, Good Prepak 600eb, Fresh Food 1,500eb (Core p. 377).', `${LIFESTYLES.map((l) => `${l.label} ${eb(l.cost)}`).join(', ')}. Each also gives DT and Humanity.`, '[Lifestyle](/reference/crew#downtime)'],
                            ['Starting out', 'A Cargo Container on Kibble, first month free.', `A ${cube.label.toLowerCase()} with the first month free, or anywhere on the table with its first month's rent due on moving in (once per runner). Lifestyle and DT start the next month.`, '[Starting out](/reference/living#month)'],
                            ['Your own place', 'Only the places listed.', `Rent or buy any listed place, more than one if they like, and let its bedrooms to other runners for a share of the rent. A place can have its own numbers from the admins, no better than the best on the table (${CUSTOM_LIMITS.dtMonth} DT a month, ${CUSTOM_LIMITS.dtGig} a gig, Humanity ${CUSTOM_LIMITS.minHumanity} to +${CUSTOM_LIMITS.maxHumanity}).`, '[Living](/reference/crew#downtime)'],
                            ['Missing a month', '—', "Didn't play a gig last month? Skip this one: no DT, nothing due, no Humanity change, and anything already paid comes back. Not once you've spent DT that month.", '[Downtime](/reference/crew#downtime)'],
                            ['Found resources', '—', "A lifestyle you came by in play: the next month gives its DT and Humanity and costs nothing (rent as usual), then it's gone. Skipping that month gives it back.", '[Downtime](/reference/crew#downtime)'],
                            ['Discounts', '—', "The GM can take a percent off rent and lifestyle for everyone, one player or one crew. A player's own beats their crews' (the best of them), which beats everyone's; a crew's also lowers its HQ rent. Never more off than the percent.", '[Rent](/reference/crew#hq)'],
                            ["A player fixer's cut", 'No set cut: a Fixer haggles their own take.', `**${DEFAULT_FIXER_CUT}%** of the crew's pay for each finished gig (pay each × runners, or the pot; runners' extras don't count), paid **on top**: nobody's pay comes down. Admins can set another per fixer and change it at each debrief. NPC fixers get none.`, '[Fixer](/reference/fixer#haggle)'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'ip',
            title: 'Improvement Points & downtime',
            source: "Core Rulebook pp. 381, 408–411; the campaign's downtime rules",
            blocks: [
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['Earning IP', 'The GM awards it after every session: the Group amount, or by playstyle (Core pp. 408–409).', "Awarded at each gig's debrief: an amount for everyone on it, plus any runner's own.", '[Earning IP](/reference/living#ip)'],
                            ['Downtime', 'Time between sessions, in days and weeks.', `**DT**, from where you live plus how: ${span(dtMonth)} on the 1st, and ${span(dtGig)} for each finished gig.`, '[Downtime and living](/reference/crew#downtime)'],
                            ['Unused DT', '—', "Doesn't carry over: what's left when the month turns (noon on the 1st, your clock) is gone. The board reminds you the day before.", '[Downtime and living](/reference/crew#downtime)'],
                            ['How long things take', 'A week is a week.', `A week of downtime is **${WEEK_DT} DT**. For crafting, a month counts as ${MONTH_DAYS} days.`, '[Improvements](/reference/crew#improvements)'],
                            ['Activities', 'A Hustle: a week\'s work, paid by your Rank in the Role (Core p. 381).', `Anyone can do the general ones (therapy, a day of rest); each Role has its Hustle, paid by Rank. Each Hustle is ${WEEK_DT} DT, as often as your DT allows. The GM can add activities for everyone, some crews or some players.`, '[The Hustle](/reference/living#hustle)'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'crews',
            title: 'Crews & HQs',
            source: `${NPLH} (R. Talsorian DLC, 2024) pp. 2–6, with the campaign's rules`,
            blocks: [
                { p: `Only where the campaign differs from ${NPLH}. Improvement and Upgrade costs, the Morale Boost table, and every Improvement's own benefits are the book's.`, muted: true },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['HQ IP', 'Whenever the crew gets Group IP for a mission, it gets the same in HQ IP (p. 3).', "The GM gives each crew on a gig (a crew slot, or any of its runners) its own amount at the debrief. Only admins add it outside a gig.", '[How the HQ works](/reference/crew#hq)'],
                            ['Who spends it', 'Always a team decision, never one player (p. 3).', 'Founders (and admins) buy, after a confirmation on the page; one founder is enough. Members can look.', '[How the HQ works](/reference/crew#hq)'],
                            ["What's offered", 'Any Improvement on the list (p. 3).', 'Only what someone in the crew can use, an Upgrade only if someone can use what it adds (the Evidence Wall needs a Lawman or Media). Morale Boost and Rent Reduction always. Once bought it stays installed, even if whoever could use it leaves.', '[How the HQ works](/reference/crew#hq)'],
                            ['Where', 'Any space the crew controls; members living there pay Housing Costs (p. 3).', `A place on the living table, or one of ${HQ_LISTINGS.length} listed properties, rented or bought, and moved once a month at most. A listing has the beds of the living-table place nearest its rent and its parking (industrial ones get none, the Abandoned Motel's lot holds 20). The open buildings (Industrial Unit, Abandoned Motel, Abandoned Factory) start with no bedrooms and install as many as they like, each at a class of living that costs its cheapest place less ${eb(HOME_DISCOUNT)}. No HQ without a place: the homeless rows aren't offered.`, '[Where an HQ can be](/reference/crew#places)'],
                            ['Rent', 'Not paying is a good way to lose access, and losing access loses the benefits (p. 2).', "Due on the 1st, Night City time, from the month after it's set. Paid at noon from the rent account if it holds it all; if not, founders and the admins are told, and a founder pays it. Nothing is locked out: just a big red warning.", '[How the HQ works](/reference/crew#hq)'],
                            ['Rent Reduction', 'Rent as one category lower on the Core Real Estate table, skipping Corp rows; a Cube Hotel drops to 100eb (p. 4).', `One step down the living table. A listing steps down from the place it's taken as: a ${penthouse.label} at ${eb(penthouse.rent)} drops to ${eb(reducedRent(penthouse.rent, penthouse.key))}. The GM's discount comes off after. Upgrades add beds, as in the book.`, '[Improvements](/reference/crew#improvements)'],
                            ['Crew accommodation', 'None: members living in the HQ pay Housing Costs (p. 3).', `Install a living-table place at its price **less ${eb(HOME_DISCOUNT)}**; upgrade later for the full difference. A member claims a bed: the place's DT and Humanity, no rent; Lifestyle stays theirs. Retiring, dying or leaving the crew frees it.`, '[How the HQ works](/reference/crew#hq)'],
                            ['Server Room', `${eb(SERVER_ROOM_BUDGET)} for a NET Architecture from Home Security 2045 (Core p. 217); nothing resold or removed, unspent money lost (p. 4).`, `Set up straight away from the ${eb(SERVER_ROOM_BUDGET)}, at the campaign's [NET prices](#net): bought only, nothing crafted. Leftover is lost, overspend is the crew's to pay; after that, changes cost as normal.`, '[NET Architectures](/reference/crew#net)'],
                            ['Server Room Upgrade', 'A Netrunner makes cyberdecks, hardware and programs as a Tech with Maker (p. 5).', 'With a Workshop too, the Netrunner also gets the Workshop\'s benefits as a Tech does.', '[Improvements](/reference/crew#improvements)'],
                            ['Medbay Upgrade', 'A Medtech makes street drugs with Science (Chemistry) as a Tech with Maker (p. 5).', "Same as the Server Room Upgrade: with a Workshop too, the Medtech also gets the Workshop's benefits as a Tech does.", '[Improvements](/reference/crew#improvements)'],
                            ['Morale Boost in two crews', 'One crew per HQ (p. 3).', 'A runner in more than one crew gets the best Morale Boost of them, once: they never stack.', '[Improvements](/reference/crew#improvements)'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'net',
            title: 'NET',
            source: 'Core Rulebook pp. 148, 209–217; the GM\'s NET Architecture rules; GM house rules, 2077-inspired (posted 26 Nov 2026)',
            blocks: [
                { p: 'The NET Architecture designer (command palette) always follows these. Core rules: NET Architecture pp. 209–217.', muted: true },
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ...NET_ROWS.filter(([key]) => NET_HOUSE[key]).map(([, label, books, ours, more]) => [label, books, ours, more]),
                            ['Kicked out of a Neuroport {warn|Mission Kit}', "Booted any way but your own Jack Out is an Unsafe Jack Out, and you can't hack that target again for 60 minutes (Mission Kit p. 26).", "As the book, confirmed by the GM: a target who successfully ejects you locks you out of them for 60 minutes.", '[Kicked out](/reference/netrunner#quickhack)'],
                            ['Quickhack NET Actions {warn|Mission Kit}', "The box set's reference sheet gives a flat 3, as for its starting Netrunner at Interface 4; its rulebook says 'multiple'.", "**Core's table**, as in the NET: Interface 1–3 gets 2, 4–6 gets 3, 7–9 gets 4, 10 gets 5. A Netrunner starting at Interface 4 has 3; Netrunner as a lower-Rank second Role has fewer.", '[NET Actions](/reference/netrunner#turn)'],
                            ['Vehicle quickhacking {warn|table homebrew}', 'Quickhacking is for Neuroports only (Mission Kit pp. 15–17).', 'Breach a vehicle from 50 m at DV 6 (+2 per Drive-ICE), then one quickhack per vehicle per turn, DV 6 to 14. A manual reboot throws the Netrunner out.', '[Vehicle quickhacking](/reference/netrunner#vehicles)'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'gear',
            title: 'Gear & availability',
            source: 'Edgerunners Mission Kit pp. 25–26; Core Rulebook pp. 160–161',
            blocks: [
                {
                    table: {
                        head: HEAD,
                        rows: [
                            ['Expanded availability {warn|Mission Kit}', "Only a Fixer's Operator Reach sources what's otherwise unavailable (Core pp. 160–161).", "Anyone can buy straight from a maker or licensed dealer at **double the price**, unless it's custom, one of a kind, or the GM says no. Nobody buys it back at that price.", '[Expanded availability](/reference/general#missionkit)'],
                            ['Reach {warn|Mission Kit}', 'Fixers only, and lower (Core pp. 160–161).', 'The 2070s Role Tweaks: Fixers reach Expensive from Operator 1; Execs, Medias and Rockerboys source Expensive items from Rank 4, Lawmen job gear; Nomads any vehicle from Moto 1.', '[Role Tweaks](/reference/general#missionkit)'],
                            ['Mission Kit gear {warn|Mission Kit}', 'Box-set gear.', "Its weapons, Rebuilds, cyberware and drugs are fair game; only its box-set rules aren't.", '[Weapons](/reference/weapons)'],
                            ['Improved Smart Ammunition {warn|Mission Kit}', "The rule book lets LUCK add to the second shot's `14 + 1d10` (p. 31); the reference sheet says no bonuses apply.", 'The rule book: LUCK can be added.', '[Smart weapons](/reference/weapons#firearm-types)'],
                            ['Solo of Fortune gear {warn|Check with GM}', "Its own GM WARNING: above most Street Level campaigns, and allowing it pushes the game toward mercenary stories (Interface RED vol. 5 p. 105).", 'Everything from it carries **Check with GM**, in the compendium and here: ask before buying or using it.', '[Mercenary Level](/reference/gm#mercenary)'],
                            ['Drive-ICE {warn|House rule}', '—', `${eb(DRIVE_ICE_PRICE)}, bought or crafted; goes on a vehicle's floor 0.`, '[Drive-ICE](/reference/netrunner#crafting)'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'board',
            title: 'How the board handles it',
            source: "The board's rules code and the campaign's planning chats",
            blocks: [
                {
                    cards: [
                        {
                            title: 'Dice',
                            tone: 'ok',
                            blocks: [{ p: "The board doesn't roll unless a player turns on **Roll with Quinn**. Otherwise it says what to roll (Humanity Loss, a Morale Boost, a hustle) and records what you got. Typing a result in always works, and only a runner's own player rolls for them." }],
                        },
                        {
                            title: 'Each system is opt-in',
                            blocks: [{ p: "The table uses downtime, Humanity, IP and banking, but only downtime is on for everyone. Humanity and IP move only for runners who track them: set where you start, once; after that only admins correct it." }],
                        },
                        {
                            title: 'Chrome and Humanity',
                            blocks: [{ p: "The board counts cyberware and borgware, not each piece (the character sheet has those). A piece going in takes 2 off maximum Humanity (borgware 4) and you record its Humanity Loss; coming out gives the maximum back, not the Humanity." }],
                        },
                        {
                            title: 'Item lists suggest',
                            blocks: [{ p: 'Gear, cyberware and the like are autocomplete, never a fixed choice: anything typed is accepted (a Tech can invent things no list has).' }],
                        },
                        {
                            title: 'Add-ons',
                            blocks: [{ p: "The table's own homebrew books. An admin turns each on or off in Settings: on, it's in the compendium, the quick reference and the item suggestions like any book; off, it's hidden from everyone." }],
                        },
                        {
                            title: 'Banking',
                            blocks: [{ p: `Opt in by opening an account (a starting balance only on the first); up to ${MAX_ACCOUNTS}. Gig pay lands in your primary: accounts with a goal fill first, in your order, then percents of the rest; the primary takes what's left. A goal only caps the split. Living costs (rent, lifestyle and the subscriptions on your Lifestyle page) come out of your bills account on the 1st (its goal follows them), or all of them out of your primary if the bills account is short. If neither covers them, nothing comes out, the month stays owed, your runner's pages show a big red warning and the admins are told. As Core has it, there's a week to pay; after that DEADLINE tells you every day it's a Death Save until you do. A month you can skip (no game the month before) runs no clock. Gig pay goes to a crew only as a whole, through its income split.` }],
                        },
                        {
                            title: 'Crew money',
                            blocks: [{ p: "Founders choose which accounts members see, and can let members take out of one up to an amount a week; founders have no limit. Money to the crew as a whole goes through the founders' income split. A rent account saves up to the rent; founders can split it into members' rent shares, where extra is credit and a shortfall shows as owing." }],
                        },
                        {
                            title: 'Loans',
                            blocks: [{ p: `Anyone who banks can lend from an account, on their own terms: interest a week (compounding or simple), an optional fee up front, up to ${MAX_LOAN_WEEKS} weeks, weekly payments or all at the end. A request always goes to the lender unless it's under their no-asking limit and the money's there; nobody lends more than the account holds. Nothing is collected: the borrower pays by hand, and paying early saves interest. Due at noon your time, ${LOAN_GRACE / 3_600_000} hours' grace; no interest while the borrower is retired or dead.` }],
                        },
                        {
                            title: 'Payment plans',
                            blocks: [{ p: "Goods or commissioned work on credit, offered to one runner: an optional deposit, optional start on delivery (nothing due until then), optional interest from the start; compounding, no fee. Before delivery either side can call it off; the seller keeps the deposit unless they give some back." }],
                        },
                        {
                            title: 'Wills',
                            blocks: [{ p: `Up to ${MAX_BEQUESTS} lines to player runners or a crew, read once when the runner flatlines: fixed sums first, in order, then percentages of what's left. Debts aren't paid first. What no one can take stays for an admin.` }],
                        },
                        {
                            title: 'Gigs',
                            blocks: [{ p: 'Each player can hold a set number of live gig places across their runners (an admin setting; waiting-list places count), and only one runner on any gig.' }],
                        },
                        {
                            title: 'Retired and flatlined',
                            tone: 'note',
                            blocks: [{ p: 'No monthly DT or bills, and they come off live gigs. Coming back pays nothing extra.' }],
                        },
                    ],
                },
            ],
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook (errata v1.25, FAQ v1.3): pp. 143, 148, 160–161, 209–217, 377–378, 381, 408–411',
        'Edgerunners Mission Kit: pp. 6–15 (box set, not in play), 15–17 and 25–29 (carryovers), 36 (Self-ICE)',
        "No Place Like Home (R. Talsorian DLC, 2024) pp. 2–6, with the campaign's rules",
        "The campaign's planning chats, living table, downtime rules and NET rules; the board's rules code",
    ],
};
