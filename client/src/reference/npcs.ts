import { BOOKS, compendiumUrl, type Entry, inPlay, KIND_BY_ID } from '@shared/compendium';
import type { RefBlock, RefContent, RefTable } from './types';

// Every table on this page is built from the compendium's NPC data, so the two always agree. The columns are a
// little different from the compendium's own (weapons, a gang or faction), so the table is made here.

type Npc = Extract<Entry, { kind: 'npcs' }>;

/** Every NPC from a book the campaign uses */
const ALL = (KIND_BY_ID.npcs.entries as Npc[]).filter(inPlay);

const book = (e: Npc) => e.sources[0]?.book;
const fromBook =
    (...books: string[]) =>
    (e: Npc) =>
        books.includes(book(e));
const tagged = (e: Npc, tag: string) => e.tags?.includes(tag) ?? false;

/** Tags that say nothing in a table: the Level column and the page explain them */
const QUIET = ['Short block', 'Hardened'];

type Column = 'Level' | 'Role' | 'HP' | 'SP' | 'REF' | 'Weapons' | 'Notes' | { label: string; value: (e: Npc) => string };

interface NpcTableOptions {
    columns: Column[];
    /** Tags (or a book tag) not to repeat after the name: the heading already says them */
    hide?: string[];
    sort?: (a: Npc, b: Npc) => number;
}

/** "[Name](/compendium/npcs/id) {pill|tag} {pill|DGD}": the book tag unless it's Core */
function nameOf(e: Npc, hide: string[]): string {
    const b = book(e);
    const bookTag = b && b !== 'core' ? BOOKS[b].tag : undefined;
    const tags = (e.tags ?? []).filter((t) => !hide.includes(t) && !QUIET.includes(t) && t !== bookTag);
    // An add-on's tag always shows: it's how the page hides the add-on while it's off
    const showBook = bookTag && (!hide.includes(bookTag) || (BOOKS[b] as { addon?: boolean }).addon);
    return `[${e.name}](${compendiumUrl('npcs', e.id)})${tags.map((t) => ` {pill|${t}}`).join('')}${showBook ? ` {pill|${bookTag}}` : ''}`;
}

function cell(e: Npc, c: Column): string {
    if (typeof c === 'object') return c.value(e) || '–';
    switch (c) {
        case 'Level':
            return e.level ?? '–';
        case 'Role':
            return e.role ?? '–';
        case 'HP':
            return String(e.hp);
        case 'SP':
            return `${e.armor.head}/${e.armor.body}`;
        case 'REF':
            return e.stats.REF ? String(e.stats.REF) : '–';
        case 'Weapons':
            return e.weapons.length ? e.weapons.join('; ') : '–';
        case 'Notes':
            return e.text;
    }
}

const label = (c: Column) => (typeof c === 'object' ? c.label : c);

/** NPCs as a table; each name links to its compendium entry */
function npcTable(entries: Npc[], opts: NpcTableOptions): RefTable {
    const list = opts.sort ? [...entries].sort(opts.sort) : entries;
    const hide = opts.hide ?? [];
    return {
        head: ['Name', ...opts.columns.map(label)],
        rows: list.map((e) => [nameOf(e, hide), ...opts.columns.map((c) => cell(e, c))]),
        num: opts.columns.flatMap((c, i) => (c === 'HP' || c === 'SP' || c === 'REF' ? [i + 1] : [])),
    };
}

const block = (entries: Npc[], opts: NpcTableOptions): RefBlock => ({ table: npcTable(entries, opts) });

/** The tags every entry of a group shares: its heading says them, so the names needn't */
const shared = (entries: Npc[]) => (entries[0]?.tags ?? []).filter((t) => entries.every((e) => tagged(e, t)));

/** One heading and table per group, in the order the groups first appear (or sorted) */
function grouped(entries: Npc[], groupOf: (e: Npc) => string, heading: (g: string) => string, columns: Column[], hide: string[], sortGroups?: (a: string, b: string) => number): RefBlock[] {
    const groups = new Map<string, Npc[]>();
    for (const e of entries) {
        const g = groupOf(e);
        groups.set(g, [...(groups.get(g) ?? []), e]);
    }
    const keys = [...groups.keys()];
    if (sortGroups) keys.sort(sortGroups);
    return keys.flatMap((g) => {
        const list = groups.get(g)!;
        return [{ h3: heading(g) }, block(list, { columns, hide: [...hide, ...shared(list)] })];
    });
}

/** "The Bozos" sorts with B */
const bare = (s: string) => s.replace(/^The /, '');
const byName = (a: string, b: string) => bare(a).localeCompare(bare(b));

const LEVELS = ['Mook', 'Hardened Mook', 'Lieutenant', 'Hardened Lieutenant', 'Mini-Boss', 'Hardened Mini-Boss', 'Boss', 'Hardened Boss'];
const levelRank = (e: Npc) => {
    const i = LEVELS.indexOf(e.level ?? '');
    return i < 0 ? LEVELS.length : i;
};
const byLevel = (a: Npc, b: Npc) => levelRank(a) - levelRank(b);

// ── Which entries go where ──────────────────────────────────────────────────────────────────────────

const isTrauma = (e: Npc) => tagged(e, 'Trauma Team');
const isElflines = (e: Npc) => e.category === 'Elflines monster';
const isDgd = fromBook('dgd', 'dgd-plus');
const isNc2045 = fromBook('nc2045');
const isGonk = (e: Npc) => ['ranged-gonk', 'melee-gonk', 'bozo-gonk'].includes(e.id);

/** Shown in the sections near the top, so the category sections leave them out */
const OWN_SECTION = fromBook('core', 'hardened-mooks', 'hardened-lieutenants', 'ir3', 'mk', 'karaoke-night', 'listen-up', 'bc', 'everyday-people', 'single-shot', 'dgd', 'dgd-plus', 'nc2045');
const elsewhere = (e: Npc) => OWN_SECTION(e) || isTrauma(e) || isElflines(e) || isGonk(e);
/** The rest of a category: adventures, Tales of the RED, the Gang Guide */
const rest = (...categories: string[]) => ALL.filter((e) => categories.includes(e.category ?? '') && !elsewhere(e));

/** A ganger's gang: its first tag that names one */
const NOT_GANGS = ['2070s', 'Short block', 'Hardened', 'Generic', 'YoGang', 'Deputized'];
const gangOf = (e: Npc) => e.tags?.find((t) => !NOT_GANGS.includes(t)) ?? '';
const byGang = (a: Npc, b: Npc) => {
    const ga = gangOf(a);
    const gb = gangOf(b);
    if (!ga !== !gb) return ga ? -1 : 1;
    return byName(ga, gb) || byLevel(a, b);
};
const GANG: Column = { label: 'Gang', value: gangOf };
const GANGERS = rest('Ganger', 'Organised Crime');

/** Night City 2045's districts, as Districts & places names its sections */
const DISTRICTS: Record<string, string> = {
    'Charter Hill': 'charter-hill-2045',
    Downtown: 'downtown-2045',
    'Executive Zone': 'executive-zone-2045',
    'Heywood Docks': 'heywood-docks-2045',
    'Heywood Industrial Zone': 'heywood-industrial-zone-2045',
    Kabuki: 'kabuki-2045',
    'Little China': 'little-china-2045',
    'Little Europe': 'little-europe-2045',
    'New Westbrook': 'new-westbrook-2045',
    'NorCal Military Base': 'norcal-military-base-2045',
    'North Heywood': 'north-heywood-2045',
    'Old Combat Zone': 'old-combat-zone-2045',
    'Old Japantown': 'old-japantown-2045',
    'Pacifica Playground': 'pacifica-playground-2045',
    'Port of Night City': 'port-of-night-city-2045',
    'Rancho Coronado': 'rancho-coronado-2045',
    'Reclamation Zone': 'reclamation-zone-2045',
    'Santo Domingo': 'santo-domingo-2045',
    'South Night City': 'south-night-city-2045',
    'The Glen': 'the-glen-2045',
    'The Hot Zone': 'hot-zone-2045',
    'The Outskirts': 'outskirts-2045',
    'University District': 'university-district-2045',
    'Upper Marina': 'upper-marina-2045',
    'Watson Development': 'watson-development-2045',
};
const districtOf = (e: Npc) => e.tags?.find((t) => t in DISTRICTS) ?? 'Elsewhere';
const districtHeading = (d: string) => (DISTRICTS[d] ? `[${d}](/reference/districts#${DISTRICTS[d]})` : d);

/** The Danger Gal Dossier's factions, named as the book heads them */
const FACTIONS: Record<string, string> = {
    'Danger Gal': 'Danger Gal Puma Squad',
    Independent: 'Independent edgerunners',
    NCPD: 'NCPD Precinct #1',
};

const COMPACT: Column[] = ['Level', 'HP', 'SP', 'Weapons'];
const FULL: Column[] = ['Level', 'Role', 'HP', 'SP', 'REF', 'Weapons'];

export const npcs: RefContent = {
    eyebrow: 'Cyberpunk RED · Opponents',
    blurb: "Ready-to-run NPCs and how to field them: Mook, Lieutenant, Mini-Boss and Boss; how to read the stat blocks; Core's sample NPCs, the Mission Kit's 2070s quick NPCs, Hardened opposition and improvised goons; Trauma Team; the Night Market Fixers; then gangers by gang, security, corporates, everyday people, edgerunners, the Danger Gal Dossier and Night City 2045 rosters, creatures, Elflines monsters, and the traps and turrets the adventures add.",
    sections: [
        {
            id: 'using',
            title: 'Using this page',
            blocks: [
                {
                    p: "Every table here comes from [every NPC in the compendium](/compendium/npcs): click a name for the full stat block (STATs, Skill bases, gear, cyberware). Tables show the level, HP, armour as head/body SP and weapons; the compendium has the rest.",
                },
                {
                    table: {
                        head: ['Tier', 'Counts as', 'Field', 'What it is', 'Where'],
                        rows: [
                            ['Mook', '1 Edgerunner', 'As many as the crew', 'Weaker than an edgerunner; no Role, or Rank 2 at most. 20–35 HP, SP 4–7.', '[Core](#core), [Mission Kit](#mission-kit), [Hardened](#hardened), [everyday people](#civilians)'],
                            ['Lieutenant', '2 Edgerunners', '1 per 2 Edgerunners, often leading Mooks', 'About as good as an edgerunner; often Rank 4. 30–40 HP, SP 11–13.', '[Core](#core), [Hardened](#hardened), [Single Shot pregens](#edgerunners)'],
                            ['Mini-Boss', '3 Edgerunners', '1 per 3 Edgerunners, with a Lieutenant and Mooks', "The opposition's best short of the villain; always has a Role. 35–50 HP.", '[Core](#core), [Hardened](#hardened), [DGD](#dgd)'],
                            ['Boss', 'The whole crew', 'Alone or with a few Mooks', 'Takes on a crew by itself. Sparingly, and only when the crew is ready.', "[Core's Cyberpsycho](#core), [DGD](#dgd)"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Building fights and NPCs',
                            blocks: [
                                {
                                    p: "Scaling, escalation and the DGD's budgets for making your own NPC: [GM: NPC levels](/reference/gm#npc-levels). When to field **Hardened** opposition (and who counts as Hardened): [GM: Hardened opposition](/reference/gm#hardened).",
                                },
                            ],
                        },
                        {
                            title: 'In the fight',
                            blocks: [
                                {
                                    p: "Morale and when they run: [GM: Morale](/reference/gm#opposition). Mook complications, Lieutenant tactics and Mini-Boss promotions: [Random tables: Spicing up the opposition](/reference/gm-tables#opposition). Crowds on both sides: [GM: Mass brawls](/reference/gm#mass-brawl).",
                                },
                            ],
                        },
                        {
                            title: 'Who shows up',
                            blocks: [
                                {
                                    p: "Street encounters built from Core's ten templates: [Random tables: Street encounters](/reference/gm-tables#encounters-core). Named people to roll: [Ready-made NPCs by Role](/reference/gm-tables#ready-npcs), [20 freelancers](/reference/gm-tables#freelancers). Personality quirks: [NPC traits](/reference/gm-tables#npc-traits).",
                                },
                            ],
                        },
                        {
                            title: 'Not on this page',
                            tone: 'note',
                            blocks: [
                                {
                                    p: "Their rides: [Vehicles: Other vehicles in the books](/reference/vehicles#npc-vehicles). Drones: [Vehicles: Drones](/reference/vehicles#drones). Demons and NET defences: [Netrunner: Physical security](/reference/netrunner#security) and [every Demon](/compendium/programs). Obstacles run as NPCs: [General: Other ways to get hurt](/reference/combat#hazards).",
                                },
                            ],
                        },
                    ],
                },
                {
                    callout: "Most named rosters (Danger Gal Dossier, Night City 2045, the Gang Guide) are set in **2045**. In our 2070s game use them as templates; who's still around: [Night City: Gangs now](/reference/night-city#gangs-now).",
                },
            ],
            source: 'Core Rulebook pp. 399–400, 412–416; Danger Gal Dossier pp. 150–152',
        },
        {
            id: 'reading',
            title: 'Reading a stat block',
            blocks: [
                {
                    list: [
                        '**STATs** in the order INT REF DEX TECH COOL WILL MOVE BODY EMP. NPCs rarely have LUCK.',
                        "**HP** = 10 + 5 × (BODY + WILL) ÷ 2 rounded up; **Seriously Wounded** at half that, rounded up; **Death Save** = BODY. Where a book's numbers don't add up, the entry says so and keeps what's printed.",
                        "**Skill numbers are bases**: STAT + Skill already added; roll `base + 1d10`. Core's bases also include Role Ability, cyberware and gear bonuses; the Danger Gal Dossier's include only armour penalties, so add the rest yourself.",
                        '**Brackets** ("REF 8 (6)", "Evasion 10 (8)") are the number with the armour penalty applied.',
                        '**Armour** is head/body SP.',
                    ],
                },
                { h3: 'Short blocks' },
                {
                    p: "Gang Guide, Everyday People, Night City 2045, Hope Reborn and other short blocks print only what a fight needs: a **Combat #** (the attack base for every weapon), INIT (`INIT + 1d10` for Initiative), MOVE, often COOL, HP with the Death Save, Reputation, the important Skill bases, attacks, armour and gear. Skills not listed: use a low default. They can't dodge bullets unless the block says so (Hope Reborn's mooks use their Combat # to evade melee). In the compendium they're tagged **Short block**, and the STATs not printed show 0; this page leaves out their REF.",
                },
                {
                    p: "Trauma Team, a Lawman's Backup and the 3-Goon Method's goons work like a Demon: one **Combat Number** for attacking with their gear and for defending, `+ 1d10`. They can't dodge bullets.",
                },
                { h3: 'Abbreviations' },
                {
                    table: {
                        head: ['In a block', 'Means'],
                        rows: [
                            ['PQ / EQ', 'Poor Quality / Excellent Quality (Standard isn\'t marked): [weapon quality](/reference/weapons#quality)'],
                            ['L / M / H / VH', 'Light, Medium, Heavy, Very Heavy (armour, pistols, melee weapons, ammo)'],
                            ['TUp', 'Upgraded by a Tech: for armour usually +1 SP or −1 to its penalty, otherwise as the bracket says'],
                            ['Field / Up / Fab / Inv Exp', "A Tech's Maker specialties: Field, Upgrade, Fabrication, Invention Expertise"],
                            ['MedTech (Pharm) / (Cryo)', "A Medtech's Medicine specialties. Which pharmaceuticals they make is the GM's call"],
                            ['C# / COM #', 'Combat Number'],
                            ['x2', 'Two of the same ("Cybereye w/ Anti-Dazzle x2")'],
                        ],
                    },
                },
                {
                    p: "Mission Kit quick NPCs give the box set's simplified Role Abilities (\"Solo 2: +2 Initiative\"). In our game use the Core ability at that Rank, or treat it as flavour.",
                    muted: true,
                },
            ],
            source: 'Core Rulebook p. 412; Danger Gal Dossier p. 7; Everyday People pp. 2–3; Night City Gang Guide p. 2; Tales of the RED: Hope Reborn p. 38; Edgerunners Mission Kit',
        },
        {
            id: 'core',
            title: "Core's sample NPCs: Mooks to Boss",
            blocks: [
                {
                    p: "Core's ten templates. They have **no Role, Role Ability or LUCK** unless noted (the Netrunner has Interface 4, the Outrider Moto 4, the Pyro Combat Awareness 4). Errata v1.25 applied. The street-encounter tables reskin them by swapping gear: [Random tables: Street encounters](/reference/gm-tables#encounters-core).",
                },
                block(
                    ALL.filter((e) => fromBook('core')(e) && !isTrauma(e)),
                    { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons', 'Notes'] },
                ),
            ],
            source: 'Core Rulebook pp. 412–416; Core Rulebook Errata v1.25',
        },
        {
            id: 'mission-kit',
            title: '2070s quick NPCs {warn|Mission Kit}',
            blocks: [
                {
                    p: "Nameless opponents from the Mission Kit's missions: the closest thing to 2070s street opposition. Each has a Neuroport, so it can be quickhacked. The missions' habits worth keeping: hired hustle fight until **5 HP or less** and then run if they can; a netrunner bails at Seriously Wounded; field about one per Edgerunner.",
                },
                block(
                    ALL.filter(fromBook('mk', 'karaoke-night')),
                    { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons', 'Notes'], hide: ['2070s', 'Mission Kit'] },
                ),
            ],
            source: 'Edgerunners Mission Kit (The Jacket pp. 21, 35–37); Karaoke Night DLC pp. 7, 9, 11',
        },
        {
            id: 'hardened',
            title: 'Hardened Mooks, Lieutenants and Mini-Bosses {pill|IR2} {pill|IR3}',
            blocks: [
                {
                    callout: "Hardened opposition is for **combat-built crews**: each one replaces its Core tier at the same count. Who counts as Hardened, and when to field them: [GM: Hardened opposition](/reference/gm#hardened). Random twists for them: [Spicing up the opposition](/reference/gm-tables#opposition).",
                },
                { h3: 'Hardened Mooks {pill|Hardened Mooks}' },
                { p: '1 per Edgerunner. Their loot is about what Core Mooks carry.', muted: true },
                block(ALL.filter(fromBook('hardened-mooks')), { columns: ['HP', 'SP', 'REF', 'Weapons'], hide: ['Hardened Mooks'] }),
                { h3: 'Hardened Lieutenants {pill|Hardened Lts}' },
                {
                    p: "1 per 2 Edgerunners, and only against a fully Hardened crew. The two Reclaimer Chiefs lead Hardened Mooks well: **Lightning** from the front, **Thunder** from the back. The Security Officers **Raid** and **Siege** suit objective fights indoors, with lots of cover and terrain.",
                    muted: true,
                },
                block(ALL.filter(fromBook('hardened-lieutenants')), { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons'], hide: ['Hardened Lts'] }),
                { h3: 'Hardened Mini-Bosses {pill|IR3}' },
                {
                    p: "1 per 3 Edgerunners. Remember their gear, cyberware and Role Abilities (the Outrider adds Moto to vehicle Checks; decide whether the Veteran took his Black Lace before the fight). The Assassin makes a good sudden encounter that slows things down; Executive Protection a temporary wall that keeps the story moving.",
                    muted: true,
                },
                block(ALL.filter(fromBook('ir3')), { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons'], hide: ['IR3'] }),
                {
                    p: 'More Hardened blocks: the [Danger Gal Dossier](#dgd), [Night City 2045](#nc2045) and the [Gang Guide](#gangers) mark theirs in the Level column.',
                    muted: true,
                },
            ],
            source: 'Hardened Mooks DLC pp. 2–3; Hardened Lieutenants DLC pp. 2–6; Interface RED vol. 2 pp. 4–14; Interface RED vol. 3 pp. 4–7',
        },
        {
            id: 'goons',
            title: 'Improvised goons and throwaway gonks',
            blocks: [
                {
                    p: "For a fight you didn't plan. **The 3-Goon Method**: one Skill number for everything the goon would know, `Skill + 1d10`; pick weapons and cyberware from its list. Only Elite goons can dodge bullets. How to run it: [GM: Other GMs' house rules](/reference/gm#listen-up).",
                },
                block(ALL.filter(fromBook('listen-up')), { columns: ['HP', 'SP', 'Weapons'], hide: ['3-Goon Method', 'Listen Up'] }),
                {
                    p: "**Gonks** have no HP at all: any 2 hits that do damage drop one (a Bozo gonk drops to 1 Armor-Piercing hit). Good for teaching combat, or for a horde.",
                },
                block(ALL.filter(isGonk), { columns: ['SP', 'Weapons'] }),
            ],
            source: 'Listen Up! (JonJonTheWise) pp. 4–6; So You Missed Gen Con DLC pp. 6, 13',
        },
        {
            id: 'trauma-team',
            title: 'Trauma Team',
            blocks: [
                {
                    p: "Coverage, prices and calling them: [General: Trauma Team](/reference/combat#healing). The 2070s company, Trauma Team International: [Night City: Corporations now](/reference/night-city#corps-now).",
                },
                {
                    list: [
                        "**Arrival**: `1d6` Rounds after the call, at the top of the Initiative Queue, in an [AV-4](/compendium/vehicles/av-4) with a Vehicle Heavy Weapon Mount carrying a Tsunami Arms Helix, 4 Cryotanks and an operating table.",
                        '**The team**: a Doctor, a Medical Assistant, a Pilot and 2 Security Officers.',
                        '**On the ground**: they land as close as they can, put every client in a Cryopump the Turn they arrive, and leave under covering fire as soon as every client is aboard.',
                        "**In a fight**: like a Lawman's Backup. One **Combat Number** (10 for every member) for attacking with their gear and for defending, `+ 1d10`; it also covers their medical and piloting skills. They **can't dodge bullets**.",
                    ],
                },
                block(
                    ALL.filter((e) => isTrauma(e) && fromBook('core')(e)),
                    { columns: ['Role', 'HP', 'SP', 'Weapons'], hide: ['Trauma Team'] },
                ),
                { h3: 'Trauma Team in 2045 {pill|DGD} {pill|NC2045}' },
                {
                    p: "Full stat blocks: the Danger Gal Dossier's Squad NC4-2 (a whole crew, all Hardened) and Night City 2045's Watson medtech and pilot.",
                    muted: true,
                },
                block(
                    ALL.filter((e) => isTrauma(e) && !fromBook('core')(e)).sort(byLevel).reverse(),
                    { columns: ['Level', 'Role', 'HP', 'SP', 'Weapons'], hide: ['Trauma Team', 'Squad NC4-2', 'Watson Development'] },
                ),
            ],
            source: 'Core Rulebook pp. 222–224; Danger Gal Dossier pp. 112–117; Night City 2045 p. 198',
        },
        {
            id: 'fixers',
            title: 'Night Market Fixers {pill|BC}',
            blocks: [
                {
                    p: "The six Fixers who run Black Chrome's Night Markets: public figures crews deal with, not villains. Where and when each market runs, and its house rules: [Fixer: The markets](/reference/fixer#markets); how a Night Market works: [Fixer: Night Markets](/reference/fixer#nightmarket). *TUp* in their gear = improved by a Tech's Maker.",
                },
                block(ALL.filter(fromBook('bc')), { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons', 'Notes'], hide: ['Night Market', 'BC'] }),
                { h3: 'More Fixers' },
                block(rest('Fixer').sort(byLevel), { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons'] }),
                {
                    p: 'Also the [Minimallism Fixer](/compendium/npcs/minimallism-fixer-nc2045) {pill|NC2045}; where the market Fixers hang out: [Districts & places](/reference/districts).',
                    muted: true,
                },
            ],
            source: 'Black Chrome pp. 133–153 (v1.5); Tales of the RED: Street Stories; Seeing Double DLC',
        },
        {
            id: 'gangers',
            title: 'Gangers by gang',
            blocks: [
                {
                    p: "Who the gangs are, their turf and colours: [Night City: Gangs](/reference/night-city#gangs) (2045) and [Gangs now](/reference/night-city#gangs-now) (2070s). The Gang Guide gives one base member per gang (2045); the adventures and Tales of the RED add more. Core's [Boosterganger and Road Ganger](#core), the [Mission Kit's](#mission-kit) Valentinos and Maelstrom and the named [DGD](#dgd) gangers are in their own sections.",
                },
                block(GANGERS, { columns: [GANG, 'Level', 'HP', 'SP', 'Weapons'], sort: byGang, hide: GANGERS.map(gangOf) }),
            ],
            source: 'Night City Gang Guide pp. 3–24; Tales of the RED: Street Stories pp. 66–69; Tales of the RED: Hope Reborn; Interface RED vol. 4; Con Jobs DLC',
        },
        {
            id: 'security',
            title: 'Security, law and military',
            blocks: [
                {
                    p: "Core's [Bodyguard, Security Operative and Security Officer](#core), the [Hardened](#hardened) guards, the [Everyday People](#civilians) bouncer and guard, and Night City 2045's [deputized forces, corp guards and NCPD](#nc2045) are in their own sections. Who polices what: [Night City: Law](/reference/night-city#law-now).",
                },
                block(rest('Security', 'Law', 'Military').sort(byLevel), { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons'] }),
            ],
            source: 'So You Missed Gen Con DLC p. 6; Seeing Double DLC pp. 8–10; Con Jobs DLC; Tales of the RED: Street Stories p. 69; Tales of the RED: Hope Reborn',
        },
        {
            id: 'corporate',
            title: 'Corporates, medics and media',
            blocks: [
                {
                    p: "Also: the [Hardened](#hardened) Arasaka Assassin, Executive Protection and Militech Veteran; the Mission Kit's [Arasaka Soldier](#mission-kit); [Trauma Team](#trauma-team); the Everyday People [researcher and wage slave](#civilians); the Danger Gal [Puma Squad](#dgd) and Network 54.",
                },
                block(rest('Corporate', 'Medical', 'Media', 'Performer').sort(byLevel), { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons'] }),
            ],
            source: 'So You Missed Gen Con DLC p. 6; Con Jobs DLC; Tales of the RED: Hope Reborn',
        },
        {
            id: 'civilians',
            title: 'Everyday people and civilians',
            blocks: [
                {
                    p: "Night City's ordinary people (bartenders, clerks, bouncers, cabbies) for social scenes: roll their Skill base against the crew's in an Opposed Check instead of setting a flat DV. If it comes to a fight they're Mooks. Each has variants in the book (a dive-bar bartender, a mime, a snitch...): see the entry.",
                },
                block(ALL.filter(fromBook('everyday-people')), { columns: ['Role', 'HP', 'SP', 'Weapons'], hide: ['Everyday People'] }),
                { h3: 'Making your own {pill|Everyday People}' },
                {
                    table: {
                        head: ['STAT points (max)', 'Skill points (max)', 'HP', 'SP', 'Combat Skill bases', 'Other Skill bases', 'Gear', 'Cyberware', 'Role'],
                        rows: [['33 (6)', '30 (10)', '20–35', '0–7', '6–10', '8–12', '300eb, Poor Quality weapons', '500eb', 'Maybe a Role Ability at Rank 2']],
                    },
                },
                { p: "Otherwise build them like any NPC: [GM: Building your own NPC](/reference/gm#npc-levels).", muted: true },
                { h3: 'More civilians' },
                block(rest('Civilian', 'Generic'), { columns: ['Level', 'HP', 'SP', 'Weapons'] }),
                { p: 'Night City 2045 has many more, district by district: [Night City 2045 locals](#nc2045).', muted: true },
            ],
            source: 'Everyday People DLC pp. 2–12; Seeing Double DLC p. 10; Tales of the RED: Hope Reborn; Con Jobs DLC',
        },
        {
            id: 'edgerunners',
            title: 'Edgerunners, netrunners and nomads',
            blocks: [
                {
                    p: "Rival crews, hired guns, netrunners and road people. Core's [Netrunner, Reclaimer Chief, Outrider and Pyro](#core), the [Hardened](#hardened) Netrunners, Reclaimer Chiefs, Outrider, Pyro and Sniper, and the Danger Gal Dossier's [independents and Team Monster](#dgd) are in their own sections.",
                },
                block(rest('Edgerunner', 'Netrunner', 'Nomad', 'Cyberpsycho').sort(byLevel), { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons'] }),
                { h3: 'Single Shot Pack pregens {pill|IR1}' },
                {
                    p: "Ten streetrat-built characters (Role Rank 4) and two Exec Team Members. Each counts as a **Lieutenant** as an NPC. All wear Light Armorjack and carry an Agent and 500eb.",
                    muted: true,
                },
                block(ALL.filter(fromBook('single-shot')), { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons'], hide: ['Pregen', 'Single Shot'] }),
                { h3: 'Fast and Furriest pregens {pill|Fast and Furriest}' },
                block(ALL.filter((e) => fromBook('fast-furriest')(e) && e.category === 'Pregen'), { columns: ['Role', 'HP', 'SP', 'REF', 'Weapons'], hide: ['Fast and Furriest', 'Crossover'] }),
            ],
            source: 'Single Shot Pack p. 2; Fast and Furriest DLC; Interface RED vol. 1 pp. 9–31; Tales of the RED: Hope Reborn; So You Missed Gen Con DLC',
        },
        {
            id: 'dgd',
            title: 'Danger Gal Dossier: who\'s who in 2045 {pill|DGD}',
            blocks: [
                {
                    p: "Named people of 2045 Night City by faction, strongest first, as the book lists them: players can take them as Lifepath contacts, GMs as opponents or templates (two Mook cops make a fine dogpile). Errata applied. Trauma Team's Squad NC4-2 is under [Trauma Team](#trauma-team).",
                },
                ...grouped(
                    ALL.filter((e) => isDgd(e) && !isTrauma(e)),
                    (e) => e.tags?.[0] ?? '',
                    (g) => FACTIONS[g] ?? g,
                    FULL,
                    ['DGD'],
                ),
            ],
            source: 'Danger Gal Dossier pp. 7, 9–149 (with its errata); Danger Gal Dossier+',
        },
        {
            id: 'nc2045',
            title: 'Night City 2045 locals by district {pill|NC2045}',
            blocks: [
                {
                    p: "The archetypes a crew meets in each district: guards, cops, gangers, workers and locals, all short blocks with a Combat # (COM #). Click a district for the place itself. Trauma Team's are under [Trauma Team](#trauma-team).",
                },
                ...grouped(
                    ALL.filter((e) => isNc2045(e) && !isTrauma(e)).sort(byLevel),
                    districtOf,
                    districtHeading,
                    [{ label: 'Who', value: (e) => e.category ?? '' }, ...COMPACT],
                    ['NC2045'],
                    byName,
                ),
            ],
            source: 'Night City 2045, the district chapters (pp. 64–298)',
        },
        {
            id: 'creatures',
            title: 'Creatures',
            blocks: [
                block(ALL.filter((e) => e.category === 'Creature'), { columns: ['Level', 'HP', 'SP', 'Weapons', 'Notes'] }),
            ],
            source: 'Con Jobs DLC; Tales of the RED: Street Stories p. 70',
        },
        {
            id: 'elflines',
            title: 'Elflines Online monsters {pill|Elflines}',
            blocks: [
                {
                    p: "Monsters of the MMO, for a session inside it. Making your own from any Mook, and loot: [GM: Running Elflines Online](/reference/gm#elflines-gm). Who you meet there: [Random tables: Elflines](/reference/gm-tables#elflines-npcs).",
                },
                block(ALL.filter((e) => isElflines(e) && !tagged(e, 'Miasmelf')), { columns: ['HP', 'SP', 'REF', 'Weapons'], hide: ['Elflines'] }),
                { h3: 'The Miasmelves {pill|Magic Returns}' },
                block(ALL.filter((e) => isElflines(e) && tagged(e, 'Miasmelf')), { columns: ['Level', 'HP', 'SP', 'REF', 'Weapons'], hide: ['Elflines', 'Miasmelf'] }),
                { h3: 'Rank 0 player pregens {pill|Elflines}' },
                { p: "Ready-made characters for players logging in, one per class. Playing the game, classes and magic: [Gear: Elflines Online](/reference/gear#elflines).", muted: true },
                block(ALL.filter((e) => e.category === 'Pregen' && tagged(e, 'Elflines Online')), { columns: ['HP', 'SP', 'REF', 'Weapons'], hide: ['Elflines Online', 'Rank 0'] }),
            ],
            source: 'Interface RED vol. 2 (Elflines Online); Elflines Online: Magic Returns DLC',
        },
        {
            id: 'defences',
            title: 'Traps, turrets and drones from the adventures',
            blocks: [
                {
                    p: "Variants on Core's defences; the Core ones (turrets, automated melee weapons, Blood Swarm) and how a Netrunner runs them are on [Netrunner: Physical security](/reference/netrunner#security). Counter = the Check (and time) to switch it off from beside it or its panel.",
                },
                {
                    table: {
                        head: ['Defence', 'HP', 'Spot', 'Counter', 'Attack'],
                        rows: [
                            ['Laser grid {pill|Hope Reborn} {pill|Seeing Double}', '–', '`DV17 Perception`', '`DV17 Electronics/Security Tech`, 1 minute, at its control panel', 'Entering its space or moving 2+ m/yds through it: **4d6**; armour reduces it and is ablated. Slip through with `DV17 Contortionist`'],
                            ['High-grade laser grid {pill|Gen Con}', '–', 'Invisible unless smoke, dust or chalk fills the air. Hear the hum `DV13 Perception`; spot the emitters `DV17 Perception`', "Can't be switched off from the room. Each emitter lens shot out (an Aimed Shot from 1–6 m/yds) or cut off (`DV17 Electronics/Security Tech` at its cable) lowers the Contortionist DV by 1, to −3 at most; or take its Control Node in the NET", 'As a laser grid, but **4d6 ignores armour** (and ablates it). `DV17 Contortionist` to cross'],
                            ['Electrified floor or water {pill|Hope Reborn}', '20', '`DV17 Perception`', '`DV13 Electronics/Security Tech`, 1 minute, at a panel or beside it', '**6d6** on first touching it and at the end of each Turn you stay on it; armour reduces it but isn\'t ablated'],
                            ['Automated turret, assault rifle {pill|Hope Reborn} {pill|Seeing Double}', '25', '–', '`DV17 Electronics/Security Tech`, 5 minutes', 'Combat # 14, Assault Rifle **5d6** (Seeing Double: 25 Armor-Piercing rounds); fires on anyone without an authorised badge'],
                            ['Advanced turret, grenade launcher {pill|Hope Reborn}', '30', '–', '`DV17 Electronics/Security Tech`, 5 minutes', 'Combat # 16, Grenade Launcher **6d6**'],
                            ['Spider drone {pill|Seeing Double}', '40', '–', '`DV21 Electronics/Security Tech`, 5 minutes', 'Assault Rifle with 45 Armor-Piercing rounds (**5d6**) and a Dartgun with 8 poison darts; attacks anyone without the right RFID badge'],
                            ['Large air drone, grenade loadout {pill|Con Jobs}', '20 (SP7)', '–', '`DV21 Electronics/Security Tech`, 5 minutes', 'MOVE 6. Grenade Launcher **6d6** with 2 Armor-Piercing grenades; flies back to its controller to reload'],
                            ['Mini air drone, paint loadout {pill|Con Jobs}', '15 (SP4)', '–', '`DV17 Electronics/Security Tech`, 5 minutes', 'MOVE 6. Air pistol with 12 acid paintballs (each hit −1 SP, no damage) and a Heavy Pistol (**3d6**, 8 Armor-Piercing rounds)'],
                            ['Pressure-plate mine {pill|Hope Reborn}', '10', '`DV17 Perception`', '`DV17 Demolitions`, 1 minute', 'Stepping on it: as an Armor-Piercing Grenade, **6d6** to everyone within 10 m/yds'],
                            ['Timed biotoxin gas bomb {pill|Hope Reborn}', '10', '`DV17 Perception` or `DV17 Electronics/Security Tech`', '`DV17 Demolitions`, 1 minute', 'Everyone in the area: `DV15 Resist Torture/Drugs` or **3d6** straight to HP (armour neither stops it nor is ablated)'],
                            ['Improvised timed bomb {pill|Hope Reborn}', '–', '`DV9 Perception`', "`DV13 Demolitions`, an Action. Failing doesn't set it off, moving it does (`DV9 Demolitions` tells you so)", 'As a grenade: **6d6** within 10 m/yds'],
                            ['Steel door / vault door {pill|Gen Con} {pill|Seeing Double}', 'Thin 20, thick 50 a layer', '–', 'Vault: `DV17 Pick Lock` or `DV21 Electronics/Security Tech`', "Attacks on it hit automatically. Gunfire can't open a hole in thick steel big enough to climb through; breaking a vault is loud"],
                        ],
                    },
                },
                { p: "Hope Reborn's, as compendium entries: [Electrical Flooring Trap](/compendium/drones/electrical-flooring-trap-flooded-room-hr), [Biotoxin Bomb](/compendium/drones/biotoxin-bomb-hr), [Vox & Populi's Mine](/compendium/drones/vox-and-populis-mine-hr), [Electrified Stage](/compendium/drones/electrified-stage-hr) and the [Optional Advanced Automated Turret](/compendium/drones/optional-advanced-automated-turret-hr).", muted: true },
            ],
            source: 'So You Missed Gen Con DLC pp. 10–13, 20–22; Seeing Double DLC p. 9; Con Jobs DLC p. 22; Tales of the RED: Hope Reborn pp. 59, 111, 137, 143, 172',
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 222–224 (Trauma Team), 399–400 (NPC levels), 412–416 (sample NPCs); Core Book Errata v1.25',
        'Edgerunners Mission Kit (The Jacket); Karaoke Night DLC',
        'Hardened Mooks DLC; Hardened Lieutenants DLC; Interface RED vol. 2 (Hardened Mooks and Lieutenants, Elflines Online)',
        'Interface RED vol. 1 (Single Shot Pack); Single Shot Pack DLC',
        'Interface RED vol. 3 (Hardened Mini-Bosses); Interface RED vol. 4',
        'Black Chrome pp. 133–153 (Night Market Fixers), v1.5',
        'Danger Gal Dossier and Danger Gal Dossier+',
        'Night City 2045, district chapters',
        'Everyday People DLC; Night City Gang Guide DLC',
        'Listen Up! (JonJonTheWise): the 3-Goon Method',
        'So You Missed Gen Con DLC; Seeing Double DLC; Con Jobs DLC',
        'Tales of the RED: Street Stories; Tales of the RED: Hope Reborn',
        'Elflines Online: Magic Returns DLC',
    ],
};
