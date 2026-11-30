import type { RefPage } from './types';

export const solo: RefPage = {
    slug: 'solo',
    title: 'Solo',
    eyebrow: 'Cyberpunk RED · Combat Awareness',
    blurb: 'Combat Awareness option by option: what each costs, when you can move the points, sample loadouts by rank, and the fight rules a Solo leans on.',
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
                                    p: 'New characters start at Rank 4 with the full benefit: 4 points, as if they had gained a Rank four times. Each Rank costs **60 IP × the new Rank** (Rank 5 = 300 IP) and you can\'t skip Ranks. You can start a second Role once Combat Awareness is at 4: you keep it and can still raise it.',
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
                { p: 'Solos get no 2070s Role Tweak: Combat Awareness works as above. What the Mission Kit changes around it:' },
                {
                    table: {
                        head: ['Rule', 'In play', 'More'],
                        rows: [
                            ['Gun types', '**Power** guns add +5 to Critical Injury bonus damage and can ricochet round cover at −4; **Smart** guns give +1 to hit through your Personal Link or Subdermal Grip, and take Improved Smart Ammunition (reroll a near miss with `14 + 1d10`); **Tech** guns charge with your Move Action to shoot through Thin cover and ignore half SP.', '[Ranged](/reference/general#ranged)'],
                            ['Stealth Round', 'Win the ambush and every ambusher gets one free ROF 1 attack; melee on the unaware hits automatically.', '[Combat time](/reference/general#turn)'],
                            ['Critical Injuries', '`1d6` on shorter tables; Mortally Wounded at 0 HP, and HP go no lower.', '[Wounds](/reference/general#wounds)'],
                            ['Throwing', '`REF + Athletics + 1d10`, ROF 1.', '[Grenades](/reference/general#explosives)'],
                            ['Facedown', '`COOL + 1d10`, no Reputation.', '[Facedowns](/reference/general#social)'],
                            ['Speedware', 'One piece at a time. David\'s Experimental Sandevistan (250,000eb) jumps you to the top of the Initiative Queue and gives an extra Move or Action, for 2d6 Humanity Loss each use. The Berserk Implant (an Action, then 1 hour before it works again) ignores Seriously and Mortally Wounded penalties for 60 s; you still make Death Saves.', '[Cyberware](/reference/cyberware)'],
                        ],
                    },
                },
            ],
            source: 'Edgerunners Mission Kit pp. 7–15, 25 (no Solo tweak), 34–35 (Berserk Implant, Experimental Sandevistan)',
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
                            title: 'What the book leaves open',
                            tone: 'note',
                            blocks: [
                                {
                                    p: "Damage Deflection just says the first damage you take each Round, without saying before or after armour, or how it meets Autofire's multiplied damage; the FAQ doesn't settle it. GM's call.",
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
                            ['Facedown', '{warn|Mission Kit} `COOL + 1d10` each (Core adds Reputation). Tie: nothing happens. Loser backs down or takes `−2` to Actions against the winner until they beat them once.', '[Social](/reference/general#social)'],
                            ['Ambush', '{warn|Mission Kit} Win every Stealth vs Perception roll and you get a free Stealth Round: one ROF 1 attack each, melee on the unaware auto-hits. Core: targets roll Perception vs every ambusher\'s Stealth; all Stealth wins and you can all Hold and fire together. They can\'t dodge what they don\'t sense; melee on the unaware can be a no-roll head Aimed Shot. A silent kill: 0 HP from a silent weapon, then a failed Death Save.', '[Ambushes](/reference/general#turn)'],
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
                    ],
                },
            ],
            source: 'Interface RED vol. 4 pp. 78, 81 (Cyberfists of Fury); vol. 5 p. 6 (Breaking Your Stuff), p. 37 (Toggle\'s Temple), pp. 106–108 (Solo of Fortune 2045)',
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
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 31, 143, 146 (Solo, multiclassing, Combat Awareness)',
        'Cyberpunk RED Core Rulebook, p. 55 (Solo lifepath)',
        'Cyberpunk RED Core Rulebook, pp. 168–194 (Friday Night Firefight)',
        'Cyberpunk RED Core Rulebook, p. 411 (Improvement Points)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, pp. 2, 3, 9 (starting Rank, Spot Weakness, ambushes, Threat Detection)',
        'Interface RED vol. 4 (Cyberfists of Fury); vol. 5 (Breaking Your Stuff, Toggle\'s Temple, Solo of Fortune 2045)',
        'Edgerunners Mission Kit pp. 7–15 (combat, wounds, facedowns), 25 (Role Tweaks), 34–35 (Berserk Implant, Experimental Sandevistan)',
    ],
};
