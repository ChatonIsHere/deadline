import type { RefContent } from './types';

export const fixer: RefContent = {
    eyebrow: "Cyberpunk RED · Operator",
    blurb: "Operator by rank with the Mission Kit's 2070s reach, the Haggle roll and its deals, what you (and other Roles) can source, selling loot and the price categories, running Night and Midnight Markets with the full generator tables, and Black Chrome's six ready-made markets with what each booth stocks and the vendors at Mister K's; plus the Fixer lifepath and the Streetrat starting package.",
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
                        head: ["Rank", "Contacts & clients", "Reach {warn|Mission Kit}", "Haggle deal", "Grease"],
                        rows: [
                            ["1–2", "Local honcho, gang lord, neighbourhood leadership", "Up to Expensive", "10% more or less than market price, buying or selling", "Your immediate neighbourhood, including all local gangs"],
                            ["3–4", "City gang honcho, minor politician, Corp Exec, well-known local", "Up to Expensive at 3; up to **Very Expensive** from 4", "Buy 5 or more of the same item, get one more free", "Get along well with 1 other culture in your area, plus one of its languages at Skill Level 4"],
                            ["5–6", "Major City player, City politico, neighbourhood celebrity", "Up to Very Expensive. Once a month, with other Fixers of your rank, set up a **Night Market**; at one you helped organise, up to Super Luxury","Push the pay per person for a Job up 20%", "Get along perfectly with 2 more cultures (3 in total), plus a language for each at Level 4"],
                            ["7–8", "Local Corp president, mayor or City manager, local celebrity", "Up to **Luxury**", "A Luxury or Super Luxury item: half now, half in a month. Miss the second payment and nobody does this deal with you again.", "Blend in perfectly with 3 more cultures (6 in total), plus a language for each at Level 4"],
                            ["9", "Divisional Corp head, state or City zone politico, well-known celebrity", "Up to **Super Luxury**. You can set up a **Midnight Market** inside your Night Market.", "20% more or less than market price, buying or selling", "Many cultures in your area, and Corporate and government agencies too"],
                            ["10", "Major world leader, major Corporation head, world-famous celebrity", "Up to Super Luxury", "Double the pay per person for a Dangerous Job", "Almost any group, even tight ones: secret societies, cults, exclusive clubs"],
                        ],
                        num: [0],
                    },
                },
                {
                    callout: "**2070s Role Tweak {warn|Mission Kit}**: Reach starts at Expensive from Operator Rank 1, Very Expensive at Rank 4, Luxury at Rank 7, Super Luxury at Rank 9. This is the table's rule. Night Markets (Rank 5) and Midnight Markets (Rank 9) are unchanged.",
                },
                {
                    p: "Contacts: who you can reach for goods, favours or information (you still pay for them). Reach: the highest price category you can **always** source for clients, piece by piece, even when it's otherwise unavailable. Grease: blending in, knowing each group's language, codes and status marks. You get **one language per culture** you gain, each from that culture, at Level 4: never one you already have Levels in, never the same one twice.",
                    muted: true,
                },
                {
                    p: "Core Reach, for comparison: Rank 1–2 Cheap and Everyday; 3–6 up to Expensive (the FAQ confirms 5–6 stays at Expensive outside your own Night Market); 7–8 Very Expensive; 9 Luxury; 10 Super Luxury.",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 38, 159–161; Reach and Grease Core FAQ v1.3 pp. 7, 9; Reach Edgerunners Mission Kit p. 25 (2070s Role Tweaks)",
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
                    p: "There's no roll for a Fixer to find an item: within your Reach you **always** find a place to source it for a client, piece by piece. Above it you need a Night Market, or the 2070s manufacturer's markup.",
                },
                {
                    table: {
                        head: ["Who's buying", "Can get"],
                        rows: [
                            ["No Fixer, no Night Market", "Up to Premium (100eb) off the shelf. Anything else: pay the manufacturer **double** (below). {warn|Mission Kit}"],
                            ["Operator 1–3 {warn|Mission Kit}", "Up to Expensive"],
                            ["Operator 4–6 {warn|Mission Kit}", "Up to Very Expensive; at Rank 5+, anything, Super Luxury included, at a Night Market you helped set up"],
                            ["Operator 7–8 {warn|Mission Kit}", "Up to Luxury"],
                            ["Operator 9–10 {warn|Mission Kit}", "Up to Super Luxury"],
                            ["Exec, Media or Rockerboy, Rank 4+ {warn|Mission Kit}", "Up to Expensive, piece by piece"],
                            ["Lawman, Rank 4+ {warn|Mission Kit}", "Expensive items for the job (weapons, armour, other gear the GM agrees to)"],
                            ["Nomad, Moto 1+ {warn|Mission Kit}", "Every Vehicle and Vehicle Upgrade, whatever its price"],
                            ["At a Night Market you didn't set up", "Any price category, for a short time, but only what the [generator](#nightmarket) put on the shelves. Fixer or not, you're just a customer."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Expanded availability {warn|Mission Kit}",
                            tone: "ok",
                            blocks: [
                                { p: "Need something beyond your reach? Skip the Fixer and the Night Market and buy it from the manufacturer or a licensed dealer at **double the cost**. Not for custom-made or one-of-a-kind items, or anything the GM rules out. Nobody, Fixer or Exec, will ever buy it back from you at that price." },
                            ],
                        },
                        {
                            title: "Finding a Fixer or Tech {pill|BC}",
                            blocks: [
                                { p: "No Fixer handy? Make a **Streetwise** Check to find one who can get the item, or a Tech who can build it: DV by its price (table below). Or ask one you already know from your Lifepath or past jobs: the GM decides whether they can get it and have the time." },
                            ],
                        },
                        {
                            title: "Fixers aren't shops {pill|BC}",
                            tone: "note",
                            blocks: [
                                { p: "In theory any Fixer can get anything; most specialise and stay in their lane. They're people, not stores: it can take a meeting, a month's wait, and a cut on top (Black Chrome's example Fixer adds a 100eb \"processing fee\" and wins the Facedown when the buyer objects)." },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Item cost {pill|BC}", "Streetwise DV"],
                        rows: [
                            ["500eb (Expensive)", "DV15"],
                            ["1,000eb (Very Expensive)", "DV17"],
                            ["5,000eb (Luxury)", "DV21"],
                            ["10,000eb+ (Super Luxury)", "DV24"],
                        ],
                    },
                },
                {
                    p: "Black Chrome's DVs are guidelines: the GM decides whether an item fits the campaign and whether it comes easily, as a plot point, or as a mission of its own. Its example has a non-Fixer limited to 100eb items pass `DV17 Streetwise` to find a Fixer for a 1,000eb gun.",
                    muted: true,
                },
                {
                    p: "Core and FAQ, for comparison: without a Fixer, 100eb or less (a vendit or a street stall) and \"if it's Expensive and you don't know a Fixer, forget about getting it at all\"; Operator 3, 500eb; 7, 1,000eb; 9, 5,000eb; 10, anything; only Fixers source items. One-of-a-kind items need a Midnight Market. (Core FAQ v1.3)",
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
            source: "Core Rulebook pp. 139, 159–161, 217–218, 337, 385; Core FAQ v1.3 pp. 6–7; Edgerunners Mission Kit pp. 25–26 (Role Tweaks, Expanded Availability); Black Chrome pp. 125–129 (Economics 101)",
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
                            ["Dirt Cheap {pill|IR3}", "5eb"],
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
                    p: "Core puts every item in one of eight categories, Cheap to Super Luxury. The economy sets the market price; if you aren't a Fixer, forget about getting it cheaper.",
                    muted: true,
                },
                {
                    p: "{pill|IR3} **Dirt Cheap** (5eb, less than a pack of Kibble) is a ninth category added for Elflines Online card singles and decks of playing cards; later DLCs use it for other trinkets (the Everyday Items DLC prices a credit chip at 1eb, Dirt Cheap, plus the money loaded on it).",
                    muted: true,
                },
            ],
            source: "Core Rulebook p. 385; Dirt Cheap Interface RED vol. 3 pp. 67, 73 (Elflines Online the TCG)",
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
                {
                    callout: "**Black Chrome {pill|BC}** doesn't replace this generator or add new tables to it. It adds six ready-made Night Markets with their own Fixers, venues, invitations and stock themes: use one as is, or roll its shelves here within its theme. See [Six Night Markets](#markets).",
                },
            ],
            source: "Core Rulebook pp. 337–340; Black Chrome pp. 131–155",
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
            id: "markets",
            title: "Six Night Markets {pill|BC}",
            blocks: [
                { p: "Black Chrome's ready-made markets around Night City (2045 districts). Each lists who runs it, how you get in, and whether **your** Fixer can sell there." },
                {
                    table: {
                        head: ["Market", "Where and when", "Run by", "Sells", "Getting an invite", "Fixers selling there"],
                        rows: [
                            ["3-Piece's Joint {pill|BC}", "Third floor above Short Circuit (Night City's top Tech and Netrunner bar), Little Europe, edge of the Hot Zone. Monthly, on a random schedule.", "3-Piece (Operator 5, Media Credibility 2), with his husband Brain and daughter Bug", "Tech: parts, cyberdecks, cyberdeck hardware, programs. Selection changes monthly; quality is high, nothing sold broken or incomplete unless you want it. Stalls also hold cyberfingers, weapons, fashion, cyberware. He'll trade lower-end items for favours, information and services.", "Be a Short Circuit regular until 3-Piece or Brain knows you, or someone they trust vouches. Really, Bug decides: she spots narcs, Corp plants and turncoats.", "No other Fixers set up shop. He may take pieces on commission if Brain or Bug ask."],
                            ["Woodchipper's Block Party {pill|BC}", "A cul-de-sac in Santo Domingo by Woodchipper's garage, outdoors with live music. About every other month, depending on Nomad movements and the weather (blood rain spoils it).", "Woodchipper (Operator 5, Nomad Moto 4), the Aldecaldos' inter-Nomad mediator and the city's top Nomad gunrunner", "Guns to every guest; vehicles only to the vetted Fixers who sponsor it; outdoor living gear and ammunition. Also linear frames, cyberware and fashion; a trusted place for your first Internal Linear Frame. And the street corn.", "A Nomad in good standing with the Aldecaldo, Jode or Thelas Nations gets in with up to four guests. Anyone else earns it by helping one of them.", "Sponsor a market (**Operator 5+**): a booth, entry for you and your friends, and face time with Woodchipper."],
                            ["Molly Anderson's Market {pill|BC}", "A hardened underground car park under a toppled high-rise in the Old Combat Zone, south of Old Japantown. One way in or out. Monthly, when the zone's been quiet enough.", "Molly Anderson (Operator 6), head of the Anderson Family gang", "A bit of everything, mostly salvaged from the dead: second-hand cyberware (refurbished cyberlimbs), touched-up guns and armour, music, security gear, vehicles, junk.", "Through Molly. An Anderson vouching is a near guarantee; Reputation in the Old Combat Zone or Old Japantown helps; volunteer a guard shift on a salvage run. Look like trouble and you'll have to prove yourself.", "Only Fixers of **lower Operator Rank than Molly** who've built her trust, and they follow her security rules."],
                            ["Mister K's Midnight Market {pill|BC}", "Two floors above the Atlantis nightclub, The Glen. Quarterly, no fixed dates: when he has items worth it.", "Mister Kernighan (Operator 9), Night City's premier Fixer", "An auction of unique Super Luxury pieces worth **10,000eb+** (high-end vehicles, lost artworks, prototype tech). Luxury vendors rent pop-ups: restaurant, drone pets, kimonos, an art gallery, a club; also fashion and armour, weapons, vehicles.", "100 invitations by courier, to the worthy, interesting or rich. An invitation can be sold, gifted or stolen; bearers bring guests, within what the door guards find reasonable. Bribes don't work.", "Only if you bring something unique to the auction; few do below **Operator 8**. Prestigious vendors rent space cheaply."],
                            ["Ms. Mynah's Night Market {pill|BC}", "Minimallism, an abandoned mall in Rancho Coronado among Reclaimer gardens (the whole complex is the RC Night Market). One day a month, **always the 5th**.", "Ms. Mynah (Operator 6)", "Curated stalls: food, drink, goods and services. Custom tailoring: an automated booth measures you, vendors fabricate, you shop while you wait, then a final fitting. Ready-to-wear fashion, fashion and armour, weapons, more.", "500 customers a month get a passcode by Zchat (a Ziggurat app). Show it at the door; no passcode, no entry.", "Any Operator Rank, if she thinks you're worthy and can offer something exceptional. Court her slowly: be courteous, bring gifts, prove you're trustworthy."],
                            ["Rex Royale's Casino {pill|BC}", "A different basement of an abandoned building each time, usually north of the Little China–Upper Marina line, near One Block. Roughly monthly; sooner after a big shipment. **Dress code**: suit or cocktail dress.", "Rex Royale (Operator 8), who runs a protection racket in One Block", "Body armour and weapons, the gaudier the better (cyberware, longarms, armour, other gear, handguns); other goods now and then. Rumour says beat him at a game of chance for a discount; he takes winnings in favours.", "Hand-picked: a signed playing card from his marked deck, usually handed over in person. **52** per market; bring a guest or two.", "**Operator 4+** can run a table and sell their own wares. He favours poker buddies. To win a table, don't win the game."],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: "Security",
                            tone: "threat",
                            blocks: [
                                {
                                    list: [
                                        "**3-Piece**: Netrunner-run Zhirafa drones; Demon-watched cameras, biometric locks, stun panels and a sleeping-gas lift on the private floor.",
                                        "**Woodchipper**: the Aldecaldo Lobos, in the crowd, on the roofs and on bikes round the block.",
                                        "**Molly**: only Andersons carry weapons; pat-down at the door and a turret on the entrance. Look like a weapon and an Anderson with a Microwaver shadows you; tip your escort or don't come back.",
                                        "**Mister K**: Danger Gal on retainer; armed guards and undercover detectives.",
                                        "**Ms. Mynah**: polite, vetted Edgerunners who owe her or take outfits as pay; gates keep shoppers out of the farms.",
                                        "**Rex**: his own enforcers, wearing the wares, led by the Solo Grant Jung (\"Royal\").",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Other places to get stuff",
                            tone: "note",
                            blocks: [{ p: "For 100eb and under, there are shops: Oasis, Hundred Under Haven, Great River drone delivery, bodegas, vendits, Day Markets, pop-ups. [Where to shop](/reference/living#shopping)" }],
                        },
                    ],
                },
                { h3: "What each booth stocks {pill|BC}" },
                {
                    p: "Every Black Chrome listing names a booth (\"Pick-up or Browse at Booth B3\"): the letter is the market, the number its spot on that market's map. A market can stock the GM's usual Core roll **plus** any Black Chrome item listed at one of its booths. Apps have no booth: they're bought anywhere on the CitiNet. Stats: [the compendium](/compendium).",
                },
                {
                    table: {
                        head: ["Booth", "Selling", "Black Chrome items"],
                        rows: [
                            ["**A · 3-Piece's Joint**", "", ""],
                            ["A1", "Cyberfingers", "Every Cyberfinger: Airhypo, Ballpoint, Bullet Storage, Dartgun, Flashlight, Homing Tracer, Laser Pointer, Lighter, Lockpick, Microphone, Mini Air Supply, One Shot Special, Spray Paint, Squirt, Standard, Wirecutter/Scissor"],
                            ["A2", "Weapons", "KillChip 100 Micro-Bomb, OUTLet Explosive"],
                            ["A3", "Electronics and tech", "Zetatech Porta-Printer, SovOil Lubricant"],
                            ["A4", "Fashion", "Lotos Netsuit, Masetto Holo-Wear"],
                            ["A5", "Cyberware", "Dynalar Modular Finger Enthusiast Cyberhand, Extra-Jointed Cyberlimb Upgrade, Flashbulb, Integrated Cyberdeck Upgrade, Modular Finger Cyberhand"],
                            ["**B · Woodchipper's Block Party**", "", ""],
                            ["B1", "Vehicles", "Petrochem Nitro Ultra9, SovOil Lubricant, Techtronika Russia BMG-500, AmeriCar EconoCompact, Family Star Van, Diego Motors Chupacabra and Range Trike, The Grundy, Harvey 100 / Harriet 100 / Harvey Merc, Highway Master Artemis, Kaukaz Volkhov, the Zac, Paladin 500, Quadra Thunder-X, Street King, TetraCorp MegaHauler, Zonda Molly 1K, Zonda Sliver"],
                            ["B2", "Survival gear", "Everest VentureWare AirWell 50, One Touch Habitat, Mr. Biscuit Multi-Food Processor, WorldSat Aerial Sphere, Ranger Combat Boomerang, Utility Tomahawk"],
                            ["B3", "Weapons", "Eagletech Survivalist, MetaCorp Hades, KTech TechHammer, ModFire 10X, Nomad Rocker, Sternmeyer M-04"],
                            ["B4", "Fashion", "Fire Brand Bunker Gear, Masetto AirRider, Street Viper Riding Suit, MechaMan Motorcycle Helmet, MechaMan Smart Glove"],
                            ["B5", "Linear frames", "LF-001 SWAT, EL-F4-NT, Zhirafa Rhinocefist"],
                            ["B6", "Cyberware", "Neo-Soviet Cyberarm, Popup Net Launcher, Popup Shotgun, Reflex Co-Processor, Reinforced Cyberlimb Upgrade, RacerBracer"],
                            ["B7", "More weapons", "Shuriken Tornado Grenade, GunMart Door Cracker, TR-4 Detonator Fluid"],
                            ["**C · Molly Anderson's Market**", "", ""],
                            ["C1", "Music", "KillStrom Banshee Microphone, Sonic Boom Amp, Typhoid Speaker, Laser Light Electric Guitar"],
                            ["C2", "Security gear", "ChipVault, Streetcase"],
                            ["C3", "Cyberware", "Budget Chipware Socket, Discount Cyberaudio Suite, Explicit Memory Stimulator, Flashbulb, Neo-Soviet Cyberarm, Modular Finger Cyberhand, Sponsored Cybereye, Standard Cyberfinger"],
                            ["C4", "Weapons", "Arachnid Grenade, Solo Wolf and Bot Mono-Katana, Rostović Kleaver, Pepper Shaker, Matchmaker, Bubba Buster, Overlord Handcannon, GunMart Engage, GunMart Special, Smart Special, Rostović Ulični Uništitelj"],
                            ["C5", "Vehicles", "Makigai Ebi, Tanson JetBoy Hoverboard, Yang's Wheels Rickshaw"],
                            ["C6", "Other junk", "S-I-C Shower-in-a-Can, MechaMan Smart Glove, SovOil Lubricant, Triti-Fizz"],
                            ["**D · Mister K's Midnight Market**", "", ""],
                            ["D1", "Fashion and armour", "Executive Armor, Masetto Holo-Wear, MechaMan Motorcycle Helmet, Hydrosubsidium Aqualung, Jeeves Garment Bag, Streetcase, Heuristic Health Monitor"],
                            ["D2", "Weapons", "KTech Doberman 500 and Marking Scent, Fūma Kotarō and Vermilion Linear Frames, Micro Hydrogen Combustor, Weeping Reaver, Mono-Katana, Mono-Wakizashi, Mono-Guard, Mono-Star, AVAR, Hades, Perseus, Ultra-K8, Superchrome Glam Rifle, Javelin and Sidearm, Westwood, Tommyknocker"],
                            ["D3", "Vehicles", "SH-45 Patroller and Patroller Law, Dayton TDT 004, Tanson Bellhop, Zetatech AeroVox, AeroCop, Destination and Herakles, Militech Gorgon, Paladin 500, Thunder-X, Street King, JetBoy, TetraCorp Badger, Zonda Parallax, Zonda Sliver, SlamDance Tasmanskiy Klô"],
                            ["**E · Ms. Mynah's Night Market**", "", ""],
                            ["E1", "Fashion and armour", "Dirk Combat Jacket, Laser Light Street Jacket, Montage Variable Clothing Line, Masetto AirRider, Mimic Clothing Kit, SkidRow Trench, Executive Armor, Corporate Island"],
                            ["E2", "Weapons", "Faisal's Magna Knuckles, Ultra-K8, Superchrome Glam Rifle, Javelin and Sidearm"],
                            ["E3", "Various", "Heuristic Health Monitor, Sponsored Cybereye, Squirt Cyberfinger, KillStrom Banshee Microphone, Sonic Boom Amp, Typhoid Speaker, Laser Light Electric Guitar, Jeeves Garment Bag, Zetatech Porta-Printer"],
                            ["**F · Rex Royale's Casino**", "", ""],
                            ["F1", "Cyberware", "Borgware Hardened Shielding, Hardened Cybereye Casing, Internal Body Cyberware Hardened Shielding, Popup Shotgun, Reflex Co-Processor, Trauma Response Nanomatrix"],
                            ["F2", "Longarms", "Faisal's Dead or Alive, Midnight Arms Beast, Crowd Buster"],
                            ["F3", "Armour", "Dirk Combat Jacket, Fire Brand Bunker Gear, Shock Armor, Tactical Smart Armor, SkidRow Trench, Street Viper Riding Suit"],
                            ["F4", "Other gear", "The Drink Master 3000, Doberman Marking Scent, RapiDeploy Sheath, SovOil Lubricant, Harvey 100 / Harriet / Harvey Merc, GunMart Door Cracker, KTech Security Grenade, White Hornet Tanto, Pursuit Security Bouncer, SlamDance FangFist"],
                            ["F5", "Handguns", "Militech Perseus, Militech Fox, Militech Mastiff, ModFire 10X, E-TACK Public Defender, Westwood"],
                        ],
                    },
                },
                { p: "Booth letters and keys are certain; a few item-to-booth pairings on Black Chrome's two-column pages are read from page order.", muted: true },
                { h3: "Vendors at Mister K's {pill|Data Pack}" },
                {
                    p: "Mister Kernaghan rents stalls, tents and containers to other Fixers and luxury vendors: the nearest thing to a shopping centre, for the invited.",
                },
                {
                    table: {
                        head: ["Vendor", "Sells"],
                        rows: [
                            ["Kimiko's", "Reclaimed pre-Red kimono silk, made up into kimono (at an exorbitant fee) or modern clothes; kimono accessories."],
                            ["Pen and Quill", "Paper goods: bookbinding, name cards, art supplies, handmade pens and inks, e-pens. An engraved pen is a fashionable corporate gift."],
                            ["Torrell and Chiang", "Bespoke tailoring. **3-piece suit 5,000eb (Luxury)**: coat, waistcoat and two trousers, all High Fashion, lasting 10–12 years. House speciality: discreet armour and stain-proofing."],
                            ["Angelo's", "Pop-up fine dining, rare ingredients, a wine cellar. Private rooms priced by how private. Business casual, no children."],
                            ["Cara's Spa and Bodysculpt", "Bespoke \"striking\" bodysculpts designed from body scans, with deliberate irregularities."],
                            ["Harar", "Hand-roasted real coffee beans, a rare status symbol. A gift basket to please a boss: **500eb (Expensive)** and up."],
                            ["Ruby's Services", "Talent brokerage: performers, specialists, more exotic talent for a price. Screens clients; reachable by Agent."],
                            ["Phosphor", "High-tech designer furniture and lighting. If you have to ask the price…"],
                            ["Plein Air Gallery", "Physical art. The curator sometimes hires discreet runners for acquisitions."],
                            ["Mootassem's Investments", "Islamic-law-compliant and ethical investment; a contact point for Mideast exiles."],
                            ["The Birdcage", "Upscale tented club: dancers, overpriced drinks, private rooms. Nothing beyond dancing on site; the house takes a cut of after-shift meetings."],
                            ["Bon-Bon's", "Art chocolatier: advent calendars, exclusive catering."],
                            ["Forever Friends", "Lifelike synthetic Simlife pets rented by monthly subscription: stop paying and they stop."],
                            ["Roberts Mendocino", "Overpriced kitchen gadgets: slice-and-bake cookies **50eb (Costly)**, personalized peppermint bark **100eb (Premium)**, a real-bean espresso machine **5,000eb (Luxury)**."],
                            ["Salander's", "Hand-machined custom guns, six-month waiting list. Orders by Agent; the stall is for delivery and maintenance. Corp kids get one at 15."],
                            ["Glass Gardens", "Low-care vivariums of synthetic animals and engineered plants; the profit is in the nutrient and battery packs."],
                            ["Mona's", "Upscale \"family restaurant\" comfort food; children welcome."],
                            ["Sleepwalker's", "Bespoke braindance studio, sentimental to depraved; rents coffin-sized private viewing chambers."],
                            ["Little Princes", "Armed nannies trained as bodyguards, for high-profile children."],
                            ["Memorials", "Columbarium memorials and urns; mourning jewellery, including diamonds made from ashes."],
                        ],
                    },
                },
                { p: "Each market's Fixer has a stat block in [the NPC compendium](/compendium/npcs); the maps are in Black Chrome. The book spells the Midnight Market's host both Kernaghan and Kernighan.", muted: true },
            ],
            source: "Black Chrome pp. 7, 11–123 (booth lines), 131–155 (Night Markets); Data Pack (2021) pp. 31–34 (Mister K's vendors)",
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
            id: "lifepath",
            title: "Fixer lifepath",
            blocks: [
                { p: "**What kind of Fixer** (`1d10`, or choose with the GM):" },
                {
                    list: [
                        "1 Broker deals between rival gangs.",
                        "2 Procure rare or unusual resources for an exclusive clientele.",
                        "3 Broker Solo or Tech services as their agent.",
                        "4 Supply a regular resource for the Night Markets: food, medicine, drugs.",
                        "5 Procure highly illegal resources: street drugs, milspec weapons.",
                        "6 Supply Techs and Medtechs with parts and medical supplies.",
                        "7 Operate several successful Night Markets, though not as owner.",
                        "8 Broker use contracts for heavy machinery, military vehicles and aircraft.",
                        "9 Fence for scavengers raiding Corps or Combat Zones.",
                        "10 Exclusive agent for a Media, a Rockerboy or a Nomad Pack.",
                    ],
                },
                { p: "Then roll `1d6` on each, or choose. Partner: decide first whether you have one or work alone." },
                {
                    table: {
                        head: ["Question", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["Partner", "Family member", "Old friend", "Possible romantic partner too", "Mentor", "Secret partner with mob/gang connections", "Secret partner with Corporate connections"],
                            ["\"Office\"", "None: you keep it mobile", "A booth in a local bar", "All Data Pool messages and anonymous dead drops", "A spare room in a warehouse, shop or clinic", "An otherwise abandoned building", "The lobby of a cube hotel"],
                            ["Side clients", "Local Rockerboys or Medias wanting gigs or contacts", "Local gangers who also protect your work area or home", "Corporate Execs: \"black project\" procurement", "Local Solos and combat types wanting jobs or contacts", "Local Nomads and Fixers setting up deals", "Local politicos or Execs who need information"],
                            ["Who's gunning for you", "Combat Zone gangers who want you exclusively", "Rival Fixers stealing your clients", "Execs who want you exclusively", "A former client's enemy cleaning up \"loose ends\": you", "An old client who thinks you screwed them", "A rival Fixer competing for resources and parts"],
                        ],
                    },
                },
                {
                    p: "Like a Tech's Workspace, your \"office\" is wherever you do business, not property you own, and **never counts as Housing** by itself; sleeping there when it isn't part of your paid Housing counts as sleeping in a vehicle. [Housing](/reference/living)",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 66–67; Workspaces p. 59",
        },
        {
            id: "starting",
            title: "Starting out {pill|Streetrat · Edgerunner}",
            blocks: [
                {
                    p: "**Streetrat**: roll `1d10` once and copy that whole row, in order. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled.",
                },
                {
                    table: {
                        head: ["1d10", "INT", "REF", "DEX", "TECH", "COOL", "WILL", "LUCK", "MOVE", "BODY", "EMP"],
                        rows: [
                            ["1", "8", "5", "7", "4", "6", "5", "8", "5", "5", "8"],
                            ["2", "8", "5", "5", "5", "6", "7", "8", "7", "5", "7"],
                            ["3", "6", "6", "6", "4", "5", "6", "8", "6", "3", "8"],
                            ["4", "7", "7", "5", "5", "7", "6", "7", "7", "5", "8"],
                            ["5", "8", "6", "6", "3", "6", "5", "8", "7", "5", "6"],
                            ["6", "8", "7", "5", "5", "6", "7", "7", "5", "3", "6"],
                            ["7", "8", "6", "6", "5", "6", "5", "6", "7", "5", "8"],
                            ["8", "6", "6", "7", "4", "7", "6", "7", "7", "4", "7"],
                            ["9", "8", "7", "7", "5", "5", "5", "7", "6", "5", "7"],
                            ["10", "6", "5", "6", "5", "5", "6", "8", "6", "4", "7"],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    table: {
                        head: ["Package", "What you get"],
                        rows: [
                            ["Skills", "Athletics 2, Brawling 2, Concentration 2, Conversation 6, Education 2, Evasion 6, First Aid 2, Human Perception 6, Language (Streetslang) 4, Local Expert (your home) 6, Perception 2, Persuasion 4, Stealth 2, Bribery 6, Business 6, Forgery 6, Handgun 6, Pick Lock 4, Streetwise 6, Trading 6. Plus 4 Levels in your Cultural Origin language."],
                            ["Weapons and armour", "Two pistols, each a [Heavy Pistol](/compendium/weapons/heavy-pistol) or [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol); a [Light Melee Weapon](/compendium/weapons/light-melee-weapon); 100 [Basic](/compendium/ammo/basic-ammunition) H Pistol or 100 Basic VH Pistol rounds; [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11)."],
                            ["Cyberware", "[Cyberaudio Suite](/compendium/cyberware/cyberaudio-suite), [Internal Agent](/compendium/cyberware/internal-agent), [Subdermal Pocket](/compendium/cyberware/subdermal-pocket), [Voice Stress Analyzer](/compendium/cyberware/voice-stress-analyzer) or [Amplified Hearing](/compendium/cyberware/amplified-hearing). **16 Humanity Loss (−2 EMP)**."],
                            ["Money", "500eb to spend on other items or keep."],
                        ],
                    },
                },
                {
                    p: "Edgerunners take the same 20 Skills but spread **86 points** over them: each between 2 and 6, x2 Skills costing double. Gear and fashion: [Starting outfits](/reference/gear#outfit). {warn|Mission Kit} In the 2070s a Neuroport is also free at character creation: [Cyberware](/reference/cyberware).",
                    muted: true,
                },
            ],
            source: "Core Rulebook pp. 73, 76 (STAT templates), 87 (Skills), 98 (weapons and armour), 117 (cyberware)",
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
        "Cyberpunk RED Core Rulebook, p. 38 (the Role), pp. 159–161 (Operator), pp. 59, 66–67 (Fixer lifepath, Workspaces)",
        "Core Rulebook, pp. 73, 76, 87, 98, 117 (Streetrat and Edgerunner templates)",
        "Core Rulebook pp. 337–340 (Night Markets, Midnight Markets, Night Market Appendix), p. 385 (price categories)",
        "Core Rulebook pp. 381, 384 (Jobs, the Hustle), pp. 390–392 (teams), pp. 217–218 (buying NET Architectures), p. 139 (Streetwise, Trading)",
        "Cyberpunk RED Core Rulebook FAQ v1.3, pp. 6–9 (what you can source, Night Markets, selling loot, Grease languages)",
        "Interface RED vol. 5 p. 5 (Breaking Your Stuff), p. 108 (Solo of Fortune 2045)",
        "Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, Expanded Availability)",
        "Black Chrome pp. 7, 11–123 (booth listings), pp. 125–130 (Economics 101), pp. 131–156 (Night Markets)",
        "Interface RED vol. 3 pp. 67, 73 (Elflines Online the TCG: Dirt Cheap)",
        "Data Pack (2021) pp. 31–34 (Mister K's Midnight Market vendors)",
    ],
};
