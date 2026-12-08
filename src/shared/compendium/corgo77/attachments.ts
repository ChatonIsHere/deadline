import type { Ammo, Armor, Attachment, Entry, PriceCategory, Source, Weapon } from '../types';

// Corgo's 77 Collection V3, pp. 7–24: attachments and weapon mods. Book id corgo77; ids end in -c77.
// The Attachment Catalog (pp. 8–15), the Weapon Mods (pp. 16–21), its Invented Weapon Upgrades (pp. 21–22),
// and Thronglin' Iron's example builds (pp. 22–24) as weapons. Also the Net Launcher Underbarrel's Net Slug (ammo)
// and the Gun Shield Mount's three Gun Shields (armour).
// Categories: the house ones (Magazine, Muzzle, Scope, Underbarrel, Bayonet, Fire control, Rebuild, Invented upgrade,
// Melee Range Modification) plus Barrel, Grip, Internals, Mount, Stock, Accessory and Weapon mod.

const src = (page: string): Source[] => [{ book: 'corgo77', page }];

type A = Omit<Attachment, 'kind' | 'sources' | 'id'> & { id: string };
const att = (page: string, e: A): Attachment => ({ kind: 'attachments', ...e, id: `${e.id}-c77`, sources: src(page) });

// Weapon Mod rules (p. 16): one per weapon; not fitted while the weapon is in a cyberarm, mount, ACPA and the like
// (fit it first); a Tech fits or removes it in an hour, no Check; not an Upgrade for Upgrade Expertise.
const MOD = 'Weapon Mod: no slot, one per weapon, fitted or removed by a Tech in an hour with no Check.';
type M = Omit<A, 'category' | 'slots' | 'text'> & { text: string };
const mod = (page: string, e: M): Attachment => att(page, { ...e, category: 'Weapon mod', slots: 0, text: `${MOD} ${e.text}` });

const link = (kind: string, id: string, label: string) => `[${label}](/compendium/${kind}/${id})`;
const c77 = (id: string, label: string) => link('attachments', `${id}-c77`, label);

const RANGES = '[range table](/reference/weapons#ranges)';
const MUZZLE = 'No other muzzle attachment.';
const UNDER = 'Underbarrels go on any ranged weapon but a bow and count as their own Exotic weapon that still loads Non-Basic ammunition; they can’t take attachments or mods that add slots or damage.';
const BATTERY4 = 'Comes with a 4-shot battery, recharged in an hour; spares 50eb.';
const CAPACITY = 'One capacity attachment at a time.';
const ONE_HAND = 'A one-handed weapon doesn’t become two-handed: it only needs both hands for the bonus.';
const INITIATIVE = 'lasts while you keep it wielded and in use (just holding it at your side doesn’t count); stowing it or losing it takes the bonus away.';

// ---------------------------------------------------------------------------------------------------------------
// The Attachment Catalog
// ---------------------------------------------------------------------------------------------------------------

const CAPACITY_RELOADING: Attachment[] = [
    att('8', {
        id: 'autoloader', name: 'Autoloader', category: 'Magazine', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Pistols and SMGs without a Drum Magazine or Belt Box',
        text: `With the magazine empty, spend your Move Action to reload without an Action. It’s then spent until you use an Action to reset it; the normal Reload Action still works meanwhile. Can’t go in a ${c77('magrail-kit', 'Magrail Kit')}.`,
    }),
    att('8', {
        id: 'backpack-magazine', name: 'Backpack Magazine', category: 'Magazine', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Ranged weapons except bows',
        text: `Capacity **+** the Backpack column: pistols +76, SMGs +80, crossbows +39, shotguns +48, assault rifles +100, machine guns +160, sniper rifles +32, grenade launchers +16, rocket launchers +8. ${CAPACITY} Works only while connected (an Action) to the worn Ammo Backpack that comes with it; it stays connected through reloads. Reloading takes **2 more Actions**. Can’t be concealed or go in a cyberlimb or vehicle heavy weapon mount; ACPAs, Battlegloves and similar are fine. Putting the backpack on or off is an Action; without BODY 13+ it’s **−1** DEX and MOVE while worn; the feed can’t be concealed.`,
    }),
    att('8', {
        id: 'belt-box', name: 'Belt Box', category: 'Magazine', cost: 750, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except bows',
        text: `Capacity **+** the Belt Box column: pistols +38, SMGs +40, crossbows +19, shotguns +24, assault rifles +50, machine guns +80, sniper rifles +16, grenade launchers +8, rocket launchers +4. ${CAPACITY} Can’t be concealed or used as a Popup Weapon; reloading takes 1 more Action.`,
    }),
    att('8', {
        id: 'expanded-battery', name: 'Expanded Battery', category: 'Magazine', cost: 100, price: 'Premium', slots: 1,
        fits: 'Weapons that use batteries as ammunition (Microwaver, Shrieker…)',
        text: 'The battery gains charges equal to the weapon’s Extended figure on the Capacity Chart (pistols +6, SMGs +10…). Spare packs cost 100eb more; they still recharge in an hour.',
    }),
    att('8', {
        id: 'flared-magwell', name: 'Flared Magwell', category: 'Magazine', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Weapons without a capacity attachment',
        text: 'Fitted with a `DV21 Weaponstech` Check; one per weapon. **+1 slot** for capacity attachments only, which can combine with an open slot for a 2-slot one (1 open slot plus the Magwell takes a [Belt Box](/compendium/attachments/belt-box-c77)).',
    }),
    att('8', {
        id: 'mag-coupler', name: 'Mag Coupler', category: 'Magazine', cost: 750, price: 'Expensive', slots: 1,
        fits: 'Assault rifles, sniper rifles and shotguns with detachable magazines (not double-barrels), without a Belt Box or Backpack Magazine',
        text: 'With the magazine empty and the weapon held in two hands, sacrifice your Move Action to reload without an Action. It’s then spent until you use an Action to reset it; the normal Reload Action still works. Can’t be concealed or used as a Popup Weapon.',
    }),
    att('8', {
        id: 'quick-release', name: 'Quick Release', category: 'Magazine', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons',
        text: 'Wielding two weapons that both have one and are fired with the same Skill, one Reload Action reloads both. Extra Reload Actions a weapon needs still apply.',
    }),
];

const BARRELS_MUZZLES: Attachment[] = [
    att('8', {
        id: 'auto-compensator', name: 'Auto-Compensator', category: 'Muzzle', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons with Autofire or Suppressive Fire',
        text: `**+1** to Autofire Checks. **−1** to Checks to conceal the weapon under clothing. ${MUZZLE}`,
    }),
    att('8', {
        id: 'breaching-muzzle', name: 'Breaching Muzzle', category: 'Muzzle', cost: 100, price: 'Premium', slots: 1,
        fits: 'Shotguns',
        text: `Fired at cover (only cover) within 2 m: the attack hits automatically and the cover takes **double** damage. A Shotgun Shell fired this way also counts as an Explosive against anyone behind cover it destroys. ${MUZZLE}`,
    }),
    att('9', {
        id: 'gatling-barrel', name: 'Gatling Barrel', category: 'Barrel', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons with Autofire, except pistols',
        text: 'One per weapon. The weapon becomes two-handed and Autofire and Suppressive Fire use **double** ammunition. Autofire beating the DV by only 1 still multiplies by 2; a weapon that already had that raises its minimum multiplier by 1 (max 3). Resisting its Suppressive Fire is at **−2**. Not with Telescopic Barrel.',
    }),
    att('9', {
        id: 'heavy-barrel', name: 'Heavy Barrel', category: 'Barrel', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Heavy SMGs, assault rifles and machine guns',
        text: 'One per weapon. On an Autofire attack you can take **−2** and use double ammunition to roll one damage die as a **d10** instead of a d6. The d10 doesn’t explode or implode and doesn’t count for Critical Injuries. Not with Telescopic Barrel.',
    }),
    att('9', {
        id: 'improved-silencer', name: 'Improved Silencer', category: 'Muzzle', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Non-explosive ranged weapons except bows and crossbows',
        text: `Works as a [Silencer](/compendium/attachments/silencer) and puts a further **−2** on Perception Checks to hear the shot; stacks with Subsonic Ammunition (−4 in all). ${MUZZLE}`,
    }),
    att('9', {
        id: 'multi-purpose-muzzle-device', name: 'Multi-Purpose Muzzle Device', category: 'Muzzle', cost: 1500, price: 'Very Expensive', slots: 1,
        fits: 'Ranged weapons except bows and crossbows',
        text: `Works as a [Silencer](/compendium/attachments/silencer). **+1** to Autofire Checks and to Ricochet Attacks (not Aimed Ricochets). ${MUZZLE}`,
        aka: ['MPMD'],
    }),
    att('9', {
        id: 'ricochet-compensator', name: 'Ricochet Compensator', category: 'Muzzle', cost: 100, price: 'Premium', slots: 1,
        fits: 'Ranged weapons with a Power Rebuild',
        text: `**+1** to Ricochet Attacks with the [Power Rebuild](/compendium/attachments/power-rebuild) (not Aimed Ricochet Shots). **−1** to Checks to conceal the weapon under clothing. ${MUZZLE}`,
    }),
    att('9', {
        id: 'telescopic-barrel-handle', name: 'Telescopic Barrel / Handle', category: 'Barrel', cost: 800, price: 'Very Expensive', slots: 1,
        fits: 'Weapons that can take a Range Table Modification or Melee Range Modification',
        text: 'One per weapon. It can hold **two** Range Table Modifications (Solo of Fortune p. 112) or two Melee Range Modifications the weapon is eligible for; one is active at a time, and switching takes 1 minute and no Check. Not with Gatling Barrel or Heavy Barrel.',
        aka: ['Telescopic Barrel', 'Telescopic Handle'],
    }),
];

const MELEE_RANGE = 'A Melee Range Modification: one at a time; damage unchanged. Short Handle (melee range, thrown as usual) is the default.';
const NO_POPUP = 'Can’t be concealed or go in Popup Melee cyberware.';

const GRIPS_CONTROLS: Attachment[] = [
    att('9', {
        id: 'airburst-link', name: 'Airburst Link', category: 'Fire control', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Grenade and rocket launchers',
        text: `Needs a [Smartgun Link](/compendium/attachments/smartgun-link), or a ${c77('smart-scope', 'Smart Scope')} with a [Targeting Scope](/compendium/cyberware/targeting-scope) in it. Firing an explosive that deals damage, you can take **−4** to the attack: if it hits and causes a Critical Injury, the victims suffer a random **Head** Critical Injury instead of a Body one.`,
    }),
    att('9', {
        id: 'angled-foregrip', name: 'Angled Foregrip', category: 'Grip', cost: 250, price: 'Expensive', slots: 1,
        fits: 'Two-handed ranged weapons',
        text: 'Needs the weapon’s Skill at 7+ or Combat Awareness Rank 2+, and the weapon held in two hands. Your total attack penalty from armour, Critical Injuries and wound states drops by **1**, or **2** on an Aimed Shot (−2 REF armour and Seriously Wounded: −4 becomes −3). No Underbarrel attachments. Not with Foregrip.',
    }),
    att('9', {
        id: 'biometric-lock', name: 'Biometric Lock', category: 'Accessory', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Any weapon',
        text: `Fitted with a \`DV17 Electronics/Security Tech\` Check; one per weapon. Only authorised users can use the weapon and its features: a firearm can’t even be unloaded; a melee weapon still hits but its special features don’t work. Bypassing it: \`DV17 Electronics/Security Tech\` and 1 minute. On a weapon with biometrics of its own it upgrades them instead: bypass \`DV24\`, and an unauthorised user is hit as by a ${link('weapons', 'stun-baton', 'Stun Baton')} to the body.`,
    }),
    att('10', {
        id: 'chainsaw-grip', name: 'Chainsaw Grip', category: 'Grip', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Assault rifles, Heavy SMGs, shotguns and machine guns',
        text: '**+1** to Autofire and Shotgun Shell attacks at targets within 12 m. No Aimed Shots; needs two hands; can’t be a Popup Weapon or go in a vehicle heavy weapon mount. Not with Cheek Rest or any scope or stock attachment.',
    }),
    att('10', {
        id: 'cocking-lever', name: 'Cocking Lever', category: 'Grip', cost: 250, price: 'Expensive', slots: 1,
        fits: 'Crossbows',
        text: 'An Action cocks it: the next attack does **+1d6** damage and ablates 1 more SP; then it needs cocking again. The extra die counts as the weapon’s single-shot damage for [Upsized Power](/compendium/attachments/upsized-power-c77).',
    }),
    att('10', {
        id: 'flexible-grip', name: 'Flexible Grip', category: 'Grip', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Non-concealable melee weapons',
        text: 'Collapse or extend it as an Action. Collapsed, the weapon is Concealable but can’t be used as a weapon.',
    }),
    att('10', {
        id: 'foregrip', name: 'Foregrip', category: 'Grip', cost: 250, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons',
        text: `A one-handed weapon held in two hands counts as **Excellent** (its base quality is unchanged). If it’s already an Excellent one-hander, or a two-hander with a Laser Sight (any), two hands give a **+1** Complementary Bonus to Aimed Shots and alternate fire modes (Autofire…). Poor weapons still jam on a 1. ${ONE_HAND} Can’t be concealed, be a Popup Weapon or take Underbarrel attachments. Not with Angled Foregrip.`,
    }),
    att('10', {
        id: 'throwing-handle', name: 'Throwing Handle', category: 'Melee Range Modification', cost: 100, price: 'Premium', slots: 0,
        fits: 'Light and Medium Melee Weapons',
        text: `${MELEE_RANGE} Melee reach: none. Thrown on the **Shortbow** ${RANGES}.`,
    }),
    att('10', {
        id: 'long-handle', name: 'Long Handle', category: 'Melee Range Modification', cost: 100, price: 'Premium', slots: 0,
        fits: 'Melee weapons',
        text: `${MELEE_RANGE} Melee attacks reach **4 m**. ${NO_POPUP}`,
    }),
    att('10', {
        id: 'very-long-handle', name: 'Very Long Handle', category: 'Melee Range Modification', cost: 100, price: 'Premium', slots: 0,
        fits: 'Melee weapons',
        text: `${MELEE_RANGE} Melee attacks reach **6 m**; thrown on the **Bow** ${RANGES}. ROF 1, and BODY 14+ to wield it one-handed. ${NO_POPUP}`,
    }),
    att('10', {
        id: 'chain-handle', name: 'Chain Handle', category: 'Melee Range Modification', cost: 100, price: 'Premium', slots: 0,
        fits: 'Light and Medium Melee Weapons',
        text: `${MELEE_RANGE} Melee attacks reach **10 m**; it can’t be thrown.`,
    }),
    att('10', {
        id: 'rubber-grip', name: 'Rubber Grip', category: 'Grip', cost: 200, price: 'Expensive', slots: 0,
        fits: 'Ranged weapons',
        text: 'One per weapon. At targets within 50 m your total attack penalty drops by **1** (−1 REF armour and a Damaged Eye: −3 becomes −2). Doesn’t work in cyberware, Battlegloves and similar, or vehicle heavy weapon mounts.',
    }),
];

const BURST = 'Burst Fire: in single shot, spend 2 more rounds of the same type and all of them count as [Armor-Piercing](/compendium/ammo/armor-piercing-ammunition). Too few rounds left: it empties the magazine as a normal single shot. Works with Shotgun Shells. A weapon that already fires several rounds a shot adds 2 (3 becomes 5). Optional, for GMs who want it weaker: Burst Fire attacks use the Autofire DVs.';
const BURST_FITS = 'Pistols, SMGs, shotguns and assault rifles with Autofire, or that already fire more than 1 round a single shot';

const INTERNALS: Attachment[] = [
    att('10', {
        id: 'bladed-limbs', name: 'Bladed Limbs', category: 'Internals', cost: 100, price: 'Premium', slots: 0,
        fits: 'Bows',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. As an Action, fit or remove a melee weapon you supply (it needn’t be concealable); concealable only if both are. Switching between bow and blade takes no Action, at the start of your Turn before attacking with either. Attachments and mods don’t carry across, but either one’s BODY requirements apply to both.',
    }),
    att('11', {
        id: 'burst-mod-internals-fixed', name: 'Burst Mod Internals (Fixed)', category: 'Fire control', cost: 100, price: 'Premium', slots: 1,
        fits: BURST_FITS,
        text: `Fires **only** in Burst Fire: no Autofire or Suppressive Fire. ${BURST}`,
    }),
    att('11', {
        id: 'burst-mod-internals-bimodal', name: 'Burst Mod Internals (Bimodal)', category: 'Fire control', cost: 250, price: 'Expensive', slots: 1,
        fits: BURST_FITS,
        text: `Fires normal single shots or Burst Fire; no Autofire or Suppressive Fire. ${BURST}`,
    }),
    att('11', {
        id: 'burst-mod-internals-selective', name: 'Burst Mod Internals (Selective)', category: 'Fire control', cost: 500, price: 'Expensive', slots: 1,
        fits: BURST_FITS,
        text: `Keeps single shot, Autofire and Suppressive Fire, and adds Burst Fire. ${BURST}`,
    }),
    att('11', {
        id: 'collapsible-frame', name: 'Collapsible Frame', category: 'Internals', cost: 250, price: 'Expensive', slots: 1,
        fits: 'Non-concealable bows',
        text: 'Fold or unfold it with no Action. Folded, it’s Concealable but can’t fire. No Aimed Shots on the Turn you unfold it.',
    }),
    att('11', {
        id: 'constant-recoil-system', name: 'Constant Recoil System', category: 'Fire control', cost: 250, price: 'Expensive', slots: 0,
        fits: 'Ranged weapons with Autofire (Assault Rifle)',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. Autofire (Assault Rifle) becomes **Autofire (Machine Gun 3)**, or (Machine Gun 4) on an Excellent weapon: that row of the expanded Autofire table, multiplier capped at the number.',
    }),
    att('11', {
        id: 'efficient-autosear', name: 'Efficient Autosear', category: 'Fire control', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Weapons whose Autofire uses 10 rounds, except machine guns',
        text: 'Autofire uses **6 rounds** instead of 10.',
    }),
    att('11', {
        id: 'electrothermal-enhancement', name: 'Electrothermal Enhancement (ETE)', category: 'Internals', slots: 0,
        unit: '2× the base weapon’s cost (min 1,000eb), one price category higher (min Very Expensive)',
        fits: 'Ranged weapons that fire only bullets, slugs and/or shells',
        text: 'Fitted with a `DV24 Weaponstech` Check; permanent. The weapon loses Autofire, Suppressive Fire and any Burst Fire, and its BODY requirements rise by **3**. If it didn’t already, it needs an Action to cycle the bolt between shots (ROF is unchanged, so ROF 2 ETE weapons can still split attacks with other ROF 2 Actions). Its ammunition costs double and one price category more (Armor-Piercing 200eb, Expensive) and works only in this weapon. In return: **+2d6** damage in single shot and with shells, and past 25 m **+1** to the attack if its DV is 21+ (**+2** if 24+).',
        aka: ['ETE', 'Electrothermal Enhancement'],
    }),
    att('11', {
        id: 'folding-structure', name: 'Folding Structure', category: 'Internals', cost: 100, price: 'Premium', slots: 1,
        fits: 'Non-concealable Archery, Handgun or Shoulder Arms weapons that can’t load slugs or shells, except bows',
        text: 'Fold or unfold the stock or frame as an Action. Folded, it’s concealable whatever else is fitted except a Drum Magazine or Belt Box, and attacks with it are at **−2**. Can’t go in Popup Weapon cyberware or a Magrail Kit.',
    }),
    att('11', {
        id: 'headhopper', name: 'Headhopper', category: 'Internals', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Ranged weapons',
        text: 'Needs a [Smart Rebuild](/compendium/attachments/smart-rebuild). Aimed Shots firing [Improved Smart Ammunition](/compendium/ammo/improved-smart-ammunition) do **+1d6** damage. Can’t be Tech Upgraded for more.',
    }),
    att('11', {
        id: 'headtoll', name: 'Headtoll', category: 'Internals', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Assault rifles, bows, crossbows and sniper rifles without Autofire or Suppressive Fire',
        text: 'Aimed Shots do **+1d6** damage. Can’t be Tech Upgraded for more.',
    }),
    att('12', {
        id: 'shotgun-rechamber', name: 'Shotgun Rechamber', category: 'Internals', cost: 250, price: 'Expensive', slots: 0,
        fits: 'Weapons that fire slugs and/or shells',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon; permanent. **+1d6** single-shot and Shotgun Shell damage, max 5d6 in each (a higher base damage stays as it is). Must be fired two-handed unless it’s in cyberware.',
    }),
    att('12', {
        id: 'supercharger', name: 'Supercharger', category: 'Internals', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Weapons with a Tech Rebuild',
        text: 'Charging the [Tech Rebuild](/compendium/attachments/tech-rebuild) costs only **half your MOVE** (round down), sacrificed before you use any MOVE that Turn.',
    }),
    att('12', {
        id: 'vivisector', name: 'Vivisector', category: 'Internals', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Shotguns',
        text: 'A Shotgun Shell attack that causes a Critical Injury: roll twice on the table and pick.',
    }),
    att('12', {
        id: 'zenith', name: 'Zenith', category: 'Internals', cost: 100, price: 'Premium', slots: 1,
        fits: 'Pistols, bows and crossbows',
        text: '**+1** to the first single-shot attack with it in each combat.',
    }),
];

const RAILS_MOUNTS: Attachment[] = [
    att('12', {
        id: 'gun-shield-mount', name: 'Gun Shield Mount', category: 'Mount', cost: 100, price: 'Premium', slots: 1,
        fits: 'Ranged weapons except bows',
        text: `One per weapon. Takes a Gun Shield, bought separately: ${link('armor', 'gun-shield-light-c77', 'Light')}, ${link('armor', 'gun-shield-medium-c77', 'Medium')} or ${link('armor', 'gun-shield-heavy-c77', 'Heavy')}. It works as a ${link('armor', 'bulletproof-shield', 'Bulletproof Shield')} (mods and upgrades too), but only while you hold the weapon in two hands and haven’t moved more than 4 m on foot this Round. Deploy or retract it as an Action, or as part of stowing the weapon or setting it on a Bipod. Deployed, the weapon isn’t concealable. Can’t be a Popup Weapon. A destroyed shield can’t be repaired: a new one goes on in 1 minute.`,
    }),
    att('12', {
        id: 'magrail-kit', name: 'Magrail Kit', category: 'Mount', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Ranged weapons',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. **+2 slots** for attachments that aren’t capacity attachments and take under 2 slots (Sniping Scope, Bipod…).',
        aka: ['MagRail Kit'],
    }),
    att('12', {
        id: 'variable-scope-mount', name: 'Variable Scope Mount', category: 'Mount', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Ranged weapons',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. **+3 slots** for scopes only. Not with [Compatibility Rail](/compendium/attachments/compatibility-rail).',
    }),
];

const GUN_SHIELD = 'For the [Gun Shield Mount](/compendium/attachments/gun-shield-mount-c77): a Bulletproof Shield used only while the weapon is held in two hands and you haven’t moved more than 4 m on foot this Round. Destroyed beyond repair at 0 HP; a new one goes on in 1 minute.';
const gunShield = (id: string, name: string, cost: number, price: PriceCategory, hp: number, more: string): Armor => ({
    kind: 'armor', id: `${id}-c77`, name, category: 'Shield', sp: 0, penalty: 0, location: 'Shield', hp, cost, price,
    text: `${GUN_SHIELD}${more ? ` ${more}` : ''}`,
    sources: src('12'),
});
const GUN_SHIELDS: Armor[] = [
    gunShield('gun-shield-light', 'Gun Shield (Light)', 50, 'Costly', 5, ''),
    gunShield('gun-shield-medium', 'Gun Shield (Medium)', 100, 'Premium', 10, 'No Underbarrel attachments but a Foregrip or Angled Foregrip.'),
    gunShield('gun-shield-heavy', 'Gun Shield (Heavy)', 250, 'Expensive', 15, 'No Underbarrel attachments; not on pistols or SMGs. Counts as Thick Cover against Tech Rebuilds.'),
];

const SCOPES_SIGHTS: Attachment[] = [
    att('12', {
        id: 'gaki-sniping-scope', name: 'Gaki Sniping Scope', category: 'Scope', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Assault rifles and sniper rifles',
        text: 'Needs a [Smartgun Link](/compendium/attachments/smartgun-link). Works as a [Sniping Scope](/compendium/attachments/sniping-scope); see detail out to 1,000 m. On an Aimed Shot, or a non-Aimed attack with Take Extra Time, a further **+1** at targets past 101 m, **+2** past 201 m.',
    }),
    att('12', {
        id: 'laser-sight', name: 'Laser Sight', category: 'Scope', cost: 200, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons without a Smartgun Link or Smart Rebuild',
        text: 'On or off as an Action. On, the weapon counts as **Excellent**, but you’re at **−2** to Stealth (**−4** against anyone with an Infrared Nightvision Scope, LL/IR/UV or the like). Poor weapons still jam on a 1. On a weapon that’s already Excellent, an Action (or part of a Ranged Attack Action) lases a target: until your next Turn anyone who can see the laser gets a **+1** Complementary Bonus to Ranged Attacks on it. Not with IR/UV Laser Sight.',
    }),
    att('12', {
        id: 'ir-uv-laser-sight', name: 'IR/UV Laser Sight', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons',
        text: `A ${c77('laser-sight', 'Laser Sight')} you can use only if you see in infrared or nightvision (LL/IR/UV, an Infrared Nightvision Scope…); its Stealth penalty is 2 less (0 for most observers, −2 against those seeing infrared or nightvision). Not with Laser Sight.`,
    }),
    att('13', {
        id: 'long-scope', name: 'Long Scope', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons without a Smart Rebuild',
        text: `Single shots at targets **13–50 m** away with the weapon in two hands: **+1**. ${ONE_HAND}`,
    }),
    att('13', {
        id: 'jue-long-scope', name: 'Jue Long Scope', category: 'Scope', cost: 1000, price: 'Very Expensive', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `A ${c77('long-scope', 'Long Scope')} with a built-in [Targeting Scope](/compendium/cyberware/targeting-scope) that works without being connected.`,
    }),
    att('13', {
        id: 'saika-long-scope', name: 'Saika Long Scope', category: 'Scope', cost: 1500, price: 'Luxury', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `Needs a [Smartgun Link](/compendium/attachments/smartgun-link). A ${c77('long-scope', 'Long Scope')} that gives a further **+1** (+2 in all) to Held Action attacks on targets 13–50 m away that move or come out of cover in your sight.`,
    }),
    att('13', {
        id: 'rangefinder-scope', name: 'Rangefinder Scope', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `Needs a [Sniping Scope](/compendium/attachments/sniping-scope), or a ${c77('smart-scope', 'Smart Scope')} with [TeleOptics](/compendium/cyberware/teleoptics). Single shots and Aimed Shots at targets 51 m or more away: the bonus from Taking Extra Time, or from a Complementary Skill Check you make for yourself or someone else, is 1 more (+2 in all).`,
    }),
    att('13', {
        id: 'reflex-sight', name: 'Reflex Sight', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `Wielded or drawn in the first Round of combat: your Initiative is **+1**. The bonus ${INITIATIVE} Not with any other scope unless it’s on a ${c77('variable-scope-mount', 'Variable Scope Mount')}.`,
    }),
    att('13', {
        id: 'short-scope', name: 'Short Scope', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `Single shots at targets **0–12 m** away with the weapon in two hands: **+1**. ${ONE_HAND} Doesn’t stack with ${c77('glow-sights', 'Glow Sights')}.`,
    }),
    att('13', {
        id: 'kanetsugu-short-scope', name: 'Kanetsugu Short Scope', category: 'Scope', cost: 1500, price: 'Luxury', slots: 1,
        fits: 'Weapons without a Smart Rebuild',
        text: `Needs a [Smartgun Link](/compendium/attachments/smartgun-link). A ${c77('short-scope', 'Short Scope')} that gives a further **+1** (+2 in all) to Held Action attacks on targets 0–12 m away that move or come out of cover in your sight. Doesn’t stack with Glow Sights.`,
    }),
    att('13', {
        id: 'smart-scope', name: 'Smart Scope', category: 'Scope', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Weapons without a Smart Rebuild',
        text: 'Holds **2 Cybereye option slots**: while wielding the weapon you get the benefits of the options in it. They count as paired; installing one costs the same as in a Cybereye.',
    }),
    att('13', {
        id: 'sonar-sensor', name: 'Sonar Sensor', category: 'Scope', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons',
        text: 'A folding screen, extended or collapsed with no Action; it works only extended, and then the weapon can’t be concealed. Scans everything within 25 m (underwater too), but not through cover except Bulletproof Shields, and beeps with a rough direction whenever a new moving object appears.',
    }),
];

const STABILIZERS_STOCKS: Attachment[] = [
    att('13', {
        id: 'bipod', name: 'Bipod', category: 'Stock', cost: 100, price: 'Premium', slots: 1,
        fits: 'Ranged weapons',
        text: 'As an Action, set it on mostly flat cover or go Prone and set it on the ground. Deployed, the weapon is Mounted and gets **+1** to all attacks, but you can’t take Move Actions or dodge ranged attacks. You can still duck behind the cover; the weapon stays visible. Folding it takes no Action. Can’t be concealed while fitted. Doesn’t count as an Underbarrel attachment.',
    }),
    att('13', {
        id: 'buffer-stock', name: 'Buffer Stock', category: 'Stock', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Ranged weapons with Autofire',
        text: 'Autofire with the weapon in two hands: roll **1d6 more** for damage and drop the lowest die before the multiplier. Can’t go in a Magrail Kit. Not with Precision Stock.',
    }),
    att('14', {
        id: 'cheek-rest', name: 'Cheek Rest', category: 'Stock', cost: 100, price: 'Premium', slots: 0,
        fits: 'Two-handed Archery or Shoulder Arms weapons except bows',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. Taking Extra Time on an attack with it takes **2 Actions** instead of 4.',
    }),
    att('14', {
        id: 'parallax', name: 'Parallax', category: 'Stock', cost: 500, price: 'Expensive', slots: 1,
        fits: 'Pistols and SMGs',
        text: `Aimed Shots can use a longer ${RANGES}: Snubnose Pistol → Long Barrel Pistol; Pistol → Subcompact SMG; Long Barrel Pistol → Carbine.`,
    }),
    att('14', {
        id: 'precision-stock', name: 'Precision Stock', category: 'Stock', cost: 250, price: 'Expensive', slots: 0,
        fits: 'Assault rifles, crossbows and sniper rifles',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. Drawing it always takes an Action. Prone or on a Bipod, a single shot where the attack die shows **2** gets **+1**; a **1** gets **+2** instead. Not with Buffer Stock, Constant Recoil System or Folding Structure.',
    }),
    att('14', {
        id: 'stock-pocket', name: 'Stock Pocket', category: 'Stock', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Two-handed ranged weapons',
        text: 'Fitted with a `DV17 Weaponstech` Check; one per weapon. A 5 × 10 cm airtight compartment in the stock; what’s in it is concealed without a Check.',
    }),
];

const TRIGGERS: Attachment[] = [
    att('14', {
        id: 'binary-trigger', name: 'Binary Trigger', category: 'Fire control', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Pistols, SMGs and assault rifles not fired with Heavy Weapons',
        text: 'Fitted with a `DV21 Weaponstech` Check; one per weapon. The weapon loses Autofire and Suppressive Fire. In single shot (Burst Fire too) you can spend double the ammunition and take **−2**: a hit adds **+2** to total damage before armour. Not with Match Trigger or Solenoid Mechanism.',
    }),
    att('14', {
        id: 'match-trigger', name: 'Match Trigger', category: 'Fire control', cost: 500, price: 'Expensive', slots: 0,
        fits: 'Ranged weapons except bows',
        text: 'Fitted with a `DV21 Weaponstech` Check; one per weapon. Dodging its Aimed Shots and Held Action attacks is at **−1**. Not with Binary Trigger or Solenoid Mechanism.',
    }),
];

const UNDERBARREL: Attachment[] = [
    att('14', {
        id: 'chainknife-bayonet', name: 'Chainknife Bayonet', category: 'Bayonet', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons',
        text: `Held in two hands, the weapon can also be used as an ${link('weapons', 'imi-chainknife', 'IMI Chainknife')}. Once revved it stays revved while the gun’s wielded; rev it down (an Action) before stowing the gun safely. Not concealable. ${UNDER}`,
    }),
    att('14', {
        id: 'crossbow-underbarrel', name: 'Crossbow Underbarrel', category: 'Underbarrel', cost: 250, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except bows',
        text: `Held in two hands, fire it as a ${link('weapons', 'crossbow', 'Crossbow')}; it loads Non-Basic arrows though it counts as Exotic. Not concealable. ${UNDER}`,
    }),
    att('14', {
        id: 'flamethrower-underbarrel', name: 'Flamethrower Underbarrel', category: 'Underbarrel', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except pistols and bows',
        text: `Held in two hands, fire it as a ${link('weapons', 'flamethrower', 'Flamethrower')} with **Heavy Weapons**; its tank holds 2 shots. Not concealable. ${UNDER}`,
    }),
    att('14', {
        id: 'microwaver-underbarrel', name: 'Microwaver Underbarrel', category: 'Underbarrel', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except bows',
        text: `Held in two hands, fire it as a ${link('weapons', 'microwaver', 'Microwaver')} with the main weapon’s Skill. ${BATTERY4} Not concealable. ${UNDER}`,
    }),
    att('14', {
        id: 'micromissile-underbarrel', name: 'Micromissile Underbarrel', category: 'Underbarrel', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Shoulder Arms weapons',
        text: `Held in two hands, fire it as a Missile Launcher (Solo of Fortune p. 113) holding 3 rockets, with **Heavy Weapons**. Its rockets also count as [Improved Smart Ammunition](/compendium/ammo/improved-smart-ammunition), do **5d6** and blast only 6 × 6 m (3 × 3 squares). Not concealable. ${UNDER}`,
    }),
    att('15', {
        id: 'net-launcher-underbarrel', name: 'Net Launcher Underbarrel', category: 'Underbarrel', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except pistols and bows',
        text: `Held in two hands, fire it as the Net Launcher: a modified Shotgun holding 2 ${link('ammo', 'net-slug-c77', 'Net Slugs')} and nothing else, ever. A hit nets the target as the ${link('cyberware', 'popup-net-launcher', 'Popup Net Launcher')} does. Can’t hit anything past 25 m. Not concealable. ${UNDER}`,
    }),
    att('15', {
        id: 'shrieker-underbarrel', name: 'Shrieker Underbarrel', category: 'Underbarrel', cost: 500, price: 'Expensive', slots: 2,
        fits: 'Ranged weapons except bows',
        text: `Held in two hands, fire it as a ${link('weapons', 'shrieker', 'Shrieker')} with the main weapon’s Skill. ${BATTERY4} Not concealable. ${UNDER}`,
    }),
    att('15', {
        id: 'stun-gun-underbarrel', name: 'Stun Gun Underbarrel', category: 'Underbarrel', cost: 100, price: 'Premium', slots: 2,
        fits: 'Ranged weapons except bows',
        text: `Held in two hands, fire it as a ${link('weapons', 'stun-gun', 'Stun Gun')} with the main weapon’s Skill. ${BATTERY4} Not concealable. ${UNDER}`,
    }),
];

const NET_SLUG: Ammo = {
    kind: 'ammo', id: 'net-slug-c77', name: 'Net Slug', category: 'Proprietary', cost: 50, price: 'Costly', unit: 'each',
    fits: ['Net Launcher Underbarrel'],
    text: 'For the [Net Launcher Underbarrel](/compendium/attachments/net-launcher-underbarrel-c77). No damage, no ablation, no Critical Injuries: a hit nets the target like a [Popup Net Launcher net](/compendium/ammo/net-launcher-net).',
    sources: src('15'),
};

const MONOBLADE = 'One per weapon; not in Poor weapons. Its damage ignores armour entirely';
const MONOBLADE_FITS = 'Bladed melee weapons that don’t already ignore SP under a threshold';

const MISC: Attachment[] = [
    att('15', {
        id: 'monoblade-rebuild-basic', name: 'Monoblade Rebuild (Basic)', category: 'Rebuild', cost: 1000, price: 'Very Expensive', slots: 0,
        fits: MONOBLADE_FITS,
        text: `${MONOBLADE} below **SP 7**; higher SP works as normal.`,
    }),
    att('15', {
        id: 'monoblade-rebuild-tuned', name: 'Monoblade Rebuild (Tuned)', category: 'Rebuild', cost: 3000, price: 'Luxury', slots: 0,
        fits: MONOBLADE_FITS,
        text: `${MONOBLADE} below **SP 11**; higher SP works as normal.`,
    }),
    att('15', {
        id: 'monoblade-rebuild-perfected', name: 'Monoblade Rebuild (Perfected)', category: 'Rebuild', cost: 7500, price: 'Super Luxury', slots: 0,
        fits: MONOBLADE_FITS,
        text: `${MONOBLADE} below **SP 13**; higher SP works as normal.`,
    }),
    att('15', {
        id: 'sling', name: 'Sling', category: 'Accessory', cost: 50, price: 'Costly', slots: 0,
        fits: 'Any weapon',
        text: 'Dropping the weapon on purpose stows it with no Action. Knocked out of your hands (an Aimed Shot, a Critical Injury) it hangs at your side instead of falling, and readying it to draw again takes an Action. Grabbing it from you is at **−2**. Not concealable.',
    }),
    att('15', {
        id: 'tactical-light', name: 'Tactical Light', category: 'Accessory', cost: 100, price: 'Premium', slots: 0,
        fits: 'Ranged weapons',
        text: `A hands-free ${link('gear', 'flashlight', 'Flashlight')} on the barrel; its battery lasts 2 hours of use and recharges in an hour (spares 20eb). Removes the penalty for darkness and low light against targets it lights, for anyone who can see the beam; not smoke, fog and the like. Switches off when you stop wielding the weapon.`,
    }),
];

// ---------------------------------------------------------------------------------------------------------------
// Weapon Mods
// ---------------------------------------------------------------------------------------------------------------

const SMARTLINKS = 'Smartgun Link or Smart Rebuild';
const NO_PLUS_FIVE = 'The Power Rebuild loses its +5 Critical Injury bonus damage.';

const ATTACHMENT_MODS: Attachment[] = [
    mod('16', {
        id: 'advanced-smartlink', name: 'Advanced Smartlink', cost: 2500, price: 'Luxury', fits: SMARTLINKS,
        text: 'A Critical Failure (1) on the attack rolls no implosion d10; the failure’s other effects still happen.',
    }),
    mod('16', {
        id: 'chipware-link', name: 'Chipware Link', cost: 1000, price: 'Very Expensive', fits: SMARTLINKS,
        text: `One [Chipware Socket](/compendium/cyberware/chipware-socket) for Memory Chips and ${link('cyberware', 'skill-chip', 'Skill Chips')} only. While connected to the link you get the chip’s benefits, with no Humanity Loss and none of your own chipware slots used.`,
    }),
    mod('16', {
        id: 'critochet', name: 'Critochet', cost: 500, price: 'Expensive', fits: 'Power Rebuild',
        text: 'A Power Rebuild ricochet (Mission Kit p. 31) that causes a random Critical Injury (not a Leg Aimed Shot): roll twice and pick.',
    }),
    mod('16', {
        id: 'custom-fitted-magrails', name: 'Custom-Fitted Magrails', cost: 250, price: 'Expensive', fits: 'A Magrail Kit on an Exotic ranged weapon',
        text: `The ${c77('magrail-kit', 'Magrail Kit')}’s slots take any attachment, not just single-slot ones. Not for a Magrail Kit on a Non-Exotic weapon.`,
    }),
    mod('17', {
        id: 'c-thru', name: 'C-Thru', cost: 1500, price: 'Very Expensive', fits: 'Tech Rebuild',
        text: 'Charged, the Tech Rebuild fires through **Thick** cover. It doesn’t let you see through it: you need some other way to see the target.',
    }),
    mod('17', {
        id: 'gambiteer', name: 'Gambiteer', cost: 500, price: 'Expensive', fits: 'Smart Rebuild',
        text: '[Improved Smart Ammunition](/compendium/ammo/improved-smart-ammunition) it fires rerolls at **+10** instead of +14, but also counts as Armor-Piercing (ablates 2).',
    }),
    mod('17', {
        id: 'low-latency', name: 'Low Latency', cost: 1000, price: 'Very Expensive', fits: SMARTLINKS,
        text: `The attachment no longer gives +1 to attacks. Instead, wielded or drawn in the first Round of combat, your Initiative is **+2**; the bonus ${INITIATIVE}`,
    }),
    mod('17', {
        id: 'mini-mag', name: 'Mini-Mag', cost: 500, price: 'Expensive', fits: 'Extended Magazine',
        text: 'The [Extended Magazine](/compendium/attachments/extended-magazine) no longer stops the weapon being concealed.',
    }),
    mod('17', {
        id: 'multi-ammo-selector', name: 'Multi-Ammo Selector', cost: 500, price: 'Expensive', fits: 'Belt Box or Drum Magazine; pistols that can’t take capacity attachments',
        text: 'The magazine holds up to **3** ammunition types the weapon can fire; choose which each shot. On a magazine that already takes several types, it adds to the limit. Modes that fire several rounds need them all of one type.',
    }),
    mod('17', {
        id: 'panorama', name: 'Panorama', cost: 500, price: 'Expensive', fits: 'Smart Rebuild',
        text: 'The Smart Rebuild no longer gives +1 to attacks. Instead, Improved Smart Ammunition it fires rerolls a miss by **7** or less, not 5.',
    }),
    mod('17', {
        id: 'pyro', name: 'Pyro', cost: 500, price: 'Expensive', fits: 'Power Rebuild',
        text: `${NO_PLUS_FIVE} Instead, a random Critical Injury it causes (not a Leg Aimed Shot) also sets the target **Mildly on Fire**, or one tier hotter if the attack already would (Mild → Strong → Deadly).`,
    }),
    mod('17', {
        id: 'solenoid-mechanism', name: 'Solenoid Mechanism', cost: 1000, price: 'Very Expensive', fits: SMARTLINKS,
        text: 'An Aimed Shot, or a non-Aimed attack with Take Extra Time, from a non-explosive ranged weapon at a target past 200 m: every round fired counts as [High Precision Ammunition](/compendium/ammo/high-precision-ammunition). Its usual requirements still apply; doesn’t stack with the real thing. Not with Binary Trigger or Match Trigger.',
    }),
    mod('17', {
        id: 'spinetickler', name: 'Spinetickler', cost: 1000, price: 'Very Expensive', fits: 'Tech Rebuild',
        text: 'A charged ranged attack that causes a random Critical Injury (not a Leg Aimed Shot): no Bonus Damage (the injury still applies), but the target suffers EMP Ammunition’s effect (Core p. 345); the attack’s damage is normal. If it would already (Improved EMP Ammunition, a Microwaver), the target’s Cybertech Check is at **−4**.',
    }),
    mod('17', {
        id: 'swiss-cheese', name: 'Swiss Cheese', cost: 1000, price: 'Very Expensive', fits: 'Power Rebuild',
        text: `${NO_PLUS_FIVE} Instead, an attack that ablates armour and causes a random Critical Injury (not a Leg Aimed Shot) ablates **1 more SP**; stacks with anything else that adds ablation.`,
    }),
    mod('17–18', {
        id: 'twin-linked', name: 'Twin-Linked', cost: 500, price: 'Expensive', fits: SMARTLINKS,
        text: 'Wielding two or more Twin-Linked weapons, fire them all at one target as a **Linked Attack**: same firing mode, all explosive or all not. Use the highest DV among them and your lowest Skill among them; each spends its usual ammunition. On a hit, roll the best weapon’s damage and add **+1** for each d6 the others would roll (Autofire: the highest Autofire rating is best). Heavy Pistol and Assault Rifle at 12 m: DV16, 5d6+3.',
    }),
];

const BLADESMITH = 'A Bladesmith mod.';

const WEAPON_MODS: Attachment[] = [
    mod('18', {
        id: 'airstrike', name: 'Airstrike', cost: 250, price: 'Expensive', fits: 'Melee weapons',
        text: 'After a jump of more than 6 m in combat, its next attack before your next Turn does **+1d6**; if that causes a Critical Injury, the target makes `DV13 Athletics` or falls Prone.',
    }),
    mod('18', {
        id: 'bladesmith-barbed', name: 'Bladesmith (Barbed)', cost: 100, price: 'Premium', fits: 'Melee weapons',
        text: `${BLADESMITH} Every attack also has the effect of [Burrowing Ammunition](/compendium/ammo/burrowing-ammunition).`,
    }),
    mod('18', {
        id: 'bladesmith-guided', name: 'Bladesmith (Guided)', cost: 500, price: 'Expensive', fits: 'Melee weapons',
        text: `${BLADESMITH} Every attack also has the effect of [Smart Ammunition](/compendium/ammo/smart-ammunition).`,
    }),
    mod('18', {
        id: 'bladesmith-serrated', name: 'Bladesmith (Serrated)', cost: 250, price: 'Expensive', fits: 'Melee weapons',
        text: `${BLADESMITH} Every attack also has the effect of [Hollow Point Ammunition](/compendium/ammo/serrated-arrow-hollow-point-ammunition).`,
    }),
    mod('18', {
        id: 'bladesmith-sharpened', name: 'Bladesmith (Sharpened)', cost: 500, price: 'Expensive', fits: 'Melee weapons',
        text: `${BLADESMITH} The first time each Round it ablates armour, it ablates **1 more SP**.`,
    }),
    mod('18', {
        id: 'bladesmith-volatile', name: 'Bladesmith (Volatile)', cost: 500, price: 'Expensive', fits: 'Melee weapons',
        text: `${BLADESMITH} Every attack also has the effect of [Incendiary Ammunition](/compendium/ammo/incendiary-ammunition).`,
    }),
    mod('18', {
        id: 'bleedout', name: 'Bleedout', cost: 1000, price: 'Very Expensive', fits: 'Melee weapons',
        text: 'Critical Injuries it causes do **+5** Bonus Damage.',
    }),
    mod('18', {
        id: 'boomerang', name: 'Boomerang', cost: 500, price: 'Expensive', fits: 'Melee weapons that can be thrown',
        text: 'Thrown, with an active [Targeting Scope](/compendium/cyberware/targeting-scope), it flies back to you at the start of your next Turn wherever you are.',
    }),
    mod('18', {
        id: 'covert-build', name: 'Covert Build', cost: 1000, price: 'Very Expensive', fits: 'Any weapon',
        text: `Undetectable by any security scanner or similar system. A non-explosive ranged weapon that isn’t a bow or crossbow also gets a built-in ${c77('improved-silencer', 'Improved Silencer')} that takes no slot.`,
    }),
    mod('18', {
        id: 'cyclone', name: 'Cyclone', cost: 1000, price: 'Very Expensive', fits: 'ROF 2 melee weapons',
        text: 'If you’ve moved more than 8 m since the start of your last Turn and have now damaged one target twice since the start of this Turn, it takes **3 Bonus Damage** straight to HP.',
    }),
    mod('18', {
        id: 'deflection', name: 'Deflection', cost: 1000, price: 'Very Expensive', fits: 'Melee weapons',
        text: `Once per Round at the start of your Turn, enter **Blocking Stance** with no Action if you have active Speedware, Berserk or Timewarp’s Primary Effect; have no REF, DEX or MOVE penalty; and aren’t Prone, grappled or in a vehicle. In it: weapon in two hands, no Aimed Shots, and until your next Turn **−2** REF, DEX and MOVE and an active ${link('armor', 'bulletproof-shield', 'Bulletproof Shield')} of 5 HP (Poor weapon), 10 (Standard) or 15 (Excellent, or an Initiative bonus totalling +4 or more), back to full each time you enter. If it’s destroyed you leave the stance and the weapon drops a quality tier (Poor becomes non-functional); restoring it takes 10 minutes and \`DV13 Weaponstech\`.`,
    }),
    mod('18', {
        id: 'elegant-speed', name: 'Elegant Speed', cost: 750, price: 'Expensive', fits: 'Melee weapons, bows and crossbows',
        text: `Using Speedware and spending at least 1 LUCK on a non-thrown attack with it: a further **+1** to the attack.`,
    }),
    mod('18', {
        id: 'equalizer', name: 'Equalizer', cost: 1000, price: 'Very Expensive', fits: 'Non-explosive ranged weapons',
        text: 'If an attack’s damage doesn’t beat the target’s SP, roll **1d6** and add it; if that beats the SP, it damages and ablates as normal. The extra die doesn’t count for Critical Injuries.',
    }),
    mod('18', {
        id: 'fashionista', name: 'Fashionista', cost: 100, price: 'Premium', fits: 'Any weapon',
        text: 'Holds one Fashionware or Cyberlimb Coating option, bought separately; not Shift Tacts, Chemskin, Techhair or Hardened Shielding. Its perks work only while the weapon is worn or wielded openly.',
    }),
    mod('19', {
        id: 'glow-sights', name: 'Glow Sights', cost: 500, price: 'Expensive', fits: 'Bows, crossbows, pistols, SMGs and shotguns without a Smart Rebuild',
        text: `Single shots at targets **0–12 m** away with the weapon in two hands: **+1**. ${ONE_HAND} Doesn’t stack with the ${c77('short-scope', 'Short Scope')}.`,
    }),
    mod('19', {
        id: 'haemocide', name: 'Haemocide', cost: 750, price: 'Expensive', fits: 'Melee weapons',
        text: 'Every attack has the effect of [Explosive Ammunition](/compendium/ammo/explosive-ammunition), its **−2** to attacks and no Aimed Shots included.',
    }),
    mod('19', {
        id: 'integrated-smartlink', name: 'Integrated Smartlink', cost: 1000, price: 'Very Expensive', fits: 'Ranged weapons without a Smart Rebuild or Smartgun Link',
        text: 'Adds a [Smartgun Link](/compendium/attachments/smartgun-link) that takes no slot and counts as an attachment of its own for Tech Upgrades and other mods. No second Smartgun Link; the weapon won’t fire unless connected by Interface Plug or Subdermal Grip.',
    }),
    mod('19', {
        id: 'javelin', name: 'Javelin', cost: 100, price: 'Premium', fits: 'Light and Medium Melee Weapons that can be thrown',
        text: 'Thrown, it **halves** the target’s SP and can be thrown as half of a ROF 2 attack.',
    }),
    mod('19', {
        id: 'ko', name: 'K.O.', cost: 500, price: 'Expensive', fits: 'Melee weapons',
        text: 'Damage to the Head: the victim makes `DV13 Athletics` or falls Prone. Already Prone: `DV13 Endurance` or Unconscious for 30 seconds (10 Rounds), until damaged, or until someone adjacent spends an Action to wake them. Its BODY requirement rises by 1.',
        aka: ['KO'],
    }),
    mod('19', {
        id: 'kinetic-absorption', name: 'Kinetic Absorption', cost: 1000, price: 'Very Expensive', fits: 'Weapons with any BODY requirement',
        text: 'BODY requirements to wield or use it and its functions drop by **3** (min 1). Can’t be Tech Upgraded for more.',
    }),
    mod('19', {
        id: 'kinetic-recycler', name: 'Kinetic Recycler', cost: 1000, price: 'Very Expensive', fits: 'ROF 1 ranged weapons doing under 5d6',
        text: 'The weapon becomes Exotic and its capacity is halved (round up) after other attachments and mods. If it was fired last Round, it’s **ROF 2**.',
    }),
    mod('19', {
        id: 'kneel', name: 'Kneel!', cost: 2500, price: 'Very Expensive', fits: 'Shotguns',
        text: 'A Broken Leg from an Aimed Shot to a leg does **+5** Bonus Damage (stacks with other sources). If that leg was already broken, it’s a Dismembered Leg instead.',
    }),
    mod('19', {
        id: 'menacing', name: 'Menacing', cost: 500, price: 'Expensive', fits: 'Any weapon',
        text: 'Threatening with it in a Facedown or Interrogation: **+1** Complementary Bonus. Doesn’t stack with another weapon’s like bonus.',
    }),
    mod('19', {
        id: 'modular-rails', name: 'Modular Rails', cost: 1000, price: 'Very Expensive', fits: 'Ranged weapons',
        text: '**+2 slots**. The weapon can’t go in cyberware or Battlegloves and the like, but can be mounted on a vehicle. Can’t be Tech Upgraded for more slots.',
    }),
    mod('19', {
        id: 'oppressor', name: 'Oppressor', cost: 500, price: 'Expensive', fits: 'Ranged weapons with Suppressive Fire',
        text: 'Concentration Checks to resist its Suppressive Fire are at **−2**. It can’t be silenced or suppressed by any means.',
    }),
    mod('19', {
        id: 'pax', name: 'Pax', cost: 100, price: 'Premium', fits: 'Non-explosive ranged weapons',
        text: `Needs a [Smartgun Link](/compendium/attachments/smartgun-link) or [Smart Rebuild](/compendium/attachments/smart-rebuild), connected. You can make one attack’s rounds count as [Rubber Ammunition](/compendium/ammo/rubber-ammunition); that drains its single-shot battery (recharged in an hour; spares 50eb, loaded as an Action).`,
    }),
    mod('20', {
        id: 'race-build', name: 'Race Build', cost: 2000, price: 'Very Expensive', fits: 'Ranged weapons',
        text: `Already wielded or drawn in the first Round of combat: your Initiative is **+2**, or **+3** on an Excellent weapon, which then loses Excellent’s +1 to attacks. The bonus ${INITIATIVE} A Popup weapon counts as wielded only while popped up.`,
    }),
    mod('20', {
        id: 'rapid-fire', name: 'Rapid Fire', cost: 5000, price: 'Luxury', fits: 'Non-explosive weapons',
        text: '**ROF +1** (max 2); a weapon already ROF 2 can make Aimed Shots and use alternate fire modes at ROF 2. All its attacks are at **−2** and its BODY requirements rise by 3.',
    }),
    mod('20', {
        id: 'recoil-padding', name: 'Recoil Padding', cost: 1000, price: 'Very Expensive', fits: 'Assault rifles and sniper rifles without Autofire',
        text: 'Fired last Round: sacrifice your Move Action at the start of your Turn for **+1** to attacks with it until your next Turn.',
    }),
    mod('20', {
        id: 'reliable', name: 'Reliable', cost: 100, price: 'Premium', fits: 'Weapons that can jam (Poor weapons…)',
        text: 'Using it while jammed: a 50% chance it works as normal; either way the jam clears (on a miss your Action is spent).',
    }),
    mod('20', {
        id: 'reweighted', name: 'Reweighted', cost: 1000, price: 'Very Expensive', fits: 'Two-handed weapons',
        text: 'Wieldable **one-handed**, but it can’t be concealed, be a Popup Weapon or go in a vehicle heavy weapon mount; no Tech Upgrade removes that.',
    }),
    mod('20', {
        id: 'shuffler', name: 'Shuffler', cost: 500, price: 'Expensive', fits: 'Ranged weapons that can reload with a Move Action',
        text: 'Reloading with your Move Action costs only **half your MOVE** (sacrificed before you spend any); a normal reload takes 1 more Action.',
    }),
    mod('20', {
        id: 'slice-em-up', name: 'Slice ’Em Up', cost: 500, price: 'Expensive', fits: 'Bladed melee weapons',
        text: 'Critical Injuries it causes: roll twice on the table and pick.',
        aka: ["Slice 'Em Up"],
    }),
    mod('20', {
        id: 'solvent', name: 'Solvent', cost: 2500, price: 'Very Expensive', fits: 'Excellent non-explosive ranged weapons',
        text: 'Every hit also lands an Acid Paintball: no damage, marks the target with paint, and lowers the SP of the armour where it hit by **1** even if the attack didn’t beat it.',
    }),
    mod('20', {
        id: 'sterile-surface', name: 'Sterile Surface', cost: 250, price: 'Expensive', fits: 'Light Melee Weapons',
        text: `An Action coats it with a Street Drug (a Medtech can use Pharmaceuticals). It lasts 30 minutes or until its next attack; if that gets damage past armour it delivers the dose as an ${link('gear', 'airhypo', 'Airhypo')}, otherwise the dose isn’t used.`,
    }),
    mod('20', {
        id: 'superior-autosear', name: 'Superior Autosear', cost: 500, price: 'Expensive', fits: 'Weapons whose Autofire uses 20 or more rounds',
        text: 'Autofire uses **10 rounds**; one that used more than 20 uses half instead (round up).',
    }),
    mod('20–21', {
        id: 'upsized-power', name: 'Upsized Power', fits: 'Non-explosive weapons that deal damage',
        unit: '1× the base weapon’s cost (min 1,000eb), one price category higher (min Very Expensive)',
        text: '**+1d6** damage and Autofire rating **+1**; special modes like Shotgun Shells too. Can’t be concealed, silenced or suppressed; no Tech Upgrade removes that. **BODY**: an existing requirement (to wield, not to jam, not to hurt yourself firing…) rises by half (round up) the damage dice it now rolls and keeps on a non-Aimed single shot (6d6 with BODY 11 becomes BODY 14). With none, it gains a minimum to wield: 2 × those dice, +2 if one-handed or a bow, +1 if ROF 2+, +2 if it fires only Autofire or had Autofire (5)+; being Mounted meets it. A one-hander can be made two-handed when fitted. Autofire-only weapons use their base type’s damage (machine guns: assault rifle) and still can’t fire single shots. A Heavy Pistol at 4d6: 8 + 2 + 1 = BODY 11 (9 if made two-handed).',
    }),
    mod('21', {
        id: 'zero-g', name: 'Zero-G', cost: 50, price: 'Costly', fits: 'Light, Medium and Heavy Melee Weapons that can be thrown',
        text: 'Can be thrown up to **50 m**, or 100 m with BODY 12.',
    }),
];

// Weapon Conversion Kits (p. 21)
const KIT = `A Weapon Conversion Kit: the weapon fires on the new ${RANGES} and can take the attachments of that table’s weapon category, if it meets their other requirements. It becomes two-handed and not concealable. Damage, Autofire rating, capacity and Capacity Chart row are unchanged unless noted. No Range Table Modification can be fitted, removed or swapped while it’s in.`;
const SHOULDER = 'Fires with **Shoulder Arms**.';
const kit = (id: string, name: string, cost: number, price: PriceCategory, fits: string, more: string): Attachment =>
    mod('21', { id, name, cost, price, fits, text: `${KIT} ${more}`, aka: [name.replace(' Kit', ' Conversion Kit')] });

const CONVERSION_KITS: Attachment[] = [
    kit('assault-kit', 'Assault Kit', 500, 'Expensive', 'Sniper rifles', 'Scout Rifle → Battle Rifle; Sniper Rifle → Assault Rifle; Anti-Materiel Rifle → Marksman Rifle.'),
    kit('dmr-kit', 'DMR Kit', 750, 'Expensive', 'Very Heavy Pistols and assault rifles', `${SHOULDER} Pistol (any)/Carbine → Scout Rifle; Assault Rifle/Battle Rifle → Sniper Rifle; Marksman Rifle → Anti-Materiel Rifle.`),
    kit('carbine-kit', 'Carbine Kit', 600, 'Expensive', 'Very Heavy Pistols and SMGs (all)', 'Pistol (any)/Subcompact SMG → Carbine; SMG → Assault Rifle.'),
    kit('payload-kit', 'Payload Kit', 1000, 'Very Expensive', 'Grenade and rocket launchers', '**−1d6** damage and its explosives blast only 6 × 6 m (3 × 3 squares). It can take a Silencer, which silences only the launch. Grenade Launcher → Scout Rifle; Rocket Launcher → Sniper Rifle; Missile Launcher → Anti-Materiel Rifle.'),
    kit('pdw-kit', 'PDW Kit', 600, 'Expensive', 'Pistols (all)', 'Snubnose Pistol → Subcompact SMG; Pistol → SMG; Long Barrel Pistol → Carbine.'),
    kit('ramjet-kit', 'Ramjet Kit', 1000, 'Very Expensive', 'Bows and crossbows', 'Shortbow → Long Barrel Shotgun; Bow → Assault Rifle; Longbow → Scout Rifle.'),
    kit('rifle-kit', 'Rifle Kit', 750, 'Very Expensive', 'Very Heavy Pistols and SMGs (all)', `${SHOULDER} Snubnose Pistol/Pistol/Subcompact SMG → Assault Rifle; Long Barrel Pistol/SMG → Battle Rifle.`),
    kit('sbr-kit', 'SBR Kit', 1000, 'Very Expensive', 'Assault and sniper rifles', '**−1d6** single-shot damage (min 4d6) and Autofire rating −1 (min 3). Carbine → Snubnose Pistol; Assault Rifle → Subcompact SMG; Battle Rifle → SMG; Marksman/Scout Rifle → Long Barrel Pistol; Sniper/Anti-Materiel Rifle → Carbine.'),
];

// Invented Weapon Upgrades (pp. 21–22): cost is the Invented Tech Upgrades DLC's Cost #2; the Tech also pays Cost #1,
// the upgraded item's cost.
const invented = (page: string, id: string, name: string, dv: number, cost: number, fits: string, text: string): Attachment =>
    att(page, {
        id, name, category: 'Invented upgrade', cost, unit: '+ the upgraded item’s cost', slots: 0, fits,
        text: `Invented Tech Upgrade (\`DV${dv}\`; materials: the item’s cost + ${cost.toLocaleString('en-GB')}eb). ${text}`,
    });

const INVENTED: Attachment[] = [
    invented('21', 'mod-nexus', 'Mod Nexus', 24, 1000, 'A weapon', 'The weapon can take a **second** Weapon Mod (2 in all, if none came fitted); not the same mod twice.'),
    invented('21', 'rebuild-reduction', 'Rebuild Reduction', 24, 1000, 'A Rebuild attachment', 'The Rebuild takes **1 slot fewer** (Tech and Smart 1, Power 0), but can never again be removed from the weapon.'),
    invented('22', 'sawn-off', 'Sawn Off', 21, 500, 'A non-concealable, non-explosive two-handed ranged weapon, not a bow', 'The weapon becomes **concealable**, but attacks with it are at **−2** (**−4** past 50 m) and its BODY requirements rise by 3. Attachments that stop concealment (Extended Magazine, Foregrip…) still do; mods that do (Conversion Kits, Upsized Power…) are overridden.'),
    invented('22', 'steadied-scope', 'Steadied Scope', 21, 500, 'A scope that gives a bonus to single-shot attacks', 'The scope’s bonus also applies to Autofire, under the same conditions (a Sniping Scope still needs a target past 51 m).'),
    invented('22', 'weapon-tuning', 'Weapon Tuning', 24, 1000, 'A ranged weapon that deals damage', 'Permanent. Pick A or B for each of the four: **Accuracy** −3 damage, or −1 to attacks; **Ergonomics** +1 slot, or +1 to attacks; **Power** +3 damage, or +1 SP ablated; **Weight** 1 more Action to reload, or −1 REF, DEX and MOVE while wielded. Damage is the total after any multiplier, before armour. An Excellent assault rifle tuned B/A/A/A: no net attack bonus, 4 slots, 5d6+3 (Autofire 2d6×N+3), 2 Actions to reload.'),
];

// ---------------------------------------------------------------------------------------------------------------
// Thronglin' Iron (pp. 22–24): the book's example builds, as weapons. Not for sale unless the GM says so.
// ---------------------------------------------------------------------------------------------------------------

const BUILD = 'An example build from Thronglin’ Iron, not for sale unless the GM allows; the cost is its parts.';
type B = Omit<Weapon, 'kind' | 'category' | 'sources' | 'id'> & { id: string; page: string };
const build = ({ page, id, ...e }: B): Weapon => ({ kind: 'weapons', ...e, id: `${id}-c77`, category: e.type, sources: src(page) });

const BUILDS: Weapon[] = [
    build({
        page: '22', id: 'craigs-zweihander', name: 'Craig’s Zweihander', type: 'Very Heavy Melee Weapon', skill: 'Melee Weapon', dmg: '5d6, drop lowest', rof: 1, hands: 2, concealable: false,
        cost: 1350, price: 'Very Expensive',
        text: `${BUILD} A Kanabo (750eb) with a ${c77('long-handle', 'Long Handle')} and ${c77('bladesmith-sharpened', 'Bladesmith (Sharpened)')}. Melee attacks reach 4 m; the first time each Round it ablates armour it ablates 1 more SP. BODY 9+ to wield; can’t be a Popup Weapon.`,
        aka: ["Craig's Zweihander"],
    }),
    build({
        page: '23', id: 'everests-six-sniper', name: 'Everest’s Six-Sniper', type: 'Very Heavy Pistol', skill: 'Shoulder Arms', dmg: '4d6', rof: 1, mag: 6, hands: 2, concealable: false, quality: 'Excellent', slots: 0, ammo: 'Very Heavy Pistol',
        cost: 5500, price: 'Luxury', tags: ['Excellent'],
        text: `${BUILD} A Malorian Arms Overture (2,500eb) with a +1 slot Tech Upgrade, Grapple Gun Underbarrel, ${c77('headtoll', 'Headtoll')}, Pistol Long Barrel, Power Rebuild, ${c77('sling', 'Sling')}, Sniping Scope and a ${c77('dmr-kit', 'DMR Kit')}. Fires with Shoulder Arms on the **Scout Rifle** table and takes what a Non-Exotic sniper rifle takes, except Range Table Modifications and capacity attachments. Aimed Shots do **+2d6** (6d6). Damage dice that roll 1 are rerolled until higher.`,
        aka: ["Everest's Six-Sniper"],
    }),
    build({
        page: '23', id: 'scratchs-ultimatum', name: 'Scratch’s Ultimatum', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '7d6, drop lowest', rof: 1, mag: 20, hands: 2, concealable: false, quality: 'Excellent', ammo: 'Rifle',
        cost: 6500, price: 'Luxury', tags: ['Excellent'],
        text: `${BUILD} A Tsunami Arms Kyubi (1,500eb) with a ${c77('magrail-kit', 'Magrail Kit')} (holding a ${c77('headtoll', 'Headtoll')}), Power Rebuild, Smartgun Link, ${c77('variable-scope-mount', 'Variable Scope Mount')} (Long and Short Scopes) and ${c77('upsized-power', 'Upsized Power')}. Fires on the **Marksman Rifle** table. Open: 1 single-slot Magrail slot and 1 scope slot. Aimed Shots do **+1d6** (8d6, drop lowest). BODY 12+ to wield unless Mounted.`,
        aka: ["Scratch's Ultimatum"],
    }),
    build({
        page: '23', id: 'slick-sammys-smg', name: 'Slick Sammy’s SMG', type: 'Heavy SMG', skill: 'Handgun', dmg: '4d6, drop lowest', rof: 1, mag: 34, hands: 1, concealable: false, quality: 'Excellent', slots: 0,
        cost: 3850, price: 'Luxury', tags: ['Excellent'],
        text: `${BUILD} A Constitutional Arms M2076 Eagle (2,500eb) with an ${c77('auto-compensator', 'Auto-Compensator')}, Magrail Kit (${c77('efficient-autosear', 'Efficient Autosear')} and ${c77('foregrip', 'Foregrip')}), Power Rebuild, Short Scope, Smartgun Link and SMG Cyclic Internals (SMG 4). Fires on the **Subcompact SMG** table; Autofire (SMG 4) and Suppressive Fire using 6 rounds, **+1** to Autofire, and beating the DV by 1 still multiplies by 2. A single shot fires a 2-round burst. In two hands: **+1** Complementary Bonus to Autofire and Aimed Shots, and **+1** to single shots within 12 m.`,
        aka: ["Slick Sammy's SMG"],
    }),
    build({
        page: '23–24', id: 'tedsons-rifle', name: 'Tedson’s Rifle', type: 'Assault Rifle', skill: 'Shoulder Arms', dmg: '5d6', rof: 1, mag: 40, hands: 2, concealable: true, quality: 'Excellent', slots: 0, ammo: 'Rifle',
        cost: 10700, price: 'Super Luxury', tags: ['Excellent'],
        text: `${BUILD} A Militech M251s Ajax (1,000eb) with ${c77('sawn-off', 'Sawn Off')}, ${c77('biometric-lock', 'Biometric Lock')}, ${c77('burst-mod-internals-selective', 'Burst Mod Internals (Selective)')}, Cheek Rest, Constant Recoil System, Flared Magwell (Extended Magazine with ${c77('mini-mag', 'Mini-Mag')}), Magrail Kit (Efficient Autosear and Short Scope), Match Trigger, Power Rebuild (with ${c77('swiss-cheese', 'Swiss Cheese')}), Sling, Stock Pocket, ${c77('telescopic-barrel-handle', 'Telescopic Barrel')} (Carbine and Battle Barrels) and ${c77('fashionista', 'Fashionista')} (Superchrome Coating). Fires on the **Carbine** or **Battle Rifle** table (1 minute to switch); Autofire (Machine Gun 4) and Suppressive Fire using 6 rounds; Burst Fire. Concealable under suitable clothing, but attacks are at **−2** (−4 past 50 m). +2 Wardrobe & Style worn openly. Taking Extra Time takes 2 Actions; dodging its Aimed Shots and Held Action attacks is at −1.`,
        aka: ["Tedson's Rifle"],
    }),
];

export const C77_ATTACHMENTS: Entry[] = [
    ...CAPACITY_RELOADING,
    ...BARRELS_MUZZLES,
    ...GRIPS_CONTROLS,
    ...INTERNALS,
    ...RAILS_MOUNTS,
    ...GUN_SHIELDS,
    ...SCOPES_SIGHTS,
    ...STABILIZERS_STOCKS,
    ...TRIGGERS,
    ...UNDERBARREL,
    NET_SLUG,
    ...MISC,
    ...ATTACHMENT_MODS,
    ...WEAPON_MODS,
    ...CONVERSION_KITS,
    ...INVENTED,
    ...BUILDS,
];
