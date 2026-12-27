import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { rankMap, stringList } from '../prisma/json';
import type { PrismaService } from '../prisma/prisma.service';
import type { SettingsService } from '../settings/settings.service';
import { inventsAs } from '../shared/inventions';
import { orderedRoles } from '../shared/roles';
import type { Me } from '../shared/schemas';

/** Which add-ons are on: the rank that does without an HQ room comes from one (Corgo 77) */
export type Addons = Pick<SettingsService, 'addons'>;

/** A runner their player or an admin acts for, and what they can invent, make and fit as */
export async function inventorOf(prisma: PrismaService, settings: Addons, user: Me, runnerId: string) {
    const runner = await prisma.runner.findUnique({
        where: { id: runnerId },
        include: { memberships: { include: { crew: { select: { id: true, name: true, improvements: { select: { key: true, upgrades: true } } } } } } },
    });
    if (!runner) throw new NotFoundException('No such runner.');
    if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can do that for them.`);
    const roles = orderedRoles({ role: runner.role, extraRoles: stringList(runner.extraRoles) });
    const byRank = settings.addons().includes('corgo77');
    const crews = runner.memberships.map((m) => m.crew);
    return {
        runner,
        roles,
        byRank,
        can: inventsAs(
            roles,
            crews.flatMap((c) => c.improvements),
            byRank ? rankMap(runner.roleRanks) : {},
        ),
        studios: roles.includes('Rockerboy') ? crews.filter((c) => c.improvements.some((i) => i.key === 'studio' && i.upgrades >= 1)).map((c) => ({ id: c.id, name: c.name })) : [],
    };
}
