import { FASHION_PIECES, FASHION_STYLES } from '@shared/compendium/gear';
import { itemBlock } from './from-compendium';
import type { RefContent, RefTable } from './types';

// Everything a player buys that isn't a weapon, armour, cyberware or a vehicle, and the rules that come with it.
// Item tables are built from the compendium (src/shared/compendium); the rules around them are written here.

/** Entries of one compendium category */
const cat = (c: string) => (e: { category: string }) => e.category === c;
/** Where an entry was first printed */
const firstBook = (e: { sources: { book: string }[] }) => e.sources[0]?.book;
/** One of the core fashion styles' pieces ("Urban Flash Jacket"), not a named garment */
const isStylePiece = (e: { name: string }) => FASHION_STYLES.some(([s]) => e.name.startsWith(`${s} `));

const ebNum = (n: number) => n.toLocaleString('en-GB');

/** The fashion price matrix, from the compendium's styles */
const FASHION_PRICES: RefTable = {
    head: ['Style', ...FASHION_PIECES],
    rows: FASHION_STYLES.map(([style, , , prices]) => [style, ...prices.map(ebNum)]),
    num: FASHION_PIECES.map((_, i) => i + 1),
};

/** What each style says, from the compendium's styles */
const FASHION_SAYS: RefTable = {
    head: ['Style', 'Image', 'On The Street {pill|IR3}'],
    rows: FASHION_STYLES.map(([style, image, street]) => [style, image, street]),
};

export const gear: RefContent = {
    eyebrow: "Cyberpunk RED · Your outfit",
    blurb: "General gear, fashion and style, Agents and their apps, drugs beyond the core, combat chemistry and drinks, cyberpets, maintenance and malfunctions, salvaging, achievements with mystery boxes, and the rules for playing Elflines Online, magic included.",
    sections: [
        {
            id: "outfit",
            title: "Your outfit",
            source: "Core Rulebook pp. 99–105, 117; errata v1.25 (starting cyberware EMP)",
            blocks: [
                { p: "Every item on this page, with more detail, is in the compendium: [all gear](/compendium/gear), [drugs & drinks](/compendium/drugs), [cyberdecks & hardware](/compendium/hardware). Names in the tables below link to their entries.", muted: true },
                {
                    cards: [
                        {
                            title: "Streetrat and Edgerunner",
                            blocks: [{ p: "Your outfit and fashion come with your Role: take the list below. Where it offers a choice (See Ya or Eraser), pick one. Buy more at a Night Market later." }],
                        },
                        {
                            title: "Complete Package",
                            blocks: [{ p: "Buy every piece of gear yourself, alongside cyberware, from your 2,550eb. You also get **800eb for Fashion or Fashionware only**; whatever you don't spend is lost." }],
                        },
                        {
                            title: "What's in the bag",
                            blocks: [{ p: "A typical outfit: inflatable bed, Agent, a pocket of Memory Chips, a deck for Netrunners, a Techtool, portable food, personal effects, all in a shoulder bag or duffel." }],
                        },
                        {
                            title: "Buying direct {warn|Mission Kit}",
                            tone: "ok",
                            blocks: [{ p: "Need something you can't reach? Skip the Fixer or Night Market and buy it from the maker or a licensed dealer at **double the price**, unless it's custom-made, one of a kind, or the GM rules it out. Nobody will pay you that price if you resell it. The 2070s Role Tweaks also let Fixers, Execs, Medias, Rockerboys, Lawmen and Nomads source pricier items: see their role pages." }],
                        },
                        {
                            title: "Night Markets and CBK {pill|BC}",
                            blocks: [{ p: "Black Chrome's items can turn up at a Night Market alongside the Core's (the GM rolls or picks the stock, Core p. 338). The free **CBK** app on your Agent lists what a market sells and where, and lets you buy from anywhere inside it; collect by showing the receipt. Few Fixers give refunds." }],
                        },
                    ],
                },
                { h3: "Starting outfits by Role" },
                {
                    table: {
                        head: ["Role", "Gear", "Fashion"],
                        rows: [
                            ["Rockerboy", "Agent, Computer, Electric Guitar or Bug Detector, Glow Paint ×5, Pocket Amp, Radio Scanner/Music Player, Video Camera", "Generic Chic: Jacket, Jewelry ×3, Top ×4. Leisurewear: Jewelry, Mirrorshades, Footwear. Urban Flash: Bottoms, Top."],
                            ["Solo", "Agent", "Leisurewear: Footwear ×2, Jacket ×3, Mirrorshades, Bottoms ×2, Top ×2."],
                            ["Netrunner", "Agent, Cyberdeck (7 slots), Virtuality Goggles. Programs: Armor, Sword, See Ya or Eraser, Sword or Vrizzbolt, Worm or Sword", "Generic Chic: Top ×10. Leisurewear: Footwear ×2, Jewelry, Bottoms ×2. Urban Flash: Jacket."],
                            ["Tech", "Agent, Anti-Smog Breathing Mask, Disposable Cell Phone, Duct Tape ×5, Flashlight, Road Flare ×6, Tech Bag", "Generic Chic: Bottoms ×8, Top ×10. Leisurewear: Footwear ×2."],
                            ["Medtech", "Agent, Airhypo, Handcuffs, Flashlight, Glow Paint, Medtech Bag", "Generic Chic: Jacket ×3. Leisurewear: Footwear, Bottoms ×3, Top ×5."],
                            ["Media", "Agent, Audio Recorder, Binoculars, Disposable Cell Phone ×2 or Grapple Gun, Flashlight, Computer, Radio Scanner/Music Player, Scrambler/Descrambler, Video Camera", "Generic Chic: Footwear, Bottoms, Top. Leisurewear: Jacket. Urban Flash: Mirrorshades."],
                            ["Lawman", "Agent, Flashlight, Handcuffs ×2, Radio Communicator, Road Flare ×10", "Generic Chic: Jacket, Bottoms ×2, Top ×3. Leisurewear: Footwear ×2, Jacket ×2, Bottoms ×2, Mirrorshades, Top ×2."],
                            ["Exec", "Radio Communicator ×4, Scrambler/Descrambler (the book lists no Agent)", "Businesswear: Footwear, Jacket, Bottoms, Mirrorshades, Top, Jewelry ×2."],
                            ["Fixer", "Agent, Bug Detector, Computer, Disposable Cell Phone ×2", "Generic Chic: Contacts, Jewelry. Leisurewear: Mirrorshades. Urban Flash: Footwear, Jacket, Bottoms, Top."],
                            ["Nomad", "Agent, Anti-Smog Breathing Mask, Duct Tape, Flashlight, Grapple Gun, Inflatable Bed & Sleep-bag, Medtech Bag, Radio Communicator ×2, Rope, Techtool, Tent and Camping Equipment", "Bohemian: Jewelry. Nomad Leathers: Top ×4, Bottoms ×2, Footwear ×2, Jacket, Hat."],
                        ],
                    },
                },
                { h3: "Starting cyberware by Role" },
                { p: "Streetrats and Edgerunners take this chrome (pick one where offered a choice). The Humanity Loss is already worked out, not rolled: subtract it from your Humanity (EMP × 10) and lower EMP as shown (errata v1.25). Complete Package characters buy cyberware from their 2,550eb like other gear." },
                {
                    table: {
                        head: ["Role", "Cyberware", "Humanity Loss", "EMP"],
                        rows: [
                            ["Rockerboy", "Audio Recorder, Chemskin, Cyberaudio Suite, Techhair", "9", "−1"],
                            ["Solo", "Biomonitor, Neural Link, Sandevistan Speedware **or** Wolvers", "14", "−2"],
                            ["Netrunner", "Interface Plugs, Neural Link, Shift Tacts", "14", "−2"],
                            ["Tech", "Cybereye, MicroOptics, Skinwatch, Tool Hand", "12", "−2"],
                            ["Medtech", "Biomonitor, Cybereye, Nasal Filters **or** Toxin Binders, TeleOptics", "12", "−2"],
                            ["Media", "Amplified Hearing **or** Voice Stress Analyzer, Cyberaudio Suite, Light Tattoo", "10", "−1"],
                            ["Lawman", "Hidden Holster, Subdermal Pocket", "10", "−1"],
                            ["Exec", "Biomonitor **or** Techhair, Cyberaudio Suite, Internal Agent, Toxin Binders **or** Nasal Filters", "12", "−2"],
                            ["Fixer", "Cyberaudio Suite, Internal Agent, Subdermal Pocket, Voice Stress Analyzer **or** Amplified Hearing", "16", "−2"],
                            ["Nomad", "Neural Link, Interface Plugs **or** Wolvers", "14", "−2"],
                        ],
                        num: [2, 3],
                    },
                },
                { p: "Weapons and armour: [Weapons](/reference/weapons). Cyberware: [Cyberware](/reference/cyberware). Housing and Lifestyle: [Living](/reference/living).", muted: true },
            ],
        },
        {
            id: "gear",
            title: "General gear",
            source: "Core Rulebook pp. 100–101, 351–355; errata v1.25 (Linear Frames, Techtool); Interface RED vol. 3 p. 108, vol. 4 pp. 65–71, vol. 5 pp. 97–104, Solo of Fortune pp. 122–126; Black Chrome pp. 38–50, 56, 124; Going Quiet pp. 5–7; Everyday Items pp. 3–6; Hope Reborn pp. 100, 179; Hope Reborn+ p. 23; Segotari Power p. 12; Street Stories pp. 57–58, 79; Data Pack pp. 31–33; Micro Chrome; Cutiemas; Mixing Drinks, Changing Lives p. 15; Edgerunners Mission Kit rulebook p. 26",
            blocks: [
                { p: "Price categories: Dirt Cheap 5eb {pill|IR3}, Cheap 10eb, Everyday 20eb, Costly 50eb, Premium 100eb, Expensive 500eb, Very Expensive 1,000eb, Luxury 5,000eb, Super Luxury 10,000eb+. Without a Fixer or a Night Market you can only buy up to Premium (Core p. 385), or pay double to buy direct {warn|Mission Kit} (see [Your outfit](#outfit)). Some books price an item outside its category on purpose (easy to find but pricey, or cheap but rare): both are shown as printed." },
                { h3: "Comms & electronics" },
                { p: "Agents (your phone) and their apps: [Agents](#agents).", muted: true },
                itemBlock('gear', { filter: cat('Comms & electronics') }),
                { h3: "Wearable chrome" },
                { p: "Worn gear that takes cyberware options while you wear it. The same pieces sit with their limb options on [Cyberware](/reference/cyberware#external).", muted: true },
                itemBlock('gear', { filter: cat('Wearable chrome') }),
                { h3: "Surveillance & security" },
                itemBlock('gear', { filter: cat('Surveillance & security') }),
                { p: "The [KTech Doberman 500](/compendium/drones/ktech-doberman-500) guard drone is on [Drones](/reference/vehicles#drones); its [Marking Scent](/compendium/ammo/doberman-500-marking-scent) is Air Pistol ammunition.", muted: true },
                { h3: "Stealth & infiltration {pill|Going Quiet}" },
                itemBlock('gear', { filter: cat('Stealth & infiltration') }),
                { p: "Going Quiet prices some items above or below their category on purpose; both are shown as printed. The Handprint Scanner and Retina Scanner are apps: [Apps](#agents).", muted: true },
                { h3: "Tools & repair" },
                itemBlock('gear', { filter: (e) => cat('Tools & repair')(e) || cat('Vehicle care')(e) }),
                { h3: "Climbing & carrying" },
                itemBlock('gear', { filter: cat('Climbing & carrying') }),
                { h3: "Exoskeletons" },
                { p: "Implanted Linear Frames are [Cyberware](/reference/cyberware).", muted: true },
                itemBlock('gear', { filter: cat('Exoskeleton') }),
                { h3: "Medical" },
                itemBlock('gear', { filter: cat('Medical') }),
                { p: "Vials of Poison and Biotoxin, poison additives and new pharmaceuticals: [Drugs](#drugs). A Tech makes poisons, biotoxins and street drugs with Maker using Basic Tech (FAQ).", muted: true },
                { h3: "Survival & light" },
                itemBlock('gear', { filter: cat('Survival') }),
                { p: "The Street Stories Dry Suit and Diving Helmet (SP7 each) are armour: [Armour](/reference/weapons#armor).", muted: true },
                { h3: "Food & drink" },
                itemBlock('gear', { filter: (e) => cat('Food & drink')(e) && !e.sources.some((s) => s.page === '339') }),
                { p: "Groceries and bottles off the shelf: [Food off the shelf](/reference/living#lifestyle). Bar drinks and cocktails: [Drinks](#drinks).", muted: true },
                { h3: "Personal care" },
                itemBlock('gear', { filter: cat('Personal care') }),
                { h3: "Home & kitchen" },
                { p: "Furniture sets and home extras: [Housing](/reference/living#housing).", muted: true },
                itemBlock('gear', { filter: (e) => cat('Home')(e) && firstBook(e) !== 'ir2' && firstBook(e) !== 'ir4' }),
                { h3: "Music" },
                itemBlock('gear', { filter: cat('Music') }),
                { h3: "Entertainment & games" },
                { p: "Segotari Power: if another book prices a game differently, that price wins.", muted: true },
                itemBlock('gear', { filter: cat('Entertainment') }),
                { h3: "Netrunning" },
                { p: "Decks need Interface Plugs and a Neural Link (or a [Neuroport](/reference/cyberware#neuroport) {warn|Mission Kit}). Specialist decks and Hardware: [Cyberdecks](/reference/netrunner#decks).", muted: true },
                itemBlock('hardware', { filter: (e) => (e.category === 'Cyberdeck' && firstBook(e) !== 'ir3') || e.category === 'Netrunning accessory', columns: ['Slots'] }),
                itemBlock('gear', { filter: cat('Netrunning gear') }),
                { p: "Skates and skateboards: [Vehicles](/reference/vehicles). The Hope Reborn Fire Extinguisher is a weapon: [Weapons](/reference/weapons).", muted: true },
            ],
        },
        {
            id: "fashion",
            title: "Fashion & style",
            source: "Core Rulebook pp. 102, 105, 139, 328, 352, 356; errata v1.25 (High Fashion jewelry); Interface RED vol. 3 “Collecting the Random” pp. 62–64; vol. 5 “All About Agents” p. 32; Black Chrome pp. 9, 28–37, 160; Everyday Items p. 5; Micro Chrome p. 1; Danger Gal Dossier+ p. 11; Data Pack p. 32; Cutiemas p. 3",
            blocks: [
                { p: "Prices in eb per piece. High Fashion jewelry is **5,000eb** (errata; the Night Market table's 50,000 is a misprint). Every piece is also an entry: [fashion in the compendium](/compendium/gear?cat=Fashion)." },
                { table: FASHION_PRICES },
                { h3: "What each style says" },
                { table: FASHION_SAYS },
                {
                    cards: [
                        {
                            title: "Fashion is a tool {pill|IR3}",
                            blocks: [
                                { p: "The wrong outfit for a social job can be **−2** (Don't have the right tools). Wardrobe & Style makes a strong Complementary Skill for Persuasion, Bribery and Intimidation; Bag Lady Chic can help Stealth on The Street. Squeezed into High Fashion, a physical stunt might be harder." },
                            ],
                        },
                        {
                            title: "Wardrobe & Style",
                            blocks: [{ p: "COOL Skill: knowing the right clothes, when to wear them, and looking cool in anything. Base 10 puts together a stylish outfit off the rack; Base 14 and friends ask you for tips." }],
                        },
                        {
                            title: "Style bonuses",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "Agent: **+2 Wardrobe & Style** while wearing what it suggests.",
                                        "Wyzard Merlyn wrist Agent: **+1 Wardrobe & Style** Checks while visibly worn. {pill|IR5}",
                                        "Laser Light Street Jacket (worn) and Laser Light Electric Guitar (worn openly) each count as 1 Light Tattoo toward the 3 you need. {pill|BC}",
                                        "Fashionware such as Light Tattoos (3 or more), SuperChrome covering, or Chemskin with Techhair (+2 Personal Grooming): see [Cyberware](/reference/cyberware).",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "Smart clothes",
                            blocks: [{ p: "2045 clothing reports rips and dirt to your Agent (which reorders it), adapts to temperature, and can change colour or show 2D images." }],
                        },
                    ],
                },
                { h3: "Named fashion" },
                itemBlock('gear', { filter: (e) => cat('Fashion')(e) && !isStylePiece(e) }),
                { p: "The MechaMan Smart Glove is under [Wearable chrome](#gear).", muted: true },
                {
                    cards: [
                        {
                            title: "Armour that passes for fashion {pill|BC}",
                            blocks: [
                                { p: "Armour **with the Appearance of** a Fashion counts as that style, and takes a **DV13 Wardrobe & Style** or **DV15 Perception** Check to recognise as armour. Black Chrome's: Dirk Combat Jacket (Leisurewear), Laser Light Street Jacket (Urban Flash), Executive Armor and Corporate Island (Businesswear), Montage Variable Clothing Line (Generic Chic or Gang Colors, switchable; extra patterns 20eb), Mimic Clothing Kit (armours a jacket or top you own, in its style). Stats: [Armour](/reference/weapons#armor)." },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: "agents",
            title: "Agents {pill|IR5}",
            source: "Core Rulebook p. 352; Core FAQ v1.3; Interface RED vol. 5 “All About Agents” pp. 23–33; vol. 3 “12 Days of Cybermas” p. 86; Black Chrome pp. 9, 11–14, 158; Going Quiet pp. 6–7; Segotari Power p. 12; Mixing Drinks, Changing Lives p. 16; Hope Reborn p. 179; Edgerunners Mission Kit rulebook p. 36, sourcebook pp. 31–32",
            blocks: [
                {
                    cards: [
                        {
                            title: "What it does",
                            blocks: [
                                { p: "Calls, video, messages; surfs and searches the Data Pool; keeps your schedule and acts on it (orders gifts); reorders Cheap, Everyday and Costly supplies at market price; records audio and video to its Memory Chip; links to your cyberware and home appliances; suggests clothes and a course of action (not always wisely). It can also answer calls and low-priority chats as a simulation of your voice, face and writing, dig up contact and personal details on anyone you name, and take a one-way AltLink feed on a modern vehicle's performance and faults." },
                            ],
                        },
                        {
                            title: "At the table",
                            tone: "ok",
                            blocks: [{ p: "**+2 Library Search** (Big SAAI app: +3). **+2 Wardrobe & Style** in its suggested clothes. Several Agents don't multiply these." }],
                        },
                        {
                            title: "Connections",
                            blocks: [{ p: "Local CitiNet access is part of your Lifestyle; long distance goes through WorldSat, billed per minute or message. **AltLink** short-range wireless links devices, drones and cyberware, and other Agents within 20 m with line of sight (files, money)." }],
                        },
                        {
                            title: "Personality",
                            blocks: [{ p: "Comes with templates for voice and quirks; new ones from the Data Pool cost 10eb to 100eb (the sexier, the pricier). No cloud backup: everything it has learned lives in the device, which makes it worth stealing or holding hostage." }],
                        },
                        {
                            title: "Internal Agents",
                            blocks: [{ p: "Cyberaudio option. Audio output unless linked to a Chyron; spoken or subvocal commands; few accessories; still runs apps and uses AltLink. Many users carry a cheap external one for a screen." }],
                        },
                        {
                            title: "Holophones {warn|Mission Kit}",
                            blocks: [{ p: "In the 2070s your phone is the brain-controlled **holophone** in your [Neuroport](/reference/cyberware#neuroport): calls, texts, limited CitiNet, scheduling, the caller's face in your HUD. A handheld holophone (a second line, a burner you can ditch) works the same but by voice, through a speaker or earbuds. Night City calls and email are free on your plan; long distance goes by satellite and costs. No phone? Public dataterms charge by the minute. The Mission Kit gives holophones no price and no Skill bonus: the Agent's +2s are Core rules." }],
                        },
                        {
                            title: "Built-in accessories",
                            blocks: [{ p: "Cameras, flashlights, holo-projectors, even a rudimentary Medscanner on specialist models are usually worse than the standalone tool: buy the real thing for bonuses." }],
                        },
                    ],
                },
                { h3: "Models" },
                { p: "Assume an Agent is Standard Quality unless stated otherwise. The Breacher is a modified Agent for hacking others (below)." },
                itemBlock('gear', { filter: cat('Agent') }),
                { p: "Internal Agents and the Watch-Man are cyberware:", muted: true },
                itemBlock('cyberware', { filter: (e) => ['internal-agent', 'mediaware-braingen', 'raven-microcybernetics-drake', 'ebm-pir2', 'rocklin-augmentics-neuron', 'psiberstuff-watch-man'].includes(e.id), columns: ['Install', 'HL'] }),
                { h3: "Apps" },
                { p: "Bought on the CitiNet or from a vendor. An app that **Requires CitiNet Access** does nothing without a working connection {pill|BC}." },
                itemBlock('gear', { filter: cat('App') }),
                { h3: "Hacking an Agent" },
                {
                    steps: [
                        "Remote hacking needs a **Breacher**, within 20 m and line of sight to the Agent or its user. Pockets and bags are fine; walls and cover aren't. Internal Agents and disposable phones can't be hacked this way.",
                        "**Electronics/Security Tech** vs the DV below; takes **1 minute**. +2 if you got the security info another way (social engineering). On a failure the Agent spots it and warns its user at the halfway mark, 30 seconds in.",
                        "Success: implant **one command** without a Check (time below). Another command needs another hack. No command lasts over 24 hours.",
                    ],
                },
                {
                    table: {
                        head: ["Agent", "Remote DV", "Physical access DV"],
                        rows: [
                            ["Poor Quality", "17", "15"],
                            ["Standard Quality", "21", "17"],
                            ["Excellent Quality", "24", "21"],
                        ],
                        num: [1, 2],
                    },
                },
                {
                    table: {
                        head: ["Command", "Examples", "Time"],
                        rows: [
                            ["Basic function", "Notification tone, flashlight on, mute, switch off.", "3 seconds (1 Round)"],
                            ["Core function", "Run an app, place a call, upload or download a file.", "1 minute (20 Rounds)"],
                            ["Secure function", "Change the login; send location to your Breacher for 24 hours; relay calls and CitiNet use for 24 hours; install a backdoor (auto-succeed on hacks for 24 hours).", "5 minutes (100 Rounds)"],
                        ],
                    },
                },
                { p: "The **Crunch Whistle** links your cyberdeck to a Breacher, adding your **Interface** Rank to Electronics/Security Tech Checks to hack Agents. A Tech's tools and Upgrades may help too, at the GM's call." },
                itemBlock('hardware', { filter: (e) => e.id === 'crunch-whistle', columns: ['Slots'] }),
                {
                    cards: [
                        {
                            title: "Detecting and rebooting",
                            blocks: [{ p: "Suspect a hack: Electronics/Security Tech vs the same DV to find it. A **reboot** (5 minutes) always cuts off the Breacher and clears implanted commands. Neither reveals who did it." }],
                        },
                        {
                            title: "Not Netrunning",
                            tone: "threat",
                            blocks: [{ p: "Agents and CitiNet have no NET Architecture and can't be netrun (FAQ). Physical access needs no Breacher; the password, a voice sample or fingerprint, or an Electronics/Security Tech Check gets you in. Getting caught in someone's Agent is a good way to get shot." }],
                        },
                        {
                            title: "Agents in play {pill|GM}",
                            tone: "note",
                            blocks: [{ p: "Run each Agent's personality like an NPC. Dead spots (shielded buildings, underground, the Hot Zone, weather blackouts) make good plot and mood. Agents, apps and accessories make job rewards. An Agent's pattern-spotting is a way to hand players a hint in the world: \"three of the five times you went to Totentanz you called Trauma Team within half an hour…\"" }],
                        },
                    ],
                },
            ],
        },
        {
            id: "drugs",
            title: "More drugs & poisons {pill|IR4}",
            source: "Interface RED vol. 4 “Hornet's Pharmacy” pp. 3–8, Black Chrome+ pp. 12–14; vol. 2 p. 24; vol. 5 Solo of Fortune pp. 128–129; Black Chrome+ pp. 4–5; Danger Gal Dossier p. 148; Seeing Double pp. 7–8; Night City 2045 p. 307; Con Jobs 2026 Part 2 p. 5; Core Rulebook pp. 149, 227–229, 355; Core FAQ v1.3; Edgerunners Mission Kit rulebook p. 30 (Immunoblockers)",
            blocks: [
                { p: "Core street drugs (Black Lace, Blue Glass, Boost, Smash, Synthcoke) and how doses and addiction work: [Street drugs](/reference/general#drugs) and [Medtech](/reference/medtech#drugs). On taking a dose, the Primary Effect applies; when it ends, `WILL + Resist Torture/Drugs + 1d10` vs the Secondary DV or suffer the Secondary Effect. Every drug: [drugs in the compendium](/compendium/drugs)." },
                { h3: "Street drugs beyond the core" },
                itemBlock('drugs', { filter: (e) => e.category === 'Street drug' && firstBook(e) !== 'core', columns: ['Effect', 'Secondary', 'Lasts'] }),
                { h3: "Poisons" },
                itemBlock('drugs', { filter: cat('Poison'), columns: ['Effect'] }),
                { h3: "Additive compounds" },
                { p: "Mixed into a Vial of Poison or Biotoxin as an Action. The same compound applied twice doesn't stack." },
                itemBlock('drugs', { filter: cat('Poison additive'), columns: ['Effect'] }),
                { h3: "New pharmaceuticals" },
                { p: "Sedative and Veritas are learned through Medical Tech (Pharmaceuticals) like the core ones and follow the same rules: see [Pharmaceuticals](/reference/medtech#pharma). Lemon-Aid Rx is a promotional drink that works like Surge." },
                itemBlock('drugs', { filter: (e) => ['sedative', 'veritas', 'lemon-aid-rx'].includes(e.id), columns: ['Effect', 'Lasts'] }),
                { p: "Delivery: an [Airhypo](/compendium/gear/airhypo) or [Multihypo](/compendium/gear/multihypo), [Arrowhypo](/compendium/ammo/arrowhypo-ammunition) and Airburst ammo (see [Combat chemistry](#combat-chemistry)), or the Bodyweight AutoInjector and Pursuit Security Gas Jet in [Cyberware](/reference/cyberware). The Suzumebachi Assassin Drone from Hornet's Pharmacy is in [Vehicles](/reference/vehicles).", muted: true },
            ],
        },
        {
            id: "combat-chemistry",
            title: "Combat chemistry {pill|IR5 SoF} {warn|Check with GM}",
            source: "Interface RED vol. 5 Solo of Fortune 2045 “Better Killing Through Chemistry” pp. 125–129; Seeing Double p. 7",
            blocks: [
                { p: "Six military chemical weapons. They work like street drugs: the Primary Effect on the dose, then `WILL + Resist Torture/Drugs + 1d10` vs the Secondary DV when it ends (Anti-Cerebral has no duration: roll at once). **None is addictive**, but several hit harder if you lack a particular piece of chrome (Pain Editor, Cyberspine, Speedware or a Berserk Implant). Red Lace and White Lace, from the same article, are street drugs: [above](#drugs)." },
                {
                    cards: [
                        {
                            title: "Getting it into them",
                            blocks: [
                                {
                                    list: [
                                        "[Airhypo](/compendium/gear/airhypo): one dose, an Action on a willing target, or a Melee Weapon Attack that delivers it on a hit instead of damage.",
                                        "[Multihypo](/compendium/gear/multihypo): one dose of each drug loaded, but only into a willing or unconscious target.",
                                        "[Arrowhypo](/compendium/ammo/arrowhypo-ammunition): an arrow holding one dose. No damage; meat hit gets the dose. Recoverable like a Basic Arrow.",
                                        "Airburst [grenade](/compendium/ammo/airburst-grenade) or [rocket](/compendium/ammo/airburst-rocket): loaded with 3 doses of one drug. No damage; everyone meat hit is gassed with a dose. Nasal Filters, gas masks and the like stop it.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                itemBlock('drugs', { filter: cat('Combat chemistry'), columns: ['Effect', 'Secondary', 'Lasts'] }),
                { p: "Developed by Biotechnica and the US military from Colombian plants during the Second Central American War, tested on soldiers who didn't know. They're on the secondary market now, and Biotechnica is rumoured to be repackaging them for police \"security\" use.", muted: true },
            ],
        },
        {
            id: "drinks",
            title: "Drinks and getting drunk",
            source: "Mixing Drinks, Changing Lives (VA-11 HALL-A) pp. 15–18; Core Rulebook p. 130; Black Chrome; Everyday Items; Interface RED vol. 4; Tales of the RED: Street Stories; Night City 2045; Data Pack",
            blocks: [
                { p: "Drinks mixed by a [Drink Master 5000](/compendium/gear/the-drink-master-5000) from five chemicals: Adelhyde (sweet), Powdered Delta (sour), Bronson Extract (bitter), Flanergide (spicy) and Karmotrine (the alcohol). A bartender programs it; a canister of one chemical is 100eb (Premium), about 100 units. Bar prices by kind of place: [Living](/reference/living#services)." },
                {
                    cards: [
                        {
                            title: "Getting drunk {pill|GM guideline}",
                            tone: "threat",
                            blocks: [
                                { p: "After **8–10 units of karmotrine** in all (about two beers), make a **DV11 Resist Torture/Drugs** Check; the DV goes up **2** for every further 8–10 units. Fail: drunk, **−4** to Checks (Core's \"extremely drunk\"). Merely buzzed, the GM may use **−2**." },
                            ],
                        },
                        {
                            title: "Real drinks in units",
                            blocks: [{ p: "**4 units of karmotrine** ≈ a 12 oz can of beer ≈ 8 oz of malt liquor ≈ a 5 oz glass of wine ≈ 2.5 oz of liqueur ≈ 1.5 oz of brandy ≈ a 1.5 oz shot of spirits." }],
                        },
                    ],
                },
                { h3: "Drink Master 5000 drinks {pill|VA-11}" },
                itemBlock('drugs', { filter: (e) => firstBook(e) === 'mixing-drinks', columns: ['Effect'] }),
                { h3: "Bar and signature drinks" },
                { p: "Everything else poured in Night City, from Core's bar drinks to the house specials of Night City 2045's and the Data Pack's venues. Where to drink: [Districts & places](/reference/districts).", muted: true },
                itemBlock('drugs', { filter: (e) => e.category === 'Drink' && firstBook(e) !== 'mixing-drinks', columns: ['Effect'] }),
            ],
        },
        {
            id: "pets",
            title: "Cyberpets {pill|IR5}",
            source: "Interface RED vol. 5 “Your New Best Friend” pp. 71–82",
            blocks: [
                {
                    cards: [
                        {
                            title: "Upkeep",
                            blocks: [{ p: "Pay the pet's own **Lifestyle** every month, in full even if bought mid-month. It needs room in your Housing: Mooks no bed, Lieutenants 1 bed, Mini-Bosses 2, Bosses 3. Ask the landlord." }],
                        },
                        {
                            title: "Training",
                            blocks: [
                                { p: "**Animal Handling Base (INT + Animal Handling) 10+** and it loves you, fights beside you and obeys. Under 10, the GM runs it. Unpaid Lifestyle, cramped housing or mistreatment: the GM decides (it runs, refuses, turns on you). An Animal Handling Check regains control only for a while: put time, care and money in right away or it goes rogue again." },
                                { p: "Teaching it to use new chrome: a day of training and Animal Handling vs the Installation DV. Failing doesn't turn it against you, but it only eats and sleeps until you try again and succeed." },
                            ],
                        },
                        {
                            title: "Adding chrome",
                            blocks: [{ p: "Almost all human cyberware comes in animal-compatible versions, at the same DVs as for a human. It needs a Medtech with **Science (Biology) 4+** and a specialist facility (GM), or the operation fails and the pet dies. Animal chrome is species-specific: moving it to another species takes a Tech Upgrade for cross-species compatibility, and size still matters (a bear's eye won't fit a rat)." }],
                        },
                        {
                            title: "Slots",
                            blocks: [{ p: "Each pet has a base set of cyberware plus free slots. No Tech Upgrade adds slots, but one piece can be upgraded to take 0. Removing base chrome frees nothing; removing later additions does." }],
                        },
                        {
                            title: "Buying one",
                            blocks: [{ p: "A pet's price and the category a Fixer sources it at can differ (the Forever Turtle costs 2,000eb but sources as Very Expensive). In the stat lines, C# is the Combat Number: add `1d10` for its attacks." }],
                        },
                    ],
                },
                itemBlock('gear', { filter: cat('Cyberpet') }),
                { p: "Biotechnica revived the 2020s Cyberpet line; Cyberpet+ (the Cyberbear) is its military and security line, and a few escaped Cyberbears live feral in the Yukon Valley. Biotechnica claims nothing's wrong, but bioforms in the field have shown erratic, cyberpsychotic behaviour.", muted: true },
            ],
        },
        {
            id: "breaking",
            title: "Breaking & maintaining gear {pill|IR5}",
            source: "Interface RED vol. 5 “Breaking Your Stuff” pp. 3–12 (optional rules); Core Rulebook p. 140; Core FAQ v1.3",
            blocks: [
                { callout: "Optional rules: use them for every item, a few key ones, or not at all. Repair DVs and times: [Repairing](/reference/tech#repair)." },
                {
                    cards: [
                        {
                            title: "Damaged",
                            tone: "threat",
                            blocks: [{ p: "Usable, but liable to **malfunction**. The GM applies it for poor upkeep, misuse or harsh conditions. Spotting it: a suitable DV13 Tech Check and 1 minute, or opposed by the seller's Forgery." }],
                        },
                        {
                            title: "Destroyed",
                            blocks: [{ p: "Doesn't work until repaired with the right Tech Skill (or briefly with Field Expertise). Armour at 0 SP and vehicles at 0 SDP are Destroyed. **Destroyed Beyond Repair** can never be fixed." }],
                        },
                        {
                            title: "Resale and salvage value",
                            blocks: [{ p: "Damaged sells one price category lower; Destroyed two lower (if a Fixer will take it). The same for a Tech breaking it down for Maker materials. Beyond Repair is worthless. Fixers with Operator 4+ spot Damaged gear unless it's disguised." }],
                        },
                        {
                            title: "What doesn't count",
                            blocks: [{ p: "Lost HP, SDP or SP isn't Damaged, and repairing it isn't maintenance. Armour with extra functions (lights, style bonus) keeps them at 0 SP unless the GM rules the whole item Damaged." }],
                        },
                    ],
                },
                { h3: "Maintenance" },
                { p: "Live the listed Lifestyle or better and gear of that value is maintained automatically. Pricier gear needs time once a month and a Skill Check; fail and you start over halfway through. Each attachment or upgrade is maintained separately. Anyone can make the Check, but your Lifestyle covers only your own gear. Maintenance clears Damaged and any ongoing malfunction. No cost beyond Lifestyle and time. Unmaintained gear doesn't become Damaged by itself: the GM applies it when the circumstances call for it. Items that repair themselves or other things can't do maintenance that way." },
                {
                    table: {
                        head: ["Gear value", "Drones & vehicles", "Lifestyle covers it", "Check DV", "Time"],
                        rows: [
                            ["0eb+", "0eb+", "Kibble", "13", "30 minutes"],
                            ["500eb+", "20,000eb+", "Generic Prepak", "15", "1 hour"],
                            ["1,000eb+", "50,000eb+", "Good Prepak", "17", "3 hours"],
                            ["5,000eb+", "100,000eb+", "Fresh Food", "21", "1 day"],
                        ],
                        num: [3],
                    },
                },
                {
                    table: {
                        head: ["Gear", "Maintenance Skill"],
                        rows: [
                            ["Armor, general gear", "Basic Tech"],
                            ["Cyberdecks, drones, personal electronics", "Electronics/Security Tech"],
                            ["Cyberware", "Cybertech"],
                            ["Vehicles", "Land, Sea or Air Vehicle Tech"],
                            ["Weapons", "Weaponstech"],
                        ],
                    },
                },
                { p: "Lending your gear to a richer crewmate so their Lifestyle maintains it, then borrowing it back, is the GM's call.", muted: true },
                {
                    cards: [
                        {
                            title: "Role perks",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "**Tech:** Lifestyle counts one level higher for all their gear.",
                                        "**Solo, Lawman:** one level higher for weapons and armour.",
                                        "**Netrunner:** one higher for cyberdecks, Bodyweight Suits, Virtuality Goggles.",
                                        "**Media:** one higher for cameras, mics and story-making kit.",
                                        "**Rockerboy:** one higher for instruments, mics, amps and performance kit.",
                                        "**Exec:** no upkeep on gear their employer assigns the team.",
                                        "**Medtech:** no upkeep on gear from their Role Ability (cryopumps).",
                                        "**Nomad:** no upkeep on Moto vehicles and upgrades.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: "What can damage gear",
                            tone: "threat",
                            blocks: [
                                {
                                    list: [
                                        "No maintenance.",
                                        "A Critical Injury to where it's worn or stowed.",
                                        "Electrocution (not EMP effects).",
                                        "Weather or environments bad enough to hurt you.",
                                        "An attack doing **20+ damage** after SP, or another hit on gear at 0 HP, SP or SDP.",
                                        "Two or more Rounds on fire or in radiation.",
                                        "Repeated toxins or long drug use (cyberware).",
                                    ],
                                },
                                { p: "Always the GM's call, never automatic, and never a way to punish players.", muted: true },
                            ],
                        },
                        {
                            title: "Malfunctions",
                            blocks: [{ p: "The GM picks the moment (or uses one whenever you roll a natural 1 with poorly maintained gear), then rolls 1d6, chooses or improvises. Several tables fit? Pick one. A malfunction lasts its listed time, then the gear works normally again. A Tech with Field Expertise can jury-rig it as an Action vs the maintenance DV: it works for 10 minutes per Field Expertise point, then the malfunction comes back." }],
                        },
                    ],
                },
                { h3: "Malfunction tables (1d6)" },
                {
                    table: {
                        head: ["Gear", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["General gear & personal electronics", "1 day: no bonuses from it, −1 to related Checks.", "It hurts you: 5 damage to HP.", "Next use, it breaks: Destroyed.", "1 minute: no bonuses, −2 to Checks using it.", "1 hour: one function (GM's choice) refuses to work.", "This month it isn't maintained, whatever your Lifestyle or Check."],
                            ["Armor", "1 day: each ablation loses 1 extra SP.", "1 day: falls off if you take a Critical Injury there.", "1 day: every hit deals 1 to HP and ablates 1, even if stopped.", "1 day: Armor Penalty +1, even from 0.", "1 minute: SP halved vs firearms and explosives.", "1 day: first ablation loses 2 extra SP."],
                            ["Weapons & explosives", "1 minute: −1d6 damage.", "Ranged: next attack targets an ally within 6 m of the target. Melee: dropped. Thrown: goes off at your feet (your Attack Check still sets the DV for anyone Evading).", "−2 to your next attack with it.", "1 minute: its damage rolls can't cause Critical Injuries.", "Jams after the next attack, whatever its Quality. Thrown: lands and doesn't go off; it can be picked up and used again.", "Firearm: loaded ammo Destroyed Beyond Repair. Melee/bow: Poor Quality for 1 minute (already Poor: Destroyed and useless for that minute). Thrown: fizzles."],
                            ["Cyberdeck", "A bonus Program inverts: penalty equal to its bonus on next use.", "Next Jack Out a random Program is Destroyed.", "A random Black ICE attacks you for 1 Round after rezzing (no Black ICE: a random Program off for 1 minute).", "Next damage in the NET: DV15 Electronics/Security Tech or unsafe Jack Out.", "Next Jack In it beeps for 1 minute unless Destroyed.", "1 minute after Jacking In: −1 NET Action (min 1), even if you Jack Out and back in."],
                            ["Cyberlimb & related borgware", "An option is off for 1 minute (a deployed one won't retract).", "Nervous tic: −2 Social Checks for 1 minute.", "DV15 Concentration or drop what it holds / fall prone.", "1 hour: a crit (natural 10) using it gives you Torn Muscle.", "It lashes out: Brawling Attack on the nearest target.", "1 minute: arm can't drop or pick up; leg −1 MOVE (min 1)."],
                            ["Cyberoptics, cyberaudio", "Junk data for 1 minute or until an Action clears it: −1 to sight/hearing Checks.", "1 minute: −1 to spatial awareness (eyes) or balance (ears).", "1 hour: one colour only, or a constant ringing.", "1 hour: won't link to anything but its own options (Agents, chipware, tracers).", "An option switches on for 1 Round: −2 to sight/hearing Checks.", "1 hour: can't recognise faces (eyes) or voices (ears)."],
                            ["External, internal & fashionware", "1 day: toxic leak, −2 Resist Torture/Drugs.", "Heat spike: 5 damage to HP, armour doesn't help.", "1 hour: flickers, buzzes or stinks; lose W&S and Grooming bonuses, −2 Social Checks.", "1 Round: DV13 Concentration before each Check or it fails.", "1 day: shuts down. Muscle & Bone Lace works but +1 to Death Saves; armour works but can't self-repair.", "1 day: infected, +5 bonus damage from Critical Injuries there."],
                            ["Neuralware", "1 day: −4 Concentration.", "A random option toggles; switching it back takes an Action.", "1 Round: DV13 Concentration before each Check or it fails.", "1 minute: intoxicated, −2 to all Checks.", "1 hour: −1 to INT Skills.", "1 minute: you speak only gibberish."],
                            ["Linear Frame & Cyberchair", "1 minute: GM shifts you 2 m left or right after each Move.", "5 damage to HP, armour doesn't help.", "1 hour: frame gives no BODY (HP, Wound Threshold, Death Save unchanged); chair −1 MOVE.", "1 minute: −1 to DEX and REF Skills.", "1 hour: knocking, −2 Stealth unless still.", "Leak: internal frame −2 Resist Torture/Drugs for 1 day; external or chair leaves a foul trail."],
                            ["Drone", "Next attack hits you or an ally.", "1 hour: sees everyone as friend or everyone as foe (GM).", "1 hour: deactivates if more than 2 m from its control signal.", "1 day: countering it with Electronics/Security Tech takes 1 Action, not 5 minutes.", "An option fails for 1 minute.", "1 hour: MOVE halved."],
                            ["Vehicle", "1 day: DV15 Vehicle Tech to start it, or waste the Action.", "1 minute: radio, lights, horn, wipers go haywire.", "1 hour: speeds halved.", "1 day: GM may call DV15 Vehicle Tech or it stalls (Action to restart).", "1 hour: −2 to drive or pilot.", "1 hour: hits on it deal ×2, as a weak spot."],
                        ],
                    },
                },
                { p: "Repairing anything not covered by another Tech Skill is Basic Tech, armour included; repairs cost time, not parts (FAQ). A firearm kept up with a [Gun Cleaning Kit](/compendium/gear/gun-cleaning-kit) takes only 1 hour to repair {pill|Everyday Items}.", muted: true },
            ],
        },
        {
            id: "salvage",
            title: "Salvaging {pill|IR3}",
            source: "Interface RED vol. 3 “Salvaging Night City” pp. 31–35",
            blocks: [
                { p: "A downtime activity: **one week**, and not on days you do another downtime activity (healing, hustling). Bring tools, a way to haul it, and the right kit: radiation suit, breathing mask, rope, grapple, flashlight." },
                {
                    steps: [
                        "**Pick a category**, or take whatever you find and roll 1d6: 1 Cyberware, 2 Weapons, 3–4 General Gear, 5 Armor, 6 Cyberdecks and Programs.",
                        "**Basic Tech Check** against the table: the higher, the more it's worth. A Critical Failure finds nothing and rolls on Perils.",
                        "**Pick items** from that category whose costs add up to the worth; leftover worth is lost. Everything is **Destroyed** until repaired (see [Repairing](/reference/tech#repair)).",
                    ],
                },
                {
                    table: {
                        head: ["Worth", "Whatever you find", "Specific category"],
                        rows: [
                            ["10eb", "DV9", "DV13"],
                            ["20eb", "DV13", "DV15"],
                            ["50eb", "DV15", "DV17"],
                            ["100eb", "DV17", "DV21"],
                            ["500eb", "DV24", "DV29"],
                            ["1,000eb", "DV29", "—"],
                        ],
                        num: [1, 2],
                    },
                },
                { h3: "Perils of salvaging (1d6)" },
                {
                    table: {
                        head: ["1d6", "What happened"],
                        rows: [
                            ["1", "Collapse: 6d6 damage (armour applies) and a roll on Critical Injuries to the Body."],
                            ["2", "Firefight: 6d6 damage (armour applies)."],
                            ["3", "High Level Radiation for 1d10 Rounds. A Radiation Suit negates it."],
                            ["4", "Floor gives way: 30 m fall, 6d6 (armour applies), unless you have a Grapple Hand or Gun or catch the edge."],
                            ["5", "Toxic gas for 1 Round, as a Vial of Biotoxin. A breathing mask or air supply negates it."],
                            ["6", "Live wire: electrocuted for 1 Round. See [Hazards](/reference/combat#hazards)."],
                        ],
                        num: [0],
                    },
                },
                {
                    cards: [
                        { title: "Hot Zone", blocks: [{ p: "The old Corp Plaza ruins: lots of old tech, plus scavvers and radioactive hot spots." }] },
                        { title: "Combat Zones", blocks: [{ p: "South Night City, Old Combat Zone, Old Japantown, Little China. Mostly picked over, and probably gang turf: deal, sneak or fight." }] },
                        { title: "Scrapyards", blocks: [{ p: "Full of demolition junk, but Corp-owned: security shoots first." }] },
                        { title: "The Perimeter", blocks: [{ p: "Ghost towns, motels, factories in the Badlands. Nomads, not gangs; they usually let you salvage what they don't need." }] },
                    ],
                },
            ],
        },
        {
            id: "loot",
            title: "Achievements & mystery boxes {pill|IR4}",
            source: "Interface RED vol. 4 “Achievements and Loot Boxes” pp. 23–30 (optional)",
            blocks: [
                {
                    cards: [
                        {
                            title: "Earning",
                            blocks: [{ p: "The Crew earns an Achievement the first time a character (or a player) meets it, as the GM judges. Each one only once per Crew." }],
                        },
                        {
                            title: "Spending",
                            tone: "ok",
                            blocks: [
                                {
                                    list: [
                                        "Any time, no Action, by **unanimous** Crew decision:",
                                        "**Reroll** one player's d10 and keep the higher, before the GM announces the outcome. Not on Death Saves.",
                                        "Or a **Mystery Box**: roll 1d10 for the box; opening it (an Action) rolls 1d6 for what's inside. It appears silently within 10 m of an Edgerunner, somewhere nobody is looking.",
                                    ],
                                },
                            ],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Achievement", "Requirement"],
                        rows: [
                            ["15 Minutes of Fame", "Reach Reputation 7."],
                            ["Bad Day", "Survive a fight with 3+ Critical Injuries across the Crew; everyone lives."],
                            ["Chamber 36", "Beat an enemy with Martial Arts Base 18+ one-on-one using only Brawling, Evasion, Melee Weapon and Martial Arts."],
                            ["Chippin' In", "A character's first cyberware, with Humanity Loss."],
                            ["Clotheshorse", "Own a piece from every core fashion style."],
                            ["Dirty Duck", "Bathe in a tub holding 100,000eb+ in cash."],
                            ["Double Kill", "Kill more than one enemy with one explosive."],
                            ["Flatlined", "Hold a funeral for a dead PC."],
                            ["Gamer", "Clear an [Elflines Online](#elflines) dungeon with no elf dying."],
                            ["Going Dark", "Finish a Typical or Dangerous job without a single Round of combat."],
                            ["Ground Zero", "Stand in the ruins of Arasaka Towers."],
                            ["The Happiest Place", "Ride the Playland by the Sea roller coaster and survive."],
                            ["High Life", "Every member buys a Fresh Food Lifestyle in the same month."],
                            ["Inner Peace", "Recover 14+ Humanity through therapy."],
                            ["Input/Output", "Go on a date in Night City."],
                            ["Investment", "Buy a Luxury or Super Luxury item at a Night or Midnight Market."],
                            ["Longshot", "Sniper-rifle headshot kill at 800 m."],
                            ["Night City Legend", "Skill Level 10, Role Ability Rank 10, or Reputation 10."],
                            ["One is the Loneliest Number", "End a fight on exactly 1 HP."],
                            ["Payday", "Complete and get paid for a Dangerous job."],
                            ["Perfect Attendance", "Every player on time for three sessions running."],
                            ["Pub Crawl", "Buy and drink a drink in a bar in every Night City district."],
                            ["Road Warrior", "Survive a mission in the Badlands."],
                            ["Self-Improvement", "Take or audit a course at Night City University."],
                            ["Strange Weather", "Survive an outdoor fight during Strange Weather (Blood Rain, Acid Rain, Sandstorm)."],
                            ["The Edge", "EMP 1 or less from cyberware after character creation."],
                            ["Totaled", "Destroy a vehicle owned by the Crew or their Nomad family."],
                            ["Trophy Hunter", "A signature item from the Bozos, Inquisitors, Maelstrom, Piranhas, Red Chrome Legion, Tyger Claws, NCPD, Trauma Team and Danger Gal."],
                            ["Vengeance", "Kill whoever was directly responsible for a PC's death."],
                            ["VIP", "Get invited to a Midnight Market."],
                        ],
                    },
                },
                { h3: "Mystery boxes" },
                { p: "Weapons come fully loaded (GM picks the ammo). {pill|BC} = from Black Chrome: weapons and armour on [Weapons & armour](/reference/weapons), cyberware on [Cyberware](/reference/cyberware), the AirWell on [General gear](#gear). Other DLC items are in this reference's other pages. Each box is also a [compendium entry](/compendium/gear?cat=Mystery%20Box). Making your own: the contents run roughly 50, 100, 100, 100, 100 and 500eb.", muted: true },
                {
                    table: {
                        head: ["1d10 Box", "1", "2", "3", "4", "5", "6"],
                        rows: [
                            ["1 Bound in rope", "Rope ×2 (60 m each)", "Virtuality Goggles", "Grapple Gun", "Vial of Poison", "Urban Flash Jewelry", "Cybermatrix Gang Jazzler (Cybermas)"],
                            ["2 Chipped paint", "Teargas Grenade", "GunMart Smart Special {pill|BC}", "Bicycle (Spinning Your Wheels)", "Flare Gun and a Road Flare (Woodchipper's Garage)", "Bulletproof Shield", "Militech Crusher (Gunmas)"],
                            ["3 Dripping wet", "Smash ×5", "Airhypo loaded with Black Lace", "Bodyweight AutoInjector (Hornet's Pharmacy)", "Everest VentureWare AirWell 50 {pill|BC}", "Poison Grenade", "T-R4 Detonator Fluid {pill|BC}"],
                            ["4 Freezing cold", "Bohemian Mirrorshades", "Street Viper Riding Suit {pill|BC}", "Two Sponsored Cybereyes {pill|BC}", "SkidRow Trench {pill|BC}", "Airhypo loaded with Prime Time", "Laser Light Street Jacket {pill|BC}"],
                            ["5 Gift wrapped", "Binoculars", "Light Armorjack body", "Excellent Quality Medium Pistol", "Video Camera", "NeuTongue (Must Have Cyberware Deals)", "Reflex Co-Processor {pill|BC}"],
                            ["6 Lime green X", "Boxed copy of Elflines Online", "Two Disposable Cell Phones", "Modular Finger Cyberhand {pill|BC}", "Leisurewear Jewelry", "Agent", "Smart Glasses"],
                            ["7 Melted", "Scavenged Armor body (Black Chrome+)", "Incendiary Grenade", "Neo-Soviet Cyberarm {pill|BC}", "Stolbovoy ST-5 Assault Rifle (Gunmas)", "Everest VentureWare SurvivalMaster (Black Chrome+)", "Flamethrower"],
                            ["8 Lipstick kiss", "Light Melee Weapon", "Mr. Studd Sexual Implant", "Shuriken Tornado Grenade {pill|BC}", "Asia Pop Footwear", "Two Businesswear Tops", "White Hornet Tanto {pill|BC}"],
                            ["9 Reeking of oil", "GunMart Bubba Buster {pill|BC}", "Overlord Handcannon {pill|BC}", "Nomad Leathers Footwear", "Poor Quality Sniper Rifle", "Sniping Scope", "Smartgun Link"],
                            ["10 Signs of repair", "Utility Tomahawk {pill|BC}", "Holo Projector Palm (Must Have Cyberware Deals)", "Techtool", "Audio Recorder", "Armor Piercing Grenade", "Techscanner Cyberware"],
                        ],
                    },
                },
            ],
        },
        {
            id: "elflines",
            title: "Elflines Online {pill|Elflines}",
            source: "Elflines Online DLC pp. 2–5; Interface RED vol. 1 “Elflines Online” pp. 40–44; Interface RED vol. 2 “Daeric Sylar's Guide to ELO” pp. 42–48 (loot)",
            blocks: [
                { p: "Segotari's braindance MMO: you play an elf on CitiNet servers, fighting monster hordes and other players; guilds are called **Elflines**. What it costs, what your Lifestyle covers and the game as a pastime: [Elflines Online on Living](/reference/living#elflines). This section is the rules for playing your elf; spells are in [Magic Returns](#elflines-magic)." },
                { h3: "Making an elf" },
                {
                    steps: [
                        "**Complete Package** with **50 STAT points** and **60 Skill points**. No LUCK; every STAT (INT, REF, DEX, TECH, COOL, WILL, MOVE, BODY, EMP) 3 to 8 at creation. No Role.",
                        "**Skills** from the ELO list below only, none above 6 at creation, no required Basic Skills. Every elf has **Language (Elven) 4** free.",
                        "**An Elfname** and **200gp** of gear from the Armory; keep what you don't spend. You start at **Rank 0**.",
                        "**Magic** {pill|Magic Returns}: buy a Spellstone for 10eb when you make the account and the elf can take the Magic Skill at creation.",
                    ],
                },
                { p: "**ELO Skills** (several RED Skills combined into one; {warn|x2} costs 2 per level): Animal Handling (EMP in ELO), Archery {warn|x2}, Athletics/Contortionist, Basic Tech/Weaponstech, Brawling, Conceal/Reveal Object, Composition/Education, Concentration, Endurance/Resist Torture/Drugs, Evasion/Dance {warn|x2}, First Aid/Paramedic/Surgery {warn|x2}, Language (Elven), Melee Weapon {warn|x2}, Perception, Persuasion/Trading, Pick Lock/Pick Pocket, Pilot Sea Vehicle, Play Instrument, Riding (EMP in ELO), Stealth, Tracking, Wilderness Survival, and Magic (INT) {pill|Magic Returns}." },
                { h3: "The Armory" },
                { p: "Each in-game item plays as the RED item named. Prices are in gold; 1eb buys 100gp at any time. Everything else the game sells: [Elflines Online items in the compendium](/compendium/gear?cat=Elflines%20Online)." },
                itemBlock('gear', { filter: (e) => e.id.startsWith('elo-') && !e.id.startsWith('elo-tcg-') }),
                {
                    cards: [
                        {
                            title: "Fighting",
                            blocks: [{ p: "Every elf can dodge ranged attacks with Evasion, as if dodging bullets, whatever its REF. With Magic Returns, elves and Miasmelves can also dodge spells like arrows. Elf fights are tuned to end quicker than RED ones." }],
                        },
                        {
                            title: "Healing and repairs",
                            tone: "ok",
                            blocks: [{ p: "Outside combat and outside the Miasma, a Stabilized elf heals to full HP within a minute, and a Quick Fixed Critical Injury counts as Treated at once. Repairs take 1 minute and cost half the item's RED price, in gp. [Sacred Herbs](/compendium/gear/elo-sacred-herbs) work as Speedheal for anyone, with no wait between them." }],
                        },
                        {
                            title: "The Miasma",
                            tone: "threat",
                            blocks: [{ p: "Everywhere except the Major Cities and the temporary Camps players make with Wilderness Survival. Inside it there's no quick healing after you're Stabilized, no Treatments, and **PvP is on**." }],
                        },
                        {
                            title: "Death tax",
                            tone: "threat",
                            blocks: [{ p: "At 0 HP your elf dies, respawns at its last camp and pays a **2,000gp death tax** (20eb of real money). In the Miasma, whoever struck the killing blow, if they aren't in your Elfline, gets **1,000gp** of whatever you pay, now or weeks later." }],
                        },
                        {
                            title: "Revive Sickness",
                            blocks: [{ p: "Can't pay the death tax? **Revive Sickness**: MOVE 1 until you pay the 2,000gp. A [Revive Sickness Cure](/compendium/gear/elo-tcg-loot-revive-sickness-cure) loot card from the card game removes it for free." }],
                        },
                    ],
                },
                { h3: "Ranks and Titles" },
                { p: "Rank 0 to **Rank 10**, usually a Rank for each quest or dungeon cleared; nothing goes past 10. **Ranks 1–3**: +1 to a STAT (you must take it, and only at these Ranks). **Ranks 4–10**: +2 to one {warn|x2} Skill (Archery, Evasion/Dance, First Aid/Paramedic/Surgery, Melee Weapon), or +2 to two different other Skills. At **Rank 3** the elf takes a **Title** for the STAT it raised most:" },
                {
                    table: {
                        head: ["STAT raised most", "Title"],
                        rows: [
                            ["INT", "Sage"],
                            ["REF", "Bowmaster"],
                            ["DEX", "Bladedancer"],
                            ["TECH", "Quickhand"],
                            ["COOL", "Warmheart"],
                            ["WILL", "Wildblood"],
                            ["MOVE", "Windkin"],
                            ["BODY", "Barkshield"],
                            ["EMP", "Druid"],
                            ["An even spread", "Wayfarer"],
                        ],
                    },
                },
                { h3: "Monsters and loot {pill|GM}" },
                {
                    cards: [
                        {
                            title: "Turning mooks into monsters",
                            blocks: [{ p: "Take any RED Mook, replace its best ranged weapon Skill with Melee Weapon or Archery, give it a matching Armory weapon, and theme it on a piece of its cyberware: a Boosterganger becomes a gremlin, a Security Officer with Wolvers a bearwolf. Set difficulty as for RED characters, and run more fights since they end quicker. A big late threat: the Green Dragon is a Pyro with a ROF 2 Flamethrower. Ready-made monsters: [Elflines monsters in the compendium](/compendium/npcs?cat=Elflines%20monster)." }],
                        },
                        {
                            title: "Loot",
                            tone: "ok",
                            blocks: [{ p: "Keep it sparse. Epic loot is an Excellent version of an Armory item. A pack of monsters drops gp, a 50gp monster part or Armory items; a dungeon's final boss gives gp equal to the eb a RED job of that difficulty pays. Everything can be traded, so good loot sells on The Street too." }],
                        },
                    ],
                },
                { p: "The world map and leveling path, with each dungeon's boss and drop: [Running Elflines Online](/reference/gm#elflines-gm).", muted: true },
                { h3: "Named loot {pill|IR2}" },
                {
                    table: {
                        head: ["Item", "Where it drops", "What it does"],
                        rows: [
                            ["[Shadow's Charm](/compendium/gear/elo-shadows-charm)", "Old Hero's Point", "Hides you from scrying, such as the Whispering Orb."],
                            ["[Golemheart](/compendium/gear/elo-golemheart)", "Empty Vein", "Two-handed shield, 15 HP; regenerates out of combat."],
                            ["[Emerald Slimebow](/compendium/gear/elo-emerald-slimebow)", "Children of Slime, Dripping Cove", "Bow that fires endless slime instead of Arrows (not Poison Arrows)."],
                            ["[Elemental Slime](/compendium/gear/elo-elemental-slime)", "Child of Slime, Dripping Cove", "Spent each time you enter the Rotten Grotto."],
                            ["[Ghostfinger Gloves](/compendium/gear/elo-ghostfinger-gloves)", "Deepgrave", "+2 Pick Lock/Pick Pocket."],
                            ["[Poisonknife](/compendium/gear/elo-poisonknife)", "Firsthold", "Dagger with a permanent poison coating."],
                            ["[Sword of Enthenox](/compendium/gear/elo-sword-of-enthenox)", "Charred Grove", "Longsword: a Critical Injury it deals sets the target Deadly On Fire."],
                            ["[Whispering Orb](/compendium/gear/elo-whispering-orb)", "Whispering Cave", "Once every 5 minutes, the direction of the nearest player outside your Elfline who isn't wearing a Shadow's Charm."],
                            ["[Cloak of Shadowfang](/compendium/gear/elo-cloak-of-shadowfang)", "Razorfire Caverns", "Once every 24 hours, Dash without using an Action."],
                            ["[Sword of Arvish](/compendium/gear/elo-sword-of-arvish)", "Altar of Fire", "Longsword: while you wield it you can't be set on fire."],
                            ["[Heart of Mt. Fire](/compendium/gear/elo-heart-of-mt-fire)", "Altar of Fire", "Shield that's also a one-handed Heavy Pistol firing Incendiary ammo with Archery. Dip it in lava to reload it and restore its HP."],
                            ["[Shadowplate](/compendium/gear/elo-shadowplate)", "Bog of Shadows", "Full Plate that repairs to full SP the moment you take a Critical Injury."],
                            ["[Ring of Dragonkind](/compendium/gear/elo-ring-of-dragonkind)", "Zarzamel the Cursed, Bog of Shadows", "Lets you fight Wolvar the Brash in place of the last elf in the Pit of Dragons."],
                            ["[Scarlet Blackbow](/compendium/gear/elo-scarlet-blackbow)", "Twisted Eldertree", "The only ROF 2 Bow."],
                            ["[Wolvar's Blessing](/compendium/gear/elo-wolvars-blessing)", "Pit of Dragons", "Necklace: wield a Greataxe one-handed."],
                            ["[Dragonscale Armor and Helm](/compendium/gear/elo-dragonscale-armor-and-helm)", "Pit of Dragons", "Leather Armor with SP10."],
                        ],
                    },
                },
            ],
        },
        {
            id: "elflines-magic",
            title: "ELO: Magic Returns {pill|Elflines}",
            source: "Elflines Online: Magic Returns (v1.0) pp. 2–24",
            blocks: [
                { p: "The 2070s-era expansion that put magic into Elflines Online. The game's story: the Eldertree Enthenox, from a timeline where it survived, gave the elves Spellstones and a warning about the **Miasmelves**, evil elves from a timeline where the Hero never rose, serving Daedlus Rasstomb (the Warlock). Around the same time Segotari fired most of the ELO team and handed new content to self-adaptive AIs; players have noticed." },
                { h3: "Spellstones" },
                { p: "Zazzolite artifacts, bought in the game's store and never tradable ([Spellstone](/compendium/gear/spellstone); prices on [Living](/reference/living#elflines)). An elf never knows more than **3 spells**." },
                {
                    cards: [
                        {
                            title: "Attunement",
                            blocks: [{ p: "ROF 1 Action, only if you aren't attuned: consume a Spellstone. It bonds to your elf for good, gives **3 different random spells** (roll on the table below) and the **Magic** Skill (INT, x1 cost), which levels like any other." }],
                        },
                        {
                            title: "Enhancement",
                            blocks: [{ p: "ROF 1 Action, attuned: consume a Spellstone to make one of your spells **Enhanced** (stronger, harder to cast, costlier). Only one at a time: enhancing another de-enhances the old one. You can also consume one just to de-enhance." }],
                        },
                        {
                            title: "Evolution",
                            blocks: [{ p: "An Action, attuned: consume a Spellstone, keep one of your 3 spells, and re-roll the other two (they can't come up as the one you kept)." }],
                        },
                        {
                            title: "Your stone's name",
                            blocks: [{ p: "The three spells' Ancient Elfglish names run together, ordered Z to A by their English names; an Enhanced spell uses its enhanced name. It changes when you enhance or evolve. Zazzolite Aura, Miasma Wave and Dazzling Stars make **Zazzowavifizz**." }],
                        },
                    ],
                },
                { h3: "Casting" },
                {
                    steps: [
                        "Pay the spell's **HP Cost** straight to your HP: armour doesn't reduce it and isn't ablated.",
                        "As a **ROF 1 Action**, roll `INT + Magic + 1d10` vs the DV for the spell's **range type** and the distance (tables below). A spell is a kind of Ranged Attack: elves and Miasmelves can dodge it like an arrow; other creatures may not.",
                        "On a hit, the target takes the damage (armour reduces it and is ablated as normal), then work through the spell's effects in order, sentence by sentence.",
                    ],
                },
                { p: "Spells can't make Aimed Shots unless they say so. A spell hitting a Mortally Wounded target doesn't cause a Critical Injury. **Once per combat** limits only the caster: other elves can still cast the same spell that fight. \"No Action\" on yourself means casting it on yourself is free; \"no roll\" means the casting Check succeeds automatically." },
                {
                    table: {
                        head: ["Range type", "0–6", "7–12", "13–25", "26–50", "51–100", "101–200 m/yds"],
                        rows: [
                            ["Touch", "13", "—", "—", "—", "—", "—"],
                            ["Strike", "15", "13", "17", "—", "—", "—"],
                            ["Word", "15", "15", "15", "17", "17", "—"],
                            ["Bolt", "14", "15", "16", "17", "18", "—"],
                            ["Ball", "—", "15", "13", "15", "17", "—"],
                            ["Ray", "13", "13", "13", "15", "15", "17"],
                            ["Beam", "16", "16", "16", "15", "15", "14"],
                            ["Barrage", "14", "15", "17", "19", "—", "—"],
                            ["Storm", "—", "16", "14", "15", "16", "—"],
                        ],
                        num: [1, 2, 3, 4, 5, 6],
                    },
                },
                {
                    cards: [
                        {
                            title: "Barrage and Storm",
                            blocks: [{ p: "An Action: Magic Check vs the Barrage or Storm DV. On a hit, roll **2d6** and multiply it by the amount you beat the DV by, up to the spell's **Barrage** or **Storm Rating** as the multiplier. Armour applies; the target can still try to dodge." }],
                        },
                        {
                            title: "Breath",
                            blocks: [{ p: "An Action: one Ranged Attack (`INT + Magic + 1d10`) vs **DV14**. On a success, every target you choose in a 6 m/yds (3-square) area next to you and not behind cover is hit. Roll damage once for all of them; each can try to dodge." }],
                        },
                        {
                            title: "Wave",
                            blocks: [{ p: "An Action: **two** Ranged Attacks vs **DV15**. Each success hits everyone but you within 8 m/yds (4 squares) who isn't behind cover. Anyone hit once or twice takes the damage and effects once. Each attack can be dodged." }],
                        },
                        {
                            title: "Explosive",
                            blocks: [{ p: "A keyword on a range: use that range's DV, then it hits everything not in cover in a 10 m/yds (5-square) area, as an explosive (Core p. 174). Each target can try to dodge." }],
                        },
                    ],
                },
                { h3: "Corruption and elements" },
                {
                    cards: [
                        {
                            title: "Spellstone corruption",
                            tone: "threat",
                            blocks: [{ p: "Some spells corrupt your Spellstone when you cast them or when they're cast on you. While it's corrupted some spells work differently and some hurt you more. It lasts until you purify it: go back to a corruption-free safe zone (an Elfline Hall, a player-owned house, a major city), visit a shrine to Enthenox or Arvish, cast Purify Motes on yourself, or find a player who can." }],
                        },
                        {
                            title: "Elementality",
                            blocks: [{ p: "A spell may carry **Air**, **Earth**, **Fire** or **Water** Elementality; **Select** means you pick one when you cast. It applies to the spell's rolled damage only. A creature with an **Elemental Weakness** that takes damage from a matching spell suffers that **Elemental Injury**: one of each at a time, gone when the combat ends." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Elemental Injury", "Effect"],
                        rows: [
                            ["Air", "At the start of its Turn, DV17 Magic Check or it loses its Move Action, can't cast or make Aimed Shots, and is at −2 to all Checks until the end of the Turn."],
                            ["Earth", "At the start and the end of its Turn, DV17 Magic Check or all its worn armour loses 2 SP (armour that can't be ablated is unaffected)."],
                            ["Fire", "Deadly On Fire (Core p. 180); it can't be put out during the combat."],
                            ["Water", "−4 MOVE and −2 to all Checks."],
                        ],
                    },
                },
                { p: "Elemental weaknesses of the Elflands' creatures, from the patch notes (Elite versions +2 Magic base, Bosses +4):" },
                {
                    table: {
                        head: ["Creature", "Weakness", "Magic base"],
                        rows: [
                            ["Bearwolf", "Air", "10"],
                            ["Cursed Head", "Water", "13"],
                            ["Draglin", "Fire", "12"],
                            ["Dragon", "Earth", "12"],
                            ["Golem", "Water", "15"],
                            ["Gremlin", "Earth", "10"],
                            ["Restless Spirit", "Air", "13"],
                            ["Slime", "Fire", "12"],
                            ["Zazzolif", "None (every wild one is attuned to a random Spellstone)", "15"],
                        ],
                        num: [2],
                    },
                },
                { h3: "Random spell" },
                { p: "Flip a coin, then roll `1d20`. The Elfglish names (standard / enhanced) build your stone's name." },
                {
                    table: {
                        head: ["d20", "Tails", "Elfglish", "Heads", "Elfglish"],
                        rows: [
                            ["1", "Blessing of Arvish", "arva / arvish", "Hide Presence", "sho / shoshi"],
                            ["2", "Blessing of Enthenox", "entha / enthenox", "Living Lightning", "zap / zapa"],
                            ["3", "Corrupt Motes", "mia / miasax", "Magic Dance", "vis / vista"],
                            ["4", "Curse of Arvish", "arvo / arvixi", "Magic Eye", "eya / eyas"],
                            ["5", "Curse of Enthenox", "entho / enthish", "Magic Ward", "noh / nohno"],
                            ["6", "Dazzling Stars", "fizz / fizzizzi", "Magnify Spell", "maxa / maxam"],
                            ["7", "Dragonbreath", "draca / dracara", "Miasma Wave", "wavi / wavin"],
                            ["8", "Dragonstrike", "draci / drascio", "Motestorm", "mote / motez"],
                            ["9", "Elemental Aura", "aur / auros", "Power Prism", "pri / prisma"],
                            ["10", "Elemental Barrage", "daka / dakas", "Purify Motes", "puro / puros"],
                            ["11", "Elemental Bolt", "sliv / silvara", "Repair Motes", "moto / motori"],
                            ["12", "Elemental Sphere", "orba / orboros", "Share Spell", "felis / felisaga"],
                            ["13", "Elf Wind", "aera / aerasi", "Siphon Stone", "moza / mozasax"],
                            ["14", "Empower Herbs", "herba / herbala", "Spellsight", "zi / ziti"],
                            ["15", "Erase Injury", "me / medi", "Steal Spell", "tris / tristaga"],
                            ["16", "Floating Shield", "sto / stopdis", "Transmute Spell", "tran / transa"],
                            ["17", "Frozen Touch", "froza / frozara", "Trueflight", "tru / trutru"],
                            ["18", "Golem Fist", "fista / fisticuf", "Walk Elfline", "elgo / elgowo"],
                            ["19", "Goostrike", "goo / gooba", "Zazzolif Friend", "zoom / zoomba"],
                            ["20", "Hateshock", "detes / detesto", "Zazzolite Aura", "zazzo / zazzoli"],
                        ],
                        num: [0],
                    },
                },
                { h3: "The spells" },
                { p: "Standard first; the Enhanced column lists only what changes. \"Corrupted\" means your own Spellstone is corrupted unless it says the target's." },
                {
                    table: {
                        head: ["Spell", "Range", "HP Cost", "Damage", "Element", "Effect", "Enhanced"],
                        rows: [
                            ["Blessing of Arvish", "Touch", "2", "—", "—", "The target's next spell has no HP Cost, if cast by the end of its next Turn.", "Word, HP 3: its next 2 spells."],
                            ["Blessing of Enthenox", "Touch", "2", "—", "—", "+2 to the target's next Magic Check, if made by the end of its next Turn.", "Word, HP 3: its next 2 Magic Checks."],
                            ["Corrupt Motes", "Touch", "3 (0 on yourself)", "—", "—", "Corrupts the target's Spellstone. If it already was, the target casts its non-enhanced spells as Enhanced for the rest of this Round and the next 2.", "HP 2 (0 on yourself): you decide whether it casts as Enhanced, for this Round and the next 3. No Action on yourself. Once per Round."],
                            ["Curse of Arvish", "Word", "2", "—", "—", "−2 to all the target's Checks for the rest of this Round and the next 2. Doesn't stack with other penalties except Elemental Injuries: use the worse.", "HP 5: this Round and the next 3."],
                            ["Curse of Enthenox", "Word", "4", "—", "—", "The target gains an Elemental Weakness of your choice for the rest of this Round and the next 2.", "HP 2: the next 5 Rounds."],
                            ["Dazzling Stars", "Ball", "3", "4d6", "Fire", "Damaged Eye Critical Injury (no Bonus Damage) for 1 minute (20 Rounds).", "Ball (Explosive), HP 5, 3d6: every target Mildly On Fire and Damaged Eye for 1 minute."],
                            ["Dragonbreath", "Breath", "3 (corrupted 5)", "3d6", "Fire", "Targets Mildly On Fire (Strongly if you're corrupted). Each makes DV15 Magic or can't cast until the end of its next Turn.", "HP 5 (corrupted 7); DV17."],
                            ["Dragonstrike", "Strike", "3 (corrupted 5)", "3d6 (corrupted 4d6)", "Fire", "Mildly On Fire; DV17 Magic or it can't cast until the end of its next Turn.", "HP 5 (7), 4d6 (5d6); Strongly On Fire."],
                            ["Elemental Aura", "Touch", "7 (0 on yourself)", "—", "Select", "In combat, once per combat; no Action on yourself. For the rest of this Round and the next 3 the target casts non-enhanced spells of that element as Enhanced and takes no damage from spells of that element.", "Two elements; lasts 1 minute (20 Rounds)."],
                            ["Elemental Barrage", "Barrage", "5", "Barrage 4", "Select", "A barrage of motes at one target.", "HP 9 (corrupted 13); Barrage 5."],
                            ["Elemental Bolt", "Bolt", "3", "5d6", "Select", "A bolt at one target.", "HP 5 (corrupted 7); 6d6."],
                            ["Elemental Sphere", "Ball (Explosive)", "3", "3d6", "Select", "Hits the area.", "HP 5 (corrupted 7); 4d6."],
                            ["Elf Wind", "Wave", "3", "—", "Air", "Targets with corrupted Spellstones take 5 straight to HP (no armour, no ablation), then are purified.", "HP 3 (corrupted 8), 4d6; you and every corrupted target take the 5 and are purified."],
                            ["Empower Herbs", "Touch", "2 (0 on yourself)", "—", "—", "A Sacred Herb the target eats by the end of its next Turn counts as 2. No Action on yourself.", "Touch or Word; counts as 3."],
                            ["Erase Injury", "Touch", "3 (6 if you're Seriously Wounded)", "—", "—", "All the target's Critical Injuries are Treated and it's Stabilized.", "Touch or Word, HP 2 (5); no Action on yourself; once per Round."],
                            ["Floating Shield", "Touch", "2", "—", "—", "In combat, lasts the combat, once per target per combat: the target's shield floats round it and defends it at will. On yourself, no roll and no Action.", "Casting never takes an Action."],
                            ["Frozen Touch", "Touch", "2", "4d6", "Water", "Elemental cold.", "Touch or Strike; 5d6."],
                            ["Golem Fist", "Strike", "2", "3d6", "Earth", "DV15 Magic or a Critical Injury to the body, on top of any the damage causes.", "HP 5; 5d6."],
                            ["Goostrike", "Strike", "5", "3d6", "—", "Corrupts your Spellstone. The target makes DV15 Magic or MOVE −2 (min 1) for 1 minute.", "Touch or Strike, HP 3, 4d6; DV17."],
                            ["Hateshock", "Beam or Ray", "3", "5d6", "—", "Corrupts your Spellstone.", "HP 6 (0 if corrupted); 6d6."],
                            ["Hide Presence", "Touch", "8", "—", "—", "No roll. Until it logs out, the target doesn't show on divination scans such as the Whispering Orb. No Action on yourself.", "HP 2."],
                            ["Living Lightning", "Strike or Ray", "4 (7 as Ray)", "5d6", "Air", "Precise lightning at one target.", "6d6."],
                            ["Magic Dance", "Touch (yourself only)", "4 (corrupted 10)", "—", "—", "No Action; in combat, once per combat: melee weapons you wield get +1 ROF until the combat ends.", "HP 0 (corrupted 10)."],
                            ["Magic Eye", "Touch (yourself only)", "4", "—", "—", "No Action; in combat, once per combat: your base Aimed Shot penalty is −5 until the combat ends.", "Touch or Word (anyone), HP 1; no Action; once per Round."],
                            ["Magic Ward", "Touch (yourself only)", "1", "—", "—", "No Action; in combat, once per combat: until it ends, anyone casting a spell that targets only you is at −2.", "−4."],
                            ["Magnify Spell", "Touch (yourself only)", "1", "—", "—", "No Action; in combat, once per combat: one of your spells is Enhanced until the combat ends.", "HP 3: two spells."],
                            ["Miasma Wave", "Wave", "6", "4d6", "—", "Targets with corrupted Spellstones take 5 more straight to HP.", "Also corrupts your Spellstone, and every target's that wasn't corrupted."],
                            ["Motestorm", "Word", "15 (corrupted 99)", "—", "—", "In combat, once per combat: summon a GM-run Zazzolif into a square (15 HP, Magic base 15; only casts and moves; knows Elemental Aura, Barrage, Bolt and Sphere). It goes for corrupted Spellstones first but never you or your allies, acts right after you, and vanishes when the combat ends or you die.", "HP 10 (99), no Action; the Zazzolif has 20 HP and also knows Purify Motes."],
                            ["Power Prism", "Beam or Ray", "4", "3d6 Beam, 4d6 Ray", "—", "Can make Aimed Shots. Beam: Mildly On Fire. Ray: 5d6 if the target's Spellstone is corrupted.", "Beam, Ray or Storm; HP 5 (10 as Storm); 4d6 Beam, 5d6 Ray, Storm 5. Aimed Shots as Beam or Ray. Beam: Strongly On Fire. Ray: 6d6 against a corrupted target."],
                            ["Purify Motes", "Touch", "1 (0 on yourself)", "5d6 if you choose", "—", "Purifies the target's Spellstone; if it was corrupted, you may also deal 5d6.", "HP 4 (0 on yourself); purifying is optional. A corrupted target you don't purify may take 6d6, one you purify 7d6. No Action on yourself."],
                            ["Repair Motes", "Touch", "3", "—", "—", "Every damaged or destroyed item the target has is restored to perfect condition, armour to full SP.", "Touch or Word, HP 2; no Action on yourself."],
                            ["Share Spell", "Touch", "3", "—", "—", "Lend the target one of your spells until either of you logs out; it may lend you one back. Enhanced spells are lent as standard. Share Spell can't be shared; one shared spell per character.", "HP 1; Enhanced spells are lent Enhanced."],
                            ["Siphon Stone", "Beam", "2", "4d6 (5d6 vs a corrupted target)", "—", "Corrupts your Spellstone. If the target's was corrupted, you heal 3 HP.", "HP 2 (0 if corrupted); also corrupts the target's Spellstone."],
                            ["Spellsight", "Touch or Word", "2", "—", "—", "No roll. Until it logs out, a pop-up shows the target the non-enhanced spells of everyone it can see. No Action on yourself.", "HP 1 (0 on yourself); Enhanced spells show too."],
                            ["Steal Spell", "Touch", "5", "—", "—", "The target makes DV15 Magic or can't cast for 1 minute (20 Rounds); meanwhile you can cast its non-enhanced spells.", "HP 8; DV17; all its spells."],
                            ["Transmute Spell", "Touch (yourself only)", "2", "—", "—", "No Action on a success: your next Touch, Strike, Word, Bolt, Ball, Ray or Beam spell may use any of those range types instead.", "HP 1; no roll."],
                            ["Trueflight", "Touch", "1", "—", "—", "No Action; once per Round. The target's next Bow attack, by the end of its next Turn: for the rest of that Turn each Bow attack it misses can be retried at once with your Magic base instead of its Archery, against the same DV.", "HP 1 (0 on yourself); no roll."],
                            ["Walk Elfline", "Touch", "2", "—", "—", "Not in combat; no roll. You and any willing elves within 12 m/yds who also pay 2 HP teleport next to a member of your Elfline you choose.", "Also any number of willing, logged-in members of your Elfline anywhere (each pays 2 HP)."],
                            ["Zazzolif Friend", "Touch (yourself only)", "3, 5 or 7", "—", "—", "No roll. 3 HP: purify your Spellstone. 5 HP: +1 SP to each piece of armour you wear (up to its maximum). 7 HP: until you log out, cast Barrage spells as Storm spells of the same Rating, and the reverse.", "Any target; the costs are 1, 2 and 3 HP."],
                            ["Zazzolite Aura", "Touch (yourself only)", "1 (corrupted 99)", "—", "—", "In combat, once per combat: until it ends, anyone with a corrupted Spellstone within 50 m/yds who isn't already under a Zazzolite Aura is at −2 to Magic Checks.", "Casting takes no Action."],
                        ],
                    },
                },
                { h3: "Miasmelf Breaches" },
                {
                    cards: [
                        {
                            title: "Breaches",
                            tone: "threat",
                            blocks: [{ p: "Breaches open wherever players crowd. A Breach fills the area with Miasma and nobody nearby can log out. It first spawns as many Miasmelves as there are players nearby, whatever their strength, and the longer it stays open the stronger its spawns get, until it puts out only Mini-Bosses and the odd Boss." }],
                        },
                        {
                            title: "Miasmelves",
                            tone: "threat",
                            blocks: [{ p: "AI-run elves that hunt players even in safe zones, show on Whispering Orb scans like players, and can carry any weapon or Spellstone in the game. Every 5 minutes a Miasmelf's Spellstone corrupts again. Every NPC and monster in the Elflands fights them, Zazzolifs most of all. All have **Magic Poisoning** (−2 on Magic Checks forced on them by enemy spells or Elemental Injuries); many have **Miasmaheart** (no Seriously Wounded penalties while corrupted). Stat blocks: [Elflines monsters](/compendium/npcs?cat=Elflines%20monster)." }],
                        },
                        {
                            title: "PvP near a Breach",
                            blocks: [{ p: "Fight another player near a Breach and you turn Miasmelf until you leave the area: purple gas pours from your eyes, Miasmelves ignore you, Zazzolifs hunt you, you can't hurt Miasmelves or the Core, and your kills pay no death-tax gold." }],
                        },
                        {
                            title: "Closing it",
                            tone: "ok",
                            blocks: [{ p: "Go through the tear, clear the AI-generated dungeon beyond, and destroy the **50 HP Miasmelf Core** at its heart. Everyone who dealt it at least 1 damage gets a **Spellstone** (one a week, can't be traded)." }],
                        },
                        {
                            title: "The Miasmatasm",
                            tone: "threat",
                            blocks: [{ p: "A Boss that's really a NET entity riding a Miasmelf (purple gas from its eyes); it takes whatever damage its host takes. While its host is within 50 m/yds of a player's elf, it can **Jack In to any real NET Architecture within 50 m/yds of that player's RUSH REVOLUTION headset**, until the headset is moved out of range or destroyed. Interface 8; auto-succeeds Backdoor; its Jack Outs are always safe. Full block: [the compendium](/compendium/npcs?cat=Elflines%20monster); NET threats: [Netrunner](/reference/netrunner#ice)." }],
                        },
                    ],
                },
                { p: "Breach dungeons are deliberately derivative, glitchy AI output. Flip a coin and roll `1d20`:" },
                {
                    table: {
                        head: ["d20", "Tails", "Heads"],
                        rows: [
                            ["1", "A magic library of floating platforms.", "A pyramid sinking into the desert."],
                            ["2", "A sewer of slime-spitting pipes.", "A golden watery grave for crooked pirates."],
                            ["3", "A gorge crossed by shaky rope bridges.", "An oddly familiar, oddly compact modern city."],
                            ["4", "A clock where time has stopped.", "A bright swamp of carnivorous plants."],
                            ["5", "A burnt palace floating in the clouds.", "A magical infection patrolled by zazzolifs."],
                            ["6", "A swamp full of restless spirits.", "A setting lifted from a fantasy artist's work."],
                            ["7", "A forest of screaming living trees.", "A bladed tower inside an active volcano."],
                            ["8", "A huge ship on the high seas.", "A crypt looted by six-fingered draglins."],
                            ["9", "A glowing crystal cavern.", "A coral reef around a glass fortress."],
                            ["10", "A dark forest of thorns.", "A maze of talking hedges."],
                            ["11", "A clock where time has stopped (again, as printed).", "A crystal arena floating among the stars."],
                            ["12", "A dragon hatchery and training ground.", "An ancient temple buried deep underground."],
                            ["13", "A shrine on a mountain peak.", "A gothic castle in blood rain."],
                            ["14", "A labyrinth of alleys and backstreets.", "A popular 2020s desktop screensaver."],
                            ["15", "A jungle inside a curved bottle.", "A skull-shaped mountain on a tropical island."],
                            ["16", "A famous painting come to life.", "An anatomically correct human body."],
                            ["17", "A perfect copy of the Autumn Palace.", "A frozen waste under an ice castle."],
                            ["18", "A seaside resort crawling with Cursed Heads.", "A place lifted from some unrelated IP."],
                            ["19", "A maze of twisty little passages, all alike.", "A mishmash of other dungeons."],
                            ["20", "Textures fail to rez: a maze of invisible walls.", "A castle laid out like Segotari's Tokyo HQ."],
                        ],
                        num: [0],
                    },
                },
            ],
        },
    ],
    sources: [
        "Cyberpunk RED Core Rulebook pp. 99–105 (Your Outfit, fashion), 117 (starting cyberware), 139 (Wardrobe & Style), 328 (styles), 351–356 (Night Market gear and fashion)",
        "Core Rulebook Errata v1.25 (High Fashion jewelry, Linear Frames, Techtool, starting cyberware) and FAQ v1.3 (Agents, Maker skills, repairs)",
        "Interface RED vol. 1: Elflines Online pp. 40–44. Vol. 2: Daeric Sylar's Guide to ELO pp. 41–55; Emerald City p. 24",
        "Interface RED vol. 3: Salvaging Night City pp. 31–35; Collecting the Random pp. 62–64; 12 Days of Cybermas p. 86; Going Metal p. 108",
        "Interface RED vol. 4: Hornet's Pharmacy pp. 3–8; Black Chrome+ pp. 12–14; Achievements and Loot Boxes pp. 23–30; 12 Days of Gearmas pp. 65–71",
        "Interface RED vol. 5: Breaking Your Stuff pp. 3–12; All About Agents pp. 23–33; Your New Best Friend pp. 71–82; 12 Days of REDmas pp. 97–104; Solo of Fortune 2045 pp. 101, 122–129 (Better Killing Through Chemistry)",
        "Black Chrome pp. 5–9 (Using Black Chrome, keywords), 11–14 (Apps), 27–38 (Fashion and Armor), 39–50 (General Goods and Gear), 56 and 124 (ads), 157–161 (Black Chrome Lists); Black Chrome+ pp. 4–5",
        "Elflines Online DLC pp. 2–5; Elflines Online Expansion Pack 1; Elflines Online: Magic Returns pp. 2–24",
        "DLCs: Going Quiet pp. 5–7; Everyday Items v1.3 pp. 3–6; Segotari Power p. 12; Mixing Drinks, Changing Lives pp. 15–18; Micro Chrome p. 1; Cutiemas; So You Missed Gen Con p. 28; Con Jobs 2026 Part 2 p. 5; Seeing Double pp. 7–8",
        "Hope Reborn pp. 100, 160, 179, 186 and Hope Reborn+ p. 23; Tales of the RED: Street Stories pp. 57–58, 79; Danger Gal Dossier pp. 146–148 and DGD+ p. 11; Night City 2045 pp. 16, 307 and Data Pack pp. 31–33",
        "Edgerunners Mission Kit: rulebook pp. 26 (Expanded Availability), 30 (Immunoblockers), 36 (Neuroport holophone); sourcebook pp. 31–32 (Everyday Life); Handbook p. 32",
    ],
};
