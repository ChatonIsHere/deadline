import type { Ammo, Entry, Weapon } from '../types';

// Corgo's 77 Collection V3, pp. 25–54: the weapon catalog. Book id corgo77; ids end in -c77.
// The collection lists each gun Solo of Fortune 2045 style: a class (a Core type, Poor/Excellent), a range table
// (Solo of Fortune's: Pistol, Long Barrel Pistol, Snubnose Pistol, Carbine, Battle Rifle...), pre-installed
// attachments and mods (which can't be removed, only swapped for an equivalent), and the slots left open.
// Fields: `slots` is the open slots the book prints, given when it isn't 3; `quality` and its tag only when Poor or
// Excellent; a pre-installed Power, Smart or Tech Rebuild tags the gun Power, Smart or Tech. Availability, repairs,
// maintenance and Maker Expertise use the price category, not the price (p. 24). A gun that the Mission Kit also
// prints is the collection's version, which replaces the official one in a 2070s game.

type W = Omit<Weapon, 'kind' | 'category' | 'sources'> & { category?: string; page: string };
const w = ({ page, ...e }: W): Weapon => ({ ...e, kind: 'weapons', category: e.category ?? e.type, sources: [{ book: 'corgo77', page }] });

const BURST2 = 'Single Shot fires a 2-round burst.';
const BURST3 = 'Single Shot fires a 3-round burst.';
const NO_CAP = 'No Capacity modifying attachments.';
const MOVE_RELOAD = 'Reloads without an Action by sacrificing the Move Action, with another hand empty.';
const aimed = (dmg: string) => `Aimed Shots deal +1d6 (${dmg}).`;
const mk = (id: string, name: string) => `The 77 Collection's version of the Mission Kit's [${name}](/compendium/weapons/${id}), which it replaces in a 2070s game.`;

// ---------------------------------------------------------------------------------------------------------------
// Pistols (pp. 25–31)
// ---------------------------------------------------------------------------------------------------------------

const PISTOLS: Weapon[] = [
    w({
        id: 'arasaka-hjke-11-yukimura-c77', name: 'Arasaka HJKE-11 Yukimura', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6 / 2d6', rof: 2, mag: 30, hands: 1, concealable: false, slots: 1, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Smart'],
        text: `Range table: Pistol. Comes with a Pistol Autosear and a Smart Rebuild. Autofire (Machine Pistol 3) and Suppressive Fire. ${BURST3} With fewer than 3 loaded, a Single Shot empties the magazine for 2d6. ${mk('arasaka-hjke-11-yukimura', 'Arasaka HJKE-11 Yukimura')}`,
        page: '25',
    }),
    w({
        id: 'arasaka-jke-x2-kenshin-c77', name: 'Arasaka JKE-X2 Kenshin', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 20, hands: 1, concealable: true, quality: 'Excellent', slots: 1, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent', 'Tech'],
        text: `Range table: Pistol. Comes with a Tech Rebuild. ${BURST2}`,
        page: '25',
    }),
    w({
        id: 'arasaka-hoichi-airgun-c77', name: 'Arasaka Hoichi Airgun', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 12, hands: 1, concealable: false, slots: 1, ammo: 'Non-Basic Arrow',
        cost: 2000, price: 'Very Expensive',
        text: 'Range table: Long Barrel Pistol. Comes with a Foregrip, a Short Scope and a Magrail Kit holding an Infrared Nightvision Scope and a Silencer. **Excellent** while held in two hands. Loads only Non-Basic arrows, in a magazine reloaded like a Very Heavy Pistol\'s; up to 4 arrow types at once, picked each shot. No Pistol Autosear.',
        page: '25',
    }),
    w({
        id: 'arasaka-tamayura-c77', name: 'Arasaka Tamayura', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, slots: 2, ammo: 'Very Heavy Pistol',
        cost: 100, price: 'Premium',
        text: 'Range table: Pistol. Its own Armor-Piercing ammunition costs 20eb (Everyday) per 10 and fits only this gun.',
        page: '25',
    }),
    w({
        id: 'budget-arms-draw-n-quarter-c77', name: 'Budget Arms Draw-N-Quarter', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6 / 5d6', rof: 1, mag: 2, hands: 1, concealable: false, quality: 'Poor', slots: 0, ammo: 'Own ball bearings (10eb per 2)',
        cost: 25, price: 'Costly', tags: ['Poor'],
        text: 'A CO2 air gun. Range table: Snubnose Pistol. Comes with a Pistol Snub Barrel. Loads only its own ball bearings (10eb per 2): no ablation, no Critical Injuries. Spend a second bearing on a shot for +1d6 (5d6).',
        page: '25',
    }),
    w({
        id: 'budget-arms-fatality-c77', name: 'Budget Arms Fatality', type: 'Medium Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Poor', slots: 2, ammo: 'Medium Pistol',
        cost: 50, price: 'Costly', tags: ['Poor'],
        text: `Range table: Pistol. Comes with a Pistol Autosear and an Efficient Autosear. Autofire (Machine Pistol 3) and Suppressive Fire, 6 rounds a go. ${BURST3} A Critical Failure (1) destroys it beyond repair; when autofiring it also blows up in the hand once the attack resolves: **Crushed Fingers** on that hand (a Cyberhand takes only the Bonus Damage). No Rebuilds or Smartgun Link.`,
        page: '26',
    }),
    w({
        id: 'budget-arms-mox-heartbreaker-c77', name: 'Budget Arms / Mox Heartbreaker', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 33, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Medium Pistol',
        cost: 1300, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: 'Range table: Pistol. Comes with an Extended Magazine, a Pistol Autosear, a Power Rebuild and a Short Scope. Autofire (Machine Pistol 4) and Suppressive Fire.',
        page: '26',
        aka: ['Heartbreaker'],
    }),
    w({
        id: 'constitutional-arms-liberty-c77', name: 'Constitutional Arms Liberty', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 14, hands: 1, concealable: false, slots: 2, ammo: 'Heavy Pistol',
        cost: 750, price: 'Expensive', tags: ['Power'],
        text: `Range table: Long Barrel Pistol. Comes with a Pistol Long Barrel and a Power Rebuild. ${aimed('4d6')}`,
        page: '26',
    }),
    w({
        id: 'constitutional-arms-unity-c77', name: 'Constitutional Arms Unity', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 12, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 250, price: 'Premium',
        text: `Range table: Pistol. ${aimed('4d6')} ${mk('constitutional-arms-unity', 'Constitutional Arms Unity')}`,
        page: '26',
    }),
    w({
        id: 'darra-polytechnic-dr5-nova-c77', name: 'Darra Polytechnic DR5 Nova', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 6, hands: 1, concealable: true, quality: 'Poor', slots: 2, ammo: 'Heavy Pistol',
        cost: 250, price: 'Premium', tags: ['Poor', 'Power'],
        text: `A revolver. Range table: Snubnose Pistol. Comes with a Power Rebuild and a Pistol Snub Barrel. ${NO_CAP} ${MOVE_RELOAD}`,
        page: '26',
    }),
    w({
        id: 'darra-polytechnic-dr-12-quasar-c77', name: 'Darra Polytechnic DR-12 Quasar', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 16, hands: 1, concealable: false, slots: 1, ammo: 'Medium Pistol',
        cost: 500, price: 'Expensive', tags: ['Tech'],
        text: `Range table: Pistol. Comes with a Pistol Autosear and a Tech Rebuild. Autofire (Machine Pistol 3) and Suppressive Fire; Autofire spends 8 rounds (fewer left: the whole magazine). Charged, it can only autofire. ${NO_CAP}`,
        page: '27',
    }),
    w({
        id: 'hansen-armory-ha-4-grit-c77', name: 'Hansen Armory HA-4 Grit', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 30, hands: 1, concealable: false, slots: 1, ammo: 'Heavy Pistol',
        cost: 750, price: 'Expensive', tags: ['Tech'],
        text: 'Range table: Snubnose Pistol. Comes with a Pistol Autosear, a Pistol Snub Barrel and a Tech Rebuild. Autofire (Machine Pistol 3) and Suppressive Fire. Its Tech Rebuild can\'t see or shoot through cover, and charged the gun can only autofire.',
        page: '27',
    }),
    w({
        id: 'hammond-industries-p-2020-c77', name: 'Hammond Industries P-2020', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Excellent', slots: 1, ammo: 'Medium Pistol',
        cost: 1100, price: 'Very Expensive', tags: ['Excellent'],
        text: `Range table: Pistol. Comes with a Binary Trigger and a Smartgun Link. ${aimed('3d6')} **Binary Trigger**: a Single Shot may spend 2 rounds at −2 to hit; if it hits, +2 damage before armour. No Solenoid Mechanism.`,
        page: '27',
    }),
    w({
        id: 'kang-tao-a-12a-kaishi-c77', name: 'Kang Tao A-12A Kaishi', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 18, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Very Heavy Pistol',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent', 'Smart'],
        text: `Range table: Pistol. Comes with an Efficient Autosear and a Smart Rebuild. Autofire (Machine Pistol 4), 6 rounds a go; no Suppressive Fire. ${BURST3} ${NO_CAP} ${MOVE_RELOAD}`,
        page: '27',
    }),
    w({
        id: 'kang-tao-a-22b-chao-c77', name: 'Kang Tao A-22B Chao', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 21, hands: 1, concealable: true, slots: 1, ammo: 'Heavy Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Smart'],
        text: `Range table: Snubnose Pistol. Comes with a Pistol Snub Barrel and a Smart Rebuild. ${BURST3} ${NO_CAP} ${MOVE_RELOAD}`,
        page: '27',
    }),
    w({
        id: 'malorian-arms-overture-c77', name: 'Malorian Arms Overture', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 6, hands: 1, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Very Heavy Pistol',
        cost: 2500, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: `A revolver. Range table: Long Barrel Pistol. Comes with a Pistol Long Barrel and a Power Rebuild. ${aimed('5d6')} Damage dice that land on 1 are rerolled until they come up higher. ${NO_CAP}`,
        page: '28',
    }),
    w({
        id: 'malorian-arms-re-45-autopistol-c77', name: 'Malorian Arms RE-45 Autopistol', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 18, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Medium Pistol',
        cost: 1750, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Range table: Pistol. Comes with an Auto-Compensator, an Extended Magazine, an Efficient Autosear, a Pistol Autosear and a Rubber Grip. Autofire (Machine Pistol 4) and Suppressive Fire, 6 rounds a go. Its own Armor-Piercing ammunition costs 50eb (Costly) per 10 and fits only this gun. **Rubber Grip**: the total penalty to hit a target within 50 m is 1 less.',
        page: '28',
    }),
    w({
        id: 'malorian-arms-3577-reaver-c77', name: 'Malorian Arms 3577 Reaver', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 2, mag: 10, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol',
        cost: 10000, price: 'Super Luxury', tags: ['Excellent'],
        text: `Range table: Long Barrel Pistol. Spend an extra round on a shot to ablate 1 more SP. Two-handed, it makes Aimed Shots at ROF 2. ${aimed('5d6')} 5s count as 6s for causing Critical Injuries. Biometric lock: it won't fire for anyone without a valid key. Fired without BODY 11+ or a Cyberarm, it gives you the **Broken Arm** Critical Injury. No Capacity modifying attachments or Pistol Autosear.`,
        page: '28',
    }),
    w({
        id: 'metacorp-modular-6-shot-c77', name: 'MetaCorp Modular 6-Shot', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 6, hands: 1, concealable: true, quality: 'Excellent', slots: 2, ammo: 'Medium Pistol',
        cost: 250, price: 'Premium', tags: ['Excellent'],
        text: `A revolver. Range table: Pistol. Comes with a Zenith (**+1** to hit with its first Single Shot of a combat) and the Compatibility Rework mod (it takes Underbarrel and Bayonet attachments). ${NO_CAP}`,
        page: '28',
    }),
    w({
        id: 'midnight-arms-hss-19-c77', name: 'Midnight Arms HSS-19', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Very Heavy Pistol',
        cost: 3200, price: 'Luxury', tags: ['Excellent'],
        text: 'Range table: Long Barrel Pistol. Comes with an Improved Silencer, a Parallax, a Pistol Long Barrel, a Zenith and the Fashionista mod (Superchrome covering). Worn openly, **+2** to Wardrobe & Style (doesn\'t stack with other Superchrome). **−2** to Perception Checks to hear it fire. Aimed Shots may use the Carbine range table. **+1** to hit with its first Single Shot of a combat.',
        page: '28–29',
    }),
    w({
        id: 'militech-b3-wingman-c77', name: 'Militech B3 Wingman', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6 / 3d6', rof: 2, mag: 6, hands: 1, concealable: false, slots: 2, ammo: 'Very Heavy Pistol',
        cost: 500, price: 'Expensive',
        text: 'A revolver. Range table: Pistol. Comes with a Laser Sight. **−2** to every attack with it, and **3d6** beyond 6 m. The Laser Sight goes on or off with an Action: on, and held in two hands, the gun is Excellent but you take −2 to Stealth (−4 against infrared or nightvision). BODY 6+ or a Cyberarm unless mounted. No Capacity modifying attachments or Pistol Autosear.',
        page: '29',
    }),
    w({
        id: 'militech-m-10af-lexington-c77', name: 'Militech M-10AF Lexington', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 21, hands: 1, concealable: true, slots: 2, ammo: 'Heavy Pistol',
        cost: 750, price: 'Expensive', tags: ['Power'],
        text: `Range table: Pistol. Comes with a Pistol Autosear and a Power Rebuild. Autofire (Machine Pistol 3) and Suppressive Fire. ${mk('militech-m-10af-lexington', 'Militech M-10AF Lexington')}`,
        page: '29',
    }),
    w({
        id: 'militech-m-76e-omaha-c77', name: 'Militech M-76e Omaha', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 9, hands: 1, concealable: true, slots: 1, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Tech'],
        text: `Range table: Pistol. Comes with a Tech Rebuild. Once charged it stays charged until the end of a Turn it fires in; charged, it keeps ROF 2, fires a 3-round burst every attack and ablates 1 more SP. No Pistol Autosear. ${mk('militech-m-76e-omaha', 'Militech M-76e Omaha')}`,
        page: '29',
    }),
    w({
        id: 'militech-ticon-c77', name: 'Militech Ticon', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6 / 4d6', rof: 2, mag: 21, hands: 1, concealable: true, slots: 1, ammo: 'Medium Pistol',
        cost: 750, price: 'Expensive', tags: ['Tech'],
        text: `Range table: Long Barrel Pistol. Comes with a Pistol Long Barrel and a Tech Rebuild. ${BURST3} Once charged it stays charged until the end of a Turn it fires in; charged, it's ROF 1 and deals **4d6**. **+2** to Conceal/Reveal Object to hide it under clothing.`,
        page: '29',
    }),
    w({
        id: 'militech-triple-threat-555-magnum-revolver-c77', name: 'Militech "Triple Threat" .555 Magnum Revolver', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 18, hands: 1, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Very Heavy Pistol',
        cost: 7500, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: `Range table: Long Barrel Pistol. Comes with an Infrared Nightvision Scope, a Pistol Autosear, a Pistol Long Barrel and a Power Rebuild. Autofire (Machine Pistol 4) and Suppressive Fire. Three barrels with a 6-round cylinder each (capacity 6/6/6), each loaded with its own ammo type and reloaded separately; pick which to fire each attack. Autofire spends 2 from each (6 in all), each type applying its own effect. BODY 10+ or a Cyberarm unless mounted. ${NO_CAP}`,
        page: '30',
        aka: ['Triple Threat'],
    }),
    w({
        id: 'techtronika-rt-46-burya-c77', name: 'Techtronika RT-46 Burya', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '5d6, drop lowest', rof: 1, mag: 4, hands: 1, concealable: false, slots: 1, ammo: 'Very Heavy Pistol',
        cost: 1500, price: 'Very Expensive', tags: ['Tech'],
        text: `Range table: Long Barrel Pistol. Comes with a Tech Rebuild, which charges without a Move Action. Fired without BODY 10+ or a Cyberarm, it gives you the **Broken Arm** Critical Injury. ${NO_CAP} ${mk('techtronika-rt-46-burya', 'Techtronika RT-46 Burya')}`,
        page: '30',
    }),
    w({
        id: 'techtronika-metel-c77', name: 'Techtronika Metel', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Poor', slots: 2, ammo: 'Very Heavy Pistol',
        cost: 250, price: 'Premium', tags: ['Poor', 'Power'],
        text: 'A revolver. Range table: Pistol. Comes with a Power Rebuild. Firing Explosive Ammunition it counts as **Excellent**, but still jams on a Critical Failure (1). No Pistol Autosear.',
        page: '30',
    }),
    w({
        id: 'tsunami-arms-bakeneko-c77', name: 'Tsunami Arms Bakeneko', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 8, hands: 1, concealable: true, slots: 0, ammo: 'Medium Pistol',
        cost: 850, price: 'Very Expensive', tags: ['Tech'],
        text: `Range table: Long Barrel Pistol. Comes with an Infrared Nightvision Scope and a Tech Rebuild, which charges without a Move Action. ${aimed('3d6')} No Pistol Autosear.`,
        page: '30',
    }),
    w({
        id: 'tsunami-arms-nue-c77', name: 'Tsunami Arms Nue', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 10, hands: 1, concealable: true, quality: 'Excellent', slots: 2, ammo: 'Heavy Pistol',
        cost: 1200, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: `Range table: Pistol. Comes with a Power Rebuild. ${aimed('4d6')} **−2** to Conceal/Reveal Object to hide it under clothing.`,
        page: '30',
    }),
    w({
        id: 'tsunami-arms-kappa-c77', name: 'Tsunami Arms Kappa', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 30, hands: 1, concealable: true, quality: 'Excellent', slots: 2, ammo: 'Heavy Pistol',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'Range table: Pistol. Comes with a Pistol Autosear and a Smart Rebuild. Autofire (Machine Pistol 4) and Suppressive Fire. An Autofire attack may instead be Autofire (Machine Pistol 3) at the target and at a second one within 8 m, with no extra ammo or Action: two Checks, each at −2.',
        page: '31',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// SMGs (pp. 31–)
// ---------------------------------------------------------------------------------------------------------------

const SMGS: Weapon[] = [
    w({
        id: 'arasaka-jinguji-senkoh-lx-c77', name: 'Arasaka/Jinguji Senkoh LX', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 30, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Heavy Pistol',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: `Range table: Subcompact SMG. Comes with a Foregrip and a Tech Rebuild. Autofire (SMG 3) and Suppressive Fire. ${BURST3} With fewer than 3 loaded, a Single Shot empties the magazine. Charged, it can only autofire. Worn openly it counts as Superchrome Coating. Held in two hands, **+1** to Aimed Shots and Autofire.`,
        page: '31',
        aka: ['Senkoh LX'],
    }),
    w({
        id: 'arasaka-shigure-c77', name: 'Arasaka Shigure', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 50, hands: 2, concealable: false, slots: 2, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Power'],
        text: 'Range table: SMG. Comes with a Power Rebuild. Autofire (SMG 4) and Suppressive Fire, **15** rounds a go; with fewer than 15 left, Autofire empties the magazine as Autofire (SMG 3).',
        page: '31',
    }),
    w({
        id: 'arasaka-stkm-45-hanzo-c77', name: 'Arasaka STKM-45 Hanzo', type: 'SMG', skill: 'Handgun', dmg: '4d6, drop 2 lowest', rof: 1, mag: 50, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Medium Pistol',
        cost: 3500, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: `Range table: Carbine. Comes with a Drum Magazine, an Improved Silencer, a Power Rebuild and a Short Scope. Autofire (SMG 4) and Suppressive Fire. ${BURST2} **−2** to Perception Checks to hear it fire.`,
        page: '31',
    }),
    w({
        id: 'arasaka-tkk-50-hideyoshi-c77', name: 'Arasaka TKK-50 Hideyoshi', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6 / 2d6', rof: 2, mag: 50, hands: 1, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Heavy Pistol',
        cost: 1200, price: 'Very Expensive', tags: ['Excellent'],
        text: `Range table: Carbine. Comes with an Extended Magazine and a Foregrip. Autofire (SMG 4) and Suppressive Fire. ${BURST2} With fewer than 2 loaded, a Single Shot empties the magazine for 2d6.`,
        page: '31',
    }),
    w({
        id: 'arasaka-tki-20-shingen-c77', name: 'Arasaka TKI-20 Shingen', type: 'Heavy SMG', skill: 'Handgun', dmg: '4d6 / 3d6', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Heavy Pistol',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent', 'Smart'],
        text: `Range table: Subcompact SMG. Comes with an Efficient Autosear and a Smart Rebuild. Autofire (SMG 4) and Suppressive Fire, 6 rounds a go. ${BURST3} With fewer than 3 loaded, a Single Shot empties the magazine for 3d6. ${mk('arasaka-tki-20-shingen', 'Arasaka TKI-20 Shingen')}`,
        page: '32',
    }),
    w({
        id: 'budget-arms-guillotine-c77', name: 'Budget Arms Guillotine', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 45, hands: 1, concealable: false, quality: 'Poor', slots: 1, ammo: 'Heavy Pistol (Basic only)',
        cost: 100, price: 'Premium', tags: ['Poor', 'Power'],
        text: 'Range table: SMG. Comes with a Folding Structure and a Power Rebuild. Autofire (SMG 3) and Suppressive Fire. Basic ammunition only. Autofiring more than twice in a row destroys it beyond repair. Folded, it\'s concealable only with no magazine in (so it needs a Reload Action before it fires).',
        page: '32',
    }),
    w({
        id: 'budget-arms-hangman-c77', name: 'Budget Arms Hangman', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 50, hands: 1, concealable: false, quality: 'Poor', slots: 0, ammo: 'Own Small Game (50eb per 100)',
        cost: 25, price: 'Everyday', tags: ['Poor'],
        text: 'Range table: SMG. Comes with a Silencer that can\'t be removed. Autofire (SMG 3) and Suppressive Fire. Loads only its own modified Small Game Ammunition (50eb (Costly) per 100), which also works as Tracer Ammunition.',
        page: '32',
    }),
    w({
        id: 'budget-arms-slaught-o-matic-c77', name: 'Budget Arms Slaught-O-Matic', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 36, hands: 1, concealable: false, quality: 'Poor', slots: 0, ammo: 'Comes loaded (36 Basic)',
        cost: 10, price: 'Cheap', tags: ['Poor'],
        text: 'Disposable. Range table: Subcompact SMG. Autofire (Machine Pistol 3) and Suppressive Fire. Comes loaded with 36 Basic rounds; removing or replacing them destroys it beyond repair.',
        page: '32',
    }),
    w({
        id: 'constitutional-arms-m2076-eagle-c77', name: 'Constitutional Arms M2076 Eagle', type: 'Heavy SMG', skill: 'Handgun', dmg: '4d6, drop lowest', rof: 1, mag: 34, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Heavy Pistol',
        cost: 2500, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: `Range table: Subcompact SMG. Comes with an Auto-Compensator, a Power Rebuild, a Short Scope and a Smartgun Link. Autofire (SMG 3) and Suppressive Fire, with a minimum Autofire multiplier of ×2. ${BURST2}`,
        page: '32',
    }),
    w({
        id: 'darra-polytechnic-ds1-pulsar-c77', name: 'Darra Polytechnic DS1 Pulsar', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 40, hands: 2, concealable: true, slots: 2, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive', tags: ['Power'],
        text: 'Range table: SMG. Comes with a Power Rebuild. Autofire (SMG 3) and Suppressive Fire. Concealable only with no magazine in, and at **−2** to Conceal/Reveal Object to hide it under clothing.',
        page: '33',
    }),
    w({
        id: 'hansen-armory-ha-7-warden-c77', name: 'Hansen Armory HA-7 Warden', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 40, hands: 1, concealable: false, slots: 1, ammo: 'Medium Pistol',
        cost: 600, price: 'Expensive', tags: ['Smart'],
        text: 'Range table: Subcompact SMG. Comes with a Smart Rebuild and an SMG Snub Barrel. Autofire (SMG 3) and Suppressive Fire. If it autofired the Round before, its next Autofire may reroll one of its 2d6 damage dice (the new roll stands).',
        page: '33',
    }),
    w({
        id: 'kang-tao-g-58-dian-c77', name: 'Kang Tao G-58 Dian', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 45, hands: 1, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Heavy Pistol',
        cost: 2500, price: 'Very Expensive', tags: ['Excellent', 'Smart'],
        text: 'Range table: SMG. Comes with an Autoloader, a Smart Rebuild and SMG Cyclic Internals. Autofire (SMG 4) and Suppressive Fire. Folds or unfolds with an Action: folded, it\'s concealable but can\'t fire. No Folding Structure. **Autoloader**: with the magazine empty, spend the Move Action to reload without an Action; an Action resets the Autoloader.',
        page: '33',
    }),
    w({
        id: 'midnight-arms-epl-13-production-erebus-c77', name: 'Midnight Arms EPL-13 (Production Erebus)', type: 'Heavy SMG', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 50, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Heavy Pistol',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: SMG. Comes with an Extended Magazine, a Power Rebuild and a Silencer. Autofire (SMG 4) and Suppressive Fire; Autofire damage is 3d6 drop the lowest before the multiplier. Ablates 1 more SP whenever it ablates.',
        page: '33',
        aka: ['EPL-13', 'Erebus'],
    }),
    w({
        id: 'militech-m221-saratoga-civilian-c77', name: 'Militech M221 Saratoga (Civilian)', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 40, hands: 1, concealable: false, slots: 4, ammo: 'Medium Pistol',
        cost: 350, price: 'Expensive',
        text: 'Range table: SMG. Comes with a Foregrip: **Excellent** while held in two hands. Autofire (SMG 3) and Suppressive Fire. One extra attachment slot (4 open).',
        page: '33',
    }),
    w({
        id: 'militech-m221-saratoga-military-c77', name: 'Militech M221 Saratoga (Military)', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 40, hands: 1, concealable: false, slots: 1, ammo: 'Medium Pistol',
        cost: 750, price: 'Expensive', tags: ['Power'],
        text: 'Range table: Subcompact SMG. Comes with a Foregrip, a Folding Structure, a Power Rebuild, a Sling, SMG Cyclic Internals and an SMG Short Barrel. Autofire (SMG 4) and Suppressive Fire. **Excellent** while held in two hands. Concealable folded. Its own Armor-Piercing ammunition costs 30eb (Costly) per 10 and fits only this gun.',
        page: '34',
    }),
    w({
        id: 'militech-m-73e-trenton-c77', name: 'Militech M-73e Trenton', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 24, hands: 1, concealable: true, slots: 1, ammo: 'Medium Pistol',
        cost: 1000, price: 'Very Expensive', tags: ['Tech'],
        text: 'Range table: SMG. Comes with a Tech Rebuild. Autofire (SMG 3) and Suppressive Fire; Autofire damage is 3d6 keep the 2 lowest before the multiplier. Without enough rounds for Autofire (SMG 3), it empties the magazine as Autofire (SMG 2).',
        page: '34',
    }),
    w({
        id: 'techtronika-tap-30-raduga-c77', name: 'Techtronika TAP-30 Raduga', type: 'SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 30, hands: 1, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Medium Pistol',
        cost: 1700, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Range table: Subcompact SMG. Comes with SMG Cyclic Internals and an SMG Short Barrel, and the Upsized Power mod: it can\'t be silenced or suppressed, and needs BODY 10+ unless mounted. Autofire (Machine Pistol 5) and Suppressive Fire.',
        page: '34',
    }),
    w({
        id: 'urbantech-auto-slugger-c77', name: 'UrbanTech Auto-Slugger', type: 'Heavy SMG', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 15, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 500, price: 'Expensive',
        text: 'Range table: Subcompact SMG. Comes with a Sling; 3 slots open. Autofire (Machine Pistol 4) and Suppressive Fire, 5 rounds a go. Everything it fires also works as Explosive Ammunition (−2 to hit, no Aimed Shots). Autofired without a Cyberarm or BODY 11+, it gives you the **Crushed Fingers** Critical Injury.',
        page: '34',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Shotguns (pp. 34–)
// ---------------------------------------------------------------------------------------------------------------

const SHOTGUNS: Weapon[] = [
    w({
        id: 'arasaka-jke-8-musashi-c77', name: 'Arasaka JKE-8 Musashi', type: 'Shotgun', skill: 'Handgun', dmg: '3d6 (shell)', rof: 1, mag: 6, hands: 1, concealable: true, slots: 1, ammo: 'Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Smart'],
        text: 'Fired with **Handgun**. Shells only (no slugs, no range table). Comes with a Smart Rebuild. Autofire (Machine Pistol 3) with shells, 3 shells a go instead of 4.',
        page: '34',
    }),
    w({
        id: 'budget-arms-carnage-c77', name: 'Budget Arms Carnage', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Poor', 'Power'],
        text: `Range table: Shotgun. Comes with a Power Rebuild and a Shotgun Rechamber. Shotgun Shells deal **4d6**. Fired without paired Cyberarms or BODY 10+, it gives you the **Torn Muscle** Critical Injury. No Silencers, and no capacity attachments but the Extended Magazine. ${mk('budget-arms-carnage', 'Budget Arms Carnage')}`,
        page: '35',
    }),
    w({
        id: 'budget-arms-crisp-er-c77', name: 'Budget Arms Crisp-er', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Poor', ammo: 'Own fuel canisters (50eb each)',
        cost: 1000, price: 'Very Expensive', tags: ['Poor'],
        text: 'A flamethrower, fired with **Heavy Weapons**. Range table: Long Barrel Shotgun. No attachments, no Aimed Shots. Fuel canisters (50eb (Costly) each) work as Armor-Piercing slugs that can\'t cause Critical Injuries and set the target **Deadly on Fire** (6 HP a Turn) when they deal damage. On a Critical Failure (1) it doesn\'t jam: it sets you **Mildly on Fire** (2 HP a Turn).',
        page: '35',
    }),
    w({
        id: 'constitutional-arms-m2038-tactician-c77', name: 'Constitutional Arms M2038 Tactician', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 8, hands: 2, concealable: false, slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 1000, price: 'Very Expensive', tags: ['Power'],
        text: 'Range table: Shotgun. Comes with a Power Rebuild. Fires slugs or Shotgun Shells.',
        page: '35',
    }),
    w({
        id: 'darra-polytechnic-das-16-blazar-c77', name: 'Darra Polytechnic DAS-16 Blazar', type: 'Shotgun', skill: 'Handgun', dmg: '3d6 (shell)', rof: 2, mag: 16, hands: 2, concealable: false, slots: 2, ammo: 'Shotgun Shell',
        cost: 750, price: 'Expensive',
        text: 'Fired with **Handgun**. Shells only (no slugs, no range table). Comes with a Drum Magazine. Firing it twice in a Round without BODY 9+ or a Cyberarm gives you the **Crushed Fingers** Critical Injury.',
        page: '35',
    }),
    w({
        id: 'kang-tao-l-69-zhuo-c77', name: 'Kang Tao L-69 Zhuo', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 32, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Own Improved Smart Ammunition (16 for the price of 10)',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent', 'Smart'],
        text: `Range table: Shotgun. Comes with a Smart Rebuild. Loads only its own modified Improved Smart Ammunition, sold in 16s for the price of 10. Each attack fires **8** rounds (it won't fire with fewer) and you pick slug or shell: Shotgun Shells deal **4d6**. ${mk('kang-tao-l-69-zhuo', 'Kang Tao L-69 Zhuo')}`,
        page: '35',
    }),
    w({
        id: 'militech-crusher-circa-207x-c77', name: 'Militech Crusher (circa 207X)', type: 'Shotgun', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 12, hands: 1, concealable: false, slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Power'],
        text: `Fired with **Handgun**. Range table: Short Barrel Shotgun. Comes with a Power Rebuild. Fires slugs or Shotgun Shells. ${mk('militech-crusher-circa-207x', 'Militech Crusher (circa 207X)')}`,
        page: '36',
    }),
    w({
        id: 'militech-m-120-hydra-c77', name: 'Militech M-120 Hydra', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 8, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Slug or Shotgun Shell',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: Long Barrel Shotgun. Comes with a Magrail Kit (Auto-Compensator and Vivisector), a Power Rebuild, a Shotgun Automatic Control Group, a Shotgun Choke, a Shotgun Rechamber, a Sling and a Smartgun Link. Autofire (Machine Pistol 4); Shotgun Shells deal **4d6**. **Vivisector**: when its shells cause a Critical Injury, roll twice and pick.',
        page: '36',
    }),
    w({
        id: 'rostovic-db-4-igla-c77', name: 'Rostović DB-4 Igla', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 150, price: 'Premium', tags: ['Poor', 'Power'],
        text: `A double-barrel. Range table: Long Barrel Shotgun. Comes with a Power Rebuild. Each barrel can hold a different load (slug or shell); pick which to fire. ${NO_CAP}`,
        page: '36',
    }),
    w({
        id: 'rostovic-db-4-palica-c77', name: 'Rostović DB-4 Palica', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 2, hands: 1, concealable: false, quality: 'Poor', slots: 1, ammo: 'Improved Smart Ammunition',
        cost: 250, price: 'Expensive', tags: ['Poor', 'Smart'],
        text: `A double-barrel. Range table: Short Barrel Shotgun. Comes with a Smart Rebuild. Loads only Improved Smart Ammunition. Fires slugs or Shotgun Shells. One-handed, but can't be a Popup Weapon. ${NO_CAP}`,
        page: '36',
    }),
    w({
        id: 'rostovic-db-2-satara-c77', name: 'Rostović DB-2 Satara', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 2, hands: 2, concealable: false, slots: 1, ammo: 'Slug or Shotgun Shell',
        cost: 600, price: 'Expensive', tags: ['Tech'],
        text: `A double-barrel. Range table: Long Barrel Shotgun. Comes with a Tech Rebuild. Each barrel can hold a different ammo type; pick which to fire. ${NO_CAP} ${mk('rostovi-db-2-satara', 'Rostovi DB-2 Satara')}`,
        page: '36',
    }),
    w({
        id: 'rostovic-db-2-testera-c77', name: 'Rostović DB-2 Testera', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '3d6 / 5d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Shotgun Shell',
        cost: 500, price: 'Expensive', tags: ['Excellent', 'Power'],
        text: `A double-barrel. Range table: Short Barrel Shotgun. Comes with a Power Rebuild. Shotgun Shells only. Fire both barrels at once for +2d6 (**5d6**). ${NO_CAP}`,
        page: '36–37',
    }),
    w({
        id: 'techtronika-st-53-grom-c77', name: 'Techtronika ST-53 Grom', type: 'Shotgun', skill: 'Heavy Weapons', dmg: '4d6 (shell)', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Poor', slots: 1, ammo: 'Shotgun Shell',
        cost: 1500, price: 'Very Expensive', tags: ['Poor', 'Tech'],
        text: `A buckshot railgun, fired with **Heavy Weapons**. Shotgun Shells only (**4d6**, no range table). Comes with a Shotgun Rechamber, a Sling and a Tech Rebuild, which charges without a Move Action. Fired without BODY 11+ or paired Cyberarms, it gives you the **Broken Arm** Critical Injury. Never one-handed, by any means. ${NO_CAP}`,
        page: '37',
        aka: ['Techronika ST-53 Grom'],
    }),
    w({
        id: 'techtronika-vst-37-pozhar-c77', name: 'Techtronika VST-37 Pozhar', type: 'Shotgun', skill: 'Handgun', dmg: '5d6', rof: 1, mag: 12, hands: 1, concealable: false, slots: 2, ammo: 'Slug or Shotgun Shell',
        cost: 1500, price: 'Very Expensive', tags: ['Power'],
        text: 'Fired with **Handgun**. Range table: Short Barrel Shotgun. Comes with a Power Rebuild. Autofire (Machine Pistol 4); fires slugs or Shotgun Shells. Fired without BODY 8+ or a Cyberarm, it gives you **Torn Muscle**; autofired without BODY 10+ or a Cyberarm, **Broken Arm**.',
        page: '37',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Assault rifles (pp. 37–)
// ---------------------------------------------------------------------------------------------------------------

const BURST_AR = 'Every shot is a 3-round burst; it won\'t fire with fewer than 3 loaded. Ablates 1 more SP whenever it ablates (2, or 3 with Armor-Piercing).';

const ASSAULT_RIFLES: Weapon[] = [
    w({
        id: 'arasaka-hjsh-18-masamune-c77', name: 'Arasaka HJSH-18 Masamune', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 24, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 3000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: `Range table: Battle Rifle. Comes with a Power Rebuild and a Smartgun Link. ${BURST_AR} ${mk('arasaka-hjsh-18-masamune', 'Arasaka HJSH-18 Masamune')}`,
        page: '37',
    }),
    w({
        id: 'arasaka-nowaki-c77', name: 'Arasaka Nowaki', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 21, hands: 2, concealable: false, slots: 2, ammo: 'Rifle',
        cost: 250, price: 'Expensive',
        text: `Range table: Battle Rifle. Comes with a Battle Barrel. One attachment slot fewer than usual (2 open). ${BURST_AR}`,
        page: '37',
    }),
    w({
        id: 'darra-polytechnic-da8-umbra-c77', name: 'Darra Polytechnic DA8 Umbra', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 40, hands: 2, concealable: false, quality: 'Poor', slots: 1, ammo: 'Rifle (Basic only)',
        cost: 150, price: 'Costly', tags: ['Poor', 'Power'],
        text: `Range table: Carbine. Comes with a Power Rebuild. Autofire (Machine Pistol 4) and Suppressive Fire. Basic ammunition only. Clearing a jam takes 2 Actions. ${NO_CAP}`,
        page: '37–38',
    }),
    w({
        id: 'darra-polytechnic-da11-equinox-c77', name: 'Darra Polytechnic DA11 Equinox', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 10, hands: 2, concealable: false, slots: 0, ammo: 'Rifle',
        cost: 2250, price: 'Very Expensive', tags: ['Tech'],
        text: 'Range table: Carbine or Battle Rifle. Comes with a Tech Rebuild and a Telescopic Barrel holding a Carbine Barrel and a Battle Barrel: a minute swaps which range table it uses.',
        page: '38',
    }),
    w({
        id: 'kang-tao-b-68-youmei-c77', name: 'Kang Tao B-68 Youmei', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 35, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 3000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'Range table: Assault Rifle. Comes with an Extended Magazine and a Smart Rebuild. Autofire (Assault Rifle 4) and Suppressive Fire. With no magazine in, an Action folds or unfolds it: folded, it\'s concealable but can\'t fire, and needs a Reload Action once unfolded. No Folding Structure.',
        page: '38',
    }),
    w({
        id: 'kang-tao-b-70z-yan-c77', name: 'Kang Tao B-70Z Yan', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 4000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'Range table: Marksman Rifle. Comes with a Smart Rebuild and a Magrail Kit holding a Headhopper and a Headtoll. Aimed Shots deal +1d6 (Headtoll), and +1d6 more with Improved Smart Ammunition (Headhopper): **7d6** with both.',
        page: '38',
    }),
    w({
        id: 'militech-m16-adonis-c77', name: 'Militech M16 Adonis', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6 / 5d6', rof: 1, mag: 30, hands: 2, concealable: false, slots: 1, ammo: 'Rifle (Basic only)',
        cost: 500, price: 'Expensive',
        text: 'Range table: Carbine. Comes with an Extended Magazine and a Short Scope. Basic ammunition only; won\'t fire with fewer than 3 loaded. Each shot picks a burst, each adding to the ones before: **Burst (3)** spends 3, all of them Armor-Piercing; **Burst (6)** spends 6 and they also count as Explosive (−2 to hit, no Aimed Shots); **Burst (9)** spends 9 and adds +1d6 (5d6). No Burst Mod Internals of any kind.',
        page: '38',
    }),
    w({
        id: 'militech-m251s-ajax-c77', name: 'Militech M251s Ajax', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: 'Range table: Assault Rifle. Comes with a Power Rebuild. Autofire (Assault Rifle 4) and Suppressive Fire.',
        page: '39',
    }),
    w({
        id: 'militech-m-280-teucer-c77', name: 'Militech M-280 Teucer', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle / Grenade',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: 'Range table: Battle Rifle. Comes with a Grenade Launcher Underbarrel, an Infrared Nightvision Scope, a Supercharger and a Tech Rebuild. Autofire (Assault Rifle 4) and Suppressive Fire. Its Tech Rebuild fires through Thin cover but can\'t see through it (you need another way to see the target). **Supercharger**: charging takes only half your MOVE (round down), given up before you\'ve moved that Turn. Counts as Super Luxury for Tech Upgrades, repairs and maintenance.',
        page: '39',
    }),
    w({
        id: 'nokota-d5-copperhead-c77', name: 'Nokota D5 Copperhead', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 30, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 350, price: 'Expensive',
        text: 'Range table: Carbine. Comes with a Carbine Barrel; 3 slots open. Autofire (Assault Rifle 4) and Suppressive Fire.',
        page: '39',
    }),
    w({
        id: 'nokota-d5-lancehead-c77', name: 'Nokota D5 Lancehead', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 30, hands: 2, concealable: false, slots: 1, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Tech'],
        text: 'Range table: Carbine. Comes with a Carbine Barrel and a Tech Rebuild. Autofire (Assault Rifle 3) and Suppressive Fire. While charged it jams on a Critical Failure (1) as if Poor; no Tech Upgrade removes this.',
        page: '39',
    }),
    w({
        id: 'nokota-d5-sidewinder-c77', name: 'Nokota D5 Sidewinder', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 30, hands: 2, concealable: false, slots: 1, ammo: 'Rifle',
        cost: 500, price: 'Expensive', tags: ['Smart'],
        text: 'Range table: Carbine. Comes with a Carbine Barrel and a Smart Rebuild. Autofire (Assault Rifle 4) and Suppressive Fire.',
        page: '39',
    }),
    w({
        id: 'nokota-d6-hawk-c77', name: 'Nokota D6 Hawk', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 60, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: Battle Rifle. Comes with a Battle Barrel, a Constant Recoil System, a Flared Magwell with a Drum Magazine, an Infrared Nightvision Scope, a Power Rebuild and an Improved Silencer. Autofire (Machine Gun 4) and Suppressive Fire. Single Shot fires a 3-round burst, all of it Armor-Piercing; it won\'t fire with fewer than 3 loaded. **−2** to Perception Checks to hear it fire. Without BODY 10+ or paired Cyberarms, −1 DEX and MOVE while wielded.',
        page: '40',
    }),
    w({
        id: 'rostovic-kolac-c77', name: 'Rostović Kolac', type: 'Assault Rifle', skill: 'Heavy Weapons', dmg: '7d6, drop 2 lowest', rof: 1, mag: 6, hands: 2, concealable: false, slots: 2, ammo: 'Rifle',
        cost: 1500, price: 'Very Expensive', tags: ['Power'],
        text: 'Fired with **Heavy Weapons**. Range table: Marksman Rifle. Comes with a Power Rebuild. Reloading takes 2 Reload Actions. Without BODY 11+, paired Cyberarms or a mount, −2 MOVE while wielded. A Nomad may take it when first installing a Vehicle Heavy Weapon Mount.',
        page: '40',
    }),
    w({
        id: 'stern-metal-kew-l-eurorifle-c77', name: 'Stern-Metal KEW-L Eurorifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Poor', slots: 1, ammo: 'Rifle',
        cost: 750, price: 'Expensive', tags: ['Poor', 'Power'],
        text: 'A bullpup. Range table: Marksman Rifle. Comes with a Constant Recoil System, an Extended Magazine and a Power Rebuild. Autofire (Machine Gun 3) and Suppressive Fire.',
        page: '40',
    }),
    w({
        id: 'sternmeyer-sbr-40-covert-c77', name: 'Sternmeyer SBR-40 Covert', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 25, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 2000, price: 'Very Expensive', tags: ['Excellent'],
        text: 'Range table: Carbine. Comes with a Carbine Barrel, an Efficient Autosear, a Short Scope, a Silencer and a Sling. Autofire (SMG 4) and Suppressive Fire, 6 rounds a go.',
        page: '40',
    }),
    w({
        id: 'techtronika-k-47-c77', name: 'Techtronika K-47', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 30, hands: 2, concealable: false, slots: 4, ammo: 'Rifle',
        cost: 750, price: 'Expensive',
        text: 'Range table: Assault Rifle. Autofire (Assault Rifle 4) and Suppressive Fire. One extra attachment slot (4 open). Worn openly, **−2** to Wardrobe & Style.',
        page: '40',
    }),
    w({
        id: 'tsunami-arms-kyubi-c77', name: 'Tsunami Arms Kyubi', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rifle',
        cost: 1500, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: 'A semi-auto marksman rifle. Range table: Marksman Rifle. Comes with a Power Rebuild.',
        page: '41',
    }),
    w({
        id: 'tsunami-arms-tamamo-c77', name: 'Tsunami Arms Tamamo', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 7500, price: 'Super Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: Battle Rifle. Comes with a Flared Magwell with an Extended Magazine, a Magrail Kit (Kanetsugu Short Scope and Silencer), a Power Rebuild, a Sling and a Smartgun Link. Autofire (Assault Rifle 4) and Suppressive Fire. A Single Shot may spend a second round to ignore Critical Failures on the Attack Check (no 1d10 subtracted; the die still counts as 1). Autofire without BODY 10+, paired Cyberarms or a mount is at **−4**.',
        page: '41',
    }),
    w({
        id: 'tsunami-arms-tenome-c77', name: 'Tsunami Arms Tenome', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: 'A silenced railgun DMR. Range table: Marksman Rifle. Comes with a Magrail Kit (Headtoll and Silencer), a Sniping Scope and a Tech Rebuild. Its Silencer works despite the Tech Rebuild and can\'t be removed by any means. Aimed Shots deal +1d6 (6d6).',
        page: '41',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Machine guns (pp. 41–43). "Autofire only" guns have no single shots, so no skill or damage of their own.
// ---------------------------------------------------------------------------------------------------------------

const MACHINE_GUNS: Weapon[] = [
    w({
        id: 'arasaka-l-star-c77', name: 'Arasaka L-STAR', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 60, hands: 2, concealable: false, ammo: 'Expansive Ammunition',
        cost: 5000, price: 'Luxury', tags: ['Exotic'],
        text: 'An electrothermal (plasma) machine gun. Comes with a Bipod. Autofire (Machine Gun 4) and Suppressive Fire only, and **−2** to every attack. Loads only Expansive Ammunition. Fired twice within 2 Rounds, it drops to Poor until vented (an Action). A single 6 on its Autofire damage dice causes a Critical Injury. Only a Tech with Maker Rank 8+ can modify or fabricate it.',
        page: '41',
    }),
    w({
        id: 'constitutional-arms-heavy-auto-rifle-har-c77', name: 'Constitutional Arms Heavy Auto Rifle (HAR)', type: 'Machine Gun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, slots: 0, ammo: 'Rifle (Non-Basic only) / Grenade',
        cost: 3000, price: 'Luxury', tags: ['Power'],
        text: 'Range table: Battle Rifle. Comes with a Grenade Launcher Underbarrel, a Magrail Kit (Bipod and Short Scope) and a Power Rebuild. Autofire (Machine Gun 3) and Suppressive Fire; Autofire damage is 3d6 drop the lowest before the multiplier. Loads only Non-Basic ammunition. BODY 8+ unless mounted.',
        page: '41–42',
        aka: ['HAR'],
    }),
    w({
        id: 'constitutional-arms-m2067-defender-c77', name: 'Constitutional Arms M2067 Defender', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 80, hands: 2, concealable: false, slots: 2, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive',
        text: 'Comes with a Bipod. Autofire (Machine Gun 4) and Suppressive Fire only. Reloading takes 2 Reload Actions. Unmounted, without BODY 10+ or paired Cyberarms, −2 MOVE while wielded. A Nomad may take it when first installing a Vehicle Heavy Weapon Mount.',
        page: '42',
    }),
    w({
        id: 'kang-tao-j-60-zhan-c77', name: 'Kang Tao J-60 Zhan', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 60, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 2750, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'Comes with a Heavy Barrel and a Smart Rebuild with a Gambiteer. Autofire (Machine Gun 4) and Suppressive Fire only. **Heavy Barrel**: an Autofire attack may take −2 and spend double ammo to roll a d10 in place of one damage d6 (no exploding or imploding, and it doesn\'t count toward Critical Injuries). **Gambiteer**: Improved Smart Ammunition rerolls at +10 instead of +14 but also counts as Armor-Piercing. Reloading takes 2 Reload Actions. BODY 8+ or Prone unless mounted. (The text also calls it the G-60 Zhan.)',
        page: '42',
        aka: ['Kang Tao G-60 Zhan'],
    }),
    w({
        id: 'midnight-arms-ma70-hb-c77', name: 'Midnight Arms MA70 HB', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 60, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 2500, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: 'Fired with **Heavy Weapons**. Range table: Marksman Rifle. Comes with a Bipod and a Power Rebuild. Autofire (Machine Gun 4) and Suppressive Fire, with a minimum Autofire multiplier of ×2. Everything it fires also counts as Explosive Ammunition, without the −2 to hit. Reloading takes 2 Reload Actions. Unmounted: −2 MOVE while wielded without BODY 10+, and Autofire or Suppressive Fire without BODY 12+ gives you **Torn Muscle**. A Nomad may take it when first installing a Vehicle Heavy Weapon Mount.',
        page: '42',
    }),
    w({
        id: 'midnight-arms-sar-55-c77', name: 'Midnight Arms SAR-55', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 55, hands: 2, concealable: false, slots: 1, ammo: 'Rifle',
        cost: 5000, price: 'Luxury',
        text: 'Comes with an Extended Magazine and an Infrared Nightvision Scope. Autofire (Machine Gun 4) and Suppressive Fire only. Having autofired the Round before, it can use Autofire (Machine Gun 5) at 15 rounds a go; having autofired the two Rounds before, it can autofire at **ROF 2** (either half may be Suppressive Fire). Too few rounds left: it empties the magazine. Reloading takes 2 Reload Actions. BODY 11+ or Prone unless mounted.',
        page: '42',
    }),
    w({
        id: 'militech-m-390-hercules-production-model-c77', name: 'Militech M-390 Hercules (Production Model)', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 90, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 7500, price: 'Super Luxury', tags: ['Excellent', 'Smart'],
        text: 'Fired with **Heavy Weapons**. Range table: Battle Rifle. Comes with an Auto-Compensator and a Smart Rebuild that needs no Interface Plug or Subdermal Grip. Autofire (Machine Gun 5) and Suppressive Fire. Aimed Shots spend 3 rounds and deal +1d6 (6d6). Reloading takes 2 Reload Actions.',
        page: '43',
        aka: ['Militech Hercules'],
    }),
    w({
        id: 'militech-mk-31-hmg-c77', name: 'Militech Mk. 31 HMG', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 300, hands: 2, concealable: false, quality: 'Excellent', slots: 2, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: 'Comes with a Power Rebuild. Autofire (Machine Gun 5) and Suppressive Fire only, **20** rounds each, with a minimum Autofire multiplier of ×2. Reloading takes 3 Reload Actions. BODY 11+ unless mounted; without BODY 13+, −2 MOVE while wielded. A Nomad may take it when first installing a Vehicle Heavy Weapon Mount.',
        page: '43',
    }),
    w({
        id: 'nokota-d5-h-longnose-c77', name: 'Nokota D5-H Longnose', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 50, hands: 2, concealable: false, slots: 4, ammo: 'Rifle',
        cost: 750, price: 'Expensive',
        text: 'Fired with **Heavy Weapons**. Range table: Assault Rifle. Autofire (Machine Gun 3) and Suppressive Fire. One extra attachment slot (4 open). Reloading takes 2 Reload Actions.',
        page: '43',
    }),
    w({
        id: 'rostovic-db-10-sekira-c77', name: 'Rostović DB-10 Sekira', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 36, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Rifle',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: 'Fired with **Heavy Weapons**. Range table: Battle Rifle. Comes with a Sling and a Sniping Scope. Autofire (Machine Gun 4) and Suppressive Fire. Everything it fires also counts as Explosive Ammunition (−2 to hit, no Aimed Shots). Single Shot fires a 3-round burst; too few rounds left for a Single Shot or Autofire, it empties the magazine. Reloading takes 2 Reload Actions. Without BODY 10+ or paired Cyberarms, −2 MOVE while wielded.',
        page: '43',
    }),
    w({
        id: 'tsunami-arms-kokuko-c77', name: 'Tsunami Arms Kokuko', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '5d6', rof: 1, mag: 60, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 10000, price: 'Super Luxury', tags: ['Excellent'],
        text: 'Fired with **Heavy Weapons**. Range table: Battle Rifle. Comes with a Buffer Stock, a Drum Magazine, a Foregrip, a Magrail Kit (Auto-Compensator and Jue Long Scope), a Match Trigger and a Smartgun Link, and the Modular Rails mod. Autofire (Machine Gun 4) and Suppressive Fire. Aimed Shots deal +1d6 (6d6). Held in two hands: **+1** to Aimed Shots and Autofire, and Autofire damage is 3d6 drop the lowest before the multiplier. Targets dodging its Aimed Shots or Held Action attacks take **−1**. Reloading takes 2 Reload Actions.',
        page: '43',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Sniper rifles (pp. 44–47)
// ---------------------------------------------------------------------------------------------------------------

const BOLT = 'Bolt action: an Action between shots.';
const COVER_EXPLOSIVE = 'Its rounds carry damage through cover as an Explosive does.';

const SNIPER_RIFLES: Weapon[] = [
    w({
        id: 'arasaka-jsh-x12-nobunaga-c77', name: 'Arasaka JSH-X12 Nobunaga', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 8, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Own Armor-Piercing (500eb per 10)',
        cost: 3300, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: `Range table: Scout Rifle. Comes with an Extended Magazine, a Magrail Kit (Bipod and Power Rebuild), a Smartgun Link and a Variable Scope Mount (Infrared Nightvision Scope, Long Scope and Sniping Scope). Loads only its own modified Armor-Piercing ammunition (500eb (Expensive) per 10), which also works as High Precision and Incendiary Ammunition. ${BOLT}`,
        page: '44',
    }),
    w({
        id: 'arasaka-ksjr-23-aka-ashi-c77', name: 'Arasaka KSJR-23 Aka-Ashi', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 5, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Own High Precision (500eb per 10)',
        cost: 7500, price: 'Super Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: Marksman Rifle. Comes with a Bipod, a Headtoll, a Power Rebuild, a Smartgun Link, a Sniper Rifle Rechamber and a Sniping Scope. Loads only its own modified High Precision Ammunition (500eb (Expensive) per 10), which also works as Armor-Piercing. Ignores armour **below SP9** entirely. Aimed Shots deal +1d6 (7d6). BODY 10+ or mounted to wield.',
        page: '44',
    }),
    w({
        id: 'constitutional-arms-m2052-liberator-c77', name: 'Constitutional Arms M2052 Liberator', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 2, ammo: 'Own Armor-Piercing (100eb a round)',
        cost: 10000, price: 'Super Luxury',
        text: `A 25mm anti-tank rifle, fired with **Heavy Weapons**. Range table: Anti-Materiel Rifle. Comes with a Bipod and a Sniper Rifle Rechamber. Loads only its own modified Armor-Piercing rounds (100eb (Premium) each), which also work as Burrowing Ammunition. ${COVER_EXPLOSIVE} Unless you have BODY 13+, BODY 11+ and are Prone, or it's mounted, firing it knocks you Prone with the **Broken Ribs** Critical Injury. Can't be silenced or suppressed by any means.`,
        page: '44',
    }),
    w({
        id: 'lastimosa-arms-kraber-ap-c77', name: 'Lastimosa Arms Kraber-AP', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '7d6, drop lowest', rof: 1, mag: 4, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 2000, price: 'Very Expensive', tags: ['Exotic'],
        text: `Fired with **Heavy Weapons**. Range table: Anti-Materiel Rifle. Comes with a Bipod, a Precision Stock, a Sniper Rifle Rechamber and a Sniping Scope; no other attachments. **−2** to every attack. ${BOLT} Ablates 2 more SP whenever it ablates (3 in all). Drawing it always takes an Action. **Precision Stock**: Prone or on its Bipod, a Single Shot that rolls a 2 gets +1, a 1 gets +2. No Folding Structure. BODY 6+ unless mounted.`,
        page: '44',
    }),
    w({
        id: 'magnum-opus-howitzer-c77', name: 'Magnum Opus Howitzer', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, slots: 1, ammo: 'Rifle / Grenade',
        cost: 1000, price: 'Very Expensive',
        text: 'A modern punt gun, fired with **Heavy Weapons**. Range table: Carbine. Comes with a Grenade Launcher Underbarrel and a Sniper Rifle Rechamber. No Aimed Shots; never one-handed, by any means. Without BODY 11+ it jams after every shot (an Action clears it). No Range Table Modifications.',
        page: '45',
    }),
    w({
        id: 'midnight-arms-sor-22-c77', name: 'Midnight Arms SOR-22', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 10, hands: 2, concealable: false, slots: 2, ammo: 'Rifle (Non-Basic only)',
        cost: 3000, price: 'Luxury', tags: ['Power'],
        text: `A semi-auto precision rifle. Range table: Scout Rifle. Comes with a Power Rebuild and a Sniper Rifle Rechamber. Loads only Non-Basic ammunition. Aimed Shots deal +1d6 (7d6). Fired without BODY 10+ or a mount, it gives you **Torn Muscle**. ${NO_CAP}`,
        page: '45',
    }),
    w({
        id: 'militech-m-179e-achilles-c77', name: 'Militech M-179e Achilles', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 9, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 3000, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: 'Range table: Marksman Rifle. Comes with a Tech Rebuild. Aimed Shots deal +1d6 (6d6).',
        page: '45',
    }),
    w({
        id: 'nokota-osprey-c77', name: 'Nokota Osprey', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 12, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: `Fired with **Heavy Weapons**. Range table: Sniper Rifle. Comes with a Sniper Rifle Rechamber, a Sniping Scope and a Power Rebuild. ${COVER_EXPLOSIVE} Aimed Shots fire a 3-round burst for +1d6 (7d6). Without BODY 10+ or paired Cyberarms, −2 MOVE while wielded and firing it gives you **Torn Muscle**.`,
        page: '45',
    }),
    w({
        id: 'techtronika-spt-32-grad-c77', name: 'Techtronika SPT-32 Grad', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 1000, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: `Fired with **Heavy Weapons**. Range table: Anti-Materiel Rifle. Comes with a Bipod, a Power Rebuild and a Sniper Rifle Rechamber. ${BOLT} BODY 10+ (8+ while Prone) unless mounted. ${mk('techtronika-spt32-grad', 'Techtronika SPT32 Grad')}`,
        page: '45',
    }),
    w({
        id: 'techtronika-svt-64-kondensator-c77', name: 'Techtronika SVT-64 Kondensator', type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 5, hands: 2, concealable: false, quality: 'Poor', slots: 1, ammo: 'Rifle',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: `A semi-auto .70-cal rifle, fired with **Heavy Weapons**. Range table: Sniper Rifle. Comes with a Bipod, a Sniper Rifle Rechamber and a Sniping Scope. ${COVER_EXPLOSIVE} BODY 13+, or 11+ and Prone, unless mounted. On a Critical Failure (1) it doesn't jam: a user who isn't a Full Body Conversion and has no Cyberskull suffers the effects (not the Bonus Damage) of **Concussion** and **Damaged Ear** until the end of their next Turn.`,
        page: '46',
        aka: ['Techtronika SPT-64 Kondensator'],
    }),
    w({
        id: 'tsunami-arms-ashura-c77', name: 'Tsunami Arms Ashura', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Improved Smart Ammunition',
        cost: 3000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: `Range table: Sniper Rifle. Comes with a Smart Rebuild, a Sniper Rifle Rechamber and a Sniping Scope. Loads only Improved Smart Ammunition. Linked to its Smart Rebuild, **+1** to Aimed Shots. On a Head Aimed Shot, 5s count as 6s for causing Critical Injuries. ${NO_CAP}`,
        page: '46',
    }),
    w({
        id: 'tsunami-arms-nekomata-c77', name: 'Tsunami Arms Nekomata', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rifle',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: `Range table: Sniper Rifle. Comes with a Sniper Rifle Rechamber and a Tech Rebuild that sees outlines through one layer of Thin or Thick cover. Charged, it fires through one layer of Thin or Thick cover and ablates 1 more SP. ${mk('tsunami-arms-nekomata', 'Tsunami Arms Nekomata')}`,
        page: '46',
    }),
    w({
        id: 'tsunami-arms-rasetsu-c77', name: 'Tsunami Arms Rasetsu', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 10000, price: 'Super Luxury', tags: ['Excellent', 'Tech'],
        text: `Range table: Anti-Materiel Rifle. Comes with a Smartgun Link, a Sniper Rifle Rechamber, a Sniper Long Barrel, a Sniping Scope and a Tech Rebuild that sees outlines through one layer of Thin or Thick cover. Fires Improved Smart Ammunition as if Smart Rebuilt. Aimed Shots deal +1d6 (7d6). Charged, it halves SP but can't go through cover. A charged hit with Improved Smart Ammunition allows a second attack (no Action, no ammo, may be Aimed) at a different target within 10 m, as ROF 2. After a charged attack, next Round it charges without a Move Action. Counts as Silenced while mounted on a vehicle or similar power source. Only a Tech with Maker Rank 7+ can modify or fabricate it. ${NO_CAP}`,
        page: '46',
    }),
    w({
        id: 'tyger-claw-m25-masakado-c77', name: 'Tyger Claw M25 Masakado', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 5, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 1200, price: 'Very Expensive', tags: ['Excellent'],
        text: `Range table: Scout Rifle. Comes with a Long Scope, a Silencer, a Sniper Scout Barrel and a Sniping Scope. ${BOLT}`,
        page: '47',
    }),
    w({
        id: 'sanroo-hello-cutie-matchmaker-c77', name: 'Sanroo Hello Cutie Matchmaker', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '7d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 4600, price: 'Luxury', tags: ['Excellent'],
        text: 'Range table: Anti-Materiel Rifle. Comes with a Magrail Kit (Bipod and Jue Long Scope), a Smartgun Link, a Sniping Scope, a Sniper Long Barrel and a Sniper Rifle Rechamber, and the Upsized Power mod: BODY 14+ unless mounted. Its scope shows a mock "match rating" for each target: no game effect.',
        page: '47',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Bows and crossbows (pp. 47–). Capacity is left out, as for the official ones.
// ---------------------------------------------------------------------------------------------------------------

const BOWS: Weapon[] = [
    w({
        id: 'arasaka-ossc-56-tametomo-c77', name: 'Arasaka OSSC-56 Tametomo', type: 'Bow', skill: 'Archery', dmg: '5d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Arrow',
        cost: 1750, price: 'Very Expensive', tags: ['Excellent', 'Power'],
        text: 'Range table: Longbow. Comes with a Power Rebuild, a Reinforced String and a Smartgun Link. Folds or unfolds without an Action: folded, it\'s concealable but can\'t fire. A successor to the [Arasaka Origami](/compendium/weapons/arasaka-origami).',
        page: '47',
        aka: ['Arasaka OSSC-56 Tamaetomo'],
    }),
    w({
        id: 'budget-arms-impaler-c77', name: 'Budget Arms Impaler', type: 'Bow', skill: 'Archery', dmg: '5d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', ammo: 'Arrow',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: 'Range table: Bow. Comes with a Reinforced String; 3 slots open. BODY 8+ or a Cyberarm to wield. With BODY 11+, its Critical Injuries are rolled twice and you pick.',
        page: '47',
    }),
    w({
        id: 'militech-m-30-artemis-c77', name: 'Militech M-30 Artemis', type: 'Crossbow', skill: 'Archery', dmg: '5d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Arrow',
        cost: 7500, price: 'Luxury', tags: ['Excellent', 'Tech'],
        text: 'An electromag crossbow. Range table: Longbow. Comes with Long Limbs, a Magrail Kit (C-Thru and Headtoll), a Smart Scope (Opti-Zoom and Stalker Optics), a Reinforced String, a Sling and a Tech Rebuild Tech Upgraded to take one slot fewer (Optimized Rebuild). Charged, it sees outlines through and fires through one layer of Thin or Thick cover. Aimed Shots deal +1d6 (6d6).',
        page: '47',
    }),
    w({
        id: 'techtronika-ct-21-veter-c77', name: 'Techtronika CT-21 Veter', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', slots: 0, ammo: 'Arrow (damaging, non-poison only)',
        cost: 1000, price: 'Very Expensive', tags: ['Poor', 'Tech'],
        text: 'A railgun nailgun. Range table: Shortbow. Comes with a Supercharger and a Tech Rebuild: charging takes only half your MOVE (round down), given up before you\'ve moved that Turn. Can\'t load arrows that deal no damage (Arrowhypo, Sleep...) or carry poison (Biotoxin, Poison...). Without BODY 11+ or paired Cyberarms, −1 DEX and MOVE while wielded. Clearing a jam takes 2 Actions.',
        page: '48',
    }),
    w({
        id: 'nomad-laser-bow-c77', name: 'Nomad Laser-Bow', type: 'Bow', skill: 'Archery', dmg: '4d6', rof: 1, hands: 2, concealable: false, slots: 1, ammo: 'Arrow',
        cost: 400, price: 'Expensive',
        text: 'Range table: Shortbow. Comes with a Laser Sight and a Zenith. The Laser Sight goes on or off with an Action: on, and held in two hands, the bow is Excellent but you take −2 to Stealth (−4 against infrared or nightvision). **+1** to hit with its first Single Shot of a combat.',
        page: '48',
    }),
    w({
        id: 'eagletech-neo-hunter-wheelbow-c77', name: 'EagleTech Neo-Hunter Wheelbow', type: 'Bow', skill: 'Archery', dmg: '5d6', rof: 2, mag: 4, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Arrow',
        cost: 4000, price: 'Luxury', tags: ['Excellent', 'Power'],
        text: 'Range table: Bow. Comes with a Power Rebuild, a Reinforced String and a Smartgun Link. Its drum holds 4 arrows of up to 4 types (pick each shot). With 2+ arrows in the drum it\'s **ROF 2** but fires only from the drum; once empty it\'s a ROF 1 bow loading one arrow at a time until the drum is replaced (2 Reload Actions). Printed as Capacity 1/4, ROF 1/2.',
        page: '48',
    }),
    w({
        id: 'everest-ventureware-wip-crossbow-c77', name: 'Everest VentureWare WIP Crossbow', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, mag: 8, hands: 2, concealable: false, slots: 1, ammo: 'Arrow',
        cost: 750, price: 'Expensive',
        text: 'A magazine-fed crossbow. Range table: Shortbow. Comes with an Extended Magazine (removing or replacing it destroys the crossbow) and an Infrared Nightvision Scope. Fires only from the magazine: no hand-loading, and a Reload Action refills it. Spend a second arrow on a shot to ablate 1 more SP (2, or 3 with Armor-Piercing).',
        page: '48',
        aka: ['Winding Internal Process Crossbow'],
    }),
    w({
        id: 'midnight-arms-cbt-36-c77', name: 'Midnight Arms CBT-36', type: 'Crossbow', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, hands: 2, concealable: false, quality: 'Poor', slots: 2, ammo: 'Arrow',
        cost: 1500, price: 'Very Expensive', tags: ['Poor'],
        text: 'A man-portable ballista, fired with **Heavy Weapons**. Range table: Bow. Comes with a Foregrip and a Reinforced String, and the Upsized Power mod: BODY 12+ unless mounted. No Aimed Shots. **Excellent** while held in two hands, but still jams on a Critical Failure (1).',
        page: '48–49',
        aka: ['Combat Bolt Thrower'],
    }),
    w({
        id: 'centurian-essentials-rocket-slinger-c77', name: 'Centurian Essentials Rocket-Slinger', type: 'Crossbow', skill: 'Archery', dmg: '4d6', rof: 1, mag: 6, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Own High Precision arrows (50eb each)',
        cost: 2200, price: 'Very Expensive', tags: ['Excellent'],
        text: 'A ramjet crossbow. Range table: Assault Rifle. Comes with an Extended Magazine, an Infrared Nightvision Scope and a Sniping Scope, and the Ramjet Conversion Kit mod. Fires only its own modified High Precision arrows (50eb (Costly) each), which also work as High Velocity Ammunition. **3d6** beyond 50 m, **2d6** beyond 100 m. No Cocking Lever or Reinforced String.',
        page: '49',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Grenade and rocket launchers (pp. 49–50)
// ---------------------------------------------------------------------------------------------------------------

const LAUNCHERS: Weapon[] = [
    w({
        id: 'authority-double-boom-c77', name: 'Authority Double-Boom', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 2, hands: 2, concealable: false, slots: 2, ammo: 'Grenade',
        cost: 750, price: 'Very Expensive', tags: ['Power'],
        text: `A street-built double-barrel launcher. Range table: Grenade Launcher. Explosive. Comes with a Power Rebuild. Each barrel can hold a different grenade type; pick which to fire. ${NO_CAP}`,
        page: '49',
    }),
    w({
        id: 'united-armaments-modern-assault-weapon-maw-c77', name: 'United Armaments Modern Assault Weapon (MAW)', type: 'Grenade Launcher', skill: 'Heavy Weapons', dmg: '6d6', rof: 2, mag: 14, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Grenade',
        cost: 10000, price: 'Super Luxury', tags: ['Excellent', 'Smart'],
        text: 'Fires belt-fed 8-gauge explosive slugs. Range table: SMG. Comes with a Belt Box and a Smart Rebuild. **ROF 2**. Its explosions cover only 6 × 6 m (3 × 3 squares). An Action mounts or removes a one-handed ranged weapon (needn\'t be concealable) in its frame; switching between them is free whenever you fire. Each keeps its own attachments, mods and ammo. BODY 11+ or mounted to wield.',
        page: '49',
        aka: ['MAW'],
    }),
    w({
        id: 'militech-basilisk-stinger-launcher-c77', name: 'Militech Basilisk-Stinger Launcher', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 1, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rocket',
        cost: 3000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'An anti-tank launcher. Range table: Missile Launcher. Explosive. Comes with a Long Tube and a Smart Rebuild. Fires Smart ammunition without a Targeting Scope. Improved Smart rockets it fires reroll 1s on damage dice against vehicles until higher. Comes with one Improved Smart Rocket.',
        page: '49',
    }),
    w({
        id: 'nokota-condor-c77', name: 'Nokota Condor', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '7d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Rocket',
        cost: 2300, price: 'Very Expensive', tags: ['Excellent'],
        text: 'A "sniper" rocket launcher. Range table: Sniper Rifle. Explosive. Comes with an Extended Magazine, a Silencer and a Sniping Scope, and the Payload Conversion Kit mod: its explosions cover only 6 × 6 m (3 × 3 squares), and the Silencer quiets the launch but not the blast.',
        page: '50',
    }),
    w({
        id: 'techtronika-t40-uragan-c77', name: 'Techtronika T40 Uragan', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 10, hands: 2, concealable: false, slots: 2, ammo: 'Rocket',
        cost: 1200, price: 'Very Expensive',
        text: 'Range table: Rocket Launcher. Explosive. Comes with a Long Scope. Its magazine holds up to 5 rocket types (pick each shot). Reloading takes 3 Actions.',
        page: '50',
    }),
    w({
        id: 'techtronika-aldecaldo-t45-aero-killer-c77', name: 'Techtronika / Aldecaldo T45 Aero-Killer', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 10, hands: 2, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Rocket',
        cost: 5000, price: 'Luxury', tags: ['Excellent', 'Smart'],
        text: 'The Aldecaldos\' rebuild of the [Uragan](/compendium/weapons/techtronika-t40-uragan-c77). Range table: Missile Launcher. Explosive. Comes with an Infrared Nightvision Scope, a Sniping Scope, a Rocket Long Tube and a Smart Rebuild, and the Modular Rails mod. Fires Smart Rockets without a Targeting Scope. Improved Smart rounds it fires reroll 1s on damage dice against vehicles, Full Body Conversions and drones until higher. Its magazine holds up to 5 rocket types (pick each shot). Reloading takes 3 Reload Actions.',
        page: '50',
        aka: ['Aero-Killer'],
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Melee weapons (pp. 50–)
// ---------------------------------------------------------------------------------------------------------------

const MELEE: Weapon[] = [
    w({
        id: 'budget-arms-cut-o-matic-c77', name: 'Budget Arms Cut-O-Matic', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6 / 4d6', rof: 1, hands: 1, concealable: false,
        cost: 1000, price: 'Very Expensive',
        text: 'A chainsword. ROF 1. An Action revs it until dropped, stowed or revved down (an Action): revved, it\'s a one-handed Very Heavy Melee Weapon (4d6) that ablates 2 more SP whenever it ablates (3 in all). Revved, a 1 on the Attack Check stalls the motor and it revs down.',
        page: '50',
    }),
    w({
        id: 'claw-c77', name: 'Claw', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 500, price: 'Expensive',
        text: 'Keeps halving SP when thrown, but a throw can\'t be half of a ROF 2 attack. In the hands of someone with BODY 8+: its Critical Injuries deal +5 Bonus Damage (10), and thrown it deals **4d6**.',
        page: '50',
    }),
    w({
        id: 'electric-baton-c77', name: 'Electric Baton', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false,
        cost: 500, price: 'Expensive',
        text: 'Damage that would take someone below 1 HP leaves them **Unconscious at 1 HP**. Once per Round, when it gets damage past armour it also hits like EMP Ammunition: resist with a `DV13` Cybertech Check (`DV15` on an Aimed Shot) or 1 piece of cyberware is disabled; 2 pieces if the hit also caused a Critical Injury.',
        page: '50–51',
    }),
    w({
        id: 'kanabo-c77', name: 'Kanabo', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '5d6, drop lowest', rof: 1, hands: 2, concealable: false,
        cost: 750, price: 'Expensive',
        text: 'A Japanese war club. BODY 9+ to wield.',
        page: '51',
    }),
    w({
        id: 'kendachi-m-55-powersword-c77', name: 'Kendachi M-55 Powersword', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent',
        cost: 10000, price: 'Super Luxury', tags: ['Excellent'],
        text: 'A high-frequency blade. With the right biometric key, sacrifice your Move Action to switch the vibration on (off: no Action; it also stops if dropped). On, it attacks through Thin cover as an active Tech Rebuild would, ignores armour **below SP15** entirely, and ablates 1 more SP whenever it ablates.',
        page: '51',
    }),
    w({
        id: 'neurotoxin-knife-c77', name: 'Neurotoxin Knife', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, mag: 4, hands: 1, concealable: true, ammo: 'Poison, Biotoxin or Neurotoxin doses',
        cost: 500, price: 'Expensive',
        text: 'Its cartridge holds up to 4 doses of Poison, Biotoxin or Neurotoxin. When it deals damage you may inject a dose (no Action), resolved separately from the hit\'s damage. A new cartridge takes a Reload Action.',
        page: '51',
    }),
    w({
        id: 'punknife-c77', name: 'Punknife', type: 'Medium Melee Weapon', skill: 'Melee Weapon', dmg: '2d6', rof: 2, hands: 1, concealable: true, quality: 'Excellent',
        cost: 500, price: 'Expensive', tags: ['Excellent'],
        text: 'A throwing knife: thrown on the Shortbow range table to 30 m, it keeps halving SP and a throw can be half of a ROF 2 attack.',
        page: '51',
    }),
    w({
        id: 'repurposed-sledgehammer-c77', name: 'Repurposed Sledgehammer', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6 / 5d6', rof: 1, hands: 2, concealable: false,
        cost: 500, price: 'Expensive',
        text: 'Comes with a Long Handle: reach **4 m**. BODY 11+ to wield. With BODY 13+ it deals **5d6**, and anyone it hits must beat `DV15` Athletics or fall Prone.',
        page: '51',
    }),
    w({
        id: 'techtronika-razor-c77', name: 'Techtronika Razor', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Poor',
        cost: 500, price: 'Expensive', tags: ['Poor'],
        text: 'A heavy machete. With BODY 9+, its Critical Injuries deal +5 Bonus Damage (10).',
        page: '51–52',
    }),
    w({
        id: 'tomahawk-c77', name: 'Tomahawk', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: true,
        cost: 250, price: 'Premium',
        text: 'Keeps halving SP when thrown, and a throw can be half of a ROF 2 attack.',
        page: '52',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Variants (pp. 52–53): the known Ironfakes (bootlegs) and Darkhounds (Barghest street rebuilds). The variant rules
// themselves, for making others, are on the reference page.
// ---------------------------------------------------------------------------------------------------------------

const IRONFAKE = 'An Ironfake (bootleg) of the';
const DARKHOUND = 'A Darkhound (Barghest rebuild) of the';
const DH_AMMO = 'Ammo bought for it costs double, a price category higher, and fits only this gun. Ablates 1 more SP whenever it ablates.';
const base = (id: string, name: string) => `[${name}](/compendium/weapons/${id}-c77)`;

const VARIANTS: Weapon[] = [
    w({
        id: 'ara-sake-mama-yuri-c77', name: 'Ara-Sake Mama-Yuri', type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Poor', ammo: 'Very Heavy Pistol',
        cost: 50, price: 'Premium', tags: ['Exotic', 'Poor', 'Ironfake'],
        text: `${IRONFAKE} ${base('arasaka-tamayura', 'Arasaka Tamayura')}. Its own Armor-Piercing ammunition costs 10eb (Everyday) per 10, fits only this gun, and loads despite it being Exotic.`,
        page: '52',
    }),
    w({
        id: 'ara-sake-no-walking-c77', name: 'Ara-Sake No-Walking', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 21, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 125, price: 'Premium', tags: ['Exotic', 'Poor', 'Ironfake'],
        text: `${IRONFAKE} ${base('arasaka-nowaki', 'Arasaka Nowaki')}. Comes with a Battle Barrel. No Autofire. Every shot is a 3-round burst that ablates 1 more SP.`,
        page: '52',
    }),
    w({
        id: 'bang-bao-gg-69-leon-c77', name: 'Bang Bao GG-69 Leon', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 45, hands: 1, concealable: false, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 1250, price: 'Very Expensive', tags: ['Exotic', 'Poor', 'Smart', 'Ironfake'],
        text: `${IRONFAKE} ${base('kang-tao-g-58-dian', 'Kang Tao G-58 Dian')}. Comes with an Autoloader, a Smart Rebuild and SMG Cyclic Internals (SMG 4). Folds or unfolds with an Action: folded, it's concealable but doesn't work.`,
        page: '52',
    }),
    w({
        id: 'constant-shootin-guns-mutiny-c77', name: 'Constant-Shootin Guns Mutiny', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 12, hands: 1, concealable: true, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 125, price: 'Premium', tags: ['Exotic', 'Poor', 'Ironfake'],
        text: `${IRONFAKE} ${base('constitutional-arms-unity', 'Constitutional Arms Unity')}. ${aimed('4d6')}`,
        page: '52',
    }),
    w({
        id: 'constant-shootin-guns-tyranny-c77', name: 'Constant-Shootin Guns Tyranny', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 14, hands: 1, concealable: false, quality: 'Poor', ammo: 'Heavy Pistol',
        cost: 500, price: 'Very Expensive', tags: ['Exotic', 'Poor', 'Power', 'Ironfake'],
        text: `${IRONFAKE} ${base('constitutional-arms-liberty', 'Constitutional Arms Liberty')}. Comes with a Pistol Long Barrel and a Power Rebuild. ${aimed('4d6')}`,
        page: '52',
    }),
    w({
        id: 'mechromatica-hurricane-c77', name: 'Mechromatica Hurricane', type: 'Rocket Launcher', skill: 'Heavy Weapons', dmg: '8d6', rof: 1, mag: 10, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rocket',
        cost: 600, price: 'Very Expensive', tags: ['Exotic', 'Poor', 'Ironfake'],
        text: `${IRONFAKE} ${base('techtronika-t40-uragan', 'Techtronika T40 Uragan')}. Comes with a Long Scope. Its magazine holds up to 5 rocket types (pick each shot). Reloading takes 3 Actions.`,
        page: '52',
    }),
    w({
        id: 'militiatech-tycoon-c77', name: 'MilitiaTech Tycoon', type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6 / 4d6', rof: 2, mag: 21, hands: 1, concealable: true, quality: 'Poor', ammo: 'Medium Pistol',
        cost: 375, price: 'Expensive', tags: ['Exotic', 'Poor', 'Tech', 'Ironfake'],
        text: `${IRONFAKE} ${base('militech-ticon', 'Militech Ticon')}. Comes with a Pistol Long Barrel and a Tech Rebuild. ${BURST3} Charged, it's ROF 1 and deals **4d6** (printed "+1d6 (4d6)"). **+2** to Conceal/Reveal Object to hide it under clothing.`,
        page: '52',
    }),
    w({
        id: 'militiatech-n32-huge-man-gun-c77', name: 'MilitiaTech N32 Huge-Man-Gun', type: 'Machine Gun', skill: 'Autofire', dmg: '—', rof: 1, mag: 300, hands: 2, concealable: false, quality: 'Poor', ammo: 'Rifle',
        cost: 2500, price: 'Luxury', tags: ['Exotic', 'Poor', 'Power', 'Ironfake'],
        text: `${IRONFAKE} ${base('militech-mk-31-hmg', 'Militech Mk. 31 HMG')}. Comes with a Power Rebuild. Autofire (Machine Gun 5) and Suppressive Fire only, 20 rounds each. BODY 12+ unless mounted; without BODY 14+, −2 MOVE while wielded. Reloading takes 3 Actions.`,
        page: '52',
    }),
    w({
        id: 'rust-on-it-tb-2-cleaver-c77', name: 'Rust-On-It TB-2 Cleaver', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 2, hands: 2, concealable: false, quality: 'Poor', ammo: 'Slug or Shotgun Shell',
        cost: 300, price: 'Expensive', tags: ['Exotic', 'Poor', 'Tech', 'Ironfake'],
        text: `${IRONFAKE} ${base('rostovic-db-2-satara', 'Rostović DB-2 Satara')}. Comes with a Tech Rebuild. 2 rounds, which can't be expanded by any means; each barrel can hold a different ammo type (pick which to fire).`,
        page: '52',
    }),
    w({
        id: 'hansen-armory-m2070-soldier-c77', name: 'Hansen Armory M2070 Soldier', type: 'Shotgun', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 12, hands: 2, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 2500, price: 'Luxury', tags: ['Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('constitutional-arms-m2038-tactician', 'Constitutional Arms M2038 Tactician')}. Comes with an Extended Magazine, a Power Rebuild, a Shotgun Rechamber, a Sling and a Tactical Light. Shotgun Shells deal **4d6**. ${DH_AMMO}`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-mauler-c77', name: 'Hansen Armory Mauler', type: 'Shotgun', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, ammo: 'Slug or Shotgun Shell',
        cost: 1500, price: 'Very Expensive', tags: ['Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('militech-crusher-circa-207x', 'Militech Crusher (circa 207X)')}. Fired with **Handgun**. Comes with a Power Rebuild, a Shotgun Choke, a Shotgun Rechamber, a Sling and a Tactical Light. Shotgun Shells deal **4d6**. ${DH_AMMO}`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-m-11af-concord-c77', name: 'Hansen Armory M-11AF Concord', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 21, hands: 1, concealable: true, ammo: 'Heavy Pistol',
        cost: 2000, price: 'Very Expensive', tags: ['Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('militech-m-10af-lexington', 'Militech M-10AF Lexington')}. Comes with an Auto-Compensator, a Pistol Autosear and a Power Rebuild. Autofire (Machine Pistol 3) and Suppressive Fire. ${DH_AMMO}`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-m227-freeman-c77', name: 'Hansen Armory M227 Freeman', type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 2, mag: 30, hands: 1, concealable: false, ammo: 'Medium Pistol',
        cost: 2000, price: 'Very Expensive', tags: ['Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('militech-m221-saratoga-military', 'Militech M221 Saratoga (Military)')}. Comes with a Foregrip, a Folding Structure, a Heavy Barrel, a Power Rebuild, a Sling, SMG Cyclic Internals and an SMG Short Barrel. Autofire (SMG 4) and Suppressive Fire. **Excellent** while held in two hands. Its own Armor-Piercing ammunition costs 60eb (Premium) per 10. Ablates 1 more SP whenever it ablates.`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-m-77-private-c77', name: 'Hansen Armory M-77 Private', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 12, hands: 1, concealable: false, ammo: 'Heavy Pistol',
        cost: 1500, price: 'Very Expensive', tags: ['Tech', 'Darkhound'],
        text: `${DARKHOUND} ${base('militech-m-76e-omaha', 'Militech M-76e Omaha')}. Comes with a Pistol Long Barrel, a Tech Rebuild and a Zenith. Once charged it stays charged until the end of a Turn it fires in; charged, it keeps ROF 2 and fires a 3-round burst every attack. Ablates 1 more SP uncharged, 2 more charged. Ammo bought for it costs double, a price category higher, and fits only this gun.`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-m262s-trojan-c77', name: 'Hansen Armory M262s Trojan', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 30, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 2500, price: 'Luxury', tags: ['Excellent', 'Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('militech-m251s-ajax', 'Militech M251s Ajax')}. Comes with Burst Mod Internals (Selective) and a Power Rebuild. Autofire (Assault Rifle 4) and Suppressive Fire. ${DH_AMMO}`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-python-c77', name: 'Hansen Armory Python', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 30, hands: 2, concealable: false, ammo: 'Rifle',
        cost: 1200, price: 'Very Expensive', tags: ['Darkhound'],
        text: `${DARKHOUND} ${base('nokota-d5-copperhead', 'Nokota D5 Copperhead')}. Comes with a Carbine Barrel, a Constant Recoil System (Machine Gun 3) and a Foregrip. **Excellent** while held in two hands. ${DH_AMMO}`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-wendigo-c77', name: 'Hansen Armory Wendigo', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 10500, price: 'Super Luxury', tags: ['Excellent', 'Tech', 'Darkhound'],
        text: `${DARKHOUND} ${base('tsunami-arms-nekomata', 'Tsunami Arms Nekomata')}. Comes with an Infrared Nightvision Scope, a Sniper Rifle Rechamber and a Tech Rebuild that sees outlines through one layer of Thin or Thick cover. Charged, it fires through one layer of Thin or Thick cover. Ablates 1 more SP uncharged, 2 more charged. Ammo bought for it costs double, a price category higher, and fits only this gun.`,
        page: '53',
    }),
    w({
        id: 'hansen-armory-chupacabra-c77', name: 'Hansen Armory Chupacabra', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 3500, price: 'Luxury', tags: ['Excellent', 'Power', 'Darkhound'],
        text: `${DARKHOUND} ${base('tsunami-arms-kyubi', 'Tsunami Arms Kyubi')}. Comes with a Battle Barrel, a Foregrip, a Power Rebuild and a Sniping Scope. Held in two hands, **+1** to Aimed Shots. ${DH_AMMO}`,
        page: '53',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Ammunition (pp. 53–54)
// ---------------------------------------------------------------------------------------------------------------

type A = Omit<Ammo, 'kind' | 'sources'> & { page: string };
const a = ({ page, ...e }: A): Ammo => ({ ...e, kind: 'ammo', sources: [{ book: 'corgo77', page }] });
const BULLETS = ['Medium Pistol', 'Heavy Pistol', 'Very Heavy Pistol', 'Rifle'];
const HOVER = 'Thrown only (not from a Grenade Launcher): it hovers over the 2 × 2 m square it would have landed on.';

const AMMO: Ammo[] = [
    a({
        id: 'combo-casings-c77', name: 'Combo Casings', category: 'Accessory', fits: [...BULLETS, 'Slug', 'Shotgun Shell', 'Arrow'],
        cost: 50, price: 'Costly', unit: 'a box of 10 Dual-Casings; 250eb (Premium) a box of 10 Tri-Casings',
        text: 'Adapter casings that merge 2 (Dual) or 3 (Tri) arrows, bullets, shells or slugs into one round with all their effects; if any of them deals no damage, the round deals none (other effects still happen). The box\'s jig makes 10 in one Action; by hand, an Action per round. Not reusable. Firing them, the weapon counts one quality lower (Poor becomes non-functional: Destroyed after the shot, but not beyond repair); quality-raising attachments still work on the lowered base.',
        page: '53',
        aka: ['Dual-Casings', 'Tri-Casings'],
    }),
    a({
        id: 'drone-lure-c77', name: 'Drone Lure', category: 'Grenade', fits: ['Grenade'],
        cost: 1000, price: 'Very Expensive', unit: 'each',
        text: `An electronic-warfare decoy. ${HOVER} For 5 Rounds it signals over 10 × 10 m (5 × 5 squares) around itself: drones not directly controlled by anyone that start their Turn in or move through the area must beat \`DV21\` Concentration (with their Combat Number) or prioritise attacking or watching the lure over anyone who hasn't engaged them since their last Turn. Then it drops, destroyed beyond repair.`,
        page: '53',
    }),
    a({
        id: 'homing-adapter-kit-c77', name: 'Homing Adapter Kit', category: 'Accessory', fits: ['Grenade'],
        cost: 250, price: 'Expensive', unit: 'each',
        text: `An Action and a minute turn one non-hovering, non-Smart grenade into a **Homing** grenade (the kit is used up). ${HOVER} For the rest of the Round it scans 14 × 14 m (7 × 7 squares), through smoke, glass and darkness but not ceilings or closed vehicle roofs, and picks what it judges the biggest threat to its user (ally or not). At the start of the next Round it flies over any cover at that target and detonates as normal; dodging it takes \`DV17\` Evasion (for those who can dodge explosives). While hovering it can be shot with an Aimed Shot, which blows it up harmlessly. Not with Wall-Piercing Grenades.`,
        page: '53–54',
    }),
    a({
        id: 'hvap-ammunition-c77', name: 'HVAP Ammunition', category: 'Non-Basic', fits: BULLETS,
        cost: 500, price: 'Expensive', unit: 'per 10',
        text: 'Counts as [Armor-Piercing](/compendium/ammo/armor-piercing-ammunition), [High Precision](/compendium/ammo/high-precision-ammunition) and [High Velocity](/compendium/ammo/high-velocity-ammunition) at once.',
        page: '54',
    }),
    a({
        id: 'improved-emp-ammunition-c77', name: 'Improved EMP Ammunition', category: 'Non-Basic', fits: ['Arrow', 'Shotgun Shell', 'Grenade', 'Rocket'],
        cost: 100, price: 'Premium', unit: 'per 10 arrows or shells; 500eb (Expensive) per grenade or rocket',
        text: 'Works as Core\'s EMP ammunition (p. 346) but still deals damage, without ablating SP or causing Critical Injuries. Against a target with SP 1+ the damage is 1d6 less (min 2d6), except against drones and Full Body Conversions, which take it all.',
        page: '54',
    }),
    a({
        id: 'laser-grenade-c77', name: 'Laser Grenade', category: 'Grenade', fits: ['Grenade'],
        cost: 500, price: 'Expensive', unit: 'each',
        text: `${HOVER} For 3 Rounds it fires lasers over 6 × 6 m (3 × 3 squares) around itself: anyone who starts their Turn in or moves through the area must beat \`DV17\` Evasion or Contortionist or take **4d6**. Ignores armour below SP12 entirely, doesn't ablate, can't damage cover; its Critical Injuries are rolled twice and the user picks. Then it drops, destroyed beyond repair.`,
        page: '54',
    }),
    a({
        id: 'overpressure-ammunition-c77', name: 'Overpressure Ammunition/Warbow Arrow', category: 'Non-Basic', fits: [...BULLETS, 'Slug', 'Shotgun Shell', 'Arrow'],
        cost: 50, price: 'Costly', unit: 'per 10',
        text: 'On a Critical Success (10) on the Attack Check, the exploding d10 is also added to the damage before armour. A Poor weapon that fires it is Destroyed (not beyond repair).',
        page: '54',
        aka: ['Overpressure Ammunition', 'Warbow Arrow'],
    }),
    a({
        id: 'recon-grenade-c77', name: 'Recon Grenade', category: 'Grenade', fits: ['Grenade'],
        cost: 500, price: 'Expensive', unit: 'each',
        text: 'Thrown or launched. Scans 10 × 10 m (5 × 5 squares) where it lands and sends it to your Neuroport: everyone there is marked for 3 Rounds, their outlines visible to you through Thin or Thick cover, smoke, darkness and any obscurement. **+1** to hit a marked target with Smart or Improved Smart Ammunition.',
        page: '54',
    }),
    a({
        id: 'sonic-grenade-c77', name: 'Sonic Grenade', category: 'Grenade', fits: ['Grenade'],
        cost: 500, price: 'Expensive', unit: 'each',
        text: 'No damage. Anyone hit must beat `DV17` Resist Torture/Drugs or suffer the effects of the **Concussion** and **Lost Ear** Critical Injuries, without their Bonus Damage or Death Save penalty.',
        page: '54',
    }),
    a({
        id: 'sticky-adapter-kit-c77', name: 'Sticky Adapter Kit', category: 'Accessory', fits: ['Grenade'],
        cost: 50, price: 'Costly', unit: 'each',
        text: 'An Action and a minute turn one non-hovering, damaging grenade into a **Sticky** one (the kit is used up): **−2** to dodge it. Not with Wall-Piercing Grenades.',
        page: '54',
    }),
    a({
        id: 'subsonic-ammunition-c77', name: 'Subsonic Ammunition', category: 'Non-Basic', fits: [...BULLETS, 'Slug'],
        cost: 40, price: 'Costly', unit: 'per 10',
        text: '**−2** to Checks to hear a Single Shot fired with it.',
        page: '54',
    }),
    a({
        id: 'wall-piercing-grenade-c77', name: 'Wall-Piercing Grenade', category: 'Grenade', fits: ['Grenade'],
        cost: 250, price: 'Expensive', unit: 'each',
        text: 'Only detonates on hitting cover. Through one layer of Thin cover it drills to the far side and blows as a **6d6** explosive over 6 × 6 m (3 × 3 squares) outward from the impact point, like a Shotgun Shell. Thick cover counts as Thin of the same material (Thick Concrete 25 HP becomes Thin Concrete 10 HP) and only that cover takes the damage; any excess doesn\'t carry to targets behind. No Homing or Sticky Adapter Kits.',
        page: '54',
    }),
];

export const C77_WEAPONS: Entry[] = [
    ...PISTOLS,
    ...SMGS,
    ...SHOTGUNS,
    ...ASSAULT_RIFLES,
    ...MACHINE_GUNS,
    ...SNIPER_RIFLES,
    ...BOWS,
    ...LAUNCHERS,
    ...MELEE,
    ...VARIANTS,
    ...AMMO,
];
