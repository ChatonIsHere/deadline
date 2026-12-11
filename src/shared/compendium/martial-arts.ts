import type { BookId } from './books';
import type { MartialArt, Source } from './types';

// Martial Arts forms and their special moves. Descriptions in our own words.
//
// Every form rolls its moves `DEX + Martial Arts (that form) + 1d10` vs the move's DV or the target's
// `DEX + Evasion + 1d10`, needs at least 1 point in that form, and can't make Aimed Shots unless the move says
// so. A move is usable once per your Turn unless it says **Any time.** The Core Rulebook's Shared Special Move
// (Recovery) is open to every form, the Interface RED ones too (IR4 p. 75), so it lives on its own entry,
// All forms, with the general rules.

const src = (book: BookId, page: string): Source => ({ book, page });
const core = (page: string) => src('core', page);
const ir4 = (page: string) => src('ir4', page);

type Move = MartialArt['moves'][number];
const move = (name: string, needs: string, roll: string, effect: string): Move => ({ name, needs, roll, effect });

function form(id: string, name: string, category: 'Core' | 'Interface RED', text: string, moves: Move[], sources: Source[], opts: { aka?: string[] } = {}): MartialArt {
    return { kind: 'martial-arts', id, name, category, text, moves, sources, ...(opts.aka ? { aka: opts.aka } : {}) };
}

export const MARTIAL_ARTS: MartialArt[] = [
    // ── Core Rulebook ──
    form(
        'all-forms',
        'All forms',
        'Core',
        'Martial Arts is a ×2 DEX Skill, and each form is a **separate Skill** (Karate 4 and Aikido 3 aren\'t Martial Arts 7); you need at least 1 point in a form to use it. A Martial Arts Attack is ROF 2, `DEX + that form + 1d10` vs `DEX + Evasion + 1d10`, does damage by BODY (4 or under 1d6, 5–6 2d6, 7–10 3d6, 11+ 4d6) and ignores half the target\'s SP (round up). Special moves roll the same way against a DV or Evasion, no Aimed Shots unless the move says so. Every form also has the shared move below.',
        [move('Recovery', 'Using Get Up', 'DV13', 'That Get Up costs no Action.')],
        [core('178–179'), ir4('74–75')],
        { aka: ['Shared Special Moves', 'Martial Arts'] },
    ),
    form(
        'aikido',
        'Aikido',
        'Core',
        'A soft form of sweeping hand and body work: locks and disarms that turn an attacker\'s force back on them.',
        [
            move('Disarming Combination', 'Hit the same target with Brawling and Martial Arts this Turn', 'DV15', 'One object in their hands is now yours or on the floor. Once per Turn.'),
            move('Iron Grip', 'Grappling a target not already under Iron Grip; an Action', 'DV15', 'Their escape attempts at −2 more; no ranged attacks until the grapple ends.'),
        ],
        [core('179')],
    ),
    form(
        'karate',
        'Karate',
        'Core',
        'A hard form of strikes and blows meant to break bones and armour.',
        [
            move('Armor Breaking Combination', 'Hit the same target with a Melee Weapon and Martial Arts this Turn', 'DV15', 'All their worn armour ablated by 2 more.'),
            move('Bone Breaking Strike', 'WILL 8+; replaces your 2 attacks', 'vs Evasion', 'Hit: damage plus **Broken Ribs**. At −8 aimed at the head: **Cracked Skull** instead. None if they already have it.'),
        ],
        [core('179')],
    ),
    form(
        'judo',
        'Judo',
        'Core',
        'A soft form of grabs, throws and escapes.',
        [
            move('Counter Throw', 'Dodged every melee attack at you since your last Turn; an Action', 'DV15', 'Throw one of those attackers in reach, no grapple needed, can\'t be avoided.'),
            move('Grab Escape', 'Hit someone grappling you with 2 melee attacks this Turn', 'DV15', 'You\'re free, and they suffer **Broken Arm** (your pick).'),
        ],
        [core('179')],
    ),
    form(
        'taekwondo',
        'Taekwondo',
        'Core',
        'A hard form of high kicks and precise strikes to pressure points, punching through a guard to do lasting harm.',
        [
            move('Pressure Point Strike', 'WILL 8+; replaces your 2 attacks', 'vs Evasion', 'Hit: damage plus **Spinal Injury**. At −8 aimed at the head: **Brain Injury** instead. None if they already have it.'),
            move('Flying Kick', 'MOVE 8+, already moved 4 m this Turn; uses the rest of your move', 'vs Evasion', 'Leap up to 4 m in a line. Hit: Martial Arts damage, target Prone and knocked off any bike or open vehicle.'),
        ],
        [core('180')],
    ),

    // ── Interface RED vol. 4: Cyberfists of Fury ──
    form(
        'arasaka-te',
        'Arasaka-te',
        'Interface RED',
        'Arasaka\'s pre-4th-Corporate-War style: easy to teach, franchised in strip-mall dojos.',
        [
            move('Counter Strike', 'Your Turn; took damage from a Brawling, Martial Arts or Melee Weapon attack since your last Turn', 'DV15', 'Rest of your Turn: Martial Arts or melee Aimed Shots at whoever did it are −5 instead of −8.'),
            move('Escape Hold', 'Your Turn; you\'re the defender in a grapple', 'DV15', 'You\'re free.'),
        ],
        [ir4('76')],
    ),
    form(
        'arnis',
        'Arnis',
        'Interface RED',
        'Filipino, weapon-focused.',
        [
            move('Coordinated Combination', 'Hit the same target twice this Turn with Martial Arts (Arnis), Light/Medium melee weapons or melee cyberweapons', 'DV15', 'They suffer **Torn Muscle**, without its bonus damage.'),
            move('Disarming Technique', 'Your Turn; holding a melee weapon; dodged at least one and every melee weapon attack since your last Turn', 'DV15', 'One melee weapon held by someone in reach who attacked you with one is now in your hands or on the floor.'),
        ],
        [ir4('76')],
    ),
    form(
        'boxing',
        'Boxing',
        'Interface RED',
        'Punches and parries.',
        [
            move('Knockout Punch', 'BODY 8+; replaces your 2 attacks', 'vs Evasion at −5', 'Hits the head like an Aimed Shot: damage plus **Broken Jaw** (no second one if they have it).'),
            move('Punch Combination', 'Hit the same target with 2 Brawling attacks this Turn', 'DV15', 'One more Brawling attack on them.'),
        ],
        [ir4('76–77')],
    ),
    form(
        'capoeira',
        'Capoeira',
        'Interface RED',
        'Brazilian, dance-like and fluid.',
        [
            move('Rhythmic Recovery', 'Missed with a Capoeira attack this Turn', 'DV15', 'One Brawling attack on a target in reach.'),
            move('Slash Dance', 'This Turn you crit with a Light/Medium melee weapon or melee cyberweapon, or spent 4+ LUCK on an attack with one (or on Rhythmic Recovery)', 'DV15', 'One Capoeira attack on a target in reach.'),
        ],
        [ir4('77')],
    ),
    form(
        'choy-li-fut',
        'Choy Li Fut',
        'Interface RED',
        'Chinese, fast sweeping attacks, good against groups.',
        [
            move('Shaolin Step', 'MOVE 6+; your Turn; dodged at least one and every attack since your last Turn; not Run yet', 'DV15', 'Run without spending your Action (once this Turn).'),
            move('Sweeping Fist', 'MOVE 6+; hit the same target with 2 Choy Li Fut attacks this Turn', 'DV15', 'One Brawling attack on someone in reach you haven\'t hit this Turn.'),
        ],
        [ir4('77')],
    ),
    form(
        'drunken-fist',
        'Drunken Fist',
        'Interface RED',
        'Chinese, imitates a drunk.',
        [
            move('Environmental Improvisation', 'LUCK STAT 4+', 'DV13', 'Pick a painful object or surface in reach: this Turn your Brawling near it ignores half armour; the GM may raise its damage, up to 4d6.'),
            move('Lucky Stumble', '**Any time.** LUCK STAT 4+; attacked by something you\'re unaware of (even unconscious)', 'DV15', 'Dodge it as if you could dodge bullets. First success each session: regain 2 spent LUCK.'),
        ],
        [ir4('77–78')],
    ),
    form(
        'gun-fu',
        'Gun Fu',
        'Interface RED',
        'Hand-to-hand plus combat handgunnery. Woo Technique is also called the Blackhand, Wick or Gibbs Technique.',
        [
            move('Combat Reload', 'Hit with a Gun Fu attack; not Reloaded this Turn', 'DV15', 'Reload the weapon in your hand without an Action.'),
            move(
                'Woo Technique',
                'Handgun 4+ or Combat Awareness 1+; your Turn; holding a one-handed ROF 2 Handgun weapon doing 1d6+',
                'DV15',
                'Until end of Turn: Gun Fu attacks reach **25 m** but stay melee (half armour; anyone can dodge); use the gun\'s damage if higher; your Gun Fu Skill counts as no higher than Handgun; each attack spends ammo and adds its effects (none left: it fails); no other weapon features apply.',
            ),
        ],
        [ir4('78')],
    ),
    form(
        'jujutsu',
        'Jujutsu',
        'Interface RED',
        'Japanese, turns the opponent\'s force against them.',
        [
            move('Aiki', 'Hit with a non-Gun Fu Martial Arts attack, about to deal damage', 'DV15', 'Rest of Turn, use **their** BODY for your Brawling and Martial Arts damage against them.'),
            move('Throwing Technique', 'WILL 6+; hit the same target with 2 Jujutsu attacks this Turn', 'DV15', 'Throw someone in reach you attacked this Turn, no grapple needed; you may use their BODY for the damage.'),
        ],
        [ir4('78')],
    ),
    form(
        'kendo',
        'Kendo',
        'Interface RED',
        'The Japanese way of the sword.',
        [
            move(
                'Cut the Bullet',
                '**Any time.** WILL 8+, Melee Weapon 6+; aware of the attacker; holding a melee weapon (drawing an easy one counts, stowing it after is free); targeted by a single shot or thrown weapon, or inside a ranged explosive\'s intended area',
                'vs their Attack Check',
                'Win: the attack is negated. Lose: it hits you, and an explosive centres on you. Not a dodge; not vs non-physical attacks.',
            ),
            move('Ki Ken Tai no Ichi', 'In combat; an Action', 'DV15', 'Your first melee Aimed Shot next Turn is at −2 instead of −8.'),
        ],
        [ir4('79')],
    ),
    form(
        'krav-maga',
        'Krav Maga',
        'Interface RED',
        'Israeli: Aikido, Boxing, Judo, Karate and Wrestling combined for real self-defence.',
        [
            move('Contact Combat', 'This Turn you crit with an Aikido, Boxing, Judo, Karate, Krav Maga or Wrestling attack or move', 'DV15', 'One Brawling attack on someone you crit this Turn.'),
            move('Punishing Blow', 'Dodged at least one melee attack and every attack since your last Turn', 'DV15', 'One Brawling attack on someone who attacked you in melee since your last Turn.'),
        ],
        [ir4('79')],
    ),
    form(
        'kung-fu',
        'Kung Fu',
        'Interface RED',
        'The original Chinese art.',
        [
            move(
                'Five Forms',
                'Kung Fu 4+; replaces your 2 attacks',
                'vs Evasion',
                'Pick two animals. Hit: damage plus the first; your next melee hit on a later Turn this combat gets the second. **Crane** Damaged Eye (no bonus damage). **Dragon** +1 to your next attack on them. **Leopard** +2 MOVE this Turn. **Snake** regain 1 LUCK. **Tiger** their worn armour ablated 1 more.',
            ),
            move('Superior Stance', 'Your Turn; hit with a Martial Arts attack this Turn', 'DV17', 'Move to the top of the Initiative Queue.'),
        ],
        [ir4('79–80')],
    ),
    form(
        'kyudo',
        'Kyudo',
        'Interface RED',
        'Japanese archery, now with hand-to-hand moves for archers. Taking a Kyudo stance counts as an aggressive act, like drawing a gun.',
        [
            move(
                'Hassetsu',
                'Not Prone or grappled; holding an Archery weapon (drawing counts); an Action',
                'DV15',
                'Kyudo stance: your first ROF 1 Archery attack each Turn does **+2d6**. Ends if you move over 6 m in a Turn, take melee damage, are grappled, go Prone, lose your last bow, or combat ends. Riding (not driving) is fine.',
            ),
            move('Zaiteki', 'Hit with an Archery Aimed Shot this Turn', 'DV15', 'Regain up to 2 spent LUCK.'),
        ],
        [ir4('80')],
    ),
    form(
        'militech-commando-training',
        'Militech Commando Training',
        'Interface RED',
        'Militech\'s combat-knife system.',
        [
            move('Combat Knife Training', '**Any time.** Your first attack this Turn is with a Light or Medium melee weapon', 'DV15', 'That weapon does **4d6** but is ROF 1 until end of Turn.'),
            move('Commando Disarm', '**Any time.** Two hands free; target in reach holding a weapon; an Action', 'vs their `DEX + Brawling + 1d10`', 'Take one of their weapons, then attack them with it as if you hadn\'t used your Action.'),
        ],
        [ir4('80')],
        { aka: ['Militech Commando'] },
    ),
    form(
        'muay-thai',
        'Muay Thai',
        'Interface RED',
        'Thai striking with heavy conditioning (and often cyberware).',
        [
            move('Conditioned Ferocity', 'Your Turn; damaged someone with a Martial Arts attack since the start of your last Turn', 'DV15', 'Until end of Turn: Brawling +1d6 damage (max 4d6) and +1 to hit.'),
            move('Conditioned Power', 'Your Turn; damaged someone with a Brawling attack since the start of your last Turn', 'DV15', 'Your next Martial Arts attack this Turn does +1d6.'),
        ],
        [ir4('80–81')],
    ),
    form(
        'multiarm-melee',
        'Multiarm Melee',
        'Interface RED',
        'From Alaska\'s Yukon Valley, made for fighting Biotechnica\'s augmented bears.',
        [
            move(
                'Armed & Dangerous',
                'Once per Brawling attack, before rolling; your Turn; you have more arms than the target',
                'DV15 (DV17 after the first this Turn)',
                'Pick one: roll the d10 twice and keep the better; Aimed Shot at −5 instead of −8; a Solo reassigns Combat Awareness without an Action.',
            ),
            move('Smack Together', 'BODY 6+; attacker in 2+ grapples; an Action', 'DV15', 'Your BODY straight to the HP of everyone you\'re grappling.'),
        ],
        [ir4('81')],
    ),
    form(
        'panzerfaust',
        'PanzerFaust',
        'Interface RED',
        'By full borgs, for full borgs.',
        [
            move('Borg Fist', 'BODY 10+; replaces your 2 attacks; target has lower BODY', 'vs Evasion', 'One PanzerFaust attack doing **5d6** (6d6 if your Humanity is below 0).'),
            move(
                'Inner Chrome',
                'Full Body Conversion or Humanity below 0; in combat; some of your cyberware has a Critical Injury (not Lost/Dismembered) or is damaged or disabled',
                'DV11, +2 per affected piece',
                'Until combat ends your cyberware works and Quick-Fixable cyber injuries count as Quick Fixed (no SP back). Until your next Turn it can\'t be hurt or disabled; at Humanity below 0 and DV15+, until combat ends.',
            ),
        ],
        [ir4('81')],
    ),
    form(
        'silat',
        'Silat',
        'Interface RED',
        'A Southeast Asian family of styles.',
        [
            move('Internal Power', 'WILL 6+; hit the same target with 2 Silat attacks or 2 Light/Medium melee weapon attacks', 'DV15', 'One Brawling attack on a target in reach.'),
            move('Violent Leverage', 'Your Turn; this Turn you grappled someone you hadn\'t grappled this combat', 'DV15', 'One Melee Weapon attack on a target in reach.'),
        ],
        [ir4('81–82')],
    ),
    form(
        'sov-system',
        'Sov-System',
        'Interface RED',
        'Successor to Command Sambo, pushed by SovOil to outsell Arasaka-te.',
        [
            move('Dirty Blow', 'BODY 4+; replaces your 2 attacks', 'vs Evasion', 'Damage plus a random **Body Critical Injury** (Foreign Object: roll again).'),
            move('Revenge Strike', 'BODY 4+; your Turn; you took a Critical Injury from a melee attack or move since your last Turn', 'DV15', 'One Sov-System attack on whoever did it; if it crits, regain up to 2 LUCK.'),
        ],
        [ir4('82')],
    ),
    form(
        'sumo',
        'Sumo',
        'Interface RED',
        'Japanese wrestling.',
        [
            move('Deashi', '**Any time.** BODY 7+; about to be grappled or thrown (even Counter Throw)', 'DV15', 'You aren\'t, and you may move yourself and them up to 6 m in any direction.'),
            move('Niramiai', '**Any time.** COOL 4+; in a Facedown', 'DV15', '+2 to your Facedown roll.'),
        ],
        [ir4('82')],
    ),
    form(
        'tai-chi',
        'Tai Chi',
        'Interface RED',
        'Chinese, redirects attacks.',
        [
            move('Joint Manipulation', '**Any time.** Someone in reach missed you with a melee attack', 'DV15', 'One of their hands is useless until the end of their next Turn (they don\'t drop what it holds).'),
            move('Lu', '**Any time.** WILL 8+; someone in reach just succeeded at a special move', 'vs their special move roll', 'Their move fails, unless they answer with Lu and beat yours.'),
        ],
        [ir4('82–83')],
    ),
    form(
        'thamoc',
        'Thamoc',
        'Interface RED',
        'The "Art of Modern Confrontation": police weapon retention and grappling.',
        [
            move('Advantaged Position', 'Your Turn; attacker in a grapple', 'DV15', 'Rest of Turn: Martial Arts or melee Aimed Shots at the person you\'re grappling are −5 instead of −8.'),
            move('Weapon Retention', '**Any time.** About to be disarmed', 'DV15', 'You keep the weapon.'),
        ],
        [ir4('83')],
    ),
    form(
        'thrash-sambo',
        'Thrash Sambo',
        'Interface RED',
        'Command Sambo fused with Thrash Boxing from 2020s Eastern European clubs.',
        [
            move('Grit', '**Any time.** About to suffer a Critical Injury', 'DV15', 'No bonus damage from it; you still suffer its effect.'),
            move('Thick Skin', '**Any time.** Taking damage from a melee attack', 'DV15', '−2 damage (−4 vs a Martial Arts attack), after armour.'),
        ],
        [ir4('83')],
    ),
    form(
        'wrestling',
        'Wrestling',
        'Interface RED',
        'Grappling and pins.',
        [
            move('Chokehold', 'Your Turn; attacker in a grapple; not Choked yet this Turn', 'DV15', 'Choke without spending an Action; not that target again this Turn.'),
            move('Reversal', 'Your Turn; defender in a grapple, neither of you in another', 'DV15', 'The grapple flips: you\'re the attacker now.'),
        ],
        [ir4('83')],
    ),
];
