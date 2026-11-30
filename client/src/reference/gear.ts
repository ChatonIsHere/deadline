import type { RefPage } from './types';

// Everything a player buys that isn't a weapon, armour, cyberware or a vehicle. Core Rulebook, Interface RED, Black Chrome and the Edgerunners Mission Kit.
export const gear: RefPage = {
    slug: "gear",
    title: "Gear",
    eyebrow: "Cyberpunk RED · Your outfit",
    blurb: "General gear, fashion and style, Agents and their apps, street drugs beyond the core, cyberpets, maintenance and malfunctions, salvaging, and achievements with mystery boxes.",
    sections: [
        {
            id: "outfit",
            title: "Your outfit",
            source: "Core Rulebook pp. 99–105",
            blocks: [
                {
                    cards: [
                        {
                            title: "Streetrat and Edgerunner",
                            blocks: [{ p: "Your outfit and fashion come with your Role: take the list below. Where it offers a choice (See Ya or Eraser), pick one. Buy more at a Night Market later." }],
                        },
                        {
                            title: "Complete Package",
                            blocks: [{ p: "Buy every piece of gear yourself, alongside cyberware. You also get **800eb for Fashion or Fashionware only**; whatever you don't spend is lost." }],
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
                { p: "Weapons and armour: [Weapons](/reference/weapons). Cyberware: [Cyberware](/reference/cyberware). Housing and Lifestyle: [Living](/reference/living).", muted: true },
            ],
        },
        {
            id: "gear",
            title: "General gear",
            source: "Core Rulebook pp. 100–101, 351–355; errata v1.25 (Linear Frames, Techtool); Interface RED vol. 4 “12 Days of Gearmas” pp. 65–71; vol. 5 “12 Days of REDmas” pp. 97–104; Black Chrome pp. 38–50, 56, 124; Edgerunners Mission Kit rulebook p. 26",
            blocks: [
                { p: "Price categories: Cheap 10eb, Everyday 20eb, Costly 50eb, Premium 100eb, Expensive 500eb, Very Expensive 1,000eb, Luxury 5,000eb, Super Luxury 10,000eb+. Without a Fixer or a Night Market you can only buy up to Premium (Core p. 385), or pay double to buy direct {warn|Mission Kit} (see [Your outfit](#outfit))." },
                { h3: "Comms & electronics" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Agent", "100eb (Premium)", "Self-adaptive AI smartphone. **+2 Library Search**; **+2 Wardrobe & Style** only while wearing the clothes it suggests (they change every season). Several Agents don't multiply this. See [Agents](#agents)."],
                            ["Disposable Cell Phone", "50eb (Costly)", "Makes calls; easy to dump, hard to track. Can't be hacked with a Breacher."],
                            ["Radio Communicator", "100eb (Premium)", "Earpiece radio, 1 mile range."],
                            ["Scrambler/Descrambler", "500eb (Expensive)", "Scrambles your outgoing comms so they can't be understood without a descrambler (one included)."],
                            ["Radio Scanner/Music Player", "50eb (Costly)", "Music from the Data Pool or a Memory Chip. Scans and tunes into all radio bands in use within a mile; some need a Descrambler."],
                            ["Computer", "50eb (Costly)", "Laptop or desktop, for word processing and the Data Pool."],
                            ["Memory Chip", "10eb (Cheap)", "Standard data storage."],
                            ["Smart Glasses", "500eb (Expensive)", "2 slots for Cybereye options; you get their benefits while wearing them. Options always count as paired and cost the same as one install in a cybereye. One pair at a time."],
                            ["Virtuality Goggles", "100eb (Premium)", "Projects cyberspace imagery over your view. Netrunners need them: see [Netrunner](/reference/netrunner#actions)."],
                            ["Smart Ears {pill|IR5}", "1,000eb (V. Expensive)", "Wearable ears: a built-in Radio Scanner/Music Player plus 2 slots for Cyberaudio options, used while worn. 1 hour to swap an option. One set at a time."],
                            ["CyberDude Smart Glove {pill|IR5}", "750eb (Expensive)", "Fingerless glove with a Subdermal Grip and 2 slots for Cyberarm or Cyberlimb options (same cost to install as in a cyberarm). On or off is an Action. Non-finger options in the hand beneath are blocked; finger cyberware still works. Can't be concealed."],
                            ["Dynalar Xtra-Dex Smart Glove {pill|IR4}", "1,000eb (V. Expensive)", "2 Cyberarm/Cyberlimb option slots and counts as a Modular Finger Cyberhand for up to 5 Cyberfingers. Works only while connected by Interface Plugs. On or off (with plugging in) is an Action. Options in the arm beneath are blocked. Can't be concealed."],
                            ["MiniMag Speakers {pill|IR4}", "50eb (Costly)", "Inch-wide magnetic wireless speaker linked to an Agent within 100 m."],
                            ["WorldSat Aerial Sphere {pill|BC}", "1,000eb (V. Expensive)", "Tethered balloon that reaches a comms tower: a CitiNet connection within 50 miles (80 km) of one, or of another connected Sphere. Use it within 100 m of the control unit. 1 hour to set up, 1 hour to take down before moving. Cut the wire (10 HP) and it's Destroyed Beyond Repair."],
                        ],
                    },
                },
                { h3: "Surveillance & security" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Audio Recorder", "100eb (Premium)", "Records 24 hours of audio onto one Memory Chip."],
                            ["Video Camera", "100eb (Premium)", "Held in a hand, records 12 hours of video and audio onto one Memory Chip."],
                            ["Cybercam EX-1 {pill|IR4}", "1,000eb (V. Expensive)", "Head-mounted livecasting camera. A Media's story published through its livecast gets **+1 believability** (2 in 10 becomes 3 in 10); stacks with verifiable evidence. See [Media](/reference/media)."],
                            ["Binoculars", "50eb (Costly)", "×2 or ×3 magnification."],
                            ["Optitech MagViewer {pill|IR4}", "500eb (Expensive)", "Binoculars, detail up to 800 m. A successful Complementary Skill Check with it for a Single Shot or Aimed Shot at 51 m or more adds a further **+1** to the attack. Doesn't stack with a Sniping Scope or TeleOptics."],
                            ["Bug Detector", "500eb (Expensive)", "Beeps within 2 m of a tap, bug or other listening device."],
                            ["Radar Detector", "500eb (Expensive)", "Beeps if an active radar beam is within 100 m."],
                            ["Homing Tracer", "500eb (Expensive)", "Follows a linked tracer up to 1 mile away. One button-sized tracer included; more are 50eb."],
                            ["Cyberscanner {pill|IR4}", "1,000eb (V. Expensive)", "Scans a still target within 2 m for 1 minute and lists their cyberware. Any hardened, Tech-Upgraded or unknown piece gives an error instead. A Cyberarm version (2 slots, Clinic, HL 7 (2d6)) is 500eb."],
                            ["Handcuffs", "50eb (Costly)", "Restraints; broken easily by BODY over 10."],
                            ["Ion Cuffs {pill|IR4}", "500eb (Expensive)", "Non-hardened options in a non-hardened cyberlimb they bind stop working until removed. Broken easily by BODY 13 or more."],
                            ["Lock Picking Set", "20eb (Everyday)", "Pouch of tools for mechanical locks."],
                            ["ChipVault by SecSystems {pill|BC}", "100eb (Premium)", "Floating, EMP-shielded case for up to 8 pieces of Chipware: EMP effects (Microwaver pulses) can't knock them out. Biometric lock: DV17 Electronics/Security Tech without the key, but its exposed hinge gives way to DV10 Pick Lock."],
                            ["Streetcase by SecSystems {pill|BC}", "500eb (Expensive)", "Briefcase. Outside holster for a Heavy Pistol: drawing it takes no Action (or holds a ModFire 10x in Heavy Pistol mode with all its parts). Inside: a laptop, the included ChipVault and an included Smoke Grenade. Action, holding the handle: drop the Smoke Grenade at your feet and set it off."],
                            ["RapiDeploy Sheath {pill|BC}", "500eb (Expensive)", "Wrist or centre-back sheath for a pistol or Light Melee Weapon: **+2 Conceal/Reveal Object** to hide a weapon that can already be concealed. Destroyed Beyond Repair only Destroys it; merely Destroyed leaves it unscathed."],
                            ["Doberman 500 Marking Scent {pill|BC}", "50eb (Costly) for 12", "Air Pistol ammo: no damage, marks the target with a scent for 24 hours (only alcohol washes it off). Doberman 500 drones get **+4** to track them; bloodhounds and Olfactory Boost **+2**."],
                            ["KTech Doberman 500 {pill|BC}", "5,000eb (Luxury)", "Four-legged guard drone that can't be countered. See [Drones](/reference/vehicles#drones)."],
                        ],
                    },
                },
                { h3: "Tools & climbing" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Techtool", "100eb (Premium)", "All-in-one folding tool: blade, pliers, screwdrivers, files, clippers."],
                            ["Tech Bag", "500eb (Expensive)", "Tools for electronics and machines: Techtool, tape and wire wraps, screws and bolts, plug-in repair modules, heat torch, 2 prybars, hammer."],
                            ["Techscanner", "1,000eb (V. Expensive)", "**+2** to Basic Tech, Cybertech, Land/Sea/Air Vehicle Tech, Electronics/Security Tech and Weaponstech. Doesn't stack with itself."],
                            ["Master Mechanic's Tool Kit {pill|IR4}", "20,000eb (Super Luxury)", "**+4** to Basic Tech, Cybertech, Land/Sea/Air Vehicle Tech, Electronics/Security Tech and Weaponstech when used for a Maker Specialty. Counts as Thick Steel Cover; only BODY 10+ can move it without equipment. See [Tech](/reference/tech#maker)."],
                            ["Duct Tape", "20eb (Everyday)", "Many colours; glow-in-the-dark tape glows without light exposure (marks tunnels, drops, caches)."],
                            ["Glow Paint", "20eb (Everyday)", "Glow-in-the-dark spray paint for marking and tagging."],
                            ["Grapple Gun", "100eb (Premium)", "Action: fire a grapple to thick cover up to 30 m. Line holds 2× your body weight, 10 HP. Climbing it ignores the climbing movement penalty; retracting isn't an Action. Hand stays full. Not a weapon, can't Grab."],
                            ["Rope (60 m)", "20eb (Everyday)", "Nylon; holds 360 kg (800 lbs)."],
                            ["Carryall", "20eb (Everyday)", "Ripstop nylon bag, messenger to nearly man-sized duffel."],
                            ["SkidRow PackShield {pill|IR4}", "100eb (Premium)", "Businesswear-looking backpack (a carryall) that unfolds into a Bulletproof Shield (10 HP) held in a hand. No protection while worn. Can't go in a Popup Shield."],
                            ["Linear Frame Sigma (external)", "1,000eb (V. Expensive)", "Powered exoskeleton: **BODY 12** while plugged in (no higher than 12). Doesn't change HP or Death Save. Needs 1 Interface Plug installation. Implanted frames are [Cyberware](/reference/cyberware)."],
                            ["Linear Frame Beta (external)", "5,000eb (Luxury)", "**BODY 14** while plugged in (no higher than 14). Doesn't change HP or Death Save. Needs 2 Interface Plug installations."],
                            ["Zetatech Porta-Printer {pill|BC}", "1,000eb (V. Expensive)", "Backpack 3D printer: a Tech can use Upgrade and Fabrication Expertise anywhere, given tools for the assembly afterwards."],
                            ["Jeeves Executive Garment Bag {pill|BC}", "1,000eb (V. Expensive)", "Cleans and repairs one Damaged or Destroyed (not Beyond Repair) piece of Fashion, Body Armor or Head Armor at a time, to full SP. Not Luxury or Super Luxury items. Time by its price: Cheap/Everyday 1 hour, Costly 6 hours, Premium 1 day, Expensive 1 week, Very Expensive 2 weeks."],
                            ["Petrochem Nitro Ultra9 {pill|BC}", "100eb (Premium)", "Action: pour into a vehicle's CHOOH2 tank to refill it. For 24 hours its Combat MOVE is **+5** (top speed unchanged), but a ram that would deal it `6d6` deals `12d6` instead."],
                            ["SovOil Lubricant {pill|BC}", "10eb (Cheap)", "Medical, personal or industrial lubricant, all in identical cans. No rules."],
                        ],
                    },
                },
                { h3: "Medical & chemical" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Medtech Bag", "100eb (Premium)", "Full medical toolkit: dermal staplers, spray skin, sterile scalpels."],
                            ["Medscanner", "1,000eb (V. Expensive)", "**+2 First Aid and Paramedic.** Doesn't stack with itself."],
                            ["Airhypo", "50eb (Costly)", "Action: give one dose to a willing target; or a Melee Weapon Attack delivers it to an unwilling one on a hit instead of damage. Reloading isn't an Action."],
                            ["Chemical Analyzer", "1,000eb (V. Expensive)", "Action: identifies a substance's precise chemical composition."],
                            ["Green Light Go Sniffer {pill|IR4}", "100eb (Premium)", "Action: tests a dose of a drug or pharmaceutical. Green if pure, red if cut. Doesn't say what it is."],
                            ["Cryopump", "5,000eb (Luxury)", "Medtechs only. Stasis bag: no Death Saves for up to a week; cover with 15 HP. 1 charge; refills 50eb. See [Cryosystems](/reference/medtech#cryo)."],
                            ["Cryotank", "5,000eb (Luxury)", "Medtechs only. DV13 Medical Tech: stasis as long as wanted, healing at double rate; cover with 30 HP."],
                            ["Vial of Poison", "100eb (Premium)", "Action: coat a Light Melee Weapon for 30 minutes. Meat hit takes no weapon damage but must beat **DV13** Resist Torture/Drugs or take **2d6** straight to HP; armour not ablated."],
                            ["Vial of Biotoxin", "500eb (Expensive)", "As Poison, but **DV15** and **3d6**."],
                        ],
                    },
                },
                { p: "Poison additives and new pharmaceuticals: [Drugs](#drugs). A Tech makes poisons, biotoxins and street drugs with Maker using Basic Tech (FAQ).", muted: true },
                { h3: "Survival, food & light" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Anti-Smog Breathing Mask", "20eb (Everyday)", "Immune to toxic gases, fumes and anything that must be inhaled."],
                            ["Auto Level Dampening Ear Protectors", "1,000eb (V. Expensive)", "Immune to deafness and other effects of dangerously loud noise, like a flashbang."],
                            ["Radiation Suit", "1,000eb (V. Expensive)", "Protects you from radiation."],
                            ["Esporma Environment Suit {pill|IR4}", "5,000eb (Luxury)", "Sealed hazmat armour worn on body and head, SP8 each (repaired together). Protects from radiation; 30 minutes of air, 1 hour to refill from ambient air. Each hour it loses no SP it repairs 1 SP."],
                            ["Flashlight", "20eb (Everyday)", "Rechargeable, 100 m beam, 10 hours a charge."],
                            ["Glow Stick", "10eb (Cheap)", "Lights 4 m for 10 hours. One use."],
                            ["Road Flare", "10eb (Cheap)", "Lights 100 m for 1 hour. One use."],
                            ["Inflatable Bed & Sleep-bag", "20eb (Everyday)", "Self-inflating mattress and thin sleeping bag; folds to 15 cm square."],
                            ["Tent and Camping Equipment", "50eb (Costly)", "One-person tube tent, self-heating pot (2 hours, recharges in 5 minutes), a spork."],
                            ["Kibble Pack", "10eb (Cheap)", "One meal of dry pet-food-like wafers."],
                            ["Food Stick", "10eb (Cheap)", "One awful meal in bar form."],
                            ["MRE", "10eb (Cheap)", "Self-heating meal; add water, hot in 2 minutes."],
                            ["Personal CarePak", "20eb (Everyday)", "Toothbrush, wet-wipes, depilatory, comb."],
                            ["S-I-C Shower-in-a-Can {pill|BC}", "10eb (Cheap)", "Disinfecting, deodorising spray foam; one use. No rules."],
                            ["Everest VentureWare AirWell 50 {pill|BC}", "100eb (Premium)", "Solar water condenser: 0.5 litres per 5 hours, enough to survive on but not to quench your thirst."],
                            ["Everest VentureWare One Touch Habitat {pill|BC}", "100eb (Premium)", "Self-pitching heated, air-conditioned tent (Action to deploy or pack). Protects from Exposure to Extreme Elements (Core p. 181). Counts as Sleeping in the Wilderness, or on the Street in a city; more than 2 inside is Being Crammed (Core p. 377)."],
                            ["Mr. Biscuit Multi-Food Processor {pill|BC}", "500eb (Expensive)", "Turns any organic matter into foul wafers in 10 minutes. Up to 10 people live without paying for a Lifestyle in a place with an Outskirts Threat Rating; cities don't have enough organic material."],
                            ["Hydrosubsidium Universal Aqualung {pill|BC}", "5,000eb (Luxury)", "Neck ring: breathe water within 10 m of the surface."],
                            ["The Drink Master 3000 {pill|BC}", "1,000eb (V. Expensive)", "Rolling (or backpack) bar: 10 drinks of any kind, Smash included, then 100eb to refill."],
                            ["Triti-Fizz {pill|BC}", "10eb (Cheap)", "Night City's favourite soft drink. No rules."],
                        ],
                    },
                },
                { h3: "Music & entertainment" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Electric Guitar or other instrument", "500eb (Expensive)", "Electric instruments need an amp."],
                            ["Drum Synthesizer", "500eb (Expensive)", "Pads that simulate almost any drum. Needs an amp."],
                            ["DPI Smartsticks {pill|IR4}", "500eb (Expensive)", "Drum on any surface: **+1 Play Instrument (Drums)**. Doesn't combine with other instrument bonuses."],
                            ["Pocket Amplifier", "50eb (Costly)", "Rechargeable; sound to 100 m for 6 hours; two instruments."],
                            ["Braindance Viewer", "1,000eb (V. Expensive)", "Experience braindance recordings: every sense and emotion of the subject."],
                            ["KillStrom Banshee Microphone {pill|BC}", "1,000eb (V. Expensive)", "Wireless headset mic: **+2 Play Instrument (Singing)**. Doesn't combine with other instrument bonuses."],
                            ["Laser Light Electric Guitar {pill|BC}", "1,000eb (V. Expensive)", "**+1 Play Instrument (Guitar)**, not combined with other instrument bonuses. Worn openly, counts as 1 Light Tattoo toward the +2 Wardrobe & Style for 3."],
                            ["KillStrom Sonic Boom Amp {pill|BC}", "1,000eb (V. Expensive)", "Holding an instrument linked to it, Action: everyone within **10 m** of a connected speaker makes **DV15** Resist Torture/Drugs or suffers Damaged Ear for 1 minute (no Bonus Damage). Needs a live power outlet."],
                            ["KillStrom Typhoid Speaker {pill|BC}", "500eb (Expensive)", "Hardwired speaker for the Sonic Boom Amp: its DV goes up by 1 and its range by 90 m. Needs a live power outlet."],
                        ],
                    },
                },
                { h3: "Netrunning" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Cyberdeck (Poor)", "100eb (Premium)", "5 slots. Needs Interface Plugs and Neural Link. See [Cyberdecks](/reference/netrunner#decks)."],
                            ["Cyberdeck (Standard)", "500eb (Expensive)", "7 slots."],
                            ["Cyberdeck (Excellent)", "1,000eb (V. Expensive)", "9 slots."],
                            ["Zetatech CyberConductor {pill|IR5}", "1,000eb (V. Expensive)", "Holds up to 3 decks (1 hour to install one). Meat Action while Jacked In: switch deck; all your active Programs, Black ICE included, derez and you take 3 damage to HP. Decks don't share Programs or Hardware. An FBC-only implanted version is [Cyberware](/reference/cyberware)."],
                        ],
                    },
                },
            ],
        },
        {
            id: "fashion",
            title: "Fashion & style",
            source: "Core Rulebook pp. 102, 105, 139, 328, 352, 356; errata v1.25 (High Fashion jewelry); Interface RED vol. 3 “Collecting the Random” pp. 62–64; vol. 5 “All About Agents” p. 32; Black Chrome pp. 9, 28–37, 160",
            blocks: [
                { p: "Prices in eb per piece. High Fashion jewelry is **5,000eb** (errata; the Night Market table's 50,000 is a misprint)." },
                {
                    table: {
                        head: ["Style", "Bottoms", "Top", "Jacket", "Shoes", "Jewelry", "Shades", "Glasses", "Contacts", "Hat"],
                        rows: [
                            ["Bag Lady Chic", "20", "10", "20", "20", "20", "20", "10", "10", "10"],
                            ["Gang Colors", "50", "20", "50", "20", "50", "20", "20", "10", "10"],
                            ["Generic Chic", "50", "20", "50", "20", "50", "20", "20", "10", "10"],
                            ["Bohemian", "50", "20", "50", "50", "100", "50", "50", "10", "10"],
                            ["Leisurewear", "100", "20", "100", "50", "100", "50", "50", "20", "50"],
                            ["Nomad Leathers", "100", "20", "100", "100", "100", "50", "50", "20", "100"],
                            ["Asia Pop", "100", "20", "100", "100", "100", "100", "100", "100", "100"],
                            ["Urban Flash", "100", "20", "100", "100", "100", "100", "100", "100", "100"],
                            ["Businesswear", "500", "50", "500", "500", "5,000", "500", "500", "100", "500"],
                            ["High Fashion", "1,000", "500", "1,000", "5,000", "5,000", "1,000", "1,000", "1,000", "5,000"],
                        ],
                        num: [1, 2, 3, 4, 5, 6, 7, 8, 9],
                    },
                },
                { h3: "What each style says" },
                {
                    table: {
                        head: ["Style", "Image", "On The Street {pill|IR3}"],
                        rows: [
                            ["Bag Lady Chic", "Homeless, ragged, vagrant", "Real rags. Cheap, and a great disguise: nobody looks twice."],
                            ["Gang Colors", "Dangerous, violent, rebellious", "Cheap and durable with a gang's patches and colours. Wearing colours you haven't earned, or the wrong ones on another gang's turf, invites a beating."],
                            ["Generic Chic", "Standard, colourful, modular", "Off the rack; blend into the faceless crowd."],
                            ["Bohemian", "Folksy, retro, free-spirited", "1960s revival: flowing skirts, flower prints, big round shades. Artsy, eccentric."],
                            ["Leisurewear", "Comfort, agility, athleticism", "Tracksuits, hoodies, workout gear. Good to run in."],
                            ["Nomad Leathers", "Western, rugged, tribal", "Leather, denim, boots. Nomads laugh at posers; city folk may treat you badly."],
                            ["Asia Pop", "Bright, costume-like, youthful", "Height of youth culture. The older you are, the less seriously you're taken."],
                            ["Urban Flash", "Flashy, technological, streetwear", "Light-up sneakers, LCD coats, neon gloves. Modern and hip."],
                            ["Businesswear", "Leadership, presence, authority", "Suit and tie. Without it, posing as a Corp won't get you past the front door."],
                            ["High Fashion", "Exclusive, designer, couture", "You get noticed: kissed up to in the right part of town, marked as a target in the wrong one."],
                        ],
                    },
                },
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
                { h3: "Black Chrome fashion {pill|BC}" },
                {
                    table: {
                        head: ["Item", "Cost", "Effect"],
                        rows: [
                            ["Masetto Holo-Wear {pill|BC}", "1,000eb (V. Expensive)", "Ankle, neck, waist and wrist projectors make you look dressed in any outfit you own for it. One outfit free; more, of any style, 100eb (Premium) each, downloaded to your Agent in a minute. Action: switch outfit through a paired Agent. EMP, a Microwaver pulse or the like shuts it off for 1 minute. Bulky clothes or gear may poke through."],
                            ["MechaMan Smart Glove {pill|BC}", "500eb (Expensive)", "Biker glove with a Subdermal Grip (still needs a Neural Link) and 1 slot for a Cyberarm or Cyberlimb option, bought and installed as in a cyberarm. On or off is an Action. Options in the hand beneath can't be used while it's on. Can't be concealed."],
                        ],
                    },
                },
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
            source: "Core Rulebook p. 352; Core FAQ v1.3; Interface RED vol. 5 “All About Agents” pp. 23–33; vol. 3 “12 Days of Cybermas” p. 86; Black Chrome pp. 9, 11–14, 158; Edgerunners Mission Kit rulebook p. 36, sourcebook pp. 31–32",
            blocks: [
                {
                    cards: [
                        {
                            title: "What it does",
                            blocks: [
                                { p: "Calls, video, messages; surfs and searches the Data Pool; keeps your schedule and acts on it (orders gifts); reorders Cheap, Everyday and Costly supplies at market price; records audio and video to its Memory Chip; links to your cyberware and home appliances; suggests clothes and a course of action (not always wisely)." },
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
                            blocks: [{ p: "Comes with templates for voice and quirks; new ones from the Data Pool cost 10eb to 100eb (the sexier, the pricier). No cloud backup: everything it has learned lives in the device." }],
                        },
                        {
                            title: "Internal Agents",
                            blocks: [{ p: "Cyberaudio option. Audio output unless linked to a Chyron; spoken or subvocal commands; few accessories; still runs apps and uses AltLink. Many users carry a cheap external one for a screen." }],
                        },
                        {
                            title: "Holophones {warn|Mission Kit}",
                            blocks: [{ p: "In the 2070s your phone is the brain-controlled **holophone** in your [Neuroport](/reference/cyberware#neuroport): calls, texts, limited CitiNet, scheduling, the caller's face in your HUD. A handheld holophone (a second line, a burner) works the same but by voice. Night City calls and email are free on your plan; long distance goes by satellite and costs. No phone? Public dataterms charge by the minute. The Mission Kit gives holophones no price and no Skill bonus: the Agent's +2s are Core rules." }],
                        },
                        {
                            title: "Built-in accessories",
                            blocks: [{ p: "Cameras, flashlights, holo-projectors, even a rudimentary Medscanner on specialist models are usually worse than the standalone tool: buy the real thing for bonuses." }],
                        },
                    ],
                },
                { h3: "Models" },
                {
                    table: {
                        head: ["Agent", "Quality", "Cost", "Notes"],
                        rows: [
                            ["Agent (Core Rulebook)", "Standard", "100eb (Premium)", "Assume Standard unless stated otherwise."],
                            ["Segotari Double Agent", "Poor", "50eb (Costly)", "Black clamshell, touchscreen plus a display-only screen. Camera, mic."],
                            ["Zetatech Grade A", "Standard", "100eb (Premium)", "The ubiquitous rectangle. Camera, flashlight, mic."],
                            ["Zetatech Grade A-Plus", "Excellent", "500eb (Expensive)", "Grade A with a holo-projector."],
                            ["Wyzard Technologies Merlyn", "Excellent", "1,000eb (V. Expensive)", "Wrist-strapped, holo display. **+1 Wardrobe & Style** while visibly worn. Camera, flashlight, mic."],
                            ["Mediaware BrainGen", "Poor, internal", "50eb (Costly)", "Cyberaudio option, Mall, HL 3 (1d6)."],
                            ["Raven Microcybernetics Drake", "Standard, internal", "100eb (Premium)", "Cyberaudio option, Mall, HL 3 (1d6)."],
                            ["EBM PiR2", "Excellent, internal", "500eb (Expensive)", "Cyberaudio option, Mall, HL 3 (1d6)."],
                            ["Rocklin Augmentics Neuron", "Excellent, internal", "1,000eb (V. Expensive)", "Cyberaudio option, Mall, HL 3 (1d6). Shows video in your vision without Cybereyes or Chyron."],
                            ["Psiberstuff Watch-Man {pill|IR3}", "—", "100eb (Premium)", "Cyberarm option, Mall, HL 3 (1d6): a full Agent with a flip-up screen in the arm."],
                        ],
                    },
                },
                { h3: "Apps" },
                { p: "Bought on the CitiNet or from a vendor. An app that **Requires CitiNet Access** does nothing without a working connection {pill|BC}." },
                {
                    table: {
                        head: ["App", "Cost", "Effect"],
                        rows: [
                            ["Ask Alex Anything", "Free", "Ziggurat's netcrawler, preinstalled: search and display CitiNet data."],
                            ["BabelChat", "Free", "Texts, instant messages, video chat. Preinstalled."],
                            ["The Garden", "Free", "View, post and comment on Garden content (social Data Pool)."],
                            ["ZPost", "Free", "Email and attachments."],
                            ["BangMe!", "10eb (Cheap)", "Eurobank money transfers to pay points or between two Agents."],
                            ["HusTool", "20eb (Everyday)", "Odd jobs: half an hour each plus travel, **10eb**. Roll 1d10: on a 1 it goes sour, no pay; on a 10 you're paid but roll on the area's Encounter Table."],
                            ["Roach Race", "20eb (Everyday)", "Pixel-art horse-racing game."],
                            ["Brainwasher", "50eb (Costly) per month", "Use it 1 hour a day for the 7 days before [therapy](/reference/medtech#therapy), then roll 1d10: even, therapy ends a day early; odd, it takes a day longer."],
                            ["Elflines Online Elftracker", "50eb (Costly)", "Your elf's stats, trades and elfline chat."],
                            ["WatchBox", "50eb (Costly)", "Set the Agent in a room up to 20 × 20 m; 5 minutes to learn it. Then loud noise, bright light or movement by anyone not there before sets off an alarm while the Agent stays put. DV13 Stealth avoids it. Not on Internal Agents."],
                            ["Big SAAI", "100eb (Premium)", "Library Search bonus becomes **+3**. Quietly reports on you to Ziggurat."],
                            ["Digital Gladiator {pill|BC}", "20eb (Everyday)", "Two Agents fight a duel to the death in a GM-designed arena, between Rank 4 Solos built by Complete Package (62 STAT points, 86 Skill points, 2,550eb, no explosives; Humanity above 0). Only stops if both players agree. Ammo and the winner reset afterwards. The loser's Agent is **Destroyed Beyond Repair**; on an Internal Agent they also suffer the **Brain Injury** Critical Injury."],
                            ["4Tify {pill|BC}", "100eb (Premium)", "Useless for home security, but spend **5 minutes** within 1 m of a piece of cover scanning it and you get **+1d6** to the next damage you deal to that cover."],
                            ["NCPD Crime Database {pill|BC}", "500eb (Expensive)", "Upload a photo; **1 hour** later it says if they're wanted, have bounties or a record (public NCPD records only). The NCPD keeps the photo and its metadata. Requires CitiNet access in Night City."],
                            ["Trauma Team MedScan {pill|BC}", "20eb (Everyday)", "Requires CitiNet access. Pay a Remote Specialist **100eb** for up to 1 hour: **+1** to First Aid or Paramedic to Stabilize or Quick Fix. **500eb** for one 4-hour treatment, installation, bodysculpt or surgery: **+1** to that Medical Tech or Surgery Check. Free for Trauma Team Executive subscribers (misuse can get you cut off)."],
                            ["Ziggurat City Database {pill|BC}", "100eb (Premium) per city", "**+1 Local Expert** Checks about that city's communities and neighbourhoods."],
                        ],
                    },
                },
                { h3: "Hacking an Agent" },
                {
                    steps: [
                        "Remote hacking needs a **Breacher**, within 20 m and line of sight to the Agent or its user. Pockets and bags are fine; walls and cover aren't. Internal Agents and disposable phones can't be hacked this way.",
                        "**Electronics/Security Tech** vs the DV below; takes **1 minute**. +2 if you got the security info another way (social engineering). On a failure the Agent spots it and warns its user 30 seconds in.",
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
                {
                    cards: [
                        {
                            title: "Detecting and rebooting",
                            blocks: [{ p: "Suspect a hack: Electronics/Security Tech vs the same DV to find it. A **reboot** (5 minutes) always cuts off the Breacher and clears implanted commands. Neither reveals who did it." }],
                        },
                        {
                            title: "Not Netrunning",
                            tone: "threat",
                            blocks: [{ p: "Agents and CitiNet have no NET Architecture and can't be netrun (FAQ). Physical access needs no Breacher; the password, a voice sample or fingerprint, or an Electronics/Security Tech Check gets you in." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Tool", "Cost", "Effect"],
                        rows: [
                            ["Breacher", "500eb (Expensive)", "Modified Agent for hacking Agents remotely. Doesn't work as an Agent and can't be hacked like one."],
                            ["Crunch Whistle", "100eb (Premium)", "Cyberdeck Hardware option: links your deck to a Breacher, adding your **Interface** Rank to Electronics/Security Tech Checks to hack Agents."],
                        ],
                    },
                },
            ],
        },
        {
            id: "drugs",
            title: "More drugs & poisons {pill|IR4}",
            source: "Interface RED vol. 4 “Hornet's Pharmacy” pp. 3–8; Core Rulebook pp. 149, 227–229, 355; Core FAQ v1.3; Edgerunners Mission Kit rulebook p. 30 (Immunoblockers)",
            blocks: [
                { p: "Core street drugs (Black Lace, Blue Glass, Boost, Smash, Synthcoke) and how doses and addiction work: [Street drugs](/reference/general#drugs) and [Medtech](/reference/medtech#drugs). On taking a dose, the Primary Effect applies; when it ends, `WILL + Resist Torture/Drugs + 1d10` vs the Secondary DV or suffer the Secondary Effect." },
                {
                    table: {
                        head: ["Drug", "Dose", "Primary", "Secondary DV", "Fail the Secondary"],
                        rows: [
                            ["Berserker", "100eb (Premium)", "10 minutes: Critical Injuries deal no bonus damage; STAT and Action penalties from Seriously or Mortally Wounded halved; penalties from losing a Facedown halved. Highly aggressive.", "17", "2 Humanity Loss. Addicted: Base Death Save Penalty +1, permanently."],
                            ["Prime Time", "50eb (Costly)", "4 hours: 4d6 Humanity Loss on the dose, returned when it ends (can't take you below 0). COOL and WILL +2 (no extra HP). Emotions repressed.", "17", "1 Humanity Loss. Addicted: COOL −2 except while on it."],
                            ["Sixgun", "100eb (Premium)", "4 hours: MOVE and REF −2 (min 1). +2 Speed while Jacked In. Unsafe Jack Outs not caused by a Program count as safe. Once per Turn, take 1 Humanity Loss for +1 NET Action.", "17", "Addicted: −2 Speed while Jacked In except while on it."],
                            ["Timewarp", "100eb (Premium)", "1 minute: +3 to Initiative rolls; taken mid-fight, your current Initiative rises by 3.", "17", "Addicted: −2 to Initiative rolls except while on it."],
                            ["Immunoblockers {warn|Mission Kit}", "100eb (Premium)", "Restores **2d6 Humanity**, never above the Maximum Humanity therapy allows (Core p. 229). Lasts a month, or less if a stressful moment ends it early (GM). The GM may require more doses the closer you are to 0 Humanity.", "21", "The Humanity gained is lost and you're at −2 to all Checks for 60 seconds (20 Rounds). Inject 2 more doses (an Action) within that time or take **4d6 Humanity Loss** at the end (doesn't lower Maximum Humanity). Going negative: Extreme Cyberpsychosis, the GM plays you (and may give +2 to any Check) until you're positive again. Not addictive."],
                        ],
                        num: [3],
                    },
                },
                { h3: "Additive compounds" },
                { p: "Mixed into a Vial of Poison or Biotoxin as an Action. The same compound applied twice doesn't stack." },
                {
                    table: {
                        head: ["Compound", "Cost", "Effect"],
                        rows: [
                            ["Delaying Compound", "50eb (Costly)", "The poison takes effect 1 minute or 1 hour (your choice) after it's taken in."],
                            ["Distilling Compound", "100eb (Premium)", "+2 to the poison's Resist Torture/Drugs DV."],
                            ["Osmosis Compound", "50eb (Costly)", "Works through skin: coat a surface up to 2 square feet; the first meat to touch it is affected. Lasts 1 hour, washes off with water. DV17 Perception to notice."],
                        ],
                    },
                },
                { h3: "New pharmaceuticals" },
                { p: "Learned through Medical Tech (Pharmaceuticals) like the core ones and following the same rules: see [Pharmaceuticals](/reference/medtech#pharma)." },
                {
                    table: {
                        head: ["Drug", "Effect"],
                        rows: [
                            ["Sedative", "Willing target sleeps 4 hours; a Medtech's Treatment on them gets **+2 Surgery**. Unwilling: DV15 Resist Torture/Drugs or unconscious, no Actions, for 1 minute (20 Rounds) or until damaged or roused by someone's Action."],
                            ["Veritas", "DV17 Resist Torture/Drugs or 10 minutes hazy and suggestible: **−5** to Acting, Concentration, Conversation, Deduction, Human Perception and Persuasion."],
                        ],
                    },
                },
                { p: "Delivery: an [Airhypo](#gear), or the Bodyweight AutoInjector and Pursuit Security Gas Jet in [Cyberware](/reference/cyberware). The Suzumebachi Assassin Drone from the same article is in [Vehicles](/reference/vehicles).", muted: true },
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
                            blocks: [{ p: "**Animal Handling Base (INT + Animal Handling) 10+** and it loves you, fights beside you and obeys. Under 10, the GM runs it. Unpaid Lifestyle, cramped housing or mistreatment: the GM decides (it runs, refuses, turns on you); an Animal Handling Check regains control only briefly." }],
                        },
                        {
                            title: "Adding chrome",
                            blocks: [{ p: "Same DVs as for a human, but needs a Medtech with **Science (Biology) 4+** and a specialist facility, or the pet dies. Animal cyberware is species-specific. Teaching it to use new chrome: a day and Animal Handling vs the Installation DV." }],
                        },
                        {
                            title: "Slots",
                            blocks: [{ p: "Each pet has a base set of cyberware plus free slots. No Tech Upgrade adds slots, but one piece can be upgraded to take 0. Removing base chrome frees nothing; removing later additions does." }],
                        },
                    ],
                },
                {
                    table: {
                        head: ["Pet", "Cost", "Lifestyle", "Slots", "Level · HP", "SP head/body", "Attacks (Combat Number)", "Notes"],
                        rows: [
                            ["Datarabbit", "1,000eb (V. Expensive)", "Generic Prepak", "2", "Mook · 10", "11/11", "Teeth 2d6 ROF2 (8); Brawling 1d6 ROF2 (8)", "MOVE 10. EMP-proof chip compartment in its eye; a Homing Tracer Cyberfinger finds it later."],
                            ["Cyberrat", "1,000eb (V. Expensive)", "Generic Prepak", "2", "Mook · 10", "7/7", "Venom Fangs/Claws 1d6 ROF2 (12); Brawling 1d6 ROF2 (5)", "On a hit, DV13 Resist Torture/Drugs or 1d6 more to HP. Audio Recorder, MicroVideo, Memory Chip: a spy. Stealth 15."],
                            ["Forever Turtle", "2,000eb (treat as V. Expensive)", "Good Prepak", "2", "Hardened Mook · 15", "—/11", "Combat Jaw 4d6 ROF1 (8); Brawling 1d6 ROF2 (5)", "Withdraws into its shell: head gets the shell's SP and can't be Aimed at. Trauma Response Nanomatrix restores the shell."],
                            ["Neon Newt", "2,000eb (V. Expensive)", "Good Prepak", "1", "Hardened Mook · 20", "—/—", "Flamebreath 1d6 ROF2 (8); Acid Secretion ROF2 (5)", "Flamebreath works as a Flamethrower, not two Turns running. Acid (Brawling) does no damage but drops all worn armour 1 SP."],
                            ["Obsidian Ocelot", "4,000eb (Luxury)", "Fresh Food", "3", "Hardened Lieutenant · 40", "12/12", "Combat Jaw 4d6 ROF1 (15); Cat Claws 3d6 ROF2 (15)", "Combat Awareness Rank 5. Chameleon Coating: still for 1 minute and it's hidden unless DV17 Perception. Stealth 15."],
                            ["Cyberboa", "4,000eb (Luxury)", "Fresh Food", "3", "Hardened Lieutenant · 40", "12/12", "Airhypo Vampyres 1d6 ROF2 (15); Brawling 3d6 ROF2 (16)", "A Vampyres hit injects a dose (holds 5 of one poison, biotoxin or drug). Flashbulb: DV15 Resist Torture/Drugs or Damaged Eye for 1 minute."],
                            ["Cyberwolf", "4,000eb (Luxury)", "Good Prepak", "3", "Hardened Lieutenant · 40", "—/11", "Combat Jaw 4d6 ROF1 (12), +1d6 vs a target it's grappling; Claws 2d6 ROF2 (12)", "Comes with a fitted Light Armorjack. Combat Awareness Rank 3 within 20 m of another Cyberwolf. Internal Agent, Targeting Scope. Tracking 16."],
                            ["Cyberbear", "20,000eb (Super Luxury)", "Fresh Food ×2", "3", "Mini-Boss · 55", "13/13", "Bear Claw 3d6 ROF2 (16); Combat Jaw 4d6 ROF1 (16)", "Cyberbear martial art: free Get Up on DV13; after two Claw hits on one target, DV15 for a grapple (or ending one), another attack, random Body Critical Injury or −4 SP to its armour (fail: 5 damage to its own HP). Third arm is natural."],
                        ],
                        num: [3],
                    },
                },
                { p: "Biotechnica claims nothing's wrong, but bioforms in the field have shown erratic, cyberpsychotic behaviour.", muted: true },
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
                { p: "Live the listed Lifestyle or better and gear of that value is maintained automatically. Pricier gear needs time once a month and a Skill Check; fail and you start over halfway through. Each attachment or upgrade is maintained separately. Anyone can make the Check, but your Lifestyle covers only your own gear. Maintenance clears Damaged and any ongoing malfunction. No cost beyond Lifestyle and time." },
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
                                { p: "Always the GM's call, never automatic.", muted: true },
                            ],
                        },
                        {
                            title: "Malfunctions",
                            blocks: [{ p: "The GM picks the moment (or uses one whenever you roll a natural 1 with poorly maintained gear), then rolls 1d6, chooses or improvises. Several tables fit? Pick one. A Tech with Field Expertise can jury-rig it as an Action vs the maintenance DV: works for 10 minutes per Field Expertise point." }],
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
                            ["Weapons & explosives", "1 minute: −1d6 damage.", "Ranged: next attack targets an ally within 6 m of the target. Melee: dropped. Thrown: goes off at your feet.", "−2 to your next attack with it.", "1 minute: its damage rolls can't cause Critical Injuries.", "Jams after the next attack. Thrown: lands and doesn't go off.", "Firearm: loaded ammo Destroyed Beyond Repair. Melee/bow: Poor Quality for 1 minute (Destroyed if already Poor). Thrown: fizzles."],
                            ["Cyberdeck", "A bonus Program inverts: penalty equal to its bonus on next use.", "Next Jack Out a random Program is Destroyed.", "A random Black ICE attacks you for 1 Round after rezzing (no Black ICE: a random Program off for 1 minute).", "Next damage in the NET: DV15 Electronics/Security Tech or unsafe Jack Out.", "Next Jack In it beeps for 1 minute unless Destroyed.", "1 minute after Jacking In: −1 NET Action (min 1)."],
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
                { p: "Repairing anything not covered by another Tech Skill is Basic Tech, armour included; repairs cost time, not parts (FAQ).", muted: true },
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
                            ["6", "Live wire: electrocuted for 1 Round. See [Hazards](/reference/general#hazards)."],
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
                            ["Gamer", "Clear an Elflines Online dungeon with no elf dying."],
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
                { p: "Weapons come fully loaded (GM picks the ammo). {pill|BC} = from Black Chrome: weapons and armour on [Weapons & armour](/reference/weapons), cyberware on [Cyberware](/reference/cyberware), the AirWell on [General gear](#gear). Other DLC items are in this reference's other pages.", muted: true },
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
    ],
    sources: [
        "Cyberpunk RED Core Rulebook pp. 99–105 (Your Outfit, fashion), 139 (Wardrobe & Style), 328 (styles), 351–356 (Night Market gear and fashion)",
        "Core Rulebook Errata v1.25 (High Fashion jewelry, Linear Frames, Techtool) and FAQ v1.3 (Agents, Maker skills, repairs)",
        "Interface RED vol. 3: Salvaging Night City pp. 31–35; Collecting the Random pp. 62–64; 12 Days of Cybermas p. 86",
        "Interface RED vol. 4: Hornet's Pharmacy pp. 3–8; Achievements and Loot Boxes pp. 23–30; 12 Days of Gearmas pp. 65–71",
        "Interface RED vol. 5: Breaking Your Stuff pp. 3–12; All About Agents pp. 23–33; Your New Best Friend pp. 71–82; 12 Days of REDmas pp. 97–104",
        "Black Chrome pp. 5–9 (Using Black Chrome, keywords), 11–14 (Apps), 27–38 (Fashion and Armor), 39–50 (General Goods and Gear), 56 and 124 (ads), 157–161 (Black Chrome Lists)",
        "Edgerunners Mission Kit: rulebook pp. 26 (Expanded Availability), 30 (Immunoblockers), 36 (Neuroport holophone); sourcebook pp. 31–32 (Everyday Life)",
    ],
};
