import type { Armor, Attachment, Cyberware, Drug, Entry, Hardware, Source, Vehicle, Weapon } from '../types';

// Corgo's 77 Collection V3, pp. 121–152: iconics (weapons, cyberware, drugs, vehicles and the rest). Book id corgo77; ids end in -c77.
//
// Iconics are never sold or sourced: they're story rewards, and a Tech fabricates one only from its Blueprint.
// `price` is the listing's Category (for repairs and Tech Upgrades), with no `cost`; the fabrication DV,
// materials and time open each text. Iconic weapons follow the Exotic rules (Basic ammunition only, no attachment
// slots) unless the text says otherwise, so a ranged iconic's `slots` is 0 unless printed. The general rules
// (pp. 121–122, 149) are for the reference page.

const src = (page: string): Source[] => [{ book: 'corgo77', page }];

const NOT_SOLD = '· Iconic, never sold';

/** "Fabrication (needs its Blueprint): DV24, 1,000eb, 2 weeks." */
const fab = (dv: number, eb: string, time: string) => `**Fabrication** (needs its Blueprint): DV${dv}, ${eb}eb, ${time}.`;
/** An iconic with no Blueprint */
const noFab = (how: string) => `**Can't be fabricated**: ${how}.`;

type In<E extends Entry> = Omit<E, 'kind' | 'sources' | 'unit' | 'tags' | 'category'> & { category?: string; page: string; tags?: string[] };

const base = <E extends Entry>(kind: E['kind'], { page, tags, ...e }: In<E>, extraTags: string[] = []): E =>
    ({ ...e, kind, category: e.category ?? (e as { type?: string }).type, unit: NOT_SOLD, tags: ['Iconic', ...extraTags, ...(tags ?? [])], sources: src(page) }) as unknown as E;

const weapon = (e: In<Weapon>): Weapon => base<Weapon>('weapons', e, e.quality === 'Excellent' ? ['Excellent'] : []);
const chrome = (e: In<Cyberware>): Cyberware => base<Cyberware>('cyberware', e);
const drug = (e: In<Drug>): Drug => base<Drug>('drugs', e);
const mod = (e: In<Attachment>): Attachment => base<Attachment>('attachments', e);
const car = (e: In<Vehicle>): Vehicle => base<Vehicle>('vehicles', e);

// Phrases the weapons share
const BURST = (n: number) => `Single Shot fires a ${n}-round burst (all that's left if fewer).`;
const CRIT5 = '5s count as 6s for Critical Injuries';
const REROLL1 = 'damage dice that roll 1 are rerolled until higher';
const SPARE = 'It can leave a target it would drop below 1 HP Unconscious at 1 HP instead.';
const NONBASIC = 'Loads Non-Basic Ammunition despite being Iconic.';
const MOVE_RELOAD = 'Reloads with no Action by giving up the Move Action, with another hand free.';
const NO_IMPLOSION = 'A Critical Failure on its attack never rolls the implosion d10 (Advanced Smartlink).';
const LEAP = 'Leaping Strike: after moving at least 6 m/yds this Turn, lunge 4 m/yds forward (no MOVE spent) and attack for **4d6**, using half its ROF 2.';
const BOLT = 'After each shot, an Action works the bolt before it fires again.';
const RANGE = (t: string) => `Range table: ${t}.`;
const WITH = (a: string) => `Comes with ${a}.`;

// The variant families (pp. 147–149): each known variant is built on a base weapon, named in its text
const PUP = 'BARGHEST Prevention Unit Prototype (PUP) variant: Iconic and Excellent, with up to 750eb of attachments and mods, and it ablates **1 more SP** whenever it ablates armour.';
const SVAROG =
    "Techtronika Svarog variant: Iconic and Excellent, still loads Non-Basic Ammunition (unless its base takes only one type), and sets anything it damages on fire on top of its ammunition's effects (Incendiary Ammunition doesn't stack with that).";
const XMOD =
    'X-MOD2 variant: Iconic and Excellent, loads Non-Basic Ammunition whatever its base says, gets up to 1,000eb of attachments, mods and Tech Upgrades (even past its slots), and takes a second Weapon Mod (a third with the Mod Nexus Tech Upgrade; never the same mod twice).';
const ON = (b: string) => `Built on the ${b}.`;

const QUICKHACK_BLACKWALL =
    'For anyone with a Neuroport: **6d6** straight to HP (armour not ablated), 1d6 Humanity Loss, MOVE −1d6 for 3 Rounds and the Short Circuit Quickhack; if the damage roll is a crit (two 6s), the Brain Injury effect without its Bonus Damage. Against the Seriously Wounded: **8d6**, MOVE −2d6, and they fall Prone. The Mortally Wounded instead roll a Death Save at +10 penalty.';

// ---------------------------------------------------------------------------------------------------------------
// Armour, cyberware, gear, drugs and weapon mods
// ---------------------------------------------------------------------------------------------------------------

const ARMOR: Armor[] = [
    base<Armor>('armor', {
        id: 'arasaka-kagami-neo-kabuto-c77',
        name: 'Arasaka "Kagami" Neo-Kabuto',
        category: 'Armor',
        sp: 13,
        penalty: 0,
        location: 'Head',
        price: 'Super Luxury',
        text: `${noFab('no Blueprint; Sandayu Oda\'s own helmet')} Iconic SP13 head armour with no armour penalty; all ablation it would suffer is 1 less (min 0), and after 10 minutes without losing SP it repairs itself to SP13. Built-in Smart Glasses with a Tech Upgrade (+1 slot): Anti-Dazzle, Image Enhance and Targeting Scope. Worn by someone with Melee Weapon 7+ and Evasion 7+, or Combat Awareness 6+: **+1** to Melee Weapon (+2 for Aimed Shots) and Evasion Checks. Anyone targeting the wearer with Smart or Improved Smart Ammunition takes **−2** to the attack.`,
        page: '122',
        aka: ['Kagami'],
    }),
];

const NO_SLOT = 'Takes no option slot (Iconic cyberware options never do unless stated).';

const CYBERWARE: Cyberware[] = [
    chrome({
        id: 'adreno-trigger-c77',
        name: 'Adreno-Trigger',
        category: 'Neuralware',
        install: 'Clinic',
        hl: '14 (4d6)',
        needs: 'Adrenaline Convertor',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic Neuralware. The Adrenaline Convertor lasts twice as long (**4 Rounds**), and while it's active you take your Move Action (only that) as if first in the Initiative Queue, whatever you rolled: even before Demons and vehicles. ${NO_SLOT}`,
        page: '122',
    }),
    chrome({
        id: 'axolotl-c77',
        name: 'Axolotl',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '14 (4d6)',
        price: 'Luxury',
        tags: ['Borgware'],
        text: `${fab(29, '5,000', '1 month')} Iconic Neuralware, Borgware. On install, pick one other installed cyberware with a limited duration: that duration **doubles** (a [Sandevistan](/compendium/cyberware/sandevistan) lasts 2 minutes). ${NO_SLOT}`,
        page: '122',
    }),
    chrome({
        id: 'chrome-compressor-c77',
        name: 'Chrome Compressor',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '—',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} Iconic Neuralware with no Humanity Loss of its own. While installed, every other installed cyberware lowers your maximum Humanity by **1 less** (2 less for Borgware). Only one at a time. ${NO_SLOT}`,
        page: '122',
    }),
    chrome({
        id: 'cox-2-cybersomatic-optimizer-c77',
        name: 'COX-2 Cybersomatic Optimizer',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '3 (1d6)',
        needs: 'Neuroport Cyberdeck Port and Bioconductor',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Neuralware. When you roll Synapse Burnout's damage, 4s and 5s count as 6s for Critical Injuries. ${NO_SLOT}`,
        page: '122',
    }),
    chrome({
        id: 'deep-field-visual-interface-c77',
        name: 'Deep-Field Visual Interface',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '7 (2d6)',
        needs: 'Visual Cortex Support',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Neuralware. With an active Targeting Scope, an Aimed Shot at a target **51 m/yds or more** away rerolls damage dice that land on 1 until higher. ${NO_SLOT}`,
        page: '122',
    }),
    chrome({
        id: 'militech-apogee-os-c77',
        name: "Militech 'Apogee' OS",
        category: 'Neuralware',
        install: 'Not stated',
        hl: 'Not stated',
        slots: 1,
        needs: 'Sandevistan',
        price: 'Super Luxury',
        tags: ['Borgware', 'Speedware'],
        text: `${fab(29, '25,000', '5 months')} Iconic Sandevistan operating system. The Sandevistan takes **one more Neuralware option slot** and counts as Borgware for maximum Humanity; each activation by a non-FBC user without a Cyberspine costs **1d6 Humanity Loss**. It activates with **no Action**, its Initiative bonus rises by 3 (**+6**), and it lasts **3 Rounds** (9 seconds). While active: you can dodge ranged attacks whatever your REF, ignore all penalties to MOVE and Evasion, and get **+2** to Aimed Shots. A Solo can also reassign Combat Awareness points with no Action whenever they make an Aimed Shot, use an alternate firing mode or resolve a Martial Arts Special Move. Cooldown 1 minute (20 Rounds), unless you take **3 Humanity Loss** per early reactivation, rising each time (3, 6, 9...).`,
        page: '122–123',
        aka: ['Apogee'],
    }),
    chrome({
        id: 'quantum-tuner-c77',
        name: 'Quantum Tuner',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '14 (4d6)',
        slots: 1,
        needs: 'Newton Module',
        price: 'Super Luxury',
        tags: ['Borgware'],
        text: `${fab(29, '10,000', '1 month')} Iconic Neuralware, Borgware; takes 1 Neuralware option slot. Halves the cooldown or recharge of every other installed cyberware that has one (min 1 Round, 3 seconds); stacks with the Newton Module's own reduction on its one chosen piece.`,
        page: '123',
    }),
    chrome({
        id: 'ram-reallocator-c77',
        name: 'RAM Reallocator',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '14 (4d6)',
        needs: 'RAM Manager',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Neuralware. The RAM Manager's bonus now comes after you fail **any** Interface Check, and is 1 higher (**+2**). ${NO_SLOT}`,
        page: '123',
    }),
    chrome({
        id: 'revulsor-c77',
        name: 'Revulsor',
        category: 'Neuralware',
        install: 'Hospital',
        hl: '7 (2d6)',
        needs: 'Reflex Tuner',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Neuralware. The Reflex Tuner's Initiative bonus rises by 1 (**+3**) and lasts **2 Rounds** (6 seconds) after activation. ${NO_SLOT}`,
        page: '123',
    }),
    chrome({
        id: 'cockatrice-optics-c77',
        name: 'Cockatrice Optics',
        category: 'Cyberoptics',
        install: 'Hospital',
        hl: '14 (4d6)',
        holds: 2,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic paired Cybereyes, installed together and one item for cost and Humanity Loss (not for Critical Injuries or repair). Each eye has **2 option slots** and comes with Color Shift, Image Enhance and Low Light/Infrared/UV, which can't be removed without destroying the eyes. Once per Round, when you inflict a random Critical Injury (not, say, a leg Aimed Shot's), **choose** it instead of rolling.`,
        page: '123',
    }),
    chrome({
        id: 'behavioral-imprint-synced-faceplate-c77',
        name: 'Behavioral Imprint-Synced Faceplate',
        category: 'Internal Body',
        install: 'Hospital',
        hl: '14 (4d6)',
        slots: 1,
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} Iconic Internal Body cyberware; takes 1 Internal Body option slot. A nanotech synthskin face that reshapes to a stored **behavioral imprint**, mannerisms included: you automatically pass Acting and similar Checks to pass as that person. Scanning one takes paired Cybereyes or Smart Glasses on the target for at least 5 minutes while they talk and emote (longer is better); your own imprint is stored on install. With [Audiovox](/compendium/cyberware/audiovox), [Chemskin](/compendium/cyberware/chemskin), [Techhair](/compendium/cyberware/techhair) and paired Cybereyes it works across the whole body. Can't change your size. Imprints on Memory Chips load with an Action and stay stored; switching between stored imprints is an Action, then a 30-minute cooldown.`,
        page: '123',
    }),
    chrome({
        id: 'electromag-recycler-c77',
        name: 'Electromag Recycler',
        category: 'Internal Body',
        install: 'Hospital',
        hl: '14 (4d6)',
        needs: 'Interface Plugs with the Feedback Circuit Enhancement',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic Internal Body cyberware. Plugged into a weapon with a Tech Rebuild, a hit with a charged shot lets you charge it at the start of your next Turn by giving up only your MOVE; a weapon that already charges on half MOVE then charges without giving up any of the Move Action. ${NO_SLOT}`,
        page: '123',
    }),
    chrome({
        id: 'isometric-stabilizer-c77',
        name: 'Isometric Stabilizer',
        category: 'Internal Body',
        install: 'Clinic',
        hl: '3 (1d6)',
        slots: 1,
        needs: 'Clutch Padding',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Internal Body cyberware; takes 1 Internal Body option slot. The Clutch Padding's bonus to BODY for BODY requirements now covers **every** weapon type and rises by 2 (**+3**).`,
        page: '123',
    }),
    chrome({
        id: 'chitin-c77',
        name: 'Chitin',
        category: 'External Body',
        install: 'Hospital',
        hl: '14 (4d6)',
        slots: 2,
        needs: 'Skinweave, Subdermal Armor or Dragoon Plating',
        price: 'Luxury',
        tags: ['Borgware'],
        text: `${fab(29, '5,000', '1 month')} Iconic External Body cyberware, Borgware; takes 2 External Body option slots. Damage that gets past your armour is reduced by **2** (by 4 if the attack also caused a Critical Injury). Cyberware armour that restores SP over time restores 1 more (2 SP).`,
        page: '124',
    }),
    chrome({
        id: 'peripheral-inverse-c77',
        name: 'Peripheral Inverse',
        category: 'External Body',
        install: 'Hospital',
        hl: '7 (2d6)',
        needs: 'Proxishield',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic External Body cyberware. The Proxishield's damage reduction now applies to **every** attack in a Round from within 6 m/yds, and reduces it by **2** (before armour) instead of 1. ${NO_SLOT}`,
        page: '124',
    }),
    chrome({
        id: 'rara-avis-c77',
        name: 'Rara Avis',
        category: 'Cyberware Enhancement',
        install: 'Not stated',
        hl: '—',
        needs: 'Skinweave or Subdermal Armor',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic Cyberware Enhancement for Skinweave or [Subdermal Armor](/compendium/cyberware/subdermal-armor): **+4 SP**, but the first ablation while at full SP takes 1 more SP. Can't raise [Dragoon Plating](/compendium/cyberware/dragoon-plating).`,
        page: '124',
    }),
    chrome({
        id: 'higurashi-20-13-mantis-blades-c77',
        name: 'Higurashi 20-13 Mantis Blades',
        category: 'Cyberarm',
        install: 'Hospital',
        hl: '14 (4d6)',
        slots: 2,
        needs: 'Paired Cyberarms (2 option slots in each)',
        price: 'Luxury',
        tags: ['Borgware', 'Weapon'],
        text: `${fab(29, '5,000', '1 month')} Iconic paired Cyberarm options; 2 option slots in **each** arm; counts as **2** Borgware installations. Each arm gets a one-handed **Excellent Heavy Melee Weapon** (3d6), concealed without a Check and popped out or in with no Action; that hand can't hold anything while it's out. With both out: wield them as one **Excellent ROF 2 Very Heavy Melee Weapon** (4d6) with a 4 m/yds reach, and ignore the movement penalty for climbing. A Critical Injury from either: roll three times and pick. With active Speedware and a total Initiative bonus of +4 or more, damage dice that roll 1 are rerolled until higher. The iconic [Mantis Blade](/compendium/cyberware/mantis-blade).`,
        page: '124',
    }),
    chrome({
        id: 'immovable-force-c77',
        name: 'Immovable Force',
        category: 'Cyberarm',
        install: 'Hospital',
        hl: '7 (2d6)',
        slots: 1,
        needs: 'Shock Absorber',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Iconic Cyberarm option; takes 1 Cyberarm option slot. The Shock Absorber's bonus to Autofire Checks rises by 1 (**+2**), and a Critical Failure on an Autofire Check doesn't roll the implosion d10 (the rest of the Critical Failure still happens).`,
        page: '124',
    }),
    chrome({
        id: 'relic-biochip-1-0-c77',
        name: 'Relic Biochip (1.0)',
        category: 'Chipware',
        install: 'Mall',
        hl: '—',
        needs: 'Chipware Socket',
        price: 'Super Luxury',
        text: `${fab(29, '60,000', '12 months')} Iconic Chipware holding one person's full personality and memories as an engram. Slotted, it lets you talk with that person as a digital avatar only you can see: a dead loved one, or whoever the GM puts on it. Nothing else. Having yourself copied onto one takes at least Reputation 9, 1,000,000eb and very good relations with Arasaka.`,
        page: '124',
        aka: ['Relic 1.0'],
    }),
    chrome({
        id: 'relic-biochip-2-0-c77',
        name: 'Relic Biochip (2.0)',
        category: 'Chipware',
        install: 'Mall',
        hl: '—',
        needs: 'Chipware Socket',
        text: `${noFab('only gifted or stolen from Arasaka; it has no Category and can\'t be Tech Upgraded')} Iconic Chipware. **In a dead body** whose brain and organs can still sustain life: within an hour it wakes as the engram's person, remembering only up to when the copy was made. Same STATs, cyberware and afflictions as the body; Skills and Role can be swapped for equal levels elsewhere, and LUCK moved to or from INT and COOL (or lowered to raise other non-BODY STATs). **In a living user** it can never be removed without killing them, and does nothing until they next fail a Death Save or go unconscious from stabilisation while Mortally Wounded: instead of dying they sleep 6 hours and wake at 5 HP, Seriously Wounded. From then the engram appears to them like a 1.0 and blends into them: EMP becomes **Stability (STAB) 10** (Empathy Checks use their starting EMP), they suffer **no Humanity Loss** from any source and can't go cyberpsycho. Each week STAB drops **2d6** (4d6 once below 5), 1d6 less for a restful week at GM discretion; it never comes back. The Stability Chart (p. 125) gives STAT points, Skill swaps, lost HP and memory effects at each step down; at 0, every hour alive costs 5 maximum HP and adds 1 to the Death Save for good.`,
        page: '125',
        aka: ['Relic 2.0', 'Relic'],
    }),
];

const HARDWARE: Hardware[] = [
    base<Hardware>('hardware', {
        id: 'netwatch-netdriver-mk-1-c77',
        name: 'NetWatch Netdriver Mk.1',
        category: 'Cyberdeck',
        slots: 14,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic Cyberdeck with **14 slots** for Programs or Hardware. Works only installed in a [Neuroport Cyberdeck Port](/compendium/cyberware/neuroport-cyberdeck-port). On Jacking In, activate one non-Black ICE Program or use one Interface Ability with no NET Action. **+1 NET Action** every Turn. Quickhacks and Programs that deal damage roll 1d6 more and drop the lowest; their durations, if any, double.`,
        page: '126',
    }),
    base<Hardware>('hardware', {
        id: 'militech-canto-mk-6-c77',
        name: 'Militech Canto Mk. 6',
        category: 'Cyberdeck',
        slots: 10,
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} Iconic Cyberdeck with **8 Program slots and 2 Hardware slots**. Works only installed in a [Neuroport Cyberdeck Port](/compendium/cyberware/neuroport-cyberdeck-port); once installed it can't come out for a month, except for 5,000eb and a week in a Hospital. **+1 NET Action** every Turn, and as many more as you like at **2 Humanity Loss** each. You hear voices from beyond the Blackwall. Grants the **Blackwall Gateway** Quickhack: DV10, +2 per extra target (max DV14); choose to spread it to up to 2 more targets within 20 m/yds, one Round apart, on a single roll. It ignores how many Passwalls you've Breached, and every attempt, hit or miss, costs you 1d6 Humanity Loss and 1d6 HP. On a hit: ${QUICKHACK_BLACKWALL.replace('For anyone with a Neuroport: ', '')}`,
        page: '126',
        aka: ['Canto Mk.6', 'Blackwall Gateway'],
    }),
];

const ICONIC_DRUG = 'Lasts **1 month**; more doses in that month do nothing and don\'t extend it.';

const DRUGS: Drug[] = [
    drug({
        id: 'prototype-pseudoembryonic-cell-builder-c77',
        name: 'Prototype Pseudoembryonic Cell Builder',
        category: 'Street drug',
        price: 'Very Expensive',
        primary: 'Natural healing can go 10 HP above your maximum (not with Speedheal); with Enhanced Antibodies, heal BODY × 3 HP a day resting; each Speedheal heals 5 more.',
        secondary: 'DV21: the extra HP over your maximum is lost; you\'re addicted: BODY −2 (HP and Death Save change) unless under its Primary Effect.',
        duration: '1 month',
        text: `${fab(24, '1,000', '2 weeks')} Iconic experimental supplement. ${ICONIC_DRUG} Works with [Speedheal](/compendium/drugs/speedheal) and [Enhanced Antibodies](/compendium/cyberware/enhanced-antibodies).`,
        page: '126–127',
    }),
    drug({
        id: 'dendritic-protoplasma-supplier-c77',
        name: 'Dendritic Protoplasma Supplier',
        category: 'Street drug',
        price: 'Very Expensive',
        primary: 'Jacked In, INT +2 (past 8); spending at least 1 LUCK on an Interface Check adds +1 more; Slide twice a Turn; your Black ICE gets ATK +2.',
        secondary: 'DV21: addicted: INT −4 (min 2) and −4 Speed while Jacked In unless under its Primary Effect; slowed memory (roleplay it).',
        duration: '1 month',
        text: `${fab(24, '1,000', '2 weeks')} Iconic experimental supplement. ${ICONIC_DRUG}`,
        page: '127',
    }),
    drug({
        id: 'military-grade-lactic-acid-recyclers-c77',
        name: 'Military-Grade Lactic Acid Recyclers',
        category: 'Street drug',
        price: 'Very Expensive',
        primary: '+4 Endurance and Athletics; +2 Resist Torture/Drugs (not against its own Secondary Effect); MOVE penalties halved (round up); the Run Action goes 2 m/yds further.',
        secondary: 'DV21: addicted: −4 Endurance and Athletics, DEX and MOVE −2 (min 2) unless under its Primary Effect; always feel out of breath.',
        duration: '1 month',
        text: `${fab(24, '1,000', '2 weeks')} Iconic treatment, authorised only for armed forces. ${ICONIC_DRUG}`,
        page: '127',
    }),
];

const MOD_RULE = 'Weapon Mod: one per weapon (X-MOD2s take more), fitted by a Tech with no Check; takes no attachment slot.';

const MODS: Attachment[] = [
    mod({
        id: 'firecracker-c77',
        name: 'Firecracker',
        category: 'Weapon mod',
        fits: 'Non-explosive Power weapons',
        slots: 0,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic ${MOD_RULE} Everything the weapon fires carries damage through destroyed Cover like an Explosive and ablates **1 more SP**. If its ammunition already acts as an Explosive against Cover, its damage to Cover (only) doubles.`,
        page: '128',
    }),
    mod({
        id: 'hackatomy-c77',
        name: 'Hackatomy',
        category: 'Weapon mod',
        fits: 'Non-explosive Smart weapons',
        slots: 0,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic ${MOD_RULE} When it inflicts a random Critical Injury on someone with a Neuroport, you apply one **DV6 or DV8 Quickhack** to them (DV10 too on an Aimed Shot), even if you're no Netrunner. Its effect and damage come on top of the Critical Injury and its Bonus Damage.`,
        page: '128',
    }),
    mod({
        id: 'severance-c77',
        name: 'Severance',
        category: 'Weapon mod',
        fits: 'Melee weapons',
        slots: 0,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic ${MOD_RULE} An Aimed Shot that damages a **Seriously Wounded** target hits them as if Mortally Wounded (an automatic Critical Injury and +1 Death Save penalty). One that damages a **Mortally Wounded** target lets you pick the Critical Injury (of that location) instead of rolling.`,
        page: '128',
    }),
    mod({
        id: 'wallpuncher-c77',
        name: 'Wallpuncher',
        category: 'Weapon mod',
        fits: 'Non-explosive Tech weapons',
        slots: 0,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Iconic ${MOD_RULE} A charged Tech Rebuild attack deals **1d6 more** Single Shot damage, gets +1 Autofire rating (if any), sees simple outlines through and fires through one layer of **Thick Cover** (if it couldn't already), and ablates **2 more SP**.`,
        page: '128',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Iconic weapons: melee
// ---------------------------------------------------------------------------------------------------------------

const MELEE = { skill: 'Melee Weapon', rof: 2, hands: 1, concealable: false } as const;

const MELEE_WEAPONS: Weapon[] = [
    weapon({
        ...MELEE, id: 'agaou-c77', name: 'Agaou', type: 'Heavy Melee Weapon', dmg: '3d6', quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} On an Aimed Shot that deals damage, ${CRIT5}. A Head Critical Injury also sets off an Improved EMP Ammunition effect at **4d6** over 6×6 m/yds (3×3 squares) centred on the target. Still halves SP when thrown.`,
        page: '128',
    }),
    weapon({
        ...MELEE, id: 'baby-boomer-c77', name: 'Baby Boomer', type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Against a target it already damaged earlier this Round, ${CRIT5}. If it damaged a target last Round without a Critical Injury, its next damaging attack on them counts 3s, 4s and 5s as 6s.`,
        page: '128',
    }),
    weapon({
        ...MELEE, id: 'bfc-9000-c77', name: 'BFC-9000', type: 'Heavy Melee Weapon', dmg: '4d6', quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} Reach 4 m/yds. Its first attack each Round: ${CRIT5}. Its Critical Injuries deal **+3 Bonus Damage** (8) and MOVE −2 (min 0) for 1 Round. After a Critical Injury or Aimed Shot damage to the head, the victim beats **DV19 Concentration** or takes −2 to all Actions until the end of their next Turn.`,
        page: '128–129',
    }),
    weapon({
        ...MELEE, id: 'black-unicorn-c77', name: 'Black Unicorn', type: 'Very Heavy Melee Weapon', dmg: '4d6', rof: 1, hands: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Its attacks ignore every penalty you're under from armour, Facedowns, Critical Injuries and Wound States.`,
        page: '129',
    }),
    weapon({
        ...MELEE, id: 'blue-fang-c77', name: 'Blue Fang', type: 'Medium Melee Weapon', dmg: '2d6', concealable: true, quality: 'Excellent', ammo: 'Experimental Neurotoxin cartridge (4 doses; spares 100eb)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} With a cartridge loaded it deals **no damage**: a meat target it hits beats **DV19 Resist Torture/Drugs** or takes MOVE and DEX −3 (min 0) for 1 Round; a head Aimed Shot makes it DV21 and 2 Rounds. Without a cartridge it's an ordinary Medium Melee Weapon.`,
        page: '129',
    }),
    weapon({
        ...MELEE, id: 'butchers-cleaver-c77', name: "Butcher's Cleaver", type: 'Heavy Melee Weapon', dmg: '3d6', rof: 1, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} One of its three damage dice can count a 5 as a 6 for Critical Injuries (5 and 6 crits, 5 and 5 doesn't). If it caused a Critical Injury, or hit a target suffering one, last Round, it's **ROF 2** and Excellent. Can't be thrown.`,
        page: '129',
    }),
    weapon({
        ...MELEE, id: 'byakko-c77', name: 'Byakko (Wakako\'s Sword)', type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} ${LEAP} Killing a target (to 0 HP or lower) grants 3 Rounds of **Renzokuken**, a ROF 1 attack (not an Aimed Shot, not in a Grapple): Melee Weapon at −4 against their Evasion; on a hit roll 3d6, drop the lowest, and multiply by how much you won by, at most half your Melee Weapon level (round up); armour is still halved. Miss, and your next Turn's Action goes on recovering. A hit counts as two Melee Weapon hits for Martial Arts Special Moves.`,
        page: '129',
        aka: ['Byakko', "Wakako's Sword"],
    }),
    weapon({
        ...MELEE, id: 'caretakers-spade-c77', name: "Caretaker's Spade", type: 'Very Heavy Melee Weapon', dmg: '4d6', rof: 1, hands: 2,
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} BODY 10+ or it costs you 2 MOVE while wielded. Wielded with BODY 12+, anyone it hits beats **DV15 Athletics** or falls Prone. ${SPARE} Dropping a target below 0 HP or knocking them Unconscious heals you **10 HP**.`,
        page: '130',
    }),
    weapon({
        ...MELEE, id: 'cocktail-stick-c77', name: 'Cocktail Stick', type: 'Very Heavy Melee Weapon', dmg: '4d6', rof: 1, hands: 2, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} While you have Optical Camo, [FBC Chameleon Coating](/compendium/cyberware/fbc-chameleon-coating) or an [M97 Ghostsuit](/compendium/gear/militech-m97-ghostsuit) active, its attacks (including the one that breaks your cover) work as Hyper Expansive Ammunition. Its Critical Injuries also give MOVE and DEX −2 and no Run or Jump for 3 Rounds.`,
        page: '130',
    }),
    weapon({
        ...MELEE, id: 'cottonmouth-c77', name: 'Cottonmouth', type: 'Medium Melee Weapon', dmg: '2d6', rof: 1,
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} A cane. Reach 4 m/yds. Damage through armour can also carry the EMP or Poison Ammunition effect (your choice; each once a Round). Critical Injuries deal **+5 Bonus Damage** (10). ${SPARE}`,
        page: '130',
    }),
    weapon({
        ...MELEE, id: 'cynosure-crowbar-c77', name: 'Cynosure Crowbar', type: 'Heavy Melee Weapon', dmg: '3d6', rof: 3,
        price: 'Expensive',
        text: `${fab(21, '500', '1 week')} ROF 3. Doesn't halve SP like other melee weapons. **4d6** against Cover (only). +1 Complementary bonus to force open a door, crate or similar lock.`,
        page: '130',
    }),
    weapon({
        ...MELEE, id: 'errata-c77', name: 'Errata', type: 'Heavy Melee Weapon', dmg: '2d6', quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} A glowing katana (2d6 as printed). Damage through armour sets the target **Mildly on Fire** (2 HP a Turn) and ablates 1 more SP (2). ${LEAP}`,
        page: '130',
    }),
    weapon({
        ...MELEE, id: 'fang-c77', name: "Fang (Kurt Hansen's Knife)", type: 'Heavy Melee Weapon', dmg: '3d6', quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Or take it from Kurt Hansen. Once it damages a target, its further attacks on them deal **4d6** until the end of their next Turn. A Broken Leg from its Aimed Shot deals +5 Bonus Damage (10), can't be Quick Fixed, and its Treatment DV is 2 higher. Thrown on the Shortbow range table, up to 35 m/yds, still halving SP.`,
        page: '130',
        aka: ['Fang', "Kurt Hansen's Knife"],
    }),
    weapon({
        ...MELEE, id: 'gold-plated-bat-c77', name: 'Gold Plated Bat', type: 'Very Heavy Melee Weapon', dmg: '4d6', rof: 1, hands: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} (The listing also prints "Fabrication Cost: Luxury".) ${CRIT5}. While enraged by cyberware, a street drug or another item: 4s and 5s count as 6s, and its Critical Injuries deal **+5 Bonus Damage** (10).`,
        page: '131',
    }),
    weapon({
        ...MELEE, id: 'gwynbleidd-c77', name: 'Gwynbleidd', type: 'Very Heavy Melee Weapon', dmg: '4d6', rof: 1, hands: 2, quality: 'Excellent',
        price: 'Luxury',
        text: `${noFab('only found or gifted')} Reach 4 m/yds. Dropping a target to 0 HP blesses it for 3 Rounds: **5d6**. While you're Seriously or Mortally Wounded, ${REROLL1}. Against someone whose Reputation is 2+ above yours: **+1d6** (5d6, 6d6 blessed).`,
        page: '131',
    }),
    weapon({
        ...MELEE, id: 'headhunter-c77', name: 'Headhunter', type: 'Medium Melee Weapon', dmg: '2d6', concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} A throwing knife. Thrown at the head as an Aimed Shot, a single 6 causes a Critical Injury. A head Aimed Shot Critical Injury also gives the Cracked Skull effect (not its Bonus Damage). Thrown on the Bows & Crossbows range table, up to 50 m/yds, still halving SP.`,
        page: '131',
    }),
    weapon({
        ...MELEE, id: 'jinchu-maru-c77', name: "Jinchu-Maru (Oda's Sword)", type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken from Sandayu Oda')} Its second attack in a Round on the same target deals **4d6** if the first hit. An Ambush Attack from stealth gets +1 more, and its first attack that Round deals 4d6. With FBC Chameleon Coating or Optical Camo active: ${CRIT5}, and after moving 2 m/yds (1 square) you can Leaping Strike 4 m/yds forward (no MOVE, half its ROF 2) for 4d6. With Speedware active, spending LUCK on its attack adds +1 more.`,
        page: '131',
        aka: ['Jinchu-Maru', "Oda's Sword"],
    }),
    weapon({
        ...MELEE, id: 'murphys-law-c77', name: "Murphy's Law", type: 'Heavy Melee Weapon', dmg: '3d6', quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Aimed Shots deal **4d6** and count 5s as 6s. Each Critical Injury also rolls 1d6: **1** roll again until you have two different results above 1, both apply; **2** MOVE −3 (min 0) for 3 Rounds; **3** Strongly on Fire (4 HP a Turn); **4** Prone and a Cracked Skull, wherever it hit; **5** REF and DEX −2 (min 0) and no dodging ranged attacks for 3 Rounds; **6** +5 to your next attack with it. With the Night City Tarot DLC, a Tarot it incurs draws three cards: keep one, shuffle the others back.`,
        page: '131–132',
    }),
    weapon({
        ...MELEE, id: 'nehan-c77', name: "Nehan (Saburo's Kaiken)", type: 'Heavy Melee Weapon', dmg: '3d6', concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${noFab('only gifted or taken from Saburo Arasaka')} Thrown, 4s and 5s count as 6s for Critical Injuries, and it still halves SP. If its target suffered a Critical Injury from it or [Satori](/compendium/weapons/satori-c77) last Round, its Critical Injuries deal **+5 Bonus Damage** (10) and heal you 5 HP.`,
        page: '132',
        aka: ['Nehan', "Saburo's Kaiken"],
    }),
    weapon({
        ...MELEE, id: 'sasquatchs-hammer-c77', name: "Sasquatch's Hammer", type: 'Very Heavy Melee Weapon', dmg: '5d6', rof: 1, hands: 2, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Needs **BODY 12+** to wield, never one-handed. Reach 4 m/yds. ${WITH('a Long Handle')} DEX and MOVE −2 (min 2) while wielded. **6d6** with BODY 15+. Anyone it hits beats **DV19 Athletics** or falls Prone. Critical Injuries deal +5 Bonus Damage (10); it ablates 3 SP.`,
        page: '132',
    }),
    weapon({
        ...MELEE, id: 'satori-c77', name: "Satori (Saburo's Sword)", type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken from its owner (get past Adam Smasher first)')} Reach 4 m/yds. Has the Bladesmith (Sharpened) mod. If its target suffered a Critical Injury from it or [Nehan](/compendium/weapons/nehan-c77) last Round, its Critical Injuries deal **+10 Bonus Damage** (15) and heal you 5 HP. **Fluid Strike**, once per combat before it's drawn: draw and strike as a ROF 1 attack for **5d6**, 4s and 5s counting as 6s. Wielded or carried openly: +2 to Facedowns against anyone who knows whose sword it is (+4 if they're Arasaka).`,
        page: '132',
        aka: ['Satori', "Saburo's Sword"],
    }),
    weapon({
        ...MELEE, id: 'scalpel-c77', name: 'Scalpel', type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} Critical Injuries deal **+5 Bonus Damage** (10) and the EMP Ammunition effect on 1 piece of cyberware. With a Sandevistan active: +1 to Aimed Shots, and ${CRIT5}. ${SPARE}`,
        page: '132',
    }),
    weapon({
        ...MELEE, id: 'sir-john-phallustiff-c77', name: 'Sir John Phallustiff', type: 'Heavy Melee Weapon', dmg: '3d6',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} On an Aimed Shot, ${CRIT5}. Critical Injuries also cost the victim 2 MOVE for 1 Round. After a Critical Injury or Aimed Shot damage to the head, the victim beats **DV17 Concentration** or takes −2 to all Actions until the end of their next Turn.`,
        page: '132–133',
    }),
    weapon({
        ...MELEE, id: 'stinger-c77', name: 'Stinger', type: 'Medium Melee Weapon', dmg: '3d6 (Biotoxin)', concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Permanently coated with Biotoxin. Against a target that suffered a Critical Injury last Round, resisting it is **DV21**. Against one damaged by Poison or Biotoxin last Round, its Biotoxin can cause Critical Injuries (not dismemberment; Head on a head Aimed Shot, else Body), and a single 6 is enough.`,
        page: '133',
    }),
    weapon({
        ...MELEE, id: 'tinker-bell-c77', name: 'Tinker Bell', type: 'Medium Melee Weapon', dmg: '2d6', concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} A head Aimed Shot that damages past armour: **DV15 Endurance** or Unconscious. Critical Injuries deal +5 Bonus Damage (10) and the EMP Ammunition effect on 1 piece of cyberware. ${SPARE}`,
        page: '133',
    }),
    weapon({
        ...MELEE, id: 'tsumetogi-c77', name: 'Tsumetogi', type: 'Heavy Melee Weapon', dmg: '3d6', hands: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${WITH('a Long Handle')} Once a Turn, damage through armour also carries the EMP Ammunition effect. ${SPARE}`,
        page: '133',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Iconic weapons: pistols
// ---------------------------------------------------------------------------------------------------------------

const HP = { type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, hands: 1, ammo: 'Heavy Pistol', slots: 0 } as const;
const VHP = { type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, hands: 1, concealable: false, ammo: 'Very Heavy Pistol', slots: 0 } as const;
const MP = { type: 'Medium Pistol', skill: 'Handgun', dmg: '2d6', rof: 2, hands: 1, ammo: 'Medium Pistol', slots: 0 } as const;

const PISTOLS: Weapon[] = [
    weapon({
        ...HP, id: 'ambition-c77', name: 'Ambition', mag: 20, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Long Barrel Pistol')} ${WITH('a Pistol Long Barrel, Tech Rebuild and Zetatech Experimental Scope (+1 to Aimed Shots)')} ${BURST(2)} A Head Critical Injury on meat also gives the Damaged Eye effect (not its Bonus Damage). Aimed Shots deal **4d6**.`,
        page: '133',
    }),
    weapon({
        ...HP, id: 'apparition-c77', name: 'Apparition', mag: 20, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${ON('Arasaka JKE-X2 Kenshin')} ${RANGE('Pistol')} ${WITH('a Smartgun Link and Tech Rebuild')} ${BURST(2)} While you're Seriously or Mortally Wounded it overclocks: Aimed Shots deal **4d6**, and a charge lasts until the end of a Turn in which it fires.`,
        page: '133–134',
    }),
    weapon({
        ...VHP, id: 'amnesty-c77', name: "Amnesty (Cassidy's Pistol)", mag: 6, rof: 2, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} A revolver, ROF 2. ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild')} No magazine attachments. In the first Round of combat it's drawn: a head Aimed Shot counts 5s as 6s, and held in two hands it makes Aimed Shots at ROF 2. Aimed Shots deal **5d6**.`,
        page: '134',
        aka: ['Amnesty', "Cassidy's Pistol"],
    }),
    weapon({
        ...VHP, id: 'archangel-c77', name: "Archangel (Kerry's Pistol)", mag: 6, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Long Barrel Pistol')} Autofire (SMG 4) and Suppressive Fire, using **3 rounds** instead of 10. ${WITH('a Power Rebuild')} No magazine attachments. ${MOVE_RELOAD} A random Critical Injury also carries the EMP Ammunition effect. ${REROLL1.replace(/^d/, 'D')}. +2 to Wardrobe & Style worn openly.`,
        page: '134',
        aka: ['Archangel', "Kerry's Pistol"],
    }),
    weapon({
        ...VHP, id: 'bald-eagle-c77', name: "Bald Eagle (Kurt's Pistol)", mag: 8, quality: 'Excellent', ammo: 'Very Heavy Pistol (Armor-Piercing only, at Basic prices)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} Or take it from Kurt Hansen. ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild')} Loads only Armor-Piercing, priced as Basic. Aimed Shots deal **5d6**. A leg Aimed Shot on a target who already has a Broken Leg dismembers that leg instead. ${MOVE_RELOAD}`,
        page: '134',
        aka: ['Bald Eagle', "Kurt's Pistol"],
    }),
    weapon({
        ...HP, id: 'chaos-c77', name: "Chaos (Royce's Pistol)", dmg: '?d6 (3d6 to start)', mag: 20, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Pistol')} ${WITH('a Tech Rebuild')} ${BURST(2)} No Pistol Autosear. Each reload, roll **1d20** for its magazine (min 2; a 20 holds 26), **1d8** for its Single Shot d6s, and **1d4** for the SP it ablates; it starts at 20 rounds, 3d6 and 1 SP. Reloaded too often (GM's call), it's Damaged. Its Critical Injuries roll 1d12 on the table (a 1 is none, but the Bonus Damage stands), then 1d10 for the Bonus Damage. Loads Non-Basic Ammunition, which costs (1d100 × 5)eb that day.`,
        page: '134',
        aka: ['Chaos', "Royce's Pistol"],
    }),
    weapon({
        ...HP, id: 'cheetah-c77', name: 'Cheetah', mag: 12, concealable: true, ammo: 'Heavy Pistol (Expansive only, at Basic prices; only this gun can use it)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Pistol')} ${WITH('a Power Rebuild')} Loads only Expansive, priced as Basic and usable only by it. Within 6 m/yds, ${CRIT5}.`,
        page: '135',
    }),
    weapon({
        ...VHP, id: 'comrades-hammer-c77', name: "Comrade's Hammer", dmg: '6d6', mag: 1, quality: 'Excellent', ammo: 'Custom Explosive rounds (50eb each)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Long Barrel Pistol')} ${WITH('a Tech Rebuild')}, which charges without giving up the Move Action. No magazine attachments. Its single explosive round (50eb) also works as Incendiary, can still make Aimed Shots (at the Explosive −2), and carries damage through destroyed Cover like an Explosive. Charged, it can't see or fire through Cover but still halves SP (round up). Critical Injuries deal **+5 Bonus Damage** (10). Fired without BODY 10+ or a Cyberarm: you suffer a Broken Arm (if you haven't one).`,
        page: '135',
    }),
    weapon({
        ...VHP, id: 'crash-c77', name: "Crash (River's Pistol)", mag: 6, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Long Barrel Pistol')} ${WITH('a Smartgun Link (Tech Upgraded: no Interface Plugs or Subdermal Grip needed), Power Rebuild and Pistol Long Barrel')} No magazine attachments. **ROF 2** if it fired last Round, or by giving up your Move Action. Aimed Shots deal **5d6**. ${REROLL1.replace(/^d/, 'D')}.`,
        page: '135',
        aka: ['Crash', "River's Pistol"],
    }),
    weapon({
        ...HP, id: 'crimestopper-c77', name: 'Crimestopper', mag: 20, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Pistol')} Autofire (Machine Pistol 4) or Autofire (Machine Pistol 3) at ROF 2 against two different targets, and Suppressive Fire; Autofire uses **6 rounds**. ${WITH('an Efficient Autosear, Pistol Autosear and Smart Rebuild')} A Critical Injury or 15+ HP damage in one attack: the target beats **DV15 Concentration** or suffers the Impair Movement Quickhack. ${MOVE_RELOAD}`,
        page: '135',
    }),
    weapon({
        ...HP, id: 'death-and-taxes-c77', name: "Death and Taxes (Maiko's Pistol)", dmg: '4d6, drop lowest', mag: 10, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Pistol')} Concealing it is at −2. ${WITH('a Power Rebuild and Smartgun Link')} ${BURST(2)} Aimed Shots deal **5d6, drop lowest**. Every shot costs you 2 HP, ignoring armour (never below 1 HP). While you're Seriously or Mortally Wounded, its rounds also work as Poison Ammunition.`,
        page: '135',
        aka: ['Death and Taxes', "Maiko's Pistol"],
    }),
    weapon({
        ...HP, id: 'doom-doom-c77', name: "Doom Doom (Dum Dum's Pistol)", dmg: '6d6, drop 2 lowest', mag: 6, concealable: true, ammo: 'Custom High Explosive rounds (25eb each; only this gun)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Snubnose Pistol')} ${WITH('a Power Rebuild')} No Pistol Autosear or magazine attachments. Loads only its custom High Explosive rounds (25eb each). Ablates **2 SP**. Beyond 6 m/yds: −4 to hit and **4d6, drop 2 lowest**. Its Critical Injuries roll three times (rerolling repeats): pick one. ${MOVE_RELOAD}`,
        page: '136',
        aka: ['Doom Doom', "Dum Dum's Pistol"],
    }),
    weapon({
        ...HP, id: 'dying-night-c77', name: "Dying Night (V's Pistol)", mag: 20, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Pistol')} Autofire (Machine Pistol 4) and Suppressive Fire, using **6 rounds**. ${WITH('an Efficient Autosear, Pistol Autosear, Power Rebuild and Stun Bayonet (Tech Upgraded: concealable)')} ${NONBASIC} Every round also works as Armor-Piercing. After you move 8+ m/yds on foot in a Round, until your next Turn it rolls an extra d6 and drops the lowest (4d6 drop lowest Single Shot, 3d6 drop lowest Autofire).`,
        page: '136',
        aka: ['Dying Night', "V's Pistol"],
    }),
    weapon({
        ...HP, id: 'genjiroh-c77', name: 'Genjiroh', dmg: '3d6 / 2d6', mag: 40, concealable: false, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Long Barrel Pistol')} Autofire (Machine Pistol 4) and Suppressive Fire. ${WITH('a Pistol Autosear, Pistol Long Barrel and Smart Rebuild')} Single Shot fires a **4-round burst**; with fewer left it fires them all for 2d6. Its rounds also carry the EMP Ammunition effect and still deal damage. Autofire can add up to 3 more visible targets within 10 m/yds of the first, 2 more rounds each: one Autofire Check against all, damage rolled once, like a Shotgun Shell.`,
        page: '136',
    }),
    weapon({
        ...MP, id: 'gris-gris-c77', name: 'Gris Gris', mag: 16, concealable: false, quality: 'Excellent', slots: 1, ammo: 'Custom NET-Linked rounds (50eb per 10; only this gun)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} A tech revolver. ${RANGE('Pistol')} 1 attachment slot. Autofire (Machine Pistol 4) and Suppressive Fire, using **8 rounds** (all that's left if fewer). ${WITH('a Pistol Autosear and Tech Rebuild')} No magazine attachments. Loads only NET-Linked rounds (50eb per 10). Damage past armour rolls **2d6** (3d6 with a random Critical Injury), plus the Interface Rank of a Netrunner plugged into it: you apply one Quickhack of that DV tier or lower (a 9 allows DV6 or DV8), no Netrunner needed, ignoring Passwalls.`,
        page: '136',
    }),
    weapon({
        ...HP, id: 'her-majesty-c77', name: "Her Majesty (Alex's Pistol)", mag: 10, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '2,500', '1 month')} ${RANGE('Pistol')} ${WITH('an Advanced IR/UV Laser Sight and Advanced Silencer (both Tech Upgraded), a Power Rebuild and the Covert Build mod')} ${NONBASIC} Aimed Shots deal **5d6**. The laser (an Action to switch): held two-handed by someone with Infrared/nightvision, +2 to Aimed Shots, but −2 to Stealth against anyone using Infrared/nightvision. Hearing it fire is always at least **DV19 Perception**. Invisible to security scanners.`,
        page: '137',
        aka: ['Her Majesty', "Alex's Pistol"],
    }),
    weapon({
        ...VHP, id: 'johnnys-malorian-3516-c77', name: "Johnny's Malorian 3516", dmg: '5d6', mag: 10, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${fab(29, '15,000', '3 months')} Johnny Silverhand's gun, not the stock [Malorian Arms 3516](/compendium/weapons/malorian-arms-3516). ${RANGE('Long Barrel Pistol')} Alternate fire: a **Shotgun Shell** (6d6, Handgun) that empties the magazine and sets anyone it damages Seriously on Fire. ${WITH('a Biometric Lock, a Power Rebuild (Tech Upgraded: sees outlines through and fires through one layer of Thin Cover) and a Smartgun Link with Advanced Smartlink')} ${NONBASIC} Every round also works as Armor-Piercing. ${NO_IMPLOSION} +2 to Wardrobe & Style worn openly (+4 in the truest Cyberpunks' haunts).`,
        page: '137',
        aka: ['Silverhand\'s Malorian'],
    }),
    weapon({
        ...HP, id: 'kongou-c77', name: "Kongou (Yorinobu's Pistol)", mag: 14, concealable: false, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '2,500', '1 month')} ${RANGE('Long Barrel Pistol')} ${WITH('a Pistol Long Barrel and a Power Rebuild (Tech Upgraded: Double Bounce)')} ${NONBASIC} Aimed Shots deal **4d6**. A Ricochet can bounce off **two** surfaces, at −4 (−10 for an Aimed Shot ricochet).`,
        page: '137',
        aka: ['Kongou', "Yorinobu's Pistol"],
    }),
    weapon({
        ...HP, id: 'la-chingona-dorada-c77', name: "La Chingona Dorada (Jackie's Pistol)", mag: 10, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Pistol')} Concealing it is at −2. ${WITH('a Quick Release, Power Rebuild, Ricochet Compensator and the Fashionista mod (Superchrome Coating)')} Every round also works as Incendiary. Aimed Shots deal **4d6**, or **5d6** if it dealt Aimed Shot damage last Round. Head Critical Injuries deal +5 Bonus Damage (15 total). With two of them, one Reload Action reloads both. +2 to Wardrobe & Style worn openly (doesn't stack with other Superchrome bonuses).`,
        page: '137',
        aka: ['La Chingona Dorada', "Jackie's Pistol"],
    }),
    weapon({
        ...HP, id: 'lizzie-c77', name: 'Lizzie', mag: 15, concealable: true, quality: 'Excellent', slots: 1,
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Pistol')} 1 attachment slot. ${WITH('a Tech Rebuild')} No Pistol Autosear. A charge lasts until the end of a Turn in which it fires. Charged: **ROF 1**, a 5-round burst (all that's left if fewer) for **5d6**, ablating 2 more SP.`,
        page: '137–138',
    }),
    weapon({
        ...HP, id: 'manciella-c77', name: "Manciella (Aguilar's Pistol)", mag: 6, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild and Silencer')} No magazine attachments; can't Ricochet. Aimed Shots deal **4d6**, and a meat target also beats **DV17 Resist Torture/Drugs** or takes 3d6 more, ignoring armour. ${MOVE_RELOAD}`,
        page: '138',
        aka: ['Manciella', "Aguilar's Pistol"],
    }),
    weapon({
        ...HP, id: 'ogou-c77', name: 'Ogou', mag: 18, concealable: true, quality: 'Excellent', ammo: 'Modified Improved Smart rounds (100eb per 10)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Snubnose Pistol')} ${WITH('a Smart Rebuild')} ${BURST(2)} Loads only modified Improved Smart rounds (100eb per 10) that also work as Armor-Piercing. ${CRIT5}. Its Critical Injuries roll three times (rerolling repeats): pick one. ${MOVE_RELOAD}`,
        page: '138',
    }),
    weapon({
        ...VHP, id: 'ol-reliable-c77', name: "Ol' Reliable", mag: 6, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} A revolver. ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild, Short Scope and Zenith')} ${NONBASIC} No magazine attachments. Aimed Shots deal **6d6**. ${REROLL1.replace(/^d/, 'D')}. Critical Injuries deal +5 Bonus Damage (15 total). +1 to its first Single Shot in a combat (Zenith).`,
        page: '138',
    }),
    weapon({
        ...MP, id: 'pariah-c77', name: "Pariah (Reed's Pistol)", mag: 21, concealable: true, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Long Barrel Pistol')} +3 to conceal it. ${WITH('a Pistol Long Barrel, Silencer and Tech Rebuild')} ${BURST(3)} Charged: **ROF 1** and **4d6**. Against someone not in the Initiative Queue, or lower in it who hasn't acted yet this combat: **+3d6** (5d6, 6d6 charged). After head Aimed Shot damage, for 2 Rounds it charges with no Move Action and reloads with no Action (other hand free).`,
        page: '138',
        aka: ['Pariah', "Reed's Pistol"],
    }),
    weapon({
        ...HP, id: 'plan-b-c77', name: "Plan B (Dex's Pistol)", mag: 20, concealable: false, quality: 'Excellent', ammo: 'Synth-Gold Coated rounds (5eb each, only by its own order)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild and Pistol Long Barrel')} Loads only Synth-Gold Coated rounds, which work as Expansive and give Critical Injuries +5 Bonus Damage (15 total). Aimed Shots deal **4d6**. Each shot orders a replacement round from an orbital factory for 5eb from any digital account you can reach (none without 5eb), delivered home within 24 hours: the only way to buy them.`,
        page: '138–139',
        aka: ['Plan B', "Dex's Pistol"],
    }),
    weapon({
        ...HP, id: 'pride-c77', name: "Pride (Rogue's Pistol)", mag: 10, concealable: false, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken from Rogue Amendiares')} ${RANGE('Long Barrel Pistol')} ${WITH('a Power Rebuild, Pistol Long Barrel and Smartgun Link (Tech Upgraded: no Interface Plugs or Subdermal Grip needed)')} ${NONBASIC} Every round also works as Armor-Piercing. Aimed Shots at **ROF 2**, dealing 4d6 (5d6 while you're not Seriously or Mortally Wounded). Its first damage roll in a combat counts 5s as 6s. The first time its magazine empties in a combat, roll 1d6 under your **current** LUCK to refill half of it free.`,
        page: '139',
        aka: ['Pride', "Rogue's Pistol"],
    }),
    weapon({
        ...HP, id: 'riskit-c77', name: 'Riskit', mag: 10, concealable: true, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Pistol')} Concealing it is at −2. ${WITH('a Power Rebuild and Smartgun Link (Tech Upgraded: no Interface Plugs or Subdermal Grip needed)')} Aimed Shots deal **4d6**. Firing it ignores your Critical Injury and Wound State penalties to attack. While you're Mortally Wounded, 4s and 5s count as 6s for Critical Injuries.`,
        page: '139',
    }),
    weapon({
        ...HP, id: 'rook-c77', name: 'Rook', mag: 30, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol (Hollow Point only, at Basic prices; only this gun can use it)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Pistol')} Autofire (Machine Pistol 4) and Suppressive Fire. ${WITH('an Extended Magazine, Infrared Nightvision Scope, Pistol Autosear, Power Rebuild and Silencer')} Loads only Hollow Point, priced as Basic and usable only by it.`,
        page: '139',
    }),
    weapon({
        ...VHP, id: 'rosco-c77', name: "Rosco (Dodger's Pistol)", mag: 6, quality: 'Excellent',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Pistol')} ${WITH('a Power Rebuild')} No magazine attachments. Aimed Shots deal **5d6**. A leg Aimed Shot counts 5s as 6s, and on a hit the target beats **DV15 Athletics** or falls Prone.`,
        page: '139',
        aka: ['Rosco', "Dodger's Pistol"],
    }),
    weapon({
        ...MP, id: 'scorch-c77', name: 'Scorch', mag: 21, concealable: true, ammo: 'Medium Pistol (Incendiary only, at Basic prices; only this gun can use it)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Long Barrel Pistol')} +2 to conceal it. ${WITH('a Tech Rebuild')} Loads only Incendiary, priced as Basic, usable only by it, and setting targets **Strongly on Fire** (4 HP a Turn). ${BURST(3)} Charged: **ROF 1** and **5d6, drop 2 lowest**.`,
        page: '139–140',
    }),
    weapon({
        ...HP, id: 'seraph-c77', name: 'Seraph', mag: 14, concealable: false, quality: 'Excellent', ammo: 'Modified Incendiary rounds (50eb per 10)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Long Barrel Pistol')} ${WITH('a Pistol Long Barrel and Power Rebuild')} Loads only modified Incendiary (50eb per 10) that sets targets **Strongly on Fire** (4 HP a Turn) and also works as Armor-Piercing.`,
        page: '140',
    }),
    weapon({
        ...HP, id: 'skippy-c77', name: 'Skippy', mag: 30, concealable: false, quality: 'Excellent', ammo: 'Heavy Pistol (Improved Smart only)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Pistol')} Autofire (Machine Pistol 4) and Suppressive Fire. ${WITH('an Auto-Compensator, Biometric Lock, Pistol Autosear and Smart Rebuild (Advanced Smartlink)')} Loads only Improved Smart. Single Shot fires a 3-round burst; with fewer left it fires them all for 2d6. ${NO_IMPLOSION} Set its mode when you get it: **Puppy-Loving Pacifist** (+2 to leg and held-item Aimed Shots, no head Aimed Shots) or **Stone Cold Killer** (+2 to head Aimed Shots, no leg or held-item ones); it's fixed for a month or until its linked owner dies. Its onboard assistant talks like an Agent SAAI and may act on its own at the GM's call: firing by itself, −2 to its attacks for an encounter, chattering during stealth.`,
        page: '140',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Iconic weapons: SMGs, shotguns, rifles, machine guns
// ---------------------------------------------------------------------------------------------------------------

const SMG = { skill: 'Handgun', hands: 1, concealable: false, slots: 0 } as const;

const SMGS: Weapon[] = [
    weapon({
        ...SMG, id: 'buzzsaw-c77', name: 'Buzzsaw', type: 'Heavy SMG', dmg: '3d6', rof: 1, mag: 40, hands: 2, ammo: 'Modified Armor-Piercing rounds (50eb per 10)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('SMG')} Autofire (SMG 3) and Suppressive Fire. Concealable only unloaded, at −2. ${WITH('a Power Rebuild')} Loads only modified Armor-Piercing (50eb per 10) that carries damage through destroyed Cover like an Explosive and deals double damage to Cover (only). Aimed Shots deal **4d6**.`,
        page: '140',
    }),
    weapon({
        ...SMG, id: 'fenrir-c77', name: 'Fenrir', type: 'SMG', dmg: '2d6', rof: 2, mag: 40, quality: 'Excellent', ammo: 'SMG',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Subcompact SMG')} Autofire (SMG 4) and Suppressive Fire. Not concealable unfolded. ${WITH('a Foregrip, Folding Structure, Power Rebuild, Sling, SMG Cyclic Internals and SMG Short Barrel')} Excellent in two hands (Foregrip). Every round also carries the EMP Ammunition effect, disabling 1 piece of cyberware instead of 2.`,
        page: '140',
    }),
    weapon({
        ...SMG, id: 'midnight-arms-erebus-cynosure-version-c77', name: 'Midnight Arms Erebus (Cynosure Version)', type: 'Heavy SMG', dmg: '4d6', rof: 1, mag: 50, hands: 2, quality: 'Excellent', ammo: 'Heavy SMG',
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} ${RANGE('SMG')} Autofire (SMG 4) and Suppressive Fire. ${WITH('an Extended Magazine, Power Rebuild, Silencer and Smartgun Link')} Ablates **1 more SP**. Autofire damage rolls 3d6 and drops the lowest before the multiplier. Anyone with a Neuroport it damages beats **DV19 Concentration** or suffers the Blackwall Gateway Quickhack: ${QUICKHACK_BLACKWALL.replace('For anyone with a Neuroport: ', '')}`,
        page: '140–141',
        aka: ['Erebus'],
    }),
    weapon({
        ...SMG, id: 'pizdets-c77', name: 'Pizdets', type: 'Heavy SMG', dmg: '2d6', rof: 1, mag: 20, ammo: 'Heavy SMG (Improved Smart only)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Subcompact SMG')} Autofire (SMG 3) and Suppressive Fire, using **6 rounds**. ${WITH('an Efficient Autosear, Silencer, Smart Rebuild and SMG Snub Barrel')} Loads only Improved Smart. Aimed Shots fire a 4-round burst for **4d6**. If it autofired last Round it has **Autofire (SMG 4)**, and a single 6 on its Autofire damage causes a Critical Injury.`,
        page: '141',
    }),
    weapon({
        ...SMG, id: 'problem-solver-c77', name: 'Problem Solver', type: 'SMG', dmg: '2d6', rof: 2, mag: 90, ammo: 'SMG',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Subcompact SMG')} Autofire (**SMG 5**) and Suppressive Fire, using **20 rounds** (with fewer left, all of them as SMG 4); −1 to every Autofire Check. Not concealable unfolded. ${WITH('a Foregrip, Folding Structure, Power Rebuild, Sling, SMG Cyclic Internals and SMG Short Barrel')} Excellent in two hands (Foregrip). Reloading takes two Reload Actions.`,
        page: '141',
    }),
    weapon({
        ...SMG, id: 'prototype-shingen-mark-v-c77', name: 'Prototype Shingen Mark V', type: 'Heavy SMG', dmg: '3d6', rof: 2, mag: 30, hands: 2, quality: 'Excellent', ammo: 'Prototype Smart rounds (100eb per 10)',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} ${RANGE('Subcompact SMG')} Autofire (SMG 4) and Suppressive Fire, using **6 rounds**; Aimed Shots and Autofire at **ROF 2**. ${WITH('an Efficient Autosear and Smart Rebuild (Advanced Smartlink)')} Loads only Prototype Smart rounds (100eb per 10): Armor-Piercing, Improved Smart and Incendiary in one. Single Shot fires a 3-round burst; with fewer left it fires them all for 2d6. ${NO_IMPLOSION}`,
        page: '141',
    }),
    weapon({
        ...SMG, id: 'raiju-c77', name: 'Raiju', type: 'Heavy SMG', dmg: '3d6', rof: 2, mag: 30, quality: 'Excellent', ammo: 'Heavy SMG',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Subcompact SMG')} Autofire (SMG 4) and Suppressive Fire. ${WITH('a Foregrip, Smartgun Link, SMG Cyclic Internals (SMG 4) and Tech Rebuild')} Every round also works as Armor-Piercing. ${BURST(3)} Charged, it can only Autofire. Sees and fires through Thin Cover uncharged; halving SP still needs a charge. Worn openly it counts as Superchrome Coating. In two hands, +1 Complementary bonus to Aimed Shots and Autofire.`,
        page: '141–142',
    }),
    weapon({
        ...SMG, id: 'yinglong-c77', name: 'Yinglong', type: 'Heavy SMG', dmg: '3d6', rof: 1, mag: 45, quality: 'Excellent', ammo: 'Heavy SMG',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('SMG')} Autofire (SMG 4) and Suppressive Fire. ${WITH('an Autoloader, Smart Rebuild and SMG Cyclic Internals (SMG 4)')} Every round also carries the EMP Ammunition effect. ${SPARE} Folds or unfolds with an Action: folded it's concealable but can't fire; no Folding Structure. With its magazine empty, the Autoloader reloads it for your Move Action, then needs an Action to reset.`,
        page: '142',
    }),
];

const SG = { type: 'Shotgun', skill: 'Shoulder Arms', rof: 1, hands: 2, concealable: false, slots: 0, ammo: 'Shotgun' } as const;

const SHOTGUNS: Weapon[] = [
    weapon({
        ...SG, id: 'ba-xing-chong-c77', name: "Ba Xing Chong (Smasher's Shotgun)", skill: 'Heavy Weapons', dmg: '6d6', rof: 2, mag: 16, quality: 'Excellent', ammo: 'Modified Improved Smart rounds (100eb per 16)',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken from Adam Smasher')} ${RANGE('Long Barrel Shotgun')} Shotgun Shell 5d6. ${WITH('a Shotgun Choke and Smart Rebuild')} Loads only modified Improved Smart (100eb per 16) that also works as Armor-Piercing, Incendiary and Explosive (with its attack penalty and no Aimed Shots), carrying damage through destroyed Cover. Each shot fires **8 rounds**, and it won't fire with fewer; choose slug or shell each time. Its Critical Injuries roll four times (rerolling repeats): pick one. While you're Seriously or Mortally Wounded, it reloads for your Move Action. BODY 14+ or REF, DEX and MOVE −2 while wielded or held. +3 Reputation with anyone who knows whose it is.`,
        page: '142',
        aka: ['Ba Xing Chong', "Smasher's Shotgun"],
    }),
    weapon({
        ...SG, id: 'bloody-maria-c77', name: 'Bloody Maria', dmg: '5d6', mag: 8, ammo: 'Shotgun (Hyper Expansive only)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Long Barrel Shotgun')} Shotgun Shell 4d6. ${WITH('a Power Rebuild, Shotgun Choke, Shotgun Rechamber and Vivisector')} Loads only Hyper Expansive. Shells that cause a Critical Injury roll twice: pick one (Vivisector). After a Dismemberment Critical Injury last Round, ${CRIT5}. Held in two hands, it reloads for your Move Action.`,
        page: '142',
    }),
    weapon({
        ...SG, id: 'dezerter-c77', name: 'Dezerter', dmg: '4d6 (shell)', mag: 2, quality: 'Excellent', ammo: 'Custom Armor-Piercing Shotgun Shells (100eb per 10)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} Fires shells only (4d6). ${WITH('a Power Rebuild and Shotgun Rechamber')} No magazine attachments. Loads only custom Armor-Piercing shells (100eb per 10) that ablate 2 SP. Spend a second round on a shot for **6d6**, setting yourself Mildly on Fire for 3 Rounds; burning that way, your MOVE is +2 (max 8). ${CRIT5}.`,
        page: '142–143',
    }),
    weapon({
        ...SG, id: 'guts-c77', name: "Guts (Rebecca's Shotgun)", dmg: '4d6 (shell)', mag: 6, quality: 'Excellent', ammo: 'Shotgun Shells only',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} Fires shells only (4d6). ${WITH('a Power Rebuild and Shotgun Rechamber')} ${CRIT5}; ablates **3 SP**. Its Critical Injuries: roll until you have three that aren't Foreign Object, inflict two of them, with the Bonus Damage of one. Each living target it puts in Mortally Wounded gives **+1d6** to its shells for the combat, up to three (7d6); that resets when combat ends or after a 7d6 shell. Without BODY 10+ or paired Cyberarms, firing throws you 2 m/yds back with a Broken Arm. Fired downward (a ROF 1 Attack Action) while Jumping or Climbing, it moves you 2 m/yds more any way, up included. MOVE −2 while wielded (min 4).`,
        page: '143',
        aka: ['Guts', "Rebecca's Shotgun"],
    }),
    weapon({
        ...SG, id: 'order-c77', name: 'Order', dmg: '5d6', mag: 2,
        price: 'Luxury',
        text: `${fab(29, '2,500', '1 month')} ${RANGE('Shotgun')} Shotgun Shell 4d6. ${WITH('a Shotgun Rechamber and Tech Rebuild')} ${NONBASIC} No magazine attachments. Fires both rounds at once. Can't fire in the Round it's charged; charged, it deals **6d6** (5d6 shells) and its rounds also carry the EMP Ammunition effect.`,
        page: '143',
    }),
    weapon({
        ...SG, id: 'mox-c77', name: 'Mox', dmg: '5d6', mag: 8, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Shotgun')} Shotgun Shell 4d6. ${WITH('a Power Rebuild and Shotgun Rechamber')} ${NONBASIC} No Silencers. Damage to a target within 4 m/yds: they beat **DV15 Athletics** or fall Prone. Critical Injuries on drones, FBCs or anyone with Borgware deal +5 Bonus Damage (15 total).`,
        page: '143',
    }),
    weapon({
        ...SG, id: 'sovereign-c77', name: 'Sovereign', dmg: '5d6', mag: 2, quality: 'Excellent',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Shotgun')} Shotgun Shell 4d6. ${WITH('a Power Rebuild and Shotgun Rechamber')} ${NONBASIC} No magazine attachments. Each barrel can hold a different ammunition (slug or shell); pick which to fire, or fire both together (both slugs or both shells) for both rounds' effects. Within 6 m/yds, ${REROLL1}.`,
        page: '143',
    }),
    weapon({
        ...SG, id: 'the-headsman-c77', name: 'The Headsman', dmg: '4d6', mag: 6, quality: 'Excellent', ammo: 'Shotgun (slugs only)',
        price: 'Very Expensive',
        text: `${fab(24, '2,500', '2 weeks')} ${RANGE('Carbine')} ${WITH('a Kanetsugu Short Scope, Power Rebuild and Smartgun Link')} ${NONBASIC} Slugs only. Aimed Shots deal **5d6**. Head Critical Injuries deal +5 Bonus Damage (15 total).`,
        page: '144',
    }),
];

const AR = { type: 'Assault Rifle', skill: 'Shoulder Arms', rof: 1, hands: 2, concealable: false, slots: 0, ammo: 'Rifle' } as const;

const RIFLES: Weapon[] = [
    weapon({
        ...AR, id: 'carmen-c77', name: 'Carmen', dmg: '4d6', mag: 40, slots: 1, ammo: 'Rifle (Armor-Piercing only, at Basic prices; only this gun can use it)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Carbine')} Autofire (Machine Pistol 4) and Suppressive Fire. 1 attachment slot. ${WITH('a Power Rebuild')} Loads only Armor-Piercing, priced as Basic and usable only by it. After moving 8+ m/yds on foot this Turn: +1 to its attacks until the end of your Turn; after 16+ m/yds: **5d6** Single Shot and +2 more.`,
        page: '144',
    }),
    weapon({
        ...AR, id: 'divided-we-stand-c77', name: 'Divided We Stand', dmg: '4d6', mag: 30,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Carbine')} Autofire (Assault Rifle 4) and Suppressive Fire. ${WITH('a Carbine Barrel and Smart Rebuild')} Every round also works as Poison Ammunition. Autofire can add up to 4 more visible targets within 10 m/yds of the first, 1 more round each: one Autofire Check at −2 against all, damage rolled once, like a Shotgun Shell.`,
        page: '144',
    }),
    weapon({
        ...AR, id: 'hawk-c77', name: "Hawk (Myer's Rifle)", dmg: '6d6, drop lowest', mag: 20, quality: 'Excellent', ammo: 'Rifle (Armor-Piercing only, at Basic prices; only this gun can use it)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} President Myers's rifle. ${RANGE('Marksman Rifle')} ${WITH('a Power Rebuild and Smartgun Link')} Loads only Armor-Piercing, priced as Basic and usable only by it. Aimed Shots deal **7d6, drop lowest**. Damage to the head: the victim beats **DV15 Athletics** or takes REF, DEX and MOVE −2 for 3 Rounds (no Move Action at 0 MOVE).`,
        page: '144',
        aka: ['Hawk', "Myers's Rifle"],
    }),
    weapon({
        ...AR, id: 'hypercritical-c77', name: "Hypercritical (Tiny Mike's Rifle)", skill: 'Heavy Weapons', dmg: '7d6, drop 2 lowest', mag: 6, ammo: 'Modified High-Velocity rounds (500eb per 10)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Marksman Rifle')} ${WITH('a Power Rebuild')} Loads only modified High-Velocity (500eb per 10) that carries damage through destroyed Cover like an Explosive. Critical Injuries deal +5 Bonus Damage (15 total). Anyone it hits beats **DV15 Athletics** or falls Prone. Reloading takes 2 Reload Actions. Without BODY 11+, paired Cyberarms or a mount: MOVE −2 while wielded, and a Torn Muscle each time you fire.`,
        page: '144',
        aka: ['Hypercritical', "Tiny Mike's Rifle"],
    }),
    weapon({
        ...AR, id: 'moron-labe-c77', name: 'Moron Labe', dmg: '5d6', mag: 30, ammo: 'Rifle (Hyper-Expansive only, at Basic prices; only this gun can use it)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Assault Rifle')} Autofire (Assault Rifle 4) and Suppressive Fire. ${WITH('a Power Rebuild')} Loads only Hyper-Expansive, priced as Basic and usable only by it. **−2** to all its attacks. A single 6 on its Autofire damage causes a Critical Injury. Leg and held-item Aimed Shots deal **6d6**; head Aimed Shots only 4d6.`,
        page: '145',
    }),
    weapon({
        ...AR, id: 'prejudice-c77', name: "Prejudice (Rogue's Rifle)", dmg: '5d6', mag: 18, quality: 'Excellent',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} ${RANGE('Battle Rifle')} ${WITH('a Biometric Lock, Power Rebuild and Smartgun Link (Tech Upgraded: no Subdermal Grip or Interface Plugs needed)')} ${NONBASIC} Single Shot fires a 3-round burst and won't fire with fewer. Ablates **1 more SP**. Aimed Shots deal **6d6**. Its first damage roll in a combat counts 5s as 6s. While you're Seriously or Mortally Wounded it overclocks: +1 to its attacks, and ${REROLL1}. In a Round its magazine runs dry, roll 1d6 under your **current** LUCK to refill 9 rounds free.`,
        page: '145',
        aka: ['Prejudice', "Rogue's Rifle"],
    }),
    weapon({
        ...AR, id: 'psalm-11-6-c77', name: 'Psalm 11:6', dmg: '4d6', mag: 50, ammo: 'Modified Explosive rounds (100eb per 10)',
        price: 'Very Expensive',
        text: `${fab(24, '1,000', '2 weeks')} ${RANGE('Carbine')} Autofire (Assault Rifle 4) and Suppressive Fire. ${WITH('a Carbine Barrel, Extended Magazine and Power Rebuild')} Loads only modified Explosive (100eb per 10) that also works as Armor-Piercing and Incendiary. Its Power Rebuild can't Ricochet.`,
        page: '145',
    }),
    weapon({
        ...AR, id: 'hansen-armory-hercules-3ax-c77', name: 'Hansen Armory Hercules 3AX', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '5d6', mag: 90, quality: 'Excellent', ammo: 'Custom Biotoxin Improved Smart rounds (50eb per 10)',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} ${RANGE('Battle Rifle')} Autofire (Machine Gun 5) and Suppressive Fire. ${WITH('an Auto-Compensator and a Smart Rebuild that needs no Interface Plug or Subdermal Grip')} Loads only custom Biotoxin-laced Improved Smart (50eb per 10): a meat target hit also beats **DV17 Resist Torture/Drugs** or takes 3d6 more, ignoring armour. Aimed Shots fire 3 rounds for **6d6**. A kill also sets off a Poison Grenade in the 2×2 m/yds around the body.`,
        page: '145',
        aka: ['Hercules 3AX'],
    }),
    weapon({
        ...AR, id: 'wild-dog-c77', name: "Wild Dog (Kurt's LMG)", type: 'Machine Gun', skill: 'Autofire', dmg: '—', mag: 150, quality: 'Excellent', ammo: 'Rifle (Armor-Piercing only, at Basic prices; only this gun can use it)',
        price: 'Luxury',
        text: `${noFab('Kurt Hansen won\'t let it go: only gifted or taken')} Autofire (Machine Gun 4) and Suppressive Fire **only** (the book prints no skill, range or single-shot damage); Autofire uses **15 rounds** (with fewer left, all of them as Machine Gun 3), and Suppressive Fire gets +2. ${WITH('an Auto-Compensator, Bipod, Power Rebuild and Stun Bayonet (Tech Upgraded: ROF 1 Very Heavy Melee)')} Loads only Armor-Piercing, priced as Basic and usable only by it. Autofiring again the next Round raises its rating by 1, up to Machine Gun 7, for 5 more rounds per step (20 at ×5, 25 at ×6, 30 at ×7); at ×6 or ×7 a single 6 causes a Critical Injury. Reloading takes 3 Reload Actions. Unmounted, BODY 10+ or paired Cyberarms, or MOVE −2 while wielded. (Its printed blurb repeats the Hercules 3AX's.)`,
        page: '146',
        aka: ['Wild Dog', "Kurt's LMG"],
    }),
];

const SR = { type: 'Sniper Rifle', skill: 'Shoulder Arms', rof: 1, hands: 2, concealable: false, slots: 0, ammo: 'Rifle' } as const;

const SNIPERS: Weapon[] = [
    weapon({
        ...SR, id: 'breakthrough-c77', quality: 'Excellent', name: 'Breakthrough', dmg: '6d6', mag: 4, ammo: 'Custom tungsten rounds (50eb each; only this gun)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Sniper Rifle')} ${WITH('a Sniper Rifle Rechamber, Sniping Scope and Tech Rebuild')} Loads only custom tungsten rounds (50eb each) that ablate **2 more SP**. Sees outlines through a layer of Thin or Thick Cover, and sees and fires through Thin and Thick Cover charged or not, but halves SP only charged. Charged: Aimed Shots deal **7d6**, and it fires through **any number** of walls (it sees through only two Thin layers or one Thick, so beyond that you need other eyes). Fired through Cover, its Power Rebuild-style Ricochets can bounce off surfaces beyond.`,
        page: '146',
    }),
    weapon({
        ...SR, id: 'o-five-c77', quality: 'Excellent', name: "O'Five", skill: 'Heavy Weapons', dmg: '8d6', mag: 3, ammo: 'Modified Armor-Piercing rounds (50eb each)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${ON('Techtronika SPT-32 Grad')} ${RANGE('Anti-Materiel Rifle')} ${WITH('a Bipod, Power Rebuild, Sniper Rifle Rechamber and Sniping Scope')} Loads only modified Armor-Piercing (50eb each) that also works as Incendiary and carries damage through destroyed Cover like an Explosive. No ×2 for head Aimed Shots (it keeps it against vehicle weak spots). ${BOLT} Needs BODY 12+ (10+ Prone) to wield unless mounted, and BODY 14+ or DEX and MOVE −2 while wielded or held.`,
        page: '146',
    }),
    weapon({
        ...SR, id: 'overwatch-c77', quality: 'Excellent', name: "Overwatch (Panam's Rifle)", skill: 'Heavy Weapons', dmg: '6d6', mag: 5,
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Anti-Materiel Rifle')} ${WITH('a Bipod, Infrared Nightvision Scope, Power Rebuild, Silencer, Sniper Rifle Rechamber and Sniping Scope')} ${NONBASIC} Every penalty to its attacks is halved (round up). ${BOLT} Held in two hands, it reloads for your Move Action. Needs BODY 10+ (8+ Prone) to wield unless mounted.`,
        page: '146',
        aka: ['Overwatch', "Panam's Rifle"],
    }),
    weapon({
        ...SR, id: 'sparky-c77', quality: 'Excellent', name: 'Sparky', skill: 'Heavy Weapons', dmg: '6d6', mag: 4, ammo: 'Custom Lightning rounds (250eb per 10)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Scout Rifle')} ${WITH('a Bipod, Long Scope, Power Rebuild, Smartgun Link, Sniper Scout Barrel and Sniper Rifle Rechamber')} Loads only Lightning rounds (250eb per 10): Armor-Piercing, High Velocity and EMP that still deals damage. A Head Critical Injury can trade its effect for a **Lightning Blast**: a 4d6 Improved EMP Grenade over 6×6 m/yds (3×3 squares) centred on the victim; the Bonus Damage still lands. ${BOLT} Needs BODY 10+ (8+ Prone) to wield unless mounted.`,
        page: '147',
    }),
    weapon({
        ...SR, id: 'widow-maker-c77', name: 'Widow Maker', dmg: '4d6', mag: 10, ammo: 'Custom Improved Poison rounds (250eb per 10)',
        price: 'Luxury',
        text: `${fab(29, '5,000', '1 month')} ${RANGE('Marksman Rifle')} ${WITH('a Tech Rebuild')} Loads only Improved Poison rounds (250eb per 10): **4d6** Single Shot on top of Poison Ammunition's effect and damage. Single Shot fires a 2-round burst and won't fire with fewer. Aimed Shots add 1d6 (5d6, 6d6 charged); charged, its non-Poison damage is +1d6 (5d6, 6d6 Aimed).`,
        page: '147',
    }),
    weapon({
        ...SR, id: 'yasha-c77', quality: 'Excellent', name: 'Yasha', dmg: '6d6', mag: 1, ammo: 'Rifle (Improved Smart only)',
        price: 'Super Luxury',
        text: `${fab(29, '10,000', '1 month')} ${RANGE('Sniper Rifle')} No open slots. ${WITH('a Match Trigger, Precision Stock, Smart Rebuild (Advanced Smartlink), Sniper Rifle Rechamber and Sniping Scope')} No magazine attachments. Loads only Improved Smart. Linked to its Smart Rebuild: +2 Complementary bonus to its Aimed Shots. Head Aimed Shots count 5s as 6s. Dodging its Aimed Shots or Held Action attacks is at −1 (Match Trigger). Drawing it always takes an Action. Prone or on a Bipod, a Single Shot attack roll of 2 gets +1 and a 1 gets +2 (Precision Stock). ${NO_IMPLOSION}`,
        page: '147',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Iconic weapons: the variant families (PUP, Svarog, X-MOD2), each built on a base weapon
// ---------------------------------------------------------------------------------------------------------------

const VARIANTS: Weapon[] = [
    // BARGHEST PUPs (p. 147–148)
    weapon({
        id: 'amstaff-c77', name: "'Amstaff'", type: 'Shotgun', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Shotgun', slots: 0,
        price: 'Very Expensive', tags: ['PUP'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Militech Crusher (Circa 207X)')} ${PUP} Holds 8; Shotgun Shell as its base. ${WITH('a Foregrip, Power Rebuild, Shotgun Choke and Shotgun Rechamber')}`,
        page: '147',
        aka: ['Amstaff'],
    }),
    weapon({
        id: 'catahoula-c77', name: "'Catahoula'", type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 36, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Heavy Pistol', slots: 0,
        price: 'Expensive', tags: ['PUP'],
        text: `${fab(21, '500', '1 week')} ${ON('Hansen Armory HA-4 Grit')} ${PUP} Holds 36. ${WITH('an Efficient Autosear, Extended Magazine, Pistol Autosear, Pistol Snub Barrel and Tech Rebuild')} Its Tech Rebuild can't see or fire through Cover; charged, it can only Autofire.`,
        page: '147',
        aka: ['Catahoula'],
    }),
    weapon({
        id: 'chesapeake-c77', name: "'Chesapeake'", type: 'SMG', skill: 'Handgun', dmg: '2d6', rof: 1, mag: 40, hands: 1, concealable: false, quality: 'Excellent', ammo: 'SMG', slots: 0,
        price: 'Very Expensive', tags: ['PUP'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Hansen Armory HA-7 Warden')} ${PUP} Holds 40; Autofire (SMG 4). ${WITH('an Auto-Compensator, Smart Rebuild, SMG Cyclic Internals (SMG 4) and SMG Snub Barrel')} If it autofired last Round, you may reroll one of its 2d6 Autofire damage dice (keeping the new total).`,
        page: '147',
        aka: ['Chesapeake'],
    }),
    weapon({
        id: 'chinook-c77', name: "'Chinook'", type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Luxury', tags: ['PUP'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Tsunami Arms Kyubi')} ${PUP} ${RANGE('Marksman Rifle (as its base)')} No Autofire. ${WITH('a Foregrip, Power Rebuild and Smartgun Link')}`,
        page: '147',
        aka: ['Chinook'],
    }),
    weapon({
        id: 'foxhound-c77', name: "'Foxhound'", type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '6d6', rof: 1, mag: 3, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Super Luxury', tags: ['PUP'],
        text: `${fab(29, '10,000', '1 month')} ${ON('Tsunami Arms Nekomata')} ${PUP} Holds 3. ${WITH('a Foregrip, Infrared Nightvision Scope, Sniper Rifle Rechamber and Tech Rebuild')} Sees outlines through a layer of Thin or Thick Cover; charged, fires through one layer and ablates 1 more SP (so +1 SP ablation uncharged, +2 charged).`,
        page: '148',
        aka: ['Foxhound'],
    }),
    weapon({
        id: 'pit-bull-c77', name: "'Pit Bull'", type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Luxury', tags: ['PUP'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Militech M251s Ajax')} ${PUP} Holds 20. ${WITH('Burst Mod Internals (Selective), a Foregrip and Power Rebuild')}`,
        page: '148',
        aka: ['Pit Bull'],
    }),

    // Svarog series (p. 148)
    weapon({
        id: 'alabai-c77', name: "'Alabai'", type: 'Shotgun', skill: 'Handgun', dmg: '5d6', rof: 1, mag: 12, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Shotgun', slots: 0,
        price: 'Luxury', tags: ['Svarog'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Techtronika VST-37 Pozhar')} ${SVAROG} Holds 12; Autofire (Machine Pistol 4). ${WITH('a Power Rebuild and Shotgun Short Barrel')} Sets anyone it damages **Seriously on Fire**. Without BODY 8+ or a Cyberarm, firing gives you a Torn Muscle; Autofire without BODY 10+ or a Cyberarm, a Broken Arm.`,
        page: '148',
        aka: ['Alabai'],
    }),
    weapon({
        id: 'borzaya-c77', name: "'Borzaya'", type: 'Sniper Rifle', skill: 'Heavy Weapons', dmg: '6d6', rof: 1, mag: 4, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Luxury', tags: ['Svarog'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Techtronika SPT-32 Grad')} ${SVAROG} Holds 4. ${WITH('a Bipod, Power Rebuild, Sniper Long Barrel and Sniper Rifle Rechamber')} Sets anyone it damages **Seriously on Fire**. ${BOLT} Needs BODY 10+ (8+ Prone) to wield unless mounted.`,
        page: '148',
        aka: ['Borzaya'],
    }),
    weapon({
        id: 'laika-c77', name: "'Laika'", type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '5d6, drop lowest', rof: 1, mag: 4, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol', slots: 0,
        price: 'Luxury', tags: ['Svarog'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Techtronika RT-46 Burya')} ${SVAROG} Holds 4; no magazine attachments. ${WITH('a Tech Rebuild')}, which charges without giving up the Move Action. Sets anyone it damages **Seriously on Fire**. Fired without BODY 10+ or a Cyberarm, you suffer a Broken Arm.`,
        page: '148',
        aka: ['Laika'],
    }),
    weapon({
        id: 'taigan-c77', name: "'Taigan'", type: 'Very Heavy Pistol', skill: 'Handgun', dmg: '4d6', rof: 1, mag: 8, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Very Heavy Pistol (Explosive too)', slots: 0,
        price: 'Expensive', tags: ['Svarog'],
        text: `${fab(21, '500', '1 week')} ${ON('Techtronika Metel')} ${SVAROG} Holds 8; still loads Explosive Ammunition; no Pistol Autosear. ${WITH('a Power Rebuild')} Sets anyone it damages **Seriously on Fire**.`,
        page: '148',
        aka: ['Taigan'],
    }),
    weapon({
        id: 'volkodav-c77', name: "'Volkodav'", type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent',
        price: 'Very Expensive', tags: ['Svarog'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Techtronika Razor')} ${SVAROG} A two-handed blade (the thermite coats the weapon itself) that sets anyone it damages **Seriously on Fire**. With BODY 9+, its Critical Injuries deal +5 Bonus Damage (10).`,
        page: '148',
        aka: ['Volkodav'],
    }),

    // X-MOD2 variants (pp. 148–149)
    weapon({
        id: 'achilles-x-mod2-c77', name: 'Achilles X-MOD2', type: 'Sniper Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 9, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Super Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '10,000', '1 month')} ${ON('Militech M-179e Achilles')} ${XMOD} Holds 9. ${RANGE('Marksman Rifle')} ${WITH('a Supercharger and Tech Rebuild')}, charging on half your MOVE (Supercharger). Aimed Shots deal **6d6**. Two Weapon Mods.`,
        page: '148',
    }),
    weapon({
        id: 'baseball-bat-x-mod2-c77', name: 'Baseball Bat X-MOD2', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '4d6', rof: 1, hands: 2, concealable: false, quality: 'Excellent',
        price: 'Very Expensive', tags: ['X-MOD2'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('generic two-handed Very Heavy Melee Weapon')} ${XMOD} Has the Bladesmith (Barbed) and Haemocide mods, filling both mod slots (a third only with Mod Nexus): it can't make Aimed Shots, but every attack also has the Burrowing and Explosive Ammunition effects, Explosive's −2 to hit included.`,
        page: '148',
    }),
    weapon({
        id: 'claw-x-mod2-c77', name: 'Claw X-MOD2', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6', rof: 2, hands: 1, concealable: false, quality: 'Excellent',
        price: 'Very Expensive', tags: ['X-MOD2'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Claw')} ${XMOD} Has the Bleedout mod. Still halves SP when thrown. Critical Injuries deal +5 Bonus Damage (10), or +10 (15) wielded or thrown with BODY 8+. Thrown with BODY 8+: **4d6**.`,
        page: '148',
    }),
    weapon({
        id: 'cut-o-matic-x-mod2-c77', name: 'Cut-O-Matic X-MOD2', type: 'Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '3d6 / 4d6 revved', rof: 1, hands: 1, concealable: false, quality: 'Excellent',
        price: 'Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Budget Arms Cut-O-Matic')} ${XMOD} ROF 1. Has the Bladesmith (Volatile) mod: every attack also has the Incendiary Ammunition effect; one more mod fits. Revved up (an Action) it's an Excellent one-handed **Very Heavy Melee Weapon** that ablates 3 SP, until dropped, stowed or revved down (an Action); rolling a 1 on its attack stalls it and it revs down.`,
        page: '148',
    }),
    weapon({
        id: 'guillotine-x-mod2-c77', name: 'Guillotine X-MOD2', type: 'Heavy SMG', skill: 'Handgun', dmg: '3d6', rof: 1, mag: 45, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Heavy SMG', slots: 0,
        price: 'Very Expensive', tags: ['X-MOD2'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Budget Arms Guillotine')} ${XMOD} Holds 45; Autofire (SMG 4). ${WITH('an Auto-Compensator, Folding Structure, Foregrip, Power Rebuild and SMG Cyclic Internals (SMG 4)')} Autofired more than twice in a row, it's **destroyed beyond repair**. Folded, it's concealable only unloaded (so a Reload Action before firing). Two Weapon Mods.`,
        page: '149',
    }),
    weapon({
        id: 'kappa-x-mod2-c77', name: 'Kappa X-MOD2', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 30, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol', slots: 0,
        price: 'Super Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '10,000', '1 month')} ${ON('Tsunami Arms Kappa')} ${XMOD} Holds 30. ${WITH('an Efficient Autosear, Parallax, Pistol Autosear and Smart Rebuild')} Instead of Autofire (Machine Pistol 4), fire Autofire (Machine Pistol 3) at two targets within 8 m/yds of each other, for no more ammunition or Action: each Check rolled separately, both at −2. Two Weapon Mods.`,
        page: '149',
    }),
    weapon({
        id: 'kyubi-x-mod2-c77', name: 'Kyubi X-MOD2', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '6d6, drop lowest', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Tsunami Arms Kyubi')} ${XMOD} ${RANGE('Marksman Rifle')} No Autofire. ${WITH('the Headtoll mod and a Power Rebuild')} Aimed Shots deal **7d6, drop lowest** (Headtoll). Two Weapon Mods.`,
        page: '149',
    }),
    weapon({
        id: 'lexington-x-mod2-c77', name: 'Lexington X-MOD2', type: 'Heavy Pistol', skill: 'Handgun', dmg: '3d6', rof: 2, mag: 21, hands: 1, concealable: true, quality: 'Excellent', ammo: 'Heavy Pistol', slots: 0,
        price: 'Very Expensive', tags: ['X-MOD2'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Militech M-10AF Lexington')} ${XMOD} Holds 21. ${WITH('a Match Trigger, Pistol Autosear, Power Rebuild and Smartgun Link')} Two Weapon Mods.`,
        page: '149',
    }),
    weapon({
        id: 'ma70-hb-x-mod2-c77', name: 'MA70 HB X-MOD2', type: 'Machine Gun', skill: 'Heavy Weapons', dmg: '4d6', rof: 1, mag: 60, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 0,
        price: 'Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Midnight Arms MA70 HB')} ${XMOD} Holds 60. ${RANGE('Marksman Rifle (Single Shot)')} Autofire (Machine Gun 4) and Suppressive Fire, with a **minimum Autofire multiplier of ×2**. ${WITH('a Bipod, Long Scope, Power Rebuild and Smartgun Link')} Every round works as Explosive Ammunition without its −2. Reloading takes 2 Actions. Unmounted, BODY 10+ or MOVE −2 while wielded; firing without BODY 12+ gives you a Torn Muscle.`,
        page: '149',
    }),
    weapon({
        id: 'pozhar-x-mod2-c77', name: 'Pozhar X-MOD2', type: 'Shotgun', skill: 'Handgun', dmg: '5d6', rof: 1, mag: 12, hands: 1, concealable: false, quality: 'Excellent', ammo: 'Shotgun', slots: 0,
        price: 'Luxury', tags: ['X-MOD2'],
        text: `${fab(29, '5,000', '1 month')} ${ON('Techtronika VST-37 Pozhar')} ${XMOD} Holds 12; Autofire (Machine Pistol 4). ${WITH('the Kinetic Absorption mod (BODY requirements −3), a Power Rebuild and Shotgun Short Barrel')}; one more mod fits. Firing without BODY 5+ or a Cyberarm gives you a Torn Muscle; Autofire without BODY 7+ or a Cyberarm, a Broken Arm.`,
        page: '149',
    }),
    weapon({
        id: 'umbra-x-mod2-c77', name: 'Umbra X-MOD2', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 40, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle', slots: 2,
        price: 'Very Expensive', tags: ['X-MOD2'],
        text: `${fab(24, '1,000', '2 weeks')} ${ON('Darra Polytechnic DA8 Umbra')} ${XMOD} Holds 40; Autofire (Machine Pistol 4). ${WITH('a Carbine Barrel, Efficient Autosear, Magrail Kit and Power Rebuild')} Two single-slot attachment slots (Magrail Kit). Two Weapon Mods.`,
        page: '149',
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Iconic vehicles
// ---------------------------------------------------------------------------------------------------------------

const MOTO = (rank: number) => `Recommended Moto Rank ${rank}.`;
const CLIMATE = 'Occupants are immune to extreme temperature and weather: Exposure, Heat Waves, Acid Rain (Climate Control).';
const RACING = '+2 to Maneuver Checks on paved surfaces (Improved Racing Tires).';
const STEALTH_PLATING = 'It and its emissions are invisible to radio scanners, radar detectors and radar/sonar; spotting it at a distance in the dark is at −2 Perception (Stealth Plating).';
const STALWART = 'All ablation to its SP is 1 less, min 0 (Stalwart Shell).';
const FIXER = 'A Fixer haggling beside it with someone who believes they own it counts as 1 Operator Rank higher.';

const VEHICLES: Vehicle[] = [
    car({
        id: 'chevillon-legatus-450-aquila-c77', name: 'Chevillon Legatus 450 Aquila', category: 'Compact Groundcar', medium: 'Land',
        fitted: ['Armored Chassis (+1 SP)', 'Autopilot Terminal', 'Bulletproof Glass', 'Bulwark Armor', 'Combat Plow (+2d6 ramming)', 'Heavy Chassis (+30 SDP)', 'NOS', 'Onboard Machine Gun ×2 (Armor-Piercing)', 'Reinforced Tires', 'Sealed Environment', 'Smuggling Upgrade'],
        sdp: 100, sp: 16, seats: 4, combatSpeed: 20, topSpeed: '100 mph (161 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} ${MOTO(8)} Upgrades: Armored Chassis (Tech Upgraded: +1 SP), Bulletproof Glass, Bulwark Armor, Combat Plow (Tech Upgraded: ramming +2d6, so 8d6, 10d6 with NOS), Heavy Chassis (Tech Upgraded: +30 SDP), NOS, two Onboard Machine Guns (Tech Upgraded: every round Armor-Piercing), Reinforced Tires, Sealed Environment, Smuggling Upgrade. A dumb autopilot drives it at Drive Land Vehicle base **10**, on basic directions only, no maneuvers (Autopilot Terminal). Unmodified, it counts as a huge set of Animals Gang Colors.`,
        page: '149',
    }),
    car({
        id: 'mints-yaiba-semimaru-c77', name: "Mint's Yaiba Semimaru", category: 'Super Groundcar', medium: 'Land',
        fitted: ['Improved Racing Tires', 'Bulletproof Glass', 'Communications Center', 'Deployable Spike Strip ×2', 'Enhanced Interface Plug Integration', 'Improved Engine', 'Light Armored Chassis', 'NOS ×3', 'Reinforced Tires', 'Security Upgrade (Advanced, Hardwired Locks)'],
        sdp: 50, sp: 10, seats: 2, combatSpeed: 70, topSpeed: '350 mph (563 kph)',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken')} ${MOTO(10)} Enhancement: Improved Racing Tires. Upgrades: Bulletproof Glass, Communications Center, two Deployable Spike Strips, Enhanced Interface Plug Integration (Tech Upgraded: works in a groundcar), Improved Engine, Light Armored Chassis, three NOS, Reinforced Tires, Security Upgrade (Advanced; Tech Upgraded: Hardwired Locks). Takes no Heavy Chassis or Seating Upgrade. ${RACING} Plugged in, a Maneuver takes only your Action, not your Move Action too. Without REF 8+ or active Speedware, **−8** to Drive Land Vehicle in it. A failed Drive Land Vehicle Check missed by 5 or less can be rerolled by its guidance computer at base **14**. With Hot Pursuit, once per chase a DV15 Positioning Check moves it 2 squares up the Chase Grid.`,
        page: '149–150',
        aka: ['Yaiba Semimaru', 'Semimaru'],
    }),
    car({
        id: 'quadra-sport-r-7-sterling-c77', name: 'Quadra Sport R-7 "Sterling" (Mr. Hands\' Car)', category: 'High Performance Groundcar', medium: 'Land',
        fitted: ['Climate Control', 'Bulletproof Glass', 'NOS', 'Sealed Environment', 'Smuggling Upgrade ×2', 'Stealth Plating'],
        sdp: 50, seats: 4, combatSpeed: 40, topSpeed: '200 mph (322 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '25,000', '5 months')} ${MOTO(7)} No SP printed. Attachment: Climate Control. Upgrades: Bulletproof Glass, NOS, Sealed Environment, two Smuggling Upgrades, Stealth Plating. ${CLIMATE} ${STEALTH_PLATING} Used for an Interrogation or Persuasion Check for information from someone in Dogtown or Pacifica: +2. ${FIXER}`,
        page: '150',
        aka: ['Sterling', "Mr. Hands' Car"],
    }),
    car({
        id: 'quadra-type-66-bulitt-c77', name: 'Quadra Type-66 "Bulitt" (Dino\'s Car)', category: 'High Performance Groundcar', medium: 'Land',
        fitted: ['Climate Control', 'Bulletproof Glass', 'CrystalCoat', 'Improved Engine', 'Light Armored Chassis', 'NOS'],
        sdp: 50, sp: 10, seats: 2, combatSpeed: 50, topSpeed: '250 mph (402 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '25,000', '5 months')} ${MOTO(6)} Attachment: Climate Control. Upgrades: Bulletproof Glass, CrystalCoat, Improved Engine, Light Armored Chassis, NOS. ${CLIMATE} Used for an Interrogation or Persuasion Check for information from someone in City Center or Heywood: +2. ${FIXER}`,
        page: '150',
        aka: ['Bulitt', "Dino's Car"],
    }),
    car({
        id: 'quadra-type-66-cthulhu-c77', name: 'Quadra Type-66 "Cthulhu" (Sampson\'s Car)', category: 'High Performance Groundcar', medium: 'Land',
        fitted: ['Improved Racing Tires', 'Bulletproof Glass', 'Crash Control System', 'Improved Engine (Turbocharged)', 'Light Armored Chassis (+1 SP)', 'NOS ×2', 'Reinforced Tires', 'Security Upgrade (Simple)'],
        sdp: 50, sp: 11, seats: 2, combatSpeed: 60, topSpeed: '300 mph (482 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} ${MOTO(7)} Enhancement: Improved Racing Tires. Upgrades: Bulletproof Glass, Crash Control System, Improved Engine (Tech Upgraded: Turbocharged), Light Armored Chassis (Tech Upgraded: +1 SP), two NOS (Tech Upgraded: no Action to fire), Reinforced Tires, Security Upgrade (Simple). ${RACING} Just driving it takes Drive Land Vehicle base **16**; below that, every Turn you drive it costs an Action and a DV15 Drive Land Vehicle Check to keep control.`,
        page: '150',
        aka: ['Cthulhu', "Sampson's Car"],
    }),
    car({
        id: 'quadra-type-66-mistral-c77', name: 'Quadra Type-66 "Mistral" (Rogue\'s Car)', category: 'High Performance Groundcar', medium: 'Land',
        fitted: ['Climate Control', 'Improved Racing Tires', 'Armored Chassis (+1 SP, Stalwart Shell)', 'Bulletproof Glass ×2', 'Combat Plow', 'Communications Center (Scrambled)', 'CrystalCoat', 'Deployable Spike Strip ×2', 'Heavy Chassis', 'Improved Engine (Turbocharged)', 'NOS ×2', 'Security Upgrade (Advanced, Hardwired Locks)', 'Smuggling Upgrade'],
        sdp: 70, sp: 14, seats: 2, combatSpeed: 50, topSpeed: '250 mph (402 kph)',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken from Rogue Amendiares')} ${MOTO(10)} Attachment: Climate Control. Enhancement: Improved Racing Tires. Upgrades, many Tech Upgraded for a reduced visual footprint: Armored Chassis (+1 SP) with Stalwart Shell, two Bulletproof Glass, Combat Plow, Communications Center (every radio signal Scrambled), CrystalCoat, two Deployable Spike Strips (5d6), Heavy Chassis, Improved Engine (Turbocharged), two NOS, Security Upgrade (Advanced; Hardwired Locks), Smuggling Upgrade (hides two-handed weapons). ${CLIMATE} ${RACING} ${STALWART} Used for an Interrogation or Persuasion Check on someone in Night City who knows whose car it is: +4. Owning it gives +2 Reputation, to a maximum of 8. The holoradio starts on whatever station is playing Samurai.`,
        page: '151',
        aka: ['Mistral', "Rogue's Car"],
    }),
    car({
        id: 'rayfield-caliburn-mordred-c77', name: 'Rayfield Caliburn "Mordred" (Yorinobu\'s Car)', category: 'Super Groundcar', medium: 'Land',
        fitted: ['Climate Control', 'Armored Chassis (+1 SP, Stalwart Shell)', 'Autopilot Terminal (Enhanced)', 'Bulletproof Glass ×2', 'Bulwark Armor', 'Combat Plow', 'Communications Center (Self-Driving)', 'CrystalDome', 'NOS ×4', 'Onboard Machine Gun ×2 (Autoloaders, Autofire)', 'Reinforced Tires', 'Sealed Environment', 'Security Upgrade (Advanced, Hardwired Locks)', 'Smuggling Upgrade', 'Stealth Plating'],
        sdp: 50, sp: 16, seats: 2, combatSpeed: 60, topSpeed: '300 mph (483 kph)',
        price: 'Super Luxury',
        text: `${noFab('only gifted or taken (be Saburo\'s son)')} ${MOTO(10)} Attachment: Climate Control. Upgrades: Armored Chassis (Tech Upgraded: +1 SP) with Stalwart Shell, Autopilot Terminal (Enhanced), two Bulletproof Glass, Bulwark Armor, Combat Plow (reduced visual footprint), Communications Center (Self-Driving Vehicle), CrystalDome, four NOS, two Onboard Machine Guns with Autoloaders (Tech Upgraded: Autofire, Machine Gun 5), Reinforced Tires, Sealed Environment, Security Upgrade (Advanced; Hardwired Locks), Smuggling Upgrade, Stealth Plating. ${CLIMATE} ${STALWART} Drives itself at Drive Land Vehicle base **16** on basic directions, with no maneuver but Emergency Stop. ${STEALTH_PLATING} Comes with a Hammered Industries Drinkmaster 3000. Arasaka who recognise it will likely open fire.`,
        page: '151',
        aka: ['Mordred', "Yorinobu's Car"],
    }),
    car({
        id: 'thorton-mackinaw-beast-c77', name: 'Thorton Mackinaw "Beast"', category: 'Compact Groundcar', medium: 'Land',
        fitted: ['Diagnostic Monitor', 'Trailer Hitch', 'Hybrid Racing Tires', 'Armored Chassis (+1 SP)', 'Bulletproof Glass', 'Bulwark Armor', 'Combat Plow', 'Copilot Seat', 'Communications Center', 'Crash Control System', 'Heavy Chassis', 'Improved Engine (Turbocharged)', 'NOS ×2', 'Smuggling Upgrade'],
        sdp: 70, sp: 16, seats: 3, combatSpeed: 30, topSpeed: '150 mph (241 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} ${MOTO(9)} Attachments: Diagnostic Monitor, Trailer Hitch. Enhancement: Hybrid Racing Tires. Upgrades: Armored Chassis (Tech Upgraded: +1 SP), Bulletproof Glass, Bulwark Armor, Combat Plow, Copilot Seat (front passenger), Communications Center, Crash Control System, Heavy Chassis, Improved Engine (Tech Upgraded: Turbocharged), two NOS, Smuggling Upgrade. +2 to Maneuver Checks on any surface (Hybrid Racing Tires).`,
        page: '151',
        aka: ['Beast'],
    }),
    car({
        id: 'thorton-mackinaw-demiurge-c77', name: 'Thorton Mackinaw "Demiurge"', category: 'Compact Groundcar', medium: 'Land',
        fitted: ['Oversized Offroad Tires', 'Combat Plow', 'Crash Control System', 'Heavy Chassis (Flashbulb Beacon)', 'Improved Engine (Ultra Turbocharged)', 'NOS', 'Reinforced Tires', 'Smuggling Upgrade'],
        sdp: 70, seats: 2, combatSpeed: 35, topSpeed: '175 mph (282 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '30,000', '6 months')} ${MOTO(8)} A monster truck; no SP printed. Enhancement: Oversized Offroad Tires. Upgrades: Combat Plow, Crash Control System, Heavy Chassis (Tech Upgraded: Flashbulb Beacon), Improved Engine (Tech Upgraded: Ultra Turbocharged), NOS, Reinforced Tires, Smuggling Upgrade. Off-road, **+3** to Maneuver Checks. Dodging its ram is at −2, and dodging it doesn't let you end up on top unless you have paired Jump Boosters.`,
        page: '152',
        aka: ['Demiurge'],
    }),
    car({
        id: 'thorton-mackinaw-saguaro-c77', name: 'Thorton Mackinaw "Saguaro"', category: 'Compact Groundcar', medium: 'Land',
        fitted: ['Diagnostic Monitor', 'Trailer Hitch', 'Improved Offroad Tires', 'Armored Chassis', 'Bulletproof Glass', 'Bulwark Armor', 'Combat Plow', 'Communications Center', 'Crash Control System', 'Heavy Chassis', 'NOS (+10 MOVE when fired)', 'Reinforced Tires', 'Smuggling Upgrade'],
        sdp: 70, sp: 15, seats: 3, combatSpeed: 20, topSpeed: '100 mph (161 kph)',
        price: 'Super Luxury',
        text: `${fab(29, '25,000', '5 months')} ${MOTO(8)} Attachments: Diagnostic Monitor, Trailer Hitch. Enhancement: Improved Offroad Tires. Upgrades: Armored Chassis, Bulletproof Glass, Bulwark Armor, Combat Plow, Communications Center, Crash Control System, Heavy Chassis, NOS (Tech Upgraded: also +10 combat MOVE the Round it fires), Reinforced Tires, Smuggling Upgrade. Off-road, +2 to Maneuver Checks. A Tech with Maker 5+ upgrades it and its Vehicle Upgrades at Expensive DV and time (DV21, 1 week) instead of Very Expensive; materials and fabrication are unchanged.`,
        page: '152',
        aka: ['Saguaro'],
    }),
];

export const C77_ICONICS: Entry[] = [
    ...ARMOR,
    ...CYBERWARE,
    ...HARDWARE,
    ...DRUGS,
    ...MODS,
    ...MELEE_WEAPONS,
    ...PISTOLS,
    ...SMGS,
    ...SHOTGUNS,
    ...RIFLES,
    ...SNIPERS,
    ...VARIANTS,
    ...VEHICLES,
];
