import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { BankService } from '../bank/bank.service';
import { checkVehicleHome } from '../properties/homes';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { FAMILY_HEAD_RANK, FAMILY_REPAIR_COST, FAMILY_REPAIR_DAYS, familyNow, nextMorning, NOMAD_ROLE, type RepairInput } from '../shared/motorpool';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { NIGHT_CITY_TZ } from '../shared/time';

/**
 * A Nomad's Family Motorpool (shared/motorpool.ts): taking a Family Vehicle out (swapping the one
 * out for it, which arrives next morning), sending it back, and the Family's week of repairs
 * for a destroyed one. Their player and admins.
 */
@Injectable()
export class MotorpoolService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
    ) {}

    private async vehicle(user: Me, runnerId: string, vehicleId: string) {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, runnerId } });
        if (!vehicle) throw new NotFoundException("That vehicle isn't theirs any more.");
        if (!vehicle.family) throw new BadRequestException("That isn't a Family Vehicle.");
        const moto = runner.role === NOMAD_ROLE || stringList(runner.extraRoles).includes(NOMAD_ROLE) ? (rankMap(runner.roleRanks)[NOMAD_ROLE] ?? 0) : 0;
        return { runner, vehicle, moto };
    }

    /** Out with them. Below Rank 10 the one out goes back, and this one comes the following morning */
    async out(user: Me, runnerId: string, vehicleId: string, now = Date.now()): Promise<void> {
        const { vehicle, moto } = await this.vehicle(user, runnerId, vehicleId);
        const at = familyNow(vehicle.familyState, vehicle.familyReady, now);
        if (at.state === 'repair') throw new BadRequestException('The Family is still repairing it.');
        if (at.state !== 'home') return;
        await this.prisma.$transaction(async (tx) => {
            // One at a time, so two called out at once don't both stay out
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
            const swapped = moto >= FAMILY_HEAD_RANK ? { count: 0 } : await tx.vehicle.updateMany({ where: { runnerId, family: true, familyState: 'out', id: { not: vehicleId } }, data: { familyState: 'home', familyReady: null } });
            await tx.vehicle.update({ where: { id: vehicleId }, data: { familyState: 'out', familyReady: swapped.count ? new Date(nextMorning(now, user.timezone ?? NIGHT_CITY_TZ)) : null } });
        });
        // Living in the one that went back
        await checkVehicleHome(this.prisma, runnerId);
    }

    /** Back to the Family */
    async home(user: Me, runnerId: string, vehicleId: string): Promise<void> {
        const { vehicle } = await this.vehicle(user, runnerId, vehicleId);
        if (vehicle.familyState !== 'out') return;
        await this.prisma.vehicle.update({ where: { id: vehicleId }, data: { familyState: 'home', familyReady: null } });
        await checkVehicleHome(this.prisma, runnerId);
    }

    /** Destroyed: the Family fully repairs it in a week for 500eb, from an account or paid already (or waived) */
    async repair(user: Me, runnerId: string, vehicleId: string, input: RepairInput, now = Date.now()): Promise<void> {
        const { runner, vehicle } = await this.vehicle(user, runnerId, vehicleId);
        if (familyNow(vehicle.familyState, vehicle.familyReady, now).state === 'repair') throw new BadRequestException('The Family is repairing it already.');
        await this.prisma.$transaction(async (tx) => {
            const { count } = await tx.vehicle.updateMany({ where: { id: vehicleId, runnerId, familyState: vehicle.familyState, familyReady: vehicle.familyReady }, data: { familyState: 'repair', familyReady: new Date(now + FAMILY_REPAIR_DAYS * 86_400_000) } });
            if (!count) throw new BadRequestException('Someone else just changed it. Look again.');
            if (input.accountId) {
                const account = await this.bank.payingFrom(user, runnerId, input.accountId, tx);
                if (account) await this.bank.debit(tx, account.id, FAMILY_REPAIR_COST, { kind: 'spend', note: `The Family's repairs: ${vehicle.nickname || vehicle.name}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
        });
        await checkVehicleHome(this.prisma, runnerId);
    }
}
