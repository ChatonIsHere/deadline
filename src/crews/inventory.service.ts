import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { CrewItem as CrewItemRow } from '@prisma/client';
import { config } from '../config';
import { checkCount } from '../limits';
import { PrismaService } from '../prisma/prisma.service';
import { canKeepInventory, canManageCrew, canSeeInventory, isFounderRank } from '../shared/permissions';
import { type CrewItem, type CrewItemInput, type CrewView, MAX_ITEM_QUANTITY, type Me } from '../shared/schemas';
import { CrewsService } from './crews.service';

/**
 * What a crew keeps in its hideout: names, how many and a note on each. The crew's players can
 * see it, and admins. Founders keep it, along with one other rank if they pick one (`inventoryRank`).
 * Names are free text; the web suggests Cyberpunk RED's items as you type.
 */
@Injectable()
export class InventoryService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly crews: CrewsService,
    ) {}

    /** Everything in the hideout, by name. */
    async list(user: Me, crewId: string): Promise<CrewItem[]> {
        const crew = await this.crews.get(crewId);
        if (!canSeeInventory(user, crew)) throw new ForbiddenException("Only the crew can see what's in its hideout.");
        return this.items(crewId);
    }

    /** Puts something in. The same name and description again adds to what's there. */
    async add(user: Me, crewId: string, input: CrewItemInput): Promise<CrewItem[]> {
        await this.keep(user, crewId);
        await this.prisma.$transaction(async (tx) => {
            const same = await tx.crewItem.findFirst({ where: { crewId, name: { equals: input.name, mode: 'insensitive' }, description: input.description } });
            if (same) {
                const quantity = same.quantity + input.quantity;
                if (quantity > MAX_ITEM_QUANTITY) throw new BadRequestException(`That makes ${quantity}. A hideout holds ${MAX_ITEM_QUANTITY.toLocaleString('en-GB')} of one thing at most.`);
                await tx.crewItem.update({ where: { id: same.id }, data: { quantity, byUserId: user.id, byName: user.name } });
                return;
            }
            if (!user.isAdmin) checkCount(await tx.crewItem.count({ where: { crewId } }), config.MAX_CREW_ITEMS, `the hideout holds ${config.MAX_CREW_ITEMS} different things at most.`);
            await tx.crewItem.create({ data: { crewId, ...input, byUserId: user.id, byName: user.name } });
        });
        return this.items(crewId);
    }

    /** A new name, count or description. */
    async update(user: Me, crewId: string, itemId: string, input: CrewItemInput): Promise<CrewItem[]> {
        await this.keep(user, crewId);
        const { count } = await this.prisma.crewItem.updateMany({ where: { id: itemId, crewId }, data: { ...input, byUserId: user.id, byName: user.name } });
        if (!count) throw new NotFoundException("That's not in the hideout any more.");
        return this.items(crewId);
    }

    /** Takes some out (negative) or puts more in, from whatever is there now, so two people at once both count. */
    async count(user: Me, crewId: string, itemId: string, by: number): Promise<CrewItem[]> {
        await this.keep(user, crewId);
        const { count } = await this.prisma.crewItem.updateMany({
            where: { id: itemId, crewId, quantity: { gte: 1 - by, lte: MAX_ITEM_QUANTITY - by } },
            data: { quantity: { increment: by }, byUserId: user.id, byName: user.name },
        });
        if (!count) {
            const item = await this.prisma.crewItem.findFirst({ where: { id: itemId, crewId } });
            if (!item) throw new NotFoundException("That's not in the hideout any more.");
            if (item.quantity + by < 1) throw new BadRequestException(`There's ${item.quantity} of it. Remove it to take the lot.`);
            throw new BadRequestException(`A hideout holds ${MAX_ITEM_QUANTITY.toLocaleString('en-GB')} of one thing at most.`);
        }
        return this.items(crewId);
    }

    async remove(user: Me, crewId: string, itemId: string): Promise<CrewItem[]> {
        await this.keep(user, crewId);
        await this.prisma.crewItem.deleteMany({ where: { id: itemId, crewId } });
        return this.items(crewId);
    }

    /** Founders pick a rank to keep the inventory with them, or none. */
    async setRank(user: Me, crewId: string, rank: string | null): Promise<CrewView> {
        const crew = await this.crews.get(crewId);
        if (!canManageCrew(user, crew)) throw new ForbiddenException();
        if (rank !== null && !crew.ranks.includes(rank)) throw new BadRequestException('No such rank.');
        // The founders keep it anyway
        const inventoryRank = rank !== null && isFounderRank(crew, rank) ? null : rank;
        await this.prisma.crew.update({ where: { id: crewId }, data: { inventoryRank } });
        return this.crews.get(crewId);
    }

    private async keep(user: Me, crewId: string) {
        const crew = await this.crews.get(crewId);
        if (!canKeepInventory(user, crew)) throw new ForbiddenException(crew.inventoryRank ? `Only the ${crew.ranks[0]} and ${crew.inventoryRank} ranks keep the hideout.` : `Only the ${crew.ranks[0]} rank keeps the hideout.`);
    }

    private async items(crewId: string): Promise<CrewItem[]> {
        const rows = await this.prisma.crewItem.findMany({ where: { crewId } });
        return rows.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || a.createdAt.getTime() - b.createdAt.getTime()).map(toItem);
    }
}

const toItem = (i: CrewItemRow): CrewItem => ({ id: i.id, name: i.name, quantity: i.quantity, description: i.description, by: i.byName, at: i.updatedAt.getTime() });
