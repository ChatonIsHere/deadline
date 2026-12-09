import { itemBlock } from './from-compendium';
import type { RefContent } from './types';

// Rules every character uses, whatever their role (fighting is on the Combat page): Core Rulebook with the official FAQ, the Edgerunners Mission Kit's carryovers for Core games, plus optional rules from Interface RED, Tales of the RED and the DLCs (tagged).
export const general: RefContent = {
    eyebrow: "Cyberpunk RED · Everyone",
    blurb: "Skill checks, making a character and the Lifepath, facedowns and reputation, the full skill list, street drugs, Humanity and damaged gear, with the official FAQ rulings and the Edgerunners Mission Kit's 2070s carryovers; plus optional rules: investigations, Flash of Luck and Achievements. Fighting has its own page, Combat.",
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
                            ["Its gear", "Power, Smart and Tech guns, Rebuilds, Improved Smart Ammunition (a Power gun's crits +5 bonus damage; a charged Tech gun halves SP), its cyberware, Immunoblockers.", "[Ranged](/reference/combat#ranged), [Weapons](/reference/weapons), [Drugs](#drugs)"],
                        ],
                    },
                },
                { h3: "Box set only {pill|Mission Kit box set}" },
                {
                    table: {
                        head: ["Rule", "Box-set version (not in play)", "Core Rulebook (in play)", "More"],
                        rows: [
                            ["Get Up", "\"Replaces a Character's Move Action\": you'd keep your Action.", "An Action.", "[Actions](/reference/combat#actions)"],
                            ["Throwing", "`REF + Athletics + 1d10`, always ROF 1; thrown melee weapons can be Aimed.", "`DEX + Athletics + 1d10` vs the Grenade Launcher DVs (16 / 15 / 15, the same numbers).", "[Grenades](/reference/combat#explosives)"],
                            ["Grapple throw", "Called **Slam**.", "Called Throw; same effect.", "[Melee](/reference/combat#melee)"],
                            ["Missed explosive", "Lands in another square within range, GM's choice.", "Lands within the 10 × 10 m area around the target.", "[Grenades](/reference/combat#explosives)"],
                            ["Shotgun shells", "Targets behind cover aren't hit, but the cover takes the damage.", "Every target you can see within 6 m in front of you.", "[Ranged](/reference/combat#ranged)"],
                            ["Leaning out of cover", "Exposed for the whole Attack Action; anyone Holding an Action against you shoots first.", "Not covered.", "[Cover](/reference/combat#armor)"],
                            ["Ambush", "A free Stealth Round: one ROF 1 attack each, melee auto-hits, the GM may allow an outright kill of a minor target.", "Ambushers Hold and fire together, then Initiative; a silent kill needs 0 HP and a failed Death Save (FAQ).", "[Combat time](/reference/combat#turn)"],
                            ["Seriously Wounded", "At or below half HP.", "Below half HP (round up).", "[Wounds](/reference/combat#wounds)"],
                            ["Mortally Wounded", "At 0 HP, and HP go no lower; any further damage is a Critical Injury.", "Below 1 HP; every melee or ranged hit is a Critical Injury and +1 to the Death Save penalty.", "[Wounds](/reference/combat#wounds)"],
                            ["Critical Injury tables", "`1d6`, six injuries each.", "`2d6`, eleven each.", "[Wounds](/reference/combat#wounds)"],
                            ["Quick Fix", "Lasts until sunrise the next day.", "Lasts the rest of the day.", "[Healing](/reference/combat#healing)"],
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
