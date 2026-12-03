import type { Prisma } from '@prisma/client';

/** A jsonb list of strings (roles, ranks, objective parts, message IDs). Anything else is dropped. */
export const stringList = (value: Prisma.JsonValue): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);

/** A runner's role ranks, { "Solo": 6 }. Anything that isn't a whole 1 to 10 is dropped. */
export const rankMap = (value: Prisma.JsonValue): Record<string, number> =>
    value && typeof value === 'object' && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).filter((e): e is [string, number] => Number.isInteger(e[1]) && (e[1] as number) >= 1 && (e[1] as number) <= 10)) : {};
