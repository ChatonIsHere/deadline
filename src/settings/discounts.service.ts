import { ForbiddenException, Injectable, NotFoundException, OnModuleInit, Optional } from '@nestjs/common';
import { MembersService } from '../discord/members.service';
import { PrismaService } from '../prisma/prisma.service';
import { type Discount, NO_DISCOUNT } from '../shared/downtime';
import type { DiscountInput, DiscountsView, Me } from '../shared/schemas';

const EVERYONE = 'everyone';
const playerKey = (userId: string) => `player:${userId}`;
const crewKey = (crewId: string) => `crew:${crewId}`;

/**
 * Admins' discounts on living costs: a percent off rent and off lifestyle, for everyone, one
 * player or one crew. A player's own beats their crews' (the best of them), which beats
 * everyone's. A crew's rent discount also takes its HQ rent down. Few rows, read often, and
 * only changed here, so kept in memory like the settings.
 */
@Injectable()
export class DiscountsService implements OnModuleInit {
    private rows = new Map<string, Discount>();

    constructor(
        private readonly prisma: PrismaService,
        @Optional() private readonly members?: MembersService,
    ) {}

    async onModuleInit() {
        const rows = await this.prisma.costDiscount.findMany();
        this.rows = new Map(rows.map((r) => [r.key, { rent: r.rent, lifestyle: r.lifestyle }]));
    }

    everyone(): Discount {
        return this.rows.get(EVERYONE) ?? NO_DISCOUNT;
    }

    /** What a player's runner gets off its own living costs, given the crews it's in. */
    forRunner(ownerId: string | null, crewIds: string[]): Discount {
        const own = ownerId ? this.rows.get(playerKey(ownerId)) : undefined;
        if (own) return own;
        const crews = crewIds.flatMap((id) => this.rows.get(crewKey(id)) ?? []);
        if (crews.length) return { rent: Math.max(...crews.map((c) => c.rent)), lifestyle: Math.max(...crews.map((c) => c.lifestyle)) };
        return this.everyone();
    }

    /** The percent off a crew's HQ rent. */
    crewRent(crewId: string): number {
        return (this.rows.get(crewKey(crewId)) ?? this.everyone()).rent;
    }

    async view(user: Pick<Me, 'isAdmin'>): Promise<DiscountsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const crews = await this.prisma.crew.findMany({ select: { id: true, slug: true, name: true }, orderBy: { name: 'asc' } });
        const players = this.members?.players() ?? [];
        // Someone who left the server keeps their discount, and it shows so it can be taken off
        const gone = [...this.rows.keys()].filter((k) => k.startsWith('player:') && !players.some((p) => playerKey(p.id) === k)).map((k) => this.members?.member(k.slice(7)) ?? { id: k.slice(7), name: 'Unknown player', avatar: null });
        return {
            everyone: this.everyone(),
            players: [...players, ...gone].map((member) => ({ member, discount: this.rows.get(playerKey(member.id)) ?? null })),
            crews: crews.map((c) => ({ ...c, discount: this.rows.get(crewKey(c.id)) ?? null })),
        };
    }

    async set(user: Pick<Me, 'isAdmin'>, { target, discount }: DiscountInput): Promise<DiscountsView> {
        if (!user.isAdmin) throw new ForbiddenException();
        if (target.kind === 'crew' && !(await this.prisma.crew.findUnique({ where: { id: target.id }, select: { id: true } }))) throw new NotFoundException('No such crew.');
        const key = target.kind === 'everyone' ? EVERYONE : target.kind === 'player' ? playerKey(target.id) : crewKey(target.id);
        // Everyone's is always there: taking it off means none
        const value = discount ?? (target.kind === 'everyone' ? NO_DISCOUNT : null);
        if (value) {
            await this.prisma.costDiscount.upsert({ where: { key }, create: { key, ...value }, update: value });
            this.rows.set(key, { rent: value.rent, lifestyle: value.lifestyle });
        } else {
            await this.prisma.costDiscount.deleteMany({ where: { key } });
            this.rows.delete(key);
        }
        return this.view(user);
    }
}
