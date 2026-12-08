import { KIND_BY_ID, type Vehicle } from '@shared/compendium';
import { itemBlock, itemTable } from './from-compendium';
import type { RefBlock, RefContent } from './types';

/** Core's weapon types, as the compendium has them */
const GENERIC = new Set(["medium-pistol", "heavy-pistol", "very-heavy-pistol", "smg", "heavy-smg", "shotgun", "assault-rifle", "sniper-rifle", "bow", "crossbow", "grenade-launcher", "rocket-launcher"]);
const GENERIC_MELEE = new Set(["light-melee-weapon", "medium-melee-weapon", "heavy-melee-weapon", "very-heavy-melee-weapon"]);

/** Core's priced vehicles. Cabin Cruisers, Yachts and Aerozeps seat people by the room: the data keeps that in the text, so it goes in the Seats cell here */
function coreVehicles(): RefBlock {
    const vehicles = KIND_BY_ID.vehicles.entries as Vehicle[];
    const t = itemTable("vehicles", { filter: (e) => e.sources[0].book === "core" && e.cost != null, columns: ["SDP", "Seats", "Combat speed", "Top speed"], cost: false, text: false });
    const seats = t.head.indexOf("Seats");
    const rows = t.rows.map((r) => {
        const e = vehicles.find((v) => r[0].includes(`/compendium/vehicles/${v.id})`));
        const perRoom = e && /(\d+) seats per room/.exec(e.text);
        return perRoom && r[seats] === "–" ? r.map((c, i) => (i === seats ? `${perRoom[1]} per room` : c)) : r;
    });
    return { table: { ...t, rows } };
}

// Rules every character uses, whatever their role: Core Rulebook with the official FAQ, the Edgerunners Mission Kit's carryovers for Core games, plus optional rules from Interface RED, Tales of the RED and the DLCs (tagged).
export const general: RefContent = {
    eyebrow: "Cyberpunk RED · Everyone",
    blurb: "Making a character and the Lifepath, skill checks, combat turns, guns, blades, armour, wounds, healing, Trauma Team, hazards, vehicles, facedowns and the full skill list, with the official FAQ rulings and the Edgerunners Mission Kit's 2070s carryovers; plus optional rules: martial arts forms, investigations, Flash of Luck, rescues and the Hot Zone.",
    sections: [
        {
            id: "basics",
            title: "Skill checks",
            blocks: [
                {
                    cards: [
                        {
                            title: "Against a DV",
                            blocks: [
                                { p: "`STAT + Skill + 1d10` vs a Difficulty Value set by the GM. You must **beat** it: equal isn't enough." },
                            ],
                        },
                        {
                            title: "Opposed",
                            blocks: [
                                { p: "Attacker's `STAT + Skill + 1d10` vs defender's `STAT + Skill + 1d10`. The defender's total is the DV. **Defender wins ties.**" },
                            ],
                        },
                        {
                            title: "No Skill?",
                            blocks: [
                                { p: "Roll `STAT + 1d10` using the STAT that Skill is linked to. That's all you get." },
                            ],
                        },
                        {
                            title: "LUCK",
                            tone: "ok",
                            blocks: [
                                { p: "**Before** rolling, spend LUCK points from your pool: +1 per point. The pool equals your LUCK STAT and refills at the start of each session." },
                                { p: "{pill|Hope Reborn} Optional: spend it on a flashback instead. [Flash of Luck](#flash-of-luck)", muted: true },
                            ],
                        },
                    ],
                },
                { h3: "Difficulty Values" },
                {
                    table: {
                        head: ["Difficulty", "DV", "Means"],
                        rows: [
                            ["Simple", "9", "Most people can do it without thinking."],
                            ["Everyday", "13", "Most people can do it without special training."],
                            ["Difficult", "15", "Hard without training or natural talent."],
                            ["Professional", "17", "Takes real training; a professional."],
                            ["Heroic", "21", "Best of the best: sports-star level."],
                            ["Incredible", "24", "Among the very best in your profession."],
                            ["Legendary", "29", "People write stories about it."],
                        ],
                        num: [1],
                    },
                },
                {
                    cards: [
                        {
                            title: "Critical Success: natural 10",
                            tone: "ok",
                            blocks: [{ p: "Roll another d10 and add it. A second 10 doesn't crit again." }],
                        },
                        {
                            title: "Critical Failure: natural 1",
                            tone: "threat",
                            blocks: [{ p: "Roll another d10 and subtract it. A second 1 doesn't fumble again. A high Skill Base can still succeed after one." }],
                        },
                        {
                            title: "Complementary Skill",
                            blocks: [
                                { p: "At the GM's call, a good roll with a related Skill (even by someone else) gives **+1** to your next check with this one. Once only; doesn't stack." },
                                { p: "{pill|IR3} Why bother: it counts as the \"new approach\" that lets you retry a failed check; any Skill can feed another (Language (Italian) helping Bribery); one character can set up another (the Nomad gives the Tech +1 on Land Vehicle Tech); Wardrobe & Style or Personal Grooming help most social checks; Business can help a Tactics check against Corp security; Weaponstech can pick where a Melee Weapon stabs.", muted: true },
                            ],
                        },
                        {
                            title: "Taking extra time",
                            blocks: [{ p: "Take **four times** as long as the GM says the task needs: a single **+1**." }],
                        },
                        {
                            title: "Trying again",
                            blocks: [{ p: "After a failure you can't retry until your odds improve: more time, a better tool, or a Complementary Skill check." }],
                        },
                        {
                            title: "Ties",
                            blocks: [
                                {
                                    list: [
                                        "Opposed checks and attacks: defender wins.",
                                        "Against a DV: you need to beat it.",
                                        "Initiative: roll again.",
                                        "Facedown: nothing happens.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Negative modifiers (cumulative)" },
                {
                    table: {
                        head: ["Condition", "Mod"],
                        rows: [
                            ["Night or low light", "−1"],
                            ["Never done this before", "−1"],
                            ["Complex task", "−2"],
                            ["Wrong tools or parts", "−2"],
                            ["Slept badly last night", "−2"],
                            ["Under extreme stress", "−2"],
                            ["Exhausted", "−4"],
                            ["Extremely drunk or sedated", "−4"],
                            ["Doing it secretly", "−4"],
                            ["Obscured by smoke or darkness", "−4"],
                        ],
                        num: [1],
                    },
                },
                { p: "Positive modifiers usually come from gear, cyberware, Role Abilities or drugs.", muted: true },
                { h3: "Which rules apply to which roll" },
                {
                    table: {
                        head: ["Roll", "Crits", "LUCK", "Complementary / extra time", "Modifiers", "Wound penalties", "Critical Injuries"],
                        rows: [
                            ["Skill Check (`STAT + Skill + 1d10`)", "Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
                            ["Initiative", "Yes", "Yes", "No", "Yes", "No", "No"],
                            ["Death Save", "No", "No", "No", "No", "No", "Only those that raise your Death Save penalty"],
                            ["Charismatic Impact, Interface", "Yes", "Yes", "Yes", "Yes", "Yes", "Yes"],
                        ],
                    },
                },
            ],
            source: "Core Rulebook pp. 128–130; roll table from Core FAQ v1.3 p. 2; Complementary Skill tips Interface RED vol. 3 p. 52",
        },
        {
            id: "missionkit",
            title: "Mission Kit rules {warn|Mission Kit}",
            blocks: [
                {
                    p: "The table plays with five things from the Edgerunners Mission Kit, its carryovers for Core games: Neuroports (with quickhacking), the 2070s Role Tweaks, expanded availability, the Humanity update, and its gear. Those are tagged {warn|Mission Kit}. The rest of its rulebook is a cut-down Core for the box set: where it words a rule differently, the **Core rule stays in play** and the box-set version is only noted, tagged {pill|Mission Kit box set}.",
                },
                {
                    callout: "**The campaign is set in the 2070s.** The Mission Kit's Night City (a free city under the Arvin Accord, a privatised NCPD, today's districts, Pacifica and Dogtown) is how it is now: [Night City in the 2070s](/reference/night-city#now). Night City 2045 is background where the Mission Kit is silent.",
                },
                { h3: "In play {warn|Mission Kit}" },
                {
                    table: {
                        head: ["Rule", "What it adds", "More"],
                        rows: [
                            ["Neuroports", "Free at character creation; needed before any non-Medical-grade cyberware.", "[Below](#missionkit), [Cyberware](/reference/cyberware)"],
                            ["Quickhacking", "Hacking cyberware through a Neuroport; Self-ICE; Neuroport Architectures. Quickhack damage never causes Critical Injuries.", "[Netrunner](/reference/netrunner#quickhack)"],
                            ["2070s Role Tweaks", "Reach for Fixers, Execs, Medias, Rockerboys, Lawmen and Nomads; quickhacking for Netrunners.", "[Below](#missionkit)"],
                            ["Expanded availability", "Buy direct from the maker at double the price.", "[Below](#missionkit)"],
                            ["Humanity update", "Humanity Loss **and Gain**, from incidents and from how you lived last month.", "[Humanity](#humanity)"],
                            ["Its gear", "Power, Smart and Tech guns, Rebuilds, Improved Smart Ammunition (a Power gun's crits +5 bonus damage; a charged Tech gun halves SP), its cyberware, Immunoblockers.", "[Ranged](#ranged), [Weapons](/reference/weapons), [Drugs](#drugs)"],
                        ],
                    },
                },
                { h3: "Box set only {pill|Mission Kit box set}" },
                {
                    table: {
                        head: ["Rule", "Box-set version (not in play)", "Core Rulebook (in play)", "More"],
                        rows: [
                            ["Get Up", "\"Replaces a Character's Move Action\": you'd keep your Action.", "An Action.", "[Actions](#actions)"],
                            ["Throwing", "`REF + Athletics + 1d10`, always ROF 1; thrown melee weapons can be Aimed.", "`DEX + Athletics + 1d10` vs the Grenade Launcher DVs (16 / 15 / 15, the same numbers).", "[Grenades](#explosives)"],
                            ["Grapple throw", "Called **Slam**.", "Called Throw; same effect.", "[Melee](#melee)"],
                            ["Missed explosive", "Lands in another square within range, GM's choice.", "Lands within the 10 × 10 m area around the target.", "[Grenades](#explosives)"],
                            ["Shotgun shells", "Targets behind cover aren't hit, but the cover takes the damage.", "Every target you can see within 6 m in front of you.", "[Ranged](#ranged)"],
                            ["Leaning out of cover", "Exposed for the whole Attack Action; anyone Holding an Action against you shoots first.", "Not covered.", "[Cover](#armor)"],
                            ["Ambush", "A free Stealth Round: one ROF 1 attack each, melee auto-hits, the GM may allow an outright kill of a minor target.", "Ambushers Hold and fire together, then Initiative; a silent kill needs 0 HP and a failed Death Save (FAQ).", "[Combat time](#turn)"],
                            ["Seriously Wounded", "At or below half HP.", "Below half HP (round up).", "[Wounds](#wounds)"],
                            ["Mortally Wounded", "At 0 HP, and HP go no lower; any further damage is a Critical Injury.", "Below 1 HP; every melee or ranged hit is a Critical Injury and +1 to the Death Save penalty.", "[Wounds](#wounds)"],
                            ["Critical Injury tables", "`1d6`, six injuries each.", "`2d6`, eleven each.", "[Wounds](#wounds)"],
                            ["Quick Fix", "Lasts until sunrise the next day.", "Lasts the rest of the day.", "[Healing](#healing)"],
                            ["Facedown", "`COOL + 1d10` (the box set has no Reputation).", "`COOL + Reputation + 1d10`.", "[Facedowns](#social)"],
                        ],
                    },
                },
                { h3: "Playing in the 2070s" },
                {
                    cards: [
                        {
                            title: "Neuroports",
                            blocks: [
                                { p: "At character creation anyone can take a **Neuroport free**: no cost, no Humanity Loss, no lower maximum Humanity. You need one before you can install any non-Medical-grade cyberware (older cyberware has been retrofitted to need it). It bundles a Neural Link with 5 Neuralware option slots, holophone, Biomonitor, Virtu, HUD, two Shard Slots and a Personal Link (Interface Plug). Bought later: 1,000eb, Hospital install, 7 (2d6) Humanity Loss. No Neuroport, no quickhacking you. [Cyberware](/reference/cyberware)" },
                            ],
                        },
                        {
                            title: "Expanded availability",
                            blocks: [
                                { p: "Need something you can't reach? Buy it straight from a manufacturer or licensed dealer at **double the price**, unless it's custom-made, one of a kind, or the GM says no. Nobody, Fixers and Execs included, will buy it off you at that price." },
                            ],
                        },
                        {
                            title: "Humanity update",
                            blocks: [
                                { p: "Humanity Loss and Gain from incidents and monthly living conditions update and expand the Core's trauma rules. [Humanity](#humanity)" },
                            ],
                        },
                        {
                            title: "Everything in the box",
                            tone: "note",
                            blocks: [
                                { p: "Its weapons, Rebuilds, cyberware and drugs are fair game in any year: [Weapons](/reference/weapons), [Cyberware](/reference/cyberware), [Immunoblockers](#drugs)." },
                            ],
                        },
                    ],
                },
                { h3: "2070s Role Tweaks" },
                {
                    table: {
                        head: ["Role", "From", "Gains"],
                        rows: [
                            ["Fixer", "Operator 1 / 4 / 7 / 9", "Source Expensive / Very Expensive / Luxury / Super Luxury items piece by piece, even when otherwise unavailable."],
                            ["Exec, Media, Rockerboy", "Rank 4", "Source Expensive items piece by piece, even when otherwise unavailable."],
                            ["Lawman", "Rank 4", "Source Expensive job-related items (weapons, armour, other gear as the GM decides) the same way."],
                            ["Nomad", "Moto 1", "Source any Vehicle or Vehicle Upgrade the same way."],
                            ["Netrunner", "Interface 1–4", "Quickhacking; Scanner becomes a NET Action; Interface 3 skips a Neuroport's firewall. [Quickhacking](/reference/netrunner#quickhack)"],
                            ["Solo, Tech, Medtech", "—", "No tweak."],
                        ],
                    },
                },
                { p: "Core: only a Fixer's Operator Reach sources items that are otherwise unavailable (Expensive at Rank 3, Very Expensive at 7, Luxury at 9, Super Luxury at 10). Each role page has its tweak.", muted: true },
                { p: "The Mission Kit's lifepath is a shorter, role-free version of the Core's (origin, personality, style, values, family, childhood, crisis, life goal, friends, enemies, a tragic love affair). It changes nothing in play.", muted: true },
            ],
            source: "Edgerunners Mission Kit pp. 6–15 (box-set combat, wounds, facedowns), 19–24 (lifepath), 25–26 (the 2070s: Neuroports, Role Tweaks, expanded availability), 35–36 (Neuroport); Core Rulebook pp. 160–161 (Operator Reach)",
        },
        {
            id: "creation",
            title: "Making a character",
            blocks: [
                { p: "Three ways to build one. Whichever you pick: choose a Role and set its Role Ability to **4**, run the general [Lifepath](#lifepath) **and** your Role's lifepath (on its role page), and take your Cultural Origin language as a Skill at **4**. {warn|Mission Kit} A [Neuroport](#missionkit) is free at creation." },
                {
                    cards: [
                        {
                            title: "Streetrat {pill|templates}",
                            blocks: [
                                { p: "Fastest. Roll `1d10` on your Role's STAT template and take that whole row as written (no swapping). Take the Role's fixed Skill package, weapons and armour, outfit and cyberware. Plus **500eb** to spend or keep." },
                            ],
                        },
                        {
                            title: "Edgerunner {pill|fast and dirty}",
                            blocks: [
                                { p: "Roll `1d10` separately for **each STAT** on your Role's template, taking that column's value. Buy Skills with **86 points** (below). Weapons and armour, outfit and cyberware as Streetrat, plus **500eb**." },
                            ],
                        },
                        {
                            title: "Complete Package {pill|calculated}",
                            blocks: [
                                { p: "Buy STATs with **62 points** (none above 8 or below 2). Buy Skills with **86 points** (below). Buy all weapons, armour, gear and cyberware with **2,550eb**, plus **800eb only for fashion and fashionware** (whatever of the 800eb is unspent is lost)." },
                            ],
                        },
                        {
                            title: "Role Ability 4",
                            tone: "note",
                            blocks: [
                                { p: "Treat it as gaining a Rank four separate times: a Medtech gets 4 Specialty points, and so on. (Core FAQ v1.3)" },
                            ],
                        },
                    ],
                },
                { p: "Each role page has its STAT template, Skill package, weapons, armour and cyberware for Streetrat and Edgerunner: [Rockerboy](/reference/rockerboy), [Solo](/reference/solo), [Netrunner](/reference/netrunner), [Tech](/reference/tech), [Medtech](/reference/medtech), [Media](/reference/media), [Exec](/reference/exec), [Lawman](/reference/lawman), [Fixer](/reference/fixer), [Nomad](/reference/nomad). Outfits: [Starting outfit](/reference/gear#outfit). Lifestyle and housing: [Each month](/reference/living#month).", muted: true },
                { h3: "Steps" },
                {
                    table: {
                        head: ["", "Streetrat / Edgerunner", "Complete Package"],
                        rows: [
                            ["1", "Role (Ability 4)", "Role (Ability 4)"],
                            ["2", "Lifepath: general + Role", "Lifepath: general + Role"],
                            ["3", "STATs from the template", "Buy STATs: 62 points, each 2–8"],
                            ["4", "Derived STATs", "Derived STATs"],
                            ["5", "Skills: the package (Streetrat) or 86 points (Edgerunner)", "Buy Skills: 86 points"],
                            ["6", "Weapons & armour package", "Buy everything: 2,550eb + 800eb fashion"],
                            ["7", "Outfit, + 500eb", "—"],
                            ["8", "Cyberware package", "—"],
                        ],
                        num: [0],
                    },
                },
                { h3: "The ten STATs" },
                {
                    table: {
                        head: ["Group", "STAT", "Covers"],
                        rows: [
                            ["Mental", "INT", "Brightness, cleverness, awareness, perception, learning."],
                            ["Mental", "WILL", "Determination, courage, facing danger and stress, enduring hardship. Feeds HP."],
                            ["Mental", "COOL", "Impressing and influencing people; charisma; social dealings."],
                            ["Mental", "EMP", "Relating to and caring for others. Sets Humanity."],
                            ["Combat", "TECH", "Knack with tools and instruments."],
                            ["Combat", "REF", "Response time and coordination; hitting with ranged weapons."],
                            ["Fortune", "LUCK", "Points spent to boost rolls; the pool refills each session."],
                            ["Physical", "BODY", "Size, toughness, staying alive and conscious. Feeds HP."],
                            ["Physical", "DEX", "Balance, leaping, athletics; hitting in melee; dodging."],
                            ["Physical", "MOVE", "Running, leaping and swimming speed."],
                        ],
                    },
                },
                { p: "STATs usually run 1–8 but can go higher. On the sheet: INT REF DEX TECH COOL / WILL LUCK MOVE BODY EMP.", muted: true },
                {
                    table: {
                        head: ["Character", "STAT points (Complete Package)"],
                        rows: [
                            ["Minor Supporting Character", "50"],
                            ["**Starting Character**", "**62**"],
                            ["Major Supporting Character", "70"],
                            ["Minor Hero", "75"],
                            ["Major Hero", "80"],
                        ],
                        num: [1],
                    },
                },
                { p: "62 points is about 6 per STAT with a couple left over. Players start at 62.", muted: true },
                { h3: "Derived STATs" },
                {
                    list: [
                        "**HP** = 10 + 5 × (BODY and WILL averaged, round up).",
                        "**Seriously Wounded** threshold = half HP, round up.",
                        "**Death Save** = BODY.",
                        "**Humanity** = EMP × 10. See [Humanity](#humanity).",
                    ],
                },
                {
                    table: {
                        head: ["HP: WILL \\ BODY", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13", "14", "15"],
                        rows: [
                            ["2", "20", "25", "25", "30", "30", "35", "35", "40", "40", "45", "45", "50", "50", "55"],
                            ["3", "25", "25", "30", "30", "35", "35", "40", "40", "45", "45", "50", "50", "55", "55"],
                            ["4", "25", "30", "30", "35", "35", "40", "40", "45", "45", "50", "50", "55", "55", "60"],
                            ["5", "30", "30", "35", "35", "40", "40", "45", "45", "50", "50", "55", "55", "60", "60"],
                            ["6", "30", "35", "35", "40", "40", "45", "45", "50", "50", "55", "55", "60", "60", "65"],
                            ["7", "35", "35", "40", "40", "45", "45", "50", "50", "55", "55", "60", "60", "65", "65"],
                            ["8", "35", "40", "40", "45", "45", "50", "50", "55", "55", "60", "60", "65", "65", "70"],
                            ["9", "40", "40", "45", "45", "50", "50", "55", "55", "60", "60", "65", "65", "70", "70"],
                            ["10", "40", "45", "45", "50", "50", "55", "55", "60", "60", "65", "65", "70", "70", "75"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
                    },
                },
                { h3: "Skills" },
                {
                    cards: [
                        {
                            title: "Basic Skills",
                            blocks: [
                                { p: "Everyone has these at **2 or more**: Athletics, Brawling, Concentration, Conversation, Education, Evasion, First Aid, Human Perception, Language (Streetslang), Local Expert (your home), Perception, Persuasion, Stealth. [Skill list](#skills)" },
                            ],
                        },
                        {
                            title: "Edgerunner: 86 points",
                            blocks: [
                                { p: "Only your Role's 20 Skills (the 13 Basic Skills plus the 7 on its Streetrat list). Each between **2 and 6**; {warn|x2} Skills cost 2 per level. The free cultural Language 4 is on top. About 4 per Skill with 6 left over." },
                            ],
                        },
                        {
                            title: "Complete Package: 86 points",
                            blocks: [
                                { p: "Any Skills you like. The 13 Basic Skills at **2 or more**, none above **6**; {warn|x2} Skills cost double. The free cultural Language 4 is on top." },
                            ],
                        },
                    ],
                },
                { h3: "Money and cyberware at creation" },
                {
                    list: [
                        "Complete Package: **2,550eb** for weapons, armour, gear and cyberware; you keep what you don't spend. Anything you can afford is allowed.",
                        "Players **can't pool** starting money, and the book advises GMs not to hand out extra (Luxury items at creation can break the game).",
                        "Cyberware installation is **free** at creation, and its Humanity Loss is the fixed number, not rolled.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "Selling out for chrome",
                            tone: "threat",
                            blocks: [
                                { p: "GM's call, and only if everyone at the table does it. Sign on with an employer at creation for **1,500eb of cyberware plus a free Neural Link**. Employers: the covert military (Cybergrunts in proxy wars), an organized crime family (nobody quits the Mob), or a Corporation (non-Execs work under any Exec at the table; you get the suicidal jobs)." },
                                { p: "You serve indefinitely, and the GM picks one or more hidden holds on you without having to say which: **Hostages** (someone you love), **Blackmail** (real or fabricated), **Sabotaged cybernetics** (glitches that stop your heart or bring blinding headaches), **Monitored** (hidden trackers and sensors), **Command Kill** (a code word makes you kill whoever they name), **Company Safeguard** (harming the employer brings escalating pain, then cardiac arrest), **Remote Detonator** (an explosive hidden in your body)." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 29, 40–42 (methods), 72–73, 78–79 (STATs, HP), 85–90 (Skills), 95, 104–105 (money, outfit), 110–111, 118–119 (cyberware at creation, selling out); Role Ability 4 Core FAQ v1.3; Neuroport Edgerunners Mission Kit p. 26",
        },
        {
            id: "lifepath",
            title: "Lifepath",
            blocks: [
                { p: "Roll each table (`1d10`) or choose; change anything that doesn't fit. Run this general Lifepath, then your Role's lifepath on its role page. The Mission Kit has a shorter, role-free version: [Mission Kit rules](#missionkit)." },
                { h3: "Cultural origins" },
                { p: "Pick one language from your region (or another real language spoken there): you start with it at **Language 4**. Everyone also speaks Streetslang." },
                {
                    table: {
                        head: ["1d10", "Region", "Languages"],
                        rows: [
                            ["1", "North American", "Chinese, Cree, Creole, English, French, Navajo, Spanish"],
                            ["2", "South/Central American", "Creole, English, German, Guarani, Mayan, Portuguese, Quechua, Spanish"],
                            ["3", "Western European", "Dutch, English, French, German, Italian, Norwegian, Portuguese, Spanish"],
                            ["4", "Eastern European", "English, Finnish, Polish, Romanian, Russian, Ukrainian"],
                            ["5", "Middle Eastern/North African", "Arabic, Berber, English, Farsi, French, Hebrew, Turkish"],
                            ["6", "Sub-Saharan African", "Arabic, English, French, Hausa, Lingala, Oromo, Portuguese, Swahili, Twi, Yoruba"],
                            ["7", "South Asian", "Bengali, Dari, English, Hindi, Nepali, Sinhalese, Tamil, Urdu"],
                            ["8", "South East Asian", "Arabic, Burmese, English, Filipino, Hindi, Indonesian, Khmer, Malayan, Vietnamese"],
                            ["9", "East Asian", "Cantonese Chinese, English, Japanese, Korean, Mandarin Chinese, Mongolian"],
                            ["10", "Oceania/Pacific Islander", "English, French, Hawaiian, Maori, Pama-Nyungan, Tahitian"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Personality" },
                {
                    table: {
                        head: ["1d10", "You are"],
                        rows: [
                            ["1", "Shy and secretive"],
                            ["2", "Rebellious, antisocial and violent"],
                            ["3", "Arrogant, proud and aloof"],
                            ["4", "Moody, rash and headstrong"],
                            ["5", "Picky, fussy and nervous"],
                            ["6", "Stable and serious"],
                            ["7", "Silly and fluff-headed"],
                            ["8", "Sneaky and deceptive"],
                            ["9", "Intellectual and detached"],
                            ["10", "Friendly and outgoing"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Dress and personal style" },
                {
                    table: {
                        head: ["1d10", "Clothing style", "Hairstyle", "Affectation you're never without"],
                        rows: [
                            ["1", "Generic Chic (standard, colourful, modular)", "Mohawk", "Tattoos"],
                            ["2", "Leisurewear (comfort, agility, athleticism)", "Long and ratty", "Mirrorshades"],
                            ["3", "Urban Flash (flashy, technological, streetwear)", "Short and spiked", "Ritual scars"],
                            ["4", "Businesswear (leadership, presence, authority)", "Wild and all over", "Spiked gloves"],
                            ["5", "High Fashion (exclusive, designer, couture)", "Bald", "Nose rings"],
                            ["6", "Bohemian (folksy, retro, free-spirited)", "Striped", "Tongue or other piercings"],
                            ["7", "Bag Lady Chic (homeless, ragged, vagrant)", "Wild colours", "Strange fingernail implants"],
                            ["8", "Gang Colors (dangerous, violent, rebellious)", "Neat and short", "Spiked boots or heels"],
                            ["9", "Nomad Leathers (western, rugged, tribal)", "Short and curly", "Fingerless gloves"],
                            ["10", "Asia Pop (bright, costume-like, youthful)", "Long and straight", "Strange contacts"],
                        ],
                        num: [0],
                    },
                },
                { p: "Roll each column separately. Clothing style is the look you favour, not specific items: [Fashion](/reference/living#fashion).", muted: true },
                { h3: "Motivations and relationships" },
                {
                    table: {
                        head: ["1d10", "What do you value most?", "How do you feel about most people?", "Most valued person", "Most valued possession"],
                        rows: [
                            ["1", "Money", "I stay neutral", "A parent", "A weapon"],
                            ["2", "Honor", "I stay neutral", "A brother or sister", "A tool"],
                            ["3", "Your word", "I like almost everyone", "A lover", "A piece of clothing"],
                            ["4", "Honesty", "I hate almost everyone", "A friend", "A photograph"],
                            ["5", "Knowledge", "People are tools: use them, then discard them", "Yourself", "A book or diary"],
                            ["6", "Vengeance", "Every person is a valuable individual", "A pet", "A recording"],
                            ["7", "Love", "People are obstacles to destroy if they cross me", "A teacher or mentor", "A musical instrument"],
                            ["8", "Power", "People are untrustworthy; depend on no one", "A public figure", "A piece of jewelry"],
                            ["9", "Family", "Wipe 'em all out and let the cockroaches take over", "A personal hero", "A toy"],
                            ["10", "Friendship", "People are wonderful!", "No one", "A letter"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Original family background" },
                {
                    table: {
                        head: ["1d10", "Background", "What it was like"],
                        rows: [
                            ["1", "Corporate Execs", "Wealthy and powerful: servants, luxury homes, private security, a big-name private school."],
                            ["2", "Corporate Managers", "Well-to-do: large homes, safe neighbourhoods, nice cars, the odd servant; private and corporate schooling."],
                            ["3", "Corporate Technicians", "Middle-middle class: conapts or Beaverville suburbs, corporate technical schools."],
                            ["4", "Nomad Pack", "Trailers, vehicles and road kombis; driving and fighting young; family always there; fresh food; mostly home-schooled."],
                            ["5", "Ganger \"Family\"", "A savage, violent home wherever the gang took over; hungry, cold, scared; parents unknown; the gang taught you to fight, kill and steal."],
                            ["6", "Combat Zoners", "A fortified, decaying building in the Zone; sometimes hungry, but usually a bed and a meal; home-schooled."],
                            ["7", "Urban Homeless", "Cars, dumpsters, abandoned shipping modules; hungry, cold and scared unless you were tough enough to fight for scraps."],
                            ["8", "Megastructure Warren Rats", "A tiny conapt in a post-War megastructure; kibble and scop; maybe a school set up by residents or a Corp."],
                            ["9", "Reclaimers", "Off the road into a ghost town to rebuild it: a dangerous pioneer life, simple food, a safe bed; home-schooled when possible."],
                            ["10", "Edgerunners", "Home changed with your parents' current job: a luxury apartment, a conapt, or a dumpster on the run."],
                        ],
                        num: [0],
                    },
                },
                { h3: "Childhood environment" },
                {
                    table: {
                        head: ["1d10", "You grew up"],
                        rows: [
                            ["1", "On The Street, with no adult supervision"],
                            ["2", "In a safe Corp Zone walled off from the City"],
                            ["3", "In a Nomad pack moving from place to place"],
                            ["4", "In a Nomad pack with roots in transport (ships, planes, caravans)"],
                            ["5", "In a decaying, once-upscale neighbourhood holding off boosters"],
                            ["6", "In the heart of the Combat Zone, in a wrecked building or squat"],
                            ["7", "In a huge megastructure controlled by a Corp or the City"],
                            ["8", "In the ruins of a deserted town or city taken over by Reclaimers"],
                            ["9", "In a Drift Nation (a floating offshore city)"],
                            ["10", "In a Corporate luxury \"starscraper\""],
                        ],
                        num: [0],
                    },
                },
                { h3: "Family crisis" },
                {
                    table: {
                        head: ["1d10", "Your family"],
                        rows: [
                            ["1", "Lost everything through betrayal"],
                            ["2", "Lost everything through bad management"],
                            ["3", "Was exiled or driven from its home, nation or Corporation"],
                            ["4", "Was imprisoned, and you alone escaped"],
                            ["5", "Vanished; you're the only one left"],
                            ["6", "Was killed; you were the only survivor"],
                            ["7", "Is caught up in a long-term conspiracy, organization or association (a crime family, a revolutionary group)"],
                            ["8", "Was scattered to the winds by misfortune"],
                            ["9", "Is cursed with a generations-long hereditary feud"],
                            ["10", "Left you a family debt you must honour before you can move on"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Friends" },
                { p: "Roll `1d10 − 7` (minimum 0) for how many. For each, roll `1d10`:" },
                {
                    table: {
                        head: ["1d10", "Friend"],
                        rows: [
                            ["1", "Like an older sibling"],
                            ["2", "Like a younger sibling"],
                            ["3", "A teacher or mentor"],
                            ["4", "A partner or coworker"],
                            ["5", "A former lover"],
                            ["6", "An old enemy"],
                            ["7", "Like a parent"],
                            ["8", "An old childhood friend"],
                            ["9", "Someone you know from The Street"],
                            ["10", "Someone with a common interest or goal"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Enemies" },
                { p: "Roll `1d10 − 7` (minimum 0) for how many. For each, decide who wronged whom, roll once per column, then roll what happens when you meet." },
                {
                    table: {
                        head: ["1d10", "Enemy", "What caused it", "What can they throw at you?"],
                        rows: [
                            ["1", "Ex-friend", "Caused the other to lose face or status", "Just themselves, and even they won't go out of their way"],
                            ["2", "Ex-lover", "Caused the loss of a lover, friend or relative", "Just themselves"],
                            ["3", "Estranged relative", "Caused a major public humiliation", "Themselves and a close friend"],
                            ["4", "Childhood enemy", "Accused the other of cowardice or another major flaw", "Themselves and a few (`1d6/2`) friends"],
                            ["5", "Person working for you", "Deserted or betrayed the other", "Themselves and a few (`1d10/2`) friends"],
                            ["6", "Person you work for", "Turned down the other's job offer or romantic advances", "An entire gang (at least `1d10 + 5` people)"],
                            ["7", "Partner or coworker", "You just don't like each other", "The local cops or other Lawmen"],
                            ["8", "Corporate exec", "Romantic rivals", "A powerful gang lord or small Corporation"],
                            ["9", "Government official", "Business rivals", "A powerful Corporation"],
                            ["10", "Boosterganger", "One set the other up for a crime they didn't commit", "An entire city, government or agency"],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["1d10", "Sweet revenge: when you meet, the offended party will…"],
                        rows: [
                            ["1–2", "Avoid the scum"],
                            ["3–4", "Fly into a murderous rage and try to rip their face off"],
                            ["5–6", "Backstab them indirectly"],
                            ["7–8", "Verbally attack them"],
                            ["9", "Set them up for a crime or transgression they didn't commit"],
                            ["10", "Set out to murder or maim them"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Tragic love affairs" },
                { p: "Roll `1d10 − 7` (minimum 0) for how many. For each, roll how it ended:" },
                {
                    table: {
                        head: ["1d10", "It ended because"],
                        rows: [
                            ["1", "Your lover died in an accident"],
                            ["2", "Your lover mysteriously vanished"],
                            ["3", "It just didn't work out"],
                            ["4", "A personal goal or vendetta came between you"],
                            ["5", "Your lover was kidnapped"],
                            ["6", "Your lover went insane or cyberpsycho"],
                            ["7", "Your lover committed suicide"],
                            ["8", "Your lover was killed in a fight"],
                            ["9", "A rival cut you out of the action"],
                            ["10", "Your lover is imprisoned or exiled"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Life goals" },
                {
                    table: {
                        head: ["1d10", "You want to"],
                        rows: [
                            ["1", "Get rid of a bad reputation"],
                            ["2", "Gain power and control"],
                            ["3", "Get off The Street, no matter what"],
                            ["4", "Cause pain and suffering to anyone who crosses you"],
                            ["5", "Live down your past and try to forget it"],
                            ["6", "Hunt down those responsible for your miserable life and make them pay"],
                            ["7", "Get what's rightfully yours"],
                            ["8", "Save, if possible, anyone else from your background (a lover, family)"],
                            ["9", "Gain fame and recognition"],
                            ["10", "Become feared and respected"],
                        ],
                        num: [0],
                    },
                },
            ],
            source: "Core Rulebook pp. 44–53",
        },
        {
            id: "turn",
            title: "Combat time",
            blocks: [
                {
                    cards: [
                        {
                            title: "Initiative",
                            blocks: [
                                { p: "Everyone rolls `REF + 1d10`. Act highest to lowest; ties roll again. When the queue ends, a new Round starts from the top in the same order. A Turn and a Round are both about **3 seconds**." },
                            ],
                        },
                        {
                            title: "Your Turn",
                            blocks: [
                                { p: "**1 Move Action + 1 Action.** See [Actions](#actions)." },
                            ],
                        },
                        {
                            title: "Move Action",
                            blocks: [
                                { p: "Move **MOVE × 2** m/yds, or **MOVE** squares on a grid (1 square = 2 m, diagonals fine, you can't stop between squares). Prone: you can't move until you Get Up." },
                            ],
                        },
                        {
                            title: "Splitting",
                            blocks: [
                                { p: "You can take your Action in the middle of your move and keep moving. A 2 ROF attack can be split too: move, shoot, move, shoot, move, even one shot from each of two 2 ROF weapons." },
                            ],
                        },
                    ],
                },
                { h3: "Limits" },
                {
                    list: [
                        "Never more than **two Attack Checks** in one Action, however many weapons you hold.",
                        "You can't attack with two 1 ROF weapons in the same Action, even dual wielding.",
                        "Swimming, climbing and running jumps cost **2 m of movement per 1 m** (2 squares per square). A standing jump clears half a running one.",
                        "Reach is 2 m: anything further needs a longer weapon or a ranged attack.",
                    ],
                },
                { p: "Outside combat, movement is narrative (walking about 4 kph / 2.5 mph, running faster) or compared MOVE against MOVE for a sustained race; MOVE × 2 m per Move Action is for combat. You can interact with anything you can see, but touch only within reach. Metres and yards are interchangeable.", muted: true },
                { h3: "Holding" },
                {
                    p: "There's no delay rule; use the **Hold Action** Action. Name the Action, its target, and the trigger (an event or an Initiative number). When it comes, do it or let it go. You can't change the trigger, can't hold across Rounds, and Move Actions and NET Actions can't be held.",
                },
                {
                    callout: "Starting a vehicle puts the driver straight to the **top** of the Initiative Queue. See [Vehicles](#vehicles).",
                },
                { h3: "Ambushes and surprise" },
                {
                    cards: [
                        {
                            title: "Springing an ambush",
                            blocks: [
                                { p: "Everyone about to be ambushed rolls a contested `INT + Perception + 1d10` vs `DEX + Stealth + 1d10` against **every** ambusher. If even one of them wins, they raise the alarm and combat starts. If every ambusher wins, the ambushers can all Hold Actions and fire together; then roll Initiative." },
                            ],
                        },
                        {
                            title: "Unseen attackers",
                            tone: "ok",
                            blocks: [
                                { p: "You can't dodge what you don't sense. Ambushers can still miss, but Extra Time and a Complementary Skill help line up an Aimed Shot. Melee on someone who doesn't know you're there can be a head Aimed Shot with no roll." },
                            ],
                        },
                        {
                            title: "Silent kills",
                            tone: "threat",
                            blocks: [
                                { p: "A perfect ambush with a silent weapon (bow, crossbow, dart gun, thrown or held melee weapon) that takes the victim to 0 HP, after which they must also fail their Death Save straight away." },
                            ],
                        },
                        {
                            title: "Defenses in the queue",
                            blocks: [
                                { p: "Controlled by a Demon: the Demon's Initiative. Controlled by a person: theirs. Uncontrolled: they join the queue when their trigger goes off and stay there if they repeat; if a defense starts the fight, it goes first." },
                            ],
                        },
                        {
                            title: "Stealth Round {pill|Mission Kit box set}",
                            tone: "note",
                            blocks: [
                                { p: "Not in play; the Core cards above are. The box set gives winning ambushers a free Stealth Round: one ROF 1 attack each, melee, Brawling and grabs on the unaware hit automatically, the GM may allow an outright kill of a minor target, and they can keep sneaking if no alarm went up.", muted: true },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 126–127, 168–169; ambushes and defenses Core FAQ v1.3 pp. 3–4",        },
        {
            id: "actions",
            title: "Actions",
            blocks: [
                {
                    table: {
                        head: ["Action", "Roll", "What it does"],
                        rows: [
                            ["Attack (ranged)", "`REF + weapon Skill + 1d10` vs range DV or dodge", "Shoot. See [Ranged](#ranged), [Autofire](#autofire), [Explosives](#explosives)."],
                            ["Attack (melee)", "`DEX + Melee Weapon / Brawling / Martial Arts + 1d10` vs `DEX + Evasion + 1d10`", "Hit someone within 2 m. See [Melee](#melee)."],
                            ["Aimed Shot", "Attack at −8", "One shot or swing only (max 1 ROF), whole Action: head, held item or leg. See [Ranged](#ranged)."],
                            ["Grab", "`DEX + Brawling + 1d10`, both sides", "Grapple someone, snatch one item from their hands, or break a grapple. Needs a free hand."],
                            ["Choke", "`none`", "Attacker in a grapple only: your BODY straight to their HP."],
                            ["Throw", "`none` / `DEX + Athletics + 1d10`", "Throw your grappled target to the ground (BODY to HP, Prone), or throw an object as a ranged attack. {pill|Mission Kit box set} calls the grapple throw Slam and throws with REF."],
                            ["Human Shield", "`none`", "Attacker in a grapple: use them as cover. See [Armour & cover](#armor)."],
                            ["Equip / Drop Shield", "`none`", "Each takes an Action."],
                            ["Reload", "`none`", "Fully reload with one ammo type. Never needed for bows and crossbows."],
                            ["Run", "`none`", "A second Move Action, only after you've taken your first this Turn. Not while driving."],
                            ["Get Up", "`none`", "Stand from Prone. Needed before you can move. {pill|Mission Kit box set} uses your Move Action instead."],
                            ["Stabilize", "`TECH + First Aid or Paramedic + 1d10` vs DV 10/13/15", "Start natural healing, or pull someone out of Mortally Wounded. See [Healing](#healing)."],
                            ["Use a Skill", "`STAT + Skill + 1d10`", "A quick task (3 s). Longer tasks take an Action every Turn; roll once the time is paid."],
                            ["Use an Object", "`none`", "Open a door, swap weapons, pick something up, press a detonator: anything quick that needs no Skill."],
                            ["Get into a Vehicle", "`none`", "Must be unlocked or you have the key. Getting **out** is just movement."],
                            ["Start a Vehicle", "`none`", "Needs the key. Driver jumps to the top of Initiative; the vehicle's MOVE becomes yours. Stopping is also an Action. With Interface Plugs, plugging in or out is part of it."],
                            ["Vehicle Maneuver", "`REF + Control Skill + 1d10` vs DV", "Uses your Action **and** Move Action. Fail = lose control. See [Vehicles](#vehicles)."],
                            ["Use NET Actions", "See the Netrunner page", "Netrunners only: all your NET Actions instead of another Action."],
                            ["Hold Action", "`none`", "Wait for a trigger; see [Combat time](#turn)."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Free (no Action)",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "Drawing an easily reached weapon into a free hand",
                                        "Dropping a held weapon (not a shield)",
                                        "Getting out of a vehicle",
                                        "Letting go of a grapple you started",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Costs an Action",
                            tone: "threat",
                            blocks: [
                                {
                                    list: [
                                        "Stowing a held weapon on your person",
                                        "Equipping or dropping a shield (or a corpse shield)",
                                        "Clearing a Poor Quality weapon's jam (no roll)",
                                        "Calling Trauma Team (unless your Agent does it)",
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 127–128, 168–170, 191",
        },
        {
            id: "ranged",
            title: "Ranged combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "The roll",
                            blocks: [
                                { p: "`REF + weapon Skill + 1d10` vs the DV for that weapon at that range. Beat it to hit (defender wins ties); armour then reduces the damage." },
                            ],
                        },
                        {
                            title: "Dodging bullets {pill|REF 8+}",
                            tone: "ok",
                            blocks: [
                                { p: "A target with **REF 8 or higher** may choose to dodge instead: your attack must beat their `DEX + Evasion + 1d10` rather than the range DV. Works against Autofire, shotgun shells, thrown objects and explosions too." },
                                { p: "They declare and roll the dodge **before** your Attack Check; their total is your DV. No limit on how many they can dodge in a Round. (Core FAQ v1.3)", muted: true },
                            ],
                        },
                        {
                            title: "Weapon quality",
                            blocks: [
                                { p: "**Excellent**: +1 to attack with it. **Poor**: jams on a Critical Failure (a natural 1); an Action to clear it, no roll. A **Poor melee weapon** that rolls a 1 comes loose or bends: an Action to fix it before you can swing it again (Core FAQ v1.3)." },
                            ],
                        },
                    ],
                },
                { h3: "Ranged weapons" },
                itemBlock("weapons", { filter: (e) => GENERIC.has(e.id), columns: ["Skill", "DMG", "Mag", "ROF", "Hands", "Conceal"], cost: false }),
                { p: "Prices, ammunition and every named model: [Weapons](/reference/weapons) and [every weapon in the compendium](/compendium/weapons).", muted: true },
                { h3: "Single shot DV by range (m/yds)" },
                {
                    table: {
                        head: ["Weapon", "0–6", "7–12", "13–25", "26–50", "51–100", "101–200", "201–400", "401–800"],
                        rows: [
                            ["Pistol", "13", "15", "20", "25", "30", "30", "—", "—"],
                            ["SMG", "15", "13", "15", "20", "25", "25", "30", "—"],
                            ["Shotgun (slug)", "13", "15", "20", "25", "30", "35", "—", "—"],
                            ["Assault Rifle", "17", "16", "15", "13", "15", "20", "25", "30"],
                            ["Sniper Rifle", "30", "25", "25", "20", "15", "16", "17", "20"],
                            ["Bow & Crossbow", "15", "13", "15", "17", "20", "22", "—", "—"],
                            ["Grenade Launcher", "16", "15", "15", "17", "20", "22", "25", "—"],
                            ["Rocket Launcher", "17", "16", "15", "15", "20", "20", "25", "30"],
                        ],
                        num: [1, 2, 3, 4, 5, 6, 7, 8],
                    },
                },
                { p: "\"Pistol\" covers all pistols. Thrown objects use the Grenade Launcher row, up to 25 m. {pill|Mission Kit box set} throws with REF instead of DEX, at the same DVs.", muted: true },
                { h3: "Aimed shots" },
                { p: "Max 1 ROF, your whole Action, **−8** to the check. Works for melee too. Not with Autofire or shotgun shells." },
                {
                    table: {
                        head: ["Aim for", "Extra effect on a hit"],
                        rows: [
                            ["Head", "Damage that gets through **head** armour is doubled (tripled with the Cracked Skull injury)."],
                            ["Held item", "If even 1 damage gets through body armour, they drop one held item of your choice at their feet."],
                            ["Leg", "If even 1 damage gets through body armour, they also suffer **Broken Leg** (if they have an unbroken leg)."],
                            ["Vehicle weak point", "Damage through the vehicle's SP is doubled: tyres, engine, fuel cap. See [Vehicles](#vehicles)."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Shotgun shells",
                            blocks: [
                                { p: "One attack, `REF + Shoulder Arms + 1d10` vs **DV13**. Hit: **3d6** to every target you can see in front of you within **6 m** (3 squares), damage rolled once; body armour only. REF 8+ targets can dodge individually. No Aimed Shots." },
                                { p: "{pill|Mission Kit box set} has targets behind cover spared and the cover damaged instead.", muted: true },
                            ],
                        },
                        {
                            title: "Arrows",
                            blocks: [
                                { p: "Loading is part of the attack, so bows and crossbows never Reload. Basic arrows can always be recovered after the fight." },
                            ],
                        },
                        {
                            title: "Cover",
                            blocks: [
                                { p: "If they can't see you, they can't shoot you: they must move or destroy the cover. No partial cover. HP of common cover is under [Armour & cover](#armor)." },
                                { p: "{pill|Mission Kit box set} adds that leaning out to shoot exposes you for the whole Attack Action, and anyone Holding an Action against you shoots first.", muted: true },
                            ],
                        },
                    ],
                },
                { h3: "Power, Smart and Tech weapons {warn|Mission Kit}" },
                {
                    table: {
                        head: ["Type", "Rules"],
                        rows: [
                            ["Power", "A Critical Injury it causes does **+5 bonus damage** (10 in all). **Ricochet**: hit a target you know is there behind cover or out of sight at −4 (an Aimed Shot takes only its −8 instead). Needs a clear path from the bounce point; range is still measured from you to the target. A Shotgun Shell can bounce off a surface within 6 m and spread 6 m in a new direction."],
                            ["Smart", "Fires only while connected through a Personal Link (Interface Plug) or Subdermal Grip. **+1** to ranged attacks with it. Can load Improved Smart Ammunition."],
                            ["Tech", "Its scope shows simple outlines through Thin cover. Spend your **Move Action** to charge it: it stays charged until fired or for 60 s (20 rounds). The next non-explosive attack is ROF 1, fires through Thin cover without hurting it, and ignores half the target's SP (round up)."],
                            ["Improved Smart Ammunition", "Smart weapons only (not a Smartgun Link). 50eb per 10 arrows, bullets, slugs or shells; 500eb per grenade or rocket. Ignore every penalty for darkness, smoke, fog or other obscurement. Miss by 5 or less: shoot again at once with `14 + 1d10` (plus LUCK) against the same DV instead of your STAT + Skill; your first shot's penalties carry over. (The reference sheet says no bonuses apply to the second try; at this table the rule book's LUCK stands.)"],
                        ],
                    },
                },
                { p: "Rebuild attachments (1,000eb, 2 slots, 1 hour to fit) turn an ordinary gun into one of these; the Mission Kit's own guns already are. See [Weapons](/reference/weapons). \"Thin\" cover is the Thin HP column under [Armour & cover](#armor).", muted: true },
            ],
            source: "Core Rulebook pp. 170–174, 182; weapon quality p. 342; dodging and Poor melee weapons Core FAQ v1.3 pp. 2, 4; Edgerunners Mission Kit pp. 7–9, 11–12 (firearm types, thrown weapons, shotgun shells, cover), 30–31 (Rebuilds, Improved Smart Ammunition)",
        },
        {
            id: "autofire",
            title: "Autofire & suppressive fire",
            blocks: [
                {
                    cards: [
                        {
                            title: "Autofire",
                            blocks: [
                                {
                                    list: [
                                        "An Action and **10 bullets** (can't fire with fewer left).",
                                        "Roll `REF + Autofire + 1d10` vs the **Autofire** DV table below, not the single-shot one.",
                                        "Hit: roll **2d6 × the amount you beat the DV by**, up to the weapon's cap: **×3** SMG / Heavy SMG, **×4** Assault Rifle. Armour applies to the total.",
                                        "Both damage dice show 6: a **Critical Injury** too.",
                                        "No Aimed Shots. REF 8+ targets can still dodge: they roll Evasion before you roll, and their total is the DV to beat.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Suppressive Fire",
                            blocks: [
                                {
                                    list: [
                                        "An Action and **10 bullets**.",
                                        "Everyone **on foot**, within **25 m**, **out of cover** and in your line of sight rolls `WILL + Concentration + 1d10` vs your `REF + Autofire + 1d10`.",
                                        "Anyone who fails must spend their next Move Action getting into cover, and their Run Action as well if one move won't reach it (or get as close as they can).",
                                        "No damage.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: "Autofire DV by range (m/yds)" },
                {
                    table: {
                        head: ["Weapon", "0–6", "7–12", "13–25", "26–50", "51–100"],
                        rows: [
                            ["SMG / Heavy SMG", "20", "17", "20", "25", "30"],
                            ["Assault Rifle", "22", "20", "17", "20", "25"],
                        ],
                        num: [1, 2, 3, 4, 5],
                    },
                },
                { p: "Example from the book: beat DV17 by 4 with an assault rifle, roll 10 on 2d6, deal 40.", muted: true },
            ],
            source: "Core Rulebook pp. 173–174; dodging Core FAQ v1.3 p. 4",
        },
        {
            id: "explosives",
            title: "Grenades & explosives",
            blocks: [
                {
                    cards: [
                        {
                            title: "Area",
                            blocks: [
                                { p: "Everything (terrain too) in a **10 × 10 m** area (5 × 5 squares) centred on the 2 m square you targeted takes the damage. Roll damage once for everyone." },
                            ],
                        },
                        {
                            title: "Miss",
                            tone: "threat",
                            blocks: [
                                { p: "Roll under the DV and the GM picks where it landed within that 10 × 10 m area around your target; the blast is a new 10 × 10 m area centred there." },
                                { p: "{pill|Mission Kit box set}: it lands in another square within range, GM's choice.", muted: true },
                            ],
                        },
                        {
                            title: "Dodging a blast {pill|REF 8+}",
                            tone: "ok",
                            blocks: [
                                { p: "Anyone with REF 8+ can dodge individually by rolling higher than your attack check, ending up outside the area." },
                            ],
                        },
                        {
                            title: "Cover vs blasts",
                            blocks: [
                                { p: "Someone behind cover is untouched unless the blast is enough to destroy the cover; if it is, they take **full** damage. The one exception to \"excess damage to cover is lost\"." },
                            ],
                        },
                        {
                            title: "Body armour only",
                            blocks: [
                                { p: "Area attacks (grenades, rockets, shotgun shells) can't be Aimed Shots, so they never hit the head: only **body** SP is subtracted and ablated. (Core FAQ v1.3)" },
                            ],
                        },
                        {
                            title: "Crits in an area",
                            tone: "threat",
                            blocks: [
                                { p: "Two or more 6s on an area attack's damage: **everyone hit** gets a Critical Injury, each rolling their own on the Body table. (Core FAQ v1.3)" },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Delivery", "Roll", "Damage", "Notes"],
                        rows: [
                            ["Thrown grenade", "`DEX + Athletics + 1d10` vs Grenade Launcher DV", "6d6", "Max 25 m. An Action (Throw). {pill|Mission Kit box set}: REF instead of DEX."],
                            ["Grenade Launcher", "`REF + Heavy Weapons + 1d10` vs its DV", "6d6", "Mag 2. Heavy Weapons is a x2 Skill."],
                            ["Rocket Launcher", "`REF + Heavy Weapons + 1d10` vs its DV", "8d6", "Mag 1."],
                        ],
                        num: [2],
                    },
                },
                { h3: "Grenade loads" },
                {
                    p: "Armor-Piercing is the standard load for grenades and rockets: it ablates armour by **2** instead of 1. Other grenade types deal no damage; anyone hit rolls to resist:",
                },
                {
                    table: {
                        head: ["Type", "Resist", "On a failure"],
                        rows: [
                            ["[Flashbang](/compendium/ammo/flashbang-grenade)", "Resist Torture/Drugs DV15", "Damaged Eye + Damaged Ear for 1 minute, no bonus damage."],
                            ["[Teargas](/compendium/ammo/teargas-grenade)", "Resist Torture/Drugs DV13", "Meat eyes only: Damaged Eye for 1 minute, no bonus damage."],
                            ["[Sleep](/compendium/ammo/sleep-grenade)", "Resist Torture/Drugs DV13", "Prone and Unconscious for 1 minute, or until damaged or touched with an Action."],
                            ["[Poison](/compendium/ammo/poison-grenade)", "Resist Torture/Drugs DV13", "2d6 straight to HP."],
                            ["[Biotoxin](/compendium/ammo/biotoxin-grenade)", "Resist Torture/Drugs DV15", "3d6 straight to HP."],
                            ["[EMP](/compendium/ammo/emp-grenade)", "Cybertech DV15", "GM picks 2 cyberware or carried electronics: dead for 1 minute. Cyberlimbs act as dismembered."],
                            ["[Smoke](/compendium/ammo/smoke-grenade)", "—", "10 × 10 m of smoke for a minute (−4 to tasks obscured by it)."],
                            ["[Incendiary](/compendium/ammo/incendiary-grenade)", "—", "Damage through armour sets them alight: 2 to HP at the end of each of their Turns until they spend an Action putting it out."],
                        ],
                    },
                },
                { p: "Setting and defusing explosives is Demolitions (x2, TECH). **Meat** means anything not entirely inorganic: drones and full borgs aren't; \"meat eyes\" means eyes that aren't cybernetic. EMP only affects cyberware and **held** electronics, not vehicles or non-held devices, and only for a while; the FAQ (v1.3) says that limit is deliberate, for balance.", muted: true },
            ],
            source: "Core Rulebook pp. 171–174, 177; ammunition pp. 96, 345–347; Core FAQ v1.3 pp. 2, 4–5, 10; box-set notes Edgerunners Mission Kit pp. 9, 11",
        },
        {
            id: "melee",
            title: "Melee combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "The roll",
                            blocks: [
                                { p: "`DEX + Melee Weapon / Brawling / Martial Arts + 1d10` vs `DEX + Evasion + 1d10`. Defender wins ties. Target within reach (2 m). Everyone can dodge melee." },
                            ],
                        },
                        {
                            title: "Two swings",
                            blocks: [
                                { p: "All melee is **ROF 2** except Very Heavy weapons (ROF 1)." },
                            ],
                        },
                        {
                            title: "Armour",
                            tone: "ok",
                            blocks: [
                                { p: "Melee weapons and Martial Arts **ignore half the target's SP** (round the SP up: SP11 counts as 6). Brawling and thrown melee weapons don't." },
                            ],
                        },
                    ],
                },
                { h3: "Melee weapons" },
                itemBlock("weapons", { filter: (e) => GENERIC_MELEE.has(e.id), columns: ["DMG", "ROF", "Conceal"], cost: false }),
                { p: "Hands depend on the weapon itself. BODY 8+ lets you wield a two-handed melee weapon in one hand.", muted: true },
                { h3: "Brawling & Martial Arts damage" },
                {
                    table: {
                        head: ["BODY", "4 or under", "5–6", "7–10", "11+"],
                        rows: [
                            ["Damage", "1d6", "2d6", "3d6", "4d6"],
                        ],
                        num: [1, 2, 3, 4],
                    },
                },
                { p: "With a Cyberarm, Brawling damage is at least 2d6. Brawling doesn't halve SP; Martial Arts does. Martial Arts needs at least 1 point in the Skill.", muted: true },
                { h3: "Grappling" },
                {
                    table: {
                        head: ["Move", "Roll", "Effect"],
                        rows: [
                            ["Grab", "`DEX + Brawling + 1d10` vs `DEX + Brawling + 1d10`", "Win: take one item from their hands, or grapple them. Grappled: **both −2 to all Actions**; they can't use their Move Action and are dragged when you move; nobody in it uses two-handed weapons. You can let go for free; they (or anyone) must win a Grab against you to break it."],
                            ["Choke", "`none`", "Attacker only. Your **BODY** straight to their HP, ignores armour, no ablation. Would drop them below 0: they stay at 1 HP, Unconscious. 3 Rounds in a row: Unconscious whatever their HP."],
                            ["Throw", "`none`", "Attacker only. Your **BODY** straight to their HP, ignores armour, no ablation. Ends the grapple; they're Prone. {pill|Mission Kit box set} calls it Slam."],
                            ["Human Shield", "`none`", "Attacker only. See [Armour & cover](#armor)."],
                        ],
                    },
                },
                { h3: "Martial Arts special moves" },
                {
                    p: "Rolled `DEX + Martial Arts (that form) + 1d10`, vs a DV or the target's `DEX + Evasion + 1d10`. Need at least 1 point in that form. No Aimed Shots unless the move says so.",
                },
                {
                    table: {
                        head: ["Move", "Form", "Needs", "Roll", "Effect"],
                        rows: [
                            ["Recovery", "All", "Using Get Up", "DV13", "That Get Up costs no Action."],
                            ["Disarming Combination", "Aikido", "Hit the same target with Brawling and Martial Arts this Turn", "DV15", "One object in their hands is now yours or on the floor. Once per Turn."],
                            ["Iron Grip", "Aikido", "Grappling a target; an Action", "DV15", "Their escape attempts at −2 more; no ranged attacks until the grapple ends."],
                            ["Armor Breaking Combination", "Karate", "Hit the same target with a Melee Weapon and Martial Arts this Turn", "DV15", "All their worn armour ablated by 2 more."],
                            ["Bone Breaking Strike", "Karate", "WILL 8+; replaces your 2 attacks", "vs Evasion", "Hit: damage plus **Broken Ribs**. At −8 aimed at the head: **Cracked Skull** instead."],
                            ["Counter Throw", "Judo", "Dodged every melee attack at you since your last Turn; an Action", "DV15", "Throw one of those attackers in reach, no grapple needed, can't be avoided."],
                            ["Grab Escape", "Judo", "Hit someone grappling you with 2 melee attacks this Turn", "DV15", "You're free, and they suffer **Broken Arm** (your pick)."],
                            ["Pressure Point Strike", "Taekwondo", "WILL 8+; replaces your 2 attacks", "vs Evasion", "Hit: damage plus **Spinal Injury**. At −8 aimed at the head: **Brain Injury** instead."],
                            ["Flying Kick", "Taekwondo", "MOVE 8+, already moved 4 m this Turn; uses the rest of your move", "vs Evasion", "Leap up to 4 m in a line. Hit: Martial Arts damage, target Prone and knocked off any bike or open vehicle."],
                        ],
                    },
                },
                {
                    list: [
                        "Each form is a **separate Skill**: Karate 4 and Aikido 3 aren't Martial Arts 7. A form's special moves use that form; a plain Martial Arts attack uses your highest form.",
                        "Choke and Throw need **no check** once you're grappling them.",
                        "Injuries a move inflicts (Broken Ribs, Spinal Injury…) come with the usual 5 bonus damage. If the damage roll also shows two 6s, they get **another** Critical Injury on top.",
                    ],
                },
                { p: "23 more forms from Interface RED: [Martial Arts forms](#martialforms).", muted: true },
            ],
            source: "Core Rulebook pp. 175–180; Core FAQ v1.3 pp. 4–5, 10; box-set note Edgerunners Mission Kit pp. 10–11",
        },
        {
            id: "martialforms",
            title: "More Martial Arts forms {pill|IR4}",
            blocks: [
                {
                    p: "Optional forms from *Cyberfists of Fury*. Each is its own Martial Arts Skill (x2, DEX) with two special moves, rolled `DEX + Martial Arts (that form) + 1d10` vs the DV or the target's `DEX + Evasion + 1d10`. Plain Martial Arts attacks work as in the Core Rulebook: ROF 2, BODY-based damage, half armour. A move is usable **once per your Turn** unless it says **any time**. No Aimed Shots unless the move says so.",
                },
                { h3: "The forms" },
                {
                    table: {
                        head: ["Form", "What it is"],
                        rows: [
                            ["Arasaka-te", "Arasaka's pre-4th-Corporate-War style: easy to teach, franchised in strip-mall dojos."],
                            ["Arnis", "Filipino, weapon-focused."],
                            ["Boxing", "Punches and parries."],
                            ["Capoeira", "Brazilian, dance-like and fluid."],
                            ["Choy Li Fut", "Chinese, fast sweeping attacks, good against groups."],
                            ["Drunken Fist", "Chinese, imitates a drunk."],
                            ["Gun Fu", "Hand-to-hand plus combat handgunnery. Woo Technique is also called the Blackhand, Wick or Gibbs Technique."],
                            ["Jujutsu", "Japanese, turns the opponent's force against them."],
                            ["Kendo", "The Japanese way of the sword."],
                            ["Krav Maga", "Israeli: Aikido, Boxing, Judo, Karate and Wrestling combined for real self-defence."],
                            ["Kung Fu", "The original Chinese art."],
                            ["Kyudo", "Japanese archery, now with hand-to-hand moves for archers. Taking a Kyudo stance counts as an aggressive act, like drawing a gun."],
                            ["Militech Commando", "Militech's combat-knife system."],
                            ["Muay Thai", "Thai striking with heavy conditioning (and often cyberware)."],
                            ["Multiarm Melee", "From Alaska's Yukon Valley, made for fighting Biotechnica's augmented bears."],
                            ["PanzerFaust", "By full borgs, for full borgs."],
                            ["Silat", "A Southeast Asian family of styles."],
                            ["Sov-System", "Successor to Command Sambo, pushed by SovOil to outsell Arasaka-te."],
                            ["Sumo", "Japanese wrestling."],
                            ["Tai Chi", "Chinese, redirects attacks."],
                            ["Thamoc", "The \"Art of Modern Confrontation\": police weapon retention and grappling."],
                            ["Thrash Sambo", "Command Sambo fused with Thrash Boxing from 2020s Eastern European clubs."],
                            ["Wrestling", "Grappling and pins."],
                        ],
                    },
                },
                { h3: "Special moves" },
                {
                    table: {
                        head: ["Move", "Form", "Needs", "Roll", "Effect"],
                        rows: [
                            ["Counter Strike", "Arasaka-te", "Your Turn; took damage from a Brawling, Martial Arts or Melee Weapon attack since your last Turn", "DV15", "Rest of your Turn: Martial Arts or melee Aimed Shots at whoever did it are −5 instead of −8."],
                            ["Escape Hold", "Arasaka-te", "Your Turn; you're the defender in a grapple", "DV15", "You're free."],
                            ["Coordinated Combination", "Arnis", "Hit the same target twice this Turn with Martial Arts (Arnis), Light/Medium melee weapons or melee cyberweapons", "DV15", "They suffer **Torn Muscle**, without its bonus damage."],
                            ["Disarming Technique", "Arnis", "Your Turn; holding a melee weapon; dodged at least one and every melee weapon attack since your last Turn", "DV15", "One melee weapon held by someone in reach who attacked you with one is now in your hands or on the floor."],
                            ["Knockout Punch", "Boxing", "BODY 8+; replaces your 2 attacks", "vs Evasion at −5", "Hits the head like an Aimed Shot: damage plus **Broken Jaw** (no second one if they have it)."],
                            ["Punch Combination", "Boxing", "Hit the same target with 2 Brawling attacks this Turn", "DV15", "One more Brawling attack on them."],
                            ["Rhythmic Recovery", "Capoeira", "Missed with a Capoeira attack this Turn", "DV15", "One Brawling attack on a target in reach."],
                            ["Slash Dance", "Capoeira", "This Turn you crit with a Light/Medium melee weapon or melee cyberweapon, or spent 4+ LUCK on an attack with one (or on Rhythmic Recovery)", "DV15", "One Capoeira attack on a target in reach."],
                            ["Shaolin Step", "Choy Li Fut", "MOVE 6+; your Turn; dodged at least one and every attack since your last Turn; not Run yet", "DV15", "Run without spending your Action (once this Turn)."],
                            ["Sweeping Fist", "Choy Li Fut", "MOVE 6+; hit the same target with 2 Choy Li Fut attacks this Turn", "DV15", "One Brawling attack on someone in reach you haven't hit this Turn."],
                            ["Environmental Improvisation", "Drunken Fist", "LUCK STAT 4+", "DV13", "Pick a painful object or surface in reach: this Turn your Brawling near it ignores half armour; the GM may raise its damage, up to 4d6."],
                            ["Lucky Stumble", "Drunken Fist", "**Any time.** LUCK STAT 4+; attacked by something you're unaware of (even unconscious)", "DV15", "Dodge it as if you could dodge bullets. First success each session: regain 2 spent LUCK."],
                            ["Combat Reload", "Gun Fu", "Hit with a Gun Fu attack; not Reloaded this Turn", "DV15", "Reload the weapon in your hand without an Action."],
                            ["Woo Technique", "Gun Fu", "Handgun 4+ or Combat Awareness 1+; your Turn; holding a one-handed ROF 2 Handgun weapon doing 1d6+", "DV15", "Until end of Turn: Gun Fu attacks reach **25 m** but stay melee (half armour; anyone can dodge); use the gun's damage if higher; your Gun Fu Skill counts as no higher than Handgun; each attack spends ammo and adds its effects (none left: it fails); no other weapon features apply."],
                            ["Aiki", "Jujutsu", "Hit with a non-Gun Fu Martial Arts attack, about to deal damage", "DV15", "Rest of Turn, use **their** BODY for your Brawling and Martial Arts damage against them."],
                            ["Throwing Technique", "Jujutsu", "WILL 6+; hit the same target with 2 Jujutsu attacks this Turn", "DV15", "Throw someone in reach you attacked this Turn, no grapple needed; you may use their BODY for the damage."],
                            ["Cut the Bullet", "Kendo", "**Any time.** WILL 8+, Melee Weapon 6+; aware of the attacker; holding a melee weapon (drawing an easy one counts, stowing it after is free); targeted by a single shot or thrown weapon, or inside a ranged explosive's intended area", "vs their Attack Check", "Win: the attack is negated. Lose: it hits you, and an explosive centres on you. Not a dodge; not vs non-physical attacks."],
                            ["Ki Ken Tai no Ichi", "Kendo", "In combat; an Action", "DV15", "Your first melee Aimed Shot next Turn is at −2 instead of −8."],
                            ["Contact Combat", "Krav Maga", "This Turn you crit with an Aikido, Boxing, Judo, Karate, Krav Maga or Wrestling attack or move", "DV15", "One Brawling attack on someone you crit this Turn."],
                            ["Punishing Blow", "Krav Maga", "Dodged at least one melee attack and every attack since your last Turn", "DV15", "One Brawling attack on someone who attacked you in melee since your last Turn."],
                            ["Five Forms", "Kung Fu", "Kung Fu 4+; replaces your 2 attacks", "vs Evasion", "Pick two animals. Hit: damage plus the first; your next melee hit on a later Turn this combat gets the second. **Crane** Damaged Eye (no bonus damage). **Dragon** +1 to your next attack on them. **Leopard** +2 MOVE this Turn. **Snake** regain 1 LUCK. **Tiger** their worn armour ablated 1 more."],
                            ["Superior Stance", "Kung Fu", "Your Turn; hit with a Martial Arts attack this Turn", "DV17", "Move to the top of the Initiative Queue."],
                            ["Hassetsu", "Kyudo", "Not Prone or grappled; holding an Archery weapon (drawing counts); an Action", "DV15", "Kyudo stance: your first ROF 1 Archery attack each Turn does **+2d6**. Ends if you move over 6 m in a Turn, take melee damage, are grappled, go Prone, lose your last bow, or combat ends. Riding (not driving) is fine."],
                            ["Zaiteki", "Kyudo", "Hit with an Archery Aimed Shot this Turn", "DV15", "Regain up to 2 spent LUCK."],
                            ["Combat Knife Training", "Militech Commando", "**Any time.** Your first attack this Turn is with a Light or Medium melee weapon", "DV15", "That weapon does **4d6** but is ROF 1 until end of Turn."],
                            ["Commando Disarm", "Militech Commando", "**Any time.** Two hands free; target in reach holding a weapon; an Action", "vs their `DEX + Brawling + 1d10`", "Take one of their weapons, then attack them with it as if you hadn't used your Action."],
                            ["Conditioned Ferocity", "Muay Thai", "Your Turn; damaged someone with a Martial Arts attack since the start of your last Turn", "DV15", "Until end of Turn: Brawling +1d6 damage (max 4d6) and +1 to hit."],
                            ["Conditioned Power", "Muay Thai", "Your Turn; damaged someone with a Brawling attack since the start of your last Turn", "DV15", "Your next Martial Arts attack this Turn does +1d6."],
                            ["Armed & Dangerous", "Multiarm Melee", "Once per Brawling attack, before rolling; your Turn; you have more arms than the target", "DV15 (DV17 after the first this Turn)", "Pick one: roll the d10 twice and keep the better; Aimed Shot at −5 instead of −8; a Solo reassigns Combat Awareness without an Action."],
                            ["Smack Together", "Multiarm Melee", "BODY 6+; attacker in 2+ grapples; an Action", "DV15", "Your BODY straight to the HP of everyone you're grappling."],
                            ["Borg Fist", "PanzerFaust", "BODY 10+; replaces your 2 attacks; target has lower BODY", "vs Evasion", "One PanzerFaust attack doing **5d6** (6d6 if your Humanity is below 0)."],
                            ["Inner Chrome", "PanzerFaust", "Full Body Conversion or Humanity below 0; in combat; some of your cyberware has a Critical Injury (not Lost/Dismembered) or is damaged or disabled", "DV11, +2 per affected piece", "Until combat ends your cyberware works and Quick-Fixable cyber injuries count as Quick Fixed (no SP back). Until your next Turn it can't be hurt or disabled; at Humanity below 0 and DV15+, until combat ends."],
                            ["Internal Power", "Silat", "WILL 6+; hit the same target with 2 Silat attacks or 2 Light/Medium melee weapon attacks", "DV15", "One Brawling attack on a target in reach."],
                            ["Violent Leverage", "Silat", "Your Turn; this Turn you grappled someone you hadn't grappled this combat", "DV15", "One Melee Weapon attack on a target in reach."],
                            ["Dirty Blow", "Sov-System", "BODY 4+; replaces your 2 attacks", "vs Evasion", "Damage plus a random **Body Critical Injury** (Foreign Object: roll again)."],
                            ["Revenge Strike", "Sov-System", "BODY 4+; your Turn; you took a Critical Injury from a melee attack or move since your last Turn", "DV15", "One Sov-System attack on whoever did it; if it crits, regain up to 2 LUCK."],
                            ["Deashi", "Sumo", "**Any time.** BODY 7+; about to be grappled or thrown (even Counter Throw)", "DV15", "You aren't, and you may move yourself and them up to 6 m in any direction."],
                            ["Niramiai", "Sumo", "**Any time.** COOL 4+; in a Facedown", "DV15", "+2 to your Facedown roll."],
                            ["Joint Manipulation", "Tai Chi", "**Any time.** Someone in reach missed you with a melee attack", "DV15", "One of their hands is useless until the end of their next Turn (they don't drop what it holds)."],
                            ["Lu", "Tai Chi", "**Any time.** WILL 8+; someone in reach just succeeded at a special move", "vs their special move roll", "Their move fails, unless they answer with Lu and beat yours."],
                            ["Advantaged Position", "Thamoc", "Your Turn; attacker in a grapple", "DV15", "Rest of Turn: Martial Arts or melee Aimed Shots at the person you're grappling are −5 instead of −8."],
                            ["Weapon Retention", "Thamoc", "**Any time.** About to be disarmed", "DV15", "You keep the weapon."],
                            ["Grit", "Thrash Sambo", "**Any time.** About to suffer a Critical Injury", "DV15", "No bonus damage from it; you still suffer its effect."],
                            ["Thick Skin", "Thrash Sambo", "**Any time.** Taking damage from a melee attack", "DV15", "−2 damage (−4 vs a Martial Arts attack), after armour."],
                            ["Chokehold", "Wrestling", "Your Turn; attacker in a grapple; not Choked yet this Turn", "DV15", "Choke without spending an Action; not that target again this Turn."],
                            ["Reversal", "Wrestling", "Your Turn; defender in a grapple, neither of you in another", "DV15", "The grapple flips: you're the attacker now."],
                        ],
                    },
                },
                { p: "The book's tip for GMs: give NPC martial artists a few LUCK points to spend in a fight, since moves like Lucky Stumble, Snake and Zaiteki trade on it.", muted: true },
            ],
            source: "Interface RED vol. 4 pp. 74–83 (Cyberfists of Fury)",
        },
        {
            id: "armor",
            title: "Damage, armour & cover",
            blocks: [
                { h3: "Taking damage" },
                {
                    steps: [
                        "The attacker rolls damage.",
                        "Subtract the SP of the location hit: always **body** unless it was an Aimed Shot at the head. The rest comes off HP. (Poison, fire and similar bypass armour.)",
                        "If any damage got through, that location's armour is **ablated**: −1 SP until repaired.",
                    ],
                },
                {
                    cards: [
                        {
                            title: "SP doesn't stack",
                            blocks: [{ p: "Only your highest SP in a location counts, but every piece worn there is ablated together. Buy body and head armour separately." }],
                        },
                        {
                            title: "Armour penalty",
                            blocks: [{ p: "You take the single worst penalty of anything you're wearing to REF, DEX and MOVE, once, not per piece. It can take MOVE to 0." }],
                        },
                        {
                            title: "What changes the maths",
                            blocks: [
                                {
                                    list: [
                                        "Melee weapons and Martial Arts: target's SP halved, round up.",
                                        "{warn|Mission Kit} A charged Tech weapon: SP halved, round up, as for melee.",
                                        "Armor-Piercing ammo: ablates **2** instead of 1.",
                                        "Rubber ammo: never ablates, no Critical Injuries, can't drop someone below 1 HP.",
                                        "Choke, Throw, drowning, fire: straight to HP, no ablation.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Repairing armour",
                            tone: "note",
                            blocks: [{ p: "**Basic Tech**, at the DV and time for the armour's price category ([Repairing an item](#skills)). No parts to buy, just the time. (Core FAQ v1.3)" }],
                        },
                    ],
                },
                { h3: "Armour" },
                itemBlock("armor", { filter: (e) => e.sources[0].book === "core" && e.category !== "Shield", columns: ["SP", "Penalty"], text: false, sort: (a, b) => a.sp - b.sp }),
                { p: "Prices are per location (body or head).", muted: true },
                { h3: "Cover" },
                {
                    p: "You're in cover only if you're fully behind something that can stop a bullet and they have no line of sight. No partial cover. A 2 × 2 m section of cover can be attacked like a person; at 0 HP it's destroyed and the excess is lost (except [explosives](#explosives)). Steel can't be hurt by Brawling or Martial Arts unless the attacker has a Cyberarm or BODY 10+. Thick cover needs BODY 10+ (or gear) to move. {warn|Mission Kit} A charged Tech weapon fires through Thin cover without damaging it. {pill|Mission Kit box set}: leaning out to shoot exposes you for the whole Attack Action.",
                },
                {
                    table: {
                        head: ["Material", "Thick HP", "Thin HP", "Examples"],
                        rows: [
                            ["Steel", "50", "25", "Bank vault door, engine block, hydrant (thick); car door, fridge, shipping container (thin). A metal door is listed at 20."],
                            ["Stone", "40", "20", "Boulder (thick); statue (thin)"],
                            ["Bulletproof Glass", "30", "15", "Bank window (thick); prison visitation glass (thin)"],
                            ["Concrete", "25", "10", "Utility pole, data term (thick)"],
                            ["Wood", "20", "5", "Bar, tree, log wall (thick); overturned table, wooden door, wardrobe (thin)"],
                            ["Plaster / Foam / Plastic", "15", "0 (not cover)", "Office wall, sofa (thick). Cubicles and windshields aren't cover."],
                        ],
                        num: [1, 2],
                    },
                },
                { h3: "Shields" },
                {
                    cards: [
                        {
                            title: "Shield",
                            blocks: [
                                { p: "Equip or drop: an Action each; it takes up that hand. While it has HP you're in cover. Against an attacker you can see, interpose it: you can't dodge, and the shield takes the whole attack. **Bulletproof Shield: 10 HP**, 100eb. At 0 HP it's useless until repaired but still in your hand." },
                            ],
                        },
                        {
                            title: "Human Shield",
                            blocks: [
                                { p: "Grapple attacker only, an Action, same hand. You're in cover. Blocks ranged attacks only, and not Aimed Shots at your head. They take the hit normally and can't dodge. Dead, they become a shield with HP equal to their BODY (dropping a corpse costs an Action; letting a live one go doesn't)." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 97, 140, 182–186; armour repair Core FAQ v1.3 p. 10; Edgerunners Mission Kit p. 12",
        },
        {
            id: "wounds",
            title: "Wounds & critical injuries",
            blocks: [
                { p: "**HP** = 10 + 5 × (BODY and WILL averaged, round up). **Seriously Wounded** threshold = half HP, round up. Your **Death Save** = BODY." },
                {
                    table: {
                        head: ["Wound State", "When", "Effect", "Stabilize"],
                        rows: [
                            ["Lightly Wounded", "Below full HP", "None", "DV10"],
                            ["Seriously Wounded", "Below half HP", "**−2 to all Actions**", "DV13"],
                            ["Mortally Wounded", "Below 1 HP", "**−4 to all Actions**, −6 MOVE (min 1). Death Save at the start of every Turn. Every melee or ranged hit causes a Critical Injury and adds +1 to your Death Save penalty.", "DV15: back to 1 HP, Unconscious for 1 minute"],
                            ["Dead", "One failed Death Save", "Dead", "Never coming back"],
                        ],
                    },
                },
                { p: "Each new Wound State replaces the previous one's effect. {pill|Mission Kit box set}: Seriously Wounded at or below half HP; Mortally Wounded at 0 HP, with HP going no lower and any further damage a Critical Injury.", muted: true },
                {
                    cards: [
                        {
                            title: "Death Saves",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Start of each Turn while Mortally Wounded: roll `1d10` + your Death Save penalty. **Under your BODY**: you live and take your Turn. **Equal to your BODY or higher fails**, and a natural **10 always fails** (Core p.222; the Mission Kit Rule Book p.14 spells out that equal fails). Each save adds +1 to the penalty until Stabilization brings you to 1 HP, when it resets to your base penalty (which some Critical Injuries raise permanently).",
                                },
                                { p: "No LUCK, no critical success or failure, no Complementary Skills, situational modifiers or wound penalties: only Critical Injuries that raise the penalty change it. (Core FAQ v1.3)", muted: true },
                            ],
                        },
                        {
                            title: "Critical Injuries",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "Whenever **two or more damage dice show 6** on a melee or ranged attack (both dice on Autofire's 2d6). Roll `2d6` on the Body table (Head table for an Aimed Shot at the head), rerolling injuries they already have. Each deals **5 bonus damage** straight to HP: no ablation, not doubled by a head shot, and it happens even if no damage got past SP.",
                                },
                                { p: "Injuries from anything else (an Aimed Shot at a leg, a Martial Arts move, ramming) deal the 5 bonus damage too, unless the rule says they don't, as Flashbang and Teargas do. (Core FAQ v1.3)", muted: true },
                                { p: "{warn|Mission Kit} A Power weapon's Critical Injuries do +5 bonus damage. Quickhack damage never causes one." },
                                { p: "{pill|Mission Kit box set} rolls `1d6` on six-injury tables: Body 1 Broken Ribs, 2 Broken Arm, 3 Foreign Object, 4 Broken Leg, 5 Torn Muscle, 6 Crushed Fingers; Head 1 Brain Injury, 2 Damaged Eye, 3 Concussion, 4 Damaged Ear, 5 Crushed Windpipe, 6 Cracked Skull.", muted: true },
                            ],
                        },
                        {
                            title: "What can't crit",
                            blocks: [
                                { p: "Fire, radiation and other environmental damage. Poisons, drugs and biotoxins unless their description says so. Rubber ammo." },
                            ],
                        },
                    ],
                },
                { h3: "Critical Injuries to the Body" },
                {
                    table: {
                        head: ["2d6", "Injury", "Effect", "Quick Fix", "Treatment"],
                        rows: [
                            ["2", "Dismembered Arm", "Arm gone; drop what it held. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["3", "Dismembered Hand", "Hand gone; drop what it held. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["4", "Collapsed Lung", "−2 MOVE (min 1). Base Death Save penalty +1.", "Paramedic DV15", "Surgery DV15"],
                            ["5", "Broken Ribs", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["6", "Broken Arm", "Arm unusable; drop what it held.", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["7", "Foreign Object", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["8", "Broken Leg", "−4 MOVE (min 1).", "Paramedic DV13", "Paramedic DV15 or Surgery DV13"],
                            ["9", "Torn Muscle", "−2 to melee attacks.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["10", "Spinal Injury", "No Action next Turn (Move Action still allowed). Base Death Save penalty +1.", "Paramedic DV15", "Surgery DV15"],
                            ["11", "Crushed Fingers", "−4 to all Actions with that hand.", "Paramedic DV13", "Surgery DV15"],
                            ["12", "Dismembered Leg", "Leg gone. −6 MOVE (min 1), can't dodge. Base Death Save penalty +1.", "—", "Surgery DV17"],
                        ],
                        num: [0],
                    },
                },
                { h3: "Critical Injuries to the Head" },
                {
                    table: {
                        head: ["2d6", "Injury", "Effect", "Quick Fix", "Treatment"],
                        rows: [
                            ["2", "Lost Eye", "Eye gone. −4 to ranged attacks and sight-based Perception. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["3", "Brain Injury", "−2 to all Actions. Base Death Save penalty +1.", "—", "Surgery DV17"],
                            ["4", "Damaged Eye", "−2 to ranged attacks and sight-based Perception.", "Paramedic DV15", "Surgery DV13"],
                            ["5", "Concussion", "−2 to all Actions.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["6", "Broken Jaw", "−4 to all Actions involving speech.", "Paramedic DV13", "Paramedic or Surgery DV13"],
                            ["7", "Foreign Object", "Each Turn you move more than 4 m on foot, take the 5 bonus damage again.", "First Aid or Paramedic DV13", "The Quick Fix is permanent"],
                            ["8", "Whiplash", "Base Death Save penalty +1.", "Paramedic DV13", "Paramedic or Surgery DV13"],
                            ["9", "Cracked Skull", "Head shots on you triple damage through SP instead of doubling. Base Death Save penalty +1.", "Paramedic DV15", "Paramedic or Surgery DV15"],
                            ["10", "Damaged Ear", "Move more than 4 m on foot in a Turn: no Move Action next Turn. −2 to hearing Perception.", "Paramedic DV13", "Surgery DV13"],
                            ["11", "Crushed Windpipe", "You can't speak. Base Death Save penalty +1.", "—", "Surgery DV15"],
                            ["12", "Lost Ear", "Ear gone. Move more than 4 m on foot in a Turn: no Move Action next Turn. −4 to hearing Perception. Base Death Save penalty +1.", "—", "Surgery DV17"],
                        ],
                        num: [0],
                    },
                },
                { p: "Quick Fix and Treatment rules are under [Healing](#healing). Surgery is Medtech only.", muted: true },
            ],
            source: "Core Rulebook pp. 79, 186–188 (repeated pp. 220–222); Core FAQ v1.3 pp. 2, 5; Edgerunners Mission Kit pp. 8, 12–14 (Power weapons, quickhacks; box-set notes)",
        },
        {
            id: "healing",
            title: "Stabilization & healing",
            blocks: [
                {
                    cards: [
                        {
                            title: "Stabilize",
                            blocks: [
                                { p: "An Action: `TECH + First Aid or Paramedic + 1d10`. You can stabilize yourself." },
                                {
                                    table: {
                                        head: ["Wound State", "DV"],
                                        rows: [
                                            ["Lightly Wounded", "10"],
                                            ["Seriously Wounded", "13"],
                                            ["Mortally Wounded", "15"],
                                        ],
                                        num: [1],
                                    },
                                },
                            ],
                        },
                        {
                            title: "Natural healing",
                            blocks: [
                                { p: "Once stabilized, heal **BODY HP per full day** of rest (light activity only) until full. Push yourself and you heal nothing that day, your wounds reopen, and you need stabilizing again. No natural healing while exposed to the extreme elements." },
                            ],
                        },
                        {
                            title: "Stabilizing the Mortally Wounded",
                            tone: "threat",
                            blocks: [
                                { p: "They go straight to **1 HP** and are **Unconscious for 1 minute**. If someone damages them back into Mortally Wounded while they're out, they roll Death Saves again." },
                            ],
                        },
                    ],
                },
                { h3: "Critical Injuries" },
                {
                    table: {
                        head: ["Fix", "Takes", "Lasts", "On yourself?"],
                        rows: [
                            ["Quick Fix", "1 minute per attempt", "Removes the Injury Effect for the rest of the day ({pill|Mission Kit box set}: until sunrise)", "Yes"],
                            ["Treatment", "4 hours per attempt", "Removes the Injury Effect permanently", "No"],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Skill", "Stabilize", "Critical Injuries"],
                        rows: [
                            ["First Aid (TECH)", "Yes", "Quick Fixes the common ones. Everyone has it at 2+."],
                            ["Paramedic (TECH, x2)", "Yes", "Quick Fixes or Treats all but the worst."],
                            ["Surgery", "—", "Treats anything. Medtech Role Ability only."],
                            ["Cybertech (TECH)", "No", "Quick Fix or Treat injuries to cyberware that replaced a body part, at the listed DV and time."],
                        ],
                    },
                },
                { h3: "Speeding it up" },
                {
                    cards: [
                        {
                            title: "Pharmaceuticals {pill|Medtech only}",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "**[Speedheal](/compendium/drugs/speedheal)**: heal BODY + WILL HP at once (not if Mortally Wounded). Once per day.",
                                        "**[Antibiotic](/compendium/drugs/antibiotic)**: +2 HP per day of natural healing for a week. One at a time.",
                                        "**[Stim](/compendium/drugs/stim)**: ignore Seriously Wounded penalties for an hour. Once per day.",
                                    ],
                                },
                                { p: "Only a Medtech can administer these correctly.", muted: true },
                            ],
                        },
                        {
                            title: "Hospital",
                            blocks: [
                                { p: "You pay only for the highest-DV stabilization or Treatment you need; the rest is free. Each Treatment is an outpatient visit of up to 4 hours: most people walk out the same day and heal at home. A bed is 100eb a night. Can't pay on the way out? A payment plan: pay at the start of next month, or collection agents come for you." },
                                {
                                    table: {
                                        head: ["Highest DV", "Cost"],
                                        rows: [
                                            ["DV10", "50eb"],
                                            ["DV13", "100eb"],
                                            ["DV15", "500eb"],
                                            ["DV17+", "1,000eb"],
                                        ],
                                    },
                                },
                                { p: "A replacement cloned limb comes in the visit's price. Keeping your own cryochilled \"just in case\" is 50eb a limb.", muted: true },
                            ],
                        },
                        {
                            title: "Trauma Team",
                            blocks: [
                                { p: "Silver 500eb/month, Executive 1,000eb/month (Executive includes Surgery). They arrive in `1d6` Rounds, at the top of the Initiative Queue, and leave as soon as their client is aboard." },
                                {
                                    list: [
                                        "**Calling** is an Action, any time you're injured. With your card registered on an Agent with a linked Biomonitor, the Agent calls for you, no Action, when your **HP drop below your BODY** or a Critical Injury **dismembers** you. Register it on a friend's Agent and it calls for their injuries, on your plan.",
                                        "**Transferable 1-for-1**: use your cover for one friend without it, but not two at once, and not if you've already called it for yourself.",
                                        "**Silver** members who won't pay the Surgery surcharge (the hospital price) get everything Paramedic can do, then are dropped at the nearest hospital.",
                                        "Call them for trivial injuries and they may \"forget\" your next call.",
                                    ],
                                },
                                { p: "The team: Doctor, Medical Assistant, Pilot and 2 Security Officers in an AV-4 with a Vehicle Heavy Weapon Mount carrying a Tsunami Arms Helix, 4 Cryotanks and an operating table. They land as close as they can, bag every patient in a Cryopump the Turn they arrive, and leave under covering fire once all policy holders are aboard. They use Combat Numbers like a Lawman's Backup and can't dodge bullets. Stats: [NPCs](/compendium/npcs).", muted: true },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 150, 222–226; box-set note Edgerunners Mission Kit p. 14",
        },
        {
            id: "hazards",
            title: "Other ways to get hurt",
            blocks: [
                {
                    table: {
                        head: ["Hazard", "Damage", "Notes"],
                        rows: [
                            ["On fire: Mild (wood)", "2 / Turn", "Straight to HP at the end of your Turn, no ablation, until you spend an Action putting yourself out."],
                            ["On fire: Strong (gasoline)", "4 / Turn", "As above."],
                            ["On fire: Deadly (thermite)", "6 / Turn", "As above."],
                            ["Drowning / asphyxiation", "BODY / Turn", "Hold your breath for BODY minutes. Then BODY to HP at the start of each Turn, ignores armour. In vacuum also 1d6 to INT, REF and DEX each Turn (INT 0 = dead; restored when you breathe)."],
                            ["Electrocution", "6d6", "Armour applies. Repeats at the end of each of your Turns until you get away from the source."],
                            ["Exposure", "1d6 / day", "Straight to HP; no natural healing meanwhile. Proper gear prevents it."],
                            ["Falling", "2d6 per 10 m", "Fall 40 m at the end of your Turn. DV15 Athletics to catch a nearby ledge as you go. Landing after 10 m+: body armour applies, and DV15 Athletics or Broken Leg. Two Cyberlegs ignore falls up to 30 m."],
                            ["High radiation", "As Mild fire", "Every Turn in the hot zone, and you can't put it out. A leaking reactor counts as Deadly fire."],
                        ],
                    },
                },
                { h3: "Poisons & drugs" },
                { p: "Roll `WILL + Resist Torture/Drugs + 1d10` vs the DV. Fail and you suffer the effect. Armour isn't ablated." },
                {
                    table: {
                        head: ["Intensity", "DV", "Poison (e.g.)", "Drug (e.g.)"],
                        rows: [
                            ["Mild", "11", "1d6 to HP (belladonna, toxic waste)", "Inebriation (alcohol)"],
                            ["Strong", "13", "2d6 to HP (arsenic)", "Suggestibility (sodium pentothal)"],
                            ["Deadly", "15", "3d6 to HP (biotoxin, designer poison)", "Whatever the designer intended"],
                        ],
                        num: [1],
                    },
                },
                { p: "Environmental damage, fire, radiation, poisons and drugs can't cause Critical Injuries unless their description says they do.", muted: true },
                { p: "Weather hazards (acid rain, ash storms, heat waves…) from the *Night City Weather* DLC: see [Weather](/reference/living#weather).", muted: true },
                { h3: "Collapsing structures {pill|Street Stories}" },
                {
                    list: [
                        "For a crumbling tunnel, wreck or ruin, give the structure an HP pool (the book's flooded tunnel has **35**). Inside it, every **missed attack** hits the structure instead; explosions damage it automatically.",
                        "At 0 HP it starts to give. From then on, **every damaging hit or explosion** drops wreckage in a **6 m radius** of the point struck: everyone there makes **DV15 Evasion** or takes **6d6** and is pinned under rubble. Pinned: **DV15 Athletics or Contortionist** on your Turn to get free. Dust or silt there blocks sight: **−4** to anything needing it, as smoke.",
                        "After **five** such impacts the falls are constant: everyone inside makes **DV10 Evasion** at the start of each of their Turns or is hit, and the whole space is obscured.",
                        "**Debris-choked water** (a collapsing seawall or wreck): **DV15 Athletics** or fall in and take **1d6, ignoring armour**; trapped underwater until a **DV13 Athletics or Contortionist** check frees you.",
                    ],
                },
                { h3: "Rescues: obstacles as opponents {pill|Hope Reborn}" },
                { p: "For a burning or collapsing building, run each obstacle like an NPC and let the Crew \"attack\" it." },
                {
                    list: [
                        "Attack with a fitting Skill instead of a weapon (Athletics to shift rubble, Basic Tech to lever it, Electronics/Security Tech to cut the power). On a success the damage depends on the **STAT behind that Skill**, like Brawling damage: 4 or under **1d6**, 5–6 **2d6**, 7+ **3d6**.",
                        "Blast or hack with weapons at an obstacle pinning someone and every **5 damage** you deal also hits the trapped person with the obstacle's attack (automatic, ignores their armour). Skill \"attacks\" don't hurt them.",
                        "At the bottom of a Round, the GM can have an obstacle attack someone working on it (dodged as melee, with Evasion).",
                        "A fire can only be hurt by fitting means (melee, Brawling, an extinguisher; firearms do little). At the top of each Round after the first, every Spreading Fire gains **1d6 HP** (it can go over its maximum); on a 6 it also attacks someone of the GM's choice (dodged as melee). At 0 HP it's out, though the building still burns. A [Fire Extinguisher](/compendium/weapons/fire-extinguisher) damages fires and ends On Fire with one shot.",
                        "Explosives in a damaged building can bring it down early.",
                        "Smoke after a collapse: anyone without an Anti-Smog Mask or an air supply makes **DV13 Endurance** or takes **1d6** (no armour, no ablation).",
                    ],
                },
                {
                    table: {
                        head: ["Obstacle", "Combat # (attack)", "Combat # (evasion)", "HP", "Attack"],
                        rows: [
                            ["Heavy Rubble", "12", "7", "25", "Rubble, ROF 1, 3d6"],
                            ["Collapsed Girders", "12", "— (can't evade)", "30", "Rubble, ROF 1, 3d6"],
                            ["Electrified stage or machinery", "12", "12", "20", "Electric arc, ROF 1, 4d6: reduced by armour but doesn't ablate it"],
                            ["Spreading Fire", "12", "— (DV9 to hit in melee)", "20", "Fire, ROF 1, 3d6, sets the target **On Fire (Strong)**"],
                        ],
                        num: [1, 2, 3],
                    },
                },
                { h3: "The Hot Zone {pill|Hope Reborn}" },
                {
                    list: [
                        "**Comms**: disposable cell phones don't work. An Agent call or CitiNet access gets through only on a `1d6` roll of **6**. Radio communicators work inside the Zone but struggle to reach outside it.",
                        "\"Good boots\" for the Zone means any armour of SP7+.",
                    ],
                },
                {
                    table: {
                        head: ["1d6", "Hazard (roll up to three times for a trek)"],
                        rows: [
                            ["1", "**Pitfall**: DV17 Perception spots it (warn the others to go round). Otherwise everyone who steps on it makes DV15 Athletics or falls onto sharp rubble: **6d6**. No check to climb out. A Grapple Hand or a ready Grapple Gun succeeds automatically."],
                            ["2", "**Carbon-fibre splinters**: DV13 Athletics to cross. Fail: body armour (not head) ablated by 1, or **3d6** with no body armour."],
                            ["3", "**Ash storm**: without nasal filters, an anti-smog mask or similar, as Biotoxin (DV15 Resist Torture/Drugs or **3d6** straight to HP)."],
                            ["4", "**Radioactive wind**: without a Radiation Suit or similar, **4 damage per Round** straight to HP for `1d6` Rounds (no armour, no ablation)."],
                            ["5", "**Sinkhole** of sewage and mud: DV17 Perception spots it; otherwise DV15 Athletics or fall in (no check to climb out; Grapple Hand or Gun succeeds automatically). The firearms of anyone who falls in drop one quality step (Excellent → Standard → Poor → useless) until cleaned: 10 minutes, tools (a Techtool will do), DV13 Weaponstech."],
                            ["6", "**Roving blood swarm**: a pre-war nanite fog (no NET Architecture) that clots your blood through your nose: DV15 Resist Torture/Drugs or **3d6** (no armour, no ablation). Nasal filters, an anti-smog mask or similar: immune. It attacks for 1 Round, then drifts on."],
                        ],
                        num: [0],
                    },
                },
                { p: "**Slip**: a ruined building sheds a floor's contents onto you. DV13 Local Expert (Hot Zone) or DV17 Perception reads the warning signs (+2 if you were watching for slips): reach cover and drag one other person with you. Everyone else makes **DV17 Evasion** or is hit (body; armour reduces it and is ablated if penetrated):" },
                {
                    table: {
                        head: ["1d6", "What falls", "Damage"],
                        rows: [
                            ["1–2", "A small chunk (concrete, a chair, a can of SCOP)", "2d6"],
                            ["3–4", "Something sharp (rebar, glass)", "3d6, Armor-Piercing (ablates 2)"],
                            ["5", "A big chunk (a desk, a toilet)", "4d6"],
                            ["6", "Something huge (a fridge, an exec desk, part of an AV-4)", "6d6"],
                        ],
                        num: [0],
                    },
                },
            ],
            source: "Core Rulebook pp. 180–181; Tales of the RED: Street Stories pp. 55, 60 (collapse, water); Tales of the RED: Hope Reborn pp. 30–34, 40 (obstacles), 160–162 (the Hot Zone)",
        },
        {
            id: "vehicles",
            title: "Vehicle combat",
            blocks: [
                {
                    cards: [
                        {
                            title: "Getting going",
                            blocks: [
                                {
                                    list: [
                                        "**Get in**: an Action. **Get out**: just movement.",
                                        "**Start** (needs the key) or **stop**: an Action, so you can't get in and drive off in one Turn.",
                                        "On starting, you jump to the **top of Initiative**, the vehicle's MOVE replaces yours (your own MOVE penalties don't apply), and you can't Run.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Hands",
                            blocks: [
                                { p: "One hand stays on the controls. Take it off and you Lose Control at the start of your next Turn. Interface Plugs let you drive hands-free." },
                            ],
                        },
                        {
                            title: "Basic driving",
                            blocks: [
                                { p: "**REF + Control Skill above 9**: no roll; it works like a normal Move Action at the vehicle's MOVE. Otherwise spend your Action every Turn on a DV10 `REF + Control Skill + 1d10` check or Lose Control." },
                            ],
                        },
                        {
                            title: "Losing Control",
                            tone: "threat",
                            blocks: [
                                { p: "The GM decides all your movement that Turn. Anything you hit counts as ramming it." },
                            ],
                        },
                    ],
                },
                { h3: "Maneuvers" },
                { p: "Anything riskier than basic driving, when the GM says so. Uses your **Action and Move Action**: `REF + Control Skill + 1d10` vs DV. Fail = Lose Control." },
                {
                    table: {
                        head: ["Maneuver", "DV"],
                        rows: [
                            ["Swerve", "13"],
                            ["Sharp Turn", "13"],
                            ["Emergency Stop", "13"],
                            ["Landing (air)", "13"],
                            ["Bootleg Turn", "17"],
                            ["Jump", "17"],
                            ["Aerobatic Maneuver (air)", "17"],
                        ],
                        num: [1],
                    },
                },
                { h3: "Ramming" },
                {
                    list: [
                        "Driving into anything with HP (person, cover, vehicle): **6d6 to both** sides, and **everyone involved** suffers **Whiplash** (Critical Injury), with its 5 bonus damage.",
                        "Cover or vehicle reduced to 0 HP: you keep going. Otherwise you stop. You always keep going after hitting a pedestrian; if they're still above 0 HP they can choose to end up on your vehicle.",
                        "On foot, dodge a ramming vehicle with `DEX + Evasion + 1d10` vs **DV13** (anyone can). Success: you can choose to end up on top of it.",
                    ],
                },
                { h3: "Shooting vehicles and the people in them" },
                {
                    cards: [
                        {
                            title: "The vehicle",
                            blocks: [
                                { p: "Its HP are **SDP**. At 0 it's Destroyed: no longer cover and won't move until repaired with the right Vehicle Tech Skill. Vehicles can't dodge, but you still roll against the range DV. Its SP works like a person's armour: only damage that gets through the vehicle's SP comes off its SDP (Core p.191). Core's vehicles list no SP, so they have none and every point goes to SDP; the Nomad's Armored Chassis upgrade gives SP13, not covering the glass (p.163)." },
                            ],
                        },
                        {
                            title: "Weak points",
                            blocks: [
                                { p: "Aimed Shot (−8, whole Action) at tyres, engine, fuel cap: damage through SP doubled. Melee vs a stationary vehicle hits automatically; vs a moving one, beat **DV13** with the −8 still applied." },
                            ],
                        },
                        {
                            title: "The occupants",
                            tone: "threat",
                            blocks: [
                                { p: "You can be shot through the glass, which has no HP and gives no cover (bulletproof glass is a Nomad upgrade). You can still dodge anything aimed at **you** that you could dodge on foot." },
                            ],
                        },
                    ],
                },
                { h3: "Vehicles" },
                coreVehicles(),
                {
                    p: "Repair with Land / Sea / Air Vehicle Tech: minor damage DV9, 3 hours; major DV13, 1 day; destroyed DV17, 1 week. Fail and you find out halfway that you have to start again. The book doesn't define minor and major.",
                    muted: true,
                },
                { p: "{pill|Hope Reborn} {pill|Hot Pursuit} Optional chase rules, where driving skill counts as much as speed: [Vehicle chases](/reference/vehicles#chases).", muted: true },
            ],
            source: "Core Rulebook pp. 189–192; repair p. 140; bonus damage Core FAQ v1.3 p. 5; chase pointer Tales of the RED: Hope Reborn p. 180, Hot Pursuit DLC p. 2",
        },
        {
            id: "social",
            title: "Facedowns, reputation & talking",
            blocks: [
                {
                    cards: [
                        {
                            title: "Facedown",
                            blocks: [
                                { p: "When the GM calls it, both sides roll `COOL + Reputation + 1d10` (a Reputation for cowardice counts as negative). Tie: nothing happens. The loser either **backs down** or takes **−2 to all Actions against that opponent** until they've beaten them once." },
                                { p: "{pill|Mission Kit box set}: `COOL + 1d10`, as the box set has no Reputation.", muted: true },
                            ],
                        },
                        {
                            title: "Have they heard of you?",
                            blocks: [
                                { p: "On meeting someone new, they roll `1d10`: **under** your Reputation and they know of you. Good or bad, depending on what you're known for." },
                            ],
                        },
                        {
                            title: "Earning Reputation",
                            blocks: [
                                { p: "The GM awards a Level for a deed. Most characters start at 0. A new deed only replaces your Reputation if its Level is higher, except that an uncool deed (cowardice, betrayal) can replace a good one." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Rep", "Who knows about you"],
                        rows: [
                            ["1", "Anyone who was there."],
                            ["2", "Your immediate friends."],
                            ["3", "Co-workers and casual acquaintances."],
                            ["4", "The whole local area."],
                            ["5", "People beyond your area know your name."],
                            ["6", "People beyond your area know you on sight."],
                            ["7", "A news story or two."],
                            ["8", "Regular headlines and screamsheets."],
                            ["9", "Always on the screamsheets and TV."],
                            ["10", "Known worldwide."],
                        ],
                        num: [0],
                    },
                },
                { h3: "Social skills" },
                {
                    p: "The Core Rulebook doesn't pair each social skill with a set opposing roll: the GM sets a DV, or calls an opposed check against the target's relevant `STAT + Skill + 1d10` (defender wins ties). Where the book does name one, it's below.",
                },
                {
                    table: {
                        head: ["Skill", "STAT", "What it's for", "Book notes"],
                        rows: [
                            ["Persuasion {pill|basic}", "COOL", "Convincing, persuading, influencing; talking people into what you want. Works on one person or a crowd.", "—"],
                            ["Human Perception {pill|basic}", "EMP", "Reading faces and body language: emotional state, lies, deception.", "At Base 18 you can tell roughly what they're hiding."],
                            ["Conversation {pill|basic}", "EMP", "Getting information out of someone through careful talk, without them noticing.", "—"],
                            ["Interrogation", "COOL", "Forcibly extracting information.", "Resist Torture/Drugs (WILL) is described as the skill for resisting interrogation and torture."],
                            ["Bribery", "COOL", "Knowing when to bribe, how to approach, and how much to offer.", "—"],
                            ["Trading", "COOL", "Striking a good bargain with a merchant or customer.", "—"],
                            ["Streetwise", "COOL", "Finding contraband and illegal goods, dealing with criminals, staying out of trouble in bad areas.", "—"],
                            ["Wardrobe & Style", "COOL", "The right clothes for the moment; looking cool even in a spacesuit.", "—"],
                            ["Personal Grooming", "COOL", "Grooming and styling to look your best.", "The book says it improves your chances at seduction or persuasion."],
                            ["Acting", "COOL", "Playing a role, disguise, faking emotions.", "—"],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Opposed pairs the book names",
                            blocks: [
                                {
                                    list: [
                                        "Stealth vs Perception (finding someone hiding)",
                                        "Conceal/Reveal Object hides and finds hidden objects (Perception doesn't)",
                                        "Forgery is usually opposed by Forgery",
                                        "Facedown: COOL + Reputation each side",
                                    ],
                                },
                            ],
                            tone: "note",
                        },
                        {
                            title: "Drugs that help (and hurt)",
                            blocks: [
                                { p: "**Smash** gives +2 to Conversation, Human Perception, Persuasion, Acting, Dance and Contortionist for 4 hours; addiction turns that into −2. See [Street drugs](#drugs)." },
                            ],
                            tone: "threat",
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 82–84, 131–141, 193–194; box-set note Edgerunners Mission Kit p. 15",
        },
        {
            id: "skills",
            title: "Skill list",
            blocks: [
                {
                    p: "{warn|x2} skills cost double to buy and raise. {pill|basic} skills everyone has at 2 or more. Skills you must specialise: Language (a language), Local Expert (one neighbourhood), Science (a field), Play Instrument (an instrument), Martial Arts (a form). Each specialty is bought as a **separate Skill**, not added together (Core FAQ v1.3).",
                },
                { p: "{pill|Mission Kit box set} lists a subset of these with the same STATs, but throws with REF; in play it's DEX, as here.", muted: true },
                { h3: "Awareness" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Concentration {pill|basic}", "WILL", "Focus, memory, keeping your head under fire. Resists Suppressive Fire."],
                            ["Conceal/Reveal Object", "INT", "Hiding objects (weapons under clothes) and finding hidden ones."],
                            ["Lip Reading", "INT", "Reading what someone says from their lips."],
                            ["Perception {pill|basic}", "INT", "Spotting clues, traps and people using Stealth (not hidden objects)."],
                            ["Tracking", "INT", "Following a trail."],
                        ],
                    },
                },
                { h3: "Body" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Athletics {pill|basic}", "DEX", "Jumping, climbing, swimming, lifting, throwing: also thrown weapons and grenades."],
                            ["Contortionist", "DEX", "Slipping cuffs and bindings, squeezing into tight spaces."],
                            ["Dance", "DEX", "Dancing at a professional level."],
                            ["Endurance", "WILL", "Harsh conditions and hardship; going without food, sleep or water."],
                            ["Resist Torture/Drugs", "WILL", "Resisting interrogation, torture, drugs and poisons."],
                            ["Stealth {pill|basic}", "DEX", "Moving quietly, hiding, doing things discreetly. Opposed by Perception."],
                        ],
                    },
                },
                { h3: "Control" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Drive Land Vehicle", "REF", "Cars and bikes."],
                            ["Pilot Air Vehicle {warn|x2}", "REF", "AVs, helicopters, gyrocopters."],
                            ["Pilot Sea Vehicle", "REF", "Boats."],
                            ["Riding", "REF", "Riding an animal trained for it."],
                        ],
                    },
                },
                { h3: "Education" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Accounting", "INT", "Books, budgets, false books and spotting them."],
                            ["Animal Handling", "INT", "Handling, training and caring for animals."],
                            ["Bureaucracy", "INT", "Working a bureaucracy: who to talk to, getting information out of it."],
                            ["Business", "INT", "Business practice, supply and demand, management, sales."],
                            ["Composition", "INT", "Writing songs, articles or stories professionally."],
                            ["Criminology", "INT", "Fingerprints, ballistics, evidence, police records."],
                            ["Cryptography", "INT", "Encrypting and decoding messages."],
                            ["Deduction", "INT", "Leaping from clues to a non-obvious conclusion or diagnosis."],
                            ["Education {pill|basic}", "INT", "General schooling: reading, writing, maths, history."],
                            ["Gamble", "INT", "Figuring odds and winning games of chance."],
                            ["Language", "INT", "Speaking a language. Everyone has Streetslang 2+, plus 4 in a cultural language."],
                            ["Library Search", "INT", "Databases, Data Pools, libraries."],
                            ["Local Expert {pill|basic}", "INT", "One neighbourhood: its places, factions and agendas."],
                            ["Science", "INT", "A field of science: experiments, papers, hypotheses."],
                            ["Tactics", "INT", "Directing a large-scale battle and predicting the enemy."],
                            ["Wilderness Survival", "INT", "Living comfortably in the wild."],
                        ],
                    },
                },
                { h3: "Fighting" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Brawling {pill|basic}", "DEX", "Unarmed fighting; starting and resisting grapples."],
                            ["Evasion {pill|basic}", "DEX", "Dodging melee; with REF 8+ also dodging ranged attacks."],
                            ["Martial Arts {warn|x2}", "DEX", "Fighting in a form (Aikido, Karate, Judo, Taekwondo), each learned separately."],
                            ["Melee Weapon", "DEX", "Knives, clubs, swords, anything you swing or stab with."],
                        ],
                    },
                },
                { h3: "Performance" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Acting", "COOL", "Roles, disguises, faking moods."],
                            ["Play Instrument", "TECH", "Playing an instrument (or singing) professionally."],
                        ],
                    },
                },
                { h3: "Ranged weapons" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Archery", "REF", "Bows and crossbows."],
                            ["Autofire {warn|x2}", "REF", "Autofire and Suppressive Fire with SMGs and assault rifles."],
                            ["Handgun", "REF", "Pistols, and SMGs on single shot."],
                            ["Heavy Weapons {warn|x2}", "REF", "Grenade and rocket launchers, railguns."],
                            ["Shoulder Arms", "REF", "Rifles, shotguns, sniper rifles."],
                        ],
                    },
                },
                { h3: "Social" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Bribery", "COOL", "When, how and how much to bribe."],
                            ["Conversation {pill|basic}", "EMP", "Drawing out information without alerting them."],
                            ["Human Perception {pill|basic}", "EMP", "Reading emotions; spotting lies."],
                            ["Interrogation", "COOL", "Forcibly extracting information."],
                            ["Persuasion {pill|basic}", "COOL", "Convincing and influencing people."],
                            ["Personal Grooming", "COOL", "Looking your best."],
                            ["Streetwise", "COOL", "Contraband, criminal contacts, bad neighbourhoods."],
                            ["Trading", "COOL", "Haggling."],
                            ["Wardrobe & Style", "COOL", "Dressing right for the occasion."],
                        ],
                    },
                },
                { h3: "Technique" },
                {
                    table: {
                        head: ["Skill", "STAT", "For"],
                        rows: [
                            ["Air Vehicle Tech", "TECH", "Repairing air vehicles."],
                            ["Basic Tech", "TECH", "Simple electronic and mechanical devices; anything no other Tech skill covers."],
                            ["Cybertech", "TECH", "Cyberware: repairs, and Quick Fixes / Treatments to cyber body parts."],
                            ["Demolitions {warn|x2}", "TECH", "Setting and defusing explosives."],
                            ["Electronics/Security Tech {warn|x2}", "TECH", "Computers, cyberdecks, security systems, bugs, tripwires."],
                            ["First Aid {pill|basic}", "TECH", "Stabilizing and Quick Fixing common Critical Injuries."],
                            ["Forgery", "TECH", "Making and spotting false documents and IDs."],
                            ["Land Vehicle Tech", "TECH", "Repairing land vehicles."],
                            ["Paint/Draw/Sculpt", "TECH", "Professional art."],
                            ["Paramedic {warn|x2}", "TECH", "Stabilizing; Quick Fixing and Treating all Critical Injuries that don't need Surgery."],
                            ["Photography/Film", "TECH", "Photos, video, braindance."],
                            ["Pick Lock", "TECH", "Non-electronic locks."],
                            ["Pick Pocket", "TECH", "Lifting items from people; shoplifting."],
                            ["Sea Vehicle Tech", "TECH", "Repairing sea vehicles."],
                            ["Weaponstech", "TECH", "Repairing and maintaining weapons."],
                        ],
                    },
                },
                { p: "Surgery and Medical Tech exist only through the Medtech's Role Ability.", muted: true },
                { h3: "Repairing an item" },
                {
                    table: {
                        head: ["Item's price category", "DV", "Time"],
                        rows: [
                            ["Cheap / Everyday", "9", "1 hour"],
                            ["Costly", "13", "6 hours"],
                            ["Premium", "17", "1 day"],
                            ["Expensive", "21", "1 week"],
                            ["Very Expensive", "24", "2 weeks"],
                            ["Luxury", "29", "1 month"],
                            ["Super Luxury", "29", "1 month per 10,000eb"],
                        ],
                        num: [1],
                    },
                },
                { p: "Using the relevant TECH skill, to perfect condition; anything no other TECH skill covers (armour, for one) is Basic Tech. No parts to pay for, only the time. Fail and halfway through you realise you have to start again.", muted: true },
            ],
            source: "Core Rulebook pp. 82–85, 130–141; Core FAQ v1.3 p. 10; box-set note Edgerunners Mission Kit pp. 2–3, 11",
        },
        {
            id: "drugs",
            title: "Street drugs",
            blocks: [
                {
                    p: "Dosing takes an Action with an Airhypo (or a melee attack on an unwilling target: a hit doses instead of damaging). The Primary Effect is automatic. When it ends, roll `WILL + Resist Torture/Drugs + 1d10` vs the Secondary Effect DV; fail and the Secondary Effect is permanent and you're addicted until therapy. Extra doses extend the Primary Effect by its full duration.",
                },
                itemBlock("drugs", { filter: (e) => ["black-lace", "blue-glass", "boost", "smash", "synthcoke", "immunoblockers"].includes(e.id), columns: ["Effect", "Secondary", "Lasts"], text: false }),                { p: "Supplement drugs (Black Chrome, Interface RED's Red and White Lace, Piranha Smash and the rest) are in [the drugs table](/compendium/drugs); combat drugs also under [Gear: drugs](/reference/gear#drugs).", muted: true },
            ],
            source: "Core Rulebook pp. 227–229; Edgerunners Mission Kit p. 30 (Immunoblockers)",
        },
        {
            id: "humanity",
            title: "Humanity",
            blocks: [
                {
                    p: "Humanity = EMP × 10. Every time Humanity Loss drops the tens digit, your EMP drops to match (44 → 39 takes EMP 4 → 3). Most loss comes from cyberware; replacing a lost part with a clone or Medical-grade cyberware costs none.",
                },
                {
                    table: {
                        head: ["EMP", "Result"],
                        rows: [
                            ["3+", "Fine."],
                            ["2", "Borderline dissociative disorder. Roleplay it."],
                            ["1", "Borderline cyberpsychosis: at least 3 Hare Psychopathy traits."],
                            ["0", "Cyberpsychosis: at least 5 traits."],
                            ["0, Humanity negative", "Extreme cyberpsychosis: the GM plays your character until Humanity is positive again."],
                        ],
                        num: [0],
                    },
                },
                { p: "The Hare traits: a grandiose sense of self, a need for stimulation, cunning and manipulation, no remorse or guilt, callousness and lack of empathy, poor behavioural control, impulsivity, failing to accept responsibility, criminal versatility.", muted: true },
                {
                    table: {
                        head: ["Trauma", "Example", "Loss"],
                        rows: [
                            ["Physical incident", "Torture", "1d6"],
                            ["Mental incident", "Witnessing a horrific death or mutilation", "1d6"],
                            ["Long-term mental stress", "Kidnapping, imprisonment, long abuse", "2d6"],
                            ["Long-term environmental stress", "Starvation, a war zone, a month in constant danger", "2d6"],
                        ],
                        num: [2],
                    },
                },
                { h3: "Humanity Loss and Gain {warn|Mission Kit}" },
                {
                    p: "Updates and expands the trauma table above. Incidents count when they happen. Long Term Environmental Effects are worked out at the start of each month, Loss and Gain together, after you pay your Lifestyle. Gain never takes you above your therapy maximum. The lists are examples.",
                },
                {
                    table: {
                        head: ["Incident", "Humanity Loss", "Humanity Gain"],
                        rows: [
                            ["1d6", "Witnessing, taking part in or suffering torture. Murderous ideation. Your first credible death threat. Treated unjustly by a justice system. Robbed on the street or at home.", "Defeating a hated enemy who wronged you. Catharsis from a symbolic victory. Reconciling with estranged family. Making a true friend."],
                            ["2d6", "Witnessing a particularly gruesome killing. Killing for the first time. Extreme physical or mental trauma. A loved one dying away from you.", "Your actions save a life. Once a week: a day doing nothing but partying with up to ten friends, spending at least 1,000eb between you (may attract attention)."],
                            ["3d6", "Taking part in the murder of an innocent. Witnessing the murder or violent death of a loved one.", "A major life-affirming event: engagement, marriage, adoption, childbirth, a dream fulfilled. Once a month: a day partying hard with up to ten friends, at least 10,000eb between you (probably attracts attention)."],
                        ],
                    },
                },
                {
                    table: {
                        head: ["Each month", "Humanity Loss", "Humanity Gain"],
                        rows: [
                            ["1d6", "Choosing a Kibble Lifestyle this month. Last month: a Non-Fresh Food/Good Prepak Lifestyle spent mostly in a major city (information overload); mostly sleeping in a Cube Hotel; working directly or indirectly for a Corp.", "Last month: meaningful time with at least one true friend; time with your family (found or otherwise); a week off just relaxing (no downtime activities, not healing HP or Critical Injuries); most of it outside the big cities without hardship."],
                            ["2d6", "Last month: a loved one died and you haven't held a ceremony yet; Mortally Wounded once, or Seriously Wounded three or more times; imprisoned more than a week; starvation.", "Last month: a Fresh Food Lifestyle; mostly sleeping in a Corporate Conapt or better."],
                            ["3d6", "Last month: trapped more than a week in a war zone (anywhere worse than a Combat Zone) or a long-term disaster area.", "Four or more Gain effects at once (not counting this one) while qualifying for fewer than three Loss effects: the good life."],
                        ],
                    },
                },
                { h3: "Therapy" },
                { p: "Pay the listed cost, or a Medtech uses Medical Tech and buys only the materials (Biotechnica sells them). One full week doing nothing else, then a roll vs the DV; failure wastes the week and materials. Medtechs can't treat themselves." },
                {
                    table: {
                        head: ["Therapy", "Cost", "Materials", "DV", "Effect"],
                        rows: [
                            ["Standard Humanity Loss", "500eb", "100eb", "15", "Regain 2d6 Humanity."],
                            ["Extreme Humanity Loss", "1,000eb", "500eb", "17", "Regain 4d6 Humanity."],
                            ["Addiction", "1,000eb", "500eb", "15", "Cured of one addiction, but you auto-fail that drug's Secondary Effect roll for a year."],
                        ],
                        num: [3],
                    },
                },
                { p: "Each piece of cyberware lowers your maximum Humanity by 2 (borgware by 4; cyberware with 0 Humanity Loss doesn't count).", muted: true },
                { p: "Uninstall cyberware and put it back in later and you take its Humanity Loss **again**, except Chipware and Quick Change Mount arms. Reattaching a severed cyberlimb isn't reinstalling. (Core FAQ v1.3)", muted: true },
            ],
            source: "Core Rulebook pp. 80, 229–232 (Hare traits p. 232); reinstalling Core FAQ v1.3 p. 6; Edgerunners Mission Kit pp. 26, 28–29 (Humanity Loss and Gain)",
        },
        {
            id: "maintenance",
            title: "Damaged gear & maintenance {pill|IR5}",
            blocks: [
                { p: "Optional rules from *Breaking Your Stuff*: gear becomes Damaged and can malfunction; your Lifestyle covers maintenance up to a price, anything dearer needs a monthly check. Some Roles get an edge (Tech, Solo, Lawman, Netrunner, Media, Rockerboy) or skip it for Role gear (Exec, Medtech, Nomad). Full rules: [Breaking your stuff](/reference/gear#breaking)." },
            ],
            source: "Interface RED vol. 5 pp. 4–12 (Breaking Your Stuff)",
        },
        {
            id: "flash-of-luck",
            title: "Flash of Luck {pill|Hope Reborn}",
            blocks: [
                { p: "Optional, against hours of planning: spend LUCK to retcon something your character did earlier into existence. The GM allows it only where it adds to the game; it can be too strong in combat-heavy missions." },
                {
                    list: [
                        "Once per **Beat**, at most **three times per Mission**, per player. In combat it takes an **Action**.",
                        "Spend the LUCK, then say what you did, when, and how it helps now.",
                        "You still **pay the money** (gear bought, bribes paid, up to the level's maximum) and **pass any Checks** it needed.",
                        "Couldn't have bought it (GM's call or the economy rules): the LUCK comes back.",
                        "Failed a Check: the flashback still happened, you just failed it. No retry; the LUCK and the use are spent.",
                        "The GM vetoes anything too strong or impossible: no sugar in the tank of a car you couldn't have known would race, no sniper rifle hidden in a skintight bodysuit.",
                    ],
                },
                {
                    table: {
                        head: ["Flashback", "Max spending", "LUCK"],
                        rows: [
                            ["**Simple**: a task or coincidence that could easily have happened \"on camera\" in an earlier Beat (you asked a Lifepath friend to be at the club; you bought an Air Pistol at last session's Night Market)", "100eb", "2"],
                            ["**Unlikely**: it couldn't have happened on camera (the guard plays in your weekly poker game; you stashed a rifle in a club you've never been seen in)", "500eb", "4"],
                            ["**Improbable**: remarkable foreknowledge or luck (you beta-tested this model of safe; you once saw the club owner's exploitable gambling habit)", "1,000eb", "8"],
                        ],
                        num: [1, 2],
                    },
                },
                { p: "Example: 2 LUCK, 100eb and a DV15 Electronics/Security Tech check to have wired a remote cut-off into the building's lights on the way in.", muted: true },
            ],
            source: "Tales of the RED: Hope Reborn pp. 186–187; reprinted in the Going Quiet DLC pp. 2–3",
        },
        {
            id: "investigation",
            title: "Investigations {pill|IR5}",
            blocks: [
                { p: "Optional system from *Did Someone Say Murder?*: the GM builds a Mystery with Clues; the Crew rolls Evidence Checks to wear it down. Each Mystery has a **Goal** (the end state) and a **Complexity** (its HP): at Complexity 0 the Crew has everything it needs to solve it." },
                {
                    cards: [
                        {
                            title: "Focus",
                            blocks: [
                                { p: "A new derived stat: **10 + 5 × (INT and WILL averaged, round up)**, the same maths as HP. At 0 you can't make Evidence Checks. One pool for every mystery you're on. A day of rest (no Hustle, no Role Ability) restores INT + WILL Focus; a DV15 Concentration Check adds 5 more." },
                            ],
                        },
                        {
                            title: "Evidence Check",
                            blocks: [
                                { p: "A Skill Check vs the Clue's DV, once per Clue per person per day, and only with a reason to think it's a clue: no \"is this a clue?\" fishing. It takes as long as the GM says (an Action to glance over a scene, a full day of research). Success: roll the Clue's damage, minus its Obfuscation, off the Mystery's Complexity. Failure: take its Focus damage. A 1 that fails is a Fumble and can make things worse (Fumble Recovery doesn't help). One success collects the Clue for the Crew, but everyone who failed still takes the Focus damage. Failed? Retry on a later day; the DV or Obfuscation may have changed." },
                            ],
                        },
                        {
                            title: "Stuck?",
                            tone: "note",
                            blocks: [
                                { p: "DV15 Deduction for a hint where the next Clue might be: 1d6 Focus either way." },
                            ],
                        },
                    ],
                },
                { h3: "Clues" },
                {
                    table: {
                        head: ["Clue", "Skills", "Damage", "On a failure"],
                        rows: [
                            ["Auditing", "Accounting, Bureaucracy", "3d6", "2d6 Focus"],
                            ["Autopsy", "Paramedic, Surgery", "4d6", "3d6 Focus; Fumble: body damaged, −4 to further checks on it"],
                            ["Chemical Analysis", "Basic Tech, a Science", "3d6", "2d6 Focus; Fumble: sample destroyed"],
                            ["Deciphering", "Cryptography", "2d6", "1d6 Focus"],
                            ["Digital Scavenging", "Electronics/Security Tech", "4d6", "3d6 Focus; Fumble: device Destroyed"],
                            ["Forensics", "Criminology, Deduction", "4d6", "3d6 Focus; Fumble: key evidence Destroyed Beyond Repair"],
                            ["Gossip", "Conversation, Persuasion, Streetwise", "2d6", "1d6 Focus"],
                            ["Interrogation", "Human Perception, Interrogation", "3d6", "2d6 Focus; Fumble: nobody in the Crew can retry it"],
                            ["Observation", "Human Perception, Perception", "2d6", "1d6 Focus"],
                            ["Research", "Education, Library Search", "2d6", "1d6 Focus"],
                            ["Tailing", "Stealth", "3d6", "2d6 Focus; Fumble: the subject turns aggressive or scared"],
                            ["Tracking", "Tracking", "2d6", "1d6 Focus"],
                        ],
                        num: [2],
                    },
                },
                { p: "These are examples; a Player can argue for another Skill.", muted: true },
                { h3: "Complexity and Obfuscation" },
                {
                    table: {
                        head: ["Complexity", "HP", "For example"],
                        rows: [
                            ["Easy", "25", "One part of a Mission: where's the next Night Market?"],
                            ["Average", "50", "The core of one Mission: who killed our Fixer?"],
                            ["Challenging", "100", "Spread over several Missions: who hired the assassin?"],
                            ["Difficult", "150", "An important campaign subplot, or a personal one (a Lifepath lover gone missing)."],
                            ["Legendary", "200", "Underpins the whole campaign."],
                        ],
                        num: [1],
                    },
                },
                {
                    table: {
                        head: ["Obfuscation", "Minus damage", "For example"],
                        rows: [
                            ["None", "0", "A witness who saw it moments after; a complete, good recording."],
                            ["Light", "2", "A witness who was drunk or high at the time; a clear but partial recording."],
                            ["Heavy", "4", "Heard it from an actual witness; a complete but poor recording."],
                            ["Near Total", "6", "Heard a rumour; a poor, incomplete recording."],
                        ],
                        num: [1],
                    },
                },
                { p: "Obfuscation works like SP on the Clue's damage.", muted: true },
                { h3: "Obstacles" },
                {
                    p: "Something in the way of the investigation, resolved with one Skill Check at the GM's DV or a whole Beat of checks. Overcome it: **1d6 Focus**. Fail: **2d6 Focus**. Only when it fits. Kinds: **Authority** (Corps or the powerful get in the way), **Cultural Disputes** (customs hide the information), **Digital** (data locked in hard NET Architectures), **Distraction** (another event pulls focus), **Fatigue**, **Legal** (cops or peacekeepers deny access), **Location** (remote, hard to reach), **Misdirection** (the case drowned in digital gossip), **Missing Clue** (not available yet: a witness you can only reach tomorrow, or you're looking in the wrong place), **Social Engineering** (someone is steering the flow of information), **Technological Issues** (tech that's hard to interface with), **Territory Disputes** (gangs or violence keep you out), **Ticking Clock** (a deadline, known or not).",
                },
                {
                    cards: [
                        {
                            title: "Red Herrings",
                            tone: "threat",
                            blocks: [
                                { p: "Never presented as an Obstacle: you make an Evidence Check on it. Beat the DV and you know it isn't a Clue (for this Mystery). Fail and you're only told you haven't worked it out, and take Focus damage as for a failed Evidence Check." },
                            ],
                        },
                        {
                            title: "Solved it before your character?",
                            tone: "note",
                            blocks: [
                                { p: "The GM may still want more evidence (the authorities or your employer need it to act), drop the Complexity to 0, or change the question (\"who killed the DJ?\" becomes \"where is the killer hiding?\"). Wrong accusations are allowed, and the GM needn't tell you." },
                            ],
                        },
                        {
                            title: "Long-term mysteries",
                            blocks: [
                                { p: "A side-project mystery can run at one Evidence Check a week. Clues can be part of a gig's pay." },
                            ],
                        },
                        {
                            title: "Useful chrome",
                            tone: "ok",
                            blocks: [
                                { p: "Olfactory Boost, Chemical Analyzer, and skill chips for Criminology, Deduction or Tracking. [Cyberware](/reference/cyberware)" },
                            ],
                        },
                    ],
                },
            ],
            source: "Interface RED vol. 5 pp. 63–68 (Did Someone Say Murder?)",
        },
        {
            id: "achievements",
            title: "Achievements {pill|IR4}",
            blocks: [
                { p: "Optional: the Crew earns each Achievement once and spends it on a d10 reroll or a Mystery Box. The list and the boxes: [Achievements and loot boxes](/reference/gear#loot)." },
            ],
            source: "Interface RED vol. 4 pp. 24–28 (Achievements and Loot Boxes)",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, pp. 29, 40–53 (making a character, Lifepath), 72–79 (STATs, derived STATs)",
        "Core Rulebook pp. 79–90 (hit points, Humanity, skill list, buying Skills)",
        "Core Rulebook pp. 95, 104–105, 110–111, 118–119 (starting money, cyberware at creation, selling out for chrome)",
        "Core Rulebook pp. 91–97 (weapons and armour)",
        "Core Rulebook pp. 125–141, 150 (Getting it Done: actions, skill checks, skill descriptions, repair, pharmaceuticals)",
        "Core Rulebook pp. 167–194 (Friday Night Firefight: combat, damage, vehicles, reputation, facedowns)",
        "Core Rulebook pp. 219–232 (Trauma Team: wounds, healing, Trauma Team coverage, hospitals, street drugs, therapy, cyberpsychosis)",
        "Core Rulebook pp. 342–347 (weapon quality, ammunition)",
        "Cyberpunk RED Core Rulebook FAQ v1.3 (roll table, ambushes, dodging, area attacks, Critical Injuries, reinstalling cyberware, skill specialties, repairs)",
        "Edgerunners Mission Kit, rulebook pp. 2–15 (box-set skills, combat, wounds, facedowns: noted only), 19–24 (lifepath), 25–29 (the 2070s: Neuroports, Role Tweaks, expanded availability, Humanity Loss and Gain), 30–31 (Immunoblockers, Rebuilds, Improved Smart Ammunition), 35–36 (Neuroport); rules reference sheets",
        "Interface RED vol. 3 p. 52 (Complementary Skill tips)",
        "Interface RED vol. 4 pp. 24–28 (Achievements and Loot Boxes), pp. 74–83 (Cyberfists of Fury)",
        "Interface RED vol. 5 pp. 4–12 (Breaking Your Stuff), pp. 63–68 (Did Someone Say Murder?)",
        "Tales of the RED: Street Stories pp. 55, 60 (collapsing structures, debris-choked water)",
        "Tales of the RED: Hope Reborn pp. 30–34, 40 (obstacles as opponents), 160–162 (Hot Zone hazards), 180 (vehicle chases, pointer), 186–187 (Flash of Luck)",
        "Going Quiet DLC pp. 2–3 (Flash of Luck, reprinted); Hot Pursuit DLC p. 2 (chases, pointer)",
    ],
};
