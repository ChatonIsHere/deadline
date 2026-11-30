import type { Db } from '../prisma/prisma.service';
import type { CrewHomeChoice } from '../shared/downtime';

/** What a runner's crews' HQs do for their downtime. */
export interface RunnerPerks {
    /** The most Morale Boost Upgrades of any crew they're in (0 with just the Improvement), or null for none */
    morale: number | null;
    /** The crew accommodation they've claimed */
    crewHome: CrewHomeChoice | null;
}

const NONE: RunnerPerks = { morale: null, crewHome: null };

/** Perks for each runner, for the downtime tables. A plain function so downtime doesn't depend on crews. */
export async function perksOf(db: Db, runners: { id: string; crewHomeId: string | null }[]): Promise<Map<string, RunnerPerks>> {
    const ids = runners.map((r) => r.id);
    const homeIds = [...new Set(runners.flatMap((r) => (r.crewHomeId ? [r.crewHomeId] : [])))];
    const [memberships, homes] = await Promise.all([
        ids.length
            ? db.crewMember.findMany({ where: { runnerId: { in: ids } }, select: { runnerId: true, crew: { select: { improvements: { where: { key: 'morale-boost' }, select: { upgrades: true } } } } } })
            : [],
        homeIds.length ? db.crewHome.findMany({ where: { id: { in: homeIds } }, select: { id: true, living: true, crew: { select: { name: true } } } }) : [],
    ]);
    const home = new Map(homes.map((h) => [h.id, { living: h.living, crew: h.crew.name }]));
    const out = new Map<string, RunnerPerks>();
    for (const r of runners) {
        // A Morale Boost helps every member. Two crews' don't stack: the better one counts.
        const levels = memberships.filter((m) => m.runnerId === r.id).flatMap((m) => m.crew.improvements.map((i) => i.upgrades));
        out.set(r.id, { morale: levels.length ? Math.max(...levels) : null, crewHome: (r.crewHomeId && home.get(r.crewHomeId)) || null });
    }
    return out;
}

export const perksFor = (perks: Map<string, RunnerPerks>, runnerId: string) => perks.get(runnerId) ?? NONE;
