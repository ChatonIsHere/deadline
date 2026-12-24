import { itemBlock } from './from-compendium';
import type { RefContent } from './types';

export const tech: RefContent = {
    eyebrow: 'Cyberpunk RED · Maker',
    blurb: 'Maker and its four Expertises, the DV, time and material cost of every repair, upgrade, fabrication and invention, buying invented upgrades from NPC Techs, jury-rigging, and the TECH Skills behind them; plus salvaging, gear maintenance, building a Punknaught, the Tech lifepath and the Streetrat starting package.',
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
                        '**Rebuilds**: attachments (1,000eb each, 2 slots) that turn an ordinary gun into a Power, Smart or Tech weapon (Tech: not grenade or rocket launchers). Fitting or removing one takes 1 hour; one per weapon. [Weapons](/reference/weapons), [firearm types](/reference/combat#ranged)',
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
                                    p: 'Same price category as the item, used up by the upgrade. **Vehicle upgrades** always count as 1,000eb (Very Expensive): DV24, 2 weeks, 1,000eb. An invented upgrade costs its own category\'s materials on top ([buying one](#invented-upgrades)).',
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
                                    p: 'The GM sets the invention\'s price category from what it would sell for, Expensive at the lowest: so inventing is always at least DV21 and a week. An invented upgrade can be Premium (DV17, a day): the Invented Tech Upgrades DLC is later, and wins for upgrades.',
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
                        'Roll `TECH + repair Skill + Field Expertise Rank + 1d10`: Field adds to any of its Tech Skills\' checks made for a non-Maker purpose, and a full repair is one (Core p.147).',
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
            source: 'Core Rulebook pp. 148, 163–165, 342; 12 Days of Vehiclemas DLC p. 16 (Reinforced Hull/Tires, Sealed Environment)',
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
                            ['Invented upgrade', 'Whatever it was designed for', 'One you invented, or one another Tech invented and showed you. Extra materials of its own price category. [Buying invented upgrades](#invented-upgrades)'],
                        ],
                    },
                },
                { h3: 'Vehicle upgrades a Tech can fit (Moto Rank 1)' },
                itemBlock('vehicle-upgrades', { filter: (e) => e.category === 'Nomad upgrade' && !!e.tags?.includes('Moto 1'), columns: ['Fits'], cost: false }),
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
                        'If the GM accepts it, they write its rules (the Upgrade Expertise list is the guide to balance) and set its price category from its market value, **Expensive at the lowest** (Premium for an invented upgrade, by the [DLC](#invented-upgrades)).',
                        'Roll `TECH + repair Skill + Invention + 1d10` against that category\'s DV, where the Skill is the one that repairs the invention (or the item it upgrades). It takes that category\'s time.',
                        'Failure: halfway through, back to the drawing board.',
                        'Success gives you the design. Build it with Fabrication, or install it with Upgrade. Another Tech can build it if you show them the blueprints.',
                    ],
                },
                {
                    p: 'The book warns that this ability can unbalance a game: the GM may revise how an invention works (even swap it for another of the same price category) until it fits the table. Nobody cares about it until there\'s a working prototype; then they try to steal it.',
                    muted: true,
                },
                {
                    callout: 'On the board: propose one from a runner\'s **Inventions** tab. It goes back and forth with the admins until one prices it; then the runner puts in the DT, records the roll halfway, and gets the schematic in their files. An upgrade can be commissioned from an NPC Tech there too; its blueprint comes with it only when the admins say so, sometimes for a price. Once it\'s known, **Make some** or **Fit it** works the same way: DT, a roll for each one halfway (one that fails loses its part of that half, keeps its materials and is rolled again), and what\'s made goes in a container they pick. 1 DT is a 12-hour working day. A street drug\'s batch is one roll, and makes as many doses as the admins set.',
                },
            ],
        },
        {
            id: 'invented-upgrades',
            title: 'Buying invented upgrades {pill|DLC}',
            source: 'Invented Tech Upgrades DLC v1.1 (March 2026) pp. 3–9',
            blocks: [
                {
                    p: 'Installing an invented upgrade (Upgrade Expertise\'s last option) needs *a* Tech who knows the design, not necessarily a player character. Plenty of NPC Techs have already done the Invention, so a crew can skip that stage, with or without a Tech of its own. The GM decides who has which upgrades and whether they sell them, keep them for trusted friends, or nobody has invented it yet.',
                },
                {
                    cards: [
                        {
                            title: 'Two material costs',
                            blocks: [
                                {
                                    list: [
                                        '**Cost #1**: materials equal to the cost of the item being upgraded, as for any upgrade.',
                                        '**Cost #2**: materials equal to the price category the GM set for the upgrade when it was invented (see the Thermometer below).',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Hire the Tech',
                            blocks: [
                                {
                                    p: 'Drop the item off, wait the usual time for the upgrade ([table](#costs)), pay in money, goods or services, collect it. The book suggests the NPC Tech simply succeeds: no Check.',
                                },
                            ],
                        },
                        {
                            title: 'Buy a materials kit',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'Pay Cost #2 for the kit and take it home; your crew\'s Tech installs it, paying Cost #1 and making the Check. Succeed and they now understand the upgrade: they can fit it to other items later at the same costs, no outside Tech needed.',
                                },
                            ],
                        },
                        {
                            title: 'Labour fee',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'An NPC Tech also charges **50% of (Cost #1 + Cost #2)** for the work, instead of the Services table rates. It comes on top of whatever a Fixer contact or scavenging saved you on materials. Some Techs set a minimum (GM\'s call).',
                                },
                            ],
                        },
                    ],
                },
                {
                    p: 'Example: a Counterweight System on a 500eb rifle, installed by Jack Sawyer: 500eb (Cost #1) + 500eb (Cost #2) + 500eb labour = **1,500eb**.',
                    muted: true,
                },
                { h3: 'Pricing an invention: the Thermometer' },
                {
                    p: 'A guide to Cost #2 for any invented upgrade, yours or an NPC\'s. Cost #1 normally stays the cost of the item being upgraded. The GM can adjust it, invent new lines, or say no.',
                },
                {
                    table: {
                        head: ['Heat', 'Cost #2', 'Example effects'],
                        rows: [
                            ['Diablo', '5,000eb+ (Super Luxury)', 'As strong as another Super Luxury item. Anything that improves a STAT (except MOVE). More ROF with a manageable downside.'],
                            ['Extra Hot', '5,000eb (Luxury)', 'More ROF with significant downsides. Partly simulates or grants a Role Ability. Reproduces an effect otherwise found only in Borgware. Raises Skills in a way that stacks with other Skill increases. +1 MOVE (doesn\'t stack with other MOVE increases).'],
                            ['Hot', '1,000eb (Very Expensive)', 'Makes a dangerous mechanic (addiction, say) less dangerous. A universally useful defensive upgrade. A straightforward offensive upgrade, with a downside, that brings a weapon up to a 5,000eb weapon\'s power. Two Medium/Mild invented upgrades in one, with an added downside. Two more of an item\'s existing slots, with a downside.'],
                            ['Medium', '500eb (Expensive)', 'A situational defensive upgrade. Raises Skills in a way that doesn\'t stack. Economic upgrades (faster repairs, fewer bullets per Autofire). A straightforward offensive upgrade bringing a weapon up to a 1,000eb weapon\'s power. Situational weapon versatility: concealable, a different Range Table, the effect of an Underbarrel. More capacity where tiny capacity isn\'t the weapon\'s main downside. Reduces (doesn\'t remove) a weapon\'s downside: a high BODY requirement, a punishing jam, poor ammo efficiency. Two attachment slots for an Exotic weapon that has none. Two lesser items combined into one.'],
                            ['Mild', '100eb (Premium)', 'Flavour or a minor situational benefit. A fashion benefit. A Skill bonus for one situation unlikely to come up again.'],
                        ],
                    },
                },
                { p: 'The DLC lays the Hot and Medium lines out in one column; the split above follows its worked examples (a situational defensive upgrade is priced at 500eb, a universally useful one at 1,000eb).', muted: true },
                { h3: 'Upgrades on sale in Night City' },
                {
                    p: 'Six NPC Techs and three upgrades each. Every one is an Invented Tech Upgrade; Cost #1 is the cost of the item being upgraded unless the row says otherwise. Upgrade DVs are as printed for each, not taken from the item\'s price category.',
                },
                {
                    table: {
                        head: ['Upgrade', 'Tech', 'DV', 'Cost #2', 'Goes in', 'Effect'],
                        rows: [
                            ['[Double Chip](/compendium/cyberware/double-chip)', 'Android Ace (Cyborg Station, Kabuki)', '24', '1,000eb', 'Two Skill Chips (Cost #1: the dearer chip)', 'Combines them into one chip, Humanity Loss 7 (2d6). In a Chipware Socket it gives both chips\' benefits; two chips for the same Skill give it at **+4** instead of +3. Buy both chips first.'],
                            ['[Foundational Tuning](/compendium/cyberware/foundational-tuning)', 'Android Ace', '24', '1,000eb', 'Non-borgware cyberware with Option Slots or that takes Cyberfingers', 'The Humanity Depression (how far each option lowers Maximum Humanity for regaining Humanity) of every option installed in it drops by 1.'],
                            ['[Rocket Runner](/compendium/cyberware/rocket-runner)', 'Android Ace', '24', '500eb (halved: you need two)', 'A Skate Foot', '**+1 MOVE** for Move Actions, only as a pair: one in each Skate Foot of two separate Cyberlegs. Each bought and installed separately. Not in cyberware-equivalent gear like Cyberchairs.'],
                            ['[Combined Underbarrel](/compendium/attachments/combined-underbarrel)', 'Jack Sawyer (weaponsmith, works with Faisal)', '21', '500eb', 'Two Underbarrel attachments (Cost #1: the dearer one)', 'One attachment doing both, taking the slots of the larger. Pick which function each time; ammo for each bought and loaded separately. The firearm must accept both. Buy both first.'],
                            ['[Counterweight System](/compendium/attachments/counterweight-system)', 'Jack Sawyer', '21', '500eb', 'A weapon', 'Any BODY requirement to wield it or use its functions drops by **3**.'],
                            ['[Optimized Popup](/compendium/cyberware/optimized-popup)', 'Jack Sawyer', '24', '1,000eb', 'A Cyberarm', 'Takes one ranged popup weapon without spending Option Slots. Weapon bought separately; no attachments that use weapon slots except a Smartgun Link. Humanity Loss unchanged. Not in cyberware-equivalent gear like a Battleglove.'],
                            ['[Function Driver](/compendium/hardware/function-driver)', 'Lotos (Netrunner-Tech, Downtown)', '17', '500eb', 'A cyberdeck', 'Runs one 1-slot, non-Black ICE program without using a slot. It can be derezzed but not destroyed by a program effect. Program bought separately.'],
                            ['[Netsuit Insulation](/compendium/hardware/netsuit-insulation)', 'Lotos', '21', '500eb', 'A Bodyweight Suit or similar armour', 'The Insulated Wiring benefit without using the suit\'s Hardware-only Option Slot.'],
                            ['[Super Slide](/compendium/hardware/super-slide)', 'Lotos', '24', '1,000eb', 'A Speedy Gonzalvez or Worm program', 'While it\'s active you can **Slide twice per Turn**.'],
                            ['[Experimental Load](/compendium/ammo/experimental-load)', 'Never Naughty Nedd (GunMart Museum of Movie Weapons, Playland by the Sea)', '21', '500eb per 10 rounds', 'Two kinds of non-smart, non-explosive ammo (Cost #1: the dearer)', 'One round with both ammo types\' effects on a hit; **−4** to Attack Checks with it. The weapon must fire both types. Never grenades or rockets.'],
                            ['[Stun Bunny](/compendium/attachments/stun-bunny)', 'Never Naughty Nedd', '21', '1,000eb', 'A firearm', 'Besides firing normally it works as a Microwaver or a Stun Gun: base weapon\'s Skill, **Pistol** Range Table. Both modes share one 8-shot battery, recharged in 1 hour; spare battery 50eb (Costly).'],
                            ['[Vorpal Coating](/compendium/attachments/vorpal-coating)', 'Never Naughty Nedd', '24', '1,000eb', 'A bladed Melee Weapon', 'When it inflicts a random Critical Injury, roll twice on the table and the attacker picks.'],
                            ['[Flashbulb Beacon](/compendium/vehicle-upgrades/flashbulb-beacon)', 'Troy Gordon (garage, Reclamation Zone)', '21', '500eb', 'A Heavy Chassis vehicle upgrade', 'Action (driver or front passenger): one target within 50 m/yds with working meat eyes or cyberoptics makes a DV15 Resist Torture/Drugs Check (no Check for the user); failure is a Damaged Eye Critical Injury for 1 minute. Anti-Dazzle or similar protects.'],
                            ['[MetalGear® Coating](/compendium/vehicle-upgrades/metalgear-coating)', 'Troy Gordon', '24', '1,000eb', 'An Armored Chassis vehicle upgrade', 'Armored Chassis **SP +3**; the vehicle\'s Combat MOVE **−5**.'],
                            ['[Self-Driving Vehicle](/compendium/vehicle-upgrades/self-driving-vehicle)', 'Troy Gordon', '24', '1,000eb', 'A Communications Center vehicle upgrade', 'The console Agent\'s SAAI can drive the vehicle by itself, effective Skill Base 10.'],
                            ['[Calibrated Medscanner](/compendium/cyberware/calibrated-medscanner)', 'Tweak (Byte & Switch, North Heywood)', '21', '500eb', 'A Medscanner', 'When it guides a Speedheal injection, treat the patient\'s BODY as **+3** for HP healed.'],
                            ['[Shredding Ax](/compendium/attachments/shredding-ax)', 'Tweak', '17', '100eb', 'An electric guitar, keytar or similar instrument', 'Also a Heavy Melee Weapon; on a KillStrom Power Chord (Hope Reborn+ DLC) a Very Heavy Melee Weapon.'],
                            ['[Superscanner](/compendium/cyberware/superscanner)', 'Tweak', '21', '500eb', 'A Techscanner', 'Guides a Microwaver or similar weapon against one target at **−4** to the Attack Check; on a hit the attacker, not the GM, picks which cyberware is disabled. Non-foundational cyberware only.'],
                        ],
                        num: [2],
                    },
                },
            ],
        },
        {
            id: 'repair',
            title: 'Repairing',
            source: 'Core Rulebook pp. 140, 186, 191, 223, 226, 351–355, 364; armour and parts Core FAQ v1.3 p. 10; Cyberchairs DLC pp. 2–3; Interface RED vol. 3 p. 94 (Going Metal), vol. 4 p. 67 (Master Mechanic\'s Tool Kit)',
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
                itemBlock('gear', { filter: (e) => ['techscanner', 'tech-bag', 'techtool', 'master-mechanics-tool-kit'].includes(e.id) }),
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
            id: 'lifepath',
            title: 'Tech lifepath',
            source: 'Core Rulebook pp. 58–59',
            blocks: [
                {
                    p: '**What kind of Tech** (`1d10`, or choose): 1 Cyberware Technician · 2 Vehicle Mechanic · 3 Jack of All Trades · 4 Small Electronics Technician · 5 Weaponsmith · 6 Crazy Inventor · 7 Robot and Drone Mechanic · 8 Heavy Machinery Mechanic · 9 Scavenger · 10 Nautical Mechanic.',
                },
                { p: 'Then roll `1d6` on each, or choose. Partner: decide first whether you have one or work alone.' },
                {
                    table: {
                        head: ['Question', '1', '2', '3', '4', '5', '6'],
                        rows: [
                            ['Workspace', 'A mess strewn with blueprint paper', 'Colour-coded, still a nightmare', 'Totally digital, obsessively backed up daily', 'You design everything on your Agent', 'You keep everything, just in case', 'Only you understand the filing system'],
                            ['Partner', 'Family member', 'Old friend', 'Possible romantic partner too', 'Mentor', 'Secret partner with mob/gang connections', 'Secret partner with Corporate connections'],
                            ['Main clients', 'Local Fixers who send you clients', 'Local gangers who also protect your work area or home', 'Corporate Execs: "black project" work', 'Local Solos and combat types: weapon upkeep', 'Local Nomads and Fixers bringing "found" tech to repair', 'Yourself: you sell what you invent or repair'],
                            ['Where you get supplies', 'Scavenging wrecks in abandoned City Zones', 'Stripping gear from bodies after firefights', 'A local Fixer, in exchange for repairs', 'Corporate Execs, in exchange for services', 'A backdoor into a few Corporate warehouses', 'Night Markets, whenever you can'],
                            ["Who's gunning for you", 'Combat Zone gangers who want you exclusively', 'A rival Tech stealing your customers', 'Corporates who want you exclusively', 'A larger manufacturer threatened by your mods', 'An old client who thinks you screwed them', 'A rival Tech competing for resources and parts'],
                        ],
                    },
                },
                {
                    p: 'A Workspace is wherever you set up to work (a curtained corner, a desk at a partner\'s), not property you own, and it **never counts as Housing** by itself. Sleeping in one that isn\'t part of your paid Housing counts as sleeping in a vehicle for whether you got a good night\'s sleep. [Housing](/reference/living)',
                    muted: true,
                },
            ],
        },
        {
            id: 'starting',
            title: 'Starting out {pill|Streetrat · Edgerunner}',
            source: 'Core Rulebook pp. 73–75 (STAT templates), 86 (Skills), 98 (weapons and armour), 117 (cyberware)',
            blocks: [
                {
                    p: '**Streetrat**: roll `1d10` once and copy that whole row, in order. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled.',
                },
                {
                    table: {
                        head: ['1d10', 'INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'],
                        rows: [
                            ['1', '6', '7', '7', '8', '4', '4', '5', '5', '7', '6'],
                            ['2', '7', '6', '6', '7', '5', '3', '7', '7', '5', '5'],
                            ['3', '8', '6', '5', '7', '5', '4', '7', '7', '5', '7'],
                            ['4', '7', '8', '7', '8', '4', '4', '6', '5', '6', '7'],
                            ['5', '6', '6', '7', '6', '4', '3', '7', '7', '6', '6'],
                            ['6', '8', '7', '5', '6', '3', '3', '7', '6', '6', '7'],
                            ['7', '8', '6', '7', '8', '4', '4', '7', '6', '7', '6'],
                            ['8', '8', '8', '7', '8', '5', '4', '6', '5', '6', '6'],
                            ['9', '6', '6', '7', '8', '3', '3', '5', '7', '7', '7'],
                            ['10', '8', '8', '5', '6', '4', '4', '6', '5', '6', '6'],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    table: {
                        head: ['Package', 'What you get'],
                        rows: [
                            ['Skills', 'Athletics 2, Brawling 2, Concentration 2, Conversation 2, Education 6, Evasion 6, First Aid 6, Human Perception 2, Language (Streetslang) 2, Local Expert (your home) 2, Perception 2, Persuasion 2, Stealth 2, Basic Tech 6, Cybertech 6, Electronics/Security Tech (x2) 6, Land Vehicle Tech 6, Shoulder Arms 6, Science (choose 1) 6, Weaponstech 6. Plus 4 Levels in your Cultural Origin language.'],
                            ['Weapons and armour', '[Shotgun](/compendium/weapons/shotgun) or [Assault Rifle](/compendium/weapons/assault-rifle); 100 [Basic](/compendium/ammo/basic-ammunition) Shotgun Shells or 100 Basic Rifle rounds; [Flashbang Grenade](/compendium/ammo/flashbang-grenade); [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).'],
                            ['Cyberware', '[Cybereye](/compendium/cyberware/cybereye) with [MicroOptics](/compendium/cyberware/microoptics), [Skinwatch](/compendium/cyberware/skinwatch), [Tool Hand](/compendium/cyberware/tool-hand). **12 Humanity Loss (−2 EMP)**.'],
                            ['Money', '500eb to spend on other items or keep.'],
                        ],
                    },
                },
                {
                    p: 'Edgerunners take the same 20 Skills but spread **86 points** over them: each between 2 and 6, x2 Skills costing double. Gear and fashion: [Starting outfits](/reference/gear#outfit). {warn|Mission Kit} In the 2070s a Neuroport is also free at character creation: [Cyberware](/reference/cyberware).',
                    muted: true,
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
                        '[Armor](/reference/combat#armor): SP, ablation, layering.',
                        '[Vehicles](/reference/combat#vehicles): SDP, weak points, combat.',
                        '[Explosives](/reference/combat#explosives): what Demolitions is for.',
                        '[Medtech](/reference/medtech#criticals): Critical Injury DVs, including the Cybertech ones.',
                        '{pill|IR5} [Investigations](/reference/general#investigation): Chemical Analysis (Basic Tech or a Science) and Digital Scavenging (Electronics/Security Tech) clues.',
                    ],
                },
            ],
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, p. 33 (Tech role), pp. 58–59 (Tech lifepath)',
        'Core Rulebook, pp. 73–75, 86, 98, 117 (Streetrat and Edgerunner templates)',
        'Core Rulebook, pp. 140–142 (TECH Skills, repair DVs and times)',
        'Core Rulebook, pp. 147–149 (Maker), pp. 163–165 (Nomad vehicle upgrades)',
        'Core Rulebook, pp. 186, 191, 223, 226 (armor ablation, vehicle SDP, cyber Critical Injuries, harvesting)',
        'Core Rulebook, pp. 342, 351–355, 364, 381–385 (weapon quality, gear, hustle, price categories)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, p. 10 (Maker Skills, armour repair, parts)',
        'Interface RED vol. 3 pp. 34–35 (Salvaging Night City), p. 94 (Going Metal); vol. 4 pp. 38–43 (The Dreaded Punknaught), p. 67 (Master Mechanic\'s Tool Kit); vol. 5 pp. 5–8 (Breaking Your Stuff)',
        'Cyberchairs DLC pp. 2–3',
        'Invented Tech Upgrades DLC v1.1 (March 2026) pp. 3–9',
        'Edgerunners Mission Kit pp. 25–26 (Role Tweaks, expanded availability), p. 30 (Rebuilds)',
        '12 Days of Vehiclemas DLC (December 2025) p. 16 (Moto 1 upgrades)',
    ],
};
