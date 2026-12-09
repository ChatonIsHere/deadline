// A runner's Humanity: what it is now, kept between 0 and their maximum (EMP × 10, less what
// cyberware took). Players roll (or Quinn rolls for them, with Roll with Quinn on), and it records what they got.

/** The most a maximum can be set to. */
export const MAX_HUMANITY = 200;

/** Humanity after a change, kept between 0 and the maximum. */
export const applyHumanity = (current: number, max: number, change: number) => Math.max(0, Math.min(max, current + change));

/** EMP as Humanity sets it: a tenth, rounded down (Core Rulebook p. 108). */
export const empFromHumanity = (humanity: number) => Math.floor(humanity / 10);

/** The most a crew Morale Boost's roll can come to: "1d6/2" is 3, "1d6" and "best of 2d6" are 6. */
export const restoreMax = (dice: string) => (dice === '1d6/2' ? 3 : 6);

/** What each piece of cyberware takes off maximum Humanity (Core Rulebook p. 108), and the most pieces counted. */
export const CYBERWARE_MAX_LOSS = 2;
export const MAX_CYBERWARE = 60;
export const MAX_HUMANITY_LOSS = 60;

/** What each piece of borgware takes off maximum Humanity: twice cyberware's. */
export const BORGWARE_MAX_LOSS = 4;

/** What one piece takes off the maximum: 2, or 4 for borgware. */
export const pieceLoss = (borg: boolean) => (borg ? BORGWARE_MAX_LOSS : CYBERWARE_MAX_LOSS);

/** What the chrome takes off the maximum: as set by hand (`manual`), or counted, 2 a piece of cyberware and 4 of borgware. */
export const chromeLoss = (cyberware: number, borgware = 0, manual: number | null = null) => manual ?? cyberware * CYBERWARE_MAX_LOSS + borgware * BORGWARE_MAX_LOSS;

/** What original Humanity is left after the chrome: below 0 is more chrome than they have Humanity for. */
export const chromeRoom = (base: number, cyberware: number, borgware = 0, manual: number | null = null) => base - chromeLoss(cyberware, borgware, manual);

/** Maximum Humanity: their original Humanity less what the chrome takes, never below 0. */
export const humanityMaxFrom = (base: number, cyberware: number, borgware = 0, manual: number | null = null) => Math.max(0, chromeRoom(base, cyberware, borgware, manual));

/** A hand-set loss after a piece goes in (+1) or comes out (−1): moved by that piece's 2 or 4, never below 0. Counted (null) stays counted. */
export const shiftLoss = (manual: number | null, borg: boolean, by: 1 | -1) => (manual === null ? null : Math.max(0, manual + by * pieceLoss(borg)));
