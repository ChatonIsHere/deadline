import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { zonesOf } from '../auth/zones';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { PrismaService } from '../prisma/prisma.service';
import { nextPeriod, periodAt, periodStart } from '../shared/downtime';
import { isRentedKind, rentedSpace, rentNow, rentSpaceInput, type RentSpaceInput } from '../shared/rented-parking';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { MAX_SUBSCRIPTIONS } from '../shared/subscriptions';
import { endRent, rentedNow, typeOf } from './vehicles';

const DAY = 86_400_000;

/**
 * Where a runner keeps a vehicle besides home: on the street, or in a space they rent
 * (shared/rented-parking.ts), by the day, paid now, or by the month. One by the month is a
 * subscription, so the month start bills it with the rest. Their player and admins.
 */
@Injectable()
export class ParkingService {
    private readonly logger = new Logger(ParkingService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly bank: BankService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    private async vehicle(user: Me, runnerId: string, vehicleId: string) {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner?.ownerId) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        const vehicle = await this.prisma.vehicle.findFirst({ where: { id: vehicleId, runnerId } });
        if (!vehicle) throw new NotFoundException("That vehicle isn't theirs any more.");
        return { runner, ownerId: runner.ownerId, vehicle };
    }

    private async nextMonth(ownerId: string, now: number) {
        const zone = (await zonesOf(this.prisma, [ownerId])).get(ownerId)!;
        return periodStart(nextPeriod(periodAt(now, zone)), zone);
    }

    /** Kept on the street, or at home again if there's room */
    async street(user: Me, runnerId: string, vehicleId: string, street: boolean): Promise<void> {
        await this.vehicle(user, runnerId, vehicleId);
        await this.prisma.vehicle.update({ where: { id: vehicleId }, data: { street } });
    }

    /** A space for it. Days more go on the end of the same kind of space's; anything else has to be stopped first */
    async rent(user: Me, runnerId: string, vehicleId: string, input: RentSpaceInput, now = Date.now()): Promise<void> {
        const { kind, days, accountId } = rentSpaceInput.parse(input);
        const { runner, ownerId, vehicle } = await this.vehicle(user, runnerId, vehicleId);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const space = rentedSpace(kind);
        if (!space.types.includes(typeOf(vehicle.type))) throw new BadRequestException(`It can't go there: ${space.label.toLowerCase()} spaces aren't for that kind of vehicle.`);
        const next = await this.nextMonth(ownerId, now);
        const called = vehicle.nickname || vehicle.name;
        const cost = rentNow(kind, days, now, next);
        await this.prisma.$transaction(async (tx) => {
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runnerId}::uuid FOR UPDATE`;
            const v = await tx.vehicle.findFirst({ where: { id: vehicleId, runnerId } });
            if (!v) throw new NotFoundException("That vehicle isn't theirs any more.");
            const has = rentedNow(v, now);
            const more = has && days !== null && !v.parkingSubId && v.rentedKind === kind;
            if (has && !more) throw new BadRequestException("It's in a rented space already. Stop renting that one first.");
            if (accountId) {
                const account = await this.bank.payingFrom(user, runnerId, accountId, tx);
                if (account) await this.bank.debit(tx, account.id, cost, { kind: 'spend', note: `Parking: ${called}`, runnerId, byName: atHandle(runner), byUserId: user.id });
            }
            let parkingSubId: string | null = null;
            if (days === null) {
                if ((await tx.subscription.count({ where: { runnerId } })) >= MAX_SUBSCRIPTIONS) throw new BadRequestException(`${MAX_SUBSCRIPTIONS} subscriptions at most, and parking by the month is one.`);
                parkingSubId = (await tx.subscription.create({ data: { runnerId, name: `Parking: ${called}`, cost: space.month, period: 'month', note: space.label } })).id;
            }
            const rentedUntil = new Date(days === null ? next : (more ? v.rentedUntil!.getTime() : now) + days * DAY);
            await tx.vehicle.update({ where: { id: vehicleId }, data: { rentedKind: kind, rentedUntil, parkingSubId } });
        });
        if (accountId) await this.bank.tellHolders([accountId], [user.id]);
    }

    /** One by the month isn't billed again, and lasts until this month's out. One by the day goes back now, with nothing back for it. */
    async stop(user: Me, runnerId: string, vehicleId: string, now = Date.now()): Promise<void> {
        const { ownerId, vehicle } = await this.vehicle(user, runnerId, vehicleId);
        const next = await this.nextMonth(ownerId, now);
        await this.prisma.$transaction((tx) => endRent(tx, vehicle, vehicle.parkingSubId ? new Date(next) : null));
    }

    /** Spaces that have run out: their player is told, once */
    @Cron('23 * * * *')
    async runOut(now = Date.now()): Promise<number> {
        const over = await this.prisma.vehicle.findMany({ where: { rentedKind: { not: null }, parkingSubId: null, OR: [{ rentedUntil: null }, { rentedUntil: { lte: new Date(now) } }] }, include: { runner: true } });
        let told = 0;
        for (const v of over) {
            const { count } = await this.prisma.vehicle.updateMany({ where: { id: v.id, runnerId: v.runnerId, crewId: v.crewId, rentedKind: v.rentedKind, rentedUntil: v.rentedUntil, parkingSubId: null }, data: { rentedKind: null, rentedUntil: null } });
            if (!count || !v.runner?.ownerId || v.runner.status !== 'active' || !isRentedKind(v.rentedKind)) continue;
            told++;
            this.chats
                ?.system(v.runner.ownerId, '', [], {
                    icon: '🅿️',
                    title: `${v.nickname || v.name}'s rented parking has run out`,
                    lines: ["it's parked at home if there's room, or on the street."],
                    fields: [],
                    tone: 'cyan',
                    link: { label: 'Open vehicles', path: `/runners/${v.runner.slug}/vehicles` },
                })
                .catch((err: unknown) => this.logger.warn(`Couldn't tell ${v.runner?.ownerId} about parking: ${err}`));
        }
        return told;
    }
}
