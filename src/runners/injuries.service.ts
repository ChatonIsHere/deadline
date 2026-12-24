import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CriticalInjury, Prisma, Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { PrismaService } from '../prisma/prisma.service';
import { CRITICAL_INJURIES } from '../shared/compendium/critical-injuries';
import { bookDv, type InjuriesView, type InjuryInput, type InjuryView, MAX_OPEN_INJURIES, TREATED_DAYS, type TreatedBy, treatmentCost, TREATMENTS, type TreatInput } from '../shared/injuries';
import { stringList } from '../prisma/json';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';

type Row = CriticalInjury & { gig: { id: string; name: string } | null };

const toView = (r: Row): InjuryView => {
    const book = r.injury ? CRITICAL_INJURIES.find((c) => c.id === r.injury) : undefined;
    return {
        id: r.id,
        injury: r.injury,
        name: r.name,
        location: r.location === 'Head' ? 'Head' : 'Body',
        effect: book?.text ?? '',
        quickFix: book?.quickFix ?? '',
        treatment: book?.treatment ?? '',
        dv: r.dv,
        note: r.note,
        gig: r.gig,
        since: r.createdAt.getTime(),
        treated: r.treatedAt ? { at: r.treatedAt.getTime(), how: (r.treatedBy ?? 'paid') as TreatedBy, who: r.treatedWho, cost: r.treatedCost } : null,
    };
};

const GIG = { gig: { select: { id: true, name: true } } } as const;
const isRole = (r: { role: string; extraRoles: Prisma.JsonValue }, role: string) => [r.role, ...stringList(r.extraRoles)].some((x) => x.toLowerCase() === role);

/**
 * A runner's Critical Injuries between sessions (shared/injuries.ts): picked from the book or
 * typed, then Treated, at a hospital for the visit's highest DV plus beds, by Trauma Team
 * Executive, by a Medtech, or paid already. Their player and admins.
 */
@Injectable()
export class InjuriesService {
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

    /** Trauma Team Executive, which includes Surgery */
    private async executiveCover(runnerId: string): Promise<boolean> {
        const subs = await this.prisma.subscription.findMany({ where: { runnerId }, select: { entry: true, name: true } });
        return subs.some((s) => s.entry === 'gear/trauma-team-executive' || /trauma\s*team\s*exec/i.test(s.name));
    }

    async view(user: Me, runnerId: string, now = Date.now()): Promise<InjuriesView> {
        await this.runner(user, runnerId);
        const since = new Date(now - TREATED_DAYS * 86_400_000);
        const [rows, cover, crews, slots] = await Promise.all([
            this.prisma.criticalInjury.findMany({ where: { runnerId, OR: [{ treatedAt: null }, { treatedAt: { gte: since } }] }, include: GIG, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] }),
            this.executiveCover(runnerId),
            this.prisma.crewMember.findMany({ where: { runnerId }, select: { crewId: true } }),
            this.prisma.gigSlot.findMany({ where: { runnerId, state: 'confirmed', gig: { status: 'completed' } }, select: { gig: { select: { id: true, name: true, completedAt: true } } }, orderBy: { gig: { completedAt: 'desc' } }, take: 5 }),
        ]);
        const mates = crews.length
            ? await this.prisma.runner.findMany({ where: { status: 'active', id: { not: runnerId }, memberships: { some: { crewId: { in: crews.map((c) => c.crewId) } } } }, select: { handle: true, role: true, extraRoles: true }, orderBy: { handle: 'asc' } })
            : [];
        const views = rows.map(toView);
        return {
            open: views.filter((v) => !v.treated),
            treated: views.filter((v) => v.treated).sort((a, b) => b.treated!.at - a.treated!.at),
            executiveCover: cover,
            medtechs: mates.filter((m) => isRole(m, 'medtech')).map((m) => m.handle),
            gigs: slots.map((s) => ({ id: s.gig.id, name: s.gig.name })),
        };
    }

    async add(user: Me, runnerId: string, input: InjuryInput): Promise<InjuriesView> {
        await this.runner(user, runnerId);
        if ((await this.prisma.criticalInjury.count({ where: { runnerId, treatedAt: null } })) >= MAX_OPEN_INJURIES) throw new BadRequestException(`${MAX_OPEN_INJURIES} open injuries is the most the board keeps.`);
        const book = input.injury ? CRITICAL_INJURIES.find((c) => c.id === input.injury) : undefined;
        const name = book?.name ?? input.name?.trim() ?? '';
        if (!name) throw new BadRequestException('Pick an injury, or name it.');
        if (input.gigId && !(await this.prisma.gigSlot.findFirst({ where: { gigId: input.gigId, runnerId } }))) throw new BadRequestException("They weren't on that gig.");
        await this.prisma.criticalInjury.create({
            data: {
                runnerId,
                injury: book?.id ?? null,
                name,
                location: book?.category ?? input.location ?? 'Body',
                dv: book ? bookDv(book.id) : (input.dv ?? 13),
                note: input.note ?? '',
                gigId: input.gigId ?? null,
            },
        });
        return this.view(user, runnerId);
    }

    /** One visit, or one Medtech's work: the picked injuries are Treated for good, the bill paid from an account or already */
    async treat(user: Me, runnerId: string, input: TreatInput): Promise<InjuriesView> {
        const runner = await this.runner(user, runnerId);
        const rows = await this.prisma.criticalInjury.findMany({ where: { id: { in: input.ids }, runnerId, treatedAt: null } });
        if (rows.length !== new Set(input.ids).size) throw new BadRequestException('Some of those are treated already, or not theirs.');
        if (input.how === 'trauma-team' && !(await this.executiveCover(runnerId))) throw new BadRequestException("They don't have Trauma Team Executive. Add it to their subscriptions first.");
        const nights = input.how === 'hospital' || input.how === 'trauma-team' ? (input.nights ?? 0) : 0;
        const cost = treatmentCost(input.how, rows.map((r) => r.dv), nights);
        // The visit's bill sits on its priciest injury
        const priciest = [...rows].sort((a, b) => b.dv - a.dv)[0];
        const who = input.who?.trim() ?? '';
        await this.prisma.$transaction(async (tx) => {
            // Theirs to treat first, then the bill: sent twice, it's paid once
            const at = new Date();
            for (const r of rows) {
                const { count } = await tx.criticalInjury.updateMany({ where: { id: r.id, treatedAt: null }, data: { treatedAt: at, treatedBy: input.how, treatedWho: who, treatedCost: r.id === priciest.id ? cost : 0 } });
                if (!count) throw new BadRequestException(`${r.name} is treated already.`);
            }
            if (cost && input.accountId) {
                const account = await this.bank.payingFrom(user, runnerId, input.accountId, tx);
                const what = rows.map((r) => r.name).join(', ');
                const beds = nights ? `, ${nights} night${nights === 1 ? '' : 's'}` : '';
                if (account) await this.bank.debit(tx, account.id, cost, { kind: 'spend', note: `${TREATMENTS[input.how]}${who ? ` (${who})` : ''}: ${what}${beds}`.slice(0, 200), runnerId, byName: atHandle(runner), byUserId: user.id });
            }
        });
        return this.view(user, runnerId);
    }

    /** For mistakes */
    async remove(user: Me, runnerId: string, id: string): Promise<InjuriesView> {
        await this.runner(user, runnerId);
        await this.prisma.criticalInjury.deleteMany({ where: { id, runnerId } });
        return this.view(user, runnerId);
    }
}
