/** Splitting cards into columns that end as close together as they can (client: BalancedColumns). */

/** Splits whose tallest column is within this many pixels of the best count as just as good, and the one that reads most in order wins. */
const TOLERANCE = 16;
/** More ways to split than this are too many to try: cards go greedily to the shortest column instead. */
const MAX_SPLITS = 20_000;

/**
 * Which column each card goes in: the split whose tallest column is shortest, keeping each
 * column in the cards' order. Among splits within TOLERANCE of that, the one that fills the
 * first column with the first cards (reading most like a book) wins. Heights are in pixels; a card 0 high takes no room.
 */
export function splitColumns(keys: string[], heights: number[], cols: number, gap: number): Record<string, number> {
    const n = keys.length;
    const size = heights.map((h) => (h > 0 ? h + gap : 0));
    const result: Record<string, number> = {};
    if (cols <= 1 || cols ** n > MAX_SPLITS) {
        // Greedy: each card to the shortest column so far
        const totals = Array.from({ length: Math.max(cols, 1) }, () => 0);
        keys.forEach((k, i) => {
            const c = totals.indexOf(Math.min(...totals));
            result[k] = c;
            totals[c] += size[i];
        });
        return result;
    }
    const pick = Array.from({ length: n }, () => 0);
    const totals = Array.from({ length: cols }, () => 0);
    // Tries splits in reading order (the first cards in the first column first), skipping any whose
    // tallest column already passes `limit`. `found` says what to do with a whole one; true stops.
    const search = (limit: number, found: (tallest: number) => boolean) => {
        const go = (i: number): boolean => {
            if (i === n) return found(Math.max(...totals));
            for (let c = 0; c < cols; c++) {
                if (totals[c] + size[i] > limit) continue;
                pick[i] = c;
                totals[c] += size[i];
                const done = go(i + 1);
                totals[c] -= size[i];
                if (done) return true;
            }
            return false;
        };
        go(0);
    };
    // The best that can be done
    let best = Infinity;
    search(Infinity, (tallest) => {
        best = Math.min(best, tallest);
        return false;
    });
    // The first split, in reading order, close enough to it
    let chosen: number[] = [];
    search(best + TOLERANCE, () => {
        chosen = [...pick];
        return true;
    });
    keys.forEach((k, i) => (result[k] = chosen[i] ?? 0));
    return result;
}
