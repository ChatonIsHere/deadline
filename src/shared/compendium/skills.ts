import type { Skill, Source } from './types';

// The Skill list. Descriptions in our own words. Each Skill is listed in the Core Rulebook twice: in the
// character-creation list (pp. 82–85) and again with what each Skill Base means (pp. 131–142). The Mission
// Kit's Rule Book reprints most of them (pp. 2–3) with the same STATs and adds none; no later book adds one
// (Interface RED vol. 4's new Martial Arts forms are forms of Martial Arts, under Martial Arts).

const core = (list: string, detail: string): Source[] => [
    { book: 'core', page: list },
    { book: 'core', page: detail },
];

type Group = 'Awareness' | 'Body' | 'Control' | 'Education' | 'Fighting' | 'Performance' | 'Ranged weapons' | 'Social' | 'Technique';

function skill(id: string, name: string, category: Group, stat: string, text: string, sources: Source[], opts: { x2?: boolean; basic?: boolean; aka?: string[] } = {}): Skill {
    return {
        kind: 'skills',
        id,
        name,
        category,
        stat,
        ...(opts.x2 ? { x2: true } : {}),
        ...(opts.basic ? { basic: true } : {}),
        text,
        sources,
        ...(opts.aka ? { aka: opts.aka } : {}),
    };
}

/** The Mission Kit Rule Book's reprint (box-set terms: no ×2 costs, Local Expert is Night City), by id */
const MK_PAGE: Record<string, string> = Object.fromEntries([
    ...['accounting', 'acting', 'athletics', 'autofire', 'brawling', 'bribery', 'bureaucracy', 'business', 'composition', 'conceal-reveal-object', 'concentration', 'conversation', 'criminology', 'cryptography', 'cybertech', 'dance', 'deduction', 'drive-land-vehicle', 'education', 'electronics-security-tech', 'endurance', 'evasion'].map((id) => [id, '2']),
    ...['first-aid', 'forgery', 'handgun', 'heavy-weapons', 'human-perception', 'interrogation', 'library-search', 'local-expert', 'melee-weapon', 'paramedic', 'perception', 'persuasion', 'photography-film', 'pick-lock', 'pick-pocket', 'play-instrument', 'resist-torture-drugs', 'shoulder-arms', 'stealth', 'streetwise', 'tactics', 'tracking', 'trading', 'wardrobe-style'].map((id) => [id, '3']),
]);

const withReprints = (s: Skill): Skill => (MK_PAGE[s.id] ? { ...s, sources: [...s.sources, { book: 'mk', page: MK_PAGE[s.id] }] } : s);

export const SKILLS: Skill[] = [
    // ── Awareness ──
    skill('concentration', 'Concentration', 'Awareness', 'WILL', 'Focus, memory, keeping your head under fire. Resists Suppressive Fire.', core('82', '131'), { basic: true }),
    skill('conceal-reveal-object', 'Conceal/Reveal Object', 'Awareness', 'INT', 'Hiding objects (weapons under clothes) and finding hidden ones.', core('82', '131')),
    skill('lip-reading', 'Lip Reading', 'Awareness', 'INT', 'Reading what someone says from their lips.', core('82', '131')),
    skill('perception', 'Perception', 'Awareness', 'INT', 'Spotting clues, traps and people using Stealth (not hidden objects).', core('82', '131'), { basic: true }),
    skill('tracking', 'Tracking', 'Awareness', 'INT', 'Following a trail.', core('82', '131')),

    // ── Body ──
    skill('athletics', 'Athletics', 'Body', 'DEX', 'Jumping, climbing, swimming, lifting, throwing: also thrown weapons and grenades.', core('82', '131'), { basic: true }),
    skill('contortionist', 'Contortionist', 'Body', 'DEX', 'Slipping cuffs and bindings, squeezing into tight spaces.', core('82', '131')),
    skill('dance', 'Dance', 'Body', 'DEX', 'Dancing at a professional level.', core('82', '132')),
    skill('endurance', 'Endurance', 'Body', 'WILL', 'Harsh conditions and hardship; going without food, sleep or water.', core('82', '132')),
    skill('resist-torture-drugs', 'Resist Torture/Drugs', 'Body', 'WILL', 'Resisting interrogation, torture, drugs and poisons.', core('82', '132')),
    skill('stealth', 'Stealth', 'Body', 'DEX', 'Moving quietly, hiding, doing things discreetly. Opposed by Perception.', core('82', '132'), { basic: true }),

    // ── Control ──
    skill('drive-land-vehicle', 'Drive Land Vehicle', 'Control', 'REF', 'Cars and bikes.', core('82', '132')),
    skill('pilot-air-vehicle', 'Pilot Air Vehicle', 'Control', 'REF', 'AVs, helicopters, gyrocopters.', core('82', '132'), { x2: true }),
    skill('pilot-sea-vehicle', 'Pilot Sea Vehicle', 'Control', 'REF', 'Boats.', core('82', '132')),
    skill('riding', 'Riding', 'Control', 'REF', 'Riding an animal trained for it.', core('82', '133')),

    // ── Education ──
    skill('accounting', 'Accounting', 'Education', 'INT', 'Books, budgets, false books and spotting them.', core('82', '133')),
    skill('animal-handling', 'Animal Handling', 'Education', 'INT', 'Handling, training and caring for animals.', core('82', '133')),
    skill('bureaucracy', 'Bureaucracy', 'Education', 'INT', 'Working a bureaucracy: who to talk to, getting information out of it.', core('82', '133')),
    skill('business', 'Business', 'Education', 'INT', 'Business practice, supply and demand, management, sales.', core('82', '134')),
    skill('composition', 'Composition', 'Education', 'INT', 'Writing songs, articles or stories professionally.', core('82', '134')),
    skill('criminology', 'Criminology', 'Education', 'INT', 'Fingerprints, ballistics, evidence, police records.', core('82', '134')),
    skill('cryptography', 'Cryptography', 'Education', 'INT', 'Encrypting and decoding messages.', core('83', '134')),
    skill('deduction', 'Deduction', 'Education', 'INT', 'Leaping from clues to a non-obvious conclusion or diagnosis.', core('83', '134')),
    skill('education', 'Education', 'Education', 'INT', 'General schooling: reading, writing, maths, history.', core('83', '135'), { basic: true }),
    skill('gamble', 'Gamble', 'Education', 'INT', 'Figuring odds and winning games of chance.', core('83', '135')),
    skill('language', 'Language', 'Education', 'INT', 'Speaking a language, each one a separate Skill. Everyone has Streetslang 2+, plus 4 in a cultural language.', core('83', '135'), { basic: true }),
    skill('library-search', 'Library Search', 'Education', 'INT', 'Databases, Data Pools, libraries.', core('83', '135')),
    skill('local-expert', 'Local Expert', 'Education', 'INT', 'One neighbourhood: its places, factions and agendas. Everyone has their home at 2+.', core('83', '135'), { basic: true }),
    skill('science', 'Science', 'Education', 'INT', 'A field of science: experiments, papers, hypotheses.', core('83', '135')),
    skill('tactics', 'Tactics', 'Education', 'INT', 'Directing a large-scale battle and predicting the enemy.', core('83', '136')),
    skill('wilderness-survival', 'Wilderness Survival', 'Education', 'INT', 'Living comfortably in the wild.', core('83', '136')),

    // ── Fighting ──
    skill('brawling', 'Brawling', 'Fighting', 'DEX', 'Unarmed fighting; starting and resisting grapples.', core('83', '136'), { basic: true }),
    skill('evasion', 'Evasion', 'Fighting', 'DEX', 'Dodging melee; with REF 8+ also dodging ranged attacks and explosions.', core('83', '137'), { basic: true }),
    skill(
        'martial-arts',
        'Martial Arts',
        'Fighting',
        'DEX',
        'Fighting in a form, each learned separately: Aikido, Judo, Karate, Taekwondo, and 23 more from Interface RED. See [Martial Arts](/compendium/martial-arts).',
        [...core('83', '137'), { book: 'ir4', page: '74' }],
        { x2: true },
    ),
    skill('melee-weapon', 'Melee Weapon', 'Fighting', 'DEX', 'Knives, clubs, swords, anything you swing or stab with.', core('83', '137')),

    // ── Performance ──
    skill('acting', 'Acting', 'Performance', 'COOL', 'Playing a role, disguise, faking emotions and moods.', core('83', '137')),
    skill('play-instrument', 'Play Instrument', 'Performance', 'TECH', 'Playing an instrument (or singing) professionally.', core('83', '137')),

    // ── Ranged weapons ──
    skill('archery', 'Archery', 'Ranged weapons', 'REF', 'Bows and crossbows.', core('83', '137')),
    skill('autofire', 'Autofire', 'Ranged weapons', 'REF', 'Autofire and Suppressive Fire with SMGs and assault rifles.', core('83', '138'), { x2: true }),
    skill('handgun', 'Handgun', 'Ranged weapons', 'REF', 'Pistols, and SMGs on single shot.', core('84', '138')),
    skill('heavy-weapons', 'Heavy Weapons', 'Ranged weapons', 'REF', 'Grenade and rocket launchers, railguns.', core('84', '138'), { x2: true }),
    skill('shoulder-arms', 'Shoulder Arms', 'Ranged weapons', 'REF', 'Rifles, shotguns, sniper rifles.', core('84', '138')),

    // ── Social ──
    skill('bribery', 'Bribery', 'Social', 'COOL', 'Knowing when to bribe, how to approach, and how much to offer.', core('84', '138')),
    skill('conversation', 'Conversation', 'Social', 'EMP', 'Getting information out of someone through careful talk, without them noticing.', core('84', '138'), { basic: true }),
    skill('human-perception', 'Human Perception', 'Social', 'EMP', 'Reading faces and body language: emotional state, lies, deception. At Base 18 you can tell roughly what they\'re hiding.', core('84', '139'), { basic: true }),
    skill('interrogation', 'Interrogation', 'Social', 'COOL', 'Forcibly extracting information. Resisted with Resist Torture/Drugs.', core('84', '139')),
    skill('persuasion', 'Persuasion', 'Social', 'COOL', 'Convincing, persuading, influencing; talking people into what you want. Works on one person or a crowd.', core('84', '139'), { basic: true }),
    skill('personal-grooming', 'Personal Grooming', 'Social', 'COOL', 'Grooming and styling to look your best; it helps with seduction and persuasion.', core('84', '139')),
    skill('streetwise', 'Streetwise', 'Social', 'COOL', 'Finding contraband and illegal goods, dealing with criminals, staying out of trouble in bad areas.', core('84', '139')),
    skill('trading', 'Trading', 'Social', 'COOL', 'Striking a good bargain with a merchant or customer.', core('84', '139')),
    skill('wardrobe-style', 'Wardrobe & Style', 'Social', 'COOL', 'The right clothes for the moment; looking cool even in a spacesuit.', core('84', '139')),

    // ── Technique ──
    skill('air-vehicle-tech', 'Air Vehicle Tech', 'Technique', 'TECH', 'Repairing air vehicles.', core('84', '140')),
    skill('basic-tech', 'Basic Tech', 'Technique', 'TECH', 'Simple electronic and mechanical devices; anything no other Tech skill covers.', core('84', '140')),
    skill('cybertech', 'Cybertech', 'Technique', 'TECH', 'Cyberware: repairs, and Quick Fixes / Treatments to cyber body parts.', core('84', '140')),
    skill('demolitions', 'Demolitions', 'Technique', 'TECH', 'Setting and defusing explosives.', core('84', '140'), { x2: true }),
    skill('electronics-security-tech', 'Electronics/Security Tech', 'Technique', 'TECH', 'Computers, cyberdecks, security systems, bugs, tripwires.', core('84', '141'), { x2: true }),
    skill('first-aid', 'First Aid', 'Technique', 'TECH', 'Stabilizing and Quick Fixing common Critical Injuries.', core('84', '141'), { basic: true }),
    skill('forgery', 'Forgery', 'Technique', 'TECH', 'Making and spotting false documents and IDs.', core('84', '141')),
    skill('land-vehicle-tech', 'Land Vehicle Tech', 'Technique', 'TECH', 'Repairing land vehicles.', core('84', '141')),
    skill('paint-draw-sculpt', 'Paint/Draw/Sculpt', 'Technique', 'TECH', 'Professional art.', core('84', '141')),
    skill('paramedic', 'Paramedic', 'Technique', 'TECH', 'Stabilizing; Quick Fixing and Treating all Critical Injuries that don\'t need Surgery.', core('85', '141'), { x2: true }),
    skill('photography-film', 'Photography/Film', 'Technique', 'TECH', 'Photos, video, braindance.', core('85', '141')),
    skill('pick-lock', 'Pick Lock', 'Technique', 'TECH', 'Non-electronic locks.', core('85', '142')),
    skill('pick-pocket', 'Pick Pocket', 'Technique', 'TECH', 'Lifting items from people; shoplifting.', core('85', '142')),
    skill('sea-vehicle-tech', 'Sea Vehicle Tech', 'Technique', 'TECH', 'Repairing sea vehicles.', core('85', '142')),
    skill('weaponstech', 'Weaponstech', 'Technique', 'TECH', 'Repairing and maintaining weapons.', core('85', '142')),
].map(withReprints);
