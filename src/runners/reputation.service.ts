import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import type { Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { type DiceRoller, QuinnService } from '../dice/quinn.service';
import { PrismaService } from '../prisma/prisma.service';
import { afterDeed, type HeardRoll, REPUTATION_REACH, type ReputationDeedInput, type ReputationEntryView, type ReputationKind, type ReputationSetInput, type ReputationView } from '../shared/reputation';
import type { Me } from '../shared/schemas';

/**
 * A runner's Reputation (shared/reputation.ts). Their player starts tracking it once, at what
 * their sheet says; after that admins award deeds (a higher Level replaces it, an uncool one
 * always does) and correct it. Their player and admins see the history.
 */
@Injectable()
export class ReputationService {
    private readonly logger = new Logger(ReputationService.name);

    constructor(
        private readonly prisma: PrismaService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    private async runner(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!runner.ownerId) throw new BadRequestException('NPCs have no Reputation here.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        return runner;
    }

    async view(user: Me, runnerId: string): Promise<ReputationView> {
        const runner = await this.runner(user, runnerId);
        const rows = await this.prisma.reputationEntry.findMany({ where: { runnerId }, orderBy: { createdAt: 'desc' }, take: 50 });
        return {
            level: runner.reputation,
            uncool: runner.reputationUncool,
            entries: rows.map((e): ReputationEntryView => ({ id: e.id, kind: e.kind as ReputationKind, level: e.level, note: e.note, uncool: e.uncool, replaced: e.replaced, by: e.byName, at: e.createdAt.getTime() })),
        };
    }

    /** Their player starting it, once; or an admin setting it straight */
    async set(user: Me, runnerId: string, input: ReputationSetInput): Promise<ReputationView> {
        const runner = await this.runner(user, runnerId);
        const start = runner.reputation === null;
        if (!start && !user.isAdmin) throw new ConflictException("It's tracked already: ask an admin to correct it.");
        const uncool = input.uncool ?? false;
        await this.prisma.$transaction([
            this.prisma.runner.update({ where: { id: runnerId }, data: { reputation: input.level, reputationUncool: uncool } }),
            this.prisma.reputationEntry.create({ data: { runnerId, kind: start ? 'set' : 'correct', level: input.level, uncool, replaced: true, note: input.note ?? '', byUserId: user.id, byName: user.name } }),
        ]);
        return this.view(user, runnerId);
    }

    /** An admin awarding a deed */
    async deed(user: Me, runnerId: string, input: ReputationDeedInput): Promise<ReputationView> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins award Reputation.');
        const runner = await this.runner(user, runnerId);
        const uncool = input.uncool ?? false;
        const next = afterDeed({ level: runner.reputation ?? 0, uncool: runner.reputationUncool }, { level: input.level, uncool });
        await this.prisma.$transaction([
            this.prisma.runner.update({ where: { id: runnerId }, data: { reputation: next.level, reputationUncool: next.uncool } }),
            this.prisma.reputationEntry.create({ data: { runnerId, kind: 'deed', level: input.level, uncool, replaced: next.replaced, note: input.deed, byUserId: user.id, byName: user.name } }),
        ]);
        if (runner.ownerId !== user.id && runner.status === 'active') {
            this.chats
                ?.system(runner.ownerId!, '', [], {
                    icon: uncool ? '🐀' : '📣',
                    title: `${runner.handle}: a deed for reputation ${input.level}`,
                    lines: [input.deed, next.replaced ? `reputation now ${next.level}${next.uncool ? ', known for it the wrong way' : ''}: ${REPUTATION_REACH[next.level].toLowerCase()}` : `reputation stays ${next.level}: it's no higher.`],
                    fields: [],
                    tone: uncool ? 'red' : 'green',
                    link: { label: 'Open the Lifestyle page', path: `/runners/${runner.slug}/downtime` },
                })
                .catch((err) => this.logger.warn(`Couldn't tell ${runner.ownerId} about Reputation: ${err}`));
        }
        return this.view(user, runnerId);
    }

    /** "Have they heard of you?": Quinn rolls 1d10 for them, under their Reputation and they have */
    async heard(user: Me, runnerId: string): Promise<HeardRoll> {
        const runner = await this.runner(user, runnerId);
        if (!runner.reputation) throw new BadRequestException('With no Reputation, nobody has.');
        if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        const { total } = await this.dice.roll(user.id, '1d10', `${runner.handle}: have they heard of you? (Reputation ${runner.reputation})`);
        return { roll: total, known: total < runner.reputation };
    }
}
