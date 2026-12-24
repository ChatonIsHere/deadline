import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { Addiction, Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { PrismaService } from '../prisma/prisma.service';
import { type AddictionInput, type AddictionView, autoFailUntil, type CureInput, MAX_ADDICTIONS, THERAPY } from '../shared/addictions';
import { ALL_ENTRIES } from '../shared/compendium';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';

const toView = (a: Addiction): AddictionView => ({
    id: a.id,
    entry: a.entry,
    name: a.name,
    effect: a.effect,
    note: a.note,
    since: a.createdAt.getTime(),
    curedAt: a.curedAt?.getTime() ?? null,
    autoFailUntil: a.curedAt ? autoFailUntil(a.curedAt).getTime() : null,
});

/** The book's Secondary Effect of one of its drugs */
const secondaryOf = (entry: string | null) => (entry ? (ALL_ENTRIES.find((e) => `${e.kind}/${e.id}` === entry) as { secondary?: string } | undefined)?.secondary ?? '' : '');

/**
 * A runner's addictions (shared/addictions.ts): picked from the compendium's drugs or typed,
 * cured by therapy, paid from an account, and kept a year after for the saves that auto-fail.
 * Their player and admins.
 */
@Injectable()
export class AddictionsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
    ) {}

    private async runner(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }

    /** Addicted, and cured within the year (it still auto-fails); older cures drop off */
    async list(user: Me, runnerId: string, now = Date.now()): Promise<AddictionView[]> {
        await this.runner(user, runnerId);
        const rows = await this.prisma.addiction.findMany({ where: { runnerId }, orderBy: { createdAt: 'desc' } });
        return rows.filter((a) => !a.curedAt || autoFailUntil(a.curedAt).getTime() > now).map(toView);
    }

    async add(user: Me, runnerId: string, input: AddictionInput): Promise<AddictionView[]> {
        await this.runner(user, runnerId);
        if ((await this.prisma.addiction.count({ where: { runnerId, curedAt: null } })) >= MAX_ADDICTIONS) throw new BadRequestException(`${MAX_ADDICTIONS} addictions is the most the board keeps.`);
        const entry = input.entry ?? null;
        await this.prisma.addiction.create({ data: { runnerId, entry, name: input.name, effect: input.effect || secondaryOf(entry), note: input.note ?? '' } });
        return this.list(user, runnerId);
    }

    /** Addiction therapy: at a hospital, by a Medtech, or paid already */
    async cure(user: Me, runnerId: string, id: string, input: CureInput): Promise<AddictionView[]> {
        const runner = await this.runner(user, runnerId);
        const a = await this.prisma.addiction.findFirst({ where: { id, runnerId } });
        if (!a) throw new NotFoundException('No such addiction.');
        if (a.curedAt) throw new BadRequestException(`${a.name} is cured already.`);
        const cost = THERAPY[input.how ?? 'paid'].cost;
        await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.addiction.updateMany({ where: { id, curedAt: null }, data: { curedAt: new Date() } });
            if (!count) throw new BadRequestException(`${a.name} is cured already.`);
            if (cost && input.accountId) {
                const account = await this.bank.payingFrom(user, runnerId, input.accountId, tx);
                if (account) await this.bank.debit(tx, account.id, cost, { kind: 'spend', note: `Addiction therapy: ${a.name}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
        });
        return this.list(user, runnerId);
    }

    /** For mistakes */
    async remove(user: Me, runnerId: string, id: string): Promise<AddictionView[]> {
        await this.runner(user, runnerId);
        await this.prisma.addiction.deleteMany({ where: { id, runnerId } });
        return this.list(user, runnerId);
    }
}
