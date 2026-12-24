import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import type { Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { type DiceRoller, QuinnService } from '../dice/quinn.service';
import { rankMap, stringList } from '../prisma/json';
import type { Tx } from '../prisma/prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
    EXEC_ROLE,
    type ExecTeamView,
    HR_FEE,
    jobOf,
    LOYALTY_CAP,
    LOYALTY_CHANGES,
    type LoyaltyInput,
    NO_GAIN_NOTE,
    type ReplaceInput,
    type TeamMemberEdit,
    type TeamMemberInput,
    type TeamMemberView,
    teamSlots,
} from '../shared/exec-team';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';

const isExec = (r: Pick<Runner, 'role' | 'extraRoles'>) => r.role === EXEC_ROLE || stringList(r.extraRoles).includes(EXEC_ROLE);
const rankOf = (r: Pick<Runner, 'roleRanks'>) => rankMap(r.roleRanks)[EXEC_ROLE] ?? 0;

/** A Team Member at or under 0 Loyalty when a session ended: they transfer or quit */
export interface Leaving {
    ownerId: string;
    handle: string;
    slug: string;
    name: string;
}

/**
 * The end of a session (a gig completed) for the Execs on it: each Team Member who gained no
 * Loyalty during it loses 1, then it's capped at 10. Who's at 0 or below is returned, to be told.
 */
export async function teamSessionEnd(tx: Tx, runners: Pick<Runner, 'id' | 'ownerId' | 'handle' | 'slug'>[], gigId: string, now = new Date()): Promise<Leaving[]> {
    const members = await tx.teamMember.findMany({ where: { runnerId: { in: runners.map((r) => r.id) }, goneAt: null } });
    const leaving: Leaving[] = [];
    for (const m of members) {
        // Since the last session's end, or since they were hired, the hiring included
        const gained = await tx.loyaltyEntry.count({ where: { memberId: m.id, amount: { gt: 0 }, createdAt: m.sessionAt ? { gt: m.sessionAt } : { gte: m.createdAt }, gigId: null } });
        let loyalty = m.loyalty;
        if (!gained) {
            loyalty -= 1;
            await tx.loyaltyEntry.create({ data: { memberId: m.id, amount: -1, note: NO_GAIN_NOTE, gigId } });
        }
        if (loyalty > LOYALTY_CAP) {
            await tx.loyaltyEntry.create({ data: { memberId: m.id, amount: LOYALTY_CAP - loyalty, note: `Capped at ${LOYALTY_CAP} between sessions`, gigId } });
            loyalty = LOYALTY_CAP;
        }
        await tx.teamMember.update({ where: { id: m.id }, data: { loyalty, sessionAt: now } });
        const r = runners.find((x) => x.id === m.runnerId)!;
        if (loyalty <= 0 && r.ownerId) leaving.push({ ownerId: r.ownerId, handle: r.handle, slug: r.slug, name: m.name });
    }
    return leaving;
}

/**
 * An Exec's Team Members (shared/exec-team.ts): the roster, their Loyalty and its history, Loyalty
 * Saves with Quinn, and replacements from HR. Their player and admins.
 */
const noRoom = (runner: Runner) => {
    const slots = teamSlots(rankOf(runner));
    return slots ? `Rank ${rankOf(runner)} has room for ${slots} Team Member${slots === 1 ? '' : 's'}.` : 'An Exec gets their first Team Member at Rank 3.';
};

@Injectable()
export class ExecTeamService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    private async exec(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (!isExec(runner)) throw new BadRequestException('Only Execs have a Team.');
        return runner;
    }

    async view(user: Me, runnerId: string): Promise<ExecTeamView> {
        const runner = await this.exec(user, runnerId);
        const rows = await this.prisma.teamMember.findMany({ where: { runnerId }, include: { log: { orderBy: { createdAt: 'desc' }, take: 12 } }, orderBy: [{ goneAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'asc' }] });
        const rank = rankOf(runner);
        return {
            rank,
            slots: teamSlots(rank),
            members: rows.map(
                (m): TeamMemberView => ({
                    id: m.id,
                    name: m.name,
                    job: m.job,
                    cover: m.cover,
                    row: m.row,
                    stats: jobOf(m.job)?.rows[m.row - 1] ?? [],
                    loyalty: m.loyalty,
                    note: m.note,
                    gone: !!m.goneAt,
                    log: m.log.map((e) => ({ id: e.id, amount: e.amount, note: e.note, at: e.createdAt.getTime() })),
                }),
            ),
        };
    }

    /** 1d6 for their STAT row and 1d6 + 1 for Loyalty: typed in, or Quinn rolls what isn't */
    private async rolls(user: Me, runner: Runner, input: TeamMemberInput) {
        const job = jobOf(input.job)!;
        const roll = async (given: number | null | undefined, what: string) => {
            if (given) return { value: given, quinn: false };
            if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board: enter the rolls.");
            return { value: (await this.dice.roll(user.id, '1d6', `${runner.handle}: ${job.label} ${what}`)).total, quinn: true };
        };
        const row = await roll(input.row, 'STATs');
        const loyalty = await roll(input.loyaltyRoll, 'Loyalty');
        return { row: row.value, loyalty: loyalty.value + 1, quinn: row.quinn || loyalty.quinn };
    }

    async add(user: Me, runnerId: string, input: TeamMemberInput): Promise<ExecTeamView> {
        const runner = await this.exec(user, runnerId);
        const slots = teamSlots(rankOf(runner));
        const have = await this.prisma.teamMember.count({ where: { runnerId, goneAt: null } });
        if (have >= slots) throw new BadRequestException(noRoom(runner));
        const r = await this.rolls(user, runner, input);
        await this.prisma.teamMember.create({
            data: { runnerId, name: input.name, job: input.job, cover: input.cover ?? '', row: r.row, loyalty: r.loyalty, note: input.note ?? '', log: { create: { amount: r.loyalty, note: `Hired: STAT row ${r.row}, Loyalty ${r.loyalty - 1} + 1${r.quinn ? ', rolled by Quinn' : ''}` } } },
        });
        return this.view(user, runnerId);
    }

    private async member(runnerId: string, id: string) {
        const m = await this.prisma.teamMember.findFirst({ where: { id, runnerId } });
        if (!m) throw new NotFoundException('No such Team Member.');
        return m;
    }

    async edit(user: Me, runnerId: string, id: string, input: TeamMemberEdit): Promise<ExecTeamView> {
        await this.exec(user, runnerId);
        await this.member(runnerId, id);
        await this.prisma.teamMember.update({ where: { id }, data: { name: input.name, cover: input.cover ?? '', note: input.note ?? '' } });
        return this.view(user, runnerId);
    }

    /** One of the book's changes, or their own; a bonus can be paid from one of the runner's accounts */
    async loyalty(user: Me, runnerId: string, id: string, input: LoyaltyInput): Promise<ExecTeamView> {
        const runner = await this.exec(user, runnerId);
        const m = await this.member(runnerId, id);
        if (m.goneAt) throw new BadRequestException(`${m.name} has left.`);
        const preset = input.change ? LOYALTY_CHANGES.find((c) => c.key === input.change) : undefined;
        if (input.change && !preset) throw new BadRequestException('No such change.');
        const amount = preset?.amount ?? input.amount;
        if (!amount) throw new BadRequestException('Say how much it changes.');
        const note = [preset?.text, input.note].filter(Boolean).join(': ') || (amount > 0 ? 'Gained' : 'Lost');
        await this.prisma.$transaction(async (tx) => {
            if (input.accountId && input.paid) {
                const account = await this.bank.payingFrom(user, runnerId, input.accountId, tx);
                if (account) await this.bank.debit(tx, account.id, input.paid, { kind: 'spend', note: `Bonus for ${m.name}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
            await tx.teamMember.update({ where: { id }, data: { loyalty: { increment: amount } } });
            await tx.loyaltyEntry.create({ data: { memberId: id, amount, note } });
        });
        return this.view(user, runnerId);
    }

    /** A Loyalty Save with Quinn: 1d6 under their Loyalty and they do as they're told */
    async save(user: Me, runnerId: string, id: string): Promise<{ roll: number; passed: boolean }> {
        const runner = await this.exec(user, runnerId);
        const m = await this.member(runnerId, id);
        if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        const { total } = await this.dice.roll(user.id, '1d6', `${runner.handle}: ${m.name}'s Loyalty Save (${m.loyalty})`);
        return { roll: total, passed: total < m.loyalty };
    }

    /** Transferred, quit, or lost: kept in the roster's history */
    async leave(user: Me, runnerId: string, id: string): Promise<ExecTeamView> {
        await this.exec(user, runnerId);
        await this.member(runnerId, id);
        await this.prisma.teamMember.update({ where: { id }, data: { goneAt: new Date() } });
        return this.view(user, runnerId);
    }

    /** HR sends a replacement: Loyalty 1 (they heard what happened), 200eb in fees */
    async replace(user: Me, runnerId: string, id: string, input: ReplaceInput): Promise<ExecTeamView> {
        const runner = await this.exec(user, runnerId);
        const old = await this.member(runnerId, id);
        const r = await this.rolls(user, runner, { ...input, loyaltyRoll: 1 });
        await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
            // Sent twice, or by two people: one replacement each
            const now = await tx.teamMember.findUnique({ where: { id } });
            if (!now || now.goneAt?.getTime() !== old.goneAt?.getTime()) throw new BadRequestException(`${old.name} has been replaced or let go already.`);
            const room = await tx.teamMember.count({ where: { runnerId, goneAt: null, id: { not: id } } });
            if (room >= teamSlots(rankOf(runner))) throw new BadRequestException(noRoom(runner));
            if (!old.goneAt) await tx.teamMember.update({ where: { id }, data: { goneAt: new Date() } });
            if (input.accountId) {
                const account = await this.bank.payingFrom(user, runnerId, input.accountId, tx);
                if (account) await this.bank.debit(tx, account.id, HR_FEE, { kind: 'spend', note: `HR fees: a replacement for ${old.name}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
            await tx.teamMember.create({ data: { runnerId, name: input.name, job: input.job, cover: input.cover ?? '', row: r.row, loyalty: 1, note: input.note ?? '', log: { create: { amount: 1, note: `Replaced ${old.name}: STAT row ${r.row}, Loyalty 1` } } } });
        });
        return this.view(user, runnerId);
    }

    /** Taken off the roster altogether, history and all: for mistakes */
    async remove(user: Me, runnerId: string, id: string): Promise<ExecTeamView> {
        await this.exec(user, runnerId);
        await this.member(runnerId, id);
        await this.prisma.teamMember.delete({ where: { id } });
        return this.view(user, runnerId);
    }
}
