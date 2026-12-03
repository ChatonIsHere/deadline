// Improvement Points. The board never rolls or decides: players spend what they've got, and the
// costs here only fill in the box (Core Rulebook, Improvement Points).

/** The most a runner's IP can be set to */
export const MAX_IP = 100_000;

/** What raising a skill to `level` costs: 20 × the new level, double for a ×2 skill. */
export const skillCost = (level: number, double: boolean) => 20 * level * (double ? 2 : 1);

/** What raising a role's rank to `rank` costs: 60 × the new rank. */
export const roleCost = (rank: number) => 60 * rank;
