import type { RefContent } from './types';

const STATS = ["1d6", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "MOVE", "BODY", "EMP"];
const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

export const exec: RefContent = {
    eyebrow: "Cyberpunk RED · Teamwork",
    blurb: "Teamwork by rank: the suit, the Conapt, Trauma Team cover and up to three Team Members, with how to roll them up and how to keep them loyal, plus the Exec hustle, your lifepath and starting package.",
    sections: [
        {
            id: "ability",
            title: "Teamwork",
            blocks: [
                {
                    p: "You build a team of company people who help you get things done, legal or not, morale permitting, and the Corporation houses and insures you. Characters start at Rank 4.",
                },
                {
                    table: {
                        head: ["Rank", "You get"],
                        rows: [
                            ["1", "**Signing bonus**: a Businesswear Jacket, Top, Bottom and Footwear that mark you as business elite. Reselling them raises suspicion."],
                            ["2", "**Corporate Conapt**, rent free while you're with the Corporation."],
                            ["3", "**First Team Member.**"],
                            ["4", "Nothing new."],
                            ["5", "**Second Team Member.**"],
                            ["6", "**Trauma Team Silver** cover, paid monthly by the Corporation."],
                            ["7", "Housing upgraded to a **Beaverville House** in the Executive Zone."],
                            ["8", "Cover upgraded to **Trauma Team Executive**."],
                            ["9", "**Third Team Member** (the maximum)."],
                            ["10", "Housing upgraded to a **Beaverville McMansion** in the Executive Zone or a **Luxury Penthouse** in the Corporate Zone."],
                        ],
                        num: [0],
                    },
                },
                {
                    cards: [
                        {
                            title: "Housing",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "No rent or fees, but you still buy your own **Lifestyle** every month. An Exec starts in a Corporate Conapt on Good Prepak (600eb a month), the first month paid. Join another Corporation and it makes the same offer and pays to move your stuff.",
                                },
                            ],
                        },
                        {
                            title: "Health plan",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "Silver (worth 500eb a month): Treatments needing Surgery are charged at hospital rates, or they do what they can with Paramedic and drop you at a hospital. Executive (1,000eb a month): Surgery included. A new Corporation extends the same cover.",
                                },
                            ],
                        },
                        {
                            title: "Fired?",
                            tone: "note",
                            blocks: [
                                {
                                    p: "Nothing about your Role Ability changes. A skilled Exec is in demand and has a new gig within a week; work out with the GM who hires you. And how much revenge you want on the old one.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "The places" },
                {
                    table: {
                        head: ["Housing", "Rank", "What it is"],
                        rows: [
                            ["Corporate Conapt", "2", "Corporate Zone, a Corp-controlled building. 2 bedrooms, 2 bathrooms, balcony, laundry in unit, 2 protected parking spaces. Corp surveillance in every room but the bathrooms; tampering is a 50eb fine if found (the washing machine is known to spoil the audio)."],
                            ["Beaverville House", "7", "Executive Zone, Lazarus-patrolled suburb. 2 floors, 3 bedrooms, maid service, 4 security badges for the bullet train to the Corporate Zone. Can't be rented; 200,000eb to buy."],
                            ["Beaverville McMansion", "10", "As the House, but 3 floors, 4 bedrooms, 5 bathrooms, four-car garage, helipad, gym, pool, real grass. 500,000eb to buy."],
                            ["Luxury Penthouse", "10", "Rooftop in the Corporate Zone. 4 bedrooms over 2 floors, private roof with pool and helipad, 4 protected parking spaces by private elevator, maid service. 15,000eb a month to rent, 150,000eb to buy."],
                        ],
                        num: [1],
                    },
                },
            ],
            source: "Core Rulebook pp. 36, 105, 153, 223–224, 377–380",
        },
        {
            id: "missionkit",
            title: "2070s Role Tweak {warn|Mission Kit}",
            blocks: [
                {
                    cards: [
                        {
                            title: "Reach from Rank 4",
                            tone: "ok",
                            blocks: [
                                { p: "From **Teamwork Rank 4** you can source **Expensive** (500eb) items piece by piece, even when they're otherwise unavailable." },
                            ],
                        },
                    ],
                },
                { p: "Core: only a Fixer's Operator Reach sources items that are otherwise unavailable. In the 2070s anyone can also buy straight from a manufacturer or licensed dealer at **double** the price, unless the item is custom, one of a kind, or the GM says no; nobody will buy it off you at that price. [Mission Kit rules](/reference/general#missionkit)", muted: true },
            ],
            source: "Edgerunners Mission Kit p. 25 (2070s Role Tweaks), p. 26 (expanded availability)",
        },
        {
            id: "team",
            title: "Team Members",
            blocks: [
                {
                    p: "Built like Player Characters, chosen by job; HR hires them and the roll decides their STATs. One at Rank 3, another at 5 and at 9: three at most.",
                },
                {
                    cards: [
                        {
                            title: "How they differ from PCs",
                            blocks: [
                                {
                                    list: ["They never improve their Skills.", "HP worked out and healed like a PC's.", "The GM runs them; an order only goes through on a [Loyalty Save](#loyalty).", "No armour but Light Armorjack. Company Policy."],
                                },
                            ],
                        },
                        {
                            title: "Losing one",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "HR repossesses their gear and sends a replacement next session: new STATs, starting Loyalty **1** (they heard what happened), and **200eb** in hiring fees (bribes) to HR.",
                                },
                            ],
                        },
                    ],
                },
                { h3: "Rolling one up" },
                {
                    steps: [
                        "Pick the job from the [roster](#roster), and a cover job if you like (nobody needs to know you keep a Netrunner).",
                        "Roll `1d6` and take that row of STATs. Work out HP, Mortally Wounded and Death Save as for a PC. Don't lower EMP for cyberware; that's already factored in.",
                        "Write down the job's standard company package of Skills, cyberware and gear.",
                        "Starting Loyalty: `1d6 + 1`.",
                    ],
                },
            ],
            source: "Core Rulebook pp. 154–155",
        },
        {
            id: "loyalty",
            title: "Loyalty",
            blocks: [
                {
                    cards: [
                        {
                            title: "Loyalty Save",
                            blocks: [
                                {
                                    p: "Whenever you give a Team Member a task, the GM rolls `1d6` under their current Loyalty. Fail: they may refuse, botch it, or otherwise turn on you.",
                                },
                            ],
                        },
                        {
                            title: "At 0 or below",
                            tone: "threat",
                            blocks: [
                                {
                                    p: "They actively try to betray you to your enemies. Still below 0 at the end of a session: they complain to HR and transfer, or quit if refused. Either way they're gone (see Losing one).",
                                },
                            ],
                        },
                        {
                            title: "Limits",
                            tone: "note",
                            blocks: [
                                {
                                    p: "Capped at 10 between sessions; no limit during a session. You have to work at it every session: a session with no gain costs 1.",
                                },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Gain Loyalty", "Gain"],
                        rows: [
                            ["Compliment their work (overuse it in a week and it stops working)", "+1"],
                            ["A bonus or perk worth at least 200eb", "+4"],
                            ["Support them against Management", "+4"],
                            ["Give them a 20% cut of your earnings for a job", "+6"],
                            ["Paid time off, for an entire session", "+6"],
                            ["Risk physical harm for them", "+8"],
                        ],
                        num: [1],
                    },
                },
                {
                    table: {
                        head: ["Lose Loyalty", "Loss"],
                        rows: [
                            ["Gain no Loyalty with them during an entire session", "−1"],
                            ["Berate or chew out them or their work", "−2"],
                            ["Ignore their contribution to a job; forget their birthday", "−4"],
                            ["Don't come through with a promised bonus or perk", "−6"],
                            ["Throw them under the bus to Management", "−6"],
                            ["Abandon them under fire", "−8"],
                        ],
                        num: [1],
                    },
                },
                {
                    p: "Ignoring their contribution and forgetting their birthday share one −4 row in the book.",
                    muted: true,
                },
            ],
            source: "Core Rulebook p. 154",
        },
        {
            id: "roster",
            title: "Team roster",
            blocks: [
                { p: "Roll `1d6` for the STAT row. Every job comes with Light Armorjack (SP11) and a Very Heavy Pistol with 50 basic rounds; Skills, cyberware and gear are the company's standard package.", muted: true },
                { h3: "Company Bodyguard" },
                { p: "Cover: Escort, Personal Trainer. True job: protects you when things get dangerous." },
                {
                    table: {
                        head: STATS,
                        rows: [
                            ["1", "3", "7", "7", "4", "7", "6", "4", "8", "4"],
                            ["2", "5", "8", "6", "2", "7", "8", "4", "8", "2"],
                            ["3", "4", "8", "5", "3", "7", "8", "6", "6", "3"],
                            ["4", "4", "7", "8", "4", "7", "7", "4", "7", "2"],
                            ["5", "3", "8", "5", "2", "8", "7", "4", "6", "7"],
                            ["6", "5", "7", "7", "2", "7", "6", "5", "7", "4"],
                        ],
                        num: ALL,
                    },
                },
                {
                    list: [
                        "**+6**: Handgun, Brawling. **+4**: Athletics, Evasion, Interrogation, Perception, Resist Torture/Drugs, Tactics. **+2**: Concentration, Conversation, Education, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Persuasion, Stealth.",
                        "**Cyberware**: Enhanced Antibodies, Subdermal Armor (SP11), Cyberaudio Suite, Internal Agent, Homing Tracer.",
                        "**Gear**: Agent, Light Armorjack (SP11), Very Heavy Pistol, 50 basic VH Pistol rounds.",
                    ],
                },
                { h3: "Company Covert Operative" },
                { p: "Cover: Personal Assistant, Stylist. True job: keeps your hands clean." },
                {
                    table: {
                        head: STATS,
                        rows: [
                            ["1", "4", "8", "5", "4", "6", "8", "5", "7", "3"],
                            ["2", "3", "8", "6", "2", "8", "6", "6", "6", "5"],
                            ["3", "6", "7", "5", "5", "7", "6", "3", "7", "4"],
                            ["4", "5", "6", "5", "3", "6", "8", "7", "6", "4"],
                            ["5", "3", "8", "4", "4", "8", "7", "4", "8", "4"],
                            ["6", "5", "8", "3", "7", "7", "8", "3", "6", "3"],
                        ],
                        num: ALL,
                    },
                },
                {
                    list: [
                        "**+6**: Handgun, Stealth. **+4**: Bribery, Bureaucracy, Business, Evasion, Human Perception, Pick Lock, Streetwise, Trading, Wardrobe & Style. **+2**: Athletics, Brawling, Concentration, Conversation, Education, First Aid, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion.",
                        "**Cyberware**: Cybereyes with paired Low Light/Infrared/UV, Color Shift; Cyberarm with Grapple Hand, Popup Ranged Weapon (Very Heavy Pistol), Realskinn Covering.",
                        "**Gear**: Agent, Light Armorjack (SP11), Very Heavy Pistol, 50 basic VH Pistol rounds.",
                    ],
                },
                { h3: "Company Driver" },
                { p: "Cover: Valet, Personal Driver. True job: drives, pilots and maintains the Team's vehicles." },
                {
                    table: {
                        head: STATS,
                        rows: [
                            ["1", "5", "8", "6", "4", "6", "5", "6", "5", "5"],
                            ["2", "5", "7", "7", "5", "5", "7", "4", "7", "3"],
                            ["3", "6", "8", "8", "4", "7", "4", "5", "6", "2"],
                            ["4", "8", "7", "4", "5", "4", "7", "5", "6", "4"],
                            ["5", "7", "8", "3", "5", "7", "6", "4", "6", "4"],
                            ["6", "6", "8", "6", "6", "8", "5", "3", "5", "3"],
                        ],
                        num: ALL,
                    },
                },
                {
                    list: [
                        "**+6**: Drive Land Vehicle, Handgun. **+4**: Brawling, Endurance, Evasion, Land Vehicle Tech, Pilot Air Vehicle, Pilot Sea Vehicle, Sea Vehicle Tech, Stealth, Tracking. **+2**: Athletics, Concentration, Conversation, Education, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion.",
                        "**Cyberware**: Radar/Sonar Implant, Cyberaudio Suite, Internal Agent, Homing Tracer, Radar Detector.",
                        "**Gear**: Light Armorjack (SP11), Very Heavy Pistol, Compact Groundcar with Seating Upgrade, 50 basic VH Pistol rounds.",
                    ],
                },
                { h3: "Company Netrunner" },
                { p: "Cover: I.T. Engineer, Research Specialist. True job: netrunning and information gathering." },
                {
                    table: {
                        head: STATS,
                        rows: [
                            ["1", "6", "7", "8", "7", "5", "4", "5", "5", "3"],
                            ["2", "7", "8", "4", "6", "8", "3", "4", "6", "4"],
                            ["3", "5", "6", "8", "8", "6", "6", "4", "4", "3"],
                            ["4", "7", "8", "5", "6", "4", "4", "6", "5", "5"],
                            ["5", "5", "8", "8", "5", "5", "3", "6", "4", "6"],
                            ["6", "8", "7", "6", "6", "4", "7", "4", "4", "4"],
                        ],
                        num: ALL,
                    },
                },
                {
                    list: [
                        "**+4**: Basic Tech, Cryptography, Cybertech, Education, Electronics/Security Tech (x2), Forgery, Library Search, Handgun, Stealth. **+2**: Interface (Netrunner Role Ability), Athletics, Brawling, Concentration, Conversation, Evasion, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion.",
                        "**Cyberware**: Neural Link, Chipware Socket, Pain Editor, Interface Plugs, Cybereyes with Virtuality.",
                        "**Gear**: Agent, Light Armorjack (SP11), Cyberdeck (7 slots: Sword, Sword, Killer, Worm, Worm, Armor), Very Heavy Pistol, 50 basic VH Pistol rounds.",
                    ],
                },
                { h3: "Company Technician" },
                { p: "Cover: I.T. Engineer, Intern. True job: repairs the Team's gear and weapons." },
                {
                    table: {
                        head: STATS,
                        rows: [
                            ["1", "8", "8", "5", "7", "3", "4", "4", "5", "6"],
                            ["2", "8", "7", "6", "8", "3", "5", "5", "4", "4"],
                            ["3", "8", "6", "5", "8", "4", "3", "3", "7", "6"],
                            ["4", "8", "8", "5", "7", "4", "4", "4", "5", "5"],
                            ["5", "7", "7", "3", "7", "5", "3", "6", "6", "3"],
                            ["6", "7", "8", "5", "8", "6", "3", "3", "5", "5"],
                        ],
                        num: ALL,
                    },
                },
                {
                    list: [
                        "**+6**: Basic Tech, Cybertech, Electronics/Security Tech (x2). **+4**: Education, Handgun, Weaponstech (x2). **+2**: Athletics, Brawling, Concentration, Conversation, Evasion, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion, Stealth.",
                        "**Cyberware**: Tool Hand, Cyberaudio Suite, Internal Agent, Bug Detector, Audio Recorder.",
                        "**Gear**: Light Armorjack (SP11), Very Heavy Pistol, 50 basic VH Pistol rounds.",
                    ],
                },
            ],
            source: "Core Rulebook pp. 155–157",
        },
        {
            id: "hustle",
            title: "Money and crew",
            blocks: [
                { p: "With a full seven days free, hustle: roll `1d6` and take the pay for your Rank." },
                {
                    table: {
                        head: ["1d6", "That week", "Rank 1–4", "Rank 5–7", "Rank 8–10"],
                        rows: [
                            ["1", "A moderate success on a project earned a reward bonus.", "300eb", "500eb", "800eb"],
                            ["2", "Nothing much happened; Corporate was unimpressed. Lost a bonus.", "0eb", "100eb", "300eb"],
                            ["3", "Collected a paycheck and that was it.", "200eb", "300eb", "600eb"],
                            ["4", "Got dirt on a rival and used it to score a bonus.", "300eb", "500eb", "800eb"],
                            ["5", "A major project success; a bonus from the Head Office.", "300eb", "500eb", "800eb"],
                            ["6", "Took out a legitimate target threatening a job and took their funding.", "200eb", "300eb", "600eb"],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                { h3: "A Neocorporate team" },
                {
                    p: "Works out of the Corporation's offices or security areas: one or more Execs (an executive and an assistant), a Netrunner for intrusion and systems, a Fixer for Street contacts, a Tech (medical or mechanical) and two or three Solos for the fighting.",
                },
            ],
            source: "Core Rulebook pp. 384, 390",
        },
        {
            id: "lifepath",
            title: "Exec lifepath",
            blocks: [
                { p: "Roll or choose on each." },
                { h3: "What kind of Corp do you work for? (`1d10`)" },
                {
                    table: {
                        head: ["1d10", "Corp"],
                        rows: [
                            ["1", "Financial"],
                            ["2", "Media and Communications"],
                            ["3", "Cybertech and Medical Technologies"],
                            ["4", "Pharmaceuticals and Biotech"],
                            ["5", "Food, Clothing or other General Consumables"],
                            ["6", "Energy Production"],
                            ["7", "Personal Electronics and Robotics"],
                            ["8", "Corporate Services"],
                            ["9", "Consumer Services"],
                            ["10", "Real Estate and Construction"],
                        ],
                        num: [0],
                    },
                },
                {
                    table: {
                        head: ["Question (`1d6`)", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Your division", "Procurement", "Manufacturing", "Research and Development", "Human Resources", "Public Affairs / Publicity / Advertising", "Mergers and Acquisitions"],
                            ["How good or bad is your Corp", "Always works for good, fully ethical", "A fair and honest business, all the time", "Rarely slips into unethical things", "Bends the rules to get what it needs", "Ruthless and profit-centred; does some bad things", "Totally evil: illegal and unethical all the time"],
                            ["Where it's based", "One city", "Several cities", "Statewide", "National", "International, offices in a few major cities", "International, offices everywhere"],
                            ["Who's gunning for your group", "A rival Corp in the same industry", "Law enforcement is watching you", "Local Media want to bring you down", "Divisions of your own company feuding", "Local government doesn't like your Corp", "International Corps eyeing you for a hostile takeover"],
                            ["Current state with your Boss", "Mentors you; watch out for their enemies", "Gives you a free hand and doesn't want to know", "A micromanager who meddles in your work", "A psycho: unpredictable outbursts, quiet paranoia", "Cool, and watches your back against rivals", "Threatened by your rise and planning to knife you"],
                        ],
                    },
                },
                { p: "Execs and Lawmen in a punk game: decide where yours fits among edgerunners. Using the Crew for their own ends, a kid made good caught between two worlds, or a dreamer changing the system from inside: all good stories.", muted: true },
            ],
            source: "Core Rulebook pp. 63–64",
        },
        {
            id: "starting",
            title: "Starting out {pill|Streetrat · Edgerunner}",
            blocks: [
                {
                    p: "**Streetrat**: roll `1d10` and copy that row of STATs as written (no moving them round), and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills, but you spread **86 points** among them yourself, each Skill 2 to 6. Both start at Teamwork 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.",
                },
                {
                    table: {
                        head: ["1d10", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"],
                        rows: [
                            ["1", "8", "5", "5", "3", "8", "6", "6", "5", "5", "7"],
                            ["2", "8", "6", "6", "4", "7", "6", "7", "7", "5", "7"],
                            ["3", "8", "7", "6", "3", "8", "6", "7", "6", "4", "5"],
                            ["4", "8", "5", "7", "5", "6", "5", "6", "5", "5", "7"],
                            ["5", "7", "7", "6", "5", "8", "5", "7", "7", "5", "6"],
                            ["6", "5", "7", "7", "3", "6", "7", "6", "5", "5", "7"],
                            ["7", "6", "6", "7", "5", "8", "7", "6", "7", "4", "6"],
                            ["8", "6", "7", "7", "3", "7", "5", "7", "5", "5", "7"],
                            ["9", "7", "6", "7", "5", "7", "5", "7", "6", "5", "5"],
                            ["10", "7", "7", "5", "5", "8", "6", "6", "7", "4", "7"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        "**Skills, Streetrat levels**. **6**: Accounting, Bureaucracy, Business, Conversation, Deduction, Education, Evasion, Handgun, Human Perception, Lip Reading, Persuasion. **4**: Personal Grooming. **2**: Athletics, Brawling, Concentration, First Aid, Language (Streetslang), Local Expert (Your Home), Perception, Stealth.",
                        "**Weapons and armour**: [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol), 50 [Basic](/compendium/ammo/basic-ammunition) VH Pistol rounds, [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).",
                        "**Cyberware**: [Biomonitor](/compendium/cyberware/biomonitor) or [Techhair](/compendium/cyberware/techhair), [Cyberaudio Suite](/compendium/cyberware/cyberaudio-suite), [Internal Agent](/compendium/cyberware/internal-agent), [Toxin Binders](/compendium/cyberware/toxin-binders) or [Nasal Filters](/compendium/cyberware/nasal-filters). **12 Humanity Loss** already worked out: −2 EMP from the row you rolled.",
                        "**Outfit**: [starting gear and fashion](/reference/gear#outfit). **Housing**: the rent-free Corporate Conapt from [Teamwork](#ability), on Good Prepak, this month paid.",
                    ],
                },
                { p: "Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. Items: [weapons](/compendium/weapons), [cyberware](/compendium/cyberware).", muted: true },
            ],
            source: "Core Rulebook pp. 41–42, 76, 86–88, 98, 105, 117",
        },
        {
            id: "pointers",
            title: "Pointers",
            blocks: [
                {
                    list: [
                        "**Trauma Team** arrives in `1d6` Rounds and goes to the top of Initiative. Calling is an Action, unless your card is registered on an Agent with a linked Biomonitor, which calls for you when you drop below your BODY in HP or lose a body part. Cover can be used for one friend instead of yourself, not two. [Healing](/reference/general#healing)",
                        "**Team Members in a fight** use the normal combat rules, HP and wounds like a PC. [Wounds](/reference/general#wounds)",
                        "**Social skills** an Exec leans on: Bureaucracy, Business, Persuasion, Human Perception. [Skills](/reference/general#skills), [Facedown](/reference/general#social)",
                        "{pill|IR5} With the optional [maintenance rules](/reference/general#maintenance), gear your employer assigns the team never needs maintaining.",
                        "{pill|IR5} [Investigations](/reference/general#investigation): Auditing clues use Accounting or Bureaucracy (3d6).",
                    ],
                },
            ],
            source: "Core Rulebook pp. 223–224; Interface RED vol. 5 pp. 6, 65",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, p. 36 (the Role), pp. 153–157 (Teamwork, Team Members, Loyalty)",
        "Core Rulebook p. 105 (Exec starting housing), pp. 377–380 (Lifestyle, housing), pp. 223–224 (Trauma Team)",
        "Core Rulebook p. 384 (the Hustle), p. 390 (Neocorporate teams)",
        "Core Rulebook pp. 63–64 (Exec lifepath), pp. 41–42, 76, 86–88, 98, 117 (Streetrat and Edgerunner templates)",
        "Interface RED vol. 5 p. 6 (Breaking Your Stuff), p. 65 (Did Someone Say Murder?)",
        "Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, expanded availability)",
    ],
};
