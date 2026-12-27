import { atHandle } from '../shared/slug';
import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma, type Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { type Db, PrismaService, type Tx } from '../prisma/prisma.service';
import type { Me, WillHeir, WillInput, WillView } from '../shared/schemas';
import { readWill } from '../shared/will';
import { type Actor, BankService, toCard } from './bank.service';
import { eb } from '../shared/money';
import { giveBack, rentAccountsOf, rentHeld } from './rent-account';

const WILL_INCLUDE = {
    bequests: { orderBy: { position: 'asc' }, include: { heirRunner: true, heirCrew: { select: { id: true, slug: true, name: true, imageId: true } }, heirCrewAccount: { select: { id: true, name: true, closedAt: true } } } },
} as const satisfies Prisma.RunnerInclude;
type WillRow = Prisma.RunnerGetPayload<{ include: typeof WILL_INCLUDE }>;

const heirOf = (b: WillRow['bequests'][number]): WillHeir => {
    if (b.heirRunner) return { kind: 'runner', runner: toCard(b.heirRunner) };
    const account = b.heirCrewAccount && !b.heirCrewAccount.closedAt ? { id: b.heirCrewAccount.id, name: b.heirCrewAccount.name } : null;
    return { kind: 'crew', crew: b.heirCrew!, account };
};
const nameOf = (h: WillHeir) => (h.kind === 'runner' ? h.runner.handle : h.crew.name);
const n = (name: string) => `**${name.replace(/\*/g, '')}**`;

/** The open accounts a runner holds alone: what their will shares out. Shared ones stay with the others. */
async function ownAccounts(db: Db, runnerId: string) {
    const held = await db.bankHolder.findMany({
        where: { runnerId, account: { closedAt: null } },
        include: { account: { include: { _count: { select: { holders: true } } } } },
        orderBy: [{ primary: 'desc' }, { addedAt: 'asc' }],
    });
    return { own: held.filter((h) => h.account._count.holders === 1), shared: held.filter((h) => h.account._count.holders > 1) };
}

/**
 * Wills. A runner's player says who gets their money when they die (fixed sums first, in order,
 * then percentages of what's left, each to a runner or a crew), and writes about everything else.
 * It's read once, when they die: the money in the accounts they hold alone goes out (into each
 * heir's primary account, or the crew's), and they come off accounts they shared, which stay with
 * the others. An heir who can't take it (not banking, retired, dead) gets nothing, and that stays
 * in the accounts, as does anything not left to anyone. After that, everyone sees it on their
 * profile. Brought back by an admin, they can change it again; what went out stays out.
 */
@Injectable()
export class WillService {
    private readonly logger = new Logger(WillService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    /** The will, with what it would share out now. Their player and admins. */
    async view(user: Actor, runnerId: string): Promise<WillView> {
        const runner = await this.row(runnerId);
        if (!user.isAdmin && runner.ownerId !== user.id) throw new NotFoundException('No such runner.');
        const { own } = await ownAccounts(this.prisma, runnerId);
        const balances = await Promise.all(own.map((h) => this.bank.balance(h.accountId)));
        // With what's theirs in the rent account of where they live, which comes back to them first
        const rent = own.length ? (await rentAccountsOf(this.prisma, [runnerId])).get(runnerId) : undefined;
        const paidIn = rent && own.some((h) => h.primary) ? ((await rentHeld(this.prisma, rent)).get(runnerId) ?? 0) : 0;
        return { ...willView(runner), estate: runner.willReadAt ? null : balances.reduce((sum, b) => sum + b, paidIn) };
    }

    /** Writes the will, in place of what it said. Their player or an admin, while they live and it hasn't been read. */
    async set(user: Actor, runnerId: string, input: WillInput): Promise<WillView> {
        const runner = await this.row(runnerId);
        if (!runner.ownerId) throw new BadRequestException('NPCs leave no will.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (runner.status === 'dead' || runner.willReadAt) throw new ConflictException(`${runner.handle}'s will has been read.`);
        const runnerIds = input.bequests.filter((b) => b.heir.kind === 'runner').map((b) => b.heir.id);
        const crewIds = input.bequests.filter((b) => b.heir.kind === 'crew').map((b) => b.heir.id);
        const heirs = new Map((await this.prisma.runner.findMany({ where: { id: { in: runnerIds } } })).map((r) => [r.id, r]));
        const crews = new Set((await this.prisma.crew.findMany({ where: { id: { in: crewIds } }, select: { id: true } })).map((c) => c.id));
        const accountIds = input.bequests.flatMap((b) => (b.heir.kind === 'crew' && b.heir.accountId ? [b.heir.accountId] : []));
        const crewAccounts = new Map((await this.prisma.crewAccount.findMany({ where: { id: { in: accountIds }, closedAt: null }, select: { id: true, crewId: true } })).map((a) => [a.id, a.crewId]));
        for (const b of input.bequests) {
            if (b.heir.kind === 'crew') {
                if (!crews.has(b.heir.id)) throw new BadRequestException('No such crew.');
                if (b.heir.accountId && crewAccounts.get(b.heir.accountId) !== b.heir.id) throw new BadRequestException("That isn't one of the crew's open accounts.");
                continue;
            }
            const heir = heirs.get(b.heir.id);
            if (!heir || !heir.ownerId) throw new BadRequestException('Money can only be left to player runners and crews.');
            if (heir.id === runnerId) throw new BadRequestException(`${runner.handle} can't leave money to themselves.`);
            if (heir.status === 'dead') throw new BadRequestException(`${heir.handle} is dead.`);
        }
        await this.prisma.$transaction(async (tx) => {
            await tx.runner.update({ where: { id: runnerId }, data: { willNote: input.note } });
            await tx.willBequest.deleteMany({ where: { runnerId } });
            if (input.bequests.length) {
                await tx.willBequest.createMany({
                    data: input.bequests.map((b, position) => ({ runnerId, position, kind: b.kind, amount: b.amount, heirRunnerId: b.heir.kind === 'runner' ? b.heir.id : null, heirCrewId: b.heir.kind === 'crew' ? b.heir.id : null, heirCrewAccountId: b.heir.kind === 'crew' ? (b.heir.accountId ?? null) : null })),
                });
            }
        });
        return this.view(user, runnerId);
    }

    /**
     * Reads the will: they've just died. Once (until an admin brings them back). Money goes out of
     * the accounts they hold alone, primary first, into each heir's; they come off shared ones. Their
     * player and every heir hear what happened.
     */
    async read(runnerId: string, by: Pick<Me, 'id' | 'name'>) {
        const done = await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.runner.updateMany({ where: { id: runnerId, willReadAt: null }, data: { willReadAt: new Date() } });
            if (!count) return null;
            const runner = await tx.runner.findUniqueOrThrow({ where: { id: runnerId }, include: WILL_INCLUDE });
            // What's theirs in the rent account of where they lived is theirs to leave
            const rent = (await rentAccountsOf(tx, [runnerId])).get(runnerId);
            if (rent) await giveBack(tx, rent, runnerId, 'they died');
            const { own, shared } = await ownAccounts(tx, runnerId);
            // Shared accounts stay with the others who hold them
            for (const h of shared) await tx.bankHolder.delete({ where: { accountId_runnerId: { accountId: h.accountId, runnerId } } });
            await tx.paySplit.deleteMany({ where: { runnerId } });
            if (!own.length) return { runner, paid: [] as number[], into: [] as (string | null)[], estate: 0, accounts: shared.map((h) => h.accountId), crews: [] as string[], split: [] as (string | null)[] };

            const funds: { id: string; left: number }[] = [];
            for (const h of own) {
                await this.bank.lockAccount(tx, h.accountId);
                funds.push({ id: h.accountId, left: await this.bank.balance(h.accountId, tx) });
            }
            const estate = funds.reduce((sum, f) => sum + f.left, 0);
            const ok = await Promise.all(runner.bequests.map((b) => (b.heirRunner ? this.canInherit(tx, b.heirRunner, runnerId) : Promise.resolve(true))));
            const paid = readWill(
                estate,
                runner.bequests.map((b, i) => ({ kind: b.kind, amount: b.amount, ok: ok[i] })),
            );
            const crews: string[] = [];
            // The crew account each crew's part went into, by name
            const into: (string | null)[] = runner.bequests.map(() => null);
            // Or, split by the crew's income split, where each part went
            const split: (string | null)[] = runner.bequests.map(() => null);
            const accounts = [...shared.map((h) => h.accountId), ...funds.map((f) => f.id)];
            const who = { runnerId, byName: atHandle(runner), byUserId: by.id };
            for (const [i, b] of runner.bequests.entries()) {
                await tx.willBequest.update({ where: { id: b.id }, data: { paid: paid[i] } });
                if (!paid[i]) continue;
                const heir = heirOf(b);
                // Out of their accounts, primary first
                let owed = paid[i];
                for (const f of funds) {
                    const take = Math.min(f.left, owed);
                    if (!take) continue;
                    await this.bank.debit(tx, f.id, take, { kind: 'inheritance', note: `Left to ${nameOf(heir)} in ${runner.handle}'s will`, ...who });
                    f.left -= take;
                    owed -= take;
                    if (!owed) break;
                }
                if (b.heirRunnerId) {
                    const into = await this.bank.depositPrimary(tx, b.heirRunnerId, paid[i], { kind: 'inheritance', note: `From ${runner.handle}'s will`, ...who });
                    if (into) accounts.push(into.id);
                } else {
                    // The one they picked, if it's still open; else the crew as a whole, through its income split
                    const picked = b.heirCrewAccountId ? await tx.crewAccount.findFirst({ where: { id: b.heirCrewAccountId, crewId: b.heirCrewId!, closedAt: null } }) : null;
                    if (picked) {
                        await this.bank.creditCrew(tx, picked, paid[i], { note: `From ${runner.handle}'s will`, ...who });
                        into[i] = picked.name;
                    } else {
                        const parts = await this.bank.creditCrewIncome(tx, b.heirCrewId!, paid[i], { note: `From ${runner.handle}'s will`, byName: who.byName ?? null, byUserId: who.byUserId ?? null });
                        into[i] = parts.length === 1 ? parts[0].account.name : null;
                        split[i] = parts.length > 1 ? parts.map((p) => `${p.account.name} (${eb(p.amount)})`).join(', ') : null;
                    }
                    crews.push(b.heirCrewId!);
                }
            }
            return { runner, paid, into: into.map((name, i) => split[i] ?? name), estate, accounts, crews, split };
        });
        if (!done) return;
        await this.bank.tellHolders(done.accounts, [done.runner.ownerId]);
        if (done.crews.length) await this.bank.tellCrews([...new Set(done.crews)]);
        await this.announce(done.runner, done.paid, done.into, done.estate, by.id, done.split);
    }

    /** An admin brought them back: their will can change again, and is read afresh if they die again. What went out stays out. */
    async reopen(runnerId: string) {
        await this.prisma.$transaction([
            this.prisma.runner.update({ where: { id: runnerId }, data: { willReadAt: null } }),
            this.prisma.willBequest.updateMany({ where: { runnerId }, data: { paid: null } }),
        ]);
    }

    /** An heir runner can take their money: alive and active, banking, and not the one who died. */
    private async canInherit(tx: Tx, heir: Runner, deadId: string) {
        return heir.id !== deadId && heir.status === 'active' && !!heir.ownerId && (await this.bank.banks(heir.id, tx));
    }

    /** What happened, by DEADLINE: to their player, every heir runner's player, and the crews' members. */
    private async announce(runner: WillRow, paid: number[], into: (string | null)[], estate: number, by: string, split: (string | null)[] = []) {
        if (!this.chats) return;
        const lines = runner.bequests.map((b, i) => ({ heir: heirOf(b), paid: paid[i] ?? 0, into: into[i] ?? null, split: split[i] ?? null }));
        const given = lines.reduce((sum, l) => sum + l.paid, 0);
        // A notice from DEADLINE, opening the dead runner's profile, where the will is now
        const send = (userId: string | null, body: string, heir = false) => {
            const notice = { icon: '📜', title: `${runner.handle}'s will`, lines: [body], fields: [], tone: heir ? ('green' as const) : ('yellow' as const), link: { label: 'Open their profile', path: `/runners/${runner.slug}` } };
            if (userId) void this.chats!.system(userId, '', [], notice).catch((err) => this.logger.warn(`Couldn't send a will notice: ${err}`));
        };
        if (runner.ownerId && (lines.length || runner.willNote)) {
            const parts = lines.map((l) => `${n(nameOf(l.heir))} ${l.paid ? eb(l.paid) : 'nothing'}`);
            const left = estate - given;
            send(runner.ownerId, `${n(runner.handle)}'s will was read.${parts.length ? ` ${parts.join(', ')}.` : ''}${left > 0 ? ` ${eb(left)} stays in their accounts.` : ''} It's on their profile now.`);
        }
        for (const l of lines) {
            if (!l.paid) continue;
            if (l.heir.kind === 'runner') {
                if (l.heir.runner.ownerId !== by) send(l.heir.runner.ownerId, `${n(runner.handle)} left ${n(l.heir.runner.handle)} ${eb(l.paid)} in their will. It's in their primary account.`, true);
                continue;
            }
            const members = await this.prisma.crewMember.findMany({ where: { crewId: l.heir.crew.id }, select: { runner: { select: { ownerId: true, status: true } } } });
            const players = new Set(members.filter((m) => m.runner.status === 'active' && m.runner.ownerId && m.runner.ownerId !== by).map((m) => m.runner.ownerId!));
            for (const userId of players) send(userId, `${n(runner.handle)} left ${n(l.heir.crew.name)} ${eb(l.paid)} in their will. It's in ${l.split ? `the crew's accounts: ${l.split}` : l.into ? `the crew's ${n(l.into)} account` : "the crew's main account"}.`, true);
        }
    }

    private async row(runnerId: string): Promise<WillRow> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId }, include: WILL_INCLUDE });
        if (!runner) throw new NotFoundException('No such runner.');
        return runner;
    }
}

/** A will as written (and, once read, what each part came to). No estate: that's only for their player. */
export function willView(runner: WillRow): WillView {
    return {
        note: runner.willNote,
        bequests: runner.bequests.map((b) => ({ kind: b.kind, amount: b.amount, heir: heirOf(b), paid: b.paid })),
        estate: null,
        readAt: runner.willReadAt?.getTime() ?? null,
    };
}

/** A dead runner's will, for their profile: when there's anything in it. */
export async function publicWill(db: Db, runnerId: string): Promise<WillView | null> {
    const runner = await db.runner.findUnique({ where: { id: runnerId }, include: WILL_INCLUDE });
    if (!runner || runner.status !== 'dead' || (!runner.willNote && !runner.bequests.length)) return null;
    return willView(runner);
}
