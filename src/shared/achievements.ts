import { z } from 'zod';
import type { RunnerCard } from './schemas';

// Crew Achievements and Mystery Boxes (Interface RED vol. 4 pp. 23–30, optional, in play here).
// The crew earns each one once, the first time one of its runners meets it. Each is credited to the
// runner (or runners) who did it, and gives one Mystery Box: 1d10 for the box, then 1d6 for what's
// inside. The book also lets the crew spend one on a d10 reroll instead.

export interface Achievement {
    key: string;
    name: string;
    /** What it takes, as the book has it */
    requirement: string;
    /** The board spots it on its own: how, for the ? */
    auto?: string;
}

export const ACHIEVEMENTS: Achievement[] = [
    { key: '15-minutes-of-fame', name: '15 Minutes of Fame', requirement: 'Reach Reputation 7.', auto: "a runner's Reputation on the board is 7 or more." },
    { key: 'bad-day', name: 'Bad Day', requirement: 'Survive a fight with 3 or more Critical Injuries across the crew, and everyone lives.' },
    { key: 'chamber-36', name: 'Chamber 36', requirement: 'Beat an enemy with a Martial Arts Base of 18 or more one-on-one, using only Brawling, Evasion, Melee Weapon and Martial Arts.' },
    { key: 'chippin-in', name: "Chippin' In", requirement: "A character's first cyberware, with its Humanity Loss.", auto: 'a runner in the crew has cyberware or borgware counted on their Humanity card.' },
    { key: 'clotheshorse', name: 'Clotheshorse', requirement: 'Own a piece from every one of the core fashion styles.', auto: "one runner's inventory has a piece named for each of Core's ten styles." },
    { key: 'dirty-duck', name: 'Dirty Duck', requirement: 'Bathe in a tub holding 100,000eb or more in cash.' },
    { key: 'double-kill', name: 'Double Kill', requirement: 'Kill more than one enemy with one explosive.' },
    { key: 'flatlined', name: 'Flatlined', requirement: 'Hold a funeral for a dead PC.' },
    { key: 'gamer', name: 'Gamer', requirement: 'Clear an Elflines Online dungeon with no elf dying.' },
    { key: 'going-dark', name: 'Going Dark', requirement: 'Finish a Typical or Dangerous job without a single Round of combat.', auto: 'a runner in the crew finished a gig posted or debriefed as Typical or Dangerous, with no combat ticked at the debrief.' },
    { key: 'ground-zero', name: 'Ground Zero', requirement: 'Stand in the ruins of Arasaka Towers.' },
    { key: 'the-happiest-place', name: 'The Happiest Place', requirement: 'Ride the Playland by the Sea roller coaster and survive.' },
    { key: 'high-life', name: 'High Life', requirement: 'Every member buys a Fresh Food Lifestyle in the same month.', auto: 'every active runner in the crew lives High class or Upper crust (Fresh Food or better).' },
    { key: 'inner-peace', name: 'Inner Peace', requirement: 'Recover 14 or more Humanity through therapy.', auto: "a runner's Humanity gains recorded as therapy come to 14 or more." },
    { key: 'input-output', name: 'Input/Output', requirement: 'Go on a date in Night City.' },
    { key: 'investment', name: 'Investment', requirement: 'Buy a Luxury or Super Luxury item at a Night or Midnight Market.' },
    { key: 'longshot', name: 'Longshot', requirement: 'A sniper rifle headshot kill at 800 m.' },
    { key: 'night-city-legend', name: 'Night City Legend', requirement: 'Skill Level 10, Role Ability Rank 10, or Reputation 10.', auto: 'a runner in the crew has a role at Rank 10, or Reputation 10 on the board.' },
    { key: 'one-is-the-loneliest-number', name: 'One is the Loneliest Number', requirement: 'End a fight on exactly 1 HP.' },
    { key: 'payday', name: 'Payday', requirement: 'Complete and get paid for a Dangerous job.', auto: 'a runner in the crew was paid for a gig posted or debriefed as Dangerous.' },
    { key: 'perfect-attendance', name: 'Perfect Attendance', requirement: 'Every player on time for three sessions running.' },
    { key: 'pub-crawl', name: 'Pub Crawl', requirement: 'Buy and drink a drink in a bar in every Night City district.' },
    { key: 'road-warrior', name: 'Road Warrior', requirement: 'Survive a mission in the Badlands.', auto: "a runner in the crew finished a gig whose location has \"Badlands\" in it, and is alive." },
    { key: 'self-improvement', name: 'Self-Improvement', requirement: 'Take or audit a course at Night City University.' },
    { key: 'strange-weather', name: 'Strange Weather', requirement: 'Survive an outdoor fight during Strange Weather (Blood Rain, Acid Rain, Sandstorm).' },
    { key: 'the-edge', name: 'The Edge', requirement: 'EMP 1 or less from cyberware, after character creation.', auto: "a runner's maximum Humanity is 19 or less." },
    { key: 'totaled', name: 'Totaled', requirement: 'Destroy a vehicle owned by the crew or their Nomad family.' },
    { key: 'trophy-hunter', name: 'Trophy Hunter', requirement: 'A signature item from the Bozos, Inquisitors, Maelstrom, Piranhas, Red Chrome Legion, Tyger Claws, NCPD, Trauma Team and Danger Gal.' },
    { key: 'vengeance', name: 'Vengeance', requirement: "Kill whoever was directly responsible for a PC's death." },
    { key: 'vip', name: 'VIP', requirement: 'Get invited to a Midnight Market.' },
];

export const achievementOf = (key: string) => ACHIEVEMENTS.find((a) => a.key === key);

/** The Mystery Boxes: 1d10 for the box, 1d6 for what's inside it (shared/compendium/gear.ts has them as entries too) */
export const MYSTERY_BOXES: [string, string[]][] = [
    ['Bound in rope', ['Rope ×2 (60 m each)', 'Virtuality Goggles', 'Grapple Gun', 'Vial of Poison', 'Urban Flash Jewelry', 'Cybermatrix Gang Jazzler']],
    ['Chipped paint', ['Teargas Grenade', 'GunMart Smart Special', 'Bicycle', 'Flare Gun and a Road Flare', 'Bulletproof Shield', 'Militech Crusher']],
    ['Dripping wet', ['Smash ×5', 'Airhypo loaded with Black Lace', 'Bodyweight AutoInjector', 'Everest VentureWare AirWell 50', 'Poison Grenade', 'TR-4 Detonator Fluid']],
    ['Freezing cold', ['Bohemian Mirrorshades', 'Street Viper Riding Suit', 'Two Sponsored Cybereyes', 'SkidRow Trench', 'Airhypo loaded with Prime Time', 'Laser Light Street Jacket']],
    ['Gift wrapped', ['Binoculars', 'Light Armorjack body armour', 'Excellent Quality Medium Pistol', 'Video Camera', 'NeuTongue', 'Reflex Co-Processor']],
    ['Lime green X', ['Boxed copy of Elflines Online', 'Two Disposable Cell Phones', 'Modular Finger Cyberhand', 'Leisurewear Jewelry', 'Agent', 'Smart Glasses']],
    ['Melted', ['Scavenged Armor body armour', 'Incendiary Grenade', 'Neo-Soviet Cyberarm', 'Stolbovoy ST-5 Assault Rifle', 'Everest VentureWare SurvivalMaster', 'Flamethrower']],
    ['Lipstick kiss', ['Light Melee Weapon', 'Mr. Studd Sexual Implant', 'Shuriken Tornado Grenade', 'Asia Pop Footwear', 'Two Businesswear Tops', 'White Hornet Tanto']],
    ['Reeking of oil', ['GunMart Bubba Buster', 'Overlord Handcannon', 'Nomad Leathers Footwear', 'Poor Quality Sniper Rifle', 'Sniping Scope', 'Smartgun Link']],
    ['Signs of repair', ['Utility Tomahawk', 'Holo Projector Palm', 'Techtool', 'Audio Recorder', 'Armor Piercing Grenade', 'Techscanner cyberware']],
];

/** "Gift wrapped: Video Camera", from the two rolls */
export const boxContents = (box: number, item: number) => ({ box: MYSTERY_BOXES[box - 1][0], item: MYSTERY_BOXES[box - 1][1][item - 1] });

/** An admin giving the crew an Achievement, credited to the runners in it who did it */
export const achievementGrantInput = z.object({
    key: z.string().refine((k) => !!achievementOf(k), 'Pick an achievement'),
    runnerIds: z.array(z.uuid()).min(1, 'Pick who did it').max(20),
    note: z.string().trim().max(300).default(''),
});
export type AchievementGrantInput = z.input<typeof achievementGrantInput>;

/** An admin changing who an Achievement is credited to, or its note */
export const achievementEditInput = achievementGrantInput.omit({ key: true });
export type AchievementEditInput = z.input<typeof achievementEditInput>;

/** Opening the Mystery Box, by one of the runners credited: the two rolls typed in, or none for Quinn to roll them */
export const mysteryBoxInput = z.object({
    runnerId: z.uuid(),
    box: z.number().int().min(1).max(10).nullable().default(null),
    item: z.number().int().min(1).max(6).nullable().default(null),
});
export type MysteryBoxInput = z.input<typeof mysteryBoxInput>;

/** Spending it on a reroll instead (the book's other use) */
export const rerollInput = z.object({ runnerId: z.uuid() });

export interface CrewAchievementView {
    id: string;
    key: string;
    name: string;
    requirement: string;
    /** Who it's credited to */
    runners: RunnerCard[];
    note: string;
    /** The board spotted it, rather than an admin giving it */
    auto: boolean;
    at: number;
    /** What it went on, once it's spent */
    spent: { how: 'box'; by: string; box: number; item: number; boxName: string; itemName: string; quinn: boolean; at: number } | { how: 'reroll'; by: string; at: number } | null;
}

export interface CrewAchievementsView {
    unlocked: CrewAchievementView[];
}
