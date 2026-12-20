// The Mission Kit's Humanity Loss and Gain update: incidents, which count when they happen, and
// Long Term Environmental Effects, worked out at the start of each month, Loss and Gain together.
// Each example on the table is an effect of its own, with its row's dice (1d6, 2d6 or 3d6).

export type EffectSide = 'loss' | 'gain';

export interface HumanityEffect {
    key: string;
    side: EffectSide;
    /** d6s it rolls: 1, 2 or 3 */
    dice: number;
    /** As the table puts it, short enough for a checkbox or a card */
    text: string;
    /** The rest of what the table says, when there's more */
    detail?: string;
    /** How often it can count: once a week, or once a month */
    limit?: 'week' | 'month';
}

const loss = (key: string, dice: number, text: string, more: Partial<HumanityEffect> = {}): HumanityEffect => ({ key, side: 'loss', dice, text, ...more });
const gain = (key: string, dice: number, text: string, more: Partial<HumanityEffect> = {}): HumanityEffect => ({ key, side: 'gain', dice, text, ...more });

/** Incidents: recorded as they happen. */
export const INCIDENTS: HumanityEffect[] = [
    loss('torture', 1, 'Witnessing, taking part in or suffering torture'),
    loss('ideation', 1, 'Murderous ideation'),
    loss('death-threat', 1, 'Your first credible death threat'),
    loss('injustice', 1, 'Treated unjustly by a justice system'),
    loss('robbed', 1, 'Robbed on the street or at home'),
    loss('gruesome', 2, 'Witnessing a particularly gruesome killing'),
    loss('first-kill', 2, 'Killing for the first time'),
    loss('trauma', 2, 'Extreme physical or mental trauma'),
    loss('loved-one-away', 2, 'A loved one dying away from you'),
    loss('innocent', 3, 'Taking part in the murder of an innocent'),
    loss('loved-one-killed', 3, 'Witnessing the murder or violent death of a loved one'),
    gain('enemy', 1, 'Defeating a hated enemy who wronged you'),
    gain('catharsis', 1, 'Catharsis from a symbolic victory'),
    gain('family', 1, 'Reconciling with estranged family'),
    gain('true-friend', 1, 'Making a true friend'),
    gain('saved-life', 2, 'Your actions save a life'),
    gain('party', 2, 'A day partying with up to ten friends', { detail: 'A day doing nothing but partying with up to ten friends, spending at least 1,000eb between you. It may attract attention.', limit: 'week' }),
    gain('life-event', 3, 'A major life-affirming event', { detail: 'Engagement, marriage, adoption, childbirth, a dream fulfilled.' }),
    gain('big-party', 3, 'A day partying hard with up to ten friends', { detail: 'A day partying hard with up to ten friends, spending at least 10,000eb between you. It probably attracts attention.', limit: 'month' }),
];

/** Long Term Environmental Effects: ticked once a month. All but the Kibble Lifestyle are about the month just gone. */
export const MONTHLY_EFFECTS: HumanityEffect[] = [
    loss('kibble', 1, 'Choosing a Kibble Lifestyle this month'),
    loss('city-prepak', 1, 'A Non-Fresh Food/Good Prepak Lifestyle spent mostly in a major city (information overload)'),
    loss('cube-hotel', 1, 'Mostly sleeping in a Cube Hotel'),
    loss('corp', 1, 'Working directly or indirectly for a Corp'),
    loss('no-ceremony', 2, "A loved one died and you haven't held a ceremony yet"),
    loss('wounded', 2, 'Mortally Wounded once, or Seriously Wounded three or more times'),
    loss('imprisoned', 2, 'Imprisoned more than a week'),
    loss('starvation', 2, 'Starvation'),
    loss('war-zone', 3, 'Trapped more than a week in a war zone (anywhere worse than a Combat Zone) or a long-term disaster area'),
    gain('friend-time', 1, 'Meaningful time with at least one true friend'),
    gain('family-time', 1, 'Time with your family (found or otherwise)'),
    gain('week-off', 1, 'A week off just relaxing (no downtime activities, not healing HP or Critical Injuries)'),
    gain('outside-cities', 1, 'Most of it outside the big cities without hardship'),
    gain('fresh-food', 2, 'A Fresh Food Lifestyle'),
    gain('conapt', 2, 'Mostly sleeping in a Corporate Conapt or better'),
];

/**
 * The first DT month whose start asks for them: January 2027's, about December. Months before
 * came before the board asked, so they're never due.
 */
export const EFFECTS_FROM = '2027-01';

/** The good life: 3d6 Gain, counted on its own. */
export const GOOD_LIFE = { dice: 3, text: 'The good life', needGains: 4, lossesUnder: 3 } as const;

/** Whether the good life counts: four or more Gain effects at once while qualifying for fewer than three Loss effects. */
export const goodLife = (losses: number, gains: number) => gains >= GOOD_LIFE.needGains && losses < GOOD_LIFE.lossesUnder;

export const incidentOf = (key: string) => INCIDENTS.find((e) => e.key === key);

/**
 * The month's ticked effects as dice: how many d6s for Loss and for Gain (the good life's
 * included when it counts). Unknown keys are left out.
 */
export function monthlyDice(keys: readonly string[]): { loss: number; gain: number; goodLife: boolean } {
    const picked = MONTHLY_EFFECTS.filter((e) => keys.includes(e.key));
    const losses = picked.filter((e) => e.side === 'loss');
    const gains = picked.filter((e) => e.side === 'gain');
    const good = goodLife(losses.length, gains.length);
    return {
        loss: losses.reduce((sum, e) => sum + e.dice, 0),
        gain: gains.reduce((sum, e) => sum + e.dice, 0) + (good ? GOOD_LIFE.dice : 0),
        goodLife: good,
    };
}

/** A total `n` d6s can come to: n to 6n (0 for none). */
export const fitsDice = (n: number, total: number) => Number.isInteger(total) && total >= n && total <= 6 * n;

/** What the board knows of a runner's month, for the effects it can tick for them */
export interface EffectClues {
    /** Their lifestyle now (Kibble is about this month), and the month just gone's */
    lifestyle: string | null;
    /** Where they lived: a LIVING key, or custom, crew, shared */
    living: string | null;
    /** Their roles: an Exec works for a Corp */
    roles: string[];
    /** The month just gone's bill went unpaid past the week's grace */
    starved: boolean;
    /** The month just gone had no downtime activities in it */
    noActivities: boolean;
    /** A Critical Injury was open in the month just gone: healing it isn't a week off */
    injured?: boolean;
}

/** A Corporate Conapt or better is High class housing */
const CONAPT_OR_BETTER = /^high-/;

/**
 * The effects the board can tick for the month just gone from what it keeps, for the player to
 * check: the rest (friends, family, prison, war zones) only they know.
 */
export function suggestedEffects(c: EffectClues): string[] {
    const keys: string[] = [];
    if (c.lifestyle === 'squalid') keys.push('kibble');
    // Neither Fresh Food nor Good Prepak, in Night City
    if (c.lifestyle === 'squalid' || c.lifestyle === 'low') keys.push('city-prepak');
    if (c.living === 'coffin') keys.push('cube-hotel');
    if (c.roles.includes('Exec')) keys.push('corp');
    if (c.starved) keys.push('starvation');
    if (c.noActivities && !c.injured) keys.push('week-off');
    if (c.lifestyle === 'high' || c.lifestyle === 'upper') keys.push('fresh-food');
    if (c.living && CONAPT_OR_BETTER.test(c.living)) keys.push('conapt');
    return keys;
}
