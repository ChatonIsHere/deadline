// Improvement Points. The board never rolls or decides: players spend what they've got, and the
// costs here only fill in the box (Core Rulebook, Improvement Points). House rule: a skill or
// rank can be bought straight up to any level for that level's cost alone, whatever it is now,
// so rank 10 costs 600 from rank 4 or rank 9.

/** The most a runner's IP can be set to */
export const MAX_IP = 100_000;

/** What raising a skill to `level` costs, from any level below: 20 × the new level, double for a ×2 skill. */
export const skillCost = (level: number, double: boolean) => 20 * level * (double ? 2 : 1);

/** What raising a role's rank to `rank` costs, from any rank below: 60 × the new rank. */
export const roleCost = (rank: number) => 60 * rank;
