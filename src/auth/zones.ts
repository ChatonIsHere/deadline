import type { Db } from '../prisma/prisma.service';
import { DEFAULT_TZ } from '../shared/downtime';

/** Each player's time zone, by user ID: the one they picked, or Night City's. Nulls are skipped. */
export async function zonesOf(db: Db, userIds: (string | null | undefined)[]): Promise<Map<string, string>> {
    const ids = [...new Set(userIds.filter((id): id is string => !!id))];
    const rows = ids.length ? await db.userPrefs.findMany({ where: { userId: { in: ids } }, select: { userId: true, timezone: true } }) : [];
    const set = new Map(rows.map((r) => [r.userId, r.timezone]));
    return new Map(ids.map((id) => [id, set.get(id) ?? DEFAULT_TZ]));
}
