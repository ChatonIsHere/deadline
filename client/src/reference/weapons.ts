import { inPlay, KIND_BY_ID, type Weapon } from '@shared/compendium';
import { itemBlock, itemTable, type ItemTableOptions } from './from-compendium';
import type { RefBlock, RefContent, RefTable } from './types';

// The full weapon and armour catalogue. The item tables are built from the compendium (src/shared/compendium), so
// they always match it; the rules around them are written here. Combat rules live on the general page.

const WEAPONS = KIND_BY_ID.weapons.entries as Weapon[];
/** Core's weapon types */
const GENERIC = new Set(['medium-pistol', 'heavy-pistol', 'very-heavy-pistol', 'smg', 'heavy-smg', 'shotgun', 'assault-rifle', 'sniper-rifle', 'bow', 'crossbow', 'grenade-launcher', 'rocket-launcher']);
const GENERIC_MELEE = new Set(['light-melee-weapon', 'medium-melee-weapon', 'heavy-melee-weapon', 'very-heavy-melee-weapon']);
/** Core's own Exotic weapons table */
const coreExotic = (e: Weapon) => e.sources[0].book === 'core' && !!e.tags?.includes('Exotic');
/** Named weapons of these types (Core's brand examples included, its Exotics not) */
const named =
    (...types: string[]) =>
    (e: Weapon) =>
        types.includes(e.type) && !GENERIC.has(e.id) && !GENERIC_MELEE.has(e.id) && !coreExotic(e);
/** Shotgun-type exotics a reader looks for with the heavy weapons: the flamethrowers, the Militech Aegis, the Nomad Air Cannon */
const shotgunHeavy = (e: Weapon) => e.type === 'Shotgun' && (e.skill === 'Heavy Weapons' || e.id === 'nomad-air-cannon');
const shotgunsLast = (a: Weapon, b: Weapon) => Number(a.type === 'Shotgun') - Number(b.type === 'Shotgun');

/** A column the weapons kind doesn't have; `end` puts it after the kind's columns instead of after the name */
type Extra = { label: string; value: (e: Weapon) => string; num?: boolean; end?: boolean };
const TYPE: Extra = { label: 'Type', value: (e) => e.type };
const SLOTS: Extra = { label: 'Slots', value: (e) => String(e.slots ?? (e.tags?.includes('Exotic') ? 0 : 3)), num: true, end: true };
const AMMO: Extra = { label: 'Ammo', value: (e) => e.ammo ?? '–', end: true };

/** A weapons table from the compendium, with extra columns (Type, Slots, Ammo) */
function weaponBlock(opts: ItemTableOptions<'weapons'>, extra: Extra[]): RefBlock {
    const t = itemTable('weapons', opts);
    let entries = WEAPONS.filter((e) => (opts.allBooks || inPlay(e)) && (!opts.filter || opts.filter(e)));
    if (opts.sort) entries = [...entries].sort(opts.sort);
    const start = extra.filter((c) => !c.end);
    const end = extra.filter((c) => c.end);
    const kindCols = t.head.length - 1 - (opts.cost === false ? 0 : 1) - (opts.text === false ? 0 : 1);
    const cells = (cols: Extra[], e: Weapon) => cols.map((c) => c.value(e));
    return {
        table: {
            head: [t.head[0], ...start.map((c) => c.label), ...t.head.slice(1, 1 + kindCols), ...end.map((c) => c.label), ...t.head.slice(1 + kindCols)],
            rows: t.rows.map((r, i) => [r[0], ...cells(start, entries[i]), ...r.slice(1, 1 + kindCols), ...cells(end, entries[i]), ...r.slice(1 + kindCols)]),
            num: [
                ...start.flatMap((c, i) => (c.num ? [i + 1] : [])),
                ...(t.num ?? []).map((n) => n + start.length),
                ...end.flatMap((c, i) => (c.num ? [1 + start.length + kindCols + i] : [])),
            ],
        },
    };
}

/** Item tables with the same columns, as one */
const joined = (...tables: RefTable[]): RefBlock => ({ table: { ...tables[0], rows: tables.flatMap((t) => t.rows) } });

export const weapons: RefContent = {
    eyebrow: "Cyberpunk RED · Kit",
    blurb: "Every weapon type and quality, attachments and gunsmith kits, ammunition, grenades, rockets and explosives, the exotic weapons, the Mission Kit's Power, Smart and Tech guns, every named gun, blade, bow and launcher (Black Chrome, Interface RED, Danger Gal Dossier and the DLCs, with the 2026 errata), armour and shields, and ACPA power armour. The tables come from the compendium. How to shoot them is on the General page.",
    sections: [
        {
            id: "ranged",
            title: "Ranged weapons",
            blocks: [
                {
                    p: "How to shoot: [Ranged combat](/reference/general#ranged), [Autofire](/reference/general#autofire), [Explosives](/reference/general#explosives). Weapon Skills are linked to REF. Range DVs: [Range tables](#ranges). Every item on this page links to its compendium entry; the full lists: [every weapon in the compendium](/compendium/weapons), [ammunition](/compendium/ammo), [attachments](/compendium/attachments), [armour & shields](/compendium/armor).",
                },
                weaponBlock({ filter: (e) => GENERIC.has(e.id), columns: ['DMG', 'ROF', 'Mag', 'Hands', 'Conceal', 'Skill'] }, [AMMO]),
                {
                    cards: [
                        {
                            title: "Reading it",
                            blocks: [
                                { p: "**ROF**: attacks per Attack Action. **Mag**: rounds held without mods. **Ammo**: what you buy for it. **Conceal**: can be hidden under clothing with Conceal/Reveal Object. **Slots** (named guns): attachment slots still free." },
                            ],
                        },
                        {
                            title: "Attachment slots",
                            blocks: [
                                { p: "Every non-Exotic ranged weapon has **3 slots**. See [Attachments](#attachments)." },
                            ],
                        },
                        {
                            title: "Price categories",
                            blocks: [
                                { p: "10eb Cheap · 20eb Everyday · 50eb Costly · 100eb Premium · 500eb Expensive · 1,000eb Very Expensive · 5,000eb Luxury · 10,000eb+ Super Luxury. Costs below give the eb and the category: pay the eb, and use the category to find one (they differ for some odd prices)." },
                            ],
                        },
                        {
                            title: "Buying direct {warn|Mission Kit}",
                            blocks: [
                                { p: "Can't find it through a Fixer or Night Market? Buy straight from the maker or a licensed dealer at **double** the price, unless it's custom, one of a kind or the GM says no. Nobody will buy it back from you at that price." },
                            ],
                        },
                        {
                            title: "2070s guns {warn|Mission Kit}",
                            tone: "note",
                            blocks: [
                                { p: "Firearms now come as **Power**, **Smart** or **Tech** weapons, each with its own rule: see [Power, Smart & Tech](#firearm-types)." },
                            ],
                        },
                    ],
                },
                { p: "Cyberweapons (Popup weapons, Wolvers, Cyberarm guns, the Mission Kit's Mantis Blades, Gorilla Arms and Monowire) are on [Cyberware](/reference/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 93–94, 341, 385; Edgerunners Mission Kit pp. 7, 26; Night Market Index",
        },
        {
            id: "melee",
            title: "Melee weapons",
            blocks: [
                { p: "Rules: [Melee combat](/reference/general#melee). `DEX + Melee Weapon + 1d10`; melee ignores half the target's SP. Hands depend on the actual weapon, not its class." },
                weaponBlock({ filter: (e) => GENERIC_MELEE.has(e.id), columns: ['DMG', 'ROF', 'Hands', 'Conceal'] }, []),
                { p: "Something not on the list? The GM picks the nearest class (the book's own call: a bronze khopesh is Heavy). Named blades: [Named melee weapons](#named-melee).", muted: true },
            ],
            source: "Core Rulebook pp. 91–92, 340; Night Market Index",
        },
        {
            id: "quality",
            title: "Quality & brands",
            blocks: [
                {
                    cards: [
                        {
                            title: "Poor",
                            tone: "threat",
                            blocks: [{ p: "Malfunctions on a Critical Failure (a 1 on the attack): spend an Action to clear it, no Check. Melee too: the grip comes loose or the blade bends (FAQ)." }],
                        },
                        {
                            title: "Standard",
                            blocks: [{ p: "As listed." }],
                        },
                        {
                            title: "Excellent",
                            tone: "ok",
                            blocks: [{ p: "**+1** to Attack Checks with it." }],
                        },
                        {
                            title: "Exotic weapons",
                            blocks: [{ p: "Always Standard (\"Average\") Quality unless the description says otherwise. Cyberweapons can't be bought Poor or Excellent; a Tech can upgrade them (FAQ)." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Standard cost", "Poor", "Excellent"],
                        rows: [
                            ["50eb", "20eb", "100eb"],
                            ["100eb", "50eb", "500eb"],
                            ["500eb", "100eb", "1,000eb"],
                        ],
                    },
                },
                { p: "**Polymer One-Shots**: cheap 3D-printed polymer handguns in bright designer colours (the dated Cyberteen line has airbrushed cases), sold in some Vendits and most Oasis convenience stores with easy-load caseless ammo. They're **Poor Quality pistols** of the matching type. Pre-war guns (Berettas, Webleys, Colts) still turn up in Night Markets and pawn shops, but most modern guns are caseless, so old ones need hand-loaded ammo; military surplus comes with its caseless ammo.", muted: true },
                { h3: "Brand examples" },
                {
                    table: {
                        head: ["Type", "Poor", "Standard", "Excellent"],
                        rows: [
                            ["Medium Pistol", "Dai Lung Streetmaster", "Federated Arms X-9mm", "Militech \"Avenger\""],
                            ["Heavy Pistol", "Dai Lung Magnum", "Mustang Arms \"Mark III\"", "Nova \"Cityhunter\""],
                            ["Very Heavy Pistol", "Federated Arms \"Super Chief\"", "Sternmeyer P-35", "Militech \"Boomer Buster\""],
                            ["Bow", "GunMart \"Sherwood\"", "Eagletech \"Tomcat\"", "Eagletech \"Bearcat\""],
                            ["Crossbow", "GunMart \"Hunter\"", "Eagletech \"Striker\"", "Eagletech \"Scorpion\""],
                            ["SMG", "Federated Arms Tech-Assault III", "Militech \"Mini-Gat\"", "Arasaka \"Minami 10\""],
                            ["Heavy SMG", "Chadran Arms \"City Reaper\"", "Sternmeyer SMG-21", "Militech \"Viper\""],
                            ["Shotgun", "GunMart \"Home Defender\"", "Arasaka \"Rapid Assault\"", "Militech \"Bulldog\""],
                            ["Assault Rifle", "Chadran Arms \"Jungle Reaper\"", "Militech \"Ronin\"", "Militech \"Dragon\""],
                            ["Sniper Rifle", "GunMart \"Snipe-Star\"", "Nomad \"Long Rifle\"", "Arasaka WSSA Sniper System"],
                            ["Grenade Launcher", "Towa Manufacturing Type-G", "Militech \"Mini-Grenade\"", "Tsunami Arms Type-18"],
                            ["Rocket Launcher", "Towa Manufacturing Type-R", "Militech \"Urban\"", "Militech \"Hotshot\""],
                        ],
                    },
                },
                { p: "Each of these, and more, has its own listing in Toggle's Temple: see the named weapon tables below.", muted: true },
                { p: "Converting Cyberpunk 2020 weapons {pill|IR1}: see [Running the game](/reference/gm#convert-2020). Optional Damaged gear and malfunction rules: [Gear](/reference/gear#breaking).", muted: true },
            ],
            source: "Core Rulebook pp. 95, 321–322, 342; FAQ v1.3; Interface RED vol. 1 Old Guns Never Die pp. 2–4",
        },
        {
            id: "attachments",
            title: "Attachments",
            blocks: [
                {
                    p: "Non-Exotic ranged weapons have **3 slots**. Attachments that share a physical spot can be combined if you pay the slots for each; the same attachment twice does nothing. Attachments are made for one weapon type and don't move to another type. Exotic weapons take none unless their text says so.",
                },
                itemBlock('attachments', {
                    filter: (e) => ['Bayonet', 'Magazine', 'Scope', 'Underbarrel', 'Fire control', 'Muzzle', 'Rebuild'].includes(e.category) && !['pistol-autosear', 'shotgun-automatic-control-group', 'smg-cyclic-internals'].includes(e.id),
                    columns: ['Fits', 'Slots'],
                }),
                { p: "{warn|Mission Kit} A Rebuild takes 1 hour to fit or remove, and a gun holds only one. An Exotic ranged weapon can take one in a single slot if it has one free.", muted: true },
                { h3: "Clip chart" },
                {
                    table: {
                        head: ["Weapon", "Standard", "Extended", "Drum"],
                        rows: [
                            ["Medium Pistol", "12", "18", "36"],
                            ["Heavy Pistol", "8", "14", "28"],
                            ["Very Heavy Pistol", "8", "14", "28"],
                            ["SMG", "30", "40", "50"],
                            ["Heavy SMG", "40", "50", "60"],
                            ["Shotgun", "4", "8", "16"],
                            ["Assault Rifle", "25", "35", "45"],
                            ["Sniper Rifle", "4", "8", "12"],
                            ["Grenade Launcher", "2", "4", "6"],
                            ["Rocket Launcher", "1", "2", "3"],
                        ],
                        num: [1, 2, 3],
                    },
                },
                { h3: "Gunsmith kits {pill|IR5 SoF} {warn|Check with GM}" },
                {
                    p: "From Solo of Fortune 2045. None of these use a slot and all can go on Exotic weapons unless noted. The DV17 ones are fitted with a Weaponstech Check.",
                },
                itemBlock('attachments', { filter: (e) => e.category === 'Gunsmith kit' || ['pistol-autosear', 'shotgun-automatic-control-group', 'smg-cyclic-internals'].includes(e.id), columns: ['Fits'] }),
                { p: "Range Table Modification kits (100eb each, one at a time) move a weapon onto another row of the range tables: see [Range tables](#ranges).", muted: true },
                { p: "\"Autofire (Row N)\" means: roll on that row of the expanded Autofire table in [Range tables](#ranges), damage multiplier capped at N. Core weapons' Autofire (3) is the SMG row, (4) the Assault Rifle row.", muted: true },
                { h3: "Invented upgrades {pill|Invented Tech}" },
                { p: "Upgrades a Tech has invented, fitted with the Upgrade Expertise (or bought from an NPC Tech who knows the design): see [Invented upgrades](/reference/tech#invented-upgrades).", muted: true },
                itemBlock('attachments', { filter: (e) => e.category === 'Invented upgrade', columns: ['Fits'] }),
                { h3: "Corgo 77 attachments and mods {pill|Corgo 77}" },
                { p: "The homebrew add-on's attachment types and weapon mods (one mod per weapon). Its rules: [Corgo's 77](/reference/corgo77#attachments).", muted: true },
                itemBlock('attachments', { filter: (e) => ['Barrel', 'Grip', 'Internals', 'Mount', 'Stock', 'Accessory', 'Melee Range Modification', 'Weapon mod'].includes(e.category), columns: ['Fits', 'Slots'] }),
            ],
            source: "Core Rulebook pp. 96, 342–344; Edgerunners Mission Kit pp. 30–31; Interface RED vol. 5 Toggle's Temple pp. 37, 48 and 12 Days of REDmas p. 100; Solo of Fortune 2045 pp. 111–112, 115; Invented Tech Upgrades",
        },
        {
            id: "firearm-types",
            title: "Power, Smart & Tech {warn|Mission Kit}",
            blocks: [
                {
                    p: "In the 2070s every gun is one of three kinds. The Mission Kit's own guns come built that way (marked Power, Smart or Tech in the tables below); any other non-Exotic gun can be converted with a Rebuild ([Attachments](#attachments)). Full combat rules: [Ranged combat](/reference/general#ranged).",
                },
                {
                    cards: [
                        {
                            title: "Power",
                            blocks: [
                                {
                                    list: [
                                        "A Critical Injury it causes does **+5** bonus damage.",
                                        "**Ricochet**: shoot a target you know is behind cover or out of sight at **−4** (an Aimed Shot takes only its own −8). Needs a clear path from the bounce point; range is still you to the target.",
                                        "A Shotgun Shell can bounce off a surface within 6 m and spread 6 m in a new direction.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Smart",
                            blocks: [
                                {
                                    list: [
                                        "Won't fire unless you're connected by a Personal Link (Interface Plug) or Subdermal Grip.",
                                        "**+1** to ranged attacks with it.",
                                        "Loads Improved Smart Ammunition of any kind it can fire; other ammo still gets the +1.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Tech",
                            blocks: [
                                {
                                    list: [
                                        "Its scope shows simple outlines through Thin cover.",
                                        "Spend your **Move Action** to charge it: it stays charged until fired or 60 s (20 Rounds).",
                                        "The next non-explosive attack is **ROF 1**, goes through Thin cover without damaging it, and ignores **half the target's SP** (round up).",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Improved Smart Ammunition",
                            tone: "ok",
                            blocks: [
                                { p: "Smart weapons only, not a Smartgun Link. Ignore every penalty for darkness, smoke, fog or other obscurement. Miss by 5 or less: shoot again at once with `14 + 1d10` (plus LUCK) instead of STAT + Skill, against the same DV; the first shot's penalties carry over. Prices in [Ammunition](#ammo)." },
                            ],
                        },
                    ],
                },
                { p: "Core rules still in play: a Smartgun Link attachment gives +1 but isn't a Smart weapon, and core Smart Ammunition needs Targeting Scope cyberware and rerolls with 10. \"Thin\" cover is the Thin HP column under [Damage, armour & cover](/reference/general#armor).", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 7–8, 30–31",
        },
        {
            id: "ammo",
            title: "Ammunition",
            blocks: [
                {
                    cards: [
                        {
                            title: "Buying it",
                            blocks: [{ p: "Bought for the weapon's ammo type: Bullet (M, H or VH Pistol, Slug, Rifle), Shotgun Shell, Arrow, Grenade, Rocket. **Grenades and rockets are bought one at a time**, everything else in 10s. Prices below are per 10 or per grenade/rocket." }],
                        },
                        {
                            title: "Grenades & rockets",
                            blocks: [{ p: "No Basic load: **Armor-Piercing is the standard** grenade and rocket. A grenade can be thrown or loaded into a Grenade Launcher." }],
                        },
                        {
                            title: "Who can load what",
                            blocks: [{ p: "All non-Exotic ranged weapons take Non-Basic ammo. Exotic weapons take Basic only (Rubber counts as Basic for them) unless their text says otherwise." }],
                        },
                        {
                            title: "\"Meat\"",
                            blocks: [{ p: "Anything not entirely inorganic: drones and full borgs aren't meat. \"Meat eyes\" checks whether the eyes are cyber (FAQ)." }],
                        },
                        {
                            title: "Calibres",
                            blocks: [{ p: "Bullet classes run by calibre: Light ≈ 6 mm, Medium ≈ 9 mm, Heavy ≈ 11 mm, Very Heavy ≈ 12 mm. Rifles fire a standard round based on the 7.62×39 mm, so almost any local Tech can make it. Most modern ammo is caseless." }],
                        },
                    ],
                },
                itemBlock('ammo', { filter: (e) => (['Basic', 'Non-Basic', 'Accessory'].includes(e.category) && e.id !== 'modball-construction-kit') || e.id === 'arrowhypo-ammunition', columns: ['Fits'] }),
                { p: "Grenade loads (EMP, Flashbang, Smoke, Teargas, CO2, Airburst...) and rockets are in [Grenades & explosives](#explosives). Battery weapons need no ammo for their powered mode: a [Battery Pack](/compendium/ammo/battery-pack) gives 8 shots and recharges in an hour. The Combat Chemistry drugs for Airburst rounds are on [Gear](/reference/gear#drugs).", muted: true },
                { h3: "Proprietary ammunition" },
                { p: "Loads made for one weapon (or a few): only what's listed under Fits can fire them. The Weeping Reaver Katana's fluid canisters are with it in [Named melee weapons](#named-melee).", muted: true },
                itemBlock('ammo', { filter: (e) => (e.category === 'Proprietary' && !['arasaka-fire', 'arasaka-acid', 'arasaka-wound-salt'].includes(e.id)) || e.id === 'modball-construction-kit', columns: ['Fits'] }),
            ],
            source: "Core Rulebook pp. 94, 322, 344–347; Errata v1.25 (slugs for Incendiary and Smart, Rubber, Smoke, AP grenades); FAQ v1.3; Edgerunners Mission Kit p. 31; Black Chrome; Interface RED vol. 2, vol. 3 Going Metal p. 105, Woodchipper's Garage; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Solo of Fortune 2045 pp. 120–121, 126–127; The 12 Days of Cutiemas; Con Jobs",
        },
        {
            id: "explosives",
            title: "Grenades & explosives",
            blocks: [
                {
                    p: "Grenades are ammunition (bought one at a time): thrown with `DEX + Athletics + 1d10` up to 25 m, or launched. Blast area, misses and dodging: [Grenades & explosives](/reference/general#explosives). Setting and defusing charges is Demolitions.",
                },
                { h3: "Grenades" },
                itemBlock('ammo', { filter: (e) => e.category === 'Grenade', columns: [] }),
                { h3: "Rockets" },
                itemBlock('ammo', { filter: (e) => e.category === 'Rocket', columns: [] }),
                { h3: "Explosives and decoys" },
                joined(itemTable('ammo', { filter: (e) => e.category === 'Explosive', columns: [] }), itemTable('gear', { filter: (e) => e.id === 'thermal-decoy' })),
                { p: "Black Chrome's **Explosives** act like grenades for area and damage but can't be loaded into a weapon; see [Black Chrome keywords](#bc-keywords).", muted: true },
            ],
            source: "Core Rulebook pp. 172–174, 344–347; Edgerunners Mission Kit p. 31; Black Chrome pp. 86–90; Interface RED vol. 3 Going Metal p. 105; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Solo of Fortune 2045 pp. 121–123; The 12 Days of Cutiemas; Tales of the RED: Street Stories",
        },
        {
            id: "exotic",
            title: "Exotic weapons",
            blocks: [
                {
                    p: "Overspecialised variants of normal weapons: they work like the base weapon except as noted. Standard Quality, no attachments and Basic ammo only unless stated. Rare and pricey at a Night Market; carrying one makes a statement.",
                },
                weaponBlock({ filter: coreExotic, columns: ['DMG', 'ROF', 'Mag', 'Hands', 'Skill'] }, [TYPE]),
                { p: "More exotics are in the named tables below, marked {pill|Exotic}. The Weapon Rebalance (July 2026) and Black Chrome v1.5 took the tag off several named guns (the ARS-5, WAA Bullpup, ST-5, Crusher, Multiple Ammunition Pistol, TearJerker, MicroCutie and 13 Black Chrome guns): the tables show the current tags.", muted: true },
            ],
            source: "Core Rulebook pp. 95, 347–349; Errata v1.25 (Air Pistol); FAQ v1.3 (Microwaver and EMP); Weapon Rebalance (July 2026)",
        },
        {
            id: "bc-keywords",
            title: "Black Chrome keywords {pill|BC}",
            blocks: [
                { p: "Black Chrome's weapons and armour use a few new keywords. Many of its guns are Exotic (Standard Quality, no attachments and Basic ammo only unless the entry says otherwise), but fewer than in the first printing: the v1.5 second printing took the tag off the AVAR, Faisal's Dead or Alive, the GunMart Special and Smart Special, the Hades, the Beast, the Perseus, the Fox, the Crowd Buster, the Ulični Uništitelj (Street Destroyer) and the three Superchrome guns, and made the Westwood Excellent. A gun without the tag takes attachments and Non-Basic ammo like any other of its type, unless its entry says otherwise (several can't take magazine attachments). The ModFire 10X and the Sternmeyer M-04 stay Exotic but get 2 slots for scopes only." },
                {
                    cards: [
                        {
                            title: "Combination",
                            blocks: [{ p: "Two or more weapons in one, a mode for each. Pick the mode for each attack; switching costs no Action. A jam in one mode doesn't jam the other unless the entry says so (the Sternmeyer M-04's does)." }],
                        },
                        {
                            title: "Thrown",
                            blocks: [
                                {
                                    list: [
                                        "**Continues to Halve SP When Thrown**: thrown weapons normally don't halve armour; these still do.",
                                        "**Counts as Half of a 2 ROF Attack**: throwing it is ROF 2, so you can make another ROF 2 Attack Check alongside.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Damage directly to HP",
                            tone: "threat",
                            blocks: [{ p: "Armour doesn't reduce it and isn't ablated; location doesn't multiply it." }],
                        },
                        {
                            title: "Destroyed / beyond repair",
                            blocks: [{ p: "**Destroyed**: broken and useless, but it can be repaired. **Destroyed Beyond Repair**: gone for good." }],
                        },
                        {
                            title: "Explosive",
                            blocks: [{ p: "A device that explodes. It may act like a grenade or rocket for area or damage, but can't be loaded into a weapon, and usually has its own rules. See [Grenades & explosives](#explosives)." }],
                        },
                        {
                            title: "Style weapons",
                            tone: "ok",
                            blocks: [{ p: "The Superchrome guns (and the Sanroo Ultra-K8 with 3+ pieces of Asia Pop) give **+2 Wardrobe & Style** while carried openly. Only once: it doesn't stack with another weapon that gives it." }],
                        },
                        {
                            title: "Armour \"with the Appearance of\" a Fashion",
                            blocks: [{ p: "It is that kind of Fashion, and spotting it as armour takes a `DV13 Wardrobe & Style` or `DV15 Perception` Check. See [Armour & shields](#armor)." }],
                        },
                        {
                            title: "One-piece suits",
                            blocks: [{ p: "Some armour isn't bought in two pieces: it's worn on body **and** head at once, with its SP in each, and both locations are repaired together." }],
                        },
                    ],
                },
            ],
            source: "Black Chrome p. 9",
        },
        {
            id: "named-pistols",
            title: "Named pistols",
            blocks: [
                { p: "Toggle's Temple, Cutiemas and Solo of Fortune guns come with attachments fitted: **Slots** is what's left free. A fitted attachment can be taken off to free its slot, but it only fits another weapon **of the same type** (a Heavy Pistol's Drum Magazine won't go on an Assault Rifle). Where a gun's eb price is above its category, pay the eb listed: the category only says how hard it is to find. {pill|Mercenary} items (Solo of Fortune) are Mercenary Level: carrying them makes you \"Hardened\" and the GM fields tougher threats.", muted: true },
                weaponBlock({ filter: named('Medium Pistol', 'Heavy Pistol', 'Very Heavy Pistol'), columns: ['DMG', 'ROF', 'Mag', 'Hands', 'Conceal'] }, [TYPE, SLOTS]),
                { p: "Mission Kit guns marked Power, Smart or Tech follow [Power, Smart & Tech](#firearm-types). Black Chrome's exotics follow [Black Chrome keywords](#bc-keywords).", muted: true },
            ],
            source: "Core Rulebook p. 342; Edgerunners Mission Kit pp. 32–33 and weapon reference sheet; Black Chrome pp. 106, 108, 112–115, 118, 121, 123 and v1.5 changelog; Weapon Rebalance (July 2026); Interface RED vol. 2 12 Days of Gunmas pp. 59–63; vol. 3 Elflines Online TCG p. 73; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 37–40, 54–55, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 pp. 107, 124; Night City Weather p. 20; Micro Chrome; Danger Gal Dossier pp. 144–145; The 12 Days of Cutiemas pp. 3–5; Con Jobs; Tales of the RED: Hope Reborn p. 34; Night Market Index",
        },
        {
            id: "named-smgs",
            title: "Named SMGs",
            blocks: [
                weaponBlock({ filter: named('SMG', 'Heavy SMG'), columns: ['DMG', 'ROF', 'Mag', 'Hands', 'Conceal'] }, [TYPE, SLOTS]),
                { p: "The Sanroo Ultra-K8 (Very Heavy Pistol or Heavy SMG) and the ModFire 10X (Heavy Pistol, SMG or rifle) are in [Named pistols](#named-pistols).", muted: true },
            ],
            source: "Core Rulebook p. 342; Edgerunners Mission Kit pp. 31–32 and weapon reference sheet; Black Chrome pp. 105, 113 and v1.5 changelog; Weapon Rebalance (July 2026); Interface RED vol. 2 12 Days of Gunmas pp. 59–63; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 40–42, 55–56, Solo of Fortune 2045 p. 116; Night Market Index",
        },
        {
            id: "named-shotguns",
            title: "Named shotguns",
            blocks: [
                weaponBlock({ filter: (e) => named('Shotgun')(e) && !shotgunHeavy(e), columns: ['DMG', 'ROF', 'Mag', 'Hands', 'Skill'] }, [SLOTS]),
                { p: "The Kang Tao Zhuo and the 207X Crusher fire shells only, so they have no slug range: a shell is always `vs DV13` within its 6 m spread. Shotgun-type exotics fired with Heavy Weapons (the flamethrowers, the Aegis) and the Nomad Air Cannon are in [Named heavy weapons](#named-heavy); Core's Flamethrower and Hurricane in [Exotic weapons](#exotic); the Militech Crusher pistols and the Tommyknocker in [Named pistols](#named-pistols); the Mastiff in [Named SMGs](#named-smgs).", muted: true },
            ],
            source: "Core Rulebook p. 342; Edgerunners Mission Kit pp. 32–33 and weapon reference sheet; Black Chrome pp. 104–106, 109–111, 117 and v1.5 changelog; Interface RED vol. 5 Toggle's Temple pp. 42–43, 56; Solo of Fortune 2045 p. 116; The 12 Days of Cutiemas p. 6; Night Market Index",
        },
        {
            id: "named-rifles",
            title: "Named rifles & machine guns",
            blocks: [
                weaponBlock({ filter: named('Assault Rifle', 'Machine Gun'), columns: ['DMG', 'ROF', 'Mag', 'Skill'] }, [TYPE, SLOTS]),
                {
                    p: "None are concealable (the SurvivalMaster only when stripped). **Machine Guns** {pill|IR5 SoF} {warn|Check with GM} are a new category: each is unique, fires Assault Rifle ammo unless stated and takes attachments as an Assault Rifle. A Nomad can take the Victoria, Midnight Assault HB, MK.27, BMG-500 or Scatter Ratter when first installing a Vehicle Heavy Weapon Mount.",
                    muted: true,
                },
                { p: "Midnight Arms is NorCal's exclusive licensed maker and dealer of three designers' techprints: Koshiro Yuzu (the Helix Citrus Edition), BlueRaven (the Scatter Ratter and the Sewer Rat ACPA) and Aleksandr Petrov (the BMG-500 Silver Edition). Buy licensed, not bootleg prints.", muted: true },
            ],
            source: "Core Rulebook p. 342; Edgerunners Mission Kit p. 32 and weapon reference sheet; Black Chrome pp. 102, 116, 119–120, 122 and v1.5 changelog; Weapon Rebalance (July 2026); Interface RED vol. 1 Old Guns Never Die p. 4; vol. 2 12 Days of Gunmas pp. 59–63; vol. 3 Woodchipper's Garage pp. 29–30; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 44–45, 57, Solo of Fortune 2045 pp. 114–119; The 12 Days of Cutiemas p. 4; Night Market Index",
        },
        {
            id: "named-snipers",
            title: "Named sniper rifles",
            blocks: [
                weaponBlock({ filter: named('Sniper Rifle'), columns: ['DMG', 'Mag', 'Skill'] }, [SLOTS]),
                { p: "All ROF 1, two hands, not concealable.", muted: true },
            ],
            source: "Core Rulebook p. 342; Edgerunners Mission Kit pp. 33–34 and weapon reference sheet; Black Chrome p. 120 and v1.5 changelog; Interface RED vol. 2 12 Days of Gunmas pp. 61, 63; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 45, 58, Solo of Fortune 2045 pp. 117, 119; Night Market Index",
        },
        {
            id: "named-bows",
            title: "Named bows & crossbows",
            blocks: [
                { p: "All 4d6, Archery, ROF 1, two hands, not concealable unless noted. Loading is part of the attack.", muted: true },
                weaponBlock({ filter: named('Bow', 'Crossbow'), columns: [] }, [TYPE, SLOTS]),
            ],
            source: "Core Rulebook p. 342; Black Chrome p. 103; Interface RED vol. 3 Elflines Online TCG p. 73; vol. 5 Toggle's Temple pp. 45–47, 59; Night Market Index",
        },
        {
            id: "named-heavy",
            title: "Named heavy weapons",
            blocks: [
                weaponBlock({ filter: (e) => named('Grenade Launcher', 'Rocket Launcher')(e) || (named('Shotgun')(e) && shotgunHeavy(e)), sort: shotgunsLast, columns: ['DMG', 'Mag', 'Hands', 'Skill'] }, [TYPE, SLOTS]),
                { p: "All ROF 1 and not concealable unless noted. The flamethrowers, the Aegis and the Air Cannon count as Shotguns (ammo and attachments); the Air Cannon is fired with Shoulder Arms. Core's Flamethrower and the Cowboy U-56 are in [Exotic weapons](#exotic); the KTech TechHammer (shotgun or Smart Rocket launcher) in [Named shotguns](#named-shotguns); the Sternmeyer M-04's grenade launcher in [Named rifles](#named-rifles).", muted: true },
            ],
            source: "Core Rulebook p. 342; Black Chrome p. 107; Weapon Rebalance (July 2026); Interface RED vol. 2 12 Days of Gunmas pp. 59–60, 63; vol. 3 Woodchipper's Garage pp. 26–30; vol. 5 Toggle's Temple pp. 47–48, 59, Solo of Fortune 2045 p. 122; Danger Gal Dossier p. 145; Tales of the RED: Street Stories p. 71; Night Market Index",
        },
        {
            id: "named-melee",
            title: "Named melee weapons",
            blocks: [
                weaponBlock({ filter: (e) => named('Light Melee Weapon', 'Medium Melee Weapon', 'Heavy Melee Weapon', 'Very Heavy Melee Weapon')(e) && !e.tags?.includes('Thrown'), columns: ['DMG', 'ROF', 'Hands', 'Conceal'] }, [TYPE]),
                { p: "Fluid canisters for the Weeping Reaver Katana:", muted: true },
                itemBlock('ammo', { filter: (e) => ['arasaka-fire', 'arasaka-acid', 'arasaka-wound-salt'].includes(e.id), columns: [] }),
                { p: "Core's Stun Baton and Kendachi Mono-Three are in [Exotic weapons](#exotic). The Militech Tactical Umbrella (also an Excellent Exotic Heavy Melee Weapon) is in [Named pistols](#named-pistols).", muted: true },
                { h3: "Thrown weapons {pill|BC}" },
                { p: "Thrown with `DEX + Athletics + 1d10` (or used in melee where allowed). See [Black Chrome keywords](#bc-keywords) for halving SP and the 2 ROF throw.", muted: true },
                weaponBlock({ filter: (e) => !!e.tags?.includes('Thrown'), columns: ['DMG', 'ROF', 'Conceal'] }, [TYPE]),
                { p: "The thrown weapons are all one-handed. Cyberweapons (Wolvers, Rippers, ChainRipp, Combat Jaw and Tail, Popup weapons) are on [Cyberware](/reference/cyberware). The Street Viper Riding Suit's elbow blades are in [Armour & shields](#armor).", muted: true },
            ],
            source: "Black Chrome pp. 91–101; Interface RED vol. 2 12 Days of Gunmas pp. 59, 63; vol. 3 Woodchipper's Garage pp. 29–30, Elflines Online TCG p. 73; vol. 4 Black Chrome+; vol. 5 12 Days of REDmas pp. 98, 104; Night City Weather p. 20; The 12 Days of Cutiemas pp. 3–6; Night Market Index",
        },
        {
            id: "ranges",
            title: "Range tables",
            blocks: [
                { p: "The core single-shot and Autofire DV tables are on [Ranged combat](/reference/general#ranged) and [Autofire](/reference/general#autofire). Solo of Fortune expands them; the core rows are unchanged." },
                { h3: "Expanded single shot DVs {pill|IR5 SoF} {warn|Check with GM}" },
                {
                    table: {
                        head: ["Range table", "0–6", "7–12", "13–25", "26–50", "51–100", "101–200", "201–400", "401–800"],
                        rows: [
                            ["Snubnose Pistol", "12", "14", "20", "26", "35", "—", "—", "—"],
                            ["Pistol", "13", "15", "20", "25", "30", "35", "—", "—"],
                            ["Long Barrel Pistol", "15", "13", "14", "19", "20", "22", "30", "—"],
                            ["Subcompact SMG", "13", "13", "14", "21", "27", "30", "—", "—"],
                            ["SMG", "15", "13", "15", "20", "25", "25", "30", "—"],
                            ["Short Barrel Shotgun", "12", "14", "23", "27", "32", "—", "—", "—"],
                            ["Shotgun", "13", "15", "20", "25", "30", "35", "—", "—"],
                            ["Long Barrel Shotgun", "14", "16", "15", "18", "25", "28", "—", "—"],
                            ["Carbine", "16", "15", "13", "15", "20", "25", "30", "—"],
                            ["Assault Rifle", "17", "16", "15", "13", "15", "20", "25", "30"],
                            ["Battle Rifle", "18", "16", "16", "14", "14", "19", "24", "29"],
                            ["Marksman Rifle", "20", "18", "17", "15", "14", "18", "21", "27"],
                            ["Scout Rifle", "21", "20", "19", "18", "17", "17", "19", "24"],
                            ["Sniper Rifle", "30", "25", "25", "20", "15", "16", "17", "20"],
                            ["Anti-materiel Rifle", "30", "30", "28", "22", "15", "15", "16", "17"],
                            ["Shortbow", "13", "14", "16", "21", "22", "—", "—", "—"],
                            ["Bow", "15", "13", "15", "17", "20", "22", "—", "—"],
                            ["Longbow", "17", "15", "13", "15", "17", "20", "22", "—"],
                            ["Grenade Launcher", "16", "15", "15", "17", "20", "22", "25", "—"],
                            ["Rocket Launcher", "17", "16", "15", "15", "20", "20", "25", "30"],
                            ["Missile Launcher", "30", "25", "25", "20", "17", "20", "20", "20"],
                        ],
                        num: [1, 2, 3, 4, 5, 6, 7, 8],
                    },
                },
                { p: "Its Pistol row adds 35 at 101–200 m where the core table has 30. Nat's Long-Barreled Pistol (REDmas) prints its own, different long-barrel row.", muted: true },
                { h3: "Expanded Autofire DVs {pill|IR5 SoF} {warn|Check with GM}" },
                {
                    table: {
                        head: ["Autofire row", "0–6", "7–12", "13–25", "26–50", "51–100"],
                        rows: [
                            ["Machine Pistol", "17", "20", "22", "27", "30"],
                            ["SMG", "20", "17", "20", "25", "30"],
                            ["Assault Rifle", "22", "20", "17", "20", "25"],
                            ["Machine Gun", "21", "18", "18", "19", "25"],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                { h3: "Range Table Modifications {pill|IR5 SoF} {warn|Check with GM}" },
                {
                    table: {
                        head: ["Weapons", "Kits (range table it gives)"],
                        rows: [
                            ["Pistols", "Snub Barrel (Snubnose Pistol) · default (Pistol) · Long Barrel (Long Barrel Pistol)"],
                            ["SMGs, Heavy SMGs", "Short Barrel (Subcompact SMG) · default (SMG)"],
                            ["Shotguns", "Short Barrel (Short Barrel Shotgun) · default (Shotgun) · Choke (Long Barrel Shotgun)"],
                            ["Assault Rifles", "Carbine Barrel (Carbine) · default (Assault Rifle) · Battle Barrel (Battle Rifle) · Marksman Barrel (Marksman Rifle)"],
                            ["Sniper Rifles", "Scout Barrel (Scout Rifle) · default (Sniper Rifle) · Long Barrel (Anti-materiel Rifle)"],
                            ["Bows, Crossbows", "Short Limbs (Shortbow) · default (Bow) · Long Limbs (Longbow)"],
                            ["Grenade/Rocket Launchers", "Short Tube (Grenade Launcher) · Standard Tube (Rocket Launcher) · Long Tube (Missile Launcher)"],
                        ],
                    },
                },
                { p: "100eb each, no slot, Exotics allowed, one at a time. See [Attachments](#attachments).", muted: true },
            ],
            source: "Core Rulebook p. 173; Interface RED vol. 5 Solo of Fortune 2045 pp. 112–113, 12 Days of REDmas p. 99",
        },
        {
            id: "armor",
            title: "Armour & shields",
            blocks: [
                {
                    p: "Rules: [Damage, armour & cover](/reference/general#armor). Bought separately for **body** and **head** (prices are per location unless noted). Only your best SP in a location counts, everything there ablates together, and you take the single worst Armor Penalty you're wearing (MOVE can hit 0). Repairs use Basic Tech and cost time, not parts (FAQ).",
                },
                itemBlock('armor', { filter: (e) => e.category !== 'Shield' && e.category !== 'ACPA' && e.category !== 'Armor upgrade', columns: ['SP', 'Penalty', 'Worn'] }),
                {
                    cards: [
                        {
                            title: "Armour that looks like Fashion {pill|BC}",
                            blocks: [{ p: "Counts as that Fashion; spotting it as armour takes `DV13 Wardrobe & Style` or `DV15 Perception`. More style rules on [Gear](/reference/gear#fashion)." }],
                        },
                        {
                            title: "Charged Tech weapons {warn|Mission Kit}",
                            tone: "threat",
                            blocks: [{ p: "A charged Tech weapon's shot halves your SP (round up), just like a melee weapon. See [Power, Smart & Tech](#firearm-types)." }],
                        },
                    ],
                },
                { h3: "Shields" },
                {
                    p: "Equipping or dropping one is an Action and it fills that hand. While it has HP you're in cover; against an attacker you can see, interpose it instead of dodging and it takes the whole hit. At 0 HP it's useless until repaired. Full rules: [Shields](/reference/general#armor).",
                },
                itemBlock('armor', { filter: (e) => e.category === 'Shield', columns: ['HP'] }),
                { p: "Implanted armour (Subdermal Armor, Skin Weave, Dragoon Plating, Cyberskull) is on [Cyberware](/reference/cyberware). Black Chrome's MechaMan Smart Glove (a Subdermal Grip and an option slot, no SP) and its plain fashion are on [Gear](/reference/gear#fashion); so is the [Húsafell Hydraulic Underjack](/compendium/gear/husafell-hydraulic-underjack) (BODY +2, no SP).", muted: true },
            ],
            source: "Core Rulebook pp. 96–97, 183, 350–351; FAQ v1.3; Edgerunners Mission Kit p. 12; Black Chrome pp. 9, 28–37 and v1.5 changelog; Interface RED vol. 4 Black Chrome+ pp. 12, 14, 12 Days of Gearmas pp. 67–68; vol. 5 Chasing the Rabbit p. 21, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 p. 123; Danger Gal Dossier p. 148 (errata); Tales of the RED: Street Stories, Hope Reborn p. 185; Night Market Index",
        },
        {
            id: "acpa",
            title: "ACPA power armour {pill|IR5 SoF} {warn|Check with GM}",
            blocks: [
                {
                    p: "Assisted Combat Power Armor: a Metalgear clamshell around a step-in Linear Frame. A siege tool for urban war, priced for corporations and militaries.",
                },
                {
                    cards: [
                        {
                            title: "Getting in",
                            blocks: [{ p: "Entering is an Action, connecting with **two Interface Plugs**; leaving is an Action (or free through the hole if it's destroyed). One pilot, no passengers. Most have an **Authorization Handshake Port** (100eb): only credentialed plugs work; `DV17 Electronics/Security Tech` bypasses it for 24 hours, `DV24` kills it for good." }],
                        },
                        {
                            title: "Clamshell",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "Attacks from outside hit the ACPA's HP and SP, not yours (your own armour isn't ablated).",
                                        "Immune to Aimed Shots; Martial Arts don't halve its SP. Can't be grappled by BODY 14 or less, and the pilot inside an intact suit can't be grappled at all.",
                                        "No Critical Injuries: each one deals 5 straight to the pilot's HP instead (0 for an FBC).",
                                        "Hardened against EMP, can't be set On Fire; sealed against gas, toxins, electrocution, flash and noise, radiation, water, even space. 24 hours of air, 1 hour to refill.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Piloting",
                            blocks: [
                                {
                                    list: [
                                        "Your own Skills; your REF, DEX and MOVE, adjusted by the suit. Armour you wear inside still applies its penalty, stacked with the suit's.",
                                        "Its frame sets your BODY (not HP or Death Save); if your own Linear Frame is stronger, you keep your BODY. Wield two-handed weapons in one hand; arms count as cyberarms vs cover, legs as cyberlegs for falls.",
                                        "Onboard weapons don't use hands and can't be disarmed. They, and weapons held in its hands, count as connected by the right number of Interface Plugs. Built-in radar/sonar to 100 m.",
                                        "No popup or plug-in cyberware of your own while inside.",
                                        "Over 4 hours a day: −1 to all Checks until a day's rest (not FBCs or Moto/Interface 4+). Over 8 hours: −2 for everyone.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Dodging bullets",
                            tone: "threat",
                            blocks: [{ p: "Only if the suit gives MOVE +3 or more; or you have REF 8+, a Reflex Co-Processor and no suit REF penalty; or DEX 8+ and no suit REF, DEX or MOVE penalty; or Combat Awareness 6+." }],
                        },
                        {
                            title: "0 HP and repairs",
                            blocks: [{ p: "No Wound States; at 0 HP it's Destroyed and does nothing. Repairs (Weaponstech, can't be Jury Rigged) restore everything: below full HP DV9, 4 hours; below half DV13, 1 day; destroyed DV17, 1 week. Fail and you start over halfway through." }],
                        },
                    ],
                },
                { h3: "Building one" },
                {
                    steps: [
                        "Pick a Linear Frame and a Shell; add their HP and bonuses.",
                        "Tune it: choose option A or B for each of Acceleration, Hydraulics, Maneuverability and Weight.",
                        "Add up to 6 onboard weapons and 6 cyberware (no extra Linear Frames, no SP-granting or FBC-only cyberware; prerequisites ignored, all counts as paired).",
                        "Price: 4,000eb + frame + shell + each weapon and cyberware + 500eb per weapon and cyberware. Availability is its hardest part's.",
                    ],
                },
                {
                    table: {
                        head: ["Linear Frame", "Cost", "BODY", "HP", "Bonus"],
                        rows: [
                            ["[Salvaged Frame](/compendium/armor/salvaged-acpa-frame)", "1,000eb (Very Expensive)", "10", "14", "—"],
                            ["[Sigma](/compendium/armor/sigma-acpa-frame)", "2,000eb (Luxury)", "12", "22", "+1 MOVE"],
                            ["[Beta](/compendium/armor/beta-acpa-frame)", "10,000eb (Super Luxury)", "14", "27", "+2 MOVE"],
                            ["[Omega](/compendium/armor/omega-acpa-frame)", "20,000eb (Super Luxury)", "16", "32", "+3 MOVE"],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    table: {
                        head: ["Shell", "Cost", "SP", "HP", "Penalty"],
                        rows: [
                            ["[Salvaged Shell](/compendium/armor/salvaged-acpa-shell)", "1,000eb (Very Expensive)", "14", "+2", "−1 MOVE"],
                            ["[Light Metalgear®](/compendium/armor/light-metalgear-acpa-shell)", "2,000eb (Luxury)", "16", "+3", "—"],
                            ["[Hybrid Metalgear®](/compendium/armor/hybrid-metalgear-acpa-shell)", "5,124eb (Luxury)", "17", "+10", "−1 MOVE"],
                            ["[Metalgear®](/compendium/armor/metalgear-acpa-shell)", "10,000eb (Super Luxury)", "18", "+17", "−3 MOVE"],
                            ["[Heavy Metalgear®](/compendium/armor/heavy-metalgear-acpa-shell)", "10,000eb (Super Luxury)", "19", "+21", "−4 MOVE"],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    table: {
                        head: ["Tuning", "Option A", "Option B"],
                        rows: [
                            ["Acceleration", "−7 HP", "−1 DEX"],
                            ["Hydraulics", "−1 SP", "−1 MOVE"],
                            ["Maneuverability", "−7 HP", "−1 REF"],
                            ["Weight", "+7 HP", "+1 MOVE"],
                        ],
                    },
                },
                { p: "A Tech can't upgrade, fabricate or invent a whole ACPA, only its parts. Fabricating a frame or shell costs 2,000eb plus half its price (Weaponstech); assembling or stripping one is `DV24 Weaponstech`, 24 hours, restart halfway on a failure (parts kept).", muted: true },
                { p: "Example: a Sigma frame and Salvaged Shell, tuned Acceleration B, Hydraulics A, Maneuverability A, Weight A, with a Stickybomb Launcher and a Skate Foot: 24 HP, SP 13, BODY 12, −1 DEX, 9,800eb (Luxury).", muted: true },
                { h3: "Production models" },
                itemBlock('armor', { filter: (e) => e.category === 'ACPA' && !e.id.includes('acpa-') && e.id !== 'authorization-handshake-port', columns: ['SP', 'HP'] }),
                {
                    list: [
                        "**Arasaka Neo Guardian**: Arasaka's VIP bodyguard suit; details rotate pilots, often full borgs.",
                        "**Arasaka Neo Standard**: Arasaka's line suit, notorious for its use against protesters.",
                        "**Arasaka Shin DaiOni**: Arasaka's bogeyman, needing elite (usually full-borg) pilots.",
                        "**BlueRaven \"Sewer Rat\"**: a homegrown budget build from local parts; it worries the corps the way Punknaughts do.",
                        "**MetaCorp Nyx**: MetaCorp's speedster, guarding New Galveston and the MetaKey from pirates.",
                        "**Militech Commando**: Militech's workhorse, fielded in small strike teams.",
                        "**SovOil Bombardier**: SovOil's artillery suit, about 30% cheaper than the Boris.",
                        "**Tsunami Arms Magus**: Tsunami's sniper and command suit, home of the Deathwind railgun.",
                        "**Zetatech Grasshopper**: the lightest ACPA and the first ever made; Grasshopper squads ride motorcycles.",
                        "**Zhirafa Boris**: an update of the 2020s Boris, a Neo-Soviet border rallying point.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "ACPA in 2045",
                            tone: "note",
                            blocks: [{ p: "Too dear for mass warfare: a siege tool and an urban force multiplier. Railguns have worn away their invulnerability." }],
                        },
                        {
                            title: "Pilot slang",
                            blocks: [
                                {
                                    list: [
                                        "**AB** (Aperture-Based): a cheap ACPA, often without sensors.",
                                        "**Critical**: very bad. **Kipple**: battlefield rubble. **Scrapheap**: a wrecked ACPA.",
                                        "**Lacehead**: a pilot on combat drugs, especially an addict. **Monkey**: a newbie pilot.",
                                        "**Nudie**: a target without an ACPA. **Pearl**: a target in one.",
                                        "**SSR** (Suit Systems Read): the internal monitor data.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Interface RED vol. 5 Solo of Fortune 2045 pp. 122–123, 133–142; Night Market Index",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook pp. 91–97 (Weapons and Armor), 173, 183, 321–322 (guns and ammo in the street), 340–351 (Night Market weapons, quality, attachments, ammunition, exotics, armour)",
        "Core Rulebook Errata v1.25 (Air Pistol, ammunition) and FAQ v1.3 (Poor melee weapons, EMP, cyberweapon quality, meat, armour repair)",
        "Weapon Rebalance errata (R. Talsorian, July 2026): 12 Days of Gunmas, Woodchipper's Garage, Danger Gal Dossier and Micro Chrome guns",
        "Edgerunners Mission Kit, rulebook pp. 7–8 (Power, Smart and Tech weapons), 12 (armour vs charged Tech weapons), 26 (buying direct), 30–34 (Rebuilds, Improved Smart Ammunition, weapons); weapon reference sheet (weapon stats). Its cyberweapons are on Cyberware",
        "Black Chrome p. 9 (keywords), pp. 28–37 (Fashion and Armor: the armour), 86–123 (Weapons: explosives, melee, thrown, firearms), 159–168 (Black Chrome Lists); v1.5 changelog (2026: fewer Exotics, prices, slots)",
        "Interface RED vol. 1: Old Guns Never Die pp. 2–4 (Red Chrome Cargo has no new gear)",
        "Interface RED vol. 2: Night City Weather p. 20; 12 Days of Gunmas pp. 57–63 (Exotics of 2045's weapons are cyberware: see Cyberware)",
        "Interface RED vol. 3: Woodchipper's Garage pp. 25–30; Elflines Online TCG p. 73; Going Metal p. 105",
        "Interface RED vol. 4: Black Chrome+ pp. 9–14; 12 Days of Gearmas pp. 67–68 (Cyberfists of Fury adds martial arts, no gear)",
        "Interface RED vol. 5: Chasing the Rabbit p. 21; Toggle's Temple pp. 35–60; 12 Days of REDmas pp. 97–104; Solo of Fortune 2045 pp. 105–143",
        "Danger Gal Dossier pp. 144–148 (reprinted weapons, errata); Micro Chrome; The 12 Days of Cutiemas; Con Jobs; Tales of the RED: Street Stories and Hope Reborn; Invented Tech Upgrades; Night Market Index",
    ],
};
