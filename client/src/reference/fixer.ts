import type { RefPage } from './types';

export const fixer: RefPage = {
    slug: "fixer",
    title: "Fixer",
    eyebrow: "Cyberpunk RED · Operator",
    blurb: "Operator by rank, the Haggle roll and its deals, what you can source, selling loot and the price categories, and running Night and Midnight Markets with the full generator tables.",
    sections: [
        {
            id: "ability",
            title: "Operator",
            blocks: [
                {
                    p: "You know the black market and the social codes of The Street's hundreds of cultures, and you keep a web of contacts and clients. Characters start at Rank 4.",
                },
                {
                    table: {
                        head: ["Rank", "Contacts & clients", "Reach", "Haggle deal", "Grease"],
                        rows: [
                            ["1–2", "Local honcho, gang lord, neighbourhood leadership", "Cheap and Everyday items", "10% more or less than market price, buying or selling", "Your immediate neighbourhood, including all local gangs"],
                            ["3–4", "City gang honcho, minor politician, Corp Exec, well-known local", "Up to Expensive", "Buy 5 or more of the same item, get one more free", "Get along well with 1 other culture in your area, plus one of its languages at Skill Level 4"],
                            ["5–6", "Major City player, City politico, neighbourhood celebrity", "Still up to Expensive. Once a month, with other Fixers of your rank, set up a **Night Market**; at one you helped organise, up to Super Luxury","Push the pay per person for a Job up 20%", "Get along perfectly with 2 more cultures (3 in total), plus a language for each at Level 4"],
                            ["7–8", "Local Corp president, mayor or City manager, local celebrity", "Up to Very Expensive", "A Luxury or Super Luxury item: half now, half in a month. Miss the second payment and nobody does this deal with you again.", "Blend in perfectly with 3 more cultures (6 in total), plus a language for each at Level 4"],
                            ["9", "Divisional Corp head, state or City zone politico, well-known celebrity", "Up to Luxury. You can set up a **Midnight Market** inside your Night Market.", "20% more or less than market price, buying or selling", "Many cultures in your area, and Corporate and government agencies too"],
                            ["10", "Major world leader, major Corporation head, world-famous celebrity", "Up to Super Luxury", "Double the pay per person for a Dangerous Job", "Almost any group, even tight ones: secret societies, cults, exclusive clubs"],
                        ],
                        num: [0],
                    },
                },
                {
                    p: "Contacts: who you can reach for goods, favours or information (you still pay for them). Reach: the highest price category you can **always** source for clients, piece by piece, even when it's otherwise unavailable. Grease: blending in, knowing each group's language, codes and status marks. You get **one language per culture** you gain, each from that culture, at Level 4: never one you already have Levels in, never the same one twice. Rank 5–6's everyday Reach stays at Expensive (Core FAQ v1.3).",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 38, 159–161; Reach and Grease Core FAQ v1.3 pp. 7, 9",
        },
        {
            id: "haggle",
            title: "Haggling",
            blocks: [
                {
                    steps: [
                        "Roll `COOL + Trading + Operator + 1d10` vs their `COOL + Trading + 1d10` (plus their Operator Rank if they're a Fixer).",
                        "Win: make **one** deal from your Rank or any lower Rank.",
                        "Only one Fixer deal per transaction.",
                    ],
                },
                {
                    table: {
                        head: ["Deal", "From Rank", "Effect"],
                        rows: [
                            ["10% off / on", "1", "Buy for 10% less or sell for 10% more than market price."],
                            ["One free", "3", "Buying 5 or more of the same item, get one more free."],
                            ["Job pay +20%", "5", "Negotiate the pay per person for a Job up 20%."],
                            ["Pay later", "7", "Luxury or Super Luxury item: half now, half in a month. Default once and nobody offers it again."],
                            ["20% off / on", "9", "Buy for 20% less or sell for 20% more than market price."],
                            ["Double danger pay", "10", "Double the pay per person for a Dangerous Job."],
                        ],
                        num: [1],
                    },
                },
            ],
            source: "Core Rulebook pp. 159–161",
        },
        {
            id: "sourcing",
            title: "Finding gear",
            blocks: [
                {
                    p: "There's no roll to find an item in the Core Rulebook: within your Reach you **always** find a place to source it for a client, piece by piece. Above it you need a Night Market.",
                },
                {
                    table: {
                        head: ["Who's buying", "Can get"],
                        rows: [
                            ["No Fixer, no Night Market", "Up to Premium only. \"If it's Expensive and you don't know a Fixer, forget about getting it at all.\""],
                            ["Operator 1–2", "Cheap and Everyday"],
                            ["Operator 3–4", "Up to Expensive"],
                            ["Operator 5–6", "Up to Expensive (500eb); anything, Super Luxury included, at a Night Market you helped set up"],
                            ["Operator 7–8", "Up to Very Expensive"],
                            ["Operator 9", "Up to Luxury"],
                            ["Operator 10", "Up to Super Luxury"],
                            ["At a Night Market you didn't set up", "Any price category, for a short time, but only what the [generator](#nightmarket) put on the shelves. Fixer or not, you're just a customer."],
                        ],
                    },
                },
                {
                    p: "The FAQ puts it in eb: no Fixer, 100eb or less (from a vendit or a street stall); Operator 3, 500eb; 7, 1,000eb; 9, 5,000eb; 10, anything. One-of-a-kind items need a Midnight Market. (Core FAQ v1.3)",
                    muted: true,
                },
                {
                    cards: [
                        {
                            title: "Non-Fixers",
                            tone: "note",
                            blocks: [
                                {
                                    p: "**Streetwise** (COOL): where to get illegal and contraband things, and who the best Fixer in the neighbourhood is. **Trading** (COOL): striking a good bargain. To find a Night Market, ask around or get your local Fixer to hook you up.",
                                },
                            ],
                        },
                        {
                            title: "Fixer-only stock",
                            tone: "ok",
                            blocks: [
                                {
                                    p: "NET Architectures, the Black ICE and Demons that go in them, and Control Node Defenses are only sold at a Night Market with Personal Electronics, run by a Fixer of **Rank 4 or higher**.",
                                },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 139, 159–161, 217–218, 337, 385; Core FAQ v1.3 pp. 6–7",
        },
        {
            id: "selling",
            title: "Selling loot",
            blocks: [
                {
                    p: "Working gear sells for its **listed cost**: new or used doesn't matter in the Time of the Red, only working or broken. Three ways to sell:",
                },
                {
                    table: {
                        head: ["Route", "How it goes"],
                        rows: [
                            ["To a Fixer", "Your `COOL + Trading + your Operator Rank (if any) + 1d10` vs their `COOL + Trading + Operator + 1d10`. You win: full price. They win: 10–20% less, depending on their Rank, and they resell it 10–20% higher."],
                            ["On consignment", "The Fixer sells it for a fee: a typical Operator 4 Fixer is Professional Services (Good), 100eb an hour; the GM says how long it takes."],
                            ["Barter", "Trade straight across at a Night Market stall, item for item at full value, nobody taking a cut."],
                        ],
                    },
                },
                { h3: "Damaged and broken gear {pill|IR5}" },
                {
                    list: [
                        "With the optional maintenance rules, **Damaged** gear a buyer knows about sells one price category lower (a Damaged assault rifle: 100eb). Few Fixers buy Damaged items worth 20eb or less.",
                        "Some Fixers buy **Destroyed** gear two categories lower (50eb for that rifle); few touch Destroyed Beyond Repair.",
                        "A Fixer with **Operator 4+** spots Damaged gear automatically, unless someone disguised it (usually with Forgery).",
                    ],
                },
            ],
            source: "Core FAQ v1.3 pp. 7–8; Interface RED vol. 5 p. 5 (Breaking Your Stuff)",
        },
        {
            id: "prices",
            title: "Price categories",
            blocks: [
                {
                    table: {
                        head: ["Category", "Market price"],
                        rows: [
                            ["Cheap", "10eb"],
                            ["Everyday", "20eb"],
                            ["Costly", "50eb"],
                            ["Premium", "100eb"],
                            ["Expensive", "500eb"],
                            ["Very Expensive", "1,000eb"],
                            ["Luxury", "5,000eb"],
                            ["Super Luxury", "10,000eb and up"],
                        ],
                        num: [1],
                    },
                },
                {
                    p: "Every item falls into one of the eight. The economy sets the market price; if you aren't a Fixer, forget about getting it cheaper.",
                    muted: true,
                },
            ],
            source: "Core Rulebook p. 385",
        },
        {
            id: "nightmarket",
            title: "Night Markets",
            blocks: [
                {
                    p: "Mobile swap meets on trailers, vehicles and shipping containers, popping up whenever a good shipment comes in. Some last a few hours, some come back to the same site; the best need connections or access codes just to find. Fixers of Rank 5+ can set one up **once a month** together with other Fixers of their rank.",
                },
                { h3: "Generating one" },
                {
                    steps: [
                        "Roll `1d6` twice on Type of Goods for the market's two categories. Reroll a repeat.",
                        "For each category, roll `1d10`: how many types of item it has.",
                        "Roll `d100` that many times on that category's column. Reroll repeats.",
                        "An item with several Quality Ratings is there in all of them. This is a list of what's on offer, not the full inventory.",
                    ],
                },
                {
                    table: {
                        head: ["1d6", "Type of goods", "Notes"],
                        rows: [
                            ["1", "Food and Drugs", "Processed food, fresh vegetables, live animals, sometimes fresh street drugs."],
                            ["2", "Personal Electronics", "Gizmos and gadgets; Black ICE at the shadier stalls."],
                            ["3", "Weapons and Armor", "Everything you need to cause some chaos."],
                            ["4", "Cyberware", "Any Foundational Cyberware an Option needs is on sale too. Not installed at the market: the seller sends you to their Ripperdoc for a free installation."],
                            ["5", "Clothing and Fashionware", "The hottest street fashion. Fashionware can be installed at the market."],
                            ["6", "Survival Gear", "Practical gear for the Time of the Red."],
                        ],
                        num: [0],
                    },
                },
                { h3: "On the shelves (d100)" },
                {
                    table: {
                        head: ["d100", "Food and Drugs", "Personal Electronics", "Weapons and Armor"],
                        rows: [
                            ["01–05", "Canned Goods 10eb", "Agent 100eb", "Medium Pistol 50eb"],
                            ["06–10", "Packaged Goods 10eb", "Programs or Hardware of 100eb or less", "Heavy or Very Heavy Pistol 100eb"],
                            ["11–15", "Frozen Goods 10eb", "Audio Recorder 100eb", "SMG 100eb"],
                            ["16–20", "Bags of Grain 20eb", "Bug Detector 500eb", "Heavy SMG 100eb"],
                            ["21–25", "Kibble Pack 10eb", "Chemical Analyzer 1,000eb", "Shotgun 500eb"],
                            ["26–30", "Bags of Prepak 20eb", "Computer 50eb", "Assault Rifle 500eb"],
                            ["31–35", "Street Drugs of 20eb or less", "Cyberdeck 500eb", "Sniper Rifle 500eb"],
                            ["36–40", "Poor Quality Alcohol 10eb", "Disposable Cell Phone 50eb", "Bows or Crossbow 100eb"],
                            ["41–45", "Alcohol 20eb", "Electric Guitar or other instrument 500eb", "Grenade or Rocket Launcher 500eb"],
                            ["46–50", "Excellent Quality Alcohol 100eb", "Programs or Hardware of exactly 500eb", "Ammunition of 500eb or less"],
                            ["51–55", "MRE 10eb", "Medscanner 1,000eb", "A single Exotic Weapon of the GM's choice"],
                            ["56–60", "Live Chicken 50eb", "Homing Tracer 500eb", "Light Melee Weapon 50eb"],
                            ["61–65", "Live Fish 50eb", "Radio Communicator 100eb", "Medium Melee Weapon 50eb"],
                            ["66–70", "Fresh Fruits 50eb", "Techscanner 1,000eb", "Heavy Melee Weapon 100eb"],
                            ["71–75", "Fresh Vegetables 50eb", "Smart Glasses 500eb", "Very Heavy Melee Weapon (100eb here; 500eb in the Appendix)"],
                            ["76–80", "Root Vegetables 20eb", "Radar Detector 500eb", "Armor of 100eb or less"],
                            ["81–85", "Live Pigs 100eb", "Scrambler/Descrambler 500eb", "Armor of exactly 500eb"],
                            ["86–90", "Exotic Fruits 100eb", "Radio Scanner/Music Player 50eb", "Armor of exactly 1,000eb"],
                            ["91–95", "Exotic Vegetables 100eb", "Braindance Viewer 1,000eb", "Weapon Attachments of 100eb or less"],
                            ["96–100", "Street Drugs of exactly 50eb", "Virtuality Goggles 100eb", "Weapon Attachments of 500eb or more"],
                        ],
                    },
                },
                {
                    table: {
                        head: ["d100", "Cyberware", "Clothing and Fashionware", "Survival Gear"],
                        rows: [
                            ["01–05", "Cybereye 100eb", "Bag Lady Chic", "Anti-Smog Breathing Mask 20eb"],
                            ["06–10", "Cyberaudio Suite 500eb", "Gang Colors", "Auto Level Dampening Ear Protectors 1,000eb"],
                            ["11–15", "Neural Link 500eb", "Generic Chic", "Binoculars 50eb"],
                            ["16–20", "Cyberarm 500eb", "Bohemian", "Carryall 20eb"],
                            ["21–25", "Cyberleg 100eb", "Leisurewear", "Flashlight 20eb"],
                            ["26–30", "External Cyberware of exactly 1,000eb", "Nomad Leathers", "Duct Tape 20eb"],
                            ["31–35", "External Cyberware of 500eb or less", "Asia Pop", "Inflatable Bed & Sleep-bag 20eb"],
                            ["36–40", "Internal Cyberware of exactly 1,000eb", "Urban Flash", "Lock Picking Set 20eb"],
                            ["41–45", "Internal Cyberware of 500eb or less", "Businesswear", "Handcuffs 50eb"],
                            ["46–50", "Cybereye Option of exactly 1,000eb", "High Fashion", "Medtech Bag 100eb"],
                            ["51–55", "Cybereye Option of 500eb or less", "Biomonitor 100eb", "Tent and Camping Equipment 50eb"],
                            ["56–60", "Cyberaudio Option of exactly 1,000eb", "Chemskin 100eb", "Rope (60 m/yds) 20eb"],
                            ["61–65", "Cyberaudio Option of 500eb or less", "EMP Threading 10eb", "Techtool 100eb"],
                            ["66–70", "Neuralware Option of exactly 1,000eb", "Light Tattoo 100eb", "Personal CarePak 20eb"],
                            ["71–75", "Neuralware Option of 500eb or less", "Shift Tacts 100eb", "Radiation Suit 1,000eb"],
                            ["76–80", "Cyberlimb Option of exactly 1,000eb", "Skinwatch 100eb", "Road Flare 10eb"],
                            ["81–85", "Cyberlimb Option of 500eb or less", "Techhair 100eb", "Grapple Gun 100eb"],
                            ["86–90", "Fashionware of the GM's choice", "Generic Chic", "Tech Bag 500eb"],
                            ["91–95", "Borgware of the GM's choice", "Leisurewear", "Shovel or Axe 50eb"],
                            ["96–100", "Any Cyberware of the GM's choice", "Gang Colors", "Airhypo 50eb"],
                        ],
                    },
                },
                {
                    p: "Clothing styles carry no single price: each piece (top, jacket, footwear…) is priced by style in the Appendix. Everything sold at a Night Market is listed in the Night Market Appendix from p. 340.",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 337–340",
        },
        {
            id: "midnight",
            title: "Midnight Markets",
            blocks: [
                {
                    cards: [
                        {
                            title: "Setting one up",
                            blocks: [
                                { p: "**Operator 9+** only, set up inside a Night Market you're running. Invitation only, for the extremely wealthy, powerful or influential." },
                            ],
                        },
                        {
                            title: "What's there",
                            tone: "ok",
                            blocks: [
                                { p: "`1d10 + 5` rare, sought-after items of the GM's choice. The velvet painting is a Night Market find; the Mona Lisa is Midnight Market." },
                            ],
                        },
                        {
                            title: "Who's there",
                            tone: "threat",
                            blocks: [
                                { p: "The leadership of the criminal underworld, making deals, discussing operations and recruiting new blood. You need to be a real badass to earn an invitation." },
                            ],
                        },
                    ],
                },
            ],
            source: "Core Rulebook pp. 161, 340",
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
                            ["1", "Got a Media some information for a good bribe.", "200eb", "300eb", "600eb"],
                            ["2", "Got a Rocker a good gig for your 12% fee.", "200eb", "300eb", "600eb"],
                            ["3", "Helped a client find an item they needed and took a cut.", "200eb", "300eb", "600eb"],
                            ["4", "A deal went south; keeping your head down till it blows over.", "0eb", "100eb", "300eb"],
                            ["5", "Got a Solo or Netrunner a profitable job; took your agency fee.", "200eb", "300eb", "600eb"],
                            ["6", "Brought in a rare, illegal or very hard to get item for a client.", "300eb", "500eb", "800eb"],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                {
                    p: "In the book's crews the Fixer is the manager of a band, handles contracts for mercs, Street contacts for a Corporate team, in-town negotiations for a Nomad pack, and the Vice Squad for Lawmen.",
                },
                {
                    table: {
                        head: ["Job", "Resistance", "Pay per person"],
                        rows: [
                            ["Easy", "Not expected. But you never know.", "500eb"],
                            ["Typical", "Expected, but you can prepare for it.", "1,000eb"],
                            ["Dangerous", "Overwhelming. Without heavy preparation, you die.", "2,000eb"],
                        ],
                        num: [2],
                    },
                },
                { p: "Best-case guideline pay; your Haggle deals at Rank 5 and 10 work on these numbers.", muted: true },
                { h3: "Mercenary Missions {pill|IR5}" },
                {
                    p: "For the optional Mercenary Level (*Solo of Fortune 2045*). Operator negotiates Mission pay the same way it does Job pay. The operational budget is handed over at the start; nothing bought with it, or left of it, is yours to keep. Every Mission survived counts as at least a successful one for Group IP.",
                },
                {
                    table: {
                        head: ["Mission", "Resistance", "Operational budget (per person)", "Pay (per person)"],
                        rows: [
                            ["\"Easy\"", "Organized, armed resistance expected.", "1,000–5,000eb", "3,000–4,000eb"],
                            ["Typical", "Entrenched and far more numerous, but you have tactical advantages.", "2,000–7,000eb", "4,000–7,000eb"],
                            ["Dangerous", "Outnumbered, outclassed, outgunned.", "10,000–30,000eb", "6,000–9,000eb"],
                        ],
                    },
                },
                { p: "The Dangerous budget is printed as \"10,0000 to 30,000eb\"; 10,000 is the likely intent.", muted: true },
            ],
            source: "Core Rulebook pp. 381, 384, 390–392; Interface RED vol. 5 p. 108 (Solo of Fortune 2045)",
        },
        {
            id: "pointers",
            title: "Pointers",
            blocks: [
                {
                    list: [
                        "**Trading** and **Streetwise** are the Skills behind Haggle and street dealing; Persuasion, Bribery and Human Perception for the rest. [Skills](/reference/general#skills)",
                        "**Facedown** when a deal turns into a stare-down: `COOL + Reputation + 1d10`. [Reputation and Facedown](/reference/general#social)",
                        "Operator is a Role Ability, Rank 1–10; it adds to the Haggle roll.",
                    ],
                },
            ],
            source: "Core Rulebook pp. 139, 193–194",
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook, p. 38 (the Role), pp. 159–161 (Operator)",
        "Core Rulebook pp. 337–340 (Night Markets, Midnight Markets, Night Market Appendix), p. 385 (price categories)",
        "Core Rulebook pp. 381, 384 (Jobs, the Hustle), pp. 390–392 (teams), pp. 217–218 (buying NET Architectures), p. 139 (Streetwise, Trading)",
        "Cyberpunk RED Core Rulebook FAQ v1.3, pp. 6–9 (what you can source, Night Markets, selling loot, Grease languages)",
        "Interface RED vol. 5 p. 5 (Breaking Your Stuff), p. 108 (Solo of Fortune 2045)",
    ],
};
