import type { RefContent } from './types';

export const solo: RefContent = {
    eyebrow: 'Cyberpunk RED · Combat Awareness',
    blurb: 'Combat Awareness option by option: what each costs, when you can move the points, sample loadouts by rank, the fight rules a Solo leans on, the Solo hustle, your lifepath and starting package.',
    sections: [
        {
            id: 'awareness',
            title: 'Combat Awareness',
            blocks: [
                {
                    p: 'You have points equal to your **Combat Awareness Rank**. Split them however you like among the options below. Some cost more than others.',
                },
                {
                    table: {
                        head: ['Option', 'Cost', 'Effect'],
                        rows: [
                            ['Damage Deflection', '2 / 4 / 6 / 8 / 10', 'The **first damage you take each Round** is reduced by 1 / 2 / 3 / 4 / 5.'],
                            ['Fumble Recovery', '4', 'Ignore critical failures (natural 1s) on your **attack** rolls: no second die subtracted. The die still counts as a 1.'],
                            ['Initiative Reaction', '1 per +1', '+1 to Initiative rolls per point.'],
                            ['Precision Attack', '3 / 6 / 9', '+1 / +2 / +3 to every Attack you make.'],
                            ['Spot Weakness', '1 per +1', '+1 per point to the damage of your **first successful Attack each Round**, added before armour.'],
                            ['Threat Detection', '1 per +1', '+1 per point to **every** Perception Check, not just combat ones. Not Human Perception, which is a different Skill.'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'When you can move the points',
                            tone: 'ok',
                            blocks: [
                                {
                                    list: [
                                        '**When combat begins**, before Initiative is rolled: free.',
                                        '**Any time outside combat**: free.',
                                        '**During combat**: costs your Action.',
                                    ],
                                },
                                { p: "If you don't reassign, your last split stays in place." },
                            ],
                        },
                        {
                            title: 'Reading the costs',
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'Damage Deflection and Precision Attack are bought in steps: 5 points of Precision Attack still only gives +1. Fumble Recovery is all or nothing at 4. The other three are 1 point for +1, with no cap but your Rank.',
                                },
                            ],
                        },
                        {
                            title: 'Raising your Rank',
                            blocks: [
                                {
                                    p: 'New characters start at Rank 4 with the full benefit: 4 points, as if they had gained a Rank four times. Each Rank costs **60 IP × the new Rank** (Rank 5 = 300 IP). {good|Table rule} Buy any higher Rank for the cost of that Rank alone (Core: one at a time). You can start a second Role once Combat Awareness is at 4: you keep it and can still raise it.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook p. 146 (overview p. 31); IP costs p. 411; multiclassing p. 143; Threat Detection and starting Rank Core FAQ v1.3 pp. 2, 9',
        },
        {
            id: 'missionkit',
            title: 'In the 2070s {warn|Mission Kit}',
            blocks: [
                { p: 'Solos get no 2070s Role Tweak: Combat Awareness works as above. What the Mission Kit\'s gear adds:' },
                {
                    table: {
                        head: ['Rule', 'In play', 'More'],
                        rows: [
                            ['Gun types', '**Power** guns add +5 to Critical Injury bonus damage and can ricochet round cover at −4; **Smart** guns give +1 to hit through your Personal Link or Subdermal Grip, and take Improved Smart Ammunition (reroll a near miss with `14 + 1d10`); **Tech** guns charge with your Move Action to shoot through Thin cover and ignore half SP.', '[Ranged](/reference/general#ranged)'],
                            ['Speedware', 'One piece at a time. David\'s Experimental Sandevistan (250,000eb) jumps you to the top of the Initiative Queue and gives an extra Move or Action, for 2d6 Humanity Loss each use. The Berserk Implant (an Action, then 1 hour before it works again) ignores Seriously and Mortally Wounded penalties for 60 s; you still make Death Saves.', '[Cyberware](/reference/cyberware)'],
                        ],
                    },
                },
                { p: 'The box set\'s own combat simplifications (Stealth Round ambushes, 1d6 Critical Injuries, throwing with REF, Facedowns without Reputation) aren\'t in play: [Mission Kit rules](/reference/general#missionkit).', muted: true },
            ],
            source: 'Edgerunners Mission Kit pp. 7–8 (gun types), 25 (no Solo tweak), 34–35 (Berserk Implant, Experimental Sandevistan)',
        },
        {
            id: 'loadouts',
            title: 'Loadouts by rank',
            blocks: [
                { h3: "The book's example: Kelsa, Rank 6" },
                {
                    steps: [
                        '**Start of the session**: Damage Deflection 1 (2 pts), Spot Weakness 2 (2 pts), Threat Detection 2 (2 pts).',
                        '**Jumped by scavvers**, combat begins: she reassigns for free before Initiative to Damage Deflection 1 (2), Initiative Reaction 1 (1), Precision Attack +1 (3).',
                        "**The leader's armour is too thick**: she spends an Action mid-fight and puts all 6 into Spot Weakness, +6 damage on her next hit.",
                    ],
                },
                { h3: 'Sample splits' },
                {
                    table: {
                        head: ['Rank', 'Opening a fight', 'Cracking armour', 'Staying alive', 'Scouting'],
                        rows: [
                            ['4', 'Precision +1 (3), Initiative +1 (1)', 'Spot Weakness +4 (4)', 'Deflection 2 (4)', 'Threat Detection +4 (4)'],
                            ['5', 'Precision +1 (3), Initiative +2 (2)', 'Precision +1 (3), Spot Weakness +2 (2)', 'Deflection 2 (4), Initiative +1 (1)', 'Threat Detection +5 (5)'],
                            ['6', 'Precision +2 (6)', 'Spot Weakness +6 (6)', 'Deflection 3 (6)', 'Threat Detection +3 (3), Precision +1 (3)'],
                            ['8', 'Precision +2 (6), Initiative +2 (2)', 'Fumble Recovery (4), Spot Weakness +4 (4)', 'Deflection 4 (8)', 'Threat Detection +5 (5), Precision +1 (3)'],
                            ['10', 'Precision +3 (9), Initiative +1 (1)', 'Precision +2 (6), Spot Weakness +4 (4)', 'Deflection 5 (10)', 'Threat Detection +4 (4), Precision +2 (6)'],
                        ],
                        num: [0],
                    },
                },
                {
                    p: 'Only the Kelsa example is from the book; the sample splits are just arithmetic to show what each Rank buys.',
                    muted: true,
                },
            ],
            source: 'Core Rulebook p. 146',
        },
        {
            id: 'play',
            title: 'Using it in a fight',
            blocks: [
                {
                    steps: [
                        '**Combat starts.** Before anyone rolls Initiative, set your split for free. This is when Initiative Reaction counts.',
                        '**Roll Initiative**: `REF + 1d10 + Initiative Reaction`.',
                        '**Attack**: your usual attack roll (`REF + weapon skill + 1d10` at range, `DEX + skill + 1d10` in melee) plus Precision Attack. With Fumble Recovery, a natural 1 is just a 1.',
                        '**First hit of the Round**: add Spot Weakness to the damage, then apply armour.',
                        '**First time you\'re hurt this Round**: take Damage Deflection off it.',
                        '**Fight changes shape?** Spend an Action to reassign. You lose that turn\'s attack, so it pays off when you need a different tool for the rest of the fight.',
                    ],
                },
                {
                    table: {
                        head: ['Spot Weakness on…', 'Order (Core FAQ v1.3)'],
                        rows: [
                            ['A normal hit', '(damage + Spot Weakness) − SP'],
                            ['Autofire', '(`2d6` × amount you beat the DV by, up to the cap) + Spot Weakness, then − SP'],
                            ['A head Aimed Shot', '((damage + Spot Weakness) − head SP) × 2'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Damage Deflection and armour',
                            tone: 'note',
                            blocks: [
                                {
                                    p: "It lowers \"the first damage you take this Round\" (Core p.146), and in Core you only take the damage left after your SP (Taking Damage, p.186). So it comes off what would hit your HP: after armour, after Autofire's multiplier and after a head shot's doubling, once, on the first attack this Round that gets through. An Autofire burst is one attack, so it's reduced once.",
                                },
                            ],
                        },
                        {
                            title: 'Outside a fight',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'Reassigning is free out of combat, so a Solo on watch or casing a building can sit on Threat Detection and switch to fighting options when combat begins, before Initiative.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook p. 146; Initiative p. 168; ranged attacks pp. 172–173; Spot Weakness order Core FAQ v1.3 p. 3',
        },
        {
            id: 'fight',
            title: 'What a Solo reaches for',
            blocks: [
                {
                    table: {
                        head: ['Rule', 'Short version', 'More'],
                        rows: [
                            ['Initiative', '`REF + 1d10`, Initiative Reaction on top. Starting a vehicle puts the driver at the top of the queue.', '[Your turn](/reference/general#turn)'],
                            ['Aimed Shot', 'Whole Action, ROF 1, `−8` to hit. Head: damage through head SP ×2. Held item: they drop it. Leg: Broken Leg. Precision Attack helps pay the −8.', '[Ranged](/reference/general#ranged)'],
                            ['Autofire', 'Action + 10 rounds, Autofire skill, its own range table. Hit: `2d6` × how much you beat the DV by, capped at 3 (SMG) or 4 (assault rifle). Can\'t be aimed.', '[Autofire](/reference/general#autofire)'],
                            ['Suppressive Fire', 'Action + 10 rounds. Everyone on foot within 25 m, in view and out of cover, rolls `WILL + Concentration + 1d10` vs your `REF + Autofire + 1d10`; losers spend their next move getting into cover.', '[Autofire](/reference/general#autofire)'],
                            ['Dodging', 'REF 8+ can choose to dodge a ranged attack: the attacker then beats your `DEX + Evasion + 1d10` instead of the range DV. Works on Autofire and shotgun shells too; blasts are dodged by beating the attack roll.', '[Ranged](/reference/general#ranged)'],
                            ['Explosives', '10 × 10 m area, damage rolled once for everyone in it.', '[Explosives](/reference/general#explosives)'],
                            ['Melee', 'ROF 2 except Very Heavy weapons. Martial Arts special moves.', '[Melee](/reference/general#melee)'],
                            ['Armour', 'SP is subtracted from damage; when damage gets through, that SP drops by 1 until repaired. Spot Weakness is added before SP.', '[Armour](/reference/general#armor)'],
                            ['Wounds', 'Seriously Wounded, Mortally Wounded, Death Saves, Critical Injuries.', '[Wounds](/reference/general#wounds)'],
                            ['Facedown', '`COOL + Reputation + 1d10` each. Tie: nothing happens. Loser backs down or takes `−2` to Actions against the winner until they beat them once.', '[Social](/reference/general#social)'],
                            ['Ambush', 'Targets roll Perception vs every ambusher\'s Stealth; all Stealth wins and you can all Hold and fire together. They can\'t dodge what they don\'t sense; melee on the unaware can be a no-roll head Aimed Shot. A silent kill: 0 HP from a silent weapon, then a failed Death Save.', '[Ambushes](/reference/general#turn)'],
                        ],
                    },
                },
            ],
            source: 'Core Rulebook pp. 168–194; ambushes Core FAQ v1.3 p. 3',
        },
        {
            id: 'supplements',
            title: 'From the supplements',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Maintenance {pill|IR5}',
                            tone: 'ok',
                            blocks: [{ p: 'With the optional maintenance rules, a Solo\'s Lifestyle counts one level higher for maintaining weapons and armour. [Maintenance](/reference/general#maintenance)' }],
                        },
                        {
                            title: 'Martial Arts that care about Solos {pill|IR4}',
                            blocks: [
                                {
                                    list: [
                                        '**Woo Technique** (Gun Fu): Combat Awareness Rank 1 meets its requirement in place of Handgun 4. Gun Fu attacks out to 25 m with your pistol.',
                                        '**Armed & Dangerous** (Multiarm Melee): one option is reassigning Combat Awareness without an Action.',
                                    ],
                                },
                                { p: '[All the forms](/reference/general#martialforms)', muted: true },
                            ],
                        },
                        {
                            title: 'Mercenary Level {pill|IR5}',
                            tone: 'note',
                            blocks: [
                                { p: '*Solo of Fortune 2045* is an optional tougher tier: planned military missions instead of Street jobs, Hardened enemies (Hardened Lieutenants as the norm), rival crews with Role Abilities and LUCK. Using its gear makes your Edgerunner Hardened. Pay comes with an operational budget you can\'t keep, and loot belongs to the employer; see [Fixer](/reference/fixer#hustle) for mission pay.' },
                            ],
                        },
                        {
                            title: 'Toggle\'s Temple {pill|IR5}',
                            blocks: [
                                { p: 'Underground armoury and range under the Hot Zone\'s west edge, entered from Little Europe\'s sewers. In by introduction, Toggle\'s invite or DV21 Streetwise (harder for cops and Corps). 20eb a visit: borrow any gun in the armoury, loaded with Basic ammo, for the range or the "crime house" course; you pay for what you break.' },
                            ],
                        },
                        {
                            title: 'Solo of Fortune lore {pill|IR5}',
                            tone: 'note',
                            blocks: [
                                { p: '*Solo of Fortune* is the mercenary trade magazine: letters from veterans, gear ads and Hiring Hall classifieds. Background only, no rules.', muted: true },
                                {
                                    list: [
                                        '**Newbie Corner** (its advice to new mercs): build about 10,000eb of starting capital. Drop your SIN, phone and documents and pay a Netrunner to burn your footprint. New face (bodysculpting), new ripperdoc, new Fixer; nondescript clothes.',
                                        'First chrome: Enhanced Antibodies, subdermal plating, Anti-Dazzle, Nasal Filters and hardened cyberlimbs; then Muscle & Bone Lace and reinforced joints.',
                                        'Two cargo-container safehouses in rival gangs\' turf, about 2,000eb a month together. A good rifle plus a concealed backup (a shotgun in a cyberarm); AP rounds and big magazines for full-body conversions.',
                                        'Take only jobs at your level. Avoid Corps backed into a corner or turning on their own, and never take a contract on a fellow Solo.',
                                        '**Solo Spotlight** (famous names): John Doe (drone surveillance and covert ops); Mister Rieper (unforgettably forgettable assassin, now said to run a NorCal gang); Queen Morosha (rose from Night City\'s streets to her own company, contracted to the Highrider Confederation in Africa); Shaitan (legendary full-body-conversion ninja, maybe alive, rumoured to be hitting Arasaka in Japan).',
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Interface RED vol. 4 pp. 78, 81 (Cyberfists of Fury); vol. 5 p. 6 (Breaking Your Stuff), p. 37 (Toggle\'s Temple), pp. 106–108, 130–131 (Solo of Fortune 2045)',
        },
        {
            id: 'hustle',
            title: 'The Solo hustle',
            blocks: [
                { p: 'With a full seven days free, hustle: roll `1d6` and take the pay for your Combat Awareness Rank. Hustle pay is meant to be low; the real money is crew Jobs.' },
                {
                    table: {
                        head: ['1d6', 'That week', 'Rank 1–4', 'Rank 5–7', 'Rank 8–10'],
                        rows: [
                            ['1', 'Bodyguard work, low-end client.', '100eb', '200eb', '500eb'],
                            ['2', 'Bodyguard work, high-end client.', '200eb', '300eb', '600eb'],
                            ['3', 'A difficult hit or extraction.', '200eb', '300eb', '600eb'],
                            ['4', 'Hired out as muscle to a Fixer, Corp or gang.', '100eb', '200eb', '500eb'],
                            ['5', 'Drew too much attention and had to lie low.', '0eb', '100eb', '300eb'],
                            ['6', 'Basic enforcer or hitman work for a local Corp.', '100eb', '200eb', '500eb'],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                { p: 'What everyone else earns, and the rules for it: [The hustle](/reference/living#hustle).', muted: true },
            ],
            source: 'Core Rulebook pp. 381–382',
        },
        {
            id: 'lifepath',
            title: 'Solo lifepath',
            blocks: [
                { p: 'Roll `1d6` on each, or choose.' },
                {
                    table: {
                        head: ['Question', '1', '2', '3', '4', '5', '6'],
                        rows: [
                            ['Kind of Solo', 'Bodyguard', 'Street muscle for hire', 'Corporate enforcer taking side jobs', 'Corporate or freelance black ops', 'Local vigilante for hire', 'Assassin / hitman for hire'],
                            ['Moral compass', 'Always working for good', 'Always spare the innocent', 'Rarely slips', 'Ruthless, profit first', 'Bends the rules and the law', 'Totally evil, and enjoys it'],
                            ['Operational territory', 'A Corporate Zone', 'Combat Zones', 'The whole City', "One Corporation's territory", "A particular Fixer's or contact's territory", 'Wherever the money goes'],
                            ["Who's gunning for you", 'A Corporation you angered', 'A boostergang you tackled', 'Corrupt Lawmen, or ones who think you\'re guilty', 'A rival Solo from another Corp', 'A Fixer who sees you as a threat', 'A rival Solo, your nemesis'],
                        ],
                    },
                },
            ],
            source: 'Core Rulebook p. 55',
        },
        {
            id: 'starting',
            title: 'Starting out {pill|Streetrat · Edgerunner}',
            blocks: [
                {
                    p: '**Streetrat**: roll `1d10` and copy that row of STATs as written (no moving them round), and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills, but you spread **86 points** among them yourself, each Skill 2 to 6; Autofire costs 2 points a level. Both start at Combat Awareness 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.',
                },
                {
                    table: {
                        head: ['1d10', 'INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'],
                        rows: [
                            ['1', '6', '7', '7', '3', '8', '6', '5', '5', '6', '5'],
                            ['2', '7', '8', '6', '3', '6', '6', '7', '5', '6', '6'],
                            ['3', '5', '8', '7', '4', '7', '7', '6', '7', '8', '5'],
                            ['4', '5', '8', '6', '4', '6', '7', '6', '5', '7', '6'],
                            ['5', '6', '6', '7', '5', '7', '6', '7', '6', '8', '4'],
                            ['6', '7', '7', '6', '5', '7', '6', '6', '7', '7', '5'],
                            ['7', '7', '7', '6', '5', '6', '7', '7', '6', '6', '6'],
                            ['8', '7', '8', '7', '5', '6', '6', '5', '6', '8', '4'],
                            ['9', '7', '7', '6', '4', '6', '6', '6', '5', '6', '5'],
                            ['10', '6', '6', '8', '5', '6', '6', '5', '6', '6', '5'],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        '**Skills, Streetrat levels**. **6**: Autofire (×2), Evasion, First Aid, Handgun, Interrogation, Melee Weapon, Perception, Resist Torture/Drugs, Shoulder Arms, Tactics. **2**: Athletics, Brawling, Concentration, Conversation, Education, Human Perception, Language (Streetslang), Local Expert (Your Home), Persuasion, Stealth.',
                        '**Weapons and armour**: [Assault Rifle](/compendium/weapons/assault-rifle), [Very Heavy Pistol](/compendium/weapons/very-heavy-pistol), a [Heavy Melee Weapon](/compendium/weapons/heavy-melee-weapon) or a [Bulletproof Shield](/compendium/armor/bulletproof-shield), 30 [Basic](/compendium/ammo/basic-ammunition) VH Pistol rounds, 70 Basic Rifle rounds, [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).',
                        '**Cyberware**: [Biomonitor](/compendium/cyberware/biomonitor), [Neural Link](/compendium/cyberware/neural-link), and [Sandevistan Speedware](/compendium/cyberware/sandevistan) or [Wolvers](/compendium/cyberware/wolvers). **14 Humanity Loss** already worked out: −2 EMP from the row you rolled.',
                        '**Outfit**: [starting gear and fashion](/reference/gear#outfit). **Housing**: a Cargo Container on Kibble, first month free ([Living](/reference/living#month)).',
                    ],
                },
                { p: 'Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. Items: [weapons](/compendium/weapons), [cyberware](/compendium/cyberware).', muted: true },
            ],
            source: 'Core Rulebook pp. 41–42, 73–74, 86–88, 98, 117',
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 31, 143, 146 (Solo, multiclassing, Combat Awareness)',
        'Cyberpunk RED Core Rulebook, p. 55 (Solo lifepath), pp. 41–42, 73–74, 86–88, 98, 117 (Streetrat and Edgerunner templates)',
        'Cyberpunk RED Core Rulebook, pp. 381–382 (the Hustle)',
        'Cyberpunk RED Core Rulebook, pp. 168–194 (Friday Night Firefight)',
        'Cyberpunk RED Core Rulebook, p. 411 (Improvement Points)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, pp. 2, 3, 9 (starting Rank, Spot Weakness, ambushes, Threat Detection)',
        'Interface RED vol. 4 (Cyberfists of Fury); vol. 5 (Breaking Your Stuff, Toggle\'s Temple, Solo of Fortune 2045, Newbie Corner and Solo Spotlight)',
        'Edgerunners Mission Kit pp. 7–8 (gun types), 25 (Role Tweaks), 34–35 (Berserk Implant, Experimental Sandevistan)',
    ],
};
