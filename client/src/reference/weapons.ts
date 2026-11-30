import type { RefPage } from './types';

// The full weapon and armour catalogue: Core Rulebook plus Interface RED. Combat rules live on the general page.
export const weapons: RefPage = {
    slug: "weapons",
    title: "Weapons & armour",
    eyebrow: "Cyberpunk RED · Kit",
    blurb: "Every weapon type, quality, attachment, ammunition and grenade, the exotic weapons, every named gun and blade from Interface RED, armour and shields, and ACPA power armour. How to shoot them is on the General page.",
    sections: [
        {
            id: "ranged",
            title: "Ranged weapons",
            blocks: [
                {
                    p: "How to shoot: [Ranged combat](/reference/general#ranged), [Autofire](/reference/general#autofire), [Explosives](/reference/general#explosives). Weapon Skills are linked to REF. Range DVs: [Range tables](#ranges).",
                },
                {
                    table: {
                        head: ["Weapon", "Skill", "Damage", "Mag (ammo)", "ROF", "Hands", "Conceal", "Cost", "Alt fire"],
                        rows: [
                            ["Medium Pistol", "Handgun", "2d6", "12 (M Pistol)", "2", "1", "Yes", "50eb", "—"],
                            ["Heavy Pistol", "Handgun", "3d6", "8 (H Pistol)", "2", "1", "Yes", "100eb", "—"],
                            ["Very Heavy Pistol", "Handgun", "4d6", "8 (VH Pistol)", "1", "1", "No", "100eb", "—"],
                            ["SMG", "Handgun", "2d6", "30 (M Pistol)", "1", "1", "Yes", "100eb", "Autofire (3), Suppressive Fire"],
                            ["Heavy SMG", "Handgun", "3d6", "40 (H Pistol)", "1", "1", "No", "100eb", "Autofire (3), Suppressive Fire"],
                            ["Shotgun", "Shoulder Arms", "5d6", "4 (Slug)", "1", "2", "No", "500eb", "Shotgun Shell"],
                            ["Assault Rifle", "Shoulder Arms", "5d6", "25 (Rifle)", "1", "2", "No", "500eb", "Autofire (4), Suppressive Fire"],
                            ["Sniper Rifle", "Shoulder Arms", "5d6", "4 (Rifle)", "1", "2", "No", "500eb", "—"],
                            ["Bows & Crossbows", "Archery", "4d6", "— (Arrow)", "1", "2", "No", "100eb", "Arrows"],
                            ["Grenade Launcher", "Heavy Weapons", "6d6", "2 (Grenade)", "1", "2", "No", "500eb", "Explosive"],
                            ["Rocket Launcher", "Heavy Weapons", "8d6", "1 (Rocket)", "1", "2", "No", "500eb", "Explosive"],
                        ],
                        num: [2, 4, 5],
                    },
                },
                {
                    cards: [
                        {
                            title: "Reading it",
                            blocks: [
                                { p: "**ROF**: attacks per Attack Action. **Mag**: rounds held without mods; the ammo type in brackets is what you buy. **Conceal**: can be hidden under clothing with Conceal/Reveal Object." },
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
                                { p: "10eb Cheap · 20eb Everyday · 50eb Costly · 100eb Premium · 500eb Expensive · 1,000eb Very Expensive · 5,000eb Luxury · 10,000eb+ Super Luxury. A category in brackets below means an odd price: use the eb to pay and the category to find one." },
                            ],
                        },
                    ],
                },
                { p: "Cyberweapons (Popup weapons, Wolvers, Cyberarm guns and the like) are on [Cyberware](/reference/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 93–94, 341, 385",
        },
        {
            id: "melee",
            title: "Melee weapons",
            blocks: [
                { p: "Rules: [Melee combat](/reference/general#melee). `DEX + Melee Weapon + 1d10`; melee ignores half the target's SP. Hands depend on the actual weapon, not its class." },
                {
                    table: {
                        head: ["Type", "Examples", "Damage", "ROF", "Conceal", "Cost"],
                        rows: [
                            ["Light Melee", "Combat knife, tomahawk", "1d6", "2", "Yes", "50eb"],
                            ["Medium Melee", "Baseball bat, crowbar, machete", "2d6", "2", "No", "50eb"],
                            ["Heavy Melee", "Lead pipe, sword, spiked bat", "3d6", "2", "No", "100eb"],
                            ["Very Heavy Melee", "Chainsaw, sledgehammer, helicopter blades, naginata", "4d6", "1", "No", "500eb"],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "Something not on the list? The GM picks the nearest class (the book's own call: a bronze khopesh is Heavy). Named blades: [Named melee weapons](#named-melee).", muted: true },
            ],
            source: "Core Rulebook pp. 91–92, 340",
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
                { h3: "Converting 2020 weapons {pill|IR1}" },
                {
                    steps: [
                        "Doesn't fire bullets, shells, explosives or arrows, or has unique rules? It's Exotic: find the nearest existing Exotic or ask the GM.",
                        "Match the nearest RED Weapon Type: it sets damage, Autofire, magazine and ammo, ROF, hands, concealability and base cost.",
                        "Flatten Weapon Accuracy: −1 or worse becomes +0; +1 or better becomes +1 (Excellent).",
                        "Flatten Reliability: Unreliable becomes a Poor Reliability weapon (jams on a Critical Failure). A +1 WA gun can be Excellent and still jam.",
                        "Quality: Poor = Poor Reliability with +0 WA; Standard = +0 WA and reliable; Excellent = +1 WA. Price at the highest quality it qualifies for.",
                        "Swap 2020 attachments for RED ones (a bigger 2020 magazine suggests an Extended or Drum Magazine). Needs more than 3 slots of attachments? It's Exotic.",
                        "The GM sets the final price.",
                    ],
                },
                { p: "The book's example, the Stolbovoy St-5, is in [Named rifles](#named-rifles). Optional Damaged gear and malfunction rules: [Gear](/reference/gear#breaking).", muted: true },
            ],
            source: "Core Rulebook pp. 95, 342; FAQ v1.3; Interface RED vol. 1 Old Guns Never Die pp. 2–4",
        },
        {
            id: "attachments",
            title: "Attachments",
            blocks: [
                {
                    p: "Non-Exotic ranged weapons have **3 slots**. Attachments that share a physical spot can be combined if you pay the slots for each; the same attachment twice does nothing. Attachments are made for one weapon type and don't move to another type. Exotic weapons take none unless their text says so.",
                },
                {
                    table: {
                        head: ["Attachment", "Cost", "Slots", "Fits", "Effect"],
                        rows: [
                            ["Bayonet", "100eb", "1", "Shoulder Arms", "Use the weapon as a Light Melee Weapon. Can't be concealed."],
                            ["Drum Magazine", "500eb", "1", "All but bows/crossbows", "Holds the Drum figure on the clip chart. One magazine attachment at a time. Can't be concealed."],
                            ["Extended Magazine", "100eb", "1", "All but bows/crossbows", "Holds the Extended figure on the clip chart. One magazine attachment at a time. Can't be concealed."],
                            ["Grenade Launcher Underbarrel", "500eb", "2", "Shoulder Arms", "Held in two hands, fire it as a Grenade Launcher with 1 grenade loaded. Can't be concealed."],
                            ["Infrared Nightvision Scope", "500eb", "1", "All", "Penalties for targets obscured by darkness, smoke, fog etc. drop to 0. Tells hot meat from cold metal, no finer."],
                            ["Shotgun Underbarrel", "500eb", "2", "Shoulder Arms", "Held in two hands, fire it as a Shotgun with 2 shots loaded. Can't be concealed."],
                            ["Smartgun Link", "500eb", "2", "All", "**+1** to ranged attacks. Needs Interface Plugs or a Subdermal Grip (so a Neural Link). An hour to fit or remove. Plugging in is part of drawing it; being disarmed just unplugs you."],
                            ["Sniping Scope", "100eb", "1", "All", "See detail to 800 m. **+1** to single shots and Aimed Shots at targets 51 m+. Doesn't stack with TeleOptics."],
                            ["Silencer {pill|IR5}", "100eb", "—", "Non-explosive, not bows/crossbows", "Hearing the shot takes a Perception Check vs a GM-set DV (size, distance, noise). The impact can still be noticed."],
                            ["Airhypo Bayonet {pill|IR5}", "100eb", "—", "Shoulder Arms", "A melee hit injects one dose of what's loaded instead of damage; a miss doesn't waste it. Holds 1 dose; reloading is an Action."],
                            ["Grapple Gun Underbarrel {pill|IR5}", "100eb", "—", "Crossbows, Shoulder Arms", "Works as a Grapple Gun; it can't attack while being used as one."],
                            ["Stun Bayonet {pill|IR5}", "100eb", "—", "Shoulder Arms", "Use the weapon as a Stun Baton."],
                        ],
                    },
                },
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
                { h3: "Gunsmith kits {warn|IR5 SoF}" },
                {
                    p: "From Solo of Fortune 2045. None of these use a slot and all can go on Exotic weapons unless noted. The DV17 ones are fitted with a Weaponstech Check.",
                },
                {
                    table: {
                        head: ["Kit", "Cost", "Fits", "Fit", "Effect"],
                        rows: [
                            ["Ammunition Compatibility Internals", "100eb", "Anything firing bullets or shells, not flamethrowers", "DV17, permanent", "Fires every Non-Basic Ammunition of the ammo categories it could already fire."],
                            ["Compatibility Rail", "50eb", "Exotic ranged weapons", "DV17", "Gains 1 slot, for scopes only. One per weapon."],
                            ["Range Table Modification", "100eb", "Any ranged (by category)", "—", "Swaps the weapon onto another row of the range tables: see [Range tables](#ranges). One at a time; damage and ammo unchanged."],
                            ["Reinforced String", "250eb (Expensive)", "Bows, crossbows", "DV17 Archery or Weaponstech, permanent", "+1d6 damage (max 5d6) when not in a Kyudo Stance. Must be fired two-handed unless in cyberware."],
                            ["Sniper Rifle Rechamber", "300eb (Expensive)", "Sniper rifles", "DV17, permanent", "+1d6 damage (max 6d6)."],
                            ["Pistol Autosear", "100eb", "All pistols", "—", "Gains Autofire (Machine Pistol 3) and Suppressive Fire; (Machine Pistol 4) on an Excellent pistol or one that already had Autofire, replacing it."],
                            ["Shotgun Automatic Control Group", "100eb", "Shotguns", "DV17", "Slugs: Autofire (Machine Pistol 3), or 4 if Excellent or already Autofire; uses 4 slugs. Shells: spend 4 shells on a Shotgun Shell attack to roll Autofire instead of Shoulder Arms; dodgers −3; damage as a normal shell."],
                            ["SMG Cyclic Internals", "100eb", "Weapons with Autofire (SMG 3)", "DV17", "Becomes Autofire (SMG 4) or (Machine Pistol 4)."],
                        ],
                    },
                },
                { p: "\"Autofire (Row N)\" means: roll on that row of the expanded Autofire table in [Range tables](#ranges), damage multiplier capped at N. Core weapons' Autofire (3) is the SMG row, (4) the Assault Rifle row.", muted: true },
            ],
            source: "Core Rulebook pp. 96, 342–344; Interface RED vol. 5 Toggle's Temple pp. 37, 48 and 12 Days of REDmas p. 100; Solo of Fortune 2045 pp. 111–112, 115",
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
                    ],
                },
                {
                    table: {
                        head: ["Ammunition", "Cost", "Comes in", "Effect"],
                        rows: [
                            ["Basic", "10eb", "All but grenades and rockets", "No special features."],
                            ["Armor-Piercing", "100eb", "All but shotgun shells", "Ablates armour by **2** instead of 1."],
                            ["Biotoxin", "500eb", "Arrows, grenades", "No damage. Meat hit: `DV15 Resist Torture/Drugs` or **3d6** straight to HP. No ablation."],
                            ["EMP", "500eb", "Grenades", "No damage. Hit: `DV15 Cybertech` or the GM picks 2 cyberware or carried electronics, dead for 1 minute. Dead cyberlimbs act as dismembered but hang on. Not meant for vehicles or unheld devices (FAQ)."],
                            ["Expansive", "100eb", "Arrows, bullets, slugs", "Cause Foreign Object and the victim rolls again until they get a different Critical Injury, and suffers that too (no Bonus Damage)."],
                            ["Flashbang", "100eb", "Grenades", "No damage. `DV15 Resist Torture/Drugs` or Damaged Eye and Damaged Ear for 1 minute, no Bonus Damage."],
                            ["Incendiary", "100eb", "Arrows, bullets, slugs, grenades, shotgun shells", "Damage through armour sets them alight: **2** straight to HP at the end of each of their Turns until they spend an Action putting it out. Doesn't stack."],
                            ["Poison", "100eb", "Arrows, grenades", "No damage. Meat hit: `DV13 Resist Torture/Drugs` or **2d6** straight to HP. No ablation."],
                            ["Rubber", "10eb", "Arrows, bullets, slugs", "No Critical Injuries, no ablation. Would take someone above 1 HP below 0: they're left at 1."],
                            ["Sleep", "500eb", "Arrows, grenades", "No damage. Meat hit: `DV13 Resist Torture/Drugs` or Prone and Unconscious for 1 minute, or until damaged or touched with an Action."],
                            ["Smart", "500eb", "Arrows, bullets, slugs, rockets", "Needs Targeting Scope cyberware or it won't fire. Miss a single shot by 4 or less: roll again at once vs the same DV, adding **10** (and LUCK) to the d10 instead of your usual bonuses. Can be dodged."],
                            ["Smoke", "50eb", "Grenades", "No damage. 10 × 10 m of smoke for a minute (typically −4 to tasks obscured by it)."],
                            ["Teargas", "50eb", "Grenades", "No damage. Meat eyes: `DV13 Resist Torture/Drugs` or Damaged Eye for 1 minute, no Bonus Damage."],
                            ["CO2 Grenade {pill|IR3}", "50eb", "Grenades", "No damage. Puts out every fire in the blast area. Anything that fires Smoke grenades fires these."],
                            ["Bullet to Slug Adapter Casings {pill|IR4}", "100eb per 10", "Casings", "Fire any bullet from a slug-firing weapon; it acts as a slug. Loading 10 with the jig is an Action, or 1 per Action by hand. Reusable."],
                            ["Junk {pill|IR4}", "10eb per 50", "Arrows, bullets, slugs", "Single shot: −1d6 damage (min 1d6) vs anyone with SP 1+. Autofire rating −1 (min 3). Any weapon that takes Basic can load it."],
                            ["Small Game {pill|IR4}", "10eb per 100", "Bullets", "Single shot: −2d6 damage (min 1d6). Autofire rating −1 (min 3). Any weapon that takes Basic can load it."],
                            ["Burrowing {warn|IR5 SoF}", "40eb", "Arrows, bullets, slugs, shells", "Its Critical Injuries can't be Quick Fixed unless the Quick Fix removes them for good; Quick Fix and Treatment DVs +2."],
                            ["Explosive {warn|IR5 SoF}", "100eb", "Arrows, bullets, slugs", "−2 to attacks, no Aimed Shots. 5s count as 6s on damage dice for Critical Injuries."],
                            ["High Precision {warn|IR5 SoF}", "100eb", "Arrows, bullets, slugs", "Needs weapon Skill 7+ or Combat Awareness 1+: **+1** single shot, **+2** Aimed Shot."],
                            ["High Velocity {warn|IR5 SoF}", "40eb", "Bullets", "Anyone dodging it is at −2."],
                            ["Hyper Expansive {warn|IR5 SoF}", "100eb (Expensive)", "Arrows, bullets, slugs, shells", "Any Critical Injury it causes: the victim rolls again until they get one they don't already have, and suffers that too (no Bonus Damage)."],
                            ["Serrated Arrow / Hollow Point {warn|IR5 SoF}", "30eb", "Arrows, bullets, slugs", "Like Expansive, but the second Critical Injury **does** deal Bonus Damage."],
                            ["Tracer {warn|IR5 SoF}", "40eb", "Bullets", "**+1** to Autofire Checks."],
                            ["Arrowhypo {warn|IR5 SoF}", "100eb each", "Arrows", "Load one dose of a Street Drug. No damage: a meat hit is injected with it. Recoverable like a Basic Arrow."],
                            ["Airburst {warn|IR5 SoF}", "125eb (Expensive) each", "Grenades, rockets", "Load 3 doses of one Street Drug. No damage: meat hit is gassed with a dose. Nasal filters, gas masks and the like stop it."],
                        ],
                    },
                },
                { p: "Battery-powered exotics (Microwaver, Shrieker, Stun Gun, Militech Aegis) need no ammo: 8 shots a pack, recharged in an hour; spare packs 50eb. The Combat Chemistry drugs for Airburst rounds are on [Gear](/reference/gear#drugs).", muted: true },
            ],
            source: "Core Rulebook pp. 94, 344–347; Errata v1.25 (slugs for Incendiary and Smart, Rubber, Smoke, AP grenades); FAQ v1.3; Interface RED vol. 3 Going Metal p. 105; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Solo of Fortune 2045 pp. 120–121, 126–127",
        },
        {
            id: "explosives",
            title: "Grenades & explosives",
            blocks: [
                {
                    p: "Grenades are the Grenade ammo rows in [Ammunition](#ammo): thrown with `DEX + Athletics + 1d10` up to 25 m, or launched. Blast area, misses and dodging: [Grenades & explosives](/reference/general#explosives). Setting and defusing charges is Demolitions.",
                },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Armor-Piercing Grenade / Rocket", "100eb each", "The standard explosive: 6d6 grenade, 8d6 rocket; ablates 2."],
                            ["Molotov Cocktail {pill|IR4}", "20eb", "Thrown (Athletics) Incendiary Grenade, **5d6**. Can't be launched. When damage gets through your armour, each Molotov you carry has a 50% chance to break: if one does, you're Deadly On Fire and all the rest are ruined."],
                            ["C9 Charge {warn|IR5 SoF}", "250eb", "Plant on any surface as an Action with a `DV17 Demolitions` Check: success **8d6**, failure 5d6, exploding like an AP grenade. Armed after 30 seconds (10 Rounds). Set to remote (within a mile, an Action) or a countdown (up to a week). Defusing is an Action vs the planting Check; failing, or moving it, sets it off."],
                            ["Mini C9 Charge {warn|IR5 SoF}", "60eb (Premium)", "As C9, but **6d6** on a success, 4d6 on a failure."],
                            ["C9 Kill Switch {warn|IR5 SoF}", "100eb", "Wire a C9 into a secured vehicle, ACPA or external Linear Frame with a handshake port, smartgun, or DNA-locked cyberdeck: it blows when an unauthorised user tries it. Properly planted (DV17), the device is destroyed beyond repair. Obvious up close unless hidden with Conceal/Reveal Object."],
                            ["Thermal Decoy {warn|IR5 SoF}", "100eb", "Inflates as an Action. Reads as human to smart weapons and possibly to infrared. Takes a place in Initiative and \"acts\". Each Turn of someone it's fooling, the GM rolls their secret `DV17 Perception` (−2 if relying only on Low Light/Infrared or Radar/Sonar). Destroyed by any damage."],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 172–174, 344–345; Interface RED vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Solo of Fortune 2045 pp. 121–123",
        },
        {
            id: "exotic",
            title: "Exotic weapons",
            blocks: [
                {
                    p: "Overspecialised variants of normal weapons: they work like the base weapon except as noted. Standard Quality, no attachments and Basic ammo only unless stated. Rare and pricey at a Night Market; carrying one makes a statement.",
                },
                {
                    table: {
                        head: ["Weapon", "Base", "Cost", "What's different"],
                        rows: [
                            ["Air Pistol", "Medium Pistol", "100eb", "Paintballs: no damage, no Critical Injuries. Acid paintballs lower the SP of armour where hit by 1 per hit. Ammo costs as Medium Pistol."],
                            ["Battleglove", "Gauntlet", "1,000eb", "3 Cyberarm/Cyberlimb option slots, usable while worn (options cost the same as in a Cyberarm). Putting on or off: an Action. Options in the arm underneath are blocked. Can't be concealed."],
                            ["Constitution Arms Hurricane Assault Weapon", "Shotgun", "5,000eb", "**ROF 2**, drum of 16, no Aimed Shots. Reloading takes two Actions over two Turns. BODY 11+ to fire unless mounted."],
                            ["Dartgun", "Very Heavy Pistol", "100eb", "Fires Non-Basic Arrows only; clip of 8, reloaded like a pistol."],
                            ["Flamethrower", "Shotgun", "500eb", "Fired with Heavy Weapons. Incendiary shotgun shells only (same price), but burning targets take **4** a Turn (replacing weaker fire). No Critical Injuries, no Aimed Shots."],
                            ["Kendachi Mono-Three", "Very Heavy Melee", "5,000eb", "Excellent, two-handed. With its biometric key, ignores armour **below SP11** entirely (higher SP works normally). Without the key it's just an Excellent Very Heavy Melee Weapon."],
                            ["Malorian Arms 3516", "Very Heavy Pistol", "10,000eb", "Excellent, **5d6**. Permanent Smartgun Link that must be connected (Interface Plugs or Subdermal Grip) or it won't fire. Johnny Silverhand's gun."],
                            ["Microwaver", "Very Heavy Pistol", "500eb", "No damage. Hit: `DV15 Cybertech` or the GM picks 2 cyberware or carried electronics, dead for 1 minute (cyberlimbs act as dismembered). Battery: 8 shots."],
                            ["Militech \"Cowboy\" U-56", "Grenade Launcher", "5,000eb", "**ROF 2**, holds 4, fires every grenade type. Reloading takes two Actions over two Turns. BODY 11+ unless mounted."],
                            ["Rhinemetall EMG-86 Railgun", "Assault Rifle", "5,000eb", "Fired with Heavy Weapons. No Autofire or Aimed Shots. Holds 4. Ignores armour **below SP11** entirely. Two-Action reload. BODY 11+ unless mounted."],
                            ["Shrieker", "Very Heavy Pistol", "500eb", "No damage. Hit: `DV15 Resist Torture/Drugs` or Damaged Ear. Fire it without ear protection and you get Damaged Ear. Battery: 8 shots."],
                            ["Stun Baton", "Medium Melee (1 hand)", "100eb", "Would take them below 1 HP: Unconscious at 1 HP instead. No Critical Injuries, no ablation."],
                            ["Stun Gun", "Heavy Pistol", "100eb", "As Stun Baton. Battery: 8 shots."],
                            ["Tsunami Arms Helix", "Assault Rifle", "5,000eb", "Autofire only (Autofire Skill), no single shots or Aimed Shots. Holds 40, uses **20** per attack, multiplier up to **×5**. Two-Action reload. BODY 11+ unless mounted."],
                        ],
                    },
                },
                { p: "The Core Rulebook's Exotic Weapons table calls the Air Pistol a Very Heavy Pistol; the errata corrects it to Medium. More exotics, with Interface RED's named guns: Gunmas, Woodchipper's Garage and others below.", muted: true },
            ],
            source: "Core Rulebook pp. 95, 347–349; Errata v1.25 (Air Pistol); FAQ v1.3 (Microwaver and EMP)",
        },
        {
            id: "named-pistols",
            title: "Named pistols",
            blocks: [
                { p: "One row per gun from the supplements. Toggle's Temple guns are non-Exotic named versions of the core types; their slots are the free attachment slots they come with. {warn|IR5 SoF} items are Mercenary Level: carrying them makes you \"Hardened\" and the GM fields tougher threats.", muted: true },
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "Mag", "ROF", "Hands", "Conceal", "Cost", "Notes"],
                        rows: [
                            ["Dai Lung Streetmaster {pill|IR5}", "Poor Medium Pistol", "2d6", "12", "2", "1", "Yes", "20eb", "3 slots. Cheapest gun around."],
                            ["Faisal's Escape Plan {pill|IR5}", "Poor Medium Pistol", "2d6", "12", "2", "1", "Yes", "60eb (Costly)", "3 slots. Pull the tab (no Action) and it becomes a Smoke Grenade you must throw by the end of your Turn; its attachments and ammo are destroyed."],
                            ["Federated Arms X-9mm {pill|IR5}", "Standard Medium Pistol", "2d6", "12", "2", "1", "Yes", "50eb", "3 slots."],
                            ["Militech Avenger {pill|IR5}", "Excellent Medium Pistol", "2d6", "12", "2", "1", "Yes", "100eb", "3 slots."],
                            ["Nomad .357 Magnum {pill|IR5}", "Standard Medium Pistol", "2d6", "18", "2", "1", "No", "150eb (Premium)", "2 slots. Extended Magazine."],
                            ["Towa Type-12 Police Pistol {pill|IR5}", "Excellent Medium Pistol", "2d6", "6", "2", "1", "Yes", "550eb (Expensive)", "1 slot. Smartgun Link. No magazine attachments."],
                            ["Pursuit Security E-TACK Rapid Responder {pill|IR5}", "Poor Medium Pistol", "2d6 / 3d6", "18", "2", "1", "Yes", "500eb", "1 slot. Extended Magazine, fixed Stun Bayonet. Burst mode: 3 bullets a pull, damage as a Heavy Pistol, any ammo counts as AP. Off below 3 bullets."],
                            ["Duel Caster {pill|IR3}", "Exotic Medium Pistol", "1d6", "26", "3", "1", "No", "100eb", "Fires Elflines Online cards (recoverable). ROF 3 if it's the only weapon you fire that Round, else 2. Playing cards (5eb a deck) make it Poor."],
                            ["Dai Lung Magnum {pill|IR5}", "Poor Heavy Pistol", "3d6", "8", "2", "1", "Yes", "50eb", "3 slots."],
                            ["GunMart Midnight Defender {pill|IR5}", "Poor Heavy Pistol", "3d6", "8", "2", "1", "Yes", "550eb (Expensive)", "2 slots. Infrared Nightvision Scope."],
                            ["Militech Sheriff {pill|IR5}", "Excellent Heavy Pistol", "3d6", "6", "2", "1", "Yes", "200eb (Premium)", "3 slots. Revolver: no magazine attachments."],
                            ["Mustang Arms Mark II {pill|IR5}", "Excellent Heavy Pistol", "3d6", "14", "2", "1", "No", "600eb (Expensive)", "2 slots. Extended Magazine."],
                            ["Mustang Arms Mark III {pill|IR5}", "Standard Heavy Pistol", "3d6", "8", "2", "1", "Yes", "100eb", "3 slots."],
                            ["Nova Cityhunter X {pill|IR5}", "Excellent Heavy Pistol", "3d6", "8", "2", "1", "Yes", "500eb", "3 slots."],
                            ["Nova Model 757 Cityhunter {pill|IR2}", "Exotic Heavy Pistol", "3d6", "18", "2", "1", "Yes", "1,000eb", "Smartgun Link. Can fire Smart Ammo. Its own caseless ammo, sold in 18s for the price of 10."],
                            ["Militech Tactical Umbrella {pill|IR2}", "Poor Exotic Heavy Pistol", "3d6", "2", "2", "1", "—", "1,000eb", "Also an Excellent Exotic Heavy Melee Weapon. Takes Basic and Non-Basic ammo; reloads like a Heavy Pistol. Shelters you from Acid and Blood Rain like an umbrella."],
                            ["Faisal's Convenience {pill|IR5}", "Standard Very Heavy Pistol", "4d6", "8", "1", "1", "No", "20eb / 50eb", "3 slots. Disposable: pull the tab (no Action), comes loaded, can't be reloaded or Tech Upgraded. Basic or Rubber 20eb; AP, Expansive or Incendiary 50eb. Non-magazine attachments only."],
                            ["Federated Arms Super Chief Plus {pill|IR5}", "Poor Very Heavy Pistol", "4d6", "8", "1", "1", "No", "50eb", "3 slots."],
                            ["Militech Boomer Buster {pill|IR5}", "Excellent Very Heavy Pistol", "4d6", "8", "1", "1", "No", "500eb", "3 slots."],
                            ["Nomad Big Gulp {pill|IR5}", "Excellent Very Heavy Pistol", "4d6", "2", "1", "1", "No", "100eb", "3 slots. Two barrels, a different ammo in each; pick one per shot. No magazine attachments."],
                            ["Sternmeyer P-35 {pill|IR5}", "Standard Very Heavy Pistol", "4d6", "8", "1", "1", "No", "100eb", "3 slots."],
                            ["Sternmeyer P-35 Covert {pill|IR5}", "Standard Very Heavy Pistol", "4d6", "8", "1", "1", "No", "200eb (Premium)", "2 slots. Silencer."],
                            ["Nat's Long-Barreled Pistol {pill|IR5}", "Excellent Very Heavy Pistol", "4d6", "8", "1", "1", "No", "500eb", "3 slots. Own range table: 14 / 13 / 14 / 20 / 25 / 28 / 30 / — (0–6 m … 401–800 m)."],
                            ["Timeless WW1 Rifle to Pistol Conversion {pill|IR4}", "Poor Very Heavy Pistol", "4d6", "5", "1", "1", "No", "20eb", "An Action to work the bolt between shots. No magazine attachments."],
                            ["Constitutional Arms Multiple Ammunition Pistol {pill|IR2}", "Exotic Very Heavy Pistol", "4d6", "5", "1", "1", "No", "500eb", "Load up to five different VH Pistol ammo types and choose each shot."],
                            ["Magnum Opus Hellbringer {pill|IR2}", "Exotic Very Heavy Pistol", "5d6", "3", "1", "1", "No", "1,000eb", "Without BODY 10+, it jams after every shot (an Action to clear)."],
                            ["Militech Crusher {pill|IR2}", "Exotic Very Heavy Pistol", "Shell", "6", "1", "1", "No", "500eb", "A pistol-sized shotgun: shotgun shells only (Basic only, per its table)."],
                            ["Militech \"Big Boomer\" {warn|IR5 SoF}", "Excellent Very Heavy Pistol", "4d6", "28", "1", "1", "No", "1,100eb (Expensive)", "1 slot. Drum Magazine, Pistol Autosear: Autofire (Machine Pistol 4). Range: Snubnose Pistol."],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
            ],
            source: "Interface RED vol. 2 12 Days of Gunmas pp. 59–63, Night City Weather p. 20; vol. 3 Elflines Online TCG p. 73; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 37–40, 54–55, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 pp. 107, 124",
        },
        {
            id: "named-smgs",
            title: "Named SMGs",
            blocks: [
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "Mag", "ROF", "Hands", "Conceal", "Cost", "Notes"],
                        rows: [
                            ["Arasaka Minami 10 {pill|IR5}", "Excellent SMG", "2d6", "30", "1", "1", "Yes", "500eb", "3 slots. Autofire (3), Suppressive."],
                            ["Arasaka Minami 10 P/M/S {pill|IR5}", "Excellent SMG", "2d6", "30", "1", "1", "Yes", "600eb (Expensive)", "2 slots. Silencer. Autofire (3), Suppressive."],
                            ["Dai Lung Cybermag 20 {pill|IR5}", "Poor SMG", "2d6", "50", "1", "1", "No", "550eb (Expensive)", "2 slots. Drum Magazine. Autofire (3), Suppressive."],
                            ["Federated Arms Tech-Assault III {pill|IR5}", "Poor SMG", "2d6", "30", "1", "1", "Yes", "50eb", "3 slots. Autofire (3), Suppressive."],
                            ["Militech Mini-Gat {pill|IR5}", "Standard SMG", "2d6", "30", "1", "1", "Yes", "100eb", "3 slots. Autofire (3), Suppressive."],
                            ["Mustang Arms Rodeo {pill|IR5}", "Poor SMG", "3d6", "30", "1", "1", "Yes", "100eb", "3 slots. Single shot 3d6. Autofire also needs a `DV15 Handgun` Check (no Action): fail and the multiplier is ×2 for that attack."],
                            ["Teen Dreem {pill|IR2}", "Poor Exotic SMG", "2d6", "10", "1", "1", "Yes", "20eb", "Autofire (3) and Suppressive with 2+ bullets, each emptying the clip, after which the barrel melts: destroyed beyond repair."],
                            ["Big Dreem {pill|IR4}", "Exotic SMG", "—", "30", "1", "1", "No", "10eb", "Autofire (3) only; 30-round bricks 20eb. Keeps firing for your next 2 Turns even if dropped or you die: unless you spend an Action aiming it, it has Autofire Base 10 and the GM picks targets."],
                            ["Chadran Arms City Reaper {pill|IR5}", "Poor Heavy SMG", "3d6", "40", "1", "1", "No", "50eb", "3 slots. Autofire (3), Suppressive."],
                            ["IMI UZ 2045 Pro {pill|IR5}", "Standard Heavy SMG", "3d6", "40", "1", "1", "No", "600eb (Expensive)", "1 slot. Smartgun Link. Autofire (3), Suppressive."],
                            ["Militech Viper {pill|IR5}", "Excellent Heavy SMG", "3d6", "40", "1", "1", "No", "500eb", "3 slots. Autofire (3), Suppressive."],
                            ["Sternmeyer SMG-21 {pill|IR5}", "Standard Heavy SMG", "3d6", "40", "1", "1", "No", "100eb", "3 slots. Autofire (3), Suppressive."],
                            ["Sanroo Hello Cutie Hidden Cougar {pill|IR5}", "Excellent Heavy SMG", "3d6", "11", "1", "1", "Yes", "500eb", "3 slots. Revolver-style: no magazine attachments. Autofire (3), Suppressive."],
                            ["Sanroo Hello Cutie Happy Dancer {pill|IR5}", "Excellent Heavy SMG", "3d6", "40", "1", "1", "No", "500eb", "3 slots. Pings with every shot (no game effect). Autofire (3), Suppressive."],
                            ["Mustang Arms ARS-5 Submachine Gun {pill|IR2}", "Exotic Heavy SMG", "3d6", "40", "1", "1", "No", "1,000eb", "Smartgun Link, Infrared Nightvision Scope, Sniping Scope. Autofire (3), Suppressive."],
                            ["Malorian Arms Sub-Flechette Gun {pill|IR2}", "Excellent Exotic Heavy SMG", "3d6", "25", "1", "1", "No", "5,000eb", "Smartgun Link. Autofire (4), Suppressive. Only its own AP flechettes (priced as AP), which ablate armour by **4**."],
                            ["Arasaka Takanami SMG {warn|IR5 SoF}", "Excellent Heavy SMG", "3d6", "50", "1", "1", "No", "600eb", "2 slots. Extended Magazine. Autofire (SMG 4), Suppressive. Range: Subcompact SMG."],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
            ],
            source: "Interface RED vol. 2 12 Days of Gunmas pp. 59–63; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 40–42, 55–56, Solo of Fortune 2045 p. 116",
        },
        {
            id: "named-shotguns",
            title: "Named shotguns",
            blocks: [
                { p: "All 5d6 slugs, ROF 1, two hands, not concealable, with the Shotgun Shell alt fire, unless noted.", muted: true },
                {
                    table: {
                        head: ["Weapon", "Type", "Mag", "Cost", "Notes"],
                        rows: [
                            ["Arasaka Rapid Assault {pill|IR5}", "Standard Shotgun", "4", "500eb", "3 slots."],
                            ["Faisal's OnlyChance {pill|IR5}", "Poor Shotgun", "4", "20eb / 50eb", "3 slots. Disposable: comes loaded with slugs or shells of one flavour, can't be reloaded or Tech Upgraded. Basic or Rubber 20eb; AP, Expansive or Incendiary 50eb."],
                            ["GunMart Home Defender {pill|IR5}", "Poor Shotgun", "4", "100eb", "3 slots."],
                            ["Militech Bulldog {pill|IR5}", "Excellent Shotgun", "4", "1,000eb", "3 slots. Its table says 600eb (Expensive)."],
                            ["Mustang Arms Deathstalker {pill|IR5}", "Standard Shotgun", "4", "600eb (Expensive)", "2 slots. Airhypo Bayonet."],
                            ["SlamDance ElectroMag {pill|IR5}", "Standard Shotgun", "4", "500eb", "2 slots. Magnetic Basic or Incendiary shells only (same price as normal); choose slug or shell each attack."],
                            ["Arasaka Neo Rapid Assault 16 {warn|IR5 SoF}", "Excellent Shotgun", "16", "1,600eb (Very Expensive)", "1 slot. Drum Magazine, Shotgun Automatic Control Group: Autofire (Machine Pistol 4) with slugs."],
                        ],
                    },
                },
                { p: "Shotgun-like exotics (flamethrowers, the Aegis, the Air Cannon) are in [Named heavy weapons](#named-heavy); the Militech Crusher pistol in [Named pistols](#named-pistols).", muted: true },
            ],
            source: "Interface RED vol. 5 Toggle's Temple pp. 42–43, 56; Solo of Fortune 2045 p. 116",
        },
        {
            id: "named-rifles",
            title: "Named rifles & machine guns",
            blocks: [
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "Mag", "ROF", "Hands", "Cost", "Notes"],
                        rows: [
                            ["Chadran Arms Jungle Reaper {pill|IR5}", "Poor Assault Rifle", "5d6", "25", "1", "2", "100eb", "3 slots. Autofire (4), Suppressive."],
                            ["Darra Polytechnic Binary {pill|IR5}", "Standard Assault Rifle", "5d6", "25", "1", "2", "1,000eb", "1 slot. Grenade Launcher Underbarrel. Autofire (4), Suppressive."],
                            ["Militech Dragon {pill|IR5}", "Excellent Assault Rifle", "5d6", "25", "1", "2", "1,000eb", "3 slots. Autofire (4), Suppressive."],
                            ["Militech Ronin {pill|IR5}", "Standard Assault Rifle", "5d6", "25", "1", "2", "500eb", "3 slots. Autofire (4), Suppressive."],
                            ["Militech Ronin Hyperlight Assault {pill|IR5}", "Excellent Assault Rifle", "4d6", "35", "1", "2", "600eb (Expensive)", "2 slots. Extended Magazine. Single shot 4d6. Autofire (4), Suppressive."],
                            ["Sternmeyer M-95A4 Assault Weapon {pill|IR5}", "Excellent Assault Rifle", "5d6", "45", "1", "2", "1,600eb (Very Expensive)", "1 slot. Drum Magazine, Sniping Scope. Autofire (4), Suppressive."],
                            ["Stolbovoy St-5 {pill|IR1}", "Standard Assault Rifle", "5d6", "35", "1", "2", "1,100eb", "The Old Guns Never Die conversion: Smartgun Link (2 slots), Extended Magazine (1). Autofire (4), Suppressive."],
                            ["Stolbovoy ST-5 Assault Rifle {pill|IR2}", "Poor Exotic Assault Rifle", "5d6", "20", "1", "2", "100eb", "Takes Non-Basic ammo. While jammed, pulling the trigger has a 50% chance to fire normally; either way the jam clears (a failure wastes the Action). Autofire (4), Suppressive."],
                            ["Arasaka WAA Bullpup Assault Weapon {pill|IR2}", "Exotic Assault Rifle", "5d6", "30", "1", "2", "1,000eb", "Smartgun Link. Takes Non-Basic ammo. Autofire (4), Suppressive."],
                            ["Everest VentureWare SportMaster {pill|IR4}", "Assault Rifle", "3d6", "25", "1", "2", "50eb", "Small Game ammo only. No Autofire or Suppressive."],
                            ["Everest VentureWare SurvivalMaster {pill|IR4}", "Exotic Assault Rifle", "5d6", "5", "1", "2", "100eb", "Single shot only. Can't be Tech Upgraded. Takes 1 minute to strip into its own hollow stock (concealable) or reassemble. Its table says magazine 25; the text says a 5-round internal magazine."],
                            ["Sternmeyer M-02 Heavy Rifle {pill|IR3}", "Exotic Assault Rifle", "5d6", "80", "1", "2", "1,000eb", "Fired with Heavy Weapons. Single shot only. Only its own AP trounds: 500eb a drum of 80."],
                            ["Militech Mountain Goat Rifle {warn|IR5 SoF}", "Excellent Assault Rifle", "5d6", "25", "1", "2", "1,550eb", "0 slots. Smartgun Link, Sniping Scope. Autofire (Assault Rifle 4), Suppressive. Range: Battle Rifle."],
                            ["Militech MK.27 LMG {warn|IR5 SoF}", "Machine Gun", "4d6", "80", "1", "2", "1,400eb", "Heavy Weapons. Autofire (Machine Gun 4), Suppressive. Range: Assault Rifle. Two-Action reload. BODY 10+ unless mounted or Prone."],
                            ["Midnight Arms Midnight Assault HB {warn|IR5 SoF}", "Machine Gun", "5d6", "60", "1", "2", "3,000eb", "Heavy Weapons. Autofire (Machine Gun 5), Suppressive. Range: Marksman Rifle. BODY 11+ unless mounted or Prone."],
                            ["Techtronika Russia BMG-500 (Silver Edition) {warn|IR5 SoF}", "Machine Gun", "5d6", "500", "1", "2", "3,000eb", "Heavy Weapons. Autofire (Assault Rifle 5), Suppressive. Range: Assault Rifle. BODY 11+ unless mounted or Prone."],
                            ["MetaCorp Chaingun \"Victoria\" {warn|IR5 SoF}", "Excellent Machine Gun", "—", "100", "1", "2", "4,000eb", "Autofire (Machine Gun 5) and Suppressive only, **20** bullets each. Range: Battle Rifle. Two-Action reload. BODY 12+ unless mounted."],
                            ["Tsunami Arms Helix (Citrus Edition) {warn|IR5 SoF}", "Excellent Machine Gun", "—", "40", "1", "2", "5,000eb", "Autofire (Machine Pistol 5) only, plus Suppressive. Range: Carbine. Two-Action reload. BODY 11+ unless mounted."],
                            ["Scatter Ratter {warn|IR5 SoF}", "Poor Machine Gun", "4d6", "56", "2", "2", "2,552eb (Very Expensive)", "Heavy Weapons. Autofire (SMG 5), Suppressive. Range: SMG. No single shots the Turn after it autofires; Excellent the Turn after a single shot. BODY 8+ unless mounted."],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
                {
                    p: "None are concealable (the SurvivalMaster only when stripped). **Machine Guns** {warn|IR5 SoF} are a new category: each is unique, fires Assault Rifle ammo unless stated and takes attachments as an Assault Rifle. A Nomad can take the Victoria, Midnight Assault HB, MK.27, BMG-500 or Scatter Ratter when first installing a Vehicle Heavy Weapon Mount.",
                    muted: true,
                },
            ],
            source: "Interface RED vol. 1 Old Guns Never Die p. 4; vol. 2 12 Days of Gunmas pp. 59–63; vol. 3 Woodchipper's Garage pp. 29–30; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 44–45, 57, Solo of Fortune 2045 pp. 115–119",
        },
        {
            id: "named-snipers",
            title: "Named sniper rifles",
            blocks: [
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "Mag", "Cost", "Notes"],
                        rows: [
                            ["Arasaka WSS Sniper System {pill|IR5}", "Excellent Sniper Rifle", "5d6", "4", "1,000eb", "3 slots."],
                            ["Everest VentureWare Kodiak Hunter {pill|IR5}", "Excellent Sniper Rifle", "5d6", "3", "100eb", "3 slots. Bolt action: an Action between shots. No magazine attachments."],
                            ["GunMart Snipe-Starr {pill|IR5}", "Poor Sniper Rifle", "5d6", "4", "100eb", "3 slots."],
                            ["Militech Ninja Sniper {pill|IR5}", "Standard Sniper Rifle", "5d6", "4", "600eb (Expensive)", "2 slots. Silencer."],
                            ["Nomad Long Rifle {pill|IR5}", "Standard Sniper Rifle", "5d6", "4", "500eb", "3 slots."],
                            ["Towa Type-00-Kai {pill|IR5}", "Excellent Sniper Rifle", "5d6", "4", "1,500eb (Very Expensive)", "1 slot. Smartgun Link."],
                            ["Nomad Pneumatic Bolt Gun {pill|IR2}", "Exotic Sniper Rifle", "4d6", "8", "500eb", "Fires arrows (Shoulder Arms) and takes all Non-Basic arrows."],
                            ["Sanroo Hello Cutie 1TruLuv {pill|IR4}", "Exotic Sniper Rifle", "5d6", "4", "1,000eb", "Sniping Scope, Infrared Nightvision Scope, a built-in Agent with a pseudo-AI girlfriend. Takes Non-Basic ammo. After 10 kills together it bonds and acts as Excellent, unless you upset it."],
                            ["Midnight Arms Dawnmaker AMR {warn|IR5 SoF}", "Excellent Sniper Rifle", "6d6", "4", "2,300eb", "0 slots. Heavy Weapons. Infrared Nightvision Scope, Smartgun Link, Sniper Rifle Rechamber. Range: Anti-materiel Rifle."],
                            ["Tsunami Arms \"Deathwind\" Railgun {warn|IR5 SoF}", "Excellent Sniper Rifle", "6d6", "30", "12,000eb", "1 slot. Heavy Weapons. Smartgun Link (fixed; needs two Interface Plugs or Subdermal Grips), Rechamber, Scout Barrel (Range: Scout Rifle). Ignores armour **below SP12**. No Aimed Shots. Every third shot within 30 seconds makes it Poor until vented (an Action). Two-Action reload. BODY 14, or 12 Prone. No capacity attachments."],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "All ROF 1, two hands, not concealable.", muted: true },
            ],
            source: "Interface RED vol. 2 12 Days of Gunmas pp. 61, 63; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 45, 58, Solo of Fortune 2045 pp. 117, 119",
        },
        {
            id: "named-bows",
            title: "Named bows & crossbows",
            blocks: [
                { p: "All 4d6, Archery, ROF 1, two hands, not concealable unless noted. Loading is part of the attack.", muted: true },
                {
                    table: {
                        head: ["Weapon", "Type", "Cost", "Notes"],
                        rows: [
                            ["Arasaka Origami {pill|IR5}", "Standard Bow", "200eb (Premium)", "3 slots. Folds or unfolds with no Action; concealable folded."],
                            ["Eagletech Bearcat {pill|IR5}", "Excellent Bow", "500eb", "3 slots."],
                            ["Eagletech Tigercat {pill|IR5}", "Excellent Bow", "1,000eb", "1 slot. Smartgun Link."],
                            ["Eagletech Tomcat {pill|IR5}", "Standard Bow", "100eb", "3 slots."],
                            ["GunMart Hawk's Eye {pill|IR5}", "Poor Bow", "100eb", "3 slots. Folds like the Origami; concealable folded."],
                            ["GunMart Sherwood {pill|IR5}", "Poor Bow", "50eb", "3 slots."],
                            ["Scarlet Blackbow {pill|IR3}", "Poor Exotic Bow", "50eb", "Comes with 6 Rubber Arrows. On a Critical Failure it's destroyed beyond repair and its battery zaps you for **6d6** (armour applies)."],
                            ["Eagletech Arbelest {pill|IR5}", "Excellent Crossbow", "1,000eb", "1 slot. Smartgun Link."],
                            ["Eagletech Scorpion {pill|IR5}", "Excellent Crossbow", "500eb", "3 slots."],
                            ["Eagletech Stryker {pill|IR5}", "Standard Crossbow", "100eb", "3 slots."],
                            ["Everest VentureWare Mountaineer {pill|IR5}", "Standard Crossbow", "200eb (Premium)", "2 slots. Grapple Gun Underbarrel."],
                            ["GunMart Hunter {pill|IR5}", "Poor Crossbow", "50eb", "3 slots."],
                            ["GunMart Midnight Hunter {pill|IR5}", "Poor Crossbow", "550eb (Expensive)", "2 slots. Infrared Nightvision Scope."],
                        ],
                    },
                },
            ],
            source: "Interface RED vol. 3 Elflines Online TCG p. 73; vol. 5 Toggle's Temple pp. 45–47, 59",
        },
        {
            id: "named-heavy",
            title: "Named heavy weapons",
            blocks: [
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "Mag", "Hands", "Cost", "Notes"],
                        rows: [
                            ["GunMart Porta-Morta {pill|IR5}", "Poor Grenade Launcher", "6d6", "6", "2", "600eb (Expensive)", "2 slots. Drum Magazine."],
                            ["Militech Mini-Grenade {pill|IR5}", "Standard Grenade Launcher", "6d6", "2", "2", "500eb", "3 slots."],
                            ["Towa Manufacturing Type-G {pill|IR5}", "Poor Grenade Launcher", "6d6", "2", "2", "100eb", "3 slots."],
                            ["Towa Manufacturing Type-G*2 {pill|IR5}", "Standard Grenade Launcher", "6d6", "2", "2", "500eb", "3 slots. Two different loads; pick each shot. No magazine attachments."],
                            ["Tsunami Arms Type-18 {pill|IR5}", "Excellent Grenade Launcher", "6d6", "2", "2", "1,000eb", "3 slots."],
                            ["Tsunami Arms Type-18-S {pill|IR5}", "Excellent Grenade Launcher", "6d6", "2", "2", "1,500eb (Very Expensive)", "1 slot. Smartgun Link."],
                            ["Flare Gun {pill|IR3}", "Exotic Grenade Launcher", "6d6", "1", "1", "100eb", "All grenade loads, plus road flares (no blast; seen 3 miles off in the air). Too bulky for Popup cyberware."],
                            ["Pursuit Security Inc. TearJerker {pill|IR3}", "Excellent Exotic Grenade Launcher", "—", "3", "2", "500eb", "Smoke or Teargas grenades only."],
                            ["Highland Defense Stickybomb Launcher {warn|IR5 SoF}", "Grenade Launcher", "—", "8", "1", "1,300eb", "ROF 2. Fires sticky Mini C9s: a hit plants one (Demolitions, per the Mini C9), remote-detonated only, after 30 seconds. Moving them doesn't set them off. No Ammo Compatibility, range or capacity kits."],
                            ["MetaCorp Hela Smart Launcher {pill|IR5}", "Standard Rocket Launcher", "8d6", "1", "2", "1,000eb", "1 slot. Smartgun Link."],
                            ["Militech Hotshot L-ATGM {pill|IR5}", "Excellent Rocket Launcher", "8d6", "1", "2", "1,000eb", "3 slots."],
                            ["Militech Starshot L-ATGM-N {pill|IR5}", "Excellent Rocket Launcher", "8d6", "1", "2", "1,500eb (Very Expensive)", "2 slots. Infrared Nightvision Scope."],
                            ["Militech Urban {pill|IR5}", "Standard Rocket Launcher", "8d6", "1", "2", "500eb", "3 slots."],
                            ["Towa Manufacturing Type-R {pill|IR5}", "Poor Rocket Launcher", "8d6", "1", "2", "100eb", "3 slots."],
                            ["Towa Manufacturing Type-R*2 {pill|IR5}", "Standard Rocket Launcher", "8d6", "2", "2", "500eb", "3 slots. Two different loads; pick each shot. Two-Action reload. No magazine attachments."],
                            ["Biotechnica Enviro-launcher {pill|IR3}", "Exotic Rocket Launcher", "8d6", "1", "2", "500eb", "Single use. An Action twists the handle and it decomposes within an hour."],
                            ["BudgetArms Triple Treat {pill|IR3}", "Poor Exotic Rocket Launcher", "8d6", "2", "2", "500eb", "Fixed Poor Exotic Grenade Launcher Underbarrel. Fires Non-Basic rockets and grenades. (Its table calls it the Triple Threat.)"],
                            ["Midnight Arms SDF-45 {pill|IR3}", "Exotic Rocket Launcher", "8d6", "4", "2", "1,000eb", "AP rockets, max 400 m. Fires two at once and you don't roll: the GM puts each within 50 m of the target, at least 10 m apart. Only those who can dodge bullets may dodge, `DV15 Evasion`."],
                            ["Militech Archimedes {pill|IR3}", "Excellent Exotic Rocket Launcher", "8d6", "1", "2", "5,000eb", "Fired with **Pilot Air Vehicle**. Smart Rockets only; needs Targeting Scope cyberware. Comes with one Smart Rocket."],
                            ["Towa Pocket Launcher {pill|IR3}", "Poor Exotic Rocket Launcher", "8d6", "1", "2", "500eb", "Telescopes: concealable while unloaded. (Its table lists Smartgun Link and Unique Ammo; the text doesn't.)"],
                            ["Flamethrower (core)", "Exotic Shotgun", "Shell", "4", "2", "500eb", "See [Exotic weapons](#exotic)."],
                            ["Kendachi Dragon Flamethrower {pill|IR2}", "Exotic Shotgun", "Shell", "2", "1", "1,000eb", "One-handed, Heavy Weapons. Incendiary shells only (same price): burning targets take **4** a Turn, doesn't stack. No Critical Injuries, no Aimed Shots."],
                            ["UrbanTech Burst Flamethrower {pill|IR3}", "Exotic Shotgun", "3d6", "4", "2", "1,000eb", "As the core Flamethrower. Alt fire: dump the whole clip as a fireball that explodes like an Incendiary Grenade (Heavy Weapons, Grenade Launcher range table), and you catch Deadly On Fire."],
                            ["Militech Aegis {pill|IR3}", "Poor Exotic Shotgun", "4d6", "8", "2", "1,000eb", "Heavy Weapons. Shotgun Shell mode only, at 4d6. Battery of 8 charges. No Critical Injuries, no ablation; would drop them below 1 HP: Unconscious at 1."],
                            ["Nomad Air Cannon {pill|IR3}", "Exotic Shotgun", "—", "1", "2", "1,000eb", "Shotgun Shell mode, no damage: coats everyone hit. Acid (10eb a shot) lowers all their worn armour by 1 SP. 3 vials of Poison or Biotoxin a shot: they resist as for that ammo."],
                        ],
                        num: [2, 3, 4],
                    },
                },
                { p: "All ROF 1 and not concealable unless noted; Heavy Weapons Skill unless noted.", muted: true },
            ],
            source: "Interface RED vol. 2 12 Days of Gunmas pp. 59–60, 63; vol. 3 Woodchipper's Garage pp. 26–30; vol. 5 Toggle's Temple pp. 47–48, 59, Solo of Fortune 2045 p. 122",
        },
        {
            id: "named-melee",
            title: "Named melee weapons",
            blocks: [
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "ROF", "Hands", "Conceal", "Cost", "Notes"],
                        rows: [
                            ["Centurion Essentials Thermal Dagger {pill|IR5}", "Excellent Exotic Medium Melee", "2d6", "2", "1", "Yes", "1,000eb", "Anyone or anything it hits is Strongly On Fire. Engraving +10eb."],
                            ["IMI Chainknife {pill|IR2}", "Exotic Medium Melee", "2d6 / 4d6", "1", "1", "No", "500eb", "An Action revs it: then an Excellent one-handed Exotic Very Heavy Melee Weapon until dropped, stowed or revved down (an Action)."],
                            ["Sword of Arvish {pill|IR3}", "Poor Exotic Heavy Melee", "3d6", "2", "1", "No", "50eb", "On a Critical Failure, instead of jamming, you suffer Crushed Fingers in the hand holding it."],
                            ["Militech Tactical Umbrella {pill|IR2}", "Excellent Exotic Heavy Melee", "3d6", "2", "1", "—", "1,000eb", "Also a Poor Exotic Heavy Pistol: see [Named pistols](#named-pistols)."],
                            ["SlamDance Ballistic Harpoon {pill|IR3}", "Exotic Very Heavy Melee", "4d6", "1", "2", "No", "1,000eb", "Can be fired once (Heavy Weapons, Bow & Crossbow range table), still ignoring half armour. Reload a recovered harpoon with an Action."],
                            ["Kendachi Mono-Three", "Excellent Exotic Very Heavy Melee", "4d6", "1", "2", "No", "5,000eb", "See [Exotic weapons](#exotic)."],
                            ["Stun Baton", "Exotic Medium Melee", "2d6", "2", "1", "No", "100eb", "See [Exotic weapons](#exotic)."],
                        ],
                        num: [2, 3, 4],
                    },
                },
                { p: "Cyberweapons (Wolvers, Rippers, ChainRipp, Combat Jaw and Tail, Popup weapons) are on [Cyberware](/reference/cyberware).", muted: true },
            ],
            source: "Interface RED vol. 2 12 Days of Gunmas pp. 59, 63, Night City Weather p. 20; vol. 3 Woodchipper's Garage pp. 29–30, Elflines Online TCG p. 73; vol. 5 12 Days of REDmas pp. 98, 104",
        },
        {
            id: "ranges",
            title: "Range tables",
            blocks: [
                { p: "The core single-shot and Autofire DV tables are on [Ranged combat](/reference/general#ranged) and [Autofire](/reference/general#autofire). Solo of Fortune expands them; the core rows are unchanged." },
                { h3: "Expanded single shot DVs {warn|IR5 SoF}" },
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
                { h3: "Expanded Autofire DVs {warn|IR5 SoF}" },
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
                { h3: "Range Table Modifications {warn|IR5 SoF}" },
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
                {
                    table: {
                        head: ["Armour", "SP", "Penalty (REF, DEX, MOVE)", "Cost", "Notes"],
                        rows: [
                            ["Leathers", "4", "—", "20eb", "Bikers' leathers and pads."],
                            ["Kevlar®", "7", "—", "50eb", "Clothes, vests, suits, even bikinis."],
                            ["Light Armorjack", "11", "—", "100eb", "Kevlar with plastic mesh."],
                            ["Bodyweight Suit", "11", "—", "1,000eb", "One skinsuit covering body **and** head (SP11 each, repaired together); one at a time. Holds your Cyberdeck and Interface Plugs; adds 1 hardware-only option slot to a connected deck (usable only while worn)."],
                            ["Medium Armorjack", "12", "−2", "100eb", "Plastic plates and thicker mesh."],
                            ["Heavy Armorjack", "13", "−2", "500eb", "The thickest Armorjack."],
                            ["Flak", "15", "−4", "500eb", "Vest and pants with plates."],
                            ["Metalgear®", "18", "−4", "5,000eb", "Plates on a mesh body cover."],
                            ["Roller Derby Padding {pill|IR5}", "7", "—", "50eb", "Head or body, in team colours."],
                            ["Esporma Environment Suit {pill|IR4}", "8", "—", "5,000eb", "Sealed hazmat suit, body and head as one (SP8 each). Radiation-proof; 30 minutes of air, 1 hour to refill from ambient air. Each hour it loses no SP it repairs 1."],
                            ["Scavenged Armor {pill|IR4}", "11", "—", "50eb", "Body only. Lost SP can never be restored; at 0 SP it falls off."],
                            ["Light Metalgear® {pill|IR5}", "16", "−3", "1,000eb", "Segmented Metalgear."],
                            ["Hybrid Metalgear® {warn|IR5 SoF}", "17", "−3 REF, −4 DEX, −4 MOVE", "2,552eb (Very Expensive)", "Half-segmented."],
                            ["Heavy Metalgear® {warn|IR5 SoF}", "19", "−4 REF, −5 DEX, −5 MOVE", "5,000eb", "Maximum hardplate."],
                        ],
                        num: [1],
                    },
                },
                { h3: "Shields" },
                {
                    p: "Equipping or dropping one is an Action and it fills that hand. While it has HP you're in cover; against an attacker you can see, interpose it instead of dodging and it takes the whole hit. At 0 HP it's useless until repaired. Full rules: [Shields](/reference/general#armor).",
                },
                {
                    table: {
                        head: ["Shield", "HP", "Cost", "Notes"],
                        rows: [
                            ["Bulletproof Shield", "10", "100eb", "Transparent polycarbonate."],
                            ["High-Density Bulletproof Shield {pill|IR5}", "15", "200eb (Expensive)", "Can't go in a Popup Shield."],
                            ["SkidRow PackShield {pill|IR4}", "10", "100eb", "A businesswear backpack (works as a carryall) that unfolds into a Bulletproof Shield. Protects only when held in a hand. Can't go in a Popup Shield."],
                        ],
                        num: [1],
                    },
                },
                { p: "Implanted armour (Subdermal Armor, Skin Weave, Dragoon Plating, Cyberskull) is on [Cyberware](/reference/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 96–97, 183, 350–351; FAQ v1.3; Interface RED vol. 4 Black Chrome+ pp. 12, 14, 12 Days of Gearmas pp. 67–68; vol. 5 Chasing the Rabbit p. 21, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 p. 123",
        },
        {
            id: "acpa",
            title: "ACPA power armour {warn|IR5 SoF}",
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
                                        "Immune to Aimed Shots; Martial Arts don't halve its SP. Can't be grappled by BODY 14 or less.",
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
                                        "Its frame sets your BODY (not HP or Death Save). Wield two-handed weapons in one hand; arms count as cyberarms vs cover, legs as cyberlegs for falls.",
                                        "Onboard weapons don't use hands, can't be disarmed and count as plugged in. Built-in radar/sonar to 100 m.",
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
                            ["Salvaged Frame", "1,000eb", "10", "14", "—"],
                            ["Sigma", "2,000eb (Luxury)", "12", "22", "+1 MOVE"],
                            ["Beta", "10,000eb", "14", "27", "+2 MOVE"],
                            ["Omega", "20,000eb", "16", "32", "+3 MOVE"],
                        ],
                        num: [2, 3],
                    },
                },
                {
                    table: {
                        head: ["Shell", "Cost", "SP", "HP", "Penalty"],
                        rows: [
                            ["Salvaged Shell", "1,000eb", "14", "+2", "−1 MOVE"],
                            ["Light Metalgear®", "2,000eb (Luxury)", "16", "+3", "—"],
                            ["Hybrid Metalgear®", "5,124eb (Luxury)", "17", "+10", "−1 MOVE"],
                            ["Metalgear®", "10,000eb", "18", "+17", "−3 MOVE"],
                            ["Heavy Metalgear®", "10,000eb", "19", "+21", "−4 MOVE"],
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
                { h3: "Production models" },
                {
                    table: {
                        head: ["ACPA", "Cost", "HP", "SP", "BODY", "Mods", "Onboard"],
                        rows: [
                            ["Arasaka Neo Guardian", "17,900eb (Luxury)", "25", "16", "12", "−1 DEX", "Takanami SMG ×2, Sub-Flechette Gun, Stun Baton; Internal Agent, Targeting Scope"],
                            ["Arasaka Neo Standard", "25,100eb", "37", "16", "12", "−1 REF, −1 DEX", "Sub-Flechette Gun, Type-18-S; Internal Agent, Targeting Scope"],
                            ["Arasaka Shin DaiOni", "61,350eb", "39", "19", "16", "−1 MOVE", "Neo Rapid Assault 16, Mono-Three ×2, Dawnmaker AMR, Type-18-S, Helix (Citrus); Jump Booster, Targeting Scope, Teleoptics"],
                            ["BlueRaven \"Sewer Rat\"", "14,104eb (Very Expensive)", "23", "4", "10", "−2 MOVE, −1 REF, −1 DEX", "Scatter Ratter ×2; Popup Shield ×2"],
                            ["MetaCorp Nyx", "35,400eb", "28", "16", "16", "+3 MOVE, −1 DEX", "Excellent sniper rifle (Drum, Rechamber), Chaingun \"Victoria\"; Low Light/IR/UV, Radio, Web Foot"],
                            ["Militech Commando", "25,274eb", "30", "17", "14", "—", "MK.27 LMG, Mountain Goat Rifle; Low Light/IR/UV, Radio, Scrambler"],
                            ["SovOil Bombardier", "32,200eb", "51", "18", "14", "−1 REF, −1 DEX", "Excellent rocket launchers (Drum, Long Tube) ×4"],
                            ["Tsunami Arms Magus", "26,624eb", "25", "17", "12", "−1 MOVE", "\"Deathwind\" Railgun; Grip Foot, Targeting Scope, Teleoptics"],
                            ["Zetatech Grasshopper", "12,050eb (Luxury)", "18", "15", "12", "—", "Militech \"Big Boomer\"; Interface Plugs, Skate Foot. Fits a passenger seat."],
                            ["Zhirafa Boris", "46,900eb", "60", "19", "16", "−1 REF, −1 DEX, −1 MOVE", "Excellent rocket launchers (Extended, Smartgun) ×4, BMG-500"],
                        ],
                        num: [2, 3, 4],
                    },
                },
                { p: "The Sewer Rat's printed SP 4 is as the book gives it; a Salvaged Shell alone is SP14. Prices without a category are Super Luxury.", muted: true },
            ],
            source: "Interface RED vol. 5 Solo of Fortune 2045 pp. 122–123, 133–142",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook pp. 91–97 (Weapons and Armor), 173, 183, 340–351 (Night Market weapons, quality, attachments, ammunition, exotics, armour)",
        "Core Rulebook Errata v1.25 (Air Pistol, ammunition) and FAQ v1.3 (Poor melee weapons, EMP, cyberweapon quality, meat, armour repair)",
        "Interface RED vol. 1: Old Guns Never Die pp. 2–4 (Red Chrome Cargo has no new gear)",
        "Interface RED vol. 2: Night City Weather p. 20; 12 Days of Gunmas pp. 57–63 (Exotics of 2045's weapons are cyberware: see Cyberware)",
        "Interface RED vol. 3: Woodchipper's Garage pp. 25–30; Elflines Online TCG p. 73; Going Metal p. 105",
        "Interface RED vol. 4: Black Chrome+ pp. 9–14; 12 Days of Gearmas pp. 67–68 (Cyberfists of Fury adds martial arts, no gear)",
        "Interface RED vol. 5: Chasing the Rabbit p. 21; Toggle's Temple pp. 35–60; 12 Days of REDmas pp. 97–104; Solo of Fortune 2045 pp. 105–143",
    ],
};
