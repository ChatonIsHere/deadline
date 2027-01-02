import type { Prisma } from '@prisma/client';
import type { BankService } from '../bank/bank.service';
import { eb } from '../shared/money';
import { begun, type ProjectKind, type ProjectSpec, projectTitle } from '../shared/projects';
import type { Me } from '../shared/schemas';

type Tx = Prisma.TransactionClient;
type Payment = { id: string; runnerId: string | null; byName: string; accountId: string | null; amount: number };

export const titleOf = (r: { kind: string; name: string; spec: Prisma.JsonValue }) => projectTitle({ kind: r.kind as ProjectKind, name: r.name, spec: r.spec as unknown as ProjectSpec });

/** One payment into a project, back: where it came from while they still hold it, otherwise their primary. Null when they don't bank any more. */
export async function returnPayment(tx: Tx, bank: BankService, by: { id: string }, title: string, p: Payment): Promise<{ id: string; name: string } | null> {
    await tx.projectPayment.update({ where: { id: p.id }, data: { returnedAt: new Date() } });
    if (!p.runnerId) return null;
    const entry = { kind: 'spend' as const, note: `Back from ${title}`.slice(0, 200), runnerId: p.runnerId, byName: p.byName, byUserId: by.id };
    const held = p.accountId && (await tx.bankHolder.findFirst({ where: { accountId: p.accountId, runnerId: p.runnerId, account: { closedAt: null } }, include: { account: true } }));
    if (!held) return bank.depositPrimary(tx, p.runnerId, p.amount, entry);
    await tx.bankEntry.create({ data: { accountId: held.accountId, amount: p.amount, ...entry } });
    return { id: held.accountId, name: held.account.name };
}

/** One payment that went back, to tell whoever made it */
export interface Returned {
    projectId: string;
    title: string;
    by: string;
    ownerId: string | null;
    amount: number;
    to: { id: string; name: string } | null;
}

/**
 * A runner's died: what's been paid into their projects goes back to everyone who paid, unless work
 * on it has started, when it's spent. The projects stay open, in case they're brought back.
 */
export async function refundProjects(tx: Tx, bank: BankService, by: Me, runnerId: string): Promise<Returned[]> {
    await tx.$queryRaw`SELECT id FROM projects WHERE runner_id = ${runnerId}::uuid FOR UPDATE`;
    const projects = await tx.project.findMany({ where: { runnerId, status: 'open' }, include: { payments: { where: { returnedAt: null }, orderBy: { createdAt: 'asc' }, include: { runner: { select: { ownerId: true } } } } } });
    const back: Returned[] = [];
    for (const row of projects) {
        if (!row.payments.length || begun(row)) continue;
        for (const p of row.payments) back.push({ projectId: row.id, title: titleOf(row), by: p.byName, ownerId: p.runner?.ownerId ?? null, amount: p.amount, to: await returnPayment(tx, bank, by, titleOf(row), p) });
        await tx.project.update({ where: { id: row.id }, data: { version: { increment: 1 } } });
        await tx.projectEvent.create({ data: { projectId: row.id, action: 'back', byName: by.name, admin: by.isAdmin, note: `They died. ${row.payments.map((p) => `${eb(p.amount)} back to ${p.byName}.`).join(' ')}` } });
    }
    return back;
}

/** What they left is handed out, so nobody's working on these. Inventing something stays as it is: its invention goes with it. */
export async function closeProjects(tx: Tx, by: Me, runnerId: string) {
    const open = await tx.project.findMany({ where: { runnerId, status: 'open', kind: { not: 'invent' } }, select: { id: true } });
    for (const { id } of open) await tx.project.update({ where: { id }, data: { status: 'dropped', closedAt: new Date(), version: { increment: 1 }, events: { create: { action: 'drop', byName: by.name, admin: by.isAdmin, note: 'They died.' } } } });
}
