import type { RefContent } from './types';

export const lawman: RefContent = {
    eyebrow: 'Cyberpunk RED · Backup',
    blurb: 'Backup rank by rank: who answers the call, what they carry and arrive in, and how the call and the wait are rolled. Plus working a case, the Lawman hustle, your lifepath and starting package.',
    sections: [
        {
            id: 'backup',
            title: 'Backup',
            blocks: [
                {
                    p: 'You can call for help from fellow law enforcers. Who comes depends on your **Backup Rank** (and the circumstances of the call). The GM plays them. As your Rank rises you\'re likely promoted, or recruited by the agencies you can now call.',
                },
                {
                    table: {
                        head: ['Rank', 'Who', 'How many', 'Arrive in', 'Combat #', 'SP', 'HP', 'MOVE & BODY', 'Carrying'],
                        rows: [
                            ['1–2', 'Corporate Security (rent-a-cops)', '4', 'On foot', '8', '7', '20', '4', 'Heavy Pistols, Kevlar'],
                            ['3–4', 'Local Beat Cops', '4', '2 Compact Groundcars', '10', '7', '25', '5', 'Heavy Pistols, Kevlar'],
                            ['5–7', 'Sheriff\'s Department ("County Mounties")', '2', 'High Performance Groundcar', '14', '13', '35', '4', 'Heavy Pistols, Assault Rifles, Heavy Armorjack'],
                            ['8', 'Recovery Zone Marshal', '1', 'Superbike', '16', '15', '50', '6', 'Very Heavy Pistol, Assault Rifle, Grenade Launcher, Flak'],
                            ['9', 'C-SWAT (Psycho Squad)', '2', 'AV-4, from the air', '15', '18', '35', '4', 'Assault Rifles, Rocket Launchers, Metalgear'],
                            ['10', 'National law enforcement / Interpol / FBI / Netwatch', '2', 'AV-4', '14', '11', '35', '6', 'Very Heavy Pistols, Assault Rifles, Light Armorjack'],
                        ],
                        num: [2, 4, 5, 6, 7],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Reading the stats',
                            blocks: [
                                {
                                    list: [
                                        '**Combat #**: STAT and Skill in one. They roll `Combat # + 1d10` to attack with their gear and to defend.',
                                        "**SP**: the same on head and body.",
                                        '**HP**: each member has this much.',
                                        '**MOVE & BODY**: for movement and anything keyed to them, like Death Saves.',
                                        "Backup **can't dodge bullets**.",
                                        "Rank 10's Combat # **14** is lower than Rank 8's **16** and Rank 9's **15**: that's how Core p.159 prints it, and neither the Errata (v1.25) nor the FAQ (v1.3) changes it. Rank 10 makes up for it in other ways: they stay to investigate, keep answering on the same case and use their Combat # for 15 Skills.",
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Rank 10: the serious hitters',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'Unlike every other tier they **stay after the fight** and help investigate the scene. After the first call, the same two answer every call connected to it until the case is closed or they fall. They don\'t travel with the Crew day to day.',
                                },
                                {
                                    p: 'They also use their Combat # for Accounting, Acting, Conceal/Reveal Object, Criminology, Cryptography, Deduction, Education, Forgery, Interrogation, Paramedic, Perception, Personal Grooming, Resist Torture/Drugs, Stealth and Tracking.',
                                },
                            ],
                        },
                        {
                            title: 'Raising your Rank',
                            blocks: [
                                {
                                    p: 'New characters start at Rank 4. Each Rank costs **60 IP × the new Rank**. {good|Table rule} Buy any higher Rank for the cost of that Rank alone (Core: one at a time). With Backup at 4 you can start a second Role and keep this one.',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook pp. 158–159 (overview p. 37); IP costs p. 411; multiclassing p. 143',
        },
        {
            id: 'missionkit',
            title: '2070s Role Tweak {warn|Mission Kit}',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Reach from Rank 4',
                            tone: 'ok',
                            blocks: [
                                { p: 'From **Backup Rank 4** you can source **Expensive** (500eb) items for the job piece by piece, even when they\'re otherwise unavailable: weapons, armour and other gear, as the GM decides.' },
                            ],
                        },
                    ],
                },
                { p: 'Core: only a Fixer\'s Operator Reach sources items that are otherwise unavailable. In the 2070s anyone can also buy straight from a manufacturer or licensed dealer at **double** the price, unless the item is custom, one of a kind, or the GM says no; nobody will buy it off you at that price. [Mission Kit rules](/reference/general#missionkit)', muted: true },
            ],
            source: 'Edgerunners Mission Kit p. 25 (2070s Role Tweaks), p. 26 (expanded availability)',
        },
        {
            id: 'calling',
            title: 'Calling for backup',
            blocks: [
                {
                    steps: [
                        '**Call (your Action)**: roll `1d10`. **Equal to or under your Backup Rank** and someone answers. You call a group of your Rank or lower.',
                        "**Nobody answers?** Try again next Turn.",
                        '**Someone answers**: roll `1d6`. That many Rounds until they arrive.',
                        "**Rolled a 6 on the wait?** The next tier up comes instead of your usual backup. At Rank 10, two separate groups arrive.",
                        'They arrive and the GM runs them. Only Rank 10 backup is said to stay once the conflict ends.',
                    ],
                },
                {
                    table: {
                        head: ['Backup Rank', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'],
                        rows: [['Chance someone answers', '10%', '20%', '30%', '40%', '50%', '60%', '70%', '80%', '90%', '100%']],
                        num: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    callout: "**Don't abuse it.** Abuse the call and your boss will fine you or throw you off the force, as they see fit.",
                    tone: 'ice',
                },
                {
                    cards: [
                        {
                            title: "The book's example",
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'Slack, Rank 4, is pinned down by a boostergang and calls with his Action. He rolls a 4: under his Rank, so someone answers. The wait roll is a 6: they arrive in 6 Rounds, and instead of 4 Beat Cops it\'s the next tier, 2 County Mounties with assault rifles. He takes cover and holds out.',
                                },
                            ],
                        },
                        {
                            title: 'Holding out',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: 'A Round is one pass through the Initiative Queue, so a `1d6` wait is up to six turns of fighting alone. Call early, then get into cover.',
                                },
                            ],
                        },
                        {
                            title: 'When you can call',
                            tone: 'ok',
                            blocks: [
                                {
                                    p: '"In danger" isn\'t strict rules text: you can be in danger without being in combat, so you can call **before** a fight starts. Whether it was danger enough is your Boss\'s call, and you can bend the department\'s guidelines a long way. Don\'t call the cops on your own crimes. (Core FAQ v1.3)',
                                },
                            ],
                        },
                    ],
                },
            ],
            source: 'Core Rulebook p. 158; Core FAQ v1.3 p. 9',
        },
        {
            id: 'gear',
            title: 'What backup carries',
            blocks: [
                { h3: 'Weapons' },
                {
                    table: {
                        head: ['Weapon', 'Damage', 'ROF', 'Magazine', 'Notes', 'Carried by'],
                        rows: [
                            ['[Heavy Pistol](/compendium/weapons/heavy-pistol)', '3d6', '2', '8', '—', 'Ranks 1–7'],
                            ['[Very Heavy Pistol](/compendium/weapons/very-heavy-pistol)', '4d6', '1', '8', '—', 'Ranks 8, 10'],
                            ['[Assault Rifle](/compendium/weapons/assault-rifle)', '5d6', '1', '25', 'Autofire (4), Suppressive Fire', 'Ranks 5–10'],
                            ['[Grenade Launcher](/compendium/weapons/grenade-launcher)', '6d6', '1', '2', 'Explosive', 'Rank 8'],
                            ['[Rocket Launcher](/compendium/weapons/rocket-launcher)', '8d6', '1', '1', 'Explosive', 'Rank 9'],
                        ],
                        num: [1, 2, 3],
                    },
                },
                { h3: 'Armour' },
                {
                    table: {
                        head: ['Armour', 'SP', 'Penalty', 'Worn by'],
                        rows: [
                            ['[Kevlar](/compendium/armor/kevlar)', '7', 'None', 'Ranks 1–4'],
                            ['[Light Armorjack](/compendium/armor/light-armorjack)', '11', 'None', 'Rank 10'],
                            ['[Heavy Armorjack](/compendium/armor/heavy-armorjack)', '13', '−2 REF, DEX, MOVE', 'Ranks 5–7'],
                            ['[Flak](/compendium/armor/flak)', '15', '−4 REF, DEX, MOVE', 'Rank 8'],
                            ['[Metalgear](/compendium/armor/metalgear)', '18', '−4 REF, DEX, MOVE', 'Rank 9'],
                        ],
                        num: [1],
                    },
                },
                {
                    p: "Each tier's Combat # and MOVE are the numbers they roll with: Core p.158 says you add `1d10` to the Combat # to attack or defend, nothing more. Don't take their armour penalty off again.",
                    muted: true,
                },
                { h3: 'What they arrive in' },
                {
                    table: {
                        head: ['Vehicle', 'SDP', 'Seats', 'Combat MOVE', 'Ranks'],
                        rows: [
                            ['[Compact Groundcar](/compendium/vehicles/compact-groundcar)', '50', '4', '20', '3–4 (two of them)'],
                            ['[High Performance Groundcar](/compendium/vehicles/high-performance-groundcar)', '50', '4', '40', '5–7'],
                            ['[Superbike](/compendium/vehicles/superbike)', '35', '2', '60', '8'],
                            ['[AV-4](/compendium/vehicles/av-4)', '100', '6', '40', '9–10'],
                        ],
                        num: [1, 2, 3],
                    },
                },
                {
                    p: 'Vehicles make cover until their SDP runs out. See [Vehicles](/reference/general#vehicles).',
                    muted: true,
                },
            ],
            source: 'Core Rulebook pp. 158–159; weapons p. 171; armour p. 185; vehicles pp. 190–191',
        },
        {
            id: 'investigation',
            title: 'Working a case {pill|IR5}',
            blocks: [
                {
                    p: 'With the optional investigation system, a case is a **Mystery** with a Complexity; Evidence Checks on Clues wear it down, and failures cost **Focus** (10 + 5 × INT and WILL averaged, round up). Full rules: [Investigations](/reference/general#investigation).',
                },
                {
                    table: {
                        head: ['Clue', 'Skills', 'Damage', 'Fumble'],
                        rows: [
                            ['Forensics', 'Criminology, Deduction', '4d6', 'Key evidence Destroyed Beyond Repair'],
                            ['Interrogation', 'Human Perception, Interrogation', '3d6', 'Nobody in the Crew can retry it'],
                            ['Observation', 'Human Perception, Perception', '2d6', '—'],
                            ['Tracking', 'Tracking', '2d6', '—'],
                            ['Tailing', 'Stealth', '3d6', 'The subject turns aggressive or scared'],
                            ['Autopsy', 'Paramedic, Surgery', '4d6', 'Body damaged: −4 to further checks on it'],
                        ],
                        num: [2],
                    },
                },
                {
                    p: 'Stuck? DV15 Deduction for a hint where the next Clue is, 1d6 Focus either way. Each person gets one Evidence Check per Clue per day.',
                    muted: true,
                },
            ],
            source: 'Interface RED vol. 5 pp. 63–66 (Did Someone Say Murder?)',
        },
        {
            id: 'hustle',
            title: 'The Lawman hustle',
            blocks: [
                { p: 'With a full seven days free, hustle: roll `1d6` and take the pay for your Backup Rank. Hustle pay is meant to be low; the real money is crew Jobs.' },
                {
                    table: {
                        head: ['1d6', 'That week', 'Rank 1–4', 'Rank 5–7', 'Rank 8–10'],
                        rows: [
                            ['1', 'A few minor busts, business as usual.', '100eb', '200eb', '500eb'],
                            ['2', 'A reward from a grateful citizen. Or was it a bribe?', '200eb', '300eb', '600eb'],
                            ['3', 'A bust went bad, and it came out of your salary.', '0eb', '100eb', '300eb'],
                            ['4', 'Nothing much happened; you collected a paycheck.', '100eb', '200eb', '500eb'],
                            ['5', 'A major drug or smuggling bust, and a bonus from the boss.', '200eb', '300eb', '600eb'],
                            ['6', 'Took down a big gang and got a share of the "civil seizure".', '200eb', '300eb', '600eb'],
                        ],
                        num: [0, 2, 3, 4],
                    },
                },
                { p: 'What everyone else earns, and the rules for it: [The hustle](/reference/living#hustle).', muted: true },
            ],
            source: 'Core Rulebook pp. 381, 384',
        },
        {
            id: 'lifepath',
            title: 'Lawman lifepath',
            blocks: [
                { p: 'Roll `1d6` on each, or choose. Your position and jurisdiction are a good guide to who you call and when.' },
                {
                    table: {
                        head: ['Question', '1', '2', '3', '4', '5', '6'],
                        rows: [
                            ['Position on the force', 'Guard', 'Standard beat or patrol', 'Criminal investigation', 'SWAT', 'Motor patrol', 'Internal Affairs'],
                            ["Group's jurisdiction", 'Corporate Zones', 'Standard City patrol zone', 'Combat Zones', 'Outer City', 'Recovery Zones', 'Open highways'],
                            ['How corrupt', 'Fair, honest, strong ethics', 'Fair and honest, hard on lawbreakers', 'Rarely slips', 'Bends any rule to get the bad guys', 'Ruthless, will break the law to control The Street', 'Totally corrupt'],
                            ["Who's gunning for your group", 'Organized crime', 'Boostergangs', 'Police accountability group', 'Dirty politicians', 'Smugglers', 'Street criminals'],
                            ["Group's major target", 'Organized crime', 'Boostergangs', 'Drug runners', 'Dirty politicians', 'Smugglers', 'Street crime'],
                        ],
                    },
                },
            ],
            source: 'Core Rulebook p. 65',
        },
        {
            id: 'starting',
            title: 'Starting out {pill|Streetrat · Edgerunner}',
            blocks: [
                {
                    p: '**Streetrat**: roll `1d10` and copy that row of STATs as written (no moving them round), and take the Skill levels below. **Edgerunner**: roll `1d10` separately for each STAT and take that STAT from the row rolled; take the same 20 Skills, but you spread **86 points** among them yourself, each Skill 2 to 6; Autofire costs 2 points a level. Both start at Backup 4 with your Cultural Origin language at 4, and get the kit below plus **500eb**.',
                },
                {
                    table: {
                        head: ['1d10', 'INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'],
                        rows: [
                            ['1', '5', '6', '7', '5', '7', '8', '5', '6', '5', '6'],
                            ['2', '6', '6', '6', '5', '6', '8', '5', '7', '5', '5'],
                            ['3', '5', '7', '7', '7', '6', '7', '5', '5', '7', '6'],
                            ['4', '6', '6', '7', '6', '6', '8', '5', '7', '7', '6'],
                            ['5', '6', '6', '7', '6', '7', '7', '6', '5', '5', '6'],
                            ['6', '7', '6', '5', '5', '7', '8', '5', '6', '7', '4'],
                            ['7', '7', '8', '7', '5', '6', '8', '7', '6', '5', '4'],
                            ['8', '5', '6', '6', '5', '6', '8', '5', '7', '6', '4'],
                            ['9', '7', '7', '5', '5', '7', '7', '6', '5', '5', '6'],
                            ['10', '6', '6', '5', '6', '8', '7', '5', '7', '6', '6'],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    list: [
                        '**Skills, Streetrat levels**. **6**: Autofire (×2), Brawling, Conversation, Criminology, Deduction, Evasion, Handgun, Interrogation, Shoulder Arms, Tracking. **2**: Athletics, Concentration, Education, First Aid, Human Perception, Language (Streetslang), Local Expert (Your Home), Perception, Persuasion, Stealth.',
                        '**Weapons and armour**: an [Assault Rifle](/compendium/weapons/assault-rifle) or a [Shotgun](/compendium/weapons/shotgun), a [Heavy Pistol](/compendium/weapons/heavy-pistol), 100 [Basic](/compendium/ammo/basic-ammunition) Rifle rounds or 100 Basic Shotgun Shells or 100 Basic Slugs, 30 Basic H Pistol rounds, a [Bulletproof Shield](/compendium/armor/bulletproof-shield) or 2 [Smoke Grenades](/compendium/ammo/smoke-grenade), [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11).',
                        '**Cyberware**: [Hidden Holster](/compendium/cyberware/hidden-holster), [Subdermal Pocket](/compendium/cyberware/subdermal-pocket). **10 Humanity Loss** already worked out: −1 EMP from the row you rolled.',
                        '**Outfit**: [starting gear and fashion](/reference/gear#outfit). **Housing**: a Cargo Container on Kibble, first month free ([Living](/reference/living#month)).',
                    ],
                },
                { p: 'Complete Package instead: buy your STATs, put 86 Skill points anywhere (Basic Skills at least 2, none over 6) and buy everything from 2,550eb, plus 800eb for fashion. Items: [weapons](/compendium/weapons), [cyberware](/compendium/cyberware).', muted: true },
            ],
            source: 'Core Rulebook pp. 41–42, 76, 86–88, 98, 117',
        },
        {
            id: 'pointers',
            title: 'Pointers',
            blocks: [
                {
                    list: [
                        "[Your turn](/reference/general#turn): calling backup takes your Action, so that turn you still get your Move. Use it to reach cover.",
                        '[Ranged combat](/reference/general#ranged) and [Autofire](/reference/general#autofire): how the backup\'s rifles hit, and how you\'re hit while you wait.',
                        '[Explosives](/reference/general#explosives): the Marshal\'s grenade launcher and C-SWAT\'s rockets hit a 10 × 10 m area. Mind the Crew.',
                        "[Armour](/reference/general#armor) and [Wounds](/reference/general#wounds): backup's BODY is listed for things like Death Saves.",
                        '[Skills](/reference/general#skills) and [Social](/reference/general#social): Criminology, Interrogation, Perception and the rest of the day job.',
                        '{pill|IR5} With the optional [maintenance rules](/reference/general#maintenance), your Lifestyle counts one level higher for maintaining weapons and armour.',
                    ],
                },
            ],
            source: 'Interface RED vol. 5 p. 6 (maintenance)',
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, pp. 37, 158–159 (Lawman, Backup)',
        'Cyberpunk RED Core Rulebook, p. 65 (Lawman lifepath), pp. 41–42, 76, 86–88, 98, 117 (Streetrat and Edgerunner templates)',
        'Cyberpunk RED Core Rulebook, pp. 381, 384 (the Hustle)',
        'Cyberpunk RED Core Rulebook, pp. 171, 185, 190–191 (weapons, armour, vehicles)',
        'Cyberpunk RED Core Rulebook, pp. 143, 411 (multiclassing, Improvement Points)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, p. 9 (calling for Backup)',
        'Interface RED vol. 5 p. 6 (Breaking Your Stuff), pp. 63–66 (Did Someone Say Murder?)',
        'Edgerunners Mission Kit pp. 25–26 (2070s Role Tweaks, expanded availability)',
    ],
};
