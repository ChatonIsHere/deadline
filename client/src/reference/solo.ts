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
                            ['Threat Detection', '1 per +1', '+1 per point to Perception Checks.'],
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
                                    p: 'New characters start at Rank 4. Each Rank costs **60 IP × the new Rank** (Rank 5 = 300 IP) and you can\'t skip Ranks. You can start a second Role once Combat Awareness is at 4: you keep it and can still raise it.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook p. 146 (overview p. 31); IP costs p. 411; multiclassing p. 143',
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
                    cards: [
                        {
                            title: 'What the book leaves open',
                            tone: 'note',
                            blocks: [
                                {
                                    p: "Damage Deflection just says the first damage you take each Round, without saying before or after armour. Spot Weakness is explicitly before armour. Neither says how it works with Autofire's multiplied damage. GM's call.",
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
            source: 'Core Rulebook p. 146; Initiative p. 168; ranged attacks pp. 172–173',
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
                        ],
                    },
                },
            ],
            source: 'Core Rulebook pp. 168–194',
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
    ],
};
