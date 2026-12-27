import { itemBlock } from './from-compendium';
import type { RefContent } from './types';

// Corgo's 77 Collection V3 (Corgopolis), the table's homebrew add-on: its own rules and systems. Its
// items are compendium entries (src/shared/compendium/corgo77), so they're also in the item tables on
// the other pages, tagged Corgo 77. The whole page goes while an admin has the add-on off (list.ts).

const kinds = [
    ['Weapons', 'weapons'],
    ['Ammunition', 'ammo'],
    ['Attachments and mods', 'attachments'],
    ['Armour', 'armor'],
    ['Cyberware', 'cyberware'],
    ['Gear', 'gear'],
    ['Drugs', 'drugs'],
    ['Vehicles', 'vehicles'],
    ['Vehicle upgrades', 'vehicle-upgrades'],
    ['Drones', 'drones'],
    ['Programs', 'programs'],
    ['Hardware', 'hardware'],
] as const;

export const corgo77: RefContent = {
    eyebrow: 'Homebrew · Add-on',
    blurb: "Corgo's 77 Collection V3 by Corgopolis: a 2070s expansion in the spirit of Black Chrome, with weapons, attachments and mods, armour, gear, drugs, cyberware, vehicles, drones and iconic items. Its rules are here: keywords, pricing, optional Role tweaks, attachments and mods, weapon variants, Corpochrome, vehicles, iconics and drones. Its items are in the compendium and the other pages' tables, tagged Corgo 77.",
    sections: [
        {
            id: 'collection',
            title: 'The collection {warn|Homebrew}',
            source: "Corgo's 77 Collection V3 pp. 1–3",
            blocks: [
                {
                    p: "Unofficial: Corgopolis's homebrew under R. Talsorian's Homebrew Content Policy, not approved by RTG. It's a shopping list for the GM to pull from, not a book to read cover to cover: **ask the GM** before buying from it. It assumes the Core Rulebook, the Edgerunners Mission Kit (with its Role Tweaks) and Solo of Fortune 2045, and borrows from Interface RED 1–4 and most free DLCs (Breaking Your Stuff, Cyberware Enhancements, Hot Pursuit, Midnight with the Upload, Going Quiet above all).",
                },
                { list: kinds.map(([label, kind]) => `[${label}](/compendium/${kind}?book=corgo77) in the compendium`) },
            ],
        },
        {
            id: 'keywords',
            title: 'Keywords',
            source: "Corgo's 77 Collection V3 pp. 3–4",
            blocks: [
                { p: "Black Chrome's keywords apply as printed there. The collection adds these:", muted: true },
                {
                    table: {
                        head: ['Phrase', 'Means'],
                        rows: [
                            ['Roll X, drop/keep the Y lowest/highest', 'Roll the dice, then leave out (drop) or use only (keep) that many results. `8d6`, drop the 3 lowest: 1, 2, 3, 4, 6, 5, 4, 3 deals 22. Written whichever way reads clearer when ammo or attachments change the dice.'],
                            ['Sacrificing the Move Action, or X MOVE', "Like the Mission Kit's Tech Rebuild charge, but can be part of your MOVE (half, say). Only at the start of your Turn."],
                            ['Needs no Interface Plug or Subdermal Grip', "You get its bonuses without being linked to it or its Smartgun Link."],
                            ['Minimum Autofire Multiplier of X', 'Its Autofire damage is multiplied by at least X, however little you beat the DV by.'],
                            ['If they have an open hand', 'A working hand holding nothing that would get in the way.'],
                            ["Can't be expanded by any means", "No attachment, Upgrade or Invention raises it (usually a magazine). The GM can overrule."],
                            ['Causes the user a Critical Injury when fired', "Unless you meet its requirements, you take that Critical Injury and its Bonus Damage, raised by anything that raises the weapon's Bonus Damage (a Power Rebuild, say)."],
                        ],
                    },
                },
            ],
        },
        {
            id: 'prices',
            title: 'Prices, Maker and maintenance',
            source: "Corgo's 77 Collection V3 p. 4",
            blocks: [
                {
                    cards: [
                        { title: 'Cost and category differ', blocks: [{ p: 'On purpose, as Interface RED vol. 2 p. 66 and Going Quiet p. 5 allow: some things are dear but easy to find, some cheap but hard.' }] },
                        { title: 'Maker and repairs use the category', tone: 'ok', blocks: [{ p: '750eb (Expensive) counts as Expensive: 500eb of materials to Upgrade, 100eb to Fabricate.' }] },
                        { title: 'Maintenance uses the price', blocks: [{ p: "Breaking Your Stuff's automatic maintenance goes by the actual price: 1,500eb (Expensive) is maintained as a 1,500eb item." }] },
                        { title: 'Fewer Exotics, more modding', blocks: [{ p: "MagRail magnetic rails standardised mounts between the 2040s and 2070s, so many guns lost Exotic and take attachments and mods across makers." }] },
                    ],
                },
            ],
        },
        {
            id: 'role-tweaks',
            title: 'Role tweaks {warn|Optional}',
            source: "Corgo's 77 Collection V3 pp. 5–6",
            blocks: [
                { p: "Optional: only if the GM adopts them. The collection works without them. The Mission Kit's Role Tweaks are assumed; Roles not listed are as in Core.", muted: true },
                {
                    table: {
                        head: ['Role', 'Tweak'],
                        rows: [
                            ['Rockerboy', 'Called **Rocker**, as R. Talsorian now does.'],
                            ['Solo', "Damage Deflection also covers your wielded Bulletproof Shields' HP. Fumble Recovery costs **3** points, not 4; at 5 points, a Critical Failure on an attack also gives +1 to that Attack Check."],
                            ['Netrunner', "From Interface 3, source Expensive cyberdecks, hardware and programs piece by piece even when unavailable. From Interface 5, Upgrade, Fabricate and Invent them with Electronics/Security Tech as a Tech with Maker (Expertise from the Skill, not Interface). Deep Diving: see the Netrunning section. (At this table a Netrunner crafts NET software with Interface already: [House rules](/reference/house-rules#net). The board uses Interface 5 with that same roll, Interface added.)"],
                            ['Medtech', 'Immunosuppressants join Pharmaceuticals: +2 to Therapy Checks for the patient (in Gear). From Medicine 5, Upgrade, Fabricate and Invent street drugs and poisons with Science (Chemistry) as a Tech with Maker. (In force on the board, with the Upgraded Medbay\'s roll: Medical Tech added.)'],
                            ['Exec', 'From Teamwork 4, a Team Member can be a **drone** (below).'],
                            ['Lawman', "Written for Core's Lawman. Where it says **Enforcer**, that's Corgopolis's separate Lawman rework (Enforcing Change), not included here."],
                        ],
                    },
                },
                { h3: 'Exec Drone Team Members' },
                { p: "Self-running (as if a Demon were installed), take simple spoken orders, static Combat Number, no Loyalty: they follow any order that doesn't break employer policy. Not subtle, always reporting to your employer, and no Workstation IP. The GM decides what each can do.", muted: true },
                itemBlock('drones', { filter: (e) => e.category === 'Team Member drone', columns: ['Stats'], cost: false }),
            ],
        },
        {
            id: 'attachments',
            title: 'Attachments and weapon mods',
            source: "Corgo's 77 Collection V3 pp. 7, 16, 22, 24",
            blocks: [
                {
                    cards: [
                        { title: 'Weapon updates', blocks: [{ list: ["A weapon reprinted here replaces its earlier version (the Mission Kit's included).", "RED-era Exotics lose Exotic as LordChessusCrust's Un-Exotic Project has it, except their Extended/Drum lines: the Capacity Chart below replaces them."] }] },
                        { title: 'Rebuild redux', blocks: [{ p: 'A Power Rebuild takes **1** attachment slot.' }] },
                        { title: 'Underbarrels anywhere', blocks: [{ p: "RED-era bayonets and underbarrel weapons fit any ranged weapon but a Bow, same slots and requirements. For attachments and mods an underbarrel counts as its own Exotic weapon (which can load non-Basic ammo), but takes nothing that adds slots or damage." }] },
                        { title: 'Crossbow magazines', blocks: [{ p: 'Crossbows take capacity attachments; a fitted one loads a single Arrow type. Other arrows still load by hand, no Action, with a free hand.' }] },
                    ],
                },
                { h3: 'Capacity chart' },
                { p: 'Capacity attachments now **add** a set amount to the weapon\'s base Capacity:', muted: true },
                {
                    table: {
                        head: ['Weapon type', 'Extended', 'Drum', 'Belt Box', 'Backpack'],
                        rows: [
                            ['Pistol (all)', '+6', '+18', '+38', '+76'],
                            ['SMG (all)', '+10', '+20', '+40', '+80'],
                            ['Crossbow', '+5', '+11', '+19', '+39'],
                            ['Shotgun', '+4', '+12', '+24', '+48'],
                            ['Assault Rifle', '+10', '+25', '+50', '+100'],
                            ['Machine Gun', '+20', '+40', '+80', '+160'],
                            ['Sniper Rifle', '+4', '+8', '+16', '+32'],
                            ['Grenade Launcher', '+2', '+4', '+8', '+16'],
                            ['Rocket Launcher', '+1', '+2', '+4', '+8'],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                { h3: 'Weapon mods' },
                {
                    list: [
                        '**One** mod per weapon. Fitted or removed by a Tech in **1 hour**, no Check; not an Upgrade for Upgrade Expertise.',
                        "Not while the weapon is in a cyberarm, vehicle mount, ACPA or the like (fit it before). An attachment's mod can go on while the attachment is fitted.",
                        "Only for the weapon or attachment types it names, never adapted to others; also fits an underbarrel of an eligible type (a melee mod on a Bayonet).",
                        "A mod priced from its weapon uses the base weapon's cost with its pre-installed attachments and upgrades, not ones the user added.",
                    ],
                },
                { p: 'The new attachment types and the mods are listed on [Weapons](/reference/weapons#attachments); the rest join its main attachments table.', muted: true },
                { h3: 'Weapon listings' },
                {
                    list: [
                        'Pre-installed attachments come off only to swap for an equivalent (Extended for Drum, one scope for another); a Range Table Modification comes off before another goes on. Pre-installed mods never come off.',
                        "Availability, repairs, maintenance and Upgrade or Fabrication Expertise use the listed **Price Category**, not the price. A fabricated weapon comes with its pre-installed parts.",
                    ],
                },
                { h3: "Thronglin' Iron" },
                { p: "Pp. 22–24: example builds stacking attachments, mods and upgrades, to show how far it goes. They're in the compendium as weapons, not for sale unless the GM says so.", muted: true },
            ],
        },
        {
            id: 'variants',
            title: 'Weapon variants',
            source: "Corgo's 77 Collection V3 pp. 52–53",
            blocks: [
                { p: "Themed versions of existing weapons, given in short: the full listing's rules still apply. Only the listed ones exist; the guidelines are for a GM who wants more.", muted: true },
                {
                    cards: [
                        {
                            title: 'Ironfakes {pill|Ironfake}',
                            tone: 'threat',
                            blocks: [
                                {
                                    list: [
                                        '**Half** the cost (round up), same Price Category.',
                                        'Becomes **Exotic** and **Poor**; every BODY requirement +1.',
                                        'Already Poor: jams on any 1 on the Attack Check (Fumble Recovery doesn\'t stop it) and takes an extra Action to clear.',
                                        "Can't be sourced at double cost without a Fixer (the Mission Kit rule).",
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Darkhounds {pill|Darkhound}',
                            tone: 'ok',
                            blocks: [
                                {
                                    list: [
                                        'Double the cost **+500eb**, one Price Category up.',
                                        'Becomes Standard (an Excellent one stays Excellent), with up to 500eb of attachments or mods, and ablates **1 more** SP.',
                                        'Its ammo costs double, a category up, and fits only it. No melee Darkhounds.',
                                    ],
                                },
                            ],
                        },
                    ],
                },
                itemBlock('weapons', { filter: (e) => e.tags?.includes('Ironfake') || e.tags?.includes('Darkhound') || false, columns: ['Type', 'DMG'] }),
            ],
        },
        {
            id: 'armour',
            title: 'Armour, shields and drugs',
            source: "Corgo's 77 Collection V3 pp. 55, 58, 61, 65",
            blocks: [
                {
                    cards: [
                        {
                            title: 'Armour attachments and enhancements',
                            blocks: [
                                {
                                    list: [
                                        'Attachments add on; an armour piece takes **one** Enhancement.',
                                        'Not on cyberware, ACPA or vehicle armour. A Tech fits one in **1 hour**, no Check; not an Upgrade for Upgrade Expertise.',
                                        "SP limits count the armour's fully repaired SP.",
                                    ],
                                },
                            ],
                        },
                        { title: 'Shield attachments and enhancements', blocks: [{ p: "Work as armour ones do, cyberware shields included, but not a vehicle's Bulletproof Glass." }] },
                        { title: 'Shields as cover {pill|Optional}', blocks: [{ p: 'A Bulletproof Shield with HP left counts as Cover; against Suppressive Fire it is 2 m by 2 m of cover that one adjacent ally can share.' }] },
                        { title: 'Poison {pill|Optional}', blocks: [{ p: 'Beating the poison with Resist Torture/Drugs halves its damage instead of stopping it.' }] },
                        { title: 'Spiked drugs', blocks: [{ p: 'Materials to make one: the dearer of its two component drugs **+100eb**.' }] },
                    ],
                },
                itemBlock('armor', { filter: (e) => e.category === 'Armor upgrade' && e.sources[0].book === 'corgo77', columns: [] }),
            ],
        },
        {
            id: 'cyberware',
            title: 'Cyberware',
            source: "Corgo's 77 Collection V3 pp. 66, 78",
            blocks: [
                { p: "Chrome reprinted here (Core's and the Mission Kit's included) replaces its earlier version. The collection's chrome joins the [Cyberware](/reference/cyberware) page's tables.", muted: true },
                {
                    cards: [
                        { title: 'Corpochrome {pill|Corpochrome}', blocks: [{ list: ['**Double** the cost, one Price Category up.', "Comes with one non-invented Tech Upgrade's benefit (Core p. 148) that doesn't count against Maker's limit, so it can take another, even the same one again."] }] },
                        { title: 'Operating Systems', blocks: [{ list: ['Fitted like a Cyberware Enhancement.', 'One per body, worn gear linked to it included.', "None alongside the cyberware another OS is built for."] }] },
                    ],
                },
                itemBlock('cyberware', { filter: (e) => e.category === 'Operating System', columns: ['Needs'] }),
            ],
        },
        {
            id: 'netrunning',
            title: 'Netrunning',
            source: "Corgo's 77 Collection V3 pp. 84–85",
            blocks: [
                { p: "Its new deck, hardware and Booster are in the compendium. **Deep Diving** (Biomon Support, the Satellite Uplink) follows N. Jolly's *A Piece of the RED: Deep Diving* homebrew, which the collection doesn't reprint: the GM needs that document.", muted: true },
                { h3: 'Netrunning paydata' },
                { p: "A rough guide to what an unknown file (a Deep Diving Data Cache, say) might fetch, if anyone will buy it. Not a fixed rate.", muted: true },
                {
                    table: {
                        head: ['1d6', 'Paydata', 'Payout', 'What it is'],
                        rows: [
                            ['1', 'Exclusive Blueprints', '500eb', 'Schematics or technical breakdowns some Tech would love.'],
                            ['2', 'Manifest', '100eb', "A month of what a building, group or transport takes in and out; gold to the right Fixer."],
                            ['3', 'Bank Records', '500eb', "A business's or person's transactions they'd rather nobody saw."],
                            ['4', 'Database', '100eb', 'Names, numbers, records: employees, clients, one private number.'],
                            ['5', 'Grey Ops', '1,000eb', 'Bribes, blackmail, slush funds, trade secrets. Keep it quiet.'],
                            ['6', '[REDACTED]', '?', 'Something nobody was meant to see: sell it or dump it, fast.'],
                        ],
                        num: [0],
                    },
                },
            ],
        },
        {
            id: 'vehicles',
            title: 'Vehicles',
            source: "Corgo's 77 Collection V3 pp. 86–87",
            blocks: [
                {
                    cards: [
                        { title: 'Vehicle attachments', blocks: [{ p: 'Fit any vehicle or upgrade they name, without option slots and without limit, but each only once per vehicle or upgrade unless it says otherwise.' }] },
                        { title: 'Vehicle enhancements', blocks: [{ list: ['**One** per vehicle or upgrade, only the types it names.', "An upgrade's enhancement can go on while the upgrade is fitted.", 'Fitted or removed by a Tech in **1 day**, no Check (a Nomad Family Tech may give a discount); not an Upgrade for Upgrade Expertise.'] }] },
                        { title: 'Onboard weapons', blocks: [{ list: ['Onboard Machine Guns use the Machine Gun Autofire table (Interface RED vol. 5 p. 113).', 'Onboard weapons take any attachment or mod they qualify for that needs no slot, except ones that add slots (a Monoblade Rebuild on an Onboard Melee Weapon).'] }] },
                    ],
                },
                { h3: 'The NewDash' },
                { p: "Standard, free, in every vehicle in the collection unless its listing says otherwise. Nomad upgrades with no printed price are priced by Moto Rank as Core p. 163 has it.", muted: true },
                {
                    table: {
                        head: ['Feature', 'Does'],
                        rows: [
                            ['DataMonitor', 'Charge, fuel, tyres, temperature, speed and the like on the HUD.'],
                            ['GPS', "The CitiNet's public atlas: directions to any marked place with road access (no warning of hazards or checkpoints), plus time and location."],
                            ['HoloRadio', "Local stations and music from a connected Neuroport. Not a Radio Scanner."],
                            ['HUD', "All of it on the dash or windscreen and in a connected Neuroport's HUD, upgrades included (an Onboard Weapon's ammo, say)."],
                            ['Neural Control', 'Drive through an Interface Plug or Personal Link, Neuroport only.'],
                            ['NetLink', "A one-floor architecture: a Control Node (DV10) that runs the vehicle. To jack in remotely while someone drives it neurally, first reach the bottom of the driver's Neuroport architecture."],
                            ['RearView', 'Rear cameras in place of mirrors; brought up or put away without an Action.'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'iconics',
            title: 'Iconics {warn|Optional}',
            source: "Corgo's 77 Collection V3 pp. 121–122, 128, 147–149",
            blocks: [
                { p: "An optional new item category: armour, chrome, drugs, gear and weapons only won in play, often powerful, meant for fun more than balance. They're in the compendium tagged Iconic, with their Category and fabrication; none can be bought.", muted: true },
                {
                    cards: [
                        {
                            title: 'Iconic rules',
                            blocks: [
                                {
                                    list: [
                                        "Never bought or sourced. Fabricated only with its **Blueprint**; some have none and are only gifted or taken.",
                                        "Can't be destroyed unless the player agrees first.",
                                        'Found at the GM\'s call, as rewards: a rival beaten, clever play, great roleplay, an ally saved. Not at character creation.',
                                        'Sold on only by a Fixer with Operator **Rank 9+**; can be traded or gifted. Gifted to an Exec\'s Team Member: +10 loyalty for a month.',
                                        "On enemies, keep them for Hardened Lieutenants and up.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Reading a listing',
                            blocks: [
                                {
                                    list: [
                                        "**Category**: its Price Category, for repairs and Tech Upgrades, and a rough power level.",
                                        '**Fabrication**: DV, materials and time once you hold the Blueprint.',
                                        'Iconic cyberware options take no option slot unless stated.',
                                        'Iconic weapons follow the Exotic rules: Basic ammo only, no attachment slots unless stated.',
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Iconic weapon variants' },
                { p: "Iconic versions of existing weapons: the base weapon's listing still applies.", muted: true },
                {
                    table: {
                        head: ['Variant', 'Changes'],
                        rows: [
                            ['{pill|PUP}', 'One Category up; Iconic and Excellent; up to 750eb of attachments or mods; ablates 1 more SP. No melee PUPs.'],
                            ['{pill|Svarog}', 'One Category up; Iconic and Excellent; still loads Non-Basic ammo; sets what it damages Strongly on Fire (not with Incendiary).'],
                            ['{pill|X-MOD2}', 'One Category up (Very Expensive at least); Iconic and Excellent; loads any ammo; up to 1,000eb of attachments, mods and Tech Upgrades, even past its slots; a second Weapon Mod (a third with Mod Nexus).'],
                        ],
                    },
                },
                { h3: 'Iconic vehicles' },
                { p: "List a Recommended Moto Rank instead of Nomad access. They don't upgrade with a Nomad's Moto Rank unless given to the Family Motorpool, where they become a Family Vehicle the family can use too.", muted: true },
            ],
        },
        {
            id: 'drones',
            title: 'Drones',
            source: "Corgo's 77 Collection V3 p. 153",
            blocks: [
                {
                    cards: [
                        { title: 'Hurting the machine', blocks: [{ list: ['Aimed Shots work on every drone.', 'Active, Emplaced and Personal drones take Critical Injuries but ignore Broken Jaw, Collapsed Lung, Concussion, Cracked Skull, Crushed Windpipe, Lost Ear, Spinal Injury, Torn Muscle and Whiplash (no reroll).', 'Environmental Defenses ignore all Critical Injuries.'] }] },
                        { title: 'New-age automata', blocks: [{ list: ["A Netrunner can Control one from anywhere in Jack In range, deep dives included.", 'Uncontrolled, an Active Defense keeps its last orders, acts only when threatened and uses its own Combat Number; run by a Demon, the Demon\'s.'] }] },
                    ],
                },
                { p: "Humanoid Ground Drones' robotic hands are in their entries. The drones join the [drone tables](/reference/vehicles#drones).", muted: true },
            ],
        },
    ],
    sources: ["Corgo's 77 Collection V3 (Corgopolis, homebrew under the R. Talsorian Homebrew Content Policy)"],
};
