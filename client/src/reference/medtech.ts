import { itemTable } from './from-compendium';
import type { RefBlock, RefContent } from './types';

/** Medtech-made drugs from the compendium, without the synthesis rules each entry repeats (the Making them card has them) */
function pharmaBlock(): RefBlock {
    const t = itemTable('drugs', { filter: (e) => e.category === 'Pharmaceutical' && e.id !== 'lemon-aid-rx', columns: ['Effect', 'Lasts'], cost: false });
    const making = / ?(A Medtech synthesizes it: .*$|Synthesized like the Core pharmaceuticals\.)/;
    return { table: { ...t, rows: t.rows.map((r) => r.map((c, i) => (i === r.length - 1 ? c.replace(making, '').trim() || '–' : c))) } };
}

export const medtech: RefContent = {
    eyebrow: 'Cyberpunk RED · Medicine',
    blurb: 'Medicine and its three specialties, pharmaceuticals and cryotanks, stabilization and Critical Injury DVs, installing cyberware, therapy for Humanity and addiction, the Medtech lifepath and the Streetrat starting package.',
    sections: [
        {
            id: 'medicine',
            title: 'Medicine',
            source: 'Core Rulebook pp. 34, 142, 149–150',
            blocks: [
                {
                    p: 'Each time your **Medicine Rank** goes up by 1, put **1 point** into one of three specialties. You start at Medicine 4, so 4 points (treat it as gaining a Rank four times: Core FAQ v1.3). Surgery and Medical Tech are only available to Medtechs, and only through these specialties.',
                },
                {
                    table: {
                        head: ['Specialty', 'Each point gives', 'Limit', 'Also'],
                        rows: [
                            ['Surgery', '+2 Surgery Skill', 'Skill max 10 (5 points)', 'Treat the worst Critical Injuries, install and harvest cyberware, Bodysculpting.'],
                            ['Medical Tech (Pharmaceuticals)', '+1 Medical Tech Skill', '5 points', 'One pharmaceutical you can synthesize per point. See [Pharmaceuticals](#pharma).'],
                            ['Medical Tech (Cryosystem Operation)', '+1 Medical Tech Skill', '5 points', 'Cryopump, cryotank access, then your own cryotanks. See [Cryosystems](#cryo).'],
                        ],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Medical Tech Skill',
                            blocks: [
                                {
                                    p: 'Your Medical Tech = Pharmaceuticals points + Cryosystem points (max 10). It runs medical machinery (and repairs it like other non-vehicle TECH Skills), synthesizes pharmaceuticals, keeps people in cryotanks and performs **therapy**.',
                                },
                            ],
                        },
                        {
                            title: 'Surgery Skill',
                            blocks: [
                                {
                                    p: 'The TECH Skill for the most severe Critical Injuries and for implanting cyberware. Rolled `TECH + Surgery + 1d10`. It treats; it isn\'t one of the Skills that Stabilizes (First Aid and Paramedic do that).',
                                },
                            ],
                        },
                        {
                            title: 'You can\'t do these on yourself',
                            tone: 'threat',
                            blocks: [
                                {
                                    list: [
                                        'A Critical Injury Treatment (Quick Fixes are fine)',
                                        'Cyberware installation, unless its typical installation is Mall',
                                        'Bodysculpting',
                                        'Therapy',
                                    ],
                                },
                            ],
                        },
                    ],
                },
            ],
        },
        {
            id: 'missionkit',
            title: 'In the 2070s {warn|Mission Kit}',
            blocks: [
                { p: 'Medtechs get no 2070s Role Tweak: Medicine works as below. What the Mission Kit adds for a Medtech:' },
                {
                    table: {
                        head: ['Rule', 'In play', 'More'],
                        rows: [
                            ['[Neuroport](/compendium/cyberware/neuroport)', 'Free at character creation. Needed before any non-Medical-grade cyberware goes in. Bought later: 1,000eb, **Hospital** install, 7 (2d6) Humanity Loss.', '[Cyberware](/reference/cyberware)'],
                            ['Immunoblockers', 'A street drug that restores 2d6 Humanity for a month, with a nasty crash on a failed DV21.', '[Street drugs](#drugs)'],
                            ['Humanity Gain', 'Patients regain Humanity from good months and good moments as well as therapy, never above the therapy maximum.', '[Humanity](/reference/general#humanity)'],
                        ],
                    },
                },
                { p: 'The box set\'s wound and Critical Injury simplifications (1d6 tables, Mortally Wounded at 0 HP, Quick Fix until sunrise) aren\'t in play: Core rules below. [Mission Kit rules](/reference/general#missionkit)', muted: true },
            ],
            source: 'Edgerunners Mission Kit pp. 25–26 (no Medtech tweak, Neuroports, Humanity update), 28–30 (Humanity Loss and Gain, Immunoblockers), 35 (Neuroport)',
        },
        {
            id: 'table',
            title: 'At the table',
            source: 'Core Rulebook pp. 150, 222–223, 226, 229',
            blocks: [
                {
                    table: {
                        head: ['Job', 'Roll', 'DV', 'Time', 'On a failure'],
                        rows: [
                            ['Stabilize', '`TECH + First Aid or Paramedic + 1d10`', '10 / 13 / 15 by Wound State', 'An Action', 'Not stabilized: a Mortally Wounded patient keeps making Death Saves.'],
                            ['Quick Fix a Critical Injury', '`TECH + First Aid / Paramedic + 1d10`', 'Per injury ([table](#criticals))', '1 minute', '—'],
                            ['Treat a Critical Injury', '`TECH + Paramedic / Surgery + 1d10`', 'Per injury ([table](#criticals))', '4 hours', '—'],
                            ['Install or harvest cyberware', '`TECH + Surgery + 1d10`', '13 Mall / 15 Clinic / 17 Hospital', '4 hours', 'Cyberware destroyed, 2 hours wasted.'],
                            ['Bodysculpting', '`TECH + Surgery + 1d10`', '15 Standard / 17 Exotic', '4 hours', 'Materials destroyed, 2 hours wasted.'],
                            ['Synthesize pharmaceuticals', '`TECH + Medical Tech + 1d10`', '13', '1 hour', 'Materials wasted.'],
                            ['Put someone in a cryotank', '`TECH + Medical Tech + 1d10`', '13', '—', '—'],
                            ['Therapy', '`TECH + Medical Tech + 1d10`', '15 or 17', '1 week, full-time', 'The week and the materials are lost.'],
                            ['Dose someone (Airhypo)', 'Willing: none. Unwilling: Melee Weapon Attack', '—', 'An Action', 'Missed.'],
                        ],
                    },
                },
                {
                    p: 'A Medscanner gives +2 to First Aid and Paramedic (not Surgery). Critical Injuries to cyber parts can be Quick Fixed or Treated with Cybertech at the same DV and time.',
                    muted: true,
                },
            ],
        },
        {
            id: 'pharma',
            title: 'Pharmaceuticals',
            source: 'Core Rulebook pp. 149–150, 352; Sedative and Veritas Interface RED vol. 4 p. 6 (Hornet\'s Pharmacy)',
            blocks: [
                { p: 'Each point in Pharmaceuticals unlocks one of these: the Core five, plus two more if your table uses Interface RED.' },
                pharmaBlock(),
                {
                    cards: [
                        {
                            title: 'Making them',
                            blocks: [
                                {
                                    list: [
                                        '`TECH + Medical Tech + 1d10` vs **DV13**.',
                                        '200eb of materials and 1 hour make doses equal to your **Medical Tech Skill** (so Cryosystem points help too).',
                                        'Failure wastes the materials.',
                                        'Street Drugs can\'t be made this way.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Giving them',
                            blocks: [
                                {
                                    list: [
                                        'One dose takes an Action.',
                                        'Unwilling target: use your Action for one Melee Weapon Attack with an Airhypo; a hit delivers a dose instead of damage.',
                                        'Reloading an Airhypo isn\'t an Action. Airhypo: 50eb (Costly).',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Medtechs only',
                            tone: 'threat',
                            blocks: [{ p: 'Anyone who isn\'t a Medtech can\'t administer pharmaceuticals correctly: they need trained dosing, unlike Street Drugs.' }],
                        },
                    ],
                },
            ],
        },
        {
            id: 'cryo',
            title: 'Cryosystems',
            source: 'Core Rulebook pp. 150, 351, 353',
            blocks: [
                {
                    table: {
                        head: ['Points', 'You gain'],
                        rows: [
                            ['1', 'One **Cryopump**.'],
                            ['2', '**Registered Cryotank Technician**: unlimited 24/7 access to 1 cryotank at a time at any cryotank facility run by a medical corporation or government agency.'],
                            ['3', 'One **Cryotank** of your own, installed in a room of your choice.'],
                            ['4', '2 more Cryotanks in the same room. Cryopump: 2 charges, carries 2 people.'],
                            ['5', '3 more Cryotanks in the same room (6 in all). Cryopump: 3 charges, carries 3 people.'],
                        ],
                        num: [0],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Cryopump',
                            blocks: [
                                {
                                    list: [
                                        'Briefcase with a body bag and pump. Putting a willing or unconscious target in is an **Action** and uses 1 charge per person.',
                                        'In stasis: unconscious, **no Death Saves for up to a week** while inside and the bag has 1+ HP.',
                                        'Bag counts as cover with **15 HP**. You can operate and Stabilize through it, which is much less dangerous for the patient.',
                                        'Standard: 1 charge, 1 person. Refuel 50eb (Costly) per charge. Buying one: 5,000eb (Luxury).',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Cryotank',
                            blocks: [
                                {
                                    list: [
                                        '**DV13 Medical Tech** keeps 1 person in stasis as long as you like.',
                                        'They are unconscious but **heal at double the normal rate** while inside and the tank has 1+ HP.',
                                        'Tank counts as cover with **30 HP**.',
                                        'Buying one: 5,000eb (Luxury).',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Medtechs only',
                            tone: 'threat',
                            blocks: [{ p: 'Anyone who isn\'t a Medtech can\'t operate a Cryopump or a Cryotank.' }],
                        },
                    ],
                },
            ],
        },
        {
            id: 'stabilize',
            title: 'Stabilization & healing',
            source: 'Core Rulebook pp. 220, 222–223',
            blocks: [
                {
                    table: {
                        head: ['Wound State', 'Threshold', 'Effect', 'Stabilize DV'],
                        rows: [
                            ['Lightly Wounded', 'Below full HP', 'None', '10'],
                            ['Seriously Wounded', 'Below half HP (round up)', '−2 to all Actions', '13'],
                            ['Mortally Wounded', 'Below 1 HP', '−4 to all Actions, −6 MOVE (min 1), Death Save each Turn, a Critical Injury from every Melee or Ranged hit', '15: back to 1 HP and Unconscious for 1 minute'],
                            ['Dead', 'One failed Death Save', 'Never coming back', '—'],
                        ],
                        num: [3],
                    },
                },
                {
                    steps: [
                        '**Stabilize**: an Action, `TECH + First Aid or Paramedic + 1d10` vs the DV for their Wound State. You can Stabilize yourself.',
                        'Mortally Wounded and stabilized: healed to **1 HP**, Unconscious for 1 minute, Death Save Penalty resets to its base (which some Critical Injuries raise).',
                        'Natural healing: **BODY HP per full day of rest** (light activity only) until full.',
                        'Push it and they heal nothing that day, the wounds reopen and they need stabilizing again.',
                        'Speed it up: Antibiotic (+2 HP/day for a week), Speedheal (BODY + WILL at once), a Cryotank (double rate).',
                    ],
                },
            ],
        },
        {
            id: 'criticals',
            title: 'Critical injuries',
            source: 'Core Rulebook pp. 221–223; box-set notes Edgerunners Mission Kit pp. 13–14',
            blocks: [
                {
                    cards: [
                        {
                            title: 'Quick Fix',
                            blocks: [{ p: 'Removes the Injury Effect **for the rest of the day** ({pill|Mission Kit box set}: until sunrise). 1 minute per attempt. You can Quick Fix yourself.' }],
                        },
                        {
                            title: 'Treatment',
                            blocks: [{ p: 'Removes the Injury Effect **permanently**. 4 hours per attempt. Not on yourself.' }],
                        },
                        {
                            title: 'Cyber parts',
                            blocks: [{ p: 'A Critical Injury to a cyberlimb, cybereye, cyberaudio etc. still hurts and still does its Bonus Damage, but Cybertech can Quick Fix or Treat it at the listed DV and time.' }],
                        },
                    ],
                },
                { h3: 'Body' },
                {
                    table: {
                        head: ['2d6', 'Injury', 'Effect', 'Quick Fix', 'Treatment'],
                        rows: [
                            ['2', 'Dismembered Arm', 'Gone; drop what it held. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                            ['3', 'Dismembered Hand', 'Gone; drop what it held. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                            ['4', 'Collapsed Lung', '−2 MOVE (min 1). Base Death Save Penalty +1.', 'Paramedic DV15', 'Surgery DV15'],
                            ['5', 'Broken Ribs', 'Each Turn you move over 4 m on foot, take the 5 Bonus Damage again.', 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13'],
                            ['6', 'Broken Arm', 'Arm unusable; drop what it held.', 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13'],
                            ['7', 'Foreign Object', 'Each Turn you move over 4 m on foot, take the 5 Bonus Damage again.', 'First Aid or Paramedic DV13', 'Quick Fix is permanent'],
                            ['8', 'Broken Leg', '−4 MOVE (min 1).', 'Paramedic DV13', 'Paramedic DV15 or Surgery DV13'],
                            ['9', 'Torn Muscle', '−2 to Melee Attacks.', 'First Aid or Paramedic DV13', 'Quick Fix is permanent'],
                            ['10', 'Spinal Injury', 'No Action next Turn (Move Action still allowed). Base Death Save Penalty +1.', 'Paramedic DV15', 'Surgery DV15'],
                            ['11', 'Crushed Fingers', '−4 to all Actions with that hand.', 'Paramedic DV13', 'Surgery DV15'],
                            ['12', 'Dismembered Leg', 'Gone; −6 MOVE (min 1), can\'t dodge. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                        ],
                        num: [0],
                    },
                },
                { h3: 'Head' },
                {
                    table: {
                        head: ['2d6', 'Injury', 'Effect', 'Quick Fix', 'Treatment'],
                        rows: [
                            ['2', 'Lost Eye', 'Gone; −4 to Ranged Attacks and sight-based Perception. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                            ['3', 'Brain Injury', '−2 to all Actions. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                            ['4', 'Damaged Eye', '−2 to Ranged Attacks and sight-based Perception.', 'Paramedic DV15', 'Surgery DV13'],
                            ['5', 'Concussion', '−2 to all Actions.', 'First Aid or Paramedic DV13', 'Quick Fix is permanent'],
                            ['6', 'Broken Jaw', '−4 to all Actions involving speech.', 'Paramedic DV13', 'Paramedic or Surgery DV13'],
                            ['7', 'Foreign Object', 'Each Turn you move over 4 m on foot, take the 5 Bonus Damage again.', 'First Aid or Paramedic DV13', 'Quick Fix is permanent'],
                            ['8', 'Whiplash', 'Base Death Save Penalty +1.', 'Paramedic DV13', 'Paramedic or Surgery DV13'],
                            ['9', 'Cracked Skull', 'Aimed Shots to your head multiply damage through SP by 3, not 2. Base Death Save Penalty +1.', 'Paramedic DV15', 'Paramedic or Surgery DV15'],
                            ['10', 'Damaged Ear', 'Move over 4 m on foot and you lose your next Move Action. −2 to hearing Perception.', 'Paramedic DV13', 'Surgery DV13'],
                            ['11', 'Crushed Windpipe', 'Can\'t speak. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV15'],
                            ['12', 'Lost Ear', 'Gone; move over 4 m on foot and you lose your next Move Action. −4 to hearing Perception. Base Death Save Penalty +1.', '{ice|N/A}', 'Surgery DV17'],
                        ],
                        num: [0],
                    },
                },
                {
                    p: 'Every Critical Injury also deals 5 Bonus Damage straight to HP when suffered. Death Save penalties are listed as part of the Injury Effect. {pill|Mission Kit box set} rolls 1d6 on six of these per table instead; not in play.',
                    muted: true,
                },
                { h3: 'Who can do what' },
                {
                    table: {
                        head: ['Skill', 'Stabilize', 'Quick Fix', 'Treat', 'Who has it'],
                        rows: [
                            ['Cybertech', '{ice|no}', 'Cyber parts only', 'Cyber parts only', 'Anyone'],
                            ['First Aid', '{good|yes}', 'The most common injuries', '{ice|no}', 'Everyone (always at least +2)'],
                            ['Paramedic (x2)', '{good|yes}', 'Most injuries', 'All but the deadliest', 'Anyone, at double cost'],
                            ['Surgery', '—', '—', 'Even the deadliest', 'Medtechs only, through Medicine'],
                        ],
                    },
                },
            ],
        },
        {
            id: 'cyberware',
            title: 'Installing cyberware',
            source: 'Core Rulebook pp. 110–111, 226; reinstalling Core FAQ v1.3 p. 6; Cyberchairs DLC pp. 2–3; Interface RED vol. 3 pp. 93–94 (Going Metal)',
            blocks: [
                {
                    table: {
                        head: ['Typical installation', 'Where it\'s done', 'Surgery DV', 'Hospital charges to install'],
                        rows: [
                            ['Mall', 'Any mall or street-corner bio-mod shop. The only kind you may install on yourself.', '13', '100eb (Premium)'],
                            ['Clinic', 'A Medtech in a surgical clinic; most ripperdocs.', '15', '500eb (Expensive)'],
                            ['Hospital', 'Major surgery by a capable Medtech in a full hospital or the nearest equivalent.', '17', '1,000eb (V. Expensive)'],
                        ],
                        num: [2],
                    },
                },
                {
                    cards: [
                        {
                            title: 'Doing it yourself',
                            blocks: [
                                {
                                    list: [
                                        '`TECH + Surgery + 1d10` vs the DV above. Medtechs only.',
                                        '**4 hours.** Failure destroys the cyberware and wastes 2 hours.',
                                        'The patient takes Humanity Loss as normal (after character creation, roll the dice in brackets). Reinstalling something that was uninstalled costs it **again**, except Chipware and Quick Change Mount arms; reattaching a severed cyberlimb doesn\'t count (Core FAQ v1.3).',
                                        'Bought cyberware includes installation in its price; you do it yourself for privacy or for found cyberware.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Harvesting',
                            blocks: [
                                {
                                    p: 'Only a Medtech can remove cyberware from a corpse intact (except what comes out with an Action, like Chipware or Quick Change Mount limbs). Same DV as installing it, 4 hours; failure destroys it and wastes 2 hours. A machete takes a minute, but what comes out is destroyed and needs repairing with Cybertech before it\'s worth anything.',
                                },
                            ],
                        },
                        {
                            title: 'Not allowed',
                            tone: 'threat',
                            blocks: [
                                {
                                    list: [
                                        'Installing cyberware while suffering a Critical Injury related to it.',
                                        'Installing on yourself, unless it\'s Mall.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Replacing lost parts',
                            tone: 'note',
                            blocks: [
                                {
                                    p: 'A lost limb first needs its Critical Injury Treated. A cloned replacement or Medical-Grade cyberware is included in a hospital visit (50eb to buy separately): full function, no option slots, no Humanity Loss. Real cyberware is then paid for on top.',
                                },
                            ],
                        },
                        {
                            title: 'Chairs and borgs',
                            tone: 'note',
                            blocks: [
                                {
                                    list: [
                                        '{pill|DLC} **Cyberchairs**: a Critical Injury that lowers MOVE lowers the chair\'s MOVE instead; Quick Fix or Treat it on the chair with Cybertech. Options go into a Spider chair at cyberlimb prices.',
                                        '{pill|IR3} **Full Body Conversion**: moving a Biosystem into a new body is DV17 Surgery or Cybertech, 4 hours, retry freely; failure doesn\'t harm the occupant. In a completely new body, everything installed in it costs Humanity Loss, even what duplicates the old body. Old cyberware moved from a meat body without uninstalling and therapy first keeps its existing loss; otherwise it\'s a fresh install. You can take the average for the FBC body\'s loss.',
                                    ],
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Bodysculpting' },
                {
                    table: {
                        head: ['Type', 'Installation', 'Hospital cost', 'Humanity Loss', 'Surgery DV', 'Your materials'],
                        rows: [
                            ['Standard', 'Clinic', '500eb (Expensive)', 'None', '15', '100eb (Premium)'],
                            ['Exotic', 'Hospital', '1,000eb (V. Expensive)', '4d6', '17', '500eb (Expensive)'],
                        ],
                        num: [4],
                    },
                },
                { p: '4 hours. Failure destroys the materials and wastes 2 hours. Never on yourself.', muted: true },
            ],
        },
        {
            id: 'therapy',
            title: 'Therapy & Humanity',
            source: 'Core Rulebook pp. 109, 111, 229–232',
            blocks: [
                {
                    p: 'Humanity starts at **EMP × 10**. Whenever Humanity Loss changes its tens digit (50 → 46), your EMP drops to match (5 → 4). Cyberware is the main cause; trauma is the other.',
                },
                {
                    table: {
                        head: ['Therapy', 'Hospital cost', 'Effect', 'Medical Tech DV', 'Your materials'],
                        rows: [
                            ['Addiction', '1,000eb (V. Expensive)', 'Frees the patient of one addiction. For 1 year after, they automatically fail rolls against that drug\'s Secondary Effect.', '15', '500eb (Expensive)'],
                            ['Standard Humanity Loss', '500eb (Expensive)', 'Patient regains **2d6** Humanity.', '15', '100eb (Premium)'],
                            ['Extreme Humanity Loss', '1,000eb (V. Expensive)', 'Patient regains **4d6** Humanity.', '17', '500eb (Expensive)'],
                        ],
                        num: [3],
                    },
                },
                {
                    cards: [
                        {
                            title: 'How it works',
                            blocks: [
                                {
                                    list: [
                                        '**1 whole week**; doctor and patient do nothing else.',
                                        'At the end, roll `TECH + Medical Tech + 1d10` vs the DV.',
                                        'Failure: the week is wasted and the materials are lost.',
                                        'Materials come only from Biotechnica. Never on yourself.',
                                        'Hospital prices assume the patient doesn\'t stay overnight; beds are 100eb a night.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Maximum Humanity',
                            tone: 'threat',
                            blocks: [
                                {
                                    p: 'Therapy can\'t restore what installed cyberware takes: each piece lowers maximum Humanity by **2**, each piece of borgware by **4**. Cyberware with 0 Humanity Loss on installation doesn\'t count. Removing cyberware is the only way back.',
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Trauma (GM\'s call)' },
                { p: '{warn|Mission Kit} Updated by Humanity Loss **and Gain** from incidents and each month\'s living: [Humanity](/reference/general#humanity).' },
                {
                    table: {
                        head: ['Trauma', 'Example', 'Humanity Loss'],
                        rows: [
                            ['Traumatic physical incident', 'Torture', '1d6'],
                            ['Traumatic mental incident', 'Witnessing a horrific death or mutilation', '1d6'],
                            ['Long-term mental stress', 'Kidnapping, imprisonment, long-term abuse', '2d6'],
                            ['Long-term environmental stress', 'Starvation, a war zone, a long disaster, a month in constant danger', '2d6'],
                        ],
                        num: [2],
                    },
                },
                { h3: 'Cyberpsychosis' },
                {
                    table: {
                        head: ['EMP', 'State'],
                        rows: [
                            ['3 or more', 'No cyberpsychosis or dissociative disorder.'],
                            ['2', 'Borderline dissociative disorder. Roleplay it.'],
                            ['1', 'Dissociative disorder, borderline cyberpsychosis: at least 3 traits from the Hare Psychopathy checklist.'],
                            ['0', 'Cyberpsychosis: at least 5 traits.'],
                            ['0, negative Humanity', 'Extreme cyberpsychosis: the GM plays the character until Humanity is positive again.'],
                        ],
                    },
                },
                {
                    p: 'Medical-Grade replacements, cloned parts and Bodysculpting for therapeutic reasons (scar removal, cancer damage, gender affirmation) carry no Humanity cost.',
                    muted: true,
                },
            ],
        },
        {
            id: 'drugs',
            title: 'Street drugs',
            source: 'Core Rulebook pp. 227–229; Berserker, Prime Time, Sixgun and Timewarp Interface RED vol. 4 pp. 4–5 (Hornet\'s Pharmacy); Immunoblockers Edgerunners Mission Kit p. 30; Emerald City Interface RED vol. 2 p. 24; Piranha Smash Black Chrome+ pp. 4–5, Interface RED vol. 4 p. 12; Red and White Lace Solo of Fortune 2045 pp. 128–129',
            blocks: [
                {
                    p: 'Not something Pharmaceuticals can make, but a Medtech cleans up after them: Rapidetox purges them, Addiction therapy cures the habit. Dosed: Primary Effect at once. When it ends: `WILL + Resist Torture/Drugs + 1d10` vs the Secondary DV, or the Secondary Effect is permanent until therapy. More doses extend the Primary Effect by its full duration.',
                },
                { table: itemTable('drugs', { filter: (e) => e.category === 'Street drug', columns: ['Effect', 'Secondary', 'Lasts'], text: false }) },
                { p: 'Poisons, combat chemistry and drinks too: [every drug in the compendium](/compendium/drugs).', muted: true },
            ],
        },
        {
            id: 'money',
            title: 'Hospital prices, kit & hustle',
            source: 'Core Rulebook pp. 223–226, 351–354, 381, 383',
            blocks: [
                {
                    cards: [
                        {
                            title: 'A hospital visit costs',
                            blocks: [
                                {
                                    table: {
                                        head: ['Highest DV needed', 'Cost'],
                                        rows: [
                                            ['DV17+', '1,000eb'],
                                            ['DV15', '500eb'],
                                            ['DV13', '100eb'],
                                            ['DV10', '50eb'],
                                        ],
                                    },
                                },
                                { p: 'Only the highest-DV Stabilization or Treatment is charged; the rest is free. Up to 4 hours per Treatment. Beds 100eb a night.', muted: true },
                            ],
                        },
                        {
                            title: 'Kit',
                            blocks: [
                                {
                                    list: [
                                        '**[Medtech Bag](/compendium/gear/medtech-bag)** 100eb (Premium): the full toolkit.',
                                        '**[Medscanner](/compendium/gear/medscanner)** 1,000eb (V. Expensive): +2 First Aid and Paramedic, doesn\'t stack.',
                                        '**[Airhypo](/compendium/gear/airhypo)** 50eb (Costly): doses as an Action.',
                                        '**[Cryopump](/compendium/gear/cryopump) / [Cryotank](/compendium/gear/cryotank)** 5,000eb (Luxury) each.',
                                    ],
                                },
                            ],
                        },
                        {
                            title: 'Trauma Team',
                            blocks: [
                                {
                                    p: 'Silver 500eb/month: Surgery Treatments billed at hospital rates (or Paramedic only, then dropped at a hospital). Executive 1,000eb/month: Surgery included. Arrives in `1d6` Rounds.',
                                },
                            ],
                        },
                    ],
                },
                { h3: 'Medtech Hustle' },
                { p: 'With seven free days, roll `1d6` for what you earned that week.' },
                {
                    table: {
                        head: ['d6', 'Work', 'Medicine 1–4', 'Medicine 5–7', 'Medicine 8–10'],
                        rows: [
                            ['1', 'Patched someone up after a firefight.', '100eb', '200eb', '500eb'],
                            ['2', 'Sold cyberware from a "failed" medical case.', '200eb', '300eb', '600eb'],
                            ['3', 'Backup work for an overloaded Trauma Team.', '100eb', '200eb', '500eb'],
                            ['4', 'Free clinic work for locals.', '0eb', '100eb', '300eb'],
                            ['5', 'Major procedure for a well-heeled client.', '200eb', '300eb', '600eb'],
                            ['6', 'Designed and delivered medicines or street drugs to a client.', '100eb', '200eb', '500eb'],
                        ],
                        num: [2, 3, 4],
                    },
                },
            ],
        },
        {
            id: 'lifepath',
            title: 'Medtech lifepath',
            source: 'Core Rulebook pp. 60–61; Workspaces p. 59',
            blocks: [
                {
                    p: '**What kind of Medtech** (`1d10`, or choose with the GM): 1 Surgeon · 2 General Practitioner · 3 Trauma Medic · 4 Psychiatrist · 5 Cyberpsycho Therapist · 6 Ripperdoc · 7 Cryosystems Operator · 8 Pharmacist · 9 Bodysculptor · 10 Forensic Pathologist.',
                },
                { p: 'Then roll `1d6` on each, or choose. Partner(s): decide first whether you have any or work alone.' },
                {
                    table: {
                        head: ['Question', '1', '2', '3', '4', '5', '6'],
                        rows: [
                            ['Partner(s)', 'A Trauma Team group', 'Old friend', 'Possible romantic partner too', 'Family member', 'Secret partner with mob/gang connections', 'Secret partner with Corporate connections'],
                            ['Workspace', 'Sterilized every morning like clockwork', 'Not state-of-the-art any more, but comfortable', 'Your cryo gear also chills the drinks', 'Everything single-use, stored compacted until needed', 'Not as clean as your patients hoped', 'Meticulously organized, sharpened and sterilized'],
                            ['Main clients', 'Local Fixers who send you clients', 'Local gangers who protect your area or home in exchange for medical help', 'Corporate Execs: "black project" medical work', 'Local Solos and combat types', 'Local Nomads and Fixers bringing wounded clients', 'Trauma Team paramedical work'],
                            ['Where you get supplies', 'Scavenging medical stashes in abandoned City Zones', 'Stripping parts from bodies after firefights', 'A local Fixer, in exchange for medical work', 'Corporate Execs or Trauma Team, for your services', 'A backdoor into Corporate or hospital warehouses', 'Night Markets, whenever you can'],
                        ],
                    },
                },
                {
                    p: 'Core has no "who\'s gunning for you" table for Medtechs. A Workspace is wherever you set up to work, not property you own, and **never counts as Housing** by itself; sleeping in one that isn\'t part of your paid Housing counts as sleeping in a vehicle for a good night\'s sleep. [Housing](/reference/living)',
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
                            ['1', '7', '5', '6', '7', '5', '3', '8', '5', '5', '7'],
                            ['2', '6', '7', '7', '7', '4', '4', '6', '7', '7', '7'],
                            ['3', '6', '5', '5', '8', '5', '3', '8', '5', '7', '8'],
                            ['4', '8', '7', '6', '8', '3', '5', '6', '6', '5', '7'],
                            ['5', '6', '7', '5', '7', '5', '5', '8', '7', '6', '8'],
                            ['6', '8', '5', '5', '8', '5', '5', '6', '6', '5', '6'],
                            ['7', '8', '6', '5', '8', '5', '4', '8', '5', '7', '7'],
                            ['8', '6', '5', '7', '7', '3', '5', '8', '5', '5', '8'],
                            ['9', '6', '6', '7', '7', '5', '4', '6', '6', '5', '6'],
                            ['10', '8', '7', '6', '6', '3', '4', '8', '7', '6', '7'],
                        ],
                        num: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
                    },
                },
                {
                    table: {
                        head: ['Package', 'What you get'],
                        rows: [
                            ['Skills', 'Athletics 2, Brawling 2, Concentration 2, Conversation 6, Education 6, Evasion 6, First Aid 2, Human Perception 6, Language (Streetslang) 2, Local Expert (your home) 2, Perception 2, Persuasion 2, Stealth 2, Basic Tech 6, Cybertech 4, Deduction 6, Paramedic (x2) 6, Resist Torture/Drugs 4, Science (choose 1) 6, Shoulder Arms 6. Plus 4 Levels in your Cultural Origin language. Surgery and Medical Tech come from [Medicine](#medicine).'],
                            ['Weapons and armour', '[Shotgun](/compendium/weapons/shotgun) or [Assault Rifle](/compendium/weapons/assault-rifle); 100 [Basic](/compendium/ammo/basic-ammunition) Shotgun Shells or 100 Basic Rifle rounds; 10 [Incendiary](/compendium/ammo/incendiary-ammunition) Shotgun Shells or 10 Incendiary Rifle rounds; [Smoke Grenade](/compendium/ammo/smoke-grenade) ×2; [Light Armorjack](/compendium/armor/light-armorjack) body and head (SP11); [Bulletproof Shield](/compendium/armor/bulletproof-shield).'],
                            ['Cyberware', '[Biomonitor](/compendium/cyberware/biomonitor), [Cybereye](/compendium/cyberware/cybereye) with [TeleOptics](/compendium/cyberware/teleoptics), [Nasal Filters](/compendium/cyberware/nasal-filters) or [Toxin Binders](/compendium/cyberware/toxin-binders). **12 Humanity Loss (−2 EMP)**.'],
                            ['Money', '500eb to spend on other items or keep.'],
                        ],
                    },
                },
                {
                    p: 'Edgerunners take the same 20 Skills but spread **86 points** over them: each between 2 and 6, x2 Skills costing double. Gear and fashion: [Starting outfits](/reference/gear#outfit). {warn|Mission Kit} In the 2070s a Neuroport is also free at character creation ([above](#missionkit)).',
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
                        '[Wound States and Death Saves](/reference/general#wounds)',
                        '[Healing](/reference/general#healing)',
                        '[Melee](/reference/general#melee): the Airhypo attack on an unwilling target.',
                        '[Skill checks](/reference/general#skills): DVs, complementary skills, trying again.',
                        '[Tech](/reference/tech#repair): repairing cyberware and medical machinery.',
                        '{pill|IR5} [Maintenance](/reference/general#maintenance): gear from your Role Ability (cryopumps, cryotanks) never needs maintaining.',
                        '{pill|IR5} [Investigations](/reference/general#investigation): Autopsy clues use Paramedic or Surgery: 4d6 clue damage; failure deals 3d6 Focus Damage, and a Fumble damages the body (−4 to further Evidence Checks on it).',
                    ],
                },
            ],
            source: 'Interface RED vol. 5 pp. 6, 65',
        },
    ],
    sources: [
        'Cyberpunk RED Core Rulebook, p. 34 (Medtech role), pp. 59–61 (Medtech lifepath, Workspaces)',
        'Core Rulebook, pp. 73–75, 86, 98, 117 (Streetrat and Edgerunner templates)',
        'Core Rulebook, pp. 109–111 (cyberware installation, Humanity)',
        'Core Rulebook, pp. 140–142, 149–150 (healing Skills, Medicine)',
        'Core Rulebook, pp. 219–232 (Trauma Team: wounds, Critical Injuries, stabilization, hospitals, cyberware surgery, Bodysculpting, street drugs, therapy, cyberpsychosis)',
        'Core Rulebook, pp. 351–354, 381–383 (medical gear, hustle)',
        'Cyberpunk RED Core Rulebook FAQ v1.3, pp. 2, 6 (starting Rank, reinstalling cyberware)',
        'Interface RED vol. 2 p. 24 (Emerald City); vol. 3 pp. 93–94 (Going Metal); vol. 4 pp. 4–6 (Hornet\'s Pharmacy), p. 12 (Piranha Smash); vol. 5 pp. 6, 65 (Breaking Your Stuff, Did Someone Say Murder?: Clue Examples)',
        'Solo of Fortune 2045 pp. 128–129 (Red Lace, White Lace); Black Chrome+ DLC pp. 4–5 (Piranha Smash)',
        'Cyberchairs DLC pp. 2–3',
        'Edgerunners Mission Kit pp. 13–14 (box-set wound notes), 25–30 (2070s, Humanity Loss and Gain, Immunoblockers), 35 (Neuroport)',
    ],
};
