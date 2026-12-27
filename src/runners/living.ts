import type { Runner } from '@prisma/client';
import { perksFor, perksOf, type RunnerPerks } from '../crews/hq-perks';
import type { Db } from '../prisma/prisma.service';
import type { DiscountsService } from '../settings/discounts.service';
import { type Discount, hasLiving, homeRent, type LivingChoice, NO_DISCOUNT, type Totals, totals } from '../shared/downtime';
import { MORALE_SAVING } from '../shared/hq';
import { asCustom } from './sharing';
import { rankMap } from '../prisma/json';
import { addMonths, monthlySubscriptions } from '../shared/subscriptions';
import { periodAt } from '../shared/downtime';

/** A runner row as the living tables read it. */
export type LivingRow = Pick<Runner, 'id' | 'ownerId' | 'living' | 'lifestyle' | 'customLiving' | 'crewHomeId' | 'crewRoomId' | 'foundLifestyle' | 'otherRent'> & Partial<Pick<Runner, 'roleRanks'>>;

/**
 * Where and how a runner lives, with the crew accommodation they claimed and any place they
 * share (`perks`). With `found` (found resources), that lifestyle instead of theirs, costing nothing.
 */
export const choiceOf = (r: Pick<Runner, 'living' | 'lifestyle' | 'customLiving'> & Partial<Pick<Runner, 'otherRent'>>, perks: Partial<Pick<RunnerPerks, 'crewHome' | 'shared' | 'rentPart'>> | null = null, found: string | null = null): LivingChoice => ({
    living: r.living,
    lifestyle: found ?? r.lifestyle,
    customLiving: asCustom(r.customLiving),
    crewHome: perks?.crewHome ?? null,
    shared: perks?.shared ?? null,
    rentPart: perks?.rentPart ?? null,
    lifestyleFree: !!found,
    otherRent: r.otherRent ?? 0,
});

/**
 * What a month costs them: their living costs, admins' discounts off already, less a crew's
 * Morale Boost (50eb off lifestyle, or all of it when that's less). `morale`: its Upgrades, or
 * null for no Morale Boost.
 */
export function monthlyDue(t: Pick<Totals, 'due' | 'lifestyle'>, morale: number | null): { due: number; moraleSaved: number } {
    const moraleSaved = morale === null ? 0 : Math.min(MORALE_SAVING, t.lifestyle);
    return { due: t.due - moraleSaved, moraleSaved };
}

/** Each runner's discount on its living costs, from its player's and its crews' (see DiscountsService). */
export async function discountsOf(db: Db, discounts: DiscountsService | undefined, runners: Pick<Runner, 'id' | 'ownerId'>[]): Promise<Map<string, Discount>> {
    if (!discounts || !runners.length) return new Map();
    const crews = await db.crewMember.findMany({ where: { runnerId: { in: runners.map((r) => r.id) } }, select: { runnerId: true, crewId: true } });
    return new Map(runners.map((r) => [r.id, discounts.forRunner(r.ownerId, crews.filter((c) => c.runnerId === r.id).map((c) => c.crewId))]));
}

/** What each runner's next month would cost if it started now: what the month start charges, found resources and all. */
export async function monthlyDues(db: Db, discounts: DiscountsService | undefined, runners: LivingRow[]): Promise<Map<string, number>> {
    return new Map([...(await monthlyParts(db, discounts, runners))].map(([id, p]) => [id, p.home + p.rest]));
}

/** A month's cost in two: the rent on the home they live in, and everything else. landlordId: the runner who owns it, when the rent goes to them. */
export interface MonthParts {
    home: number;
    landlordId: string | null;
    rest: number;
}
export async function monthlyParts(db: Db, discounts: DiscountsService | undefined, runners: LivingRow[]): Promise<Map<string, MonthParts>> {
    if (!runners.length) return new Map();
    const [perks, off, subs] = await Promise.all([perksOf(db, runners), discountsOf(db, discounts, runners), db.subscription.findMany({ where: { runnerId: { in: runners.map((r) => r.id) } } })]);
    // Next month, near enough for a goal: yearly subscriptions count in the month they're due
    const next = addMonths(periodAt(Date.now(), 'UTC'), 1);
    return new Map(
        runners.map((r) => {
            const p = perksFor(perks, r.id);
            const choice = choiceOf(r, p, r.foundLifestyle);
            if (!hasLiving(choice)) return [r.id, { home: 0, landlordId: null, rest: 0 }];
            const own = subs.filter((s) => s.runnerId === r.id);
            const home = homeRent(choice, off.get(r.id));
            const due = monthlyDue(totals(choice, off.get(r.id) ?? NO_DISCOUNT), p.morale).due + (own.length ? monthlySubscriptions(own, next, choice.lifestyle, rankMap(r.roleRanks ?? {}).Exec ?? 0) : 0);
            return [r.id, { home: home.amount, landlordId: home.landlordId, rest: due - home.amount }];
        }),
    );
}
