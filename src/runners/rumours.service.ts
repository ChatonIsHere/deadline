import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import type { Prisma, Runner } from '@prisma/client';
import { ChatsService } from '../chats/chats.service';
import { type DiceRoller, QuinnService } from '../dice/quinn.service';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import {
    heardTexts,
    MEDIA_ROLE,
    pickRumour,
    readTexts,
    RUMOUR_LEVEL,
    type RumourCheckView,
    type RumourInput,
    type RumourLevel,
    type RumourRollInput,
    type RumourView,
    type RunnerRumoursView,
} from '../shared/rumours';
import type { Me } from '../shared/schemas';

const isMedia = (r: Pick<Runner, 'role' | 'extraRoles'>) => r.role === MEDIA_ROLE || stringList(r.extraRoles).includes(MEDIA_ROLE);
const credibilityOf = (r: Pick<Runner, 'roleRanks'>) => rankMap(r.roleRanks)[MEDIA_ROLE] ?? 0;
const toldOf = (value: Prisma.JsonValue): RumourCheckView['told'] => (value && typeof value === 'object' && !Array.isArray(value) && typeof value.rumourId === 'string' ? { rumourId: value.rumourId, level: value.level as RumourLevel } : null);

/**
 * Media rumours (shared/rumours.ts). Admins keep them. Twice a week each Media runner gets a check:
 * their player rolls 1d10 (or Quinn does), the board adds their Credibility and tells them the one
 * rumour with the highest DV they beat that they haven't heard that much of.
 */
@Injectable()
export class RumoursService {
    private readonly logger = new Logger(RumoursService.name);

    constructor(
        private readonly prisma: PrismaService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    // The admins' side

    async list(user: Me): Promise<RumourView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.rumour.findMany({ include: { heard: { include: { runner: { select: { handle: true } } } } }, orderBy: { createdAt: 'desc' } });
        return rows.map((r) => ({
            id: r.id,
            title: r.title,
            texts: readTexts(r.texts),
            runnerIds: stringList(r.runnerIds),
            active: r.active,
            heard: r.heard.map((h) => ({ runnerId: h.runnerId, handle: h.runner.handle, level: h.level as RumourLevel, at: h.heardAt.getTime() })),
            at: r.createdAt.getTime(),
        }));
    }

    async save(user: Me, id: string | null, input: RumourInput): Promise<RumourView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const data = { title: input.title, texts: readTexts(input.texts), runnerIds: input.runnerIds ?? [], active: input.active ?? true };
        if (id) {
            const { count } = await this.prisma.rumour.updateMany({ where: { id }, data });
            if (!count) throw new NotFoundException('No such rumour.');
        } else await this.prisma.rumour.create({ data: { ...data, createdBy: user.id } });
        return this.list(user);
    }

    async remove(user: Me, id: string): Promise<RumourView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        await this.prisma.rumour.deleteMany({ where: { id } });
        return this.list(user);
    }

    // The runner's side

    private async media(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
        if (!isMedia(runner)) throw new BadRequestException('Only Media hear rumours this way.');
        return runner;
    }

    async view(user: Me, runnerId: string): Promise<RunnerRumoursView> {
        const runner = await this.media(user, runnerId);
        const [checks, heard] = await Promise.all([
            this.prisma.rumourCheck.findMany({ where: { runnerId }, orderBy: { createdAt: 'desc' }, take: 8 }),
            this.prisma.rumourHeard.findMany({ where: { runnerId }, include: { rumour: true }, orderBy: { heardAt: 'desc' } }),
        ]);
        return {
            credibility: credibilityOf(runner),
            checks: checks.map((c) => ({ id: c.id, at: c.createdAt.getTime(), roll: c.roll, credibility: c.credibility, told: toldOf(c.told), quinn: c.quinn })),
            heard: heard.map((h) => ({ id: h.rumourId, level: h.level as RumourLevel, texts: heardTexts(readTexts(h.rumour.texts), h.level as RumourLevel), at: h.heardAt.getTime() })),
        };
    }

    /** What the runner can still hear more of */
    private async open(runnerId: string) {
        const [rumours, heard] = await Promise.all([this.prisma.rumour.findMany({ where: { active: true }, orderBy: { createdAt: 'asc' } }), this.prisma.rumourHeard.findMany({ where: { runnerId } })]);
        return rumours
            .filter((r) => {
                const only = stringList(r.runnerIds);
                return !only.length || only.includes(runnerId);
            })
            .map((r) => ({ id: r.id, texts: readTexts(r.texts), heard: (heard.find((h) => h.rumourId === r.id)?.level as RumourLevel | undefined) ?? null }));
    }

    /** A check rolled: typed in, or by Quinn. Tells them the rumour it beats, if any */
    async roll(user: Me, runnerId: string, checkId: string, input: RumourRollInput): Promise<RunnerRumoursView> {
        const runner = await this.media(user, runnerId);
        const check = await this.prisma.rumourCheck.findFirst({ where: { id: checkId, runnerId } });
        if (!check) throw new NotFoundException('No such check.');
        if (check.roll !== null) throw new ConflictException('That check is rolled already.');
        const credibility = credibilityOf(runner);
        let roll = input.roll ?? null;
        const quinn = roll === null;
        if (quinn) {
            if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
            roll = (await this.dice.roll(user.id, '1d10', `${runner.handle}: rumours (Credibility ${credibility})`)).total;
        }
        const picked = pickRumour(await this.open(runnerId), credibility + roll!);
        const { count } = await this.prisma.rumourCheck.updateMany({
            where: { id: check.id, roll: null },
            data: { roll, credibility, quinn, rolledAt: new Date(), told: picked ? { rumourId: picked.rumour.id, level: picked.level } : undefined },
        });
        if (!count) throw new ConflictException('That check is rolled already.');
        if (picked) await this.prisma.rumourHeard.upsert({ where: { rumourId_runnerId: { rumourId: picked.rumour.id, runnerId } }, create: { rumourId: picked.rumour.id, runnerId, level: picked.level }, update: { level: picked.level, heardAt: new Date() } });
        return this.view(user, runnerId);
    }

    /** Twice a week, Monday and Thursday evening: a check for each Media runner with something left to hear */
    @Cron('0 18 * * 1,4')
    async ask(now = Date.now()): Promise<number> {
        const slot = new Date(now).toISOString().slice(0, 10);
        const runners = (await this.prisma.runner.findMany({ where: { status: 'active', ownerId: { not: null } } })).filter(isMedia);
        let asked = 0;
        for (const r of runners) {
            const open = await this.open(r.id);
            // Nothing they could hear more of, even on a 10
            if (!pickRumour(open, credibilityOf(r) + 10)) continue;
            const made = await this.prisma.rumourCheck.create({ data: { runnerId: r.id, slot } }).catch(() => null);
            if (!made) continue;
            asked++;
            this.chats
                ?.system(r.ownerId!, '', [], {
                    icon: '📡',
                    title: `${r.handle}: rumours on the wind`,
                    lines: [`roll 1d10 for credibility (${credibilityOf(r)}): beat a rumour's DV (${Object.values(RUMOUR_LEVEL).map((l) => l.dv).join(', ')}) and you hear it.`],
                    fields: [],
                    tone: 'cyan',
                    link: { label: 'Roll it', path: `/runners/${r.slug}/downtime` },
                })
                .catch((err) => this.logger.warn(`Couldn't tell ${r.ownerId} about a rumour check: ${err}`));
        }
        return asked;
    }
}
