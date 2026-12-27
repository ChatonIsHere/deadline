import type { BankAccount, DowntimeEntry, Prisma } from '@prisma/client';
import type { Db, Tx } from '../prisma/prisma.service';
import { asCustom } from '../runners/sharing';
import { bedroomsOf, SHARED_LIVING } from '../shared/downtime';
import type { EntryFor } from './bank.service';

// A rent account belongs to whoever has a home: its main renter, or its owner when it's bought and
// they charge for rooms. It has no holders. Everyone living there pays in, and each one's money
// (entries tagged shareRunnerId) only ever pays their own share, so it doesn't matter that players'
// months turn over at different times. Plain functions, importing no services, so homes can use them.

/** One change to an account at a time */
export async function lockAccount(tx: Tx, accountId: string) {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`bank:${accountId}`}))`;
}

/** Puts money in the runner's primary account. The account, or null when they don't bank (nothing changes). */
export async function depositPrimary(tx: Tx, runnerId: string, amount: number, entry: EntryFor): Promise<{ id: string; name: string } | null> {
    if (amount <= 0) return null;
    const primary = await tx.bankHolder.findFirst({ where: { runnerId, primary: true, account: { closedAt: null } }, include: { account: true } });
    if (!primary) return null;
    await tx.bankEntry.create({ data: { accountId: primary.accountId, amount, ...entry } });
    return { id: primary.accountId, name: primary.account.name };
}

/** Whose home each of these runners lives in: their own, or the one they have a room in. Nobody's (or a crew's): left out. */
export async function hostsOf(db: Db, runnerIds: string[]): Promise<Map<string, string>> {
    if (!runnerIds.length) return new Map();
    const [runners, rooms] = await Promise.all([
        db.runner.findMany({ where: { id: { in: runnerIds } }, select: { id: true, living: true, customLiving: true } }),
        db.runnerRoom.findMany({ where: { tenantId: { in: runnerIds } }, select: { tenantId: true, hostId: true } }),
    ]);
    const out = new Map<string, string>();
    for (const r of runners) {
        const host = r.living === SHARED_LIVING ? rooms.find((x) => x.tenantId === r.id)?.hostId : bedroomsOf(r.living, asCustom(r.customLiving)) > 0 ? r.id : undefined;
        if (host) out.set(r.id, host);
    }
    return out;
}

/** The rent account of the home each of these runners lives in, where it has one */
export async function rentAccountsOf(db: Db, runnerIds: string[]): Promise<Map<string, BankAccount>> {
    const hosts = await hostsOf(db, runnerIds);
    if (!hosts.size) return new Map();
    const accounts = await db.bankAccount.findMany({ where: { rentForId: { in: [...new Set(hosts.values())] }, closedAt: null } });
    return new Map([...hosts].flatMap(([id, host]) => {
        const account = accounts.find((a) => a.rentForId === host);
        return account ? [[id, account] as const] : [];
    }));
}

/** Whose money is in a rent account. Any that's tagged to nobody counts as the main renter's. */
export async function rentHeld(db: Db, account: Pick<BankAccount, 'id' | 'rentForId'>): Promise<Map<string, number>> {
    const sums = await db.bankEntry.groupBy({ by: ['shareRunnerId'], where: { accountId: account.id }, _sum: { amount: true } });
    const out = new Map<string, number>();
    for (const s of sums) {
        const id = s.shareRunnerId ?? account.rentForId;
        if (id) out.set(id, (out.get(id) ?? 0) + (s._sum.amount ?? 0));
    }
    return out;
}

/** Everyone living in a runner's home: them, and their tenants */
export const residentsOf = async (db: Db, hostId: string) => [hostId, ...(await db.runnerRoom.findMany({ where: { hostId, tenantId: { not: null } }, select: { tenantId: true } })).map((r) => r.tenantId!)];

/**
 * Gives someone back what they have in a rent account, into their primary. If they don't bank any
 * more, whoever has the place gets it. Their gig pay stops going there.
 */
export async function giveBack(tx: Tx, account: Pick<BankAccount, 'id' | 'name' | 'rentForId'>, runnerId: string, why: string) {
    await lockAccount(tx, account.id);
    const amount = (await rentHeld(tx, account)).get(runnerId) ?? 0;
    await tx.paySplit.deleteMany({ where: { runnerId, accountId: account.id } });
    if (amount <= 0) return;
    const entry = { kind: 'transferIn' as const, note: `Back from ${account.name}: ${why}`, runnerId };
    const to = (await depositPrimary(tx, runnerId, amount, entry)) ?? (account.rentForId && account.rentForId !== runnerId ? await depositPrimary(tx, account.rentForId, amount, entry) : null);
    if (to) await tx.bankEntry.create({ data: { accountId: account.id, amount: -amount, kind: 'transferOut', note: `Given back: ${why}`, runnerId, shareRunnerId: runnerId } });
}

/** Closes a home's rent account: everyone gets back what's theirs. */
export async function closeRentAccount(tx: Tx, hostId: string, why = 'the account closed') {
    const account = await tx.bankAccount.findFirst({ where: { rentForId: hostId, closedAt: null } });
    if (!account) return;
    await lockAccount(tx, account.id);
    for (const id of (await rentHeld(tx, account)).keys()) await giveBack(tx, account, id, why);
    await tx.paySplit.deleteMany({ where: { accountId: account.id } });
    await tx.bankAccount.update({ where: { id: account.id }, data: { closedAt: new Date(), rentForId: null } });
}

/**
 * After a runner's home changed: they get back what they had in the rent account of a place they
 * don't live in now, and if it was theirs and they have no home, it closes.
 */
export async function settleRentAccounts(tx: Tx, runnerId: string) {
    const accounts = await tx.bankAccount.findMany({ where: { closedAt: null, rentForId: { not: null }, OR: [{ rentForId: runnerId }, { entries: { some: { shareRunnerId: runnerId } } }, { splits: { some: { runnerId } } }] }, include: { rentFor: true } });
    for (const a of accounts) {
        const host = a.rentFor!;
        if (host.status !== 'active' || bedroomsOf(host.living, asCustom(host.customLiving)) === 0) {
            await closeRentAccount(tx, host.id, 'the place is gone');
            continue;
        }
        const residents = new Set(await residentsOf(tx, host.id));
        const others = host.id === runnerId ? [...(await rentHeld(tx, a)).keys()] : [runnerId];
        for (const id of others) if (!residents.has(id)) await giveBack(tx, a, id, 'moved out');
    }
}

/** A payment towards a month whose home rent is paid apart from the rest (DowntimeEntry.payments) */
export interface MonthPayment {
    part: 'rent' | 'living';
    accountId: string;
    amount: number;
}
export const paymentsOf = (value: Prisma.JsonValue | null) => (Array.isArray(value) ? (value as unknown as MonthPayment[]) : []);

/** What's still owed of a month: its home rent when that's paid apart, and everything else */
export function owedOf(e: Pick<DowntimeEntry, 'billed' | 'paidAt' | 'rent' | 'rentPart' | 'payments'>): { rent: number; living: number; total: number } {
    let [rent, living] = [0, 0];
    if (e.billed && !e.paidAt && e.rent) {
        const paid = paymentsOf(e.payments);
        rent = paid.some((p) => p.part === 'rent') ? 0 : (e.rentPart ?? 0);
        living = paid.some((p) => p.part === 'living') ? 0 : e.rent - (e.rentPart ?? 0);
    }
    return { rent, living, total: rent + living };
}
