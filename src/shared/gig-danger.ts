import { z } from 'zod';

// How hard a job is meant to be (Core pp. 381, 384 and 390–392). The pay is the book's guideline
// for each runner on it, the best case: a Fixer's Operator Rank and the haggling move it.

export const DANGERS = ['easy', 'typical', 'dangerous'] as const;
export type Danger = (typeof DANGERS)[number];

export const DANGER: Record<Danger, { name: string; /** What the crew should expect */ expect: string; /** Core's guideline pay, each */ pay: number }> = {
    easy: { name: 'Easy', expect: 'no armed resistance expected', pay: 500 },
    typical: { name: 'Typical', expect: 'armed resistance expected, but the crew can prepare for it', pay: 1000 },
    dangerous: { name: 'Dangerous', expect: 'overwhelming resistance: without heavy preparation, the crew dies', pay: 2000 },
};

/** Left out or null: nobody said */
export const dangerInput = z.enum(DANGERS).nullable().optional();

/** The jobs Going Dark counts: Typical or Dangerous, with no combat */
export const goingDark = (danger: Danger | null | undefined) => danger === 'typical' || danger === 'dangerous';
