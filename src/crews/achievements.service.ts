import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { goingDark } from '../shared/gig-danger';
import { Cron } from '@nestjs/schedule';
import type { Prisma } from '@prisma/client';
import { toCard } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { type DiceRoller, QuinnService } from '../dice/quinn.service';
import { rankMap } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import {
    ACHIEVEMENTS,
    type AchievementEditInput,
    type AchievementGrantInput,
    achievementOf,
    boxContents,
    type CrewAchievementsView,
    type CrewAchievementView,
    type MysteryBoxInput,
} from '../shared/achievements';
import { FASHION_STYLES } from '../shared/compendium/gear';
import type { ChatNoticeView, Me } from '../shared/schemas';

const INCLUDE = { runners: { include: { runner: true } } } satisfies Prisma.CrewAchievementInclude;
type Row = Prisma.CrewAchievementGetPayload<{ include: typeof INCLUDE }>;

const MEMBER = { include: { runner: { include: { humanityEntries: { where: { kind: 'change', amount: { gt: 0 } } }, inventoryItems: { select: { name: true } } } } } } satisfies Prisma.CrewMemberFindManyArgs;
type Member = Prisma.CrewMemberGetPayload<typeof MEMBER>['runner'];

const HIGH_LIFE = new Set(['high', 'upper']);
/** A fashion style's name as it might be written on an item: "Gang Colors" or "Gang Colours" */
const styleWords = (style: string) => [style.toLowerCase(), style.toLowerCase().replace('colors', 'colours')];

const toView = (row: Row): CrewAchievementView => {
    const a = achievementOf(row.key)!;
    const at = row.spentAt?.getTime() ?? 0;
    const by = row.spentBy ?? 'someone';
    let spent: CrewAchievementView['spent'] = null;
    if (row.spent === 'box' && row.boxRoll && row.itemRoll) {
        const c = boxContents(row.boxRoll, row.itemRoll);
        spent = { how: 'box', by, box: row.boxRoll, item: row.itemRoll, boxName: c.box, itemName: c.item, quinn: row.quinn, at };
    } else if (row.spent === 'reroll') spent = { how: 'reroll', by, at };
    return {
        id: row.id,
        key: row.key,
        name: a.name,
        requirement: a.requirement,
        runners: row.runners.map((r) => toCard(r.runner)).sort((x, y) => x.handle.localeCompare(y.handle)),
        note: row.note,
        auto: row.auto,
        at: row.createdAt.getTime(),
        spent,
    };
};

/**
 * Crew Achievements (shared/achievements.ts): the board unlocks the ones it can see for itself,
 * admins give the rest (or any), each credited to the runners who did it, whose players open its
 * Mystery Box (typed in, or rolled by Quinn) or spend it on a reroll.
 */
@Injectable()
export class AchievementsService {
    private readonly logger = new Logger(AchievementsService.name);

    constructor(
        private readonly prisma: PrismaService,
        @Optional() private readonly chats?: ChatsService,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    async list(crewId: string): Promise<CrewAchievementsView> {
        await this.detect(crewId);
        const rows = await this.prisma.crewAchievement.findMany({ where: { crewId }, include: INCLUDE, orderBy: { createdAt: 'asc' } });
        return { unlocked: rows.map(toView) };
    }

    /** Who in the crew meets each automatic Achievement now, by key */
    private meets(members: Member[]): Map<string, string[]> {
        const active = members.filter((r) => r.status === 'active');
        const found = new Map<string, string[]>();
        const put = (key: string, runners: Member[]) => runners.length && found.set(key, runners.map((r) => r.id));
        put('chippin-in', active.filter((r) => r.cyberware > 0 || r.borgware > 0));
        put('the-edge', active.filter((r) => r.humanityMax != null && r.humanityMax < 20));
        if (active.length && active.every((r) => r.lifestyle && HIGH_LIFE.has(r.lifestyle))) put('high-life', active);
        put('inner-peace', active.filter((r) => r.humanityEntries.filter((e) => /therap/i.test(e.note ?? '')).reduce((n, e) => n + e.amount, 0) >= 14));
        put('night-city-legend', active.filter((r) => (r.reputation ?? 0) >= 10 || Object.values(rankMap(r.roleRanks)).some((n) => n >= 10)));
        put('15-minutes-of-fame', active.filter((r) => (r.reputation ?? 0) >= 7));
        put(
            'clotheshorse',
            active.filter((r) => {
                const names = r.inventoryItems.map((i) => i.name.toLowerCase());
                return FASHION_STYLES.every(([style]) => styleWords(style).some((w) => names.some((n) => n.includes(w))));
            }),
        );
        return found;
    }

    /** Unlock the automatic Achievements the crew meets and doesn't have yet. How many it unlocked. */
    async detect(crewId: string): Promise<number> {
        const [crew, have] = await Promise.all([
            this.prisma.crew.findUnique({ where: { id: crewId }, select: { id: true, slug: true, members: MEMBER } }),
            this.prisma.crewAchievement.findMany({ where: { crewId }, select: { key: true } }),
        ]);
        if (!crew) return 0;
        const got = new Set(have.map((a) => a.key));
        const todo = ACHIEVEMENTS.filter((a) => a.auto && !got.has(a.key));
        if (!todo.length) return 0;
        const members = crew.members.map((m) => m.runner);
        const found = this.meets(members);
        if (!got.has('road-warrior')) {
            const ids = members.filter((r) => r.status !== 'dead').map((r) => r.id);
            const slots = ids.length
                ? await this.prisma.gigSlot.findMany({ where: { runnerId: { in: ids }, state: 'confirmed', gig: { status: 'completed', location: { contains: 'badlands', mode: 'insensitive' } } }, select: { runnerId: true } })
                : [];
            const who = [...new Set(slots.map((s) => s.runnerId!))];
            if (who.length) found.set('road-warrior', who);
        }
        // A Dangerous job they were paid for, and a Typical or Dangerous one with no combat
        const gigWork = ['payday', 'going-dark'].filter((k) => !got.has(k));
        if (gigWork.length) {
            const ids = members.map((r) => r.id);
            const slots = ids.length
                ? await this.prisma.gigSlot.findMany({
                      where: { runnerId: { in: ids }, state: 'confirmed', gig: { status: 'completed', danger: { in: ['typical', 'dangerous'] } } },
                      select: { runnerId: true, gig: { select: { id: true, danger: true, noCombat: true, rewardEb: true, rewards: { select: { runnerId: true, eb: true, share: true } }, parent: { select: { rewards: { select: { runnerId: true, eb: true, share: true } } } } } } },
                  })
                : [];
            // A team's pay can be all from its Operation
            const paid = (s: (typeof slots)[number]) => !!s.gig.rewardEb || [...s.gig.rewards, ...(s.gig.parent?.rewards ?? [])].some((r) => r.runnerId === s.runnerId && (!!r.eb || !!r.share));
            const credit = (key: string, test: (s: (typeof slots)[number]) => boolean) => {
                const who = [...new Set(slots.filter(test).map((s) => s.runnerId!))];
                if (who.length) found.set(key, who);
            };
            if (gigWork.includes('payday')) credit('payday', (s) => s.gig.danger === 'dangerous' && paid(s));
            if (gigWork.includes('going-dark')) credit('going-dark', (s) => goingDark(s.gig.danger) && s.gig.noCombat);
        }
        let made = 0;
        for (const a of todo) {
            const runners = found.get(a.key);
            if (!runners?.length) continue;
            const row = await this.prisma.crewAchievement
                .create({ data: { crewId, key: a.key, auto: true, byName: 'DEADLINE', runners: { create: runners.map((runnerId) => ({ runnerId })) } }, include: INCLUDE })
                .catch(() => null); // unlocked meanwhile
            if (!row) continue;
            made++;
            this.announce(crew, toView(row));
        }
        return made;
    }

    /** Every crew, hourly, so the row fills in without anyone opening the page */
    @Cron('17 * * * *')
    async detectAll() {
        const crews = await this.prisma.crew.findMany({ select: { id: true } });
        for (const c of crews) await this.detect(c.id).catch((err: Error) => this.logger.warn(`Couldn't check crew ${c.id}'s achievements: ${err.message}`));
    }

    private async members(crewId: string, runnerIds: string[]) {
        const rows = await this.prisma.crewMember.findMany({ where: { crewId, runnerId: { in: runnerIds } }, select: { runnerId: true } });
        if (rows.length !== new Set(runnerIds).size) throw new BadRequestException('Credit runners in the crew.');
        return [...new Set(runnerIds)];
    }

    async grant(user: Me, crewId: string, input: AchievementGrantInput): Promise<CrewAchievementView> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins give achievements.');
        const crew = await this.prisma.crew.findUnique({ where: { id: crewId }, select: { id: true, slug: true } });
        if (!crew) throw new NotFoundException('No such crew.');
        const runners = await this.members(crewId, input.runnerIds);
        if (await this.prisma.crewAchievement.findUnique({ where: { crewId_key: { crewId, key: input.key } } })) throw new ConflictException('The crew has that one already.');
        const row = await this.prisma.crewAchievement.create({
            data: { crewId, key: input.key, note: input.note ?? '', byUserId: user.id, byName: user.name, runners: { create: runners.map((runnerId) => ({ runnerId })) } },
            include: INCLUDE,
        });
        const view = toView(row);
        this.announce(crew, view);
        return view;
    }

    private async row(crewId: string, id: string) {
        const row = await this.prisma.crewAchievement.findFirst({ where: { id, crewId }, include: INCLUDE });
        if (!row) throw new NotFoundException('No such achievement.');
        return row;
    }

    /** An admin changing who it's credited to, or its note */
    async edit(user: Me, crewId: string, id: string, input: AchievementEditInput): Promise<CrewAchievementView> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins change achievements.');
        const row = await this.row(crewId, id);
        const runners = await this.members(crewId, input.runnerIds);
        // Whoever used it stays credited, in the crew or not
        if (row.spentById && row.runners.some((r) => r.runnerId === row.spentById) && !runners.includes(row.spentById)) runners.push(row.spentById);
        const updated = await this.prisma.crewAchievement.update({
            where: { id },
            data: { note: input.note ?? '', runners: { deleteMany: {}, create: runners.map((runnerId) => ({ runnerId })) } },
            include: INCLUDE,
        });
        return toView(updated);
    }

    async revoke(user: Me, crewId: string, id: string): Promise<void> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins take achievements back.');
        const row = await this.row(crewId, id);
        await this.prisma.crewAchievement.delete({ where: { id: row.id } });
    }

    /** The credited runner using it, played by `user` (or an admin for them) */
    private async user(user: Me, row: Row, runnerId: string) {
        if (row.spent) throw new ConflictException('That one has been used already.');
        const credit = row.runners.find((r) => r.runnerId === runnerId);
        if (!credit) throw new BadRequestException('Only a runner it is credited to can use it.');
        if (!user.isAdmin && credit.runner.ownerId !== user.id) throw new ForbiddenException('Only its runners’ players can use it.');
        return credit.runner;
    }

    /** Open its Mystery Box: the rolls typed in, or (both left out) rolled by Quinn */
    async open(user: Me, crewId: string, id: string, input: MysteryBoxInput): Promise<CrewAchievementView> {
        const row = await this.row(crewId, id);
        const runner = await this.user(user, row, input.runnerId);
        let box = input.box ?? null;
        let item = input.item ?? null;
        const quinn = box == null && item == null;
        if (quinn) {
            if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
            const name = achievementOf(row.key)!.name;
            box = (await this.dice.roll(user.id, '1d10', `${runner.handle}: Mystery Box for ${name}`)).total;
            item = (await this.dice.roll(user.id, '1d6', `${runner.handle}: what's in ${boxContents(box, 1).box}`)).total;
        } else if (box == null || item == null) throw new BadRequestException('Enter both rolls, or neither for Quinn to roll them.');
        const done = await this.prisma.crewAchievement.updateMany({
            where: { id, spent: null },
            data: { spent: 'box', spentById: runner.id, spentBy: runner.handle, boxRoll: box, itemRoll: item, quinn, spentAt: new Date() },
        });
        if (!done.count) throw new ConflictException('That one has been used already.');
        const view = toView(await this.row(crewId, id));
        const s = view.spent as Extract<CrewAchievementView['spent'], { how: 'box' }>;
        const crew = await this.prisma.crew.findUniqueOrThrow({ where: { id: crewId }, select: { id: true, slug: true } });
        this.post(crew, {
            icon: '🎁',
            title: `${runner.handle} opened a mystery box`,
            lines: [`for ${view.name}: ${s.boxName}, with ${s.itemName} inside.`],
            fields: [{ name: 'Rolls', value: `${box} then ${item}${quinn ? ', by Quinn' : ''}` }],
            tone: 'green',
            link: { label: 'Open achievements', path: `/crews/${crew.slug}/achievements` },
        });
        return view;
    }

    /** Spend it on a reroll instead */
    async reroll(user: Me, crewId: string, id: string, runnerId: string): Promise<CrewAchievementView> {
        const row = await this.row(crewId, id);
        const runner = await this.user(user, row, runnerId);
        const done = await this.prisma.crewAchievement.updateMany({ where: { id, spent: null }, data: { spent: 'reroll', spentById: runner.id, spentBy: runner.handle, spentAt: new Date() } });
        if (!done.count) throw new ConflictException('That one has been used already.');
        return toView(await this.row(crewId, id));
    }

    private announce(crew: { id: string; slug: string }, a: CrewAchievementView) {
        this.post(crew, {
            icon: '🏆',
            title: `achievement unlocked: ${a.name}`,
            lines: [a.requirement, `credited to ${a.runners.map((r) => r.handle).join(', ')}, who can open its mystery box.`],
            fields: [],
            tone: 'yellow',
            link: { label: 'Open achievements', path: `/crews/${crew.slug}/achievements` },
        });
    }

    private post(crew: { id: string }, notice: ChatNoticeView) {
        this.chats?.announce(crew.id, notice).catch((err) => this.logger.warn(`Couldn't post to crew ${crew.id}'s chat: ${err}`));
    }
}
