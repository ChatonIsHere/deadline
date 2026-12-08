import type { BookId } from './books';
import type { Weapon } from './types';

// Every weapon in the books: Core's weapon types and exotics, then every named gun, bow, launcher and blade.
// Order: by category (pistols to launchers, then melee light to very heavy), Core first, then by book.
// Errata applied: Core errata v1.25, FAQ v1.3, the Weapon Rebalance (July 2026) and the Black Chrome v1.5
// changelog (second printing). Grenades, rockets, arrows and other ammunition are in ammo.ts; cyberweapons
// (popup weapons, Wolvers, Mantis Blades, Gorilla Arms...) are in cyberware.ts.
//
// Fields: `slots` is given only when it isn't the type's usual (3 for a non-Exotic ranged weapon, none for an
// Exotic); for Toggle's Temple, Cutiemas and Solo of Fortune guns it's the open slots left after the attachments
// they come with. `quality` and its tag only when Poor or Excellent. `mag` is left out for melee and thrown weapons
// and for bows and crossbows.

type W = Omit<Weapon, 'kind' | 'category'> & { category?: string };
const w = (e: W): Weapon => ({ ...e, kind: 'weapons', category: e.category ?? e.type });
const s = (book: BookId, page?: string) => (page ? { book, page } : { book });

const AUTO3 = 'Autofire (3) and Suppressive Fire.';
const AUTO4 = 'Autofire (4) and Suppressive Fire.';
const SHELL = 'Fires slugs, or Shotgun Shells at everyone within 6 m in front (`DV13`).';
const BATTERY = 'Runs on a rechargeable battery pack (8 shots, recharged in an hour; spares 50eb).';
const REBALANCE = 'Weapon Rebalance (July 2026)';
const BC15 = 'Black Chrome v1.5 (2026)';

// ---------------------------------------------------------------------------------------------------------------
// Pistols
// ---------------------------------------------------------------------------------------------------------------

const MEDIUM_PISTOLS: Weapon[] = [
    w({
        id: 'medium-pistol', name: 'Medium Pistol', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 50, price: 'Costly',
        text: 'Core weapon type. 3 attachment slots. Extended Magazine 18, Drum 36. Poor 20eb, Excellent 100eb.',
        sources: [s('core', '341'), s('nmi', '3')],
    }),
    w({
        id: 'air-pistol', name: 'Air Pistol', type: 'Medium Pistol', skill: 'Handgun', dmg: '—', rof: 2, mag: 12, hands: 1, concealable: true, ammo: 'Paintball (priced as Medium Pistol)',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'Fires paintballs: no damage and no Critical Injuries. **Acid** paintballs (same price) lower the SP of the armour where they hit by 1 per hit. For taking someone alive.',
        sources: [s('core', '347'), s('errata'), s('nmi', '3')],
        errata: 'Core errata v1.25: an Exotic Medium Pistol (the first printing\'s table called it a Very Heavy Pistol).',
    }),
    w({
        id: 'dai-lung-streetmaster', name: 'Dai Lung Streetmaster', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 20, price: 'Everyday', tags: ['Poor'],
        text: 'The cheapest gun around. Core\'s example of a Poor Medium Pistol.',
        sources: [s('core', '342'), s('ir5', '37'), s('nmi', '3')],
    }),
    w({
        id: 'federated-arms-x-9mm', name: 'Federated Arms X-9mm', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 50, price: 'Costly',
        text: 'Core\'s example of a Standard Medium Pistol.',
        sources: [s('core', '342'), s('ir5', '37'), s('nmi', '3')],
    }),
    w({
        id: 'militech-avenger', name: 'Militech Avenger', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Medium Pistol',
        cost: 100, price: 'Premium', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Medium Pistol.',
        sources: [s('core', '342'), s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'faisals-escape-plan', name: "Faisal's Escape Plan", type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 60, price: 'Costly', tags: ['Poor'],
        text: 'Pull its tab (no Action) and the gun becomes a **Smoke Grenade** you must throw by the end of your Turn. Its attachments and any ammo left in it are destroyed beyond repair.',
        sources: [s('ir5', '37'), s('nmi', '3')],
    }),
    w({
        id: 'nomad-357-magnum', name: 'Nomad .357 Magnum', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 18, hands: 1, concealable: false, slots: 2, ammo: 'Medium Pistol',
        cost: 150, price: 'Premium',
        text: 'Comes with an Extended Magazine (so it can\'t be concealed).',
        sources: [s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'towa-type-12-police-pistol', name: 'Towa Type-12 Police Pistol', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 6, hands: 1, concealable: true, quality: 'Excellent', slots: 1, ammo: 'Medium Pistol',
        cost: 550, price: 'Expensive', tags: ['Excellent'],
        text: 'Comes with a Smartgun Link. Can\'t take magazine attachments.',
        sources: [s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'pursuit-security-e-tack-rapid-responder', name: 'Pursuit Security E-TACK Rapid Responder', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6 / 3d6', rof: 2, mag: 18, hands: 1, concealable: true, quality: 'Poor', slots: 1, ammo: 'Medium Pistol',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: 'Comes with an Extended Magazine and a fixed Stun Bayonet. **Burst** mode: each pull fires 3 bullets for Heavy Pistol damage (3d6), and any ammo counts as Armor-Piercing. Can\'t burst with fewer than 3 loaded.',
        sources: [s('ir5', '99'), s('nmi', '3')],
    }),
    w({
        id: 'duel-caster', name: 'Duel Caster', type: 'Medium Pistol', skill: 'Handgun', dmg: '1d6', rof: 3, mag: 26, hands: 1, concealable: false, ammo: 'Elflines Online cards',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'Fires Elflines Online trading cards, which can be picked up and reused. **ROF 3** if it\'s the only weapon you fire that Round, otherwise 2. Loaded with ordinary playing cards (5eb a deck) it counts as Poor.',
        sources: [s('ir3', '73'), s('nmi', '3')],
    }),
    w({
        id: 'sanroo-hello-cutie-microcutie', name: 'Sanroo Hello Cutie MicroCutie', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6 / 4d6', rof: 2, mag: 10, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Medium Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'An Action turns **Hypurrburst** on or off. While it\'s on the gun is ROF 1, purrs out loud, and each shot empties the whole magazine for **4d6**; no Aimed Shots. It switches itself off with fewer than 4 rounds loaded.',
        sources: [s('micro-chrome', '1'), s('dgd', '145'), s('nmi', '3'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic, so it takes attachments and Non-Basic ammunition like any Medium Pistol.`,
        aka: ['MicroCutie by Hello Cutie'],
    }),
    w({
        id: 'hello-cutie-modball-gun', name: 'Hello Cutie ModBall Gun', type: 'Medium Pistol', skill: 'Handgun', dmg: '—', rof: 2, mag: 5, hands: 1, concealable: true, slots: 1, ammo: 'ModBall',
        cost: 500, price: 'Expensive',
        text: 'A revolver that fires only **ModBalls** (each has its own effect, no damage of its own). Load a mix of up to five kinds and pick each shot. Can\'t take magazine attachments. Anyone with a ModBall Construction Kit (100eb) can make the balls.',
        sources: [s('cutiemas', '5'), s('nmi', '3')],
    }),
];

const HEAVY_PISTOLS: Weapon[] = [
    w({
        id: 'heavy-pistol', name: 'Heavy Pistol', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 100, price: 'Premium',
        text: 'Core weapon type. 3 attachment slots. Extended Magazine 14, Drum 28. Poor 50eb, Excellent 500eb.',
        sources: [s('core', '341'), s('nmi', '3')],
    }),
    w({
        id: 'stun-gun', name: 'Stun Gun', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, ammo: 'Battery',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: `Damage that would take someone below 1 HP leaves them **Unconscious at 1 HP** instead. No Critical Injuries, no ablation. ${BATTERY}`,
        sources: [s('core', '349'), s('nmi', '4')],
    }),
    w({
        id: 'dai-lung-magnum', name: 'Dai Lung Magnum', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: 'Core\'s example of a Poor Heavy Pistol.',
        sources: [s('core', '342'), s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'mustang-arms-mark-iii', name: 'Mustang Arms Mark III', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 100, price: 'Premium',
        text: 'Core\'s example of a Standard Heavy Pistol.',
        sources: [s('core', '342'), s('ir5', '38'), s('nmi', '4')],
    }),
    w({
        id: 'nova-cityhunter-x', name: 'Nova Cityhunter X', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Heavy Pistol (there, the Nova "Cityhunter").',
        sources: [s('core', '342'), s('ir5', '39'), s('nmi', '4')],
        aka: ['Nova Cityhunter'],
    }),
    w({
        id: 'gunmart-midnight-defender', name: 'GunMart Midnight Defender', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Poor', slots: 2, ammo: 'Heavy Pistol',
        cost: 550, price: 'Expensive', tags: ['Poor'],
        text: 'Comes with an Infrared Nightvision Scope.',
        sources: [s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'militech-sheriff', name: 'Militech Sheriff', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 6, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol',
        cost: 200, price: 'Premium', tags: ['Excellent'],
        text: 'A revolver: can\'t take magazine attachments.',
        sources: [s('ir5', '38'), s('nmi', '3')],
    }),
    w({
        id: 'mustang-arms-mark-ii', name: 'Mustang Arms Mark II', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 14, hands: 1, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Heavy Pistol',
        cost: 600, price: 'Expensive', tags: ['Excellent'],
        text: 'Comes with an Extended Magazine (so it can\'t be concealed).',
        sources: [s('ir5', '38'), s('nmi', '4')],
    }),
    w({
        id: 'nova-model-757-cityhunter', name: 'Nova Model 757 Cityhunter', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 18, hands: 1, concealable: true, ammo: 'Own caseless (18 for the price of 10)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Built-in Smartgun Link. Can fire Smart Ammunition. Only its own caseless ammo, sold in 18s for what 10 rounds of other ammo cost.',
        sources: [s('ir2', '61'), s('dgd', '145'), s('nmi', '4')],
    }),
    w({
        id: 'militech-tactical-umbrella', name: 'Militech Tactical Umbrella', type: 'Heavy Pistol', skill: 'Handgun / Melee Weapon', dmg: '3d6', rof: 2, mag: 2, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Combination'],
        text: 'Two weapons in one: a **Poor** Exotic Heavy Pistol (2 shots, Basic and Non-Basic ammo, reloads like a Heavy Pistol) and an **Excellent** Exotic Heavy Melee Weapon (3d6, ROF 2). Also keeps Acid Rain and Blood Rain off you.',
        sources: [s('weather', '6'), s('ir2', '20'), s('dgd', '144'), s('nmi', '3, 11')],
    }),
    w({
        id: 'hello-cutie-fisher-kitty', name: 'Hello Cutie Fisher Kitty', type: 'Heavy Pistol', skill: 'Archery', dmg: '2d6', rof: 2, mag: 4, hands: 1, concealable: true, ammo: 'Mini-harpoon',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'Fired with **Archery**, max range 50 m. Cable-linked mini-harpoons: no Critical Injuries, and a hit sticks even if it doesn\'t get through armour. Pulling one out is an Action; moving over 50 m from the gun yanks them all free; reloading reels them all in. An Action **electrifies** them: a target with 2 stuck takes **2d6** straight to HP, 3 or more **3d6**. No magazine attachments.',
        sources: [s('cutiemas', '3–4')],
    }),
    w({
        id: 'constitutional-arms-unity', name: 'Constitutional Arms Unity', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 12, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Power'],
        text: 'A **Power** weapon (built-in Power Rebuild): crits +5 damage, ricochet shots at −4. Aimed Shots with it deal **4d6**.',
        sources: [s('mk', '32'), s('nmi', '3')],
    }),
    w({
        id: 'militech-m-10af-lexington', name: 'Militech M-10AF Lexington', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 21, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Power'],
        text: 'A **Power** weapon (built-in Power Rebuild): crits +5 damage, ricochet shots at −4.',
        sources: [s('mk', '32'), s('nmi', '3')],
    }),
    w({
        id: 'militech-m-76e-omaha', name: 'Militech M-76e Omaha', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 9, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Tech'],
        text: 'A **Tech** weapon (built-in Tech Rebuild). Charged, it stays charged until the end of a Turn in which it fires, keeps **ROF 2**, and spends 3 rounds per Attack Check (fewer left: it empties the clip).',
        sources: [s('mk', '33'), s('nmi', '3')],
    }),
    w({
        id: 'e-tack-public-defender', name: 'E-TACK Public Defender', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol / Battery',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Poor'],
        text: `No trigger: a permanent Smartgun Link that works only through a **Subdermal Grip**. Each shot is lethal (a bullet) or **less-than-lethal** (a battery charge instead): no Critical Injuries or ablation, and damage that would take them below 1 HP leaves them Unconscious at 1 HP. ${BATTERY} Swapping the battery is an Action. (The Night Market Index lists it at 50eb; Black Chrome's 2026 second printing keeps 500eb.)`,
        sources: [s('bc', '115'), s('nmi', '3')],
    }),
    w({
        id: 'gunmart-overlord-handcannon', name: 'GunMart Overlord Handcannon', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 8, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 50, price: 'Costly', tags: ['Exotic', 'Poor'],
        text: 'Only **ROF 1**. Looks the part: +1 to threaten someone in a Facedown, unless they know it\'s junk.',
        sources: [s('bc', '106'), s('nmi', '4')],
        errata: `${BC15}: cost 50eb (Costly), was 100eb.`,
    }),
    w({
        id: 'gunmart-special', name: 'GunMart Special', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 20, price: 'Everyday', tags: ['Poor'],
        text: 'Destroyed beyond repair on a Critical Failure (a 1 on the attack).',
        sources: [s('bc', '108'), s('nmi', '3')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'gunmart-smart-special', name: 'GunMart Smart Special', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 8, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Destroyed beyond repair on a Critical Failure. Permanent Smartgun Link that connects only through Interface Plugs (not a Subdermal Grip); removing it destroys both. Disarmed or yanked away while plugged in: destroyed.',
        sources: [s('bc', '108'), s('nmi', '3')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'militech-fox-dual-ammo-pistol', name: 'Militech Fox Dual Ammo Pistol', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 10, hands: 1, concealable: true, slots: 2, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive',
        text: 'Two 10-round magazines, each loaded with a different ammo; pick one each shot. Each reloads separately (an Action). **2 attachment slots**; no attachments that change capacity.',
        sources: [s('bc', '113'), s('nmi', '3')],
        errata: `${BC15}: no longer Exotic; 2 attachment slots, no capacity-changing attachments.`,
    }),
    w({
        id: 'modfire-10x', name: 'ModFire 10X', type: 'Heavy Pistol', skill: 'Handgun / Shoulder Arms', dmg: '3d6 / 2d6 / 5d6', rof: 2, mag: 8, hands: 1, concealable: true, slots: 2, ammo: 'Heavy Pistol / Medium Pistol / Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Converts in 1 minute, no Check, between a **Heavy Pistol** (3d6, ROF 2, 8 H Pistol, concealable), an **SMG** (2d6, ROF 1, 30 M Pistol, Autofire (3), Suppressive) and an **Assault Rifle** (5d6, ROF 1, 25 Rifle, two hands, Autofire (4), Suppressive), with the parts in its case. **2 attachment slots, scopes only.**',
        sources: [s('bc', '114'), s('nmi', '3, 5, 7')],
        errata: `${BC15}: still Exotic, but 2 attachment slots for scopes.`,
    }),
];

const VERY_HEAVY_PISTOLS: Weapon[] = [
    w({
        id: 'very-heavy-pistol', name: 'Very Heavy Pistol', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 100, price: 'Premium',
        text: 'Core weapon type. 3 attachment slots. Extended Magazine 14, Drum 28. Poor 50eb, Excellent 500eb.',
        sources: [s('core', '341'), s('nmi', '5')],
    }),
    w({
        id: 'dartgun', name: 'Dartgun', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Arrow (Non-Basic only)',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'Loads only **Non-Basic Arrows**, 8 to a clip, and reloads like a pistol.',
        sources: [s('core', '348'), s('nmi', '4')],
    }),
    w({
        id: 'malorian-arms-3516', name: 'Malorian Arms 3516', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '5d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 10000, price: 'Super Luxury', tags: ['Exotic', 'Excellent'],
        text: '**5d6** single shot. Permanent Smartgun Link that must be connected (Interface Plugs or Subdermal Grip) or it won\'t fire. Johnny Silverhand\'s gun; very rare.',
        sources: [s('core', '348'), s('nmi', '4')],
    }),
    w({
        id: 'microwaver', name: 'Microwaver', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '—', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Battery',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: `No damage. A hit means \`DV15 Cybertech\` or the GM picks 2 of their cyberware or carried electronics, dead for 1 minute (dead cyberlimbs act as dismembered but hang on). Not meant for vehicles or unheld devices (FAQ). ${BATTERY}`,
        sources: [s('core', '348'), s('faq'), s('nmi', '4')],
    }),
    w({
        id: 'shrieker', name: 'Shrieker', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '—', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Battery',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: `No damage. A hit means \`DV15 Resist Torture/Drugs\` or the Damaged Ear Critical Injury. Fire it without ear protection and you suffer Damaged Ear yourself. ${BATTERY}`,
        sources: [s('core', '349'), s('nmi', '4')],
    }),
    w({
        id: 'federated-arms-super-chief-plus', name: 'Federated Arms Super Chief Plus', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Poor', ammo: 'Very Heavy Pistol',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: 'Core\'s example of a Poor Very Heavy Pistol (there, the Federated Arms "Super Chief").',
        sources: [s('core', '342'), s('ir5', '39'), s('nmi', '4')],
        aka: ['Federated Arms Super Chief'],
    }),
    w({
        id: 'sternmeyer-p-35', name: 'Sternmeyer P-35', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 100, price: 'Premium',
        text: 'Core\'s example of a Standard Very Heavy Pistol.',
        sources: [s('core', '342'), s('ir5', '39'), s('nmi', '4')],
    }),
    w({
        id: 'militech-boomer-buster', name: 'Militech Boomer Buster', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Very Heavy Pistol.',
        sources: [s('core', '342'), s('ir5', '39'), s('nmi', '4')],
    }),
    w({
        id: 'constitutional-arms-multiple-ammunition-pistol', name: 'Constitutional Arms Multiple Ammunition Pistol', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 5, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 500, price: 'Expensive',
        text: 'Load a mix of up to five kinds of Very Heavy Pistol ammo and pick each shot. No attachments that change capacity.',
        sources: [s('ir2', '59'), s('dgd', '144'), s('nmi', '4'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic; can't take capacity-changing attachments.`,
        aka: ['Con Arms Multi Ammo Pistol'],
    }),
    w({
        id: 'magnum-opus-hellbringer', name: 'Magnum Opus Hellbringer', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '5d6', rof: 1, mag: 3, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: '**5d6** single shot. Without BODY 10+ it jams after every shot (an Action to clear).',
        sources: [s('ir2', '60'), s('dgd', '144'), s('nmi', '4')],
    }),
    w({
        id: 'militech-crusher', name: 'Militech Crusher', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '3d6 (shell)', rof: 1, mag: 6, hands: 1, concealable: false, ammo: 'Shotgun Shell',
        cost: 500, price: 'Expensive',
        text: 'A pistol-sized shotgun that fires only **Shotgun Shells** (now that it isn\'t Exotic, Non-Basic shells too). The 2045 model; the Mission Kit\'s 2070s Crusher is a different gun.',
        sources: [s('ir2', '60'), s('dgd', '144'), s('nmi', '4'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic.`,
    }),
    w({
        id: 'timeless-ww1-rifle-to-pistol-conversion', name: 'Timeless WW1 Rifle to Pistol Conversion', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 5, hands: 1, concealable: false, quality: 'Poor', ammo: 'Very Heavy Pistol',
        cost: 20, price: 'Everyday', tags: ['Poor'],
        text: 'Bolt action: an Action between shots. No magazine attachments.',
        sources: [s('bc-plus', '4'), s('ir4', '12'), s('nmi', '5')],
        aka: ['WW1 Rifle/Pistol Conversion'],
    }),
    w({
        id: 'faisals-convenience', name: "Faisal's Convenience", type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Very Heavy Pistol (comes loaded)',
        cost: 20, price: 'Everyday', unit: 'Basic or Rubber; 50eb (Costly) loaded with AP, Expansive or Incendiary',
        tags: ['Disposable'],
        text: 'Disposable: pull the tab (no Action) and it\'s ready, loaded with one ammo "flavour". Can\'t be reloaded or Tech Upgraded; trying to take the ammo out destroys gun and ammo. Takes any non-magazine attachment (strip them before you bin it).',
        sources: [s('ir5', '39'), s('nmi', '4')],
    }),
    w({
        id: 'nomad-big-gulp', name: 'Nomad Big Gulp', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 2, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 100, price: 'Premium', tags: ['Excellent'],
        text: 'Two barrels, a different ammo in each; pick one each shot. No magazine attachments.',
        sources: [s('ir5', '39'), s('nmi', '4')],
    }),
    w({
        id: 'sternmeyer-p-35-covert', name: 'Sternmeyer P-35 Covert', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, slots: 2, ammo: 'Very Heavy Pistol',
        cost: 200, price: 'Premium',
        text: 'Comes with a Silencer.',
        sources: [s('ir5', '40'), s('nmi', '4')],
    }),
    w({
        id: 'nats-long-barreled-pistol', name: "Nat's Long-Barreled Pistol", type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Its own range table: DV14 (0–6 m), 13 (7–12), 14 (13–25), 20 (26–50), 25 (51–100), 28 (101–200), 30 (201–400), none beyond.',
        sources: [s('ir5', '99'), s('nmi', '4')],
    }),
    w({
        id: 'militech-big-boomer', name: 'Militech "Big Boomer"', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 28, hands: 1, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Very Heavy Pistol',
        cost: 1100, price: 'Expensive', tags: ['Excellent', 'Mercenary'],
        text: 'Comes with a Drum Magazine and a Pistol Autosear: Autofire (Machine Pistol 4). Range table: Snubnose Pistol. Mercenary Level gear.',
        sources: [s('sof', '123'), s('nmi', '4')],
    }),
    w({
        id: 'hello-cutie-janus-hex', name: 'Hello Cutie Janus Hex', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '1d6', rof: 1, mag: 2, hands: 1, concealable: true, quality: 'Excellent', slots: 2, ammo: 'Heavy Scent Ball (4 for 20eb)',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Fires only its own eye-irritant **Heavy Scent Balls** (1d6). A hit on meat eyes: `DV15 Resist Torture/Drugs` or **−3** to Ranged and Melee Attacks and sight-based Perception (−1 even on a success); doesn\'t stack with Damaged Eye; lasts 1 hour or until 10 minutes rinsing the eyes. No magazine attachments. Comes with a holster that converts to a purse holster. (The DLC\'s summary table says it can\'t be concealed; the text says it can.)',
        sources: [s('cutiemas', '4–5'), s('con-jobs', '16'), s('nmi', '4')],
    }),
    w({
        id: 'fire-extinguisher', name: 'Fire Extinguisher', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '—', rof: 1, mag: 5, hands: 2, concealable: false, ammo: 'Recharge (20eb, 5 minutes at a charging station)',
        cost: 50, price: 'Costly', tags: ['Exotic'],
        text: 'Two-handed, max range 6 m. The foam damages fires that have HP (out at 0). One hit ends a target\'s On Fire condition. Recharging costs 20eb (Everyday) and 5 minutes at a charging station.',
        sources: [s('hope-reborn', '34'), s('nmi', '4')],
    }),
    w({
        id: 'scrambler', name: 'Scrambler', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '—', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Internal power supply (8 shots, not replaceable)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Unique'],
        text: 'Faisal\'s anti-Biodrone prototype. No damage: a hit shuts down a **Biodrone** for good (it drops, twitches and dies). Useless against anything else, including the Biodrone+ and Biodrone DJ. Its built-in power supply gives 8 shots and can\'t be replaced.',
        sources: [s('street-stories', '110'), s('nmi', '4')],
    }),
    w({
        id: 'militech-crusher-circa-207x', name: 'Militech Crusher (circa 207X)', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '3d6 (shell)', rof: 1, mag: 12, hands: 1, concealable: false, ammo: 'Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Power'],
        text: 'A **Power** weapon (built-in Power Rebuild). Fires only Shotgun Shells: Handgun vs `DV13`, 3d6 to everyone in the 6 m spread; no slug range. Not the 2045 Crusher.',
        sources: [s('mk', '32'), s('nmi', '4')],
    }),
    w({
        id: 'techtronika-rt-46-burya', name: 'Techtronika RT-46 Burya', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 4, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Tech'],
        text: 'A **Tech** weapon that charges **without** spending your Move Action. Fire it without Muscle and Bone Lace or a Cyberarm and you suffer the Broken Arm Critical Injury (if you don\'t already have it).',
        sources: [s('mk', '33'), s('nmi', '4')],
    }),
    w({
        id: 'militech-perseus', name: 'Militech Perseus', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 11, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 5000, price: 'Luxury', tags: ['Excellent'],
        text: '**ROF 2** if you fired it in the previous Round.',
        sources: [s('bc', '112'), s('nmi', '4')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'nomad-rocker', name: 'Nomad Rocker', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Poor', ammo: 'Rocks (free)',
        cost: 100, price: 'Premium', tags: ['Exotic', 'Poor'],
        text: 'Fires rocks, so ammo is free. Repairing it when destroyed takes an hour, no Check.',
        sources: [s('bc', '115'), s('nmi', '4')],
    }),
    w({
        id: 'sanroo-hello-cutie-ultra-k8-assault-pistol', name: 'Sanroo Hello Cutie Ultra-K8 Assault Pistol', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6 / 3d6', rof: 1, mag: 30, hands: 1, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Very Heavy Pistol',
        cost: 5000, price: 'Luxury', tags: ['Exotic', 'Excellent'],
        text: 'An Action switches between **Very Heavy Pistol** (4d6) and **Heavy SMG** (3d6, Autofire (3), Suppressive) mode; both fire the same 30 VH Pistol rounds. 2 slots, for attachments that fit both types (no magazines). Carried openly with 3+ pieces of Asia Pop fashion: **+2 Wardrobe & Style** (once; doesn\'t stack with other style weapons).',
        sources: [s('bc', '118'), s('nmi', '4, 6')],
    }),
    w({
        id: 'superchrome-sidearm', name: 'Superchrome Sidearm', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Very Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Style'],
        text: 'Carried openly: **+2 Wardrobe & Style** (once; doesn\'t stack with other style weapons).',
        sources: [s('bc', '121'), s('nmi', '4')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'westwood', name: 'Westwood', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 6, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'A revolver: no attachments that change capacity. Three barrel lengths (looks only) and a pull-out screen that plays old cop movies.',
        sources: [s('bc', '121'), s('nmi', '5')],
        errata: `${BC15}: Excellent Quality; "no magazine attachments" became "no capacity-changing attachments".`,
    }),
    w({
        id: 'tommyknocker', name: 'Tommyknocker', type: 'Very Heavy Pistol', skill: 'Handgun / Shoulder Arms', dmg: '4d6 / 5d6', rof: 1, mag: 8, hands: 1, concealable: false, slots: 1, ammo: 'Very Heavy Pistol / Slug or Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Combination'],
        text: `Combination: an Exotic Very Heavy Pistol (8 rounds) and a **Poor** shotgun (2 slugs or shells, 5d6), separate magazines. Fired one-handed without BODY 10+, it flies 6 m from you in a direction the GM picks. 1 slot, for a scope that fits both. Shotgun-sized: can't be concealed or go in popup cyberware.`,
        sources: [s('bc', '123'), s('nmi', '5, 7')],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// SMGs
// ---------------------------------------------------------------------------------------------------------------

const SMGS: Weapon[] = [
    w({
        id: 'smg', name: 'SMG', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 100, price: 'Premium',
        text: `Core weapon type. ${AUTO3} 3 attachment slots. Extended Magazine 40, Drum 50. Poor 50eb, Excellent 500eb.`,
        sources: [s('core', '341'), s('nmi', '5')],
    }),
    w({
        id: 'federated-arms-tech-assault-iii', name: 'Federated Arms Tech-Assault III', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: `Core's example of a Poor SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '40'), s('nmi', '5')],
    }),
    w({
        id: 'militech-mini-gat', name: 'Militech Mini-Gat', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 100, price: 'Premium',
        text: `Core's example of a Standard SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '41'), s('nmi', '5')],
    }),
    w({
        id: 'arasaka-minami-10', name: 'Arasaka Minami 10', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Medium Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: `Core's example of an Excellent SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '40'), s('nmi', '5')],
    }),
    w({
        id: 'arasaka-minami-10-p-m-s', name: 'Arasaka Minami 10 P/M/S', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, quality: 'Excellent', slots: 2, ammo: 'Medium Pistol',
        cost: 600, price: 'Expensive', tags: ['Excellent'],
        text: `Comes with a Silencer. ${AUTO3}`,
        sources: [s('ir5', '40'), s('nmi', '5')],
    }),
    w({
        id: 'dai-lung-cybermag-20', name: 'Dai Lung Cybermag 20', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 50, hands: 1, concealable: false, quality: 'Poor', slots: 2, ammo: 'Medium Pistol',
        cost: 550, price: 'Expensive', tags: ['Poor'],
        text: `Comes with a Drum Magazine (so it can't be concealed). ${AUTO3}`,
        sources: [s('ir5', '40'), s('nmi', '5')],
    }),
    w({
        id: 'mustang-arms-rodeo', name: 'Mustang Arms Rodeo', type: 'SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 30, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Single shots deal **3d6**. Autofire (3), but each Autofire attack also needs a `DV15 Handgun` Check (no Action): fail and the multiplier is ×2 for that attack. Suppressive Fire.',
        sources: [s('ir5', '41'), s('nmi', '5')],
    }),
    w({
        id: 'teen-dreem', name: 'Teen Dreem', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 10, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 20, price: 'Everyday', tags: ['Exotic', 'Poor'],
        text: 'Autofire (3) and Suppressive Fire with 2+ bullets loaded; either empties the magazine, and then the barrel melts off: destroyed beyond repair.',
        sources: [s('ir2', '62'), s('dgd', '145'), s('nmi', '5')],
    }),
    w({
        id: 'big-dreem', name: 'Big Dreem', type: 'SMG', skill: 'Autofire', dmg: '—', rof: 1, mag: 30, hands: 1, concealable: false, ammo: 'Medium Pistol (30-round bricks, 20eb)',
        cost: 10, price: 'Cheap', tags: ['Exotic'],
        text: 'Autofire (3) only; refills are 30-round bricks for 20eb. Once fired it keeps firing through your next 2 Turns, even if you drop it or die: unless you spend an Action aiming it, it fires with Autofire Base 10 at targets the GM picks.',
        sources: [s('bc-plus', '3'), s('ir4', '11'), s('nmi', '5')],
    }),
    w({
        id: 'arasaka-hjke-11-yukimura', name: 'Arasaka HJKE-11 Yukimura', type: 'SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 30, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Smart'],
        text: 'A **Smart** weapon (built-in Smart Rebuild): needs a Personal Link or Subdermal Grip, +1 to hit, loads Improved Smart Ammunition. Single shots spend 3 rounds for **3d6** (fewer left: fires them all for 2d6). Autofire (3), 10 rounds.',
        sources: [s('mk', '31'), s('nmi', '5')],
    }),
    w({
        id: 'federated-arms-pepper-shaker', name: 'Federated Arms Pepper Shaker', type: 'SMG', skill: 'Autofire', dmg: '2d6', rof: 1, mag: 30, hands: 1, concealable: true, ammo: 'Medium Pistol',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'Autofire (3) and Suppressive Fire only, with the Autofire Skill: no single shots or Aimed Shots. Each Autofire attack spends only **6** bullets. Takes Non-Basic ammo.',
        sources: [s('bc', '105'), s('nmi', '5')],
    }),
    w({
        id: 'militech-mastiff-smg', name: 'Militech Mastiff SMG', type: 'SMG', skill: 'Handgun / Shoulder Arms', dmg: '2d6 / 5d6', rof: 1, mag: 30, hands: 2, concealable: false, ammo: 'Medium Pistol / Slug or Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Combination'],
        text: 'Two-handed Combination: an SMG (30 M Pistol, Autofire (3), Suppressive) and a shotgun (3 slugs or shells, 5d6). Separate magazines, each reloaded with its own Action.',
        sources: [s('bc', '113'), s('nmi', '5, 6')],
        errata: `${BC15}: cost 500eb (Expensive), was 1,000eb.`,
    }),
];

const HEAVY_SMGS: Weapon[] = [
    w({
        id: 'heavy-smg', name: 'Heavy SMG', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 100, price: 'Premium',
        text: `Core weapon type. ${AUTO3} 3 attachment slots. Extended Magazine 50, Drum 60. Poor 50eb, Excellent 500eb.`,
        sources: [s('core', '341'), s('nmi', '5')],
    }),
    w({
        id: 'chadran-arms-city-reaper', name: 'Chadran Arms City Reaper', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: `Core's example of a Poor Heavy SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '41'), s('nmi', '5')],
    }),
    w({
        id: 'sternmeyer-smg-21', name: 'Sternmeyer SMG-21', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 100, price: 'Premium',
        text: `Core's example of a Standard Heavy SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '41'), s('nmi', '6')],
    }),
    w({
        id: 'militech-viper', name: 'Militech Viper', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: `Core's example of an Excellent Heavy SMG. ${AUTO3}`,
        sources: [s('core', '342'), s('ir5', '41'), s('nmi', '5')],
    }),
    w({
        id: 'imi-uz-2045-pro', name: 'IMI UZ 2045 Pro', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, slots: 1, ammo: 'Heavy Pistol',
        cost: 600, price: 'Expensive',
        text: `Comes with a Smartgun Link. ${AUTO3}`,
        sources: [s('ir5', '41'), s('nmi', '5')],
    }),
    w({
        id: 'sanroo-hello-cutie-hidden-cougar', name: 'Sanroo Hello Cutie Hidden Cougar', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 11, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: `Revolver-style: no magazine attachments. Concealable. ${AUTO3}`,
        sources: [s('ir5', '41'), s('nmi', '6')],
    }),
    w({
        id: 'sanroo-hello-cutie-happy-dancer', name: 'Sanroo Hello Cutie Happy Dancer', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: `Pings with every shot (no game effect). ${AUTO3}`,
        sources: [s('ir5', '41'), s('nmi', '6')],
    }),
    w({
        id: 'mustang-arms-ars-5-submachine-gun', name: 'Mustang Arms ARS-5 Submachine Gun', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive',
        text: `Comes with a Smartgun Link, Infrared Nightvision Scope and Sniping Scope, which can't be removed. ${AUTO3}`,
        sources: [s('ir2', '61'), s('nmi', '6'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic; its attachments can't be removed.`,
        aka: ['Mustang Arms ARS-5 SMG'],
    }),
    w({
        id: 'malorian-arms-sub-flechette-gun', name: 'Malorian Arms Sub-Flechette Gun', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 25, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Own AP flechettes (priced as Armor-Piercing)',
        cost: 5000, price: 'Luxury', tags: ['Exotic', 'Excellent'],
        text: 'Built-in Smartgun Link. Autofire (4) and Suppressive Fire. Fires only its own Armor-Piercing flechettes (priced as AP), which ablate armour by **4**.',
        sources: [s('ir2', '60'), s('sof', '143'), s('nmi', '5')],
    }),
    w({
        id: 'arasaka-takanami-smg', name: 'Arasaka Takanami SMG', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 50, hands: 1, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Heavy Pistol',
        cost: 600, price: 'Expensive', tags: ['Excellent', 'Mercenary'],
        text: 'Comes with an Extended Magazine. Autofire (SMG 4) and Suppressive Fire. Range table: Subcompact SMG. Mercenary Level gear.',
        sources: [s('sof', '116'), s('nmi', '5')],
    }),
    w({
        id: 'arasaka-tki-20-shingen', name: 'Arasaka TKI-20 Shingen', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 30, hands: 2, concealable: false, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Smart'],
        text: 'Two-handed. A **Smart** weapon (built-in Smart Rebuild). Single shots spend 3 rounds for **3d6** (fewer left: empties it for 2d6). Autofire (4).',
        sources: [s('mk', '32'), s('nmi', '5')],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Shotguns
// ---------------------------------------------------------------------------------------------------------------

const SHOTGUNS: Weapon[] = [
    w({
        id: 'shotgun', name: 'Shotgun', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 500, price: 'Expensive',
        text: `Core weapon type. ${SHELL} 3 attachment slots. Extended Magazine 8, Drum 16. Poor 100eb, Excellent 1,000eb.`,
        sources: [s('core', '341'), s('nmi', '7')],
    }),
    w({
        id: 'constitution-arms-hurricane-assault-weapon', name: 'Constitution Arms Hurricane Assault Weapon', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 2, mag: 16, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 5000, price: 'Luxury', tags: ['Exotic'],
        text: '**ROF 2**, a 16-shot drum, no Aimed Shots. Reloading takes two Actions over two Turns. BODY 11+ to fire unless mounted.',
        sources: [s('core', '348'), s('nmi', '6')],
        aka: ['Con Arms Hurricane Assault'],
    }),
    w({
        id: 'flamethrower', name: 'Flamethrower', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '3d6 (shell)', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Incendiary Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'Fired with **Heavy Weapons**. Only Incendiary Shotgun Shells (same price), but burning targets take **4** to HP at the end of each of their Turns until they spend an Action putting it out (replaces weaker fire). No Critical Injuries, no Aimed Shots.',
        sources: [s('core', '348'), s('nmi', '6')],
    }),
    w({
        id: 'gunmart-home-defender', name: 'GunMart Home Defender', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: `Core's example of a Poor Shotgun. ${SHELL}`,
        sources: [s('core', '342'), s('ir5', '42'), s('nmi', '6')],
    }),
    w({
        id: 'arasaka-rapid-assault', name: 'Arasaka Rapid Assault', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 500, price: 'Expensive',
        text: `Core's example of a Standard Shotgun. ${SHELL}`,
        sources: [s('core', '342'), s('ir5', '42'), s('nmi', '6')],
    }),
    w({
        id: 'militech-bulldog', name: 'Militech Bulldog', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Slug or Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: `Core's example of an Excellent Shotgun. ${SHELL} (Toggle's Temple's summary table prints 600eb (Expensive); its entry says 1,000eb.)`,
        sources: [s('core', '342'), s('ir5', '42'), s('nmi', '6')],
    }),
    w({
        id: 'faisals-onlychance', name: "Faisal's OnlyChance", type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell (comes loaded)',
        cost: 20, price: 'Everyday', unit: 'Basic or Rubber; 50eb (Costly) loaded with AP, Expansive or Incendiary',
        tags: ['Poor', 'Disposable'],
        text: 'Disposable: comes loaded with slugs or shells (chosen when you buy) of one flavour. Can\'t be reloaded or Tech Upgraded; trying to take the ammo out destroys gun and ammo. Takes non-magazine attachments.',
        sources: [s('ir5', '42'), s('nmi', '6')],
    }),
    w({
        id: 'mustang-arms-deathstalker', name: 'Mustang Arms Deathstalker', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 600, price: 'Expensive',
        text: `Comes with an Airhypo Bayonet. ${SHELL}`,
        sources: [s('ir5', '42'), s('nmi', '6')],
    }),
    w({
        id: 'slamdance-electromag', name: 'SlamDance ElectroMag', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 2, ammo: 'Magnetic Basic or Incendiary Shotgun Shell',
        cost: 500, price: 'Expensive',
        text: 'Fires only [Magnetic Basic](/compendium/ammo/magnetic-basic-shotgun-shells) or [Magnetic Incendiary](/compendium/ammo/magnetic-incendiary-shotgun-shells) shells (same price as normal ones); choose slug or shell mode each attack.',
        sources: [s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'kendachi-dragon-flamethrower', name: 'Kendachi Dragon Flamethrower', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '3d6 (shell)', rof: 1, mag: 2, hands: 1, concealable: false, ammo: 'Incendiary Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'One-handed flamethrower, fired with **Heavy Weapons**. Only Incendiary shells (same price): burning targets take **4** to HP at the end of each of their Turns until put out; doesn\'t stack. No Critical Injuries, no Aimed Shots.',
        sources: [s('ir2', '59'), s('dgd', '144'), s('nmi', '6')],
    }),
    w({
        id: 'urbantech-burst-flamethrower', name: 'UrbanTech Burst Flamethrower', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '3d6 (shell)', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Incendiary Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Works as Core\'s Flamethrower. Alternative fire: dump the whole tank as a fireball that explodes like an **Incendiary Grenade** (Heavy Weapons, Grenade Launcher range table), and you catch Deadly On Fire.',
        sources: [s('ir3', '29'), s('nmi', '7')],
        aka: ['UT Burst Flamethrower'],
    }),
    w({
        id: 'militech-aegis', name: 'Militech Aegis', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '4d6 (shell)', rof: 1, mag: 8, hands: 2, concealable: false, quality: 'Poor', ammo: 'Battery (8 charges)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Poor'],
        text: 'Fired with **Heavy Weapons**, Shotgun Shell mode only, at **4d6**. Battery of 8 charges. No Critical Injuries, no ablation; damage that would drop someone below 1 HP leaves them Unconscious at 1 HP.',
        sources: [s('ir3', '28'), s('nmi', '6')],
    }),
    w({
        id: 'nomad-air-cannon', name: 'Nomad Air Cannon', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '—', rof: 1, mag: 1, hands: 2, concealable: false, ammo: 'Liquid (acid 10eb a shot)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Fires liquid in Shotgun Shell mode, no damage: everyone in the spread is coated. Paint or water just coats them. **Acid** (10eb a shot) lowers all their worn armour by 1 SP. Three vials of Poison or Biotoxin a shot: they resist as against that ammo.',
        sources: [s('ir3', '28'), s('dgd', '145'), s('nmi', '7')],
    }),
    w({
        id: 'arasaka-neo-rapid-assault-16', name: 'Arasaka Neo Rapid Assault 16', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 16, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Slug or Shotgun Shell',
        cost: 1600, price: 'Very Expensive', tags: ['Excellent', 'Mercenary'],
        text: `Comes with a Drum Magazine and a Shotgun Automatic Control Group: Autofire (Machine Pistol 4) with slugs. ${SHELL} Mercenary Level gear.`,
        sources: [s('sof', '116'), s('nmi', '6')],
    }),
    w({
        id: 'hello-cutie-my-friend-the-ocelot', name: 'Hello Cutie My Friend the Ocelot', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 12, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Slug',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Slugs only. Autofire (4) on the **SMG** Autofire table, spending only 4 slugs; Suppressive Fire. Biometric lock: only its keyed owner can reload it, by petting it (an Action) to open the chamber for 9 seconds. No magazine attachments. Furred, heated and purrs.',
        sources: [s('cutiemas', '6'), s('nmi', '6')],
    }),
    w({
        id: 'budget-arms-carnage', name: 'Budget Arms Carnage', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 5, hands: 2, concealable: false, quality: 'Poor', slots: 1, ammo: 'Slug or Shotgun Shell',
        cost: 100, price: 'Premium', tags: ['Poor', 'Power'],
        text: 'A **Power** weapon: its Power Rebuild takes 2 of its 3 slots. Fire it without BODY 10+ and you suffer the Torn Muscle Critical Injury (if you don\'t already have it).',
        sources: [s('mk', '32'), s('nmi', '6')],
    }),
    w({
        id: 'kang-tao-l-69-zhuo', name: 'Kang Tao L-69 Zhuo', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '4d6 (shell)', rof: 1, mag: 32, hands: 2, concealable: false, ammo: 'Improved Smart Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Smart'],
        text: 'A **Smart** weapon (built-in Smart Rebuild). Fires only Improved Smart Shotgun Shells, no slugs: each Attack Check spends **8** shells for a **4d6** spread (`DV13` within 6 m), and it won\'t fire with fewer than 8.',
        sources: [s('mk', '32'), s('nmi', '6')],
    }),
    w({
        id: 'rostovi-db-2-satara', name: 'Rostovi DB-2 Satara', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 2, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Tech'],
        text: 'A **Tech** weapon (built-in Tech Rebuild). Two barrels, a different ammo in each. Takes Non-Basic ammo.',
        sources: [s('mk', '33'), s('nmi', '7')],
    }),
    w({
        id: 'faisals-dead-or-alive', name: "Faisal's Dead or Alive", type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell; nets 50eb each',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: 'Built-in **Poor net launcher** holding 2 nets (50eb each): ROF 1, Shoulder Arms, slug range table, max 25 m, one net per target. A hit grapples them: no Move Action, no two-handed weapons, −2 to physical Actions. The net has 15 HP; shots into it hit net and target alike. Escape with `DV13 Contortionist` (the target) or `DV13 Brawling` (anyone).',
        sources: [s('bc', '104'), s('nmi', '6')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'georgia-arms-matchmaker', name: 'Georgia Arms Matchmaker', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell',
        cost: 20, price: 'Everyday', tags: ['Exotic', 'Poor'],
        text: 'A single-shot shotgun. Takes Non-Basic ammo despite being Exotic.',
        sources: [s('bc', '105'), s('nmi', '6')],
    }),
    w({
        id: 'gunmart-bubba-buster', name: 'GunMart Bubba Buster', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell',
        cost: 50, price: 'Costly', tags: ['Exotic', 'Poor'],
        text: 'Takes Non-Basic ammo. Fired 3 times within a minute, the barrel warps and it destroys itself.',
        sources: [s('bc', '106'), s('nmi', '6')],
    }),
    w({
        id: 'metacorp-hades-multipurpose-assault-shotgun', name: 'MetaCorp Hades Multipurpose Assault Shotgun', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 16, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 5000, price: 'Luxury',
        text: 'Load a mix of up to five kinds of shotgun ammo and pick each shot. No attachments that change capacity. (Black Chrome\'s summary list gives it one hand.)',
        sources: [s('bc', '109'), s('nmi', '6')],
        errata: `${BC15}: no longer Exotic; can't take capacity-changing attachments.`,
    }),
    w({
        id: 'ktech-techhammer', name: 'KTech TechHammer', type: 'Shotgun', skill: 'Shoulder Arms / Heavy Weapons', dmg: '5d6 / 8d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell / Smart Rocket',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Load 4 Basic slugs or shells (Shoulder Arms) or 2 **Smart Rockets** and no other rockets (Heavy Weapons, 8d6). Its laser lets it fire Smart Rockets without Targeting Scope cyberware.',
        sources: [s('bc', '110'), s('nmi', '6, 10')],
    }),
    w({
        id: 'midnight-arms-beast-shotgun', name: 'Midnight Arms Beast Shotgun', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 40, hands: 2, concealable: false, slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 1000, price: 'Very Expensive',
        text: 'Fired without BODY 10+ or a mount: you suffer the Broken Arm Critical Injury. Reloading takes 2 Actions over 2 Turns. **2 attachment slots**; no attachments that change capacity.',
        sources: [s('bc', '111'), s('nmi', '6')],
        errata: `${BC15}: no longer Exotic; 2 attachment slots, no capacity-changing attachments.`,
    }),
    w({
        id: 'rostovic-ulicni-unistitelj', name: 'Rostović Ulični Uništitelj', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '3d6 (shell)', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Poor', ammo: 'Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Poor'],
        text: 'Shotgun Shells only (3d6). An Action stuffs scrap metal down all three barrels: the next shell does **4d6** and clears them. No attachments that change capacity.',
        sources: [s('bc', '117'), s('nmi', '7')],
        errata: `${BC15}: no longer Exotic; can't take capacity-changing attachments.`,
        aka: ['Street Destroyer', 'Rostovi Ulicni Unistitelj'],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Rifles and machine guns
// ---------------------------------------------------------------------------------------------------------------

const ASSAULT_RIFLES: Weapon[] = [
    w({
        id: 'assault-rifle', name: 'Assault Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 500, price: 'Expensive',
        text: `Core weapon type. ${AUTO4} 3 attachment slots. Extended Magazine 35, Drum 45. Poor 100eb, Excellent 1,000eb.`,
        sources: [s('core', '341'), s('nmi', '7')],
    }),
    w({
        id: 'rhinemetall-emg-86-railgun', name: 'Rhinemetall EMG-86 Railgun', type: 'Assault Rifle', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Exotic'],
        text: 'Fired with **Heavy Weapons**. No Autofire, no Aimed Shots. Ignores armour **below SP11** entirely (higher SP works as normal). Reloading takes two Actions over two Turns. BODY 11+ unless mounted.',
        sources: [s('core', '349'), s('nmi', '7')],
    }),
    w({
        id: 'tsunami-arms-helix', name: 'Tsunami Arms Helix', type: 'Assault Rifle', skill: 'Autofire', dmg: '—', rof: 1, mag: 40, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Exotic'],
        text: 'Autofire only, with the Autofire Skill: no single shots or Aimed Shots. Each attack spends **20** bullets; damage is 2d6 × the amount you beat the DV by, up to **×5**. Reloading takes two Actions over two Turns. BODY 11+ unless mounted.',
        sources: [s('core', '349'), s('nmi', '7')],
    }),
    w({
        id: 'chadran-arms-jungle-reaper', name: 'Chadran Arms Jungle Reaper', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: `Core's example of a Poor Assault Rifle. ${AUTO4}`,
        sources: [s('core', '342'), s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'militech-ronin', name: 'Militech Ronin', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 500, price: 'Expensive',
        text: `Core's example of a Standard Assault Rifle. ${AUTO4}`,
        sources: [s('core', '342'), s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'militech-dragon', name: 'Militech Dragon', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: `Core's example of an Excellent Assault Rifle. ${AUTO4}`,
        sources: [s('core', '342'), s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'stolbovoy-st-5', name: 'Stolbovoy St-5', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 35, hands: 2, concealable: false, slots: 0, ammo: 'Rifle',
        cost: 1100,
        text: `Old Guns Never Die's worked example of converting a 2020 gun: Smartgun Link (2 slots) and Extended Magazine (1). ${AUTO4} Not the same gun as 12 Days of Gunmas' Stolbovoy ST-5 Assault Rifle.`,
        sources: [s('old-guns', '3'), s('ir1', '4')],
    }),
    w({
        id: 'stolbovoy-st-5-assault-rifle', name: 'Stolbovoy ST-5 Assault Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: `While it's jammed, pulling the trigger has a 50% chance to fire normally; either way the jam clears (a miss wastes the Action). ${AUTO4}`,
        sources: [s('ir2', '62'), s('nmi', '7'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic (so the "still loads Non-Basic ammo" line is gone).`,
    }),
    w({
        id: 'arasaka-waa-bullpup-assault-weapon', name: 'Arasaka WAA Bullpup Assault Weapon', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 35, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive',
        text: `Comes with a Smartgun Link. ${AUTO4}`,
        sources: [s('ir2', '59'), s('dgd', '144'), s('nmi', '7'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic; magazine 35 (was 30).`,
        aka: ['Arasaka WAA Bullpup Assault Rifle'],
    }),
    w({
        id: 'sternmeyer-m-02-heavy-rifle', name: 'Sternmeyer M-02 Heavy Rifle', type: 'Assault Rifle', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 80, hands: 2, concealable: false, slots: 2, ammo: 'Own AP trounds (500eb a drum of 80)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Fired with **Heavy Weapons**. Single shots only. Fires only its own Armor-Piercing trounds: 500eb a drum of 80. **2 attachment slots, scopes only.**',
        sources: [s('ir3', '29'), s('nmi', '7'), s('rebalance', '2')],
        errata: `${REBALANCE}: still Exotic, but 2 attachment slots for scopes.`,
    }),
    w({
        id: 'everest-ventureware-sportmaster', name: 'Everest VentureWare SportMaster', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '3d6', rof: 1, mag: 25, hands: 2, concealable: false, ammo: 'Small Game',
        cost: 50, price: 'Costly',
        text: 'Small Game ammo only. No Autofire or Suppressive Fire.',
        sources: [s('bc-plus', '3'), s('ir4', '11'), s('nmi', '7')],
    }),
    w({
        id: 'everest-ventureware-survivalmaster', name: 'Everest VentureWare SurvivalMaster', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 5, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'Single shots only. Can\'t be Tech Upgraded. Takes 1 minute to strip into its own hollow stock (then concealable) or to put back together. (Its table says magazine 25; the text gives a 5-round internal magazine.)',
        sources: [s('bc-plus', '3'), s('ir4', '11'), s('nmi', '7')],
    }),
    w({
        id: 'darra-polytechnic-binary', name: 'Darra Polytechnic Binary', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, slots: 1, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive',
        text: `Comes with a Grenade Launcher Underbarrel. ${AUTO4}`,
        sources: [s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'militech-ronin-hyperlight-assault', name: 'Militech Ronin Hyperlight Assault', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 35, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rifle',
        cost: 600, price: 'Expensive', tags: ['Excellent'],
        text: `Comes with an Extended Magazine. Single shots deal **4d6**. ${AUTO4}`,
        sources: [s('ir5', '43'), s('nmi', '7')],
    }),
    w({
        id: 'sternmeyer-m-95a4-assault-weapon', name: 'Sternmeyer M-95A4 Assault Weapon', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 45, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 1600, price: 'Very Expensive', tags: ['Excellent'],
        text: `Comes with a Drum Magazine and a Sniping Scope. ${AUTO4}`,
        sources: [s('ir5', '44'), s('nmi', '7')],
    }),
    w({
        id: 'militech-mountain-goat-rifle', name: 'Militech Mountain Goat Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 1550, price: 'Very Expensive', tags: ['Excellent', 'Mercenary'],
        text: 'Comes with a Smartgun Link and a Sniping Scope. Autofire (Assault Rifle 4) and Suppressive Fire. Range table: Battle Rifle. Mercenary Level gear.',
        sources: [s('sof', '117'), s('nmi', '7')],
    }),
    w({
        id: 'hello-cutie-gun-gun-friend-friend', name: 'Hello Cutie Gun-Gun Friend-Friend', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: `${AUTO4} An Action fits or removes a one-handed ranged weapon (concealable or not) inside its frame, hidden without a Check and drawn or stowed with no Action. While that weapon is popped up, the rifle's trigger fires it instead. Attachments don't carry over; each is reloaded separately.`,
        sources: [s('cutiemas', '4'), s('nmi', '3')],
    }),
    w({
        id: 'arasaka-hjsh-18-masamune', name: 'Arasaka HJSH-18 Masamune', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 24, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Power'],
        text: 'A **Power** weapon (built-in Power Rebuild). Single shots spend 3 rounds for **5d6** (fewer left: empties it for 4d6). Autofire (4).',
        sources: [s('mk', '32'), s('nmi', '7')],
    }),
    w({
        id: 'arasaka-prototype-variable-assault-rifle', name: 'Arasaka Prototype Variable Assault Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle / Battery',
        cost: 15000, price: 'Super Luxury', tags: ['Excellent'],
        text: `${AUTO4} **Railgun** mode (switch before Initiative, out of combat, or with an Action): no Autofire or Aimed Shots, ignores armour **below SP7** entirely, and each shot costs a bullet and a battery charge (8 a pack, reloaded with its own Action). Without a charge it fires as a normal Excellent Assault Rifle. Each of its two conversion parts missing: −5,000eb; the parts and the base gun are 5,000eb each on their own.`,
        sources: [s('bc', '102'), s('nmi', '7')],
        errata: `${BC15}: no longer Exotic.`,
        aka: ['AVAR', 'AVAR Prototype'],
    }),
    w({
        id: 'pursuit-security-crowd-buster', name: 'Pursuit Security Crowd Buster', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, ammo: 'Rifle / Battery',
        cost: 2000, price: 'Very Expensive',
        text: `${AUTO4} **Sonic** mode (an Action, single shot, battery instead of bullets): a hit means \`DV15 Resist Torture/Drugs\` or Damaged Ear, and you suffer Damaged Ear too without ear protection. Comes with Auto Level Dampening Ear Protectors.`,
        sources: [s('bc', '116'), s('nmi', '7')],
        errata: `${BC15}: no longer Exotic; cost 2,000eb (Very Expensive), was 5,000eb.`,
    }),
    w({
        id: 'sternmeyer-m-04-variable-assault', name: 'Sternmeyer M-04 Variable Assault', type: 'Assault Rifle', skill: 'Shoulder Arms / Heavy Weapons', dmg: '5d6 / 6d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Rifle / Grenade',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Poor', 'Combination'],
        text: 'Combination: an assault rifle (20 rounds, Autofire (4), Suppressive) and a grenade launcher (2 grenades, Heavy Weapons, fires Non-Basic grenades). Separate magazines, each reloaded with its own Action. A jam in either mode locks both until cleared. **2 attachment slots, scopes only.**',
        sources: [s('bc', '119'), s('nmi', '9')],
        errata: `${BC15}: still Exotic, but 2 attachment slots for scopes.`,
    }),
    w({
        id: 'superchrome-glam-rifle', name: 'Superchrome Glam Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Style'],
        text: `${AUTO4} Carried openly: **+2 Wardrobe & Style** (once; doesn't stack with other style weapons).`,
        sources: [s('bc', '120'), s('nmi', '7')],
        errata: `${BC15}: no longer Exotic.`,
    }),
    w({
        id: 'techtronika-russia-bmg-500', name: 'Techtronika Russia BMG-500', type: 'Assault Rifle', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 500, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: `Single shots use **Heavy Weapons**. ${AUTO4} BODY 11+ unless mounted; deploying its bipod (an Action) counts as mounted until you move. (Solo of Fortune's Silver Edition is a different gun.)`,
        sources: [s('bc', '122'), s('nmi', '7')],
    }),
];

const MACHINE_GUNS: Weapon[] = [
    w({
        id: 'militech-mk-27-lmg', name: 'Militech MK.27 LMG', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 80, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1400, price: 'Very Expensive', tags: ['Mercenary'],
        text: 'Autofire (Machine Gun 4) and Suppressive Fire. Range table: Assault Rifle. Reloading takes two Actions. BODY 10+ unless mounted or Prone. Takes attachments as an Assault Rifle. Mercenary Level gear.',
        sources: [s('sof', '117'), s('nmi', '8')],
    }),
    w({
        id: 'midnight-arms-midnight-assault-hb', name: 'Midnight Arms Midnight Assault HB', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 60, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 3000, price: 'Luxury', tags: ['Mercenary'],
        text: 'Autofire (Machine Gun 5) and Suppressive Fire. Range table: Marksman Rifle. BODY 11+ unless mounted or Prone. Takes attachments as an Assault Rifle. Mercenary Level gear.',
        sources: [s('sof', '117'), s('nmi', '8')],
    }),
    w({
        id: 'techtronika-russia-bmg-500-silver-edition', name: 'Techtronika Russia BMG-500 (Silver Edition)', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 500, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 3000, price: 'Luxury', tags: ['Mercenary'],
        text: 'Autofire (Assault Rifle 5) and Suppressive Fire. Range table: Assault Rifle. BODY 11+ unless mounted or Prone. Takes attachments as an Assault Rifle. Mercenary Level gear. Not Black Chrome\'s BMG-500.',
        sources: [s('sof', '118'), s('nmi', '8')],
    }),
    w({
        id: 'metacorp-chaingun-victoria', name: 'MetaCorp Chaingun "Victoria"', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 100, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 4000, price: 'Luxury', tags: ['Excellent', 'Mercenary'],
        text: 'Autofire (Machine Gun 5) and Suppressive Fire only, **20** bullets each. Range table: Battle Rifle. Reloading takes two Actions. BODY 12+ unless mounted. Takes attachments as an Assault Rifle. Mercenary Level gear.',
        sources: [s('sof', '116'), s('nmi', '8')],
    }),
    w({
        id: 'tsunami-arms-helix-citrus-edition', name: 'Tsunami Arms Helix (Citrus Edition)', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 40, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Mercenary'],
        text: 'Autofire (Machine Pistol 5) only, plus Suppressive Fire. Range table: Carbine. Reloading takes two Actions. BODY 11+ unless mounted. Takes attachments as an Assault Rifle. Mercenary Level gear.',
        sources: [s('sof', '118'), s('nmi', '8')],
    }),
    w({
        id: 'scatter-ratter', name: 'Scatter Ratter', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 2, mag: 56, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 2552, price: 'Very Expensive', tags: ['Poor', 'Mercenary'],
        text: 'ROF 2. Autofire (SMG 5) and Suppressive Fire. Range table: SMG. No single shots the Turn after it autofires; it counts as Excellent the Turn after a single shot. BODY 8+ unless mounted. Takes attachments as an Assault Rifle. Mercenary Level gear.',
        sources: [s('sof', '118'), s('nmi', '8')],
    }),
];

const SNIPER_RIFLES: Weapon[] = [
    w({
        id: 'sniper-rifle', name: 'Sniper Rifle', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 500, price: 'Expensive',
        text: 'Core weapon type. 3 attachment slots. Extended Magazine 8, Drum 12. Poor 100eb, Excellent 1,000eb.',
        sources: [s('core', '341'), s('nmi', '8')],
    }),
    w({
        id: 'gunmart-snipe-starr', name: 'GunMart Snipe-Starr', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Core\'s example of a Poor Sniper Rifle (there, the "Snipe-Star").',
        sources: [s('core', '342'), s('ir5', '44'), s('nmi', '8')],
        aka: ['GunMart Snipe-Star'],
    }),
    w({
        id: 'nomad-long-rifle', name: 'Nomad Long Rifle', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 500, price: 'Expensive',
        text: 'Core\'s example of a Standard Sniper Rifle.',
        sources: [s('core', '342'), s('ir5', '44'), s('nmi', '8')],
    }),
    w({
        id: 'arasaka-wss-sniper-system', name: 'Arasaka WSS Sniper System', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Sniper Rifle (there, the WSSA Sniper System).',
        sources: [s('core', '342'), s('ir5', '44'), s('nmi', '8')],
        aka: ['Arasaka WSSA Sniper System'],
    }),
    w({
        id: 'everest-ventureware-kodiak-hunter', name: 'Everest VentureWare Kodiak Hunter', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 100, price: 'Premium', tags: ['Excellent'],
        text: 'Bolt action: an Action between shots. No magazine attachments.',
        sources: [s('ir5', '44'), s('nmi', '8')],
    }),
    w({
        id: 'militech-ninja-sniper', name: 'Militech Ninja Sniper', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 2, ammo: 'Rifle',
        cost: 600, price: 'Expensive',
        text: 'Comes with a Silencer.',
        sources: [s('ir5', '44'), s('nmi', '8')],
    }),
    w({
        id: 'towa-type-00-kai', name: 'Towa Type-00-Kai', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Comes with a Smartgun Link.',
        sources: [s('ir5', '44'), s('nmi', '8')],
    }),
    w({
        id: 'nomad-pneumatic-bolt-gun', name: 'Nomad Pneumatic Bolt Gun', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 8, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'Fires arrows instead of bullets (Shoulder Arms, **4d6**) and takes every Non-Basic arrow despite being Exotic.',
        sources: [s('ir2', '61'), s('dgd', '145'), s('nmi', '8')],
    }),
    w({
        id: 'sanroo-hello-cutie-1truluv', name: 'Sanroo Hello Cutie 1TruLuv', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Comes with a Sniping Scope, an Infrared Nightvision Scope and a built-in Agent running a pseudo-AI girlfriend (removing it destroys both). Takes Non-Basic ammo. After 10 kills together it bonds and counts as **Excellent**, unless you upset it (damage it, neglect it, load Junk ammo, fire other sniper rifles) until you make amends.',
        sources: [s('bc-plus', '4'), s('ir4', '12'), s('nmi', '8')],
    }),
    w({
        id: 'midnight-arms-dawnmaker-amr', name: 'Midnight Arms Dawnmaker AMR', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 2300, price: 'Very Expensive', tags: ['Excellent', 'Mercenary'],
        text: 'Fired with **Heavy Weapons**. Comes with an Infrared Nightvision Scope, a Smartgun Link and a Sniper Rifle Rechamber (6d6). Range table: Anti-materiel Rifle. Mercenary Level gear.',
        sources: [s('sof', '117'), s('nmi', '8')],
    }),
    w({
        id: 'tsunami-arms-deathwind-railgun', name: 'Tsunami Arms "Deathwind" Railgun', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 12000, price: 'Super Luxury', tags: ['Excellent', 'Mercenary'],
        text: 'Fired with **Heavy Weapons**. Fixed Smartgun Link needing two Interface Plugs or Subdermal Grips, a Sniper Rifle Rechamber and a Scout Barrel (range table: Scout Rifle). Ignores armour **below SP12** entirely. No Aimed Shots. Every third shot within 30 seconds makes it Poor until vented (an Action). Reloading takes two Actions. BODY 14, or 12 while Prone. No capacity attachments. Mercenary Level gear.',
        sources: [s('sof', '119'), s('nmi', '8')],
    }),
    w({
        id: 'techtronika-spt32-grad', name: 'Techtronika SPT32 Grad', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Excellent', 'Power'],
        text: 'A **Power** weapon (built-in Power Rebuild). Takes Non-Basic ammo. Bolt action: an Action between shots.',
        sources: [s('mk', '33'), s('nmi', '8')],
    }),
    w({
        id: 'tsunami-arms-nekomata', name: 'Tsunami Arms Nekomata', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 1, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Tech'],
        text: 'A **Tech** weapon: its Tech Rebuild takes 2 of its 3 slots. Charged, it sees outlines through, and fires through, Thin **and Thick** cover.',
        sources: [s('mk', '34'), s('nmi', '8')],
    }),
    w({
        id: 'superchrome-javelin', name: 'Superchrome Javelin', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Style'],
        text: 'Carried openly: **+2 Wardrobe & Style** (once; doesn\'t stack with other style weapons).',
        sources: [s('bc', '120'), s('nmi', '8')],
        errata: `${BC15}: no longer Exotic.`,
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Bows and crossbows
// ---------------------------------------------------------------------------------------------------------------

const ARCHERY = 'Loading is part of the attack, so it never needs a Reload Action.';

const BOWS: Weapon[] = [
    w({
        id: 'bow', name: 'Bow', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 100, price: 'Premium',
        text: `Core weapon type (Bows & Crossbows). ${ARCHERY} Basic arrows can be recovered after the fight. 3 attachment slots. Poor 50eb, Excellent 500eb.`,
        sources: [s('core', '341'), s('nmi', '8')],
    }),
    w({
        id: 'gunmart-sherwood', name: 'GunMart Sherwood', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Arrow',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: 'Core\'s example of a Poor Bow.',
        sources: [s('core', '342'), s('ir5', '45'), s('nmi', '9')],
    }),
    w({
        id: 'eagletech-tomcat', name: 'Eagletech Tomcat', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 100, price: 'Premium',
        text: 'Core\'s example of a Standard Bow.',
        sources: [s('core', '342'), s('ir5', '45'), s('nmi', '9')],
    }),
    w({
        id: 'eagletech-bearcat', name: 'Eagletech Bearcat', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Arrow',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Bow.',
        sources: [s('core', '342'), s('ir5', '45'), s('nmi', '8')],
    }),
    w({
        id: 'arasaka-origami', name: 'Arasaka Origami', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 200, price: 'Premium',
        text: 'Folds or unfolds with no Action; concealable while folded.',
        sources: [s('ir5', '44'), s('nmi', '8')],
    }),
    w({
        id: 'eagletech-tigercat', name: 'Eagletech Tigercat', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Arrow',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Comes with a Smartgun Link.',
        sources: [s('ir5', '45'), s('nmi', '9')],
    }),
    w({
        id: 'gunmart-hawks-eye', name: "GunMart Hawk's Eye", type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Arrow',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Folds like the Origami (no Action); concealable while folded.',
        sources: [s('ir5', '45'), s('nmi', '9')],
    }),
    w({
        id: 'scarlet-blackbow', name: 'Scarlet Blackbow', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Arrow',
        cost: 50, price: 'Costly', tags: ['Exotic', 'Poor'],
        text: 'Comes with 6 Rubber Arrows. On a Critical Failure it\'s destroyed beyond repair and its battery zaps you for **6d6** (armour applies).',
        sources: [s('ir3', '73'), s('nmi', '9')],
    }),
];

const CROSSBOWS: Weapon[] = [
    w({
        id: 'crossbow', name: 'Crossbow', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 100, price: 'Premium',
        text: `Core weapon type (Bows & Crossbows). ${ARCHERY} Basic arrows can be recovered after the fight. 3 attachment slots. Poor 50eb, Excellent 500eb.`,
        sources: [s('core', '341'), s('nmi', '8')],
    }),
    w({
        id: 'gunmart-hunter', name: 'GunMart Hunter', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Arrow',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: 'Core\'s example of a Poor Crossbow.',
        sources: [s('core', '342'), s('ir5', '46'), s('nmi', '9')],
    }),
    w({
        id: 'eagletech-stryker', name: 'Eagletech Stryker', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow',
        cost: 100, price: 'Premium',
        text: 'Core\'s example of a Standard Crossbow (there, the "Striker").',
        sources: [s('core', '342'), s('ir5', '45'), s('nmi', '8')],
        aka: ['Eagletech Striker'],
    }),
    w({
        id: 'eagletech-scorpion', name: 'Eagletech Scorpion', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Arrow',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Crossbow.',
        sources: [s('core', '342'), s('ir5', '45'), s('nmi', '8')],
    }),
    w({
        id: 'eagletech-arbelest', name: 'Eagletech Arbelest', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Arrow',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Comes with a Smartgun Link.',
        sources: [s('ir5', '45'), s('nmi', '8')],
    }),
    w({
        id: 'everest-ventureware-mountaineer', name: 'Everest VentureWare Mountaineer', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, slots: 2, ammo: 'Arrow',
        cost: 200, price: 'Premium',
        text: 'Comes with a Grapple Gun Underbarrel.',
        sources: [s('ir5', '45'), s('nmi', '9')],
    }),
    w({
        id: 'gunmart-midnight-hunter', name: 'GunMart Midnight Hunter', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Arrow',
        cost: 550, price: 'Expensive', tags: ['Poor'],
        text: 'Comes with an Infrared Nightvision Scope.',
        sources: [s('ir5', '46'), s('nmi', '9')],
    }),
    w({
        id: 'eagletech-survivalist', name: 'Eagletech Survivalist', type: 'Crossbow', skill: 'Archery', dmg: '4d6 / 5d6', rof: 1, hands: 2, concealable: false, ammo: 'Arrow / Rifle',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Combination'],
        text: 'Combination: a crossbow and a rifle mode (**5d6**, 10 Rifle rounds, single shots only, still fired with Archery). Both modes have a built-in Sniping Scope and take Non-Basic ammo.',
        sources: [s('bc', '103'), s('nmi', '7, 9')],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Grenade and rocket launchers (the grenades and rockets are in ammo.ts)
// ---------------------------------------------------------------------------------------------------------------

const GRENADE_LAUNCHERS: Weapon[] = [
    w({
        id: 'grenade-launcher', name: 'Grenade Launcher', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, ammo: 'Grenade',
        cost: 500, price: 'Expensive',
        text: 'Core weapon type. Explosive: hits a 10 × 10 m area. 3 attachment slots. Extended Magazine 4, Drum 6. Poor 100eb, Excellent 1,000eb.',
        sources: [s('core', '341'), s('nmi', '9')],
    }),
    w({
        id: 'militech-cowboy-u-56', name: 'Militech "Cowboy" U-56 Grenade Launcher', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 2, mag: 4, hands: 2, concealable: false, ammo: 'Grenade',
        cost: 5000, price: 'Luxury', tags: ['Exotic'],
        text: '**ROF 2**, holds 4, and fires every kind of grenade despite being Exotic. Reloading takes two Actions over two Turns. BODY 11+ unless mounted.',
        sources: [s('core', '349'), s('nmi', '9')],
        aka: ['Cowboy U-56'],
    }),
    w({
        id: 'towa-manufacturing-type-g', name: 'Towa Manufacturing Type-G', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Poor', ammo: 'Grenade',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Core\'s example of a Poor Grenade Launcher.',
        sources: [s('core', '342'), s('ir5', '46'), s('nmi', '9')],
    }),
    w({
        id: 'militech-mini-grenade', name: 'Militech Mini-Grenade', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, ammo: 'Grenade',
        cost: 500, price: 'Expensive',
        text: 'Core\'s example of a Standard Grenade Launcher.',
        sources: [s('core', '342'), s('ir5', '46'), s('nmi', '9')],
    }),
    w({
        id: 'tsunami-arms-type-18', name: 'Tsunami Arms Type-18', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Grenade',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Grenade Launcher.',
        sources: [s('core', '342'), s('ir5', '47'), s('nmi', '9')],
    }),
    w({
        id: 'gunmart-porta-morta', name: 'GunMart Porta-Morta', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 6, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Grenade',
        cost: 600, price: 'Expensive', tags: ['Poor'],
        text: 'Comes with a Drum Magazine.',
        sources: [s('ir5', '46'), s('nmi', '9')],
    }),
    w({
        id: 'towa-manufacturing-type-g2', name: 'Towa Manufacturing Type-G*2', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, ammo: 'Grenade',
        cost: 500, price: 'Expensive',
        text: 'Holds two different loads; pick one each shot. No magazine attachments.',
        sources: [s('ir5', '46'), s('nmi', '9')],
        aka: ['Towa Type-G×2'],
    }),
    w({
        id: 'tsunami-arms-type-18-s', name: 'Tsunami Arms Type-18-S', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Grenade',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Comes with a Smartgun Link.',
        sources: [s('ir5', '47'), s('sof', '143'), s('nmi', '9')],
    }),
    w({
        id: 'flare-gun', name: 'Flare Gun', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 1, hands: 1, concealable: false, ammo: 'Grenade or road flare',
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'One-handed. Fires every kind of grenade, plus road flares (no blast; seen 3 miles away fired into the air). Too bulky for popup cyberware.',
        sources: [s('ir3', '27'), s('nmi', '9')],
    }),
    w({
        id: 'pursuit-security-inc-tearjerker', name: 'Pursuit Security Inc. TearJerker', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '—', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Smoke or Teargas Grenade',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'Fires only Smoke or Teargas grenades.',
        sources: [s('ir3', '28'), s('dgd', '145'), s('nmi', '9'), s('rebalance', '2')],
        errata: `${REBALANCE}: no longer Exotic.`,
    }),
    w({
        id: 'highland-defense-stickybomb-launcher', name: 'Highland Defense Stickybomb Launcher', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '—', rof: 2, mag: 8, hands: 1, concealable: false, ammo: 'Sticky Mini C9 Charge',
        cost: 1300, price: 'Very Expensive', tags: ['Mercenary'],
        text: 'ROF 2, one-handed. Fires sticky **Mini C9** charges: a hit plants one (Demolitions, as the Mini C9) that arms after 30 seconds and goes off only by remote. Moving them doesn\'t set them off. No Ammunition Compatibility, range or capacity kits. Mercenary Level gear.',
        sources: [s('sof', '122'), s('nmi', '9')],
        aka: ['HD Stickybomb Launcher'],
    }),
];

const ROCKET_LAUNCHERS: Weapon[] = [
    w({
        id: 'rocket-launcher', name: 'Rocket Launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, ammo: 'Rocket',
        cost: 500, price: 'Expensive',
        text: 'Core weapon type. Explosive: hits a 10 × 10 m area. 3 attachment slots. Extended Magazine 2, Drum 3. Poor 100eb, Excellent 1,000eb.',
        sources: [s('core', '341'), s('nmi', '10')],
    }),
    w({
        id: 'towa-manufacturing-type-r', name: 'Towa Manufacturing Type-R', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rocket',
        cost: 100, price: 'Premium', tags: ['Poor'],
        text: 'Core\'s example of a Poor Rocket Launcher.',
        sources: [s('core', '342'), s('ir5', '47'), s('nmi', '10')],
    }),
    w({
        id: 'militech-urban', name: 'Militech Urban', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, ammo: 'Rocket',
        cost: 500, price: 'Expensive',
        text: 'Core\'s example of a Standard Rocket Launcher.',
        sources: [s('core', '342'), s('ir5', '47'), s('nmi', '10')],
    }),
    w({
        id: 'militech-hotshot-l-atgm', name: 'Militech Hotshot L-ATGM', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rocket',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Core\'s example of an Excellent Rocket Launcher.',
        sources: [s('core', '342'), s('ir5', '47'), s('nmi', '10')],
        aka: ['Militech Hotshot'],
    }),
    w({
        id: 'metacorp-hela-smart-launcher', name: 'MetaCorp Hela Smart Launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, slots: 1, ammo: 'Rocket',
        cost: 1000, price: 'Very Expensive',
        text: 'Comes with a Smartgun Link.',
        sources: [s('ir5', '47'), s('nmi', '10')],
    }),
    w({
        id: 'militech-starshot-l-atgm-n', name: 'Militech Starshot L-ATGM-N', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rocket',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Comes with an Infrared Nightvision Scope.',
        sources: [s('ir5', '47'), s('nmi', '10')],
    }),
    w({
        id: 'towa-manufacturing-type-r2', name: 'Towa Manufacturing Type-R*2', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 2, hands: 2, concealable: false, ammo: 'Rocket',
        cost: 500, price: 'Expensive',
        text: 'Holds two different loads; pick one each shot. Reloading takes two Actions. No magazine attachments.',
        sources: [s('ir5', '47–48'), s('nmi', '10')],
        aka: ['Towa Type-R×2'],
    }),
    w({
        id: 'biotechnica-enviro-launcher', name: 'Biotechnica Enviro-launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, ammo: 'Rocket',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Disposable'],
        text: 'Single use. An Action twists the handle and it decomposes within an hour.',
        sources: [s('ir3', '27'), s('nmi', '10')],
    }),
    w({
        id: 'budgetarms-triple-treat', name: 'BudgetArms Triple Treat', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rocket / Grenade',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Poor'],
        text: 'Fixed Poor Exotic Grenade Launcher Underbarrel. Fires Non-Basic rockets and grenades. (Its table calls it the Triple Threat.)',
        sources: [s('ir3', '27'), s('nmi', '10')],
        aka: ['BudgetArms Triple Threat'],
    }),
    w({
        id: 'midnight-arms-sdf-45', name: 'Midnight Arms SDF-45', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Armor-Piercing Rocket',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Armor-Piercing rockets only, max range 400 m. Fires two at once and you don\'t roll: the GM puts each within 50 m of the target, at least 10 m apart (a Tech Upgrade can\'t change that). Only those who can already dodge bullets may dodge, with `DV15 Evasion`, which puts them outside the blast.',
        sources: [s('ir3', '27'), s('dgd', '144'), s('nmi', '10')],
    }),
    w({
        id: 'militech-archimedes', name: 'Militech Archimedes', type: 'Rocket Launcher', skill: 'Pilot Air Vehicle', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Smart Rocket',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Excellent'],
        text: 'Fired with **Pilot Air Vehicle**. Smart Rockets only, and needs Targeting Scope cyberware. Comes with one Smart Rocket.',
        sources: [s('ir3', '28'), s('nmi', '10')],
        errata: 'Night Market Index v1.24 (updated January 2026): 1,000eb (Very Expensive); Interface RED vol. 3 (2024) printed 5,000eb (Luxury).',
    }),
    w({
        id: 'towa-pocket-launcher', name: 'Towa Pocket Launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: true, quality: 'Poor', ammo: 'Rocket',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Poor'],
        text: 'Telescopes down: concealable while unloaded. (Its table lists a Smartgun Link and unique ammo; the text doesn\'t.)',
        sources: [s('ir3', '29'), s('nmi', '10')],
    }),
    w({
        id: 'gunmart-engage-rocket-launcher', name: 'GunMart Engage Rocket Launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Armor-Piercing Rocket',
        cost: 100, price: 'Premium', tags: ['Exotic', 'Poor'],
        text: 'Armor-Piercing rockets only; comes with one loaded. On a Critical Failure, or if you try to unload it, the rocket goes off centred on the launcher, destroying it beyond repair.',
        sources: [s('bc', '107'), s('nmi', '10')],
    }),
    w({
        id: 'militech-growler', name: 'Militech Growler', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '—', rof: 1, mag: 1, hands: 2, concealable: false, ammo: 'Rocket',
        cost: 10000, price: 'Super Luxury', tags: ['Exotic'],
        text: 'Experimental sonic crowd control: every creature with an organic brain in the blast area makes `DV19 Resist Torture/Drugs` or suffers the **Brain Injury** Critical Injury. (The book doesn\'t say whether the blast also deals damage: GM\'s call.) Reloading takes two Actions over two Turns. BODY 11+ unless mounted.',
        sources: [s('street-stories', '71'), s('nmi', '10')],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Melee and thrown weapons. Melee attacks are `DEX + Melee Weapon + 1d10` and ignore half the target's SP.
// Core sets hands by the actual weapon, not the type: the generic types below give the usual number.
// ---------------------------------------------------------------------------------------------------------------

const THROWN = 'Keeps halving SP when thrown (`DEX + Athletics`).';
const HALF_ROF = 'A throw counts as half of a 2 ROF attack.';

const LIGHT_MELEE: Weapon[] = [
    w({
        id: 'light-melee-weapon', name: 'Light Melee Weapon', type: 'Light Melee Weapon', skill: 'Melee Weapon', dmg: '1d6', rof: 2, hands: 1, concealable: true,
        cost: 50, price: 'Costly',
        text: 'Core weapon type: combat knife, tomahawk. Hands depend on the actual weapon. Poor 20eb, Excellent 100eb.',
        sources: [s('core', '340'), s('nmi', '10')],
    }),
    w({
        id: 'captain-cuddlefish-ultra-snag-em', name: 'Captain Cuddlefish Ultra Snag-em', type: 'Light Melee Weapon', skill: 'Melee Weapon', dmg: '1d6', rof: 2, hands: 1, concealable: true,
        cost: 200, price: 'Premium', tags: ['Exotic'],
        text: 'A plush anime hero that shoots a sticky steel chain: melee attacks from up to **10 m** away. Its Held Item Aimed Shot is at −6 instead of −8, needn\'t deal damage, and puts the item in your hands. Can\'t go in cyberware. Extra outfits 20eb (Everyday) or 50eb (Costly).',
        sources: [s('cutiemas', '3'), s('nmi', '10')],
    }),
    w({
        id: 'stickball-stick', name: 'Stickball Stick', type: 'Light Melee Weapon', skill: 'Melee Weapon', dmg: '1d6', rof: 2, hands: 1, concealable: false,
        cost: 100, price: 'Premium',
        text: 'A Tech-Upgraded metal lacrosse stick with an electromagnet. Can\'t be concealed. No Critical Injuries; damage that would take someone below 1 HP leaves them Unconscious at 1 HP. In a Stickball game, +1d6 damage per electrified ball it carries (max 3d6). Can\'t be coated with poisons.',
        sources: [s('ir4', '34'), s('nmi', '10')],
    }),
];

const MEDIUM_MELEE: Weapon[] = [
    w({
        id: 'medium-melee-weapon', name: 'Medium Melee Weapon', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: false,
        cost: 50, price: 'Costly',
        text: 'Core weapon type: baseball bat, crowbar, machete. Hands depend on the actual weapon. Poor 20eb, Excellent 100eb.',
        sources: [s('core', '340'), s('nmi', '10')],
    }),
    w({
        id: 'stun-baton', name: 'Stun Baton', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: false,
        cost: 100, price: 'Premium', tags: ['Exotic'],
        text: 'One-handed. Damage that would take someone below 1 HP leaves them **Unconscious at 1 HP** instead. No Critical Injuries, no ablation.',
        sources: [s('core', '349'), s('nmi', '10')],
    }),
    w({
        id: 'imi-chainknife', name: 'IMI Chainknife', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6 / 4d6', rof: 1, hands: 1, concealable: false,
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'ROF 1. An Action revs it: it\'s then an **Excellent** one-handed Exotic Very Heavy Melee Weapon (4d6) until dropped, stowed or revved down (an Action).',
        sources: [s('ir2', '59'), s('dgd', '144'), s('nmi', '10, 11')],
    }),
    w({
        id: 'centurion-essentials-thermal-dagger', name: 'Centurion Essentials Thermal Dagger', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: true, quality: 'Excellent',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Excellent'],
        text: 'Anyone or anything it hits is **Strongly On Fire**. Engraving +10eb.',
        sources: [s('ir5', '98'), s('nmi', '10')],
        aka: ['CE Thermal Dagger'],
    }),
    w({
        id: 'white-hornet-tanto', name: 'White Hornet Tanto', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: true,
        cost: 500, price: 'Expensive', tags: ['Exotic'],
        text: 'Damage that would drop someone below 1 HP can leave them Unconscious at 1 HP instead, if you choose.',
        sources: [s('bc', '93'), s('nmi', '10')],
    }),
    w({
        id: 'faisals-magna-knuckles', name: "Faisal's Magna Knuckles", type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: false, ammo: 'Battery',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Hit someone twice in one Turn: `DV15 Cybertech` or the GM picks 2 of their cyberware, dead for 1 minute (cyberlimbs act as dismembered). Each such Check uses a battery charge (8 a pack, 50eb, recharged in an hour); flat, it still works as knuckles.',
        sources: [s('bc', '96'), s('nmi', '10')],
    }),
    w({
        id: 'pursuit-security-bouncer', name: 'Pursuit Security Bouncer', type: 'Medium Melee Weapon', skill: 'Melee Weapon / Handgun', dmg: '2d6 / —', rof: 2, hands: 1, concealable: false, ammo: 'Battery',
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Combination'],
        text: `Worn on the hand. Combination of a **Stun Baton** and a **Microwaver** (aim the forearm; ROF 1); every swing or pulse uses a battery charge, and when it's flat neither works. ${BATTERY} On or off: an Action. Hand options under it are blocked (Cyberfingers, Scratchers and Rippers excepted). Can't go in popup cyberware.`,
        sources: [s('bc', '97'), s('nmi', '4, 10')],
    }),
    w({
        id: 'slamdance-fangfist', name: 'SlamDance FangFist', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6 / 4d6', rof: 2, hands: 1, concealable: true, quality: 'Excellent',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Excellent'],
        text: 'A blade glove, concealable with the blades retracted. On the Turn you draw it, it\'s an Excellent Exotic **Very Heavy** Melee Weapon (4d6, ROF 1) for that Turn only. Blades out, that hand can do nothing else; cyberware in the hand is blocked while it\'s worn. Retracting, or putting it on or off: an Action each.',
        sources: [s('bc', '98'), s('nmi', '10, 11')],
    }),
    w({
        id: 'kendachi-mono-star', name: 'Kendachi Mono-Star', type: 'Medium Melee Weapon', skill: 'Melee Weapon / Athletics', dmg: '2d6', rof: 2, hands: 1, concealable: true,
        cost: 500, price: 'Expensive', tags: ['Exotic', 'Thrown'],
        text: `A mono-shuriken, for melee or throwing. ${THROWN} ${HALF_ROF} Thrown, a Foreign Object Critical Injury also makes them roll again until they get a different one, and they suffer that too.`,
        sources: [s('bc', '101'), s('nmi', '10, 11')],
    }),
    w({
        id: 'hello-cutie-thundercat-bat', name: 'Hello Cutie Thundercat Bat', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 2, concealable: false, quality: 'Excellent',
        cost: 750, price: 'Expensive', tags: ['Excellent'],
        text: 'A two-handed Excellent **Stun Baton** (Unconscious at 1 HP instead of below it; no Critical Injuries or ablation). A target hit makes `DV15 Resist Torture/Drugs` or suffers Damaged Ear (no bonus damage); so do you on each hit, without ear protection.',
        sources: [s('cutiemas', '6'), s('nmi', '10')],
    }),
];

const HEAVY_MELEE: Weapon[] = [
    w({
        id: 'heavy-melee-weapon', name: 'Heavy Melee Weapon', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 100, price: 'Premium',
        text: 'Core weapon type: lead pipe, sword, spiked bat (and the GM\'s call for anything similar, like a bronze khopesh). Hands depend on the actual weapon. Poor 50eb, Excellent 500eb.',
        sources: [s('core', '340'), s('nmi', '11')],
    }),
    w({
        id: 'sword-of-arvish', name: 'Sword of Arvish', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false, quality: 'Poor',
        cost: 50, price: 'Costly', tags: ['Exotic', 'Poor'],
        text: 'Elflines Online merchandise. On a Critical Failure, instead of jamming, you suffer Crushed Fingers in the hand holding it.',
        sources: [s('ir3', '73'), s('nmi', '11')],
    }),
    w({
        id: 'kendachi-mono-wakizashi', name: 'Kendachi Mono-Wakizashi', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'With its biometric key, ignores armour **below SP7** entirely (higher SP works as normal). Without the key it\'s just an Exotic Heavy Melee Weapon.',
        sources: [s('bc', '93'), s('nmi', '11')],
    }),
    w({
        id: 'kendachi-mono-guard', name: 'Kendachi Mono-Guard', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: true,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'A short monowhip. If it causes the Foreign Object Critical Injury, roll for a different Critical Injury instead.',
        sources: [s('bc', '96'), s('nmi', '11')],
        errata: `${BC15}: the Foreign Object wording corrected (roll for a different Critical Injury).`,
    }),
    w({
        id: 'everest-ventureware-utility-tomahawk', name: 'Everest VentureWare Utility Tomahawk', type: 'Heavy Melee Weapon', skill: 'Melee Weapon / Athletics', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 100, price: 'Premium', tags: ['Exotic', 'Thrown'],
        text: `Ice tool, crowbar, machete and throwing axe in one. ${THROWN}`,
        sources: [s('bc', '101'), s('nmi', '11')],
        aka: ['Utility Tomahawk'],
    }),
    w({
        id: 'ranger-combat-boomerang', name: 'Ranger Combat Boomerang', type: 'Heavy Melee Weapon', skill: 'Athletics', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Thrown'],
        text: `Thrown only: can't be used in melee. ${THROWN} ${HALF_ROF} With Targeting Scope cyberware it comes back at the start of your next Turn: catch it with a free hand (no Action), or it lands nearby.`,
        sources: [s('bc', '100'), s('nmi', '11')],
    }),
];

const VERY_HEAVY_MELEE: Weapon[] = [
    w({
        id: 'very-heavy-melee-weapon', name: 'Very Heavy Melee Weapon', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false,
        cost: 500, price: 'Expensive',
        text: 'Core weapon type: chainsaw, sledgehammer, helicopter blades, naginata. ROF 1. Hands depend on the actual weapon (BODY 8+ wields a two-hander in one hand). Poor 100eb, Excellent 1,000eb. (Core\'s Night Market table prices it at 100eb.)',
        sources: [s('core', '340'), s('nmi', '11')],
    }),
    w({
        id: 'kendachi-mono-three', name: 'Kendachi Mono-Three', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent',
        cost: 5000, price: 'Luxury', tags: ['Exotic', 'Excellent'],
        text: 'A crystal-bladed katana. With its biometric key, ignores armour **below SP11** entirely (higher SP works as normal). Without the key it\'s just an Excellent two-handed Exotic Very Heavy Melee Weapon. Any colour of hilt laser at no extra cost.',
        sources: [s('core', '348'), s('nmi', '11')],
    }),
    w({
        id: 'slamdance-ballistic-harpoon', name: 'SlamDance Ballistic Harpoon', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon / Heavy Weapons', dmg: '4d6', rof: 1, hands: 2, concealable: false,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'Can be fired once (Heavy Weapons, Bow & Crossbow range table), still ignoring half armour. Reloading a recovered harpoon is an Action.',
        sources: [s('ir3', '29'), s('nmi', '9, 11')],
    }),
    w({
        id: 'arasaka-weeping-reaver-katana', name: 'Arasaka Weeping Reaver Katana', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Arasaka fluid canisters (100eb each)',
        cost: 5000, price: 'Luxury', tags: ['Exotic', 'Excellent'],
        text: 'Three chambers for fluid canisters (100eb each; reloading one is an Action). Once a minute, an Action coats the blade in up to three **different** loaded fluids for 1 minute each; the same fluid twice does nothing. **Arasaka Fire**: damage through armour sets them alight, 2 to HP at the end of each of their Turns until they put it out. **Arasaka Acid**: ablates armour by 2. **Arasaka Wound Salt**: a Foreign Object Critical Injury makes them roll again until they get a different one, and suffer that too (no Bonus Damage).',
        sources: [s('bc', '91'), s('nmi', '11')],
        aka: ['Arasaka Weeping Reaver'],
    }),
    w({
        id: 'kendachi-mono-katana', name: 'Kendachi Mono-Katana', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'With its biometric key, ignores armour **below SP7** entirely (higher SP works as normal). Without the key it doesn\'t vibrate: just an Exotic Very Heavy Melee Weapon.',
        sources: [s('bc', '92'), s('nmi', '11')],
    }),
    w({
        id: 'solo-wolf-and-bot-mono-katana', name: 'Solo Wolf and Bot Mono-Katana', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor',
        cost: 100, price: 'Premium', tags: ['Exotic', 'Poor'],
        text: 'A toy replica of a green Mono-Katana: no key, no armour bypass. Telling it from the real thing takes `DV13 Perception` or Weaponstech.',
        sources: [s('bc', '92'), s('nmi', '11')],
    }),
    w({
        id: 'rostovic-kleaver', name: 'Rostović Kleaver', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6 / 5d6', rof: 1, hands: 2, concealable: false, ammo: 'Battery packs (3 × 50eb per charge)',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'BODY 11+ to wield, and never one-handed. Charging: an Action and three fresh 50eb battery packs (burned out by it; loaded only while uncharged, an Action), then 1 minute (20 Rounds) heating up. Charged for exactly 5 minutes: **5d6**, ignores armour **below SP11** entirely, and anyone or anything hit is Mildly On Fire. Let go of it while heating or charged and it melts into whatever it touches: destroyed.',
        sources: [s('bc', '94'), s('nmi', '11')],
        aka: ['Rostovi Kleaver'],
    }),
    w({
        id: 'zhirafa-rhinocefist', name: 'Zhirafa Rhinocefist', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon / Brawling', dmg: '4d6', rof: 1, hands: 1, concealable: false, quality: 'Excellent',
        cost: 1000, price: 'Very Expensive', tags: ['Exotic', 'Excellent'],
        text: 'Worn over the arm and connected by Interface Plugs (on or off: an Action). Your Brawling always deals **4d6**. An Action turns it into an Excellent Exotic Very Heavy Melee Weapon (that hand can\'t hold anything) and back. Options in the arm underneath are blocked. Repairing it when destroyed: `DV13 Weaponstech` or Land Vehicle Tech, 6 hours (fail and start again halfway).',
        sources: [s('bc', '95'), s('nmi', '11')],
        errata: `${BC15}: its summary listing corrected to Excellent **Exotic** Very Heavy Melee Weapon.`,
    }),
    w({
        id: 'slamdance-tasmanskiy-klo', name: 'SlamDance Tasmanskiy Klô', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 1, concealable: false, quality: 'Excellent',
        cost: 5000, price: 'Luxury', tags: ['Exotic', 'Excellent'],
        text: 'Triple blades built into a Battleglove: drawn or stowed with no Action; drawn, that hand can do nothing else. **+2** to Interrogation when you threaten with it. The glove has 1 Cyberarm option slot (options cost as in a Cyberarm); options in the arm underneath are blocked. On or off: an Action.',
        sources: [s('bc', '99'), s('nmi', '11')],
        aka: ['SlamDance Tasmanskiy Klo'],
    }),
    w({
        id: 'hello-cutie-hypurr-hammer', name: 'Hello Cutie Hypurr-Hammer', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6 / 5d6', rof: 1, hands: 2, concealable: false,
        cost: 1000, price: 'Very Expensive',
        text: 'Does **not** halve SP. At BODY 9+: **5d6**, and any Critical Injury it causes is rolled twice, you pick. At BODY 8 or less it insults you after every attack (no game effect). Four breeds.',
        sources: [s('cutiemas', '4'), s('nmi', '11')],
    }),
];

const GAUNTLETS: Weapon[] = [
    w({
        id: 'battleglove', name: 'Battleglove', type: 'Gauntlet', skill: 'Brawling', dmg: '—', rof: 2, hands: 1, concealable: false,
        cost: 1000, price: 'Very Expensive', tags: ['Exotic'],
        text: 'A heavy gauntlet with **3 Cyberarm or Cyberlimb option slots**, usable while worn (fitting an option costs the same as in a Cyberarm). Putting it on or off: an Action. Options in the arm underneath are blocked. Can\'t be concealed. Core lists it with the Exotic weapons; it has no damage of its own.',
        sources: [s('core', '347')],
    }),
];

export const WEAPONS: Weapon[] = [
    ...MEDIUM_PISTOLS,
    ...HEAVY_PISTOLS,
    ...VERY_HEAVY_PISTOLS,
    ...SMGS,
    ...HEAVY_SMGS,
    ...SHOTGUNS,
    ...ASSAULT_RIFLES,
    ...MACHINE_GUNS,
    ...SNIPER_RIFLES,
    ...BOWS,
    ...CROSSBOWS,
    ...GRENADE_LAUNCHERS,
    ...ROCKET_LAUNCHERS,
    ...LIGHT_MELEE,
    ...MEDIUM_MELEE,
    ...HEAVY_MELEE,
    ...VERY_HEAVY_MELEE,
    ...GAUNTLETS,
];
