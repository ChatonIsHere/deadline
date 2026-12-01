// A runner's Humanity: what it is now, kept between 0 and their maximum (EMP × 10, less what
// cyberware took). The board never rolls: players roll, and it records what they got.

/** The most a maximum can be set to. */
export const MAX_HUMANITY = 200;

/** Humanity after a change, kept between 0 and the maximum. */
export const applyHumanity = (current: number, max: number, change: number) => Math.max(0, Math.min(max, current + change));

/** EMP as Humanity sets it: a tenth, rounded down (Core Rulebook p. 108). */
export const empFromHumanity = (humanity: number) => Math.floor(humanity / 10);

/** The most a crew Morale Boost's roll can come to: "1d6/2" is 3, "1d6" and "best of 2d6" are 6. */
export const restoreMax = (dice: string) => (dice === '1d6/2' ? 3 : 6);
