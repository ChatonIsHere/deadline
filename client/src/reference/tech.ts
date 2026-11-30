import type { RefPage } from './types';

export const tech: RefPage = {
    slug: 'tech',
    title: 'Tech',
    eyebrow: 'Cyberpunk RED · Maker',
    blurb: 'Maker and its four Expertises, the DV, time and material cost of every repair, upgrade, fabrication and invention, jury-rigging, and the TECH Skills behind them; plus salvaging, gear maintenance and building a Punknaught from Interface RED.',
    sections: [
        {
            id: 'maker',
            title: 'Maker',
            source: 'Core Rulebook pp. 33, 142, 147–149',
            blocks: [
                {
                    p: 'Each time your **Maker Rank** goes up by 1, you gain 1 Rank in **two different** Expertises of your choice. You start at Maker 4, so 8 Expertise Ranks. Because the two must differ, no Expertise can be higher than your Maker Rank.',
                },
                {
                    table: {
                        head: ['Maker Rank', 'Expertise Ranks to spend', 'Most in one Expertise'],
                        rows: [
                            ['1', '2', '1'],
                            ['4 (starting)', '8', '4'],
                            ['7', '14', '7'],
                            ['10', '20', '10'],
                        ],
                        num: [1, 2],
                    },
                },
                {
                    table: {
                        head: ['Expertise', 'What it does', 'Roll'],
                        rows: [
                            ['Field', 'Adds its Rank to every Basic Tech, Cybertech, Electronics/Security Tech, Weaponstech and Land/Sea/Air Vehicle Tech check made for anything that isn\'t a Maker Expertise. With 1+ Rank you can also **jury-rig**: see [Field Expertise](#field).', '`TECH + Skill + Field + 1d10`'],
                            ['Upgrade', 'Gives an item **one** improvement from a fixed list (or one you invented). An item can only ever have 1 Upgrade Expertise upgrade.', '`TECH + repair Skill + Upgrade + 1d10`'],
                            ['Fabrication', 'Builds an existing item, or one you invented, from materials one price category cheaper.', '`TECH + repair Skill + Fabrication + 1d10`'],
                            ['Invention', 'Designs a new item or a new upgrade with the GM. Fabrication or Upgrade then makes it real.', '`TECH + repair Skill + Invention + 1d10`'],
                        ],
                    },
                },
                {
                    p: '"Repair Skill" is the TECH Skill the item is normally repaired with (Weaponstech for a gun, Cybertech for cyberware, and so on; see [Tech skills](#skills)). Field Expertise doesn\'t add to Maker rolls; each Expertise adds only its own Rank.',
                    muted: true,
                },
            ],
        },
        {
            id: 'missionkit',
            title: 'In the 2070s {warn|Mission Kit}',
            blocks: [
                { p: 'Techs get no 2070s Role Tweak: Maker works as below. What the Mission Kit adds for a Tech:' },
                {
                    list: [
                        '**Rebuilds**: attachments (1,000eb each, 2 slots) that turn an ordinary gun into a Power, Smart or Tech weapon (Tech: not grenade or rocket launchers). Fitting or removing one takes 1 hour; one per weapon. [Weapons](/reference/weapons), [firearm types](/reference/general#ranged)',
                        'Anything in the Mission Kit can exist in 2045 too: somebody had to invent it, and the book says to call a Tech.',
                        'Cyberware now runs through a **Neuroport**, and older cyberware has been retrofitted to need one. [Cyberware](/reference/cyberware)',
                        'Parts out of reach can be bought direct from the maker at **double** price. [Mission Kit rules](/reference/general#missionkit)',
                    ],
                },
            ],
            source: 'Edgerunners Mission Kit pp. 25–26 (no Tech tweak, expanded availability, \"call a Tech\"), p. 30 (Rebuilds)',
        },
        {
            id: 'costs',
            title: 'DV, time and materials',
            source: 'Core Rulebook pp. 140, 148–149, 385',
            blocks: [
                {
                    p: 'One table runs every repair, upgrade, fabrication and invention: the **price category of the item** sets the DV and the time. Materials are bought up front.',
                },
                {
                    table: {
                        head: ['Price category', 'Market price', 'DV', 'Time', 'Upgrade materials', 'Fabrication materials'],
                        rows: [
                            ['Cheap', '10eb', '9', '1 hour', '10eb', '5eb'],
                            ['Everyday', '20eb', '9', '1 hour', '20eb', '10eb'],
                            ['Costly', '50eb', '13', '6 hours', '50eb', '20eb'],
                            ['Premium', '100eb', '17', '1 day', '100eb', '50eb'],
                            ['Expensive', '500eb', '21', '1 week', '500eb', '100eb'],
                            ['Very Expensive', '1,000eb', '24', '2 weeks', '1,000eb', '500eb'],
                            ['Luxury', '5,000eb', '29', '1 month', '5,000eb', '1,000eb'],
                            ['Super Luxury', '10,000eb and up', '29', '1 month per 10,000eb of price', 'Same category', 'Half the item\'s price'],
                        ],
                        num: [2],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Upgrade materials',
                            blocks: [
                                {
                                    p: 'Same price category as the item, used up by the upgrade. **Vehicle upgrades** always count as 1,000eb (Very Expensive): DV24, 2 weeks, 1,000eb. An invented upgrade costs its own category\'s materials on top.',
                                },
                            ],
                        },
                        {
                            title: 'Fabrication materials',
                            blocks: [
                                {
                                    p: 'One price category below the item. Super Luxury items need materials worth half their price. A Cheap item costs 5eb to fabricate.',
                                },
                            ],
                        },
                        {
                            title: 'Inventions',
                            blocks: [
                                {
                                    p: 'The GM sets the invention\'s price category from what it would sell for, Expensive at the lowest: so inventing is always at least DV21 and a week.',
                                },
                            ],
                        },
                        {
                            title: 'On a failed roll',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'Halfway through you realise you must start again from scratch: half the time is gone. For upgrades and fabrication the materials (and the item being upgraded) are unharmed. Failed repairs restart the same way.',
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: 'table',
            title: 'At the table',
            source: 'Core Rulebook pp. 147–149',
            blocks: [
                { h3: 'Upgrade, fabricate or invent' },
                {
                    steps: [
                        'Pick the job and the item. Look up its **price category** (Invention: describe it and the GM assigns one, Expensive or higher). Vehicle upgrades use Very Expensive.',
                        'Buy the materials from the [costs table](#costs). Fabricating an invention or installing an invented upgrade needs the blueprint (yours, or one another Tech shows you).',
                        'Roll `TECH + repair Skill + Expertise Rank + 1d10` against the category\'s DV.',
                        'Spend the time. Success: the item or upgrade is done.',
                        'Failure: you find out halfway and start over. Upgrade and Fabrication materials survive.',
                    ],
                },
                { h3: 'Repair' },
                {
                    steps: [
                        'Items: DV and time from the item\'s price category ([table](#costs)). Vehicles: by damage taken ([Repairing](#repair)).',
                        'Roll `TECH + repair Skill + 1d10`; your Field Expertise Rank adds, since a full repair isn\'t a Maker Expertise use.',
                        'Success: back to perfect condition after the full time. Failure: halfway through you must start from scratch.',
                        'No time? **Jury-rig** it with Field Expertise as an Action instead ([Field Expertise](#field)).',
                    ],
                },
            ],
        },
        {
            id: 'field',
            title: 'Field Expertise',
            source: 'Core Rulebook p. 147',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Bonus',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: '+Field Rank to Basic Tech, Cybertech, Electronics/Security Tech, Weaponstech, Land Vehicle Tech, Sea Vehicle Tech and Air Vehicle Tech checks for any purpose other than a Maker Expertise: full repairs, cracking security, maintenance. Demolitions isn\'t on the list.',
                                },
                            ],
                        },
                        {
                            title: 'Jury-rig',
                            blocks: [
                                {
                                    list: [
                                        'Needs Field Rank 1+.',
                                        '**An Action**, same DV as a normal repair of that item, `TECH + repair Skill + Field + 1d10`.',
                                        'Item works as if perfect, full SP and HP if it has them.',
                                        'Lasts **10 minutes per Field Rank**.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'When it runs out',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'The item goes back to the state it was in before, and it can\'t be jury-rigged again until someone fully repairs it.',
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: 'upgrade',
            title: 'Upgrade Expertise',
            source: 'Core Rulebook pp. 148, 163–165, 342',
            blocks: [
                { p: 'One upgrade per item from this Expertise, ever. Choose from:' },
                {
                    table: {
                        head: ['Upgrade', 'Works on', 'Notes'],
                        rows: [
                            ['Lower Humanity Loss', 'Non-borgware cyberware with typical HL 2d6 or more', 'HL reduced by 1d6.'],
                            ['+1 slot', 'Anything that already has slots of that type', 'One more option, attachment, Program/Hardware slot, etc. of a type it already has (cyberdeck, cyberarm, weapon attachments…).'],
                            ['Simplify', 'Any item', 'Every future full repair takes half the time.'],
                            ['Concealable', 'One-handed weapon that normally can\'t be concealed', 'Can now be concealed.'],
                            ['Excellent Quality', 'Average (Standard) Quality weapon', 'Becomes Excellent Quality: +1 to Attack Checks with it.'],
                            ['Attachment slot', 'Exotic Weapon', 'Gains a weapon Attachment Slot (Exotics normally have none).'],
                            ['Non-Basic ammo', 'Exotic Weapon', 'Can fire one variety of Non-Basic Ammunition of its ammunition type.'],
                            ['+1 SP', 'Item that already has SP', 'SP up by 1.'],
                            ['Vehicle upgrade', 'Vehicle', 'One Nomad upgrade that needs only Moto Rank 1 (list below). Counts as 1,000eb (Very Expensive).'],
                            ['Invented upgrade', 'Whatever it was designed for', 'One you invented. Extra materials of its own price category.'],
                        ],
                    },
                },
                { h3: 'Vehicle upgrades a Tech can fit (Moto Rank 1)' },
                {
                    table: {
                        head: ['Upgrade', 'Vehicles', 'Effect'],
                        rows: [
                            ['Bulletproof Glass', 'All', 'Glass becomes cover: Thin Bulletproof Glass (15 HP).'],
                            ['Communications Center', 'All', 'Console with Agent, 6 Radio Communicators, 6 Scrambler/Descramblers, Radio Scanner/Music Player, Homing Tracer with 6 tracers, Audio Recorder.'],
                            ['NOS', 'All', 'Use your Action for an extra Move Action while driving. Once per day per tank; refills itself.'],
                            ['Onboard Flamethrower', 'All', 'Mounted Flamethrower, driver fires with an Action. No reloading while driving.'],
                            ['Onboard Machine Gun', 'All', 'Front-facing Assault Rifle, 30 rounds, Autofire only. Driver fires with an Action.'],
                            ['Seating Upgrade', 'All but Bikes, Jetskis, Gyrocopters', '+2 seats (sidecar optional); seats can be rigged as ejector seats.'],
                            ['Smuggling Upgrade', 'All but Bikes, Jetskis, Gyrocopters', '2 Hidden Holsters and a hidden cargo space (DV17 Conceal/Reveal Object to find).'],
                            ['Heavy Chassis', 'All but Bikes, Jetskis, Gyrocopters', '+20 SDP, tows 10 tons. Prerequisite for heavier upgrades.'],
                            ['Onboard Melee Weapon', 'Land and sea', 'Mounted Very Heavy Melee Weapon.'],
                            ['Combat Plow', 'Land and sea, not Bikes or Jetskis', 'Ramming cover, vehicles or objects with the front: no damage to you, no Whiplash.'],
                            ['Deployable Spike Strip', 'Groundcars', 'Action to drop; trailing vehicles DV17 Drive Land Vehicle or 4d6 to weak point. Refills 10eb.'],
                            ['Housing Capacity', 'Groundcars, AV-4, Cabin Cruiser, Yacht, Aerozep', 'Groundcar/AV-4 becomes a Kombi (bed, toilet, shower, kitchen); boats and Aerozeps gain a room. Compact and High Performance Groundcars need Heavy Chassis.'],
                        ],
                    },
                },
                {
                    p: 'The book allows a Tech one Upgrade Expertise upgrade per item, so one of these per vehicle. On the open market Moto Rank 1 upgrades sell at Very Expensive when you can find them.',
                    muted: true,
                },
            ],
        },
        {
            id: 'fabricate',
            title: 'Fabrication Expertise',
            source: 'Core Rulebook pp. 148, 385; Skills for drugs, explosives and programs Core FAQ v1.3 p. 10',
            blocks: [
                {
                    list: [
                        'Makes any existing item, or one invented with Invention Expertise.',
                        '`TECH + repair Skill + Fabrication + 1d10` vs the item\'s category DV, taking the category\'s time ([table](#costs)).',
                        'Materials: one price category below the item (Super Luxury: half its price; Cheap: 5eb).',
                        'Failure: start again halfway through; materials survive.',
                    ],
                },
                {
                    table: {
                        head: ['Making…', 'Skill (Core FAQ v1.3)'],
                        rows: [
                            ['Poisons, street drugs, biotoxins, explosives', 'Basic Tech'],
                            ['Cyberdeck programs and hardware', 'Electronics/Security Tech'],
                        ],
                    },
                },
                {
                    callout: 'Fabricating saves a category\'s worth of money and gets you items you couldn\'t otherwise buy: without a Fixer or a Night Market only items up to Premium are for sale.',
                },
            ],
        },
        {
            id: 'invent',
            title: 'Invention Expertise',
            source: 'Core Rulebook pp. 148–149',
            blocks: [
                {
                    steps: [
                        'Describe the item or upgrade to the GM: what it does and how, in terms of technology that exists in the setting. A sketch helps.',
                        'If the GM accepts it, they write its rules (the Upgrade Expertise list is the guide to balance) and set its price category from its market value, **Expensive at the lowest**.',
                        'Roll `TECH + repair Skill + Invention + 1d10` against that category\'s DV, where the Skill is the one that repairs the invention (or the item it upgrades). It takes that category\'s time.',
                        'Failure: halfway through, back to the drawing board.',
                        'Success gives you the design. Build it with Fabrication, or install it with Upgrade. Another Tech can build it if you show them the blueprints.',
                    ],
                },
                {
                    p: 'The book warns that this ability can unbalance a game: the GM may revise how an invention works (even swap it for another of the same price category) until it fits the table. Nobody cares about it until there\'s a working prototype; then they try to steal it.',
                    muted: true,
                },
            ],
        },
        {
            id: 'repair',
            title: 'Repairing',
            source: 'Core Rulebook pp. 140, 186, 191, 223, 226, 351–355, 364; armour and parts Core FAQ v1.3 p. 10; Cyberchairs DLC pp. 2–3; Interface RED vol. 3 p. 94 (Going Metal)',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Items',
                            blocks: [
                                {
                                    p: 'DV and time by the item\'s price category, same as the [costs table](#costs): DV9 / 1 hour for Cheap and Everyday up to DV29 / 1 month for Luxury. Super Luxury: DV29, 1 month per 10,000eb of price. The item ends in perfect condition.',
                                },
                            ],
                        },
                        {
                            title: 'Vehicles',
                            blocks: [
                                {
                                    table: {
                                        head: ['Damage', 'DV', 'Time'],
                                        rows: [
                                            ['Minor', '9', '3 hours'],
                                            ['Major', '13', '1 day'],
                                            ['Destroyed', '17', '1 week'],
                                        ],
                                        num: [1],
                                    },
                                },
                                { p: 'Land, Sea or Air Vehicle Tech. A vehicle at 0 SDP is Destroyed and can\'t move until repaired.', muted: true },
                            ],
                        },
                        {
                            title: 'Failure',
                            tone: 'threat',
                            blocks: [{ p: 'Halfway through the repair you realise you have to start again from scratch.' }],
                        },
                        {
                            title: 'Armor and cyberware',
                            blocks: [
                                {
                                    list: [
                                        'Armor loses 1 SP per hit that gets through until it is repaired. Repair it with **Basic Tech** at the DV and time for its price category: anything no other TECH Skill covers is Basic Tech (Core FAQ v1.3). Skin Weave and Subdermal Armor regain 1 SP per day of natural healing.',
                                        'Cyberware destroyed while being harvested is worthless until repaired with **Cybertech**.',
                                        'Critical Injuries to cyber parts (cyberlimbs, cybereyes, cyberaudio…) can be Quick Fixed or Treated with **Cybertech** at the listed DV and time instead of First Aid, Paramedic or Surgery. See [Critical injuries](/reference/medtech#criticals).',
                                        '{pill|DLC} Cyberchairs: a Critical Injury that lowers MOVE lowers the chair\'s MOVE instead, and is Quick Fixed or Treated on the chair with Cybertech. Options go in like cyberlimb options and cost the same to install.',
                                        '{pill|IR3} Moving a borg\'s Biosystem into a new Full Body Conversion: DV17 **Cybertech** or Surgery, 4 hours, retry freely; failure doesn\'t hurt the occupant, who can even do it unaided.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Parts',
                            tone: 'ok',
                            blocks: [{ p: 'Repairs need no parts or payment, just the time (time you could have spent on a Hustle). (Core FAQ v1.3)' }],
                        },
                    ],
                },
                { h3: 'Kit' },
                {
                    table: {
                        head: ['Item', 'Cost', 'Effect'],
                        rows: [
                            ['Techscanner', '1,000eb (V. Expensive)', '+2 to Basic Tech, Cybertech, Land/Sea/Air Vehicle Tech, Electronics/Security Tech and Weaponstech. Doesn\'t stack with itself.'],
                            ['Tech Bag', '500eb (Expensive)', 'Tools for electronics and machines: Techtool, tape, wire, screws, repair modules, heat torch, 2 prybars, hammer.'],
                            ['Techtool', '100eb (Premium)', 'All-in-one folding tool.'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'maintain',
            title: 'Maintenance & malfunctions {pill|IR5}',
            source: 'Interface RED vol. 5 pp. 5–8 (Breaking Your Stuff)',
            blocks: [
                { p: 'With the optional gear-maintenance rules (full rules: [Damaged gear](/reference/general#maintenance)):' },
                {
                    cards: [
                        {
                            title: 'Your edge',
                            tone: 'ok',
                            blocks: [{ p: 'A Tech\'s Lifestyle counts **one level higher** for maintaining any gear they own. Anyone else\'s gear past their Lifestyle needs a monthly check, and you can make it for them.' }],
                        },
                        {
                            title: 'Jury-rig a malfunction',
                            blocks: [{ p: 'Field Expertise 1+: an Action and a check vs the item\'s **maintenance DV** (13 / 15 / 17 / 21 by value). It works properly for **10 minutes per Field Rank**, then the malfunction returns. Maintenance clears it for good.' }],
                        },
                        {
                            title: 'Broken gear as materials',
                            blocks: [{ p: 'Damaged gear breaks down into materials one price category below its cost; Destroyed gear two below (a Damaged assault rifle: 100eb; a Destroyed one: 50eb). Destroyed Beyond Repair is practically worthless.' }],
                        },
                    ],
                },
                {
                    table: {
                        head: ['Gear', 'Maintained with'],
                        rows: [
                            ['Armour, general gear', 'Basic Tech'],
                            ['Cyberdecks, drones, personal electronics', 'Electronics/Security Tech'],
                            ['Cyberware', 'Cybertech'],
                            ['Weapons', 'Weaponstech'],
                            ['Vehicles', 'Land / Sea / Air Vehicle Tech'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'salvage',
            title: 'Salvaging {pill|IR3}',
            source: 'Interface RED vol. 3 pp. 34–35 (Salvaging Night City)',
            blocks: [
                { p: "A week of downtime picking through ruins: a `TECH + Basic Tech + 1d10` check sets how much you find, and everything comes back **Destroyed**, so it's a Tech's job twice over: you find it, then repair it (or break it down for Maker materials). Full rules: [Salvaging](/reference/gear#salvage)." },
            ],
        },
        {
            id: 'punknaught',
            title: 'Building a Punknaught {pill|IR4}',
            source: 'Interface RED vol. 4 pp. 38–43 (The Dreaded Punknaught)',
            blocks: [
                { p: "A Tech is the **Construction Boss**: after the Salvage Boss's Basic Tech checks find the parts, you roll `TECH + Land Vehicle Tech + Field Expertise + 1d10` vs DV13 plus each part's modifier. It runs 1 hour per point you beat the DV by, then makes Death Saves against **your TECH**; Field Expertise can't jury-rig it. Parts, stats and the death table: [Punknaught](/reference/vehicles#punknaught)." },
            ],
        },
        {
            id: 'skills',
            title: 'Tech skills',
            source: 'Core Rulebook pp. 140–142',
            blocks: [
                { p: 'All TECH-linked. The first eight are the ones a Tech repairs, upgrades and fabricates with; Field Expertise adds to the ones marked.' },
                {
                    table: {
                        head: ['Skill', 'Cost', 'Covers', 'Repairs by', 'Field'],
                        rows: [
                            ['Basic Tech', 'x1', 'Simple electronics and every item no other TECH Skill covers.', 'Price category', '{good|yes}'],
                            ['Cybertech', 'x1', 'Identifying, understanding and repairing cyberware; Quick Fix/Treatment of Critical Injuries to cyber parts.', 'Price category', '{good|yes}'],
                            ['Electronics/Security Tech', 'x2', 'Computers, cyberdecks, personal electronics, security systems, bugs and tracers, pressure plates, laser tripwires: repairing, countering and installing.', 'Price category', '{good|yes}'],
                            ['Weaponstech', 'x1', 'Repairing and maintaining weapons of all types.', 'Price category', '{good|yes}'],
                            ['Land Vehicle Tech', 'x1', 'Bikes, cars and other land vehicles.', 'Damage', '{good|yes}'],
                            ['Sea Vehicle Tech', 'x1', 'Jet skis, boats, ships.', 'Damage', '{good|yes}'],
                            ['Air Vehicle Tech', 'x1', 'AVs, gyrocopters, helicopters.', 'Damage', '{good|yes}'],
                            ['Demolitions', 'x2', 'Setting and defusing explosives, picking the right charge.', '—', '—'],
                            ['First Aid', 'x1', 'Stabilizing; Quick Fixing common Critical Injuries.', '—', '—'],
                            ['Paramedic', 'x2', 'Stabilizing; Quick Fix/Treatment of Critical Injuries not needing Surgery.', '—', '—'],
                            ['Forgery', 'x1', 'Making and spotting false documents, art and ID.', '—', '—'],
                            ['Pick Lock', 'x1', 'Non-electronic locks and security.', '—', '—'],
                            ['Pick Pocket', 'x1', 'Lifting small items unnoticed.', '—', '—'],
                            ['Paint/Draw/Sculpt, Photography/Film', 'x1', 'Art and recording (Photography/Film includes braindances).', '—', '—'],
                        ],
                    },
                },
                {
                    p: 'Medical Tech and Surgery are TECH Skills too, but only Medtechs get them, through Medicine: see [Medtech](/reference/medtech#medicine).',
                    muted: true,
                },
            ],
        },
        {
            id: 'hustle',
            title: 'Tech Hustle',
            source: 'Core Rulebook pp. 381, 383',
            blocks: [
                { p: 'With seven free days, roll `1d6` for what you earned that week.' },
                {
                    table: {
                        head: ['d6', 'Work', 'Maker 1–4', 'Maker 5–7', 'Maker 8–10'],
                        rows: [
                            ['1', 'No jobs this week.', '0eb', '100eb', '300eb'],
                            ['2', 'Rebuilt scavenged Combat Zone tech.', '100eb', '200eb', '500eb'],
                            ['3', 'Helped a client break in, or installed their security.', '200eb', '300eb', '600eb'],
                            ['4', 'Modified or repaired cybertech.', '100eb', '200eb', '500eb'],
                            ['5', 'Modified or repaired weapons.', '100eb', '200eb', '500eb'],
                            ['6', 'Sabotaged or disabled something for a client.', '100eb', '200eb', '500eb'],
                        ],
                        num: [2, 3, 4],
                    },
                },
            ],
        },
        {
            id: 'pointers',
            title: 'Pointers',
            blocks: [
                {
                    list: [
                        '[Skill checks](/reference/general#skills): DVs, complementary skills, taking extra time, trying again.',
                        '[Armor](/reference/general#armor): SP, ablation, layering.',
                        '[Vehicles](/reference/general#vehicles): SDP, weak points, combat.',
                        '[Explosives](/reference/general#explosives): what Demolitions is for.',
                        '[Medtech](/reference/medtech#criticals): Critical Injury DVs, including the Cybertech ones.',
                        '{pill|IR5} [Investigations](/reference/general#investigation): Chemical Analysis (Basic Tech) and Digital Scavenging (Electronics/Security Tech) clues.',
                    ],
                },
            ],
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, p. 33 (Tech role)',
        'Core Rulebook, pp. 140–142 (TECH Skills, repair DVs and times)',
        'Core Rulebook, pp. 147–149 (Maker), pp. 163–165 (Nomad vehicle upgrades)',
        'Core Rulebook, pp. 186, 191, 223, 226 (armor ablation, vehicle SDP, cyber Critical Injuries, harvesting)',
        'Core Rulebook, pp. 342, 351–355, 364, 381–385 (weapon quality, gear, hustle, price categories)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, p. 10 (Maker Skills, armour repair, parts)',
        'Interface RED vol. 3 pp. 34–35 (Salvaging Night City), p. 94 (Going Metal); vol. 4 pp. 38–43 (The Dreaded Punknaught); vol. 5 pp. 5–8 (Breaking Your Stuff)',
        'Cyberchairs DLC pp. 2–3',
        'Edgerunners Mission Kit pp. 25–26 (Role Tweaks, expanded availability), p. 30 (Rebuilds)',
    ],
};
