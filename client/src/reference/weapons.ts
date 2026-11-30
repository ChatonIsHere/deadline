import type { RefContent } from './types';

// The full weapon and armour catalogue: Core Rulebook, Edgerunners Mission Kit, Black Chrome and Interface RED. Combat rules live on the general page.
export const weapons: RefContent = {
    eyebrow: "Cyberpunk RED · Kit",
    blurb: "Every weapon type, quality, attachment, ammunition and grenade, the exotic weapons, the Mission Kit's Power, Smart and Tech guns, every named gun, blade and explosive from Black Chrome and Interface RED, armour and shields, and ACPA power armour. How to shoot them is on the General page.",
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
            source: "Core Rulebook pp. 93–94, 341, 385; Edgerunners Mission Kit pp. 7, 26",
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
                            ["Power Rebuild {warn|Mission Kit}", "1,000eb", "2", "Non-Exotic ranged", "Makes it a **Power** weapon: crits +5 bonus damage, ricochet shots at −4. See [Power, Smart & Tech](#firearm-types)."],
                            ["Smart Rebuild {warn|Mission Kit}", "1,000eb", "2", "Non-Exotic ranged; not with a Smartgun Link", "Makes it a **Smart** weapon: needs a Personal Link or Subdermal Grip, **+1** to ranged attacks, loads Improved Smart Ammunition."],
                            ["Tech Rebuild {warn|Mission Kit}", "1,000eb", "2", "Non-Exotic ranged, not grenade or rocket launchers", "Makes it a **Tech** weapon: spend your Move Action to charge a shot that goes through Thin cover and ignores half SP."],
                        ],
                    },
                },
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
            source: "Core Rulebook pp. 96, 342–344; Edgerunners Mission Kit pp. 30–31; Interface RED vol. 5 Toggle's Temple pp. 37, 48 and 12 Days of REDmas p. 100; Solo of Fortune 2045 pp. 111–112, 115",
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
                            ["Improved Smart {warn|Mission Kit}", "50eb (500eb a grenade or rocket)", "Arrows, bullets, slugs, shells, grenades, rockets", "Smart weapons only. Ignore obscurement penalties; miss by 5 or less and reroll with `14 + 1d10`. See [Power, Smart & Tech](#firearm-types)."],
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
                { p: "Battery-powered exotics (Microwaver, Shrieker, Stun Gun, Militech Aegis, and Black Chrome's Bouncer, Magna Knuckles, E-TACK Public Defender, Crowd Buster and AVAR) need no ammo for their powered mode: 8 shots a pack, recharged in an hour; spare packs 50eb. Black Chrome's named grenades are in [Grenades & explosives](#explosives). The Combat Chemistry drugs for Airburst rounds are on [Gear](/reference/gear#drugs).", muted: true },
            ],
            source: "Core Rulebook pp. 94, 344–347; Errata v1.25 (slugs for Incendiary and Smart, Rubber, Smoke, AP grenades); FAQ v1.3; Edgerunners Mission Kit p. 31; Interface RED vol. 3 Going Metal p. 105; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Solo of Fortune 2045 pp. 120–121, 126–127",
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
                            ["Arachnid Grenade {pill|BC}", "100eb", "Grenade (thrown or launched), no damage: everyone hit is coated. Unless they (or someone else, with an Action) douse them in alcohol during the 30-second arming (10 Rounds), it then **grapples** them: no Move Action, no two-handed weapons, −2 to all Actions. Each victim's webbing has 15 HP; shooting into it damages both webbing and victim. `DV15 Brawling` by anyone in melee range destroys it and frees them."],
                            ["KTech Security Grenade {pill|BC}", "100eb", "Grenade: an Armor-Piercing grenade that deals **5d6** to targets and doesn't damage cover."],
                            ["Shuriken Tornado Grenade {pill|BC}", "100eb", "Grenade: damage as an Armor-Piercing grenade (6d6), but rolled separately for each target. A Foreign Object Critical Injury: the victim rolls again until they get a different one and suffers that too (no Bonus Damage)."],
                            ["GunMart Door Cracker {pill|BC}", "50eb", "Explosive. 30 s (10 Rounds) to set on a 2 × 2 m section of cover and arm, or 1 Action with a `DV15 Demolitions` Check (one try). Set off with an Action by switch or paired Agent: **6d6** to that section of cover only."],
                            ["Micro Hydrogen Combustor {pill|BC}", "500eb", "Explosive. Drop it in a liquid: 30 s (10 Rounds) after it's fully submerged it explodes like an Armor-Piercing grenade and fills the 10 × 10 m area with steam for a minute (typically −4 to tasks obscured by it)."],
                            ["KillChip 100 Micro-Bomb {pill|BC}", "100eb", "Explosive disguised as a memory chip; reads as normal in an Agent. Plugged into a Chipware Socket it deals **6d6** straight to HP and the Brain Injury Critical Injury. Spotted with `DV15` Criminology, Cybertech, Demolitions or Electronics/Security Tech, or `DV21 Perception`."],
                            ["OUTLet Explosive {pill|BC}", "100eb", "Explosive disguised as an outlet adapter. 30 s (10 Rounds) to arm, or 1 Action with `DV15 Demolitions` (one try). Set off with an Action by switch or paired Agent: explodes like an Armor-Piercing grenade. Spotted with `DV15` Criminology, Demolitions or Electronics/Security Tech, or `DV21 Perception`."],
                            ["TR-4 Detonator Fluid {pill|BC}", "500eb", "Explosive. Pour it into a vehicle's CHOOH2 tank: 30 s (10 Rounds), or 1 Action with `DV15 Demolitions` (one try); you usually need to be able to start the vehicle to reach the tank. Next time it starts, the tank explodes like an Armor-Piercing grenade, ignoring the vehicle's armour and hitting its weak point for double damage. Undetectable without full chemical analysis."],
                        ],
                    },
                },
                { p: "Black Chrome's **Explosives** act like grenades for area and damage but can't be loaded into a weapon; see [Black Chrome keywords](#bc-keywords).", muted: true },
            ],
            source: "Core Rulebook pp. 172–174, 344–345; Black Chrome pp. 86–90; Interface RED vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Solo of Fortune 2045 pp. 121–123",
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
            id: "bc-keywords",
            title: "Black Chrome keywords {pill|BC}",
            blocks: [
                { p: "Black Chrome's weapons and armour use a few new keywords. Most of its guns are Exotic: Standard Quality, no attachments and Basic ammo only unless the entry says otherwise." },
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
                            ["Constitutional Arms Unity {warn|Mission Kit}", "Exotic Heavy Pistol (Power)", "3d6", "12", "2", "1", "Yes", "500eb", "Power Rebuild. Aimed Shots with it deal **4d6**."],
                            ["Militech M-10AF Lexington {warn|Mission Kit}", "Exotic Heavy Pistol (Power)", "3d6", "21", "2", "1", "Yes", "1,000eb", "Power Rebuild."],
                            ["Militech M-76e Omaha {warn|Mission Kit}", "Exotic Heavy Pistol (Tech)", "3d6", "9", "2", "1", "Yes", "500eb", "Tech Rebuild. Charged, it stays so until the end of a Turn in which it fires, stays **ROF 2**, and spends 3 rounds per Attack Check (fewer left: empties the clip)."],
                            ["Militech Crusher (circa 207X) {warn|Mission Kit}", "Exotic Very Heavy Pistol (Power)", "3d6 shell", "12", "1", "1", "No", "1,000eb", "Power Rebuild. Shotgun Shells only: Handgun vs DV13, 3d6 to everyone in the 6 m spread. Not the 2045 Crusher above."],
                            ["Techtronika RT-46 Burya {warn|Mission Kit}", "Exotic Very Heavy Pistol (Tech)", "4d6", "4", "1", "1", "No", "1,000eb", "Tech Rebuild that charges **without** a Move Action. Fire it without Muscle & Bone Lace or a Cyberarm and you suffer the Broken Arm Critical Injury (if you don't have it)."],
                            ["E-TACK Public Defender {pill|BC}", "Poor Exotic Heavy Pistol", "3d6", "8", "2", "1", "Yes", "500eb", "No trigger: a permanent Smartgun Link that works only through a Subdermal Grip. Less-than-lethal mode uses a battery shot instead of a bullet: no Critical Injuries or ablation, and below 1 HP leaves them Unconscious at 1 HP."],
                            ["GunMart Overlord Handcannon {pill|BC}", "Poor Exotic Heavy Pistol", "3d6", "8", "1", "1", "Yes", "100eb", "**ROF 1**. +1 to threaten in a Facedown, unless they know it's junk."],
                            ["GunMart Special {pill|BC}", "Poor Exotic Heavy Pistol", "3d6", "8", "2", "1", "Yes", "20eb", "Destroyed beyond repair on a Critical Failure (a 1)."],
                            ["GunMart Smart Special {pill|BC}", "Poor Exotic Heavy Pistol", "3d6", "8", "2", "1", "Yes", "100eb", "Destroyed beyond repair on a 1. Permanent Smartgun Link (Interface Plugs only, no Subdermal Grip); removing it destroys both. Disarmed or yanked away while plugged in: destroyed."],
                            ["Militech Fox Dual Ammo Pistol {pill|BC}", "Exotic Heavy Pistol", "3d6", "10 + 10", "2", "1", "Yes", "1,000eb", "Two 10-round magazines, a different ammo in each (Non-Basic allowed); pick one per shot. Each reloads separately (an Action)."],
                            ["ModFire 10X {pill|BC}", "Exotic Heavy Pistol / SMG / Assault Rifle", "3d6 / 2d6 / 5d6", "8 / 30 / 25", "2 / 1 / 1", "1 / 1 / 2", "Yes / No", "1,000eb", "Converts between Heavy Pistol, SMG and Assault Rifle in 1 minute, no Check, with the parts in its case. Ammo: H Pistol, M Pistol, Rifle. Autofire (3) as SMG, (4) as rifle, plus Suppressive."],
                            ["Militech Perseus {pill|BC}", "Excellent Exotic Very Heavy Pistol", "4d6", "11", "1 / 2", "1", "No", "5,000eb", "**ROF 2** if you fired it in the previous Round."],
                            ["Nomad Rocker {pill|BC}", "Poor Exotic Very Heavy Pistol", "4d6", "8", "1", "1", "No", "100eb", "Fires rocks: free ammo. Repairing it when destroyed takes an hour, no Check."],
                            ["Sanroo Hello Cutie Ultra-K8 Assault Pistol {pill|BC}", "Excellent Exotic Very Heavy Pistol / Heavy SMG", "4d6 / 3d6", "30", "1", "1", "No", "5,000eb", "An Action switches mode; both fire the same 30 VH Pistol rounds at their type's damage. As Heavy SMG: Autofire (3), Suppressive. 2 slots, for attachments that fit both types (no magazines). Carried openly with 3+ pieces of Asia Pop: +2 Wardrobe & Style."],
                            ["Superchrome Sidearm {pill|BC}", "Exotic Very Heavy Pistol", "4d6", "8", "1", "1", "No", "1,000eb", "Takes Non-Basic ammo. +2 Wardrobe & Style carried openly."],
                            ["Tommyknocker {pill|BC}", "Exotic Very Heavy Pistol / Poor Shotgun", "4d6 / 5d6", "8 / 2", "1", "Special", "No", "1,000eb", "Combination: pistol and slug/shell shotgun, separate magazines. Fired one-handed without BODY 10+, it flies 6 m from you in a direction the GM picks. 1 slot, for a scope fitting both. Shotgun-sized: can't be concealed or go in popup cyberware."],
                            ["Westwood {pill|BC}", "Very Heavy Pistol", "4d6", "6", "1", "1", "No", "500eb", "Revolver: no magazine attachments. Choice of 3 barrel lengths (looks only); pull-out screen with old cop movies."],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
                { p: "Mission Kit guns marked Power, Smart or Tech follow [Power, Smart & Tech](#firearm-types). Black Chrome's exotics follow [Black Chrome keywords](#bc-keywords).", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 32–33 and weapon reference sheet; Black Chrome pp. 106, 108, 112–115, 118, 121, 123; Interface RED vol. 2 12 Days of Gunmas pp. 59–63, Night City Weather p. 20; vol. 3 Elflines Online TCG p. 73; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 37–40, 54–55, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 pp. 107, 124",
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
                            ["Arasaka HJKE-11 Yukimura {warn|Mission Kit}", "Exotic SMG (Smart)", "3d6", "30", "1", "1", "Yes", "500eb", "Smart Rebuild. Single shots spend 3 rounds each for 3d6 (fewer left: fires them all for 2d6). Autofire (3), 10 rounds."],
                            ["Arasaka TKI-20 Shingen {warn|Mission Kit}", "Exotic Heavy SMG (Smart)", "3d6", "30", "1", "2", "No", "1,000eb", "Two-handed. Smart Rebuild. Single shots spend 3 rounds each for 3d6 (fewer left: empties it for 2d6). Autofire (4)."],
                            ["Federated Arms Pepper Shaker {pill|BC}", "Exotic SMG", "2d6", "30", "1", "1", "Yes", "500eb", "Autofire (3) and Suppressive only (Autofire Skill): no single shots or Aimed Shots. Autofire spends only **6** bullets. Takes Non-Basic ammo."],
                            ["Militech Mastiff SMG {pill|BC}", "Exotic SMG / Shotgun", "2d6 / 5d6", "30 / 3", "1", "2", "No", "1,000eb", "Two-handed Combination: SMG (M Pistol, Autofire (3), Suppressive) and shotgun (slugs or shells). Separate magazines, each reloaded with its own Action."],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
                { p: "The Sanroo Ultra-K8 (Very Heavy Pistol or Heavy SMG) and the ModFire 10X (Heavy Pistol, SMG or rifle) are in [Named pistols](#named-pistols).", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 31–32 and weapon reference sheet; Black Chrome pp. 105, 113; Interface RED vol. 2 12 Days of Gunmas pp. 59–63; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 40–42, 55–56, Solo of Fortune 2045 p. 116",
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
                            ["Budget Arms Carnage {warn|Mission Kit}", "Poor Shotgun (Power)", "5", "100eb", "Power Rebuild (2 of its 3 slots). Fire it without BODY 10+ and you suffer the Torn Muscle Critical Injury (if you don't have it)."],
                            ["Kang Tao L-69 Zhuo {warn|Mission Kit}", "Exotic Shotgun (Smart)", "32 shells", "1,000eb", "Smart Rebuild. Improved Smart Shotgun Shells only, no slugs. Spends **8** shells per Attack Check for a **4d6** spread; won't fire with fewer than 8 loaded."],
                            ["Rostovi DB-2 Satara {warn|Mission Kit}", "Exotic Shotgun (Tech)", "2", "500eb", "Tech Rebuild. Two barrels, a different ammo in each. Takes Non-Basic ammo."],
                            ["Faisal's Dead or Alive {pill|BC}", "Poor Exotic Shotgun", "4", "500eb", "Fixed Poor Net Launcher with 2 nets (50eb each): ROF 1, Shoulder Arms, slug range table, max 25 m, one net per target. A hit grapples: no Move Action, no two-handed weapons, −2 to physical Actions. Net 15 HP; shots into it hit net and target alike. Escape with `DV13 Contortionist` (the target) or `DV13 Brawling` (anyone)."],
                            ["Georgia Arms Matchmaker {pill|BC}", "Poor Exotic Shotgun", "1", "20eb", "Takes Non-Basic ammo."],
                            ["GunMart Bubba Buster {pill|BC}", "Poor Exotic Shotgun", "4", "50eb", "Takes Non-Basic ammo. Fired 3 times within a minute, the barrel warps and it destroys itself."],
                            ["MetaCorp Hades Multipurpose Assault Shotgun {pill|BC}", "Exotic Shotgun", "16", "5,000eb", "Takes Non-Basic ammo; load up to 5 kinds at once and pick each shot. (Black Chrome's list gives it 1 hand.)"],
                            ["KTech TechHammer {pill|BC}", "Exotic Shotgun / Rocket Launcher", "4 or 2", "1,000eb", "Load 4 Basic slugs or shells (Shoulder Arms) or 2 Smart Rockets, no other rockets (Heavy Weapons, 8d6). Its laser fires Smart Rockets without Targeting Scope cyberware."],
                            ["Midnight Arms Beast Shotgun {pill|BC}", "Exotic Shotgun", "40", "1,000eb", "Takes Non-Basic ammo. Fired without BODY 10+ or a mount: Broken Arm Critical Injury. Reloading takes 2 Actions over 2 Turns."],
                            ["Rostović Ulični Uništitelj {pill|BC}", "Poor Exotic Shotgun", "3 shells", "1,000eb", "Shotgun Shells only (3d6). An Action stuffs scrap metal down all three barrels: the next shell does **4d6** and clears them."],
                        ],
                    },
                },
                { p: "Shotgun-like exotics (flamethrowers, the Aegis, the Air Cannon) are in [Named heavy weapons](#named-heavy); the Militech Crusher pistols, the Tommyknocker and the Mastiff SMG in [Named pistols](#named-pistols) and [Named SMGs](#named-smgs).", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 32–33 and weapon reference sheet; Black Chrome pp. 104–106, 109–111, 117; Interface RED vol. 5 Toggle's Temple pp. 42–43, 56; Solo of Fortune 2045 p. 116",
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
                            ["Arasaka HJSH-18 Masamune {warn|Mission Kit}", "Exotic Assault Rifle (Power)", "5d6", "24", "1", "2", "500eb", "Power Rebuild. Single shots spend 3 rounds each for 5d6 (fewer left: empties it for 4d6). Autofire (4)."],
                            ["Arasaka Prototype Variable Assault Rifle (AVAR) {pill|BC}", "Excellent Exotic Assault Rifle", "5d6", "25", "1", "2", "15,000eb", "Autofire (4), Suppressive. Railgun mode (switch before Initiative, out of combat, or with an Action): no Autofire or Aimed Shots, ignores armour **below SP7** entirely; each shot costs a bullet and a battery charge (8 a pack, reloaded with its own Action). No charge: it's a normal Excellent Exotic rifle. Each of its two conversion parts missing: −5,000eb; parts and base gun are 5,000eb each alone."],
                            ["Pursuit Security Crowd Buster {pill|BC}", "Exotic Assault Rifle", "5d6", "25", "1", "2", "5,000eb", "Autofire (4), Suppressive. Sonic mode (an Action, single shot, battery not bullets): a hit means `DV15 Resist Torture/Drugs` or Damaged Ear; you get Damaged Ear too without ear protection. Comes with Auto Level Dampening Ear Protectors."],
                            ["Sternmeyer M-04 Variable Assault {pill|BC}", "Poor Exotic Assault Rifle / Grenade Launcher", "5d6 / 6d6", "20 / 2", "1", "2", "500eb", "Combination; rifle mode Autofire (4), Suppressive; launcher mode (Heavy Weapons) fires Non-Basic grenades. Separate magazines, each reloaded with its own Action. A jam in either mode locks both until cleared."],
                            ["Superchrome Glam Rifle {pill|BC}", "Exotic Assault Rifle", "5d6", "25", "1", "2", "1,000eb", "Autofire (4), Suppressive. Takes Non-Basic ammo. +2 Wardrobe & Style carried openly."],
                            ["Techtronika Russia BMG-500 {pill|BC}", "Exotic Assault Rifle", "5d6", "500", "1", "2", "1,000eb", "Heavy Weapons for single shots. Autofire (4), Suppressive. BODY 11+ unless mounted; deploying its bipod (an Action) counts as mounted until you move. (Solo of Fortune's Silver Edition is a different gun.)"],
                        ],
                        num: [2, 3, 4, 5],
                    },
                },
                {
                    p: "None are concealable (the SurvivalMaster only when stripped). **Machine Guns** {warn|IR5 SoF} are a new category: each is unique, fires Assault Rifle ammo unless stated and takes attachments as an Assault Rifle. A Nomad can take the Victoria, Midnight Assault HB, MK.27, BMG-500 or Scatter Ratter when first installing a Vehicle Heavy Weapon Mount.",
                    muted: true,
                },
            ],
            source: "Edgerunners Mission Kit p. 32 and weapon reference sheet; Black Chrome pp. 102, 116, 119–120, 122; Interface RED vol. 1 Old Guns Never Die p. 4; vol. 2 12 Days of Gunmas pp. 59–63; vol. 3 Woodchipper's Garage pp. 29–30; vol. 4 Black Chrome+ pp. 11, 14; vol. 5 Toggle's Temple pp. 44–45, 57, Solo of Fortune 2045 pp. 115–119",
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
                            ["Techtronika SPT32 Grad {warn|Mission Kit}", "Excellent Exotic Sniper Rifle (Power)", "5d6", "4", "500eb", "Power Rebuild. Takes Non-Basic ammo. Bolt action: an Action between shots."],
                            ["Tsunami Arms Nekomata {warn|Mission Kit}", "Sniper Rifle (Tech)", "5d6", "4", "1,000eb", "Tech Rebuild (2 of its 3 slots). Charged, it sees outlines through, and fires through, Thin **and Thick** cover."],
                            ["Superchrome Javelin {pill|BC}", "Exotic Sniper Rifle", "5d6", "4", "1,000eb", "Takes Non-Basic ammo. +2 Wardrobe & Style carried openly."],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "All ROF 1, two hands, not concealable.", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 33–34 and weapon reference sheet; Black Chrome p. 120; Interface RED vol. 2 12 Days of Gunmas pp. 61, 63; vol. 4 Black Chrome+ pp. 12, 14; vol. 5 Toggle's Temple pp. 45, 58, Solo of Fortune 2045 pp. 117, 119",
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
                            ["Eagletech Survivalist {pill|BC}", "Exotic Crossbow / Assault Rifle", "500eb", "Combination. Rifle mode: **5d6**, 10 Rifle rounds, single shots only, still fired with Archery. Both modes have a built-in Sniping Scope and take Non-Basic ammo."],
                        ],
                    },
                },
            ],
            source: "Black Chrome p. 103; Interface RED vol. 3 Elflines Online TCG p. 73; vol. 5 Toggle's Temple pp. 45–47, 59",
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
                            ["Towa Manufacturing Type-G∗2 {pill|IR5}", "Standard Grenade Launcher", "6d6", "2", "2", "500eb", "3 slots. Two different loads; pick each shot. No magazine attachments."],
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
                            ["Towa Manufacturing Type-R∗2 {pill|IR5}", "Standard Rocket Launcher", "8d6", "2", "2", "500eb", "3 slots. Two different loads; pick each shot. Two-Action reload. No magazine attachments."],
                            ["Biotechnica Enviro-launcher {pill|IR3}", "Exotic Rocket Launcher", "8d6", "1", "2", "500eb", "Single use. An Action twists the handle and it decomposes within an hour."],
                            ["BudgetArms Triple Treat {pill|IR3}", "Poor Exotic Rocket Launcher", "8d6", "2", "2", "500eb", "Fixed Poor Exotic Grenade Launcher Underbarrel. Fires Non-Basic rockets and grenades. (Its table calls it the Triple Threat.)"],
                            ["Midnight Arms SDF-45 {pill|IR3}", "Exotic Rocket Launcher", "8d6", "4", "2", "1,000eb", "AP rockets, max 400 m. Fires two at once and you don't roll: the GM puts each within 50 m of the target, at least 10 m apart. Only those who can dodge bullets may dodge, `DV15 Evasion`."],
                            ["Militech Archimedes {pill|IR3}", "Excellent Exotic Rocket Launcher", "8d6", "1", "2", "5,000eb", "Fired with **Pilot Air Vehicle**. Smart Rockets only; needs Targeting Scope cyberware. Comes with one Smart Rocket."],
                            ["Towa Pocket Launcher {pill|IR3}", "Poor Exotic Rocket Launcher", "8d6", "1", "2", "500eb", "Telescopes: concealable while unloaded. (Its table lists Smartgun Link and Unique Ammo; the text doesn't.)"],
                            ["GunMart Engage Rocket Launcher {pill|BC}", "Poor Exotic Rocket Launcher", "8d6", "1", "2", "100eb", "Armor-Piercing rockets only; comes with one loaded. On a Critical Failure, or if you try to unload it, the rocket goes off centred on the launcher, destroying it beyond repair."],                            ["Flamethrower (core)", "Exotic Shotgun", "Shell", "4", "2", "500eb", "See [Exotic weapons](#exotic)."],
                            ["Kendachi Dragon Flamethrower {pill|IR2}", "Exotic Shotgun", "Shell", "2", "1", "1,000eb", "One-handed, Heavy Weapons. Incendiary shells only (same price): burning targets take **4** a Turn, doesn't stack. No Critical Injuries, no Aimed Shots."],
                            ["UrbanTech Burst Flamethrower {pill|IR3}", "Exotic Shotgun", "3d6", "4", "2", "1,000eb", "As the core Flamethrower. Alt fire: dump the whole clip as a fireball that explodes like an Incendiary Grenade (Heavy Weapons, Grenade Launcher range table), and you catch Deadly On Fire."],
                            ["Militech Aegis {pill|IR3}", "Poor Exotic Shotgun", "4d6", "8", "2", "1,000eb", "Heavy Weapons. Shotgun Shell mode only, at 4d6. Battery of 8 charges. No Critical Injuries, no ablation; would drop them below 1 HP: Unconscious at 1."],
                            ["Nomad Air Cannon {pill|IR3}", "Exotic Shotgun", "—", "1", "2", "1,000eb", "Shotgun Shell mode, no damage: coats everyone hit. Acid (10eb a shot) lowers all their worn armour by 1 SP. 3 vials of Poison or Biotoxin a shot: they resist as for that ammo."],
                        ],
                        num: [2, 3, 4],
                    },
                },
                { p: "All ROF 1 and not concealable unless noted; Heavy Weapons Skill unless noted. The KTech TechHammer (shotgun or Smart Rocket launcher) is in [Named shotguns](#named-shotguns); the Sternmeyer M-04's grenade launcher in [Named rifles](#named-rifles).", muted: true },
            ],
            source: "Black Chrome p. 107; Interface RED vol. 2 12 Days of Gunmas pp. 59–60, 63; vol. 3 Woodchipper's Garage pp. 26–30; vol. 5 Toggle's Temple pp. 47–48, 59, Solo of Fortune 2045 p. 122",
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
                            ["Arasaka Weeping Reaver Katana {pill|BC}", "Excellent Exotic Very Heavy Melee", "4d6", "1", "2", "No", "5,000eb", "Three chambers for fluid canisters (reloading any of them: an Action). Once a minute, an Action coats the blade in up to three **different** loaded fluids, each lasting 1 minute; the same fluid twice does nothing."],
                            ["Arasaka Fire {pill|BC}", "Weeping Reaver fluid", "—", "—", "—", "—", "100eb", "One coating. Damage through armour sets them alight: **2** to HP at the end of each of their Turns until they spend an Action putting it out. Doesn't stack."],
                            ["Arasaka Acid {pill|BC}", "Weeping Reaver fluid", "—", "—", "—", "—", "100eb", "One coating. Ablates armour by **2** instead of 1."],
                            ["Arasaka Wound Salt {pill|BC}", "Weeping Reaver fluid", "—", "—", "—", "—", "100eb", "One coating. A Foreign Object Critical Injury: the victim rolls again until they get a different one and suffers that too (no Bonus Damage)."],
                            ["Kendachi Mono-Katana {pill|BC}", "Exotic Very Heavy Melee", "4d6", "1", "2", "No", "1,000eb", "With its biometric key, ignores armour **below SP7** entirely (higher SP works normally). Without the key it doesn't vibrate: just an Exotic Very Heavy Melee Weapon."],
                            ["Kendachi Mono-Wakizashi {pill|BC}", "Exotic Heavy Melee", "3d6", "2", "1", "No", "1,000eb", "With its biometric key, ignores armour **below SP7** entirely. Without the key, just an Exotic Heavy Melee Weapon."],
                            ["Solo Wolf and Bot Mono-Katana {pill|BC}", "Poor Exotic Very Heavy Melee", "4d6", "1", "2", "No", "100eb", "A toy replica of a green Mono-Katana: no key, no armour bypass. Telling it from the real thing takes `DV13 Perception` or Weaponstech."],
                            ["Kendachi Mono-Guard {pill|BC}", "Exotic Heavy Melee", "3d6", "2", "1", "Yes", "1,000eb", "A Foreign Object Critical Injury it causes is rerolled until it isn't Foreign Object, and they suffer that instead."],
                            ["Rostović Kleaver {pill|BC}", "Exotic Very Heavy Melee", "4d6 / 5d6", "1", "2", "No", "1,000eb", "BODY 11+ to wield; never one-handed. Charging: an Action and three fresh 50eb battery packs (burned out by it; reload only while uncharged, an Action), then 1 minute (20 Rounds) heating. Charged for exactly 5 minutes: **5d6**, ignores armour **below SP11** entirely, and anyone or anything hit is Mildly On Fire. Let go of it while heating or charged and it melts into whatever it touches: destroyed."],
                            ["White Hornet Tanto {pill|BC}", "Exotic Medium Melee", "2d6", "2", "1", "Yes", "500eb", "Damage that would drop them below 1 HP can leave them Unconscious at 1 HP instead, if you choose."],
                            ["Faisal's Magna Knuckles {pill|BC}", "Exotic Medium Melee", "2d6", "2", "1", "No", "1,000eb", "Hit someone twice in one Turn: `DV15 Cybertech` or the GM picks 2 of their cyberware, dead for 1 minute (cyberlimbs act as dismembered). Each such Check uses a battery charge (8 a pack); flat, it's still a knuckle weapon."],
                            ["Pursuit Security Bouncer {pill|BC}", "Exotic Stun Baton / Microwaver", "2d6 / —", "2 / 1", "1", "No", "500eb", "Worn on the hand. Combination of a Stun Baton and a Microwaver; every swing or pulse uses a battery charge (8 a pack), and when it's flat neither works. On or off: an Action. Hand options under it are blocked (Cyberfingers, Scratchers and Rippers excepted). Can't go in popup cyberware."],
                            ["SlamDance FangFist {pill|BC}", "Excellent Exotic Medium Melee", "2d6 / 4d6", "2 / 1", "1", "Retracted", "1,000eb", "A blade glove. On the Turn you draw it, it's an Excellent Exotic **Very Heavy** Melee Weapon (4d6, ROF 1) for that Turn only. Blade out, that hand can do nothing else; cyberware in the hand is blocked while it's worn. Retracting, or putting it on or off: an Action each."],
                            ["SlamDance Tasmanskiy Klô {pill|BC}", "Excellent Exotic Very Heavy Melee", "4d6", "1", "1", "No", "5,000eb", "Built into a Battleglove: drawn or stowed with no Action; drawn, that hand can do nothing else. **+2** to Interrogation when threatening with it. The glove has 1 Cyberarm option slot (options cost as in a Cyberarm); options in the arm underneath are blocked. On or off: an Action."],
                            ["Zhirafa Rhinocefist {pill|BC}", "Excellent Exotic Very Heavy Melee", "4d6", "1", "1", "No", "1,000eb", "Worn over the arm, connected by Interface Plugs (on or off: an Action). Your Brawling always deals **4d6**. An Action turns it into an Excellent Exotic Very Heavy Melee Weapon (that hand can't hold anything) and back. Options in the arm underneath are blocked. Repairing it when destroyed: `DV13 Weaponstech` or Land Vehicle Tech, 6 hours (fail and restart halfway)."],
                        ],
                        num: [2, 3, 4],
                    },
                },
                { h3: "Thrown weapons {pill|BC}" },
                { p: "Thrown with `DEX + Athletics + 1d10` (or used in melee where allowed). See [Black Chrome keywords](#bc-keywords) for halving SP and the 2 ROF throw.", muted: true },
                {
                    table: {
                        head: ["Weapon", "Type", "Dmg", "ROF", "Conceal", "Cost", "Notes"],
                        rows: [
                            ["Kendachi Mono-Star {pill|BC}", "Exotic Medium Melee", "2d6", "2", "Yes", "500eb", "Halves SP when thrown; a throw counts as half of a 2 ROF attack. Thrown, a Foreign Object Critical Injury also makes them roll until they get a different one and suffer that too."],
                            ["Ranger Combat Boomerang {pill|BC}", "Exotic Heavy Melee", "3d6", "2", "No", "1,000eb", "Can't be used in melee. Halves SP when thrown; a throw counts as half of a 2 ROF attack. With Targeting Scope cyberware it comes back at the start of your next Turn: catch it with a free hand (no Action), or it lands nearby."],
                            ["Everest VentureWare Utility Tomahawk {pill|BC}", "Exotic Heavy Melee", "3d6", "2 / 1", "No", "100eb", "Halves SP when thrown."],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "The thrown weapons are all one-handed. Cyberweapons (Wolvers, Rippers, ChainRipp, Combat Jaw and Tail, Popup weapons) are on [Cyberware](/reference/cyberware). The Street Viper Riding Suit's elbow blades are in [Armour & shields](#armor).", muted: true },
            ],
            source: "Black Chrome pp. 91–101; Interface RED vol. 2 12 Days of Gunmas pp. 59, 63, Night City Weather p. 20; vol. 3 Woodchipper's Garage pp. 29–30, Elflines Online TCG p. 73; vol. 5 12 Days of REDmas pp. 98, 104",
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
                            ["Masetto AirRider {pill|BC}", "7", "—", "100eb", "Kevlar® body armour, a motorcycle suit. Would you suffer Whiplash from a crash, it inflates and you don't: MOVE −5 (min 1) until you deflate it with an Action. Then its 20eb CO2 tank must be replaced before it works again."],
                            ["Shock Armor {pill|BC}", "7", "—", "500eb", "Kevlar® body armour. As the defender in a grapple, an Action shocks the attacker: `DV15 Resist Torture/Drugs` or the grapple ends at once."],
                            ["Street Viper Riding Suit {pill|BC}", "7", "—", "100eb", "Kevlar® body armour with **2 Medium Melee Weapons** (elbow blades), always counted as drawn while you wear it."],
                            ["Corporate Island {pill|BC}", "11", "—", "500eb", "Light Armorjack body armour that looks like Businesswear."],
                            ["The Dirk Combat Jacket {pill|BC}", "11", "—", "500eb", "Light Armorjack body armour that looks like Leisurewear. Hides two standard magazines with no Check."],
                            ["Executive Armor {pill|BC}", "11", "—", "1,000eb", "Light Armorjack body armour that looks like Businesswear. Each day it loses no SP, it repairs 1."],
                            ["Laser Light Street Jacket {pill|BC}", "11", "—", "500eb", "Light Armorjack body armour that looks like Urban Flash. Counts as 1 Light Tattoo toward the +2 Wardrobe & Style for 3. Light shows include flashing red with every pull of a Smartgun-linked trigger."],
                            ["Mimic Clothing Kit {pill|BC}", "11", "—", "100eb", "Plates you fit permanently into a Fashion jacket or top you own: it becomes Light Armorjack body armour that looks like that Fashion. One kit, one piece."],
                            ["Montage Variable Clothing Line {pill|BC}", "11", "—", "500eb", "Light Armorjack (body or head) that looks like Generic Chic or Gang Colors. An Action switches pattern through a paired Agent; comes with one, more 20eb each (a minute to download)."],
                            ["Tactical Smart Armor {pill|BC}", "12", "−2", "1,000eb", "Medium Armorjack, one suit for body **and** head, with built-in Smart Glasses."],
                            ["Lotos Netsuit {pill|BC}", "13", "−2", "5,000eb", "One suit for body **and** head (SP13 each), like a Bodyweight Suit, and can't be worn with one. Gives your Cyberdeck 1 extra Hardware-only slot on the suit (uninstalled when you take it off). Comes with an Excellent Cyberdeck."],
                            ["SkidRow Trench {pill|BC}", "13", "−4", "100eb", "Flak body armour at SP13 instead of 15."],
                            ["Fire Brand Bunker Gear {pill|BC}", "15", "−4", "1,000eb", "Flak, one suit for body **and** head. Immune to fire damage (Incendiary too) and can't be set on fire. Slide down the gas mask, no Action: immune to anything inhaled. Its oxygen tank holds 30 minutes, an hour to refill from the air."],
                            ["MechaMan Motorcycle Helmet {pill|BC}", "15", "−4", "5,000eb", "Flak head armour with built-in Tech-upgraded Smart Glasses holding Chyron and Low Light / Infrared / UV."],
                        ],
                        num: [1],
                    },
                },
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
                { p: "Implanted armour (Subdermal Armor, Skin Weave, Dragoon Plating, Cyberskull) is on [Cyberware](/reference/cyberware). Black Chrome's MechaMan Smart Glove (a Subdermal Grip and an option slot, no SP) and its plain fashion are on [Gear](/reference/gear#fashion).", muted: true },
            ],
            source: "Core Rulebook pp. 96–97, 183, 350–351; FAQ v1.3; Edgerunners Mission Kit p. 12; Black Chrome pp. 9, 28–37; Interface RED vol. 4 Black Chrome+ pp. 12, 14, 12 Days of Gearmas pp. 67–68; vol. 5 Chasing the Rabbit p. 21, 12 Days of REDmas pp. 99, 104, Solo of Fortune 2045 p. 123",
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
        "Edgerunners Mission Kit, rulebook pp. 7–8 (Power, Smart and Tech weapons), 12 (armour vs charged Tech weapons), 26 (buying direct), 30–34 (Rebuilds, Improved Smart Ammunition, weapons); weapon reference sheet (weapon stats). Its cyberweapons are on Cyberware",
        "Black Chrome p. 9 (keywords), pp. 28–37 (Fashion and Armor: the armour), 86–123 (Weapons: explosives, melee, thrown, firearms), 159–168 (Black Chrome Lists, checked against the entries)",
        "Interface RED vol. 1: Old Guns Never Die pp. 2–4 (Red Chrome Cargo has no new gear)",
        "Interface RED vol. 2: Night City Weather p. 20; 12 Days of Gunmas pp. 57–63 (Exotics of 2045's weapons are cyberware: see Cyberware)",
        "Interface RED vol. 3: Woodchipper's Garage pp. 25–30; Elflines Online TCG p. 73; Going Metal p. 105",
        "Interface RED vol. 4: Black Chrome+ pp. 9–14; 12 Days of Gearmas pp. 67–68 (Cyberfists of Fury adds martial arts, no gear)",
        "Interface RED vol. 5: Chasing the Rabbit p. 21; Toggle's Temple pp. 35–60; 12 Days of REDmas pp. 97–104; Solo of Fortune 2045 pp. 105–143",
    ],
};
