import type { Db } from '../prisma/prisma.service';
import { sharingOf } from '../runners/sharing';
import type { CrewHomeChoice, SharedChoice } from '../shared/downtime';
import { roomGives, roomPlace } from '../shared/hq';

/** What a runner's crews' HQs do for their downtime. */
export interface RunnerPerks {
    /** The most Morale Boost Upgrades of any crew they're in (0 with just the Improvement), or null for none */
    morale: number | null;
    /** The crew accommodation they've claimed, or the HQ room they live in */
    crewHome: CrewHomeChoice | null;
    /** The bedroom they live in at another runner's place (living is "shared") */
    shared: SharedChoice | null;
    /** Letting bedrooms in their own place: their part of its rent */
    rentPart: number | null;
}

const NONE: RunnerPerks = { morale: null, crewHome: null, shared: null, rentPart: null };

/** Perks for each runner, for the downtime tables. A plain function so downtime doesn't depend on crews. */
export async function perksOf(db: Db, runners: { id: string; crewHomeId: string | null; crewRoomId?: string | null }[]): Promise<Map<string, RunnerPerks>> {
    const ids = runners.map((r) => r.id);
    const homeIds = [...new Set(runners.flatMap((r) => (r.crewHomeId ? [r.crewHomeId] : [])))];
    const roomIds = [...new Set(runners.flatMap((r) => (r.crewRoomId ? [r.crewRoomId] : [])))];
    const [memberships, homes, rooms, sharing] = await Promise.all([
        ids.length
            ? db.crewMember.findMany({ where: { runnerId: { in: ids } }, select: { runnerId: true, crew: { select: { improvements: { where: { key: 'morale-boost' }, select: { upgrades: true } } } } } })
            : [],
        homeIds.length ? db.crewHome.findMany({ where: { id: { in: homeIds } }, select: { id: true, living: true, crew: { select: { name: true } } } }) : [],
        roomIds.length ? db.crewRentShare.findMany({ where: { id: { in: roomIds } }, select: { id: true, room: true, account: { select: { crew: { select: { name: true, hqLiving: true, hqGives: true } } } } } }) : [],
        sharingOf(db, ids),
    ]);
    const home = new Map<string, CrewHomeChoice>(homes.map((h) => [h.id, { living: h.living, crew: h.crew.name }]));
    // An HQ room gives the HQ's place as it is now
    for (const r of rooms) {
        const { name, hqLiving, hqGives } = r.account.crew;
        const living = roomPlace(hqLiving) ?? hqLiving ?? '';
        if (roomGives(hqLiving, hqGives) && r.room) home.set(r.id, { living, crew: name, room: r.room, ...(hqGives && { gives: roomGives(hqLiving, hqGives) }) });
    }
    const out = new Map<string, RunnerPerks>();
    for (const r of runners) {
        // A Morale Boost helps every member. Two crews' don't stack: the better one counts.
        const levels = memberships.filter((m) => m.runnerId === r.id).flatMap((m) => m.crew.improvements.map((i) => i.upgrades));
        const shares = sharing.get(r.id);
        out.set(r.id, {
            morale: levels.length ? Math.max(...levels) : null,
            crewHome: (r.crewRoomId && home.get(r.crewRoomId)) || (r.crewHomeId && home.get(r.crewHomeId)) || null,
            shared: shares?.shared ?? null,
            rentPart: shares?.rentPart ?? null,
        });
    }
    return out;
}

export const perksFor = (perks: Map<string, RunnerPerks>, runnerId: string) => perks.get(runnerId) ?? NONE;
