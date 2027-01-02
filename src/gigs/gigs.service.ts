import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { type Gig, Prisma, type Runner } from '@prisma/client';
import { Once } from 'necord';
import { PrefsService } from '../auth/prefs.service';
import { ChatsService } from '../chats/chats.service';
import { config } from '../config';
import { forTeam, GigPostService, type Note } from '../discord/gig-post.service';
import { MembersService } from '../discord/members.service';
import { linked, NotifyService } from '../discord/notify.service';
import { type Said, voice } from '../discord/voice';
import { LibraryService } from '../library/library.service';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { orderedRoles } from '../shared/roles';
import { canCreateGig, canDeleteGig, canEditGig, canSeeGig, NEXT_STATUSES } from '../shared/permissions';
import { DEFAULT_FIXER_CUT, type GigDraftInput, isLive, gigInput, type GigInput, type GigStatus, type GigView, LIVE_STATUSES, type Me, type MySignups, OLD_GIGS_PAGE, type OldGigs, objectivesRevealed, type RunnerCard, type RunnerState } from '../shared/schemas';
import { gigRef, gigRefPrefix, isUuid } from '../shared/slug';
import { SettingsService } from '../settings/settings.service';
import { checkCount, checkEb, until } from '../limits';
import { confirmDeadline, sessionWork, tooLateToAsk } from './sessions';
import { diffSlots, fillFromReserves, pickSlot, shiftToCrewSlots, slotGroups, spareChanges, unlimitedGroups } from './slots';

export const ACTIVE = LIVE_STATUSES;
/** Finished gigs: the board gets the newest OLD_GIGS_PAGE of them, and older ones on request. */
const DONE_STATUSES: GigStatus[] = ['completed', 'cancelled'];
/** Newest first, the id breaking ties so pages never overlap. */
const GIG_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] satisfies Prisma.GigOrderByWithRelationInput[];
const SWEEP_MS = 6 * 60 * 60 * 1000;
/** How often reminders, nudges and no-response drops are checked. */
const CLOCK_MS = 60 * 1000;
const HOUR = 60 * 60 * 1000;

/** A slot's fields for a runner who has just been asked to confirm. */
const asked = () => ({ state: 'awaiting' as const, askedAt: new Date(), nudged: false, confirmedAt: null });
/** A slot's fields for a runner who is coming, as of now. */
const confirmedNow = () => ({ state: 'confirmed' as const, confirmedAt: new Date() });
/** A slot's fields once its runner is gone. */
const emptied = { userId: null, runnerId: null, state: 'interested' as const, askedAt: null, nudged: false, confirmedAt: null };

/** A runner's fields a card needs (toCard), so a list of gigs doesn't carry whole runner rows. */
export const CARD_SELECT = {
    id: true,
    slug: true,
    handle: true,
    role: true,
    extraRoles: true,
    roleOrder: true,
    roleRanks: true,
    imageId: true,
    tagline: true,
    ownerId: true,
    status: true,
} as const satisfies Prisma.RunnerSelect;
type CardRunner = Pick<Runner, keyof typeof CARD_SELECT>;

/** What a gig's own view needs: a normal one, or a team of an Operation. */
const OWN_INCLUDE = {
    objectives: { orderBy: { position: 'asc' } },
    slots: { include: { crew: { select: { id: true, name: true } }, runner: { select: CARD_SELECT } }, orderBy: { position: 'asc' } },
    reserves: { include: { runner: { select: CARD_SELECT } }, orderBy: { joinedAt: 'asc' } },
    rewards: { include: { runner: { select: CARD_SELECT } } },
    crewHq: { include: { crew: { select: { id: true, slug: true, name: true, imageId: true } } }, orderBy: { createdAt: 'asc' } },
    fixerRunner: { select: { handle: true, fixerAlias: true, imageId: true, ownerId: true, fixerCut: true } },
    parent: { select: { id: true, name: true, status: true, threadId: true, hideDebriefs: true, debriefsShown: true } },
} as const satisfies Prisma.GigInclude;
/** Everything a gig's view needs, in one query: with its teams, when it's an Operation. */
const GIG_INCLUDE = {
    ...OWN_INCLUDE,
    teams: { include: OWN_INCLUDE, orderBy: [{ teamPosition: 'asc' }, { createdAt: 'asc' }] },
    intel: { orderBy: { createdAt: 'asc' } },
} as const satisfies Prisma.GigInclude;
type OwnRow = Prisma.GigGetPayload<{ include: typeof OWN_INCLUDE }>;
type GigRow = OwnRow & Partial<Pick<Prisma.GigGetPayload<{ include: typeof GIG_INCLUDE }>, 'teams' | 'intel'>>;
/** Gigs as the board lists them: a team shows on its Operation, not by itself. */
const LISTED = { operationId: null } as const;
/** A team's name as a gig: what its chat, its pay and its runners' histories call it. */
export const teamGigName = (operation: string, team: string) => `${operation}: ${team}`;
/** A viewer's ratings of gigs' fixers, by gig, fetched once for a list */
type Ratings = Map<string, { stars: number; comment: string | null }>;

export const toCard = (r: CardRunner): RunnerCard => ({
    id: r.id,
    slug: r.slug,
    handle: r.handle,
    role: r.role,
    extraRoles: stringList(r.extraRoles),
    roles: orderedRoles({ role: r.role, extraRoles: stringList(r.extraRoles), roleOrder: stringList(r.roleOrder) }),
    ranks: rankMap(r.roleRanks),
    imageId: r.imageId,
    tagline: r.tagline,
    ownerId: r.ownerId,
    status: r.status,
});

/**
 * Every change to a gig goes through here, from the web and from Discord buttons.
 * Players sign up with one of their runners; the player (userId) is who gets DMs and
 * the "one runner per player" check, the runner is who shows on the gig.
 */
@Injectable()
export class GigsService {
    private readonly logger = new Logger(GigsService.name);
    /** Post updates per gig, run one at a time so an older state never lands last. */
    private readonly postQueue = new Map<string, Promise<void>>();
    /** When each player last pulled out of each gig ("gig:user"), for REJOIN_COOLDOWN_MINUTES. Forgotten on restart. */
    private readonly leftAt = new Map<string, number>();
    private readonly timers: NodeJS.Timeout[] = [];

    constructor(
        private readonly prisma: PrismaService,
        private readonly members: MembersService,
        private readonly posts: GigPostService,
        private readonly settings: SettingsService,
        private readonly library: LibraryService,
        private readonly prefs: PrefsService,
        private readonly notify: NotifyService,
        /** The gig's chat follows its slots. Left out in tests that don't need it. */
        @Optional() private readonly chats?: ChatsService,
    ) {}

    /**
     * The board: every gig that isn't finished, and the newest OLD_GIGS_PAGE finished ones.
     * Older finished gigs come a page at a time from old().
     */
    async list(user: Me): Promise<GigView[]> {
        const [current, done] = await Promise.all([
            this.prisma.gig.findMany({ where: { ...LISTED, status: { notIn: DONE_STATUSES } }, include: GIG_INCLUDE, orderBy: GIG_ORDER }),
            this.prisma.gig.findMany({ where: { ...LISTED, status: { in: DONE_STATUSES } }, include: GIG_INCLUDE, orderBy: GIG_ORDER, take: OLD_GIGS_PAGE }),
        ]);
        const rows = [...current, ...done].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1));
        return this.views(user, rows);
    }

    /**
     * Finished gigs older than the gig `before` (the oldest one the board has), newest first, a
     * page at a time; or with `q`, the finished gigs whose name, fixer or location has it in.
     */
    async old(user: Me, { before, q }: { before?: string; q?: string }): Promise<OldGigs> {
        const search = q?.trim();
        const where: Prisma.GigWhereInput = {
            ...LISTED,
            status: { in: DONE_STATUSES },
            ...(search ? { OR: (['name', 'fixerName', 'location'] as const).map((k) => ({ [k]: { contains: search, mode: 'insensitive' as const } })) } : {}),
        };
        const after = before && !search && isUuid(before) ? await this.prisma.gig.findUnique({ where: { id: before.toLowerCase() }, select: { id: true } }) : null;
        const rows = await this.prisma.gig.findMany({ where, include: GIG_INCLUDE, orderBy: GIG_ORDER, take: OLD_GIGS_PAGE + 1, ...(after ? { cursor: { id: after.id }, skip: 1 } : {}) });
        return { gigs: await this.views(user, rows.slice(0, OLD_GIGS_PAGE)), more: rows.length > OLD_GIGS_PAGE };
    }

    private async views(user: Me, rows: GigRow[]): Promise<GigView[]> {
        const visible = rows.filter((g) => canSeeGig(user, g));
        const ratings = await this.ratingsOf(user.id, visible.flatMap((g) => [g, ...(g.teams ?? [])]));
        return Promise.all(visible.map((g) => this.toView(g, user, ratings)));
    }

    /**
     * A gig's ID from a URL part: its link ("3f2a9c1b-overzealous-squanch", matched on the
     * UUID start, so renames don't break old links) or its full UUID.
     */
    async resolve(ref: string): Promise<string> {
        if (isUuid(ref)) {
            const gig = await this.prisma.gig.findUnique({ where: { id: ref.toLowerCase() }, select: { id: true } });
            if (gig) return gig.id;
        }
        const prefix = gigRefPrefix(ref);
        if (prefix) {
            const [gig] = await this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM gigs WHERE id::text LIKE ${`${prefix}%`} LIMIT 1`;
            if (gig) return gig.id;
        }
        throw new NotFoundException('No such gig.');
    }

    async get(user: Me, ref: string): Promise<GigView> {
        const gig = await this.view(await this.resolve(ref), user);
        if (!canSeeGig(user, { ...gig, createdBy: gig.createdBy.id })) throw new NotFoundException();
        return gig;
    }

    async create(user: Me, input: GigInput): Promise<GigView> {
        if (!canCreateGig(user)) throw new ForbiddenException();
        const status: GigStatus = user.isAdmin ? 'open' : 'pending';
        if (status === 'pending') await this.checkPending(user);
        const { objectives, slots, ...fields } = await this.prepare(user, input);

        const id = await this.prisma.$transaction(async (tx) => {
            const gig = await tx.gig.create({ data: { ...fields, status, createdBy: user.id }, select: { id: true } });
            await this.writeObjectives(tx, gig.id, objectives);
            await this.writeSlots(tx, gig.id, slots);
            return gig.id;
        });

        await this.library.refreshUsage([fields.imageId]);
        this.announceSent(user, id, status, fields);
        return this.view(id, user);
    }

    /** Posts a gig that just went live, or tells the admins one is waiting for them. */
    private announceSent(user: Me, id: string, status: GigStatus, gig: { name: string; fixerName: string }) {
        if (status === 'open') {
            this.post(id, { after: (view) => this.announce(view, user.id) });
        } else {
            this.post(id);
            const admins = this.members.admins().filter((a) => a !== user.id);
            this.notify.fire('approvals', admins, linked(voice.needsApproval(gig.name, gig.fixerName), 'Review it', boardLink({ id, name: gig.name })));
        }
    }

    /** Saves a new draft. Only the name has to be there yet. */
    async createDraft(user: Me, input: GigDraftInput): Promise<GigView> {
        if (!canCreateGig(user)) throw new ForbiddenException();
        if (!user.isAdmin) {
            const drafts = await this.prisma.gig.count({ where: { ...LISTED, createdBy: user.id, status: 'draft' } });
            checkCount(drafts, config.MAX_DRAFTS, `that's ${config.MAX_DRAFTS} drafts, the most you can have. send or delete one first.`);
        }
        const { objectives, slots, ...fields } = await this.prepareDraft(user, input);
        const id = await this.prisma.$transaction(async (tx) => {
            const gig = await tx.gig.create({ data: { ...fields, status: 'draft', createdBy: user.id }, select: { id: true } });
            await this.writeObjectives(tx, gig.id, objectives);
            await this.writeSlots(tx, gig.id, slots);
            return gig.id;
        });
        await this.library.refreshUsage([fields.imageId]);
        return this.view(id, user);
    }

    async updateDraft(user: Me, id: string, input: GigDraftInput): Promise<GigView> {
        const gig = await this.whole(id);
        if (!canEditGig(user, gig)) throw new ForbiddenException();
        if (gig.status !== 'draft') throw new BadRequestException('That gig is not a draft any more.');
        const { objectives, slots, ...fields } = await this.prepareDraft(user, input);
        await this.prisma.$transaction(async (tx) => {
            await tx.gig.update({ where: { id }, data: fields });
            await this.writeParts(tx, gig, objectives, slots);
        });
        await this.library.refreshUsage([fields.imageId, gig.imageId]);
        return this.view(id, user);
    }

    /**
     * Sends a draft on, once it's complete. A fixer's goes to the admins for approval. An admin
     * sending one is the approval, so it posts, and a fixer whose draft it was gets told.
     */
    async send(user: Me, id: string): Promise<GigView> {
        const gig = await this.draftRow(id);
        if (!canEditGig(user, gig)) throw new ForbiddenException();
        if (gig.status !== 'draft') throw new BadRequestException('That gig is not a draft any more.');

        const { objectives: _, slots: __, ...fields } = await this.prepare(user, this.readyToSend(gig));
        const status: GigStatus = user.isAdmin ? 'open' : 'pending';
        if (status === 'pending') await this.checkPending(user);
        // Only one send can win, so a double click (or the schedule firing at the same moment) can't post it twice
        const { count } = await this.prisma.gig.updateMany({ where: { id, status: 'draft' }, data: { ...fields, status, postAt: null, postBy: null } });
        if (!count) throw new BadRequestException('That gig is not a draft any more.');
        if (gig.operation) await this.prisma.$transaction((tx) => this.syncTeams(tx, id, 'draft'));

        await this.library.refreshUsage([fields.imageId, gig.imageId]);
        this.announceSent(user, id, status, fields);
        if (status === 'open' && gig.createdBy !== user.id) {
            this.notify.fire('fixerApprovals', [gig.createdBy], linked(voice.gigApproved(fields.name), 'Open on board', boardLink({ id, name: fields.name })));
        }
        return this.view(id, user);
    }

    /**
     * Schedules a draft to post by itself, as the admin scheduling it, or stops that with null.
     * It has to be ready to post now, so it doesn't fail when the time comes. It can still be
     * edited meanwhile; if that leaves it unpostable, the admin hears why when it's due.
     */
    async schedule(user: Me, id: string, postAt: number | null): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const gig = await this.draftRow(id);
        if (gig.status !== 'draft') throw new BadRequestException('Only drafts can be scheduled.');
        if (postAt !== null) {
            if (postAt <= Date.now()) throw new BadRequestException('Pick a time in the future. To post it now, post it.');
            if (postAt > Date.now() + 366 * 24 * 60 * 60 * 1000) throw new BadRequestException('Pick a time within the next year.');
            this.readyToSend(gig);
        }
        const { count } = await this.prisma.gig.updateMany({
            where: { id, status: 'draft' },
            data: postAt === null ? { postAt: null, postBy: null } : { postAt: new Date(postAt), postBy: user.id },
        });
        if (!count) throw new BadRequestException('That gig is not a draft any more.');
        return this.view(id, user);
    }

    /** Posts the scheduled drafts that are due. One that can't post goes back to a plain draft, and its admin is told why. */
    async postScheduled(now = Date.now()) {
        const due = await this.prisma.gig.findMany({ where: { status: 'draft', postAt: { lte: new Date(now) } }, select: { id: true, name: true, postBy: true } });
        for (const gig of due) {
            const by = gig.postBy ? await this.members.me(gig.postBy) : null;
            try {
                if (!by?.isAdmin) throw new ForbiddenException("Whoever scheduled it isn't an admin any more.");
                await this.send(by, gig.id);
                this.logger.log(`Posted scheduled gig ${gig.id}`);
            } catch (err) {
                await this.prisma.gig.updateMany({ where: { id: gig.id, status: 'draft' }, data: { postAt: null, postBy: null } });
                const reason = err instanceof Error ? err.message : String(err);
                this.logger.warn(`Scheduled gig ${gig.id} didn't post: ${reason}`);
                if (gig.postBy) await this.members.dm([gig.postBy], linked(voice.scheduleFailed(gig.name, reason), 'Open on board', boardLink(gig)));
            }
        }
    }

    private draftRow(id: string) {
        return this.prisma.gig
            .findUnique({ where: { id }, include: { objectives: { orderBy: { position: 'asc' } }, slots: true, teams: { select: { teamName: true, slots: true }, orderBy: { teamPosition: 'asc' } } } })
            .then((gig) => (gig && !gig.operationId ? gig : Promise.reject(new NotFoundException('No such gig.'))));
    }

    /** A draft as a complete gig, or why it can't be posted yet. */
    private readyToSend(gig: NonNullable<Awaited<ReturnType<GigsService['draftRow']>>>): GigInput {
        if (gig.operation && !gig.teams.length) throw new BadRequestException('Not ready to send. It needs at least one team.');
        const empty = gig.teams.find((t) => !t.slots.length);
        if (empty) throw new BadRequestException(`Not ready to send. ${empty.teamName} has no slots.`);
        const checked = gigInput.safeParse({
            name: gig.name,
            fixerName: gig.fixerName,
            fixerRunnerId: gig.fixerRunnerId,
            location: gig.location,
            type: gig.type,
            brief: gig.brief,
            primaryObjective: stringList(gig.primaryObjective),
            pay: gig.pay,
            splitPay: gig.splitPay,
            danger: gig.danger,
            imageId: gig.imageId,
            objectives: gig.objectives.map((o) => ({ text: o.text, bonus: o.bonus, each: o.each, hidden: o.hidden })),
            // An Operation's slots are its teams', checked above
            slots: gig.operation ? [{ crewId: null, count: 1 }] : slotGroups(gig.slots),
        });
        if (!checked.success) {
            const issue = checked.error.issues[0];
            throw new BadRequestException(`Not ready to send. ${String(issue.path[0] ?? 'form')}: ${issue.message}`);
        }
        return checked.data;
    }

    /** Heads-ups for people watching for new gigs, once the post is up so they can open it. Not to `by`, who put it live. */
    private async announce(view: GigView, by: string) {
        const audience = (await this.notify.newGigAudience(view)).filter((u) => u !== by);
        if (audience.length) await this.members.dm(audience, await this.posts.newGigMessage(view));
    }

    async update(user: Me, id: string, input: GigInput): Promise<GigView> {
        const gig = await this.whole(id);
        if (!canEditGig(user, gig)) throw new ForbiddenException();
        const { objectives, slots, ...fields } = await this.prepare(user, input);

        await this.prisma.$transaction(async (tx) => {
            await tx.gig.update({ where: { id }, data: fields });
            await this.writeParts(tx, gig, objectives, slots);
        });

        await this.library.refreshUsage([fields.imageId, gig.imageId]);
        // More slots can mean room for reserves
        await this.afterRemoval(id);
        // Its teams' chats go by its name, and have its fixer in
        if (gig.operation) this.refresh(await this.teamIds(id));
        return this.view(id, user);
    }

    async delete(user: Me, id: string) {
        const gig = await this.whole(id);
        if (!canDeleteGig(user, gig)) throw new ForbiddenException();
        const intel = await this.prisma.gigIntel.findMany({ where: { gigId: id }, select: { imageId: true } });
        await this.prisma.gig.delete({ where: { id } });
        await this.library.refreshUsage([gig.imageId, ...intel.map((i) => i.imageId)]);
    }

    async approve(user: Me, id: string, approved: boolean): Promise<GigView> {
        const gig = await this.whole(id);
        if (!user.isAdmin) throw new ForbiddenException();
        if (gig.status !== 'pending') throw new BadRequestException('Only pending gigs can be approved or rejected.');

        const { count } = await this.prisma.gig.updateMany({ where: { id, status: 'pending' }, data: { status: approved ? 'open' : 'rejected' } });
        if (!count) throw new BadRequestException('Another admin answered this one first.');
        if (gig.operation) await this.prisma.$transaction((tx) => this.syncTeams(tx, id, 'pending'));
        if (approved) this.post(id, { after: (view) => this.announce(view, user.id) });
        else this.post(id);
        if (gig.createdBy !== user.id) {
            this.notify.fire('fixerApprovals', [gig.createdBy], linked(approved ? voice.gigApproved(gig.name) : voice.gigRejected(gig.name), 'Open on board', boardLink(gig)));
        }
        return this.view(id, user);
    }

    /** Lock or reopen sign-ups, or cancel. Completing goes through DebriefService. */
    async setStatus(user: Me, id: string, status: GigStatus): Promise<GigView> {
        const gig = await this.row(id);
        if (!user.isAdmin) throw new ForbiddenException();
        if (status === 'completed') throw new BadRequestException('Complete a gig with its debrief form.');
        if (!NEXT_STATUSES[gig.status].includes(status)) throw new BadRequestException(`Can't go from ${gig.status} to ${status}.`);

        // An Operation takes its teams with it. A team can lock or pull out by itself, but not open up while the rest is locked
        const teams = gig.operation ? await this.teamIds(id) : [];
        await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, gig.operationId ?? id);
            if (gig.operationId) {
                const operation = await tx.gig.findUniqueOrThrow({ where: { id: gig.operationId } });
                if (!ACTIVE.includes(operation.status)) throw new BadRequestException(voice.notActive);
                if (status === 'open' && operation.status !== 'open') throw new BadRequestException('Sign-ups are locked for the whole Operation. Reopen those first.');
            }
            if (status === 'cancelled' && gig.operation && (await tx.gig.count({ where: { operationId: id, status: 'completed' } }))) {
                throw new BadRequestException("A team has already played this one, so it can't be cancelled. Cancel the teams still to go, then pay out.");
            }
            const { count } = await tx.gig.updateMany({ where: { id, status: gig.status }, data: { status } });
            if (!count) throw new BadRequestException('Someone else just changed this gig. Look again.');
            if (gig.operation) await tx.gig.updateMany({ where: { operationId: id, status: { in: ACTIVE } }, data: { status } });
        });
        if (status === 'cancelled') {
            const players = (await this.playersOn([id, ...teams])).filter((p) => p !== user.id);
            await this.clearReserves([id, ...teams]);
            this.notify.fire('gigUpdates', players, linked(voice.gigCancelled(gig.name), 'Open on board', boardLink(gig)));
        }
        this.post(id, { note: voice.statusChanged[status] });
        // Their chats close with it, or open again
        this.refresh(teams);
        return this.view(id, user);
    }

    /** Players with a runner in a slot or on the reserves. */
    private async playersOn(ids: string[]): Promise<string[]> {
        const [slots, reserves] = await Promise.all([
            this.prisma.gigSlot.findMany({ where: { gigId: { in: ids }, userId: { not: null } }, select: { userId: true } }),
            this.prisma.gigReserve.findMany({ where: { gigId: { in: ids } }, select: { userId: true } }),
        ]);
        return [...new Set([...slots.map((s) => s.userId!), ...reserves.map((r) => r.userId)])];
    }

    /** An Operation's teams, in order. */
    async teamIds(id: string): Promise<string[]> {
        return (await this.prisma.gig.findMany({ where: { operationId: id }, select: { id: true }, orderBy: { teamPosition: 'asc' } })).map((t) => t.id);
    }

    /** A gig to change as a whole. A team isn't one: what it shares is changed on its Operation. */
    private async whole(id: string) {
        const gig = await this.row(id);
        if (gig.operationId) throw new BadRequestException("That's a team. Change it from its Operation.");
        return gig;
    }

    /** A gig's own slots and secondary objectives. An Operation has none: they're its teams', which take what they share from it instead. */
    private async writeParts(tx: Tx, gig: { id: string; operation: boolean }, objectives: GigInput['objectives'], slots: GigInput['slots']) {
        if (gig.operation) return this.syncTeams(tx, gig.id);
        await tx.gigObjective.deleteMany({ where: { gigId: gig.id } });
        await this.writeObjectives(tx, gig.id, objectives);
        await this.writeSlots(tx, gig.id, slots);
    }

    /** Copies what an Operation's teams share onto them. `from`: teams at this status move to the Operation's (it's been sent, or approved). Finished teams only follow its name. */
    async syncTeams(tx: Tx, id: string, from?: GigStatus) {
        const g = await tx.gig.findUniqueOrThrow({ where: { id }, include: { teams: { select: { id: true, teamName: true, status: true } } } });
        for (const t of g.teams) {
            const over = DONE_STATUSES.includes(t.status);
            await tx.gig.update({ where: { id: t.id }, data: { name: teamGigName(g.name, t.teamName!), ...(!over && sharedWithTeams(g)), ...(from === t.status && { status: g.status }) } });
        }
    }

    /** A finished gig has no one waiting for a slot. */
    async clearReserves(ids: string[], db: PrismaService | Tx = this.prisma) {
        await db.gigReserve.deleteMany({ where: { gigId: { in: ids } } });
    }

    // Runners and sessions
    //
    // Before a session time is set, joining marks a runner interested and takes a slot.
    // Once a time is set, everyone in a slot is asked to confirm (awaiting) and new
    // runners are confirmed as they join. Full gigs put people on reserves, and any
    // slot that frees up goes to the oldest reserve who can take it.

    /**
     * A player signs up (from the post's button or the web). Confirms them if they were
     * asked to. A player with several runners has to say which one.
     */
    async join(userId: string, id: string, runnerId?: string): Promise<Said> {
        const me = await this.members.me(userId);
        if (!me?.isEdgerunner) throw new ForbiddenException(voice.notRunner);
        const gig = await this.row(id);
        if (gig.operation) throw new BadRequestException('pick which team to join.');

        const slot = await this.slotOf(id, userId);
        if (slot?.state === 'awaiting') return this.confirm(userId, id);
        if (gig.status !== 'open') throw new BadRequestException(voice.notOpen);
        // Pulling out and straight back in edits the post every time
        const left = this.leftAt.get(`${id}:${userId}`);
        const back = left && config.REJOIN_COOLDOWN_MINUTES ? left + config.REJOIN_COOLDOWN_MINUTES * 60_000 : 0;
        if (!slot && !me.isAdmin && back > Date.now()) throw new BadRequestException(`you pulled out of this one a moment ago. you can sign up again ${until(back)}.`);
        // Before asking which runner, so nobody picks one only to be told no
        if (!slot && !(await this.isReserve(id, userId))) await this.checkLimit(this.prisma, userId, gig);

        const added = await this.add(await this.pickRunner(userId, runnerId), id, null);
        if (added.reserve) return voice.reserve(added.reserve);
        return added.state === 'interested' ? voice.interested() : voice.joined(added.left);
    }

    /**
     * The player's runners, when they need to pick one to sign up with. Empty means no
     * choice is needed (or joining will fail anyway, which join() then explains).
     */
    async runnerChoices(userId: string, id: string): Promise<RunnerCard[]> {
        const gig = await this.prisma.gig.findUnique({ where: { id }, select: { id: true, operationId: true, status: true } });
        if (gig?.status !== 'open' || !this.members.isEdgerunner(userId)) return [];
        if ((await this.slotOf(id, userId)) || (await this.isReserve(id, userId))) return [];
        if (await this.atLimit(this.prisma, userId, gig)) return [];
        const mine = await this.runnersOf(userId);
        return mine.length > 1 ? mine.map(toCard) : [];
    }

    /** Admin puts a runner on a gig. Same as them joining, except they're asked to confirm a set time. */
    async assign(user: Me, id: string, runnerId: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        const player = runner?.ownerId ? await this.members.me(runner.ownerId) : null;
        if (!runner || !player?.isEdgerunner) throw new BadRequestException('Only runners whose player has the edgerunner role can go on a gig.');
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        await this.add(runner, id, user.id);
        return this.view(id, user);
    }

    async confirm(userId: string, asked: string): Promise<Said> {
        const id = await this.teamOf(userId, asked, 'awaiting');
        const gig = await this.row(id);
        if (!ACTIVE.includes(gig.status)) throw new BadRequestException(voice.notActive);
        if (!gig.sessionAt) throw new BadRequestException(voice.nothingToConfirm);

        const slot = await this.slotOf(id, userId);
        if (!slot) throw new BadRequestException((await this.isReserve(id, userId)) ? voice.alreadyReserve : voice.notIn);
        if (slot.state === 'confirmed') throw new BadRequestException(voice.alreadyConfirmed);

        const { count } = await this.prisma.gigSlot.updateMany({ where: { id: slot.id, userId }, data: confirmedNow() });
        if (!count) throw new BadRequestException(voice.notIn);
        this.post(id);
        return voice.confirmed();
    }

    /** Drops a player's runner from their slot or the reserves. Works after sign-ups lock too. */
    async leave(userId: string, asked: string) {
        const id = await this.teamOf(userId, asked);
        const gig = await this.row(id);
        if (!ACTIVE.includes(gig.status)) throw new BadRequestException(voice.notActive);

        // The runner who left, or null if they weren't on it
        const removed = await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const slot = await tx.gigSlot.findFirst({ where: { gigId: id, userId } });
            if (slot) {
                await tx.gigSlot.update({ where: { id: slot.id }, data: emptied });
                return slot.runnerId;
            }
            const reserve = await tx.gigReserve.findUnique({ where: { gigId_userId: { gigId: id, userId } } });
            if (!reserve) return null;
            await tx.gigReserve.delete({ where: { gigId_userId: { gigId: id, userId } } });
            return reserve.runnerId;
        });
        if (!removed) throw new BadRequestException(voice.notIn);
        this.leftAt.set(`${id}:${userId}`, Date.now());
        await this.afterRemoval(id);
    }

    /** The team a player means by a button on an Operation's post: the one they're on (and have to confirm). Any other gig is itself. */
    private async teamOf(userId: string, id: string, state?: RunnerState): Promise<string> {
        if (!(await this.row(id)).operation) return id;
        const live = { operationId: id, status: { in: ACTIVE } };
        const slots = await this.prisma.gigSlot.findMany({ where: { userId, gig: live }, select: { gigId: true, state: true } });
        const reserves = await this.prisma.gigReserve.findMany({ where: { userId, gig: live }, select: { gigId: true } });
        const waiting = slots.filter((s) => s.state === state);
        const on = waiting.length ? waiting : [...slots, ...reserves];
        if (!on.length) throw new BadRequestException(voice.notIn);
        if (on.length > 1) throw new BadRequestException("you've runners on more than one team. do it from the board.");
        return on[0].gigId;
    }

    /** Admin removes a runner from a slot. */
    async kick(user: Me, id: string, slotId: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        if (!ACTIVE.includes((await this.row(id)).status)) throw new BadRequestException(voice.notActive);
        const slot = await this.prisma.gigSlot.findFirst({ where: { id: slotId, gigId: id } });
        if (!slot?.userId) throw new NotFoundException();

        // Whoever was there when the button was pressed, not someone who took the slot since
        const { count } = await this.prisma.gigSlot.updateMany({ where: { id: slotId, userId: slot.userId, runnerId: slot.runnerId }, data: emptied });
        if (!count) throw new NotFoundException();
        if (slot.userId !== user.id) {
            const gig = await this.row(id);
            this.notify.fire('gigUpdates', [slot.userId], async () => linked(voice.kicked(gig.name, await this.handle(slot.runnerId)), 'Open on board', boardLink(gig)));
        }
        await this.afterRemoval(id);
        return this.view(id, user);
    }

    /** Admin removes a player's runner from the reserves. */
    async unreserve(user: Me, id: string, userId: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        if (!ACTIVE.includes((await this.row(id)).status)) throw new BadRequestException(voice.notActive);
        if (!(await this.prisma.gigReserve.deleteMany({ where: { gigId: id, userId } })).count) throw new NotFoundException();
        this.post(id);
        return this.view(id, user);
    }

    /**
     * Sets or clears the session time and its estimated end. A new start time asks everyone in a
     * slot to confirm, again if it moved. Only changing the end just updates the post.
     */
    async setSession(user: Me, id: string, sessionAt: number | null, sessionEndAt: number | null = null): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const gig = await this.row(id);
        if (gig.operation) throw new BadRequestException('Each team has its own session. Set it there.');
        if (!ACTIVE.includes(gig.status) && gig.status !== 'pending') throw new BadRequestException(voice.notActive);
        const endAt = sessionAt ? sessionEndAt : null;

        if (sessionAt === (gig.sessionAt?.getTime() ?? null)) {
            if (endAt === (gig.sessionEndAt?.getTime() ?? null)) return this.view(id, user);
            await this.prisma.gig.update({ where: { id }, data: { sessionEndAt: endAt ? new Date(endAt) : null } });
            this.post(id, {});
            return this.view(id, user);
        }

        const others = await this.prisma.$transaction(async (tx) => {
            await tx.gig.update({
                where: { id },
                data: { sessionAt: sessionAt ? new Date(sessionAt) : null, sessionEndAt: endAt ? new Date(endAt) : null, remindedDay: false, remindedSoon: false },
            });
            const filled = { gigId: id, userId: { not: null } };
            await tx.gigSlot.updateMany({ where: filled, data: sessionAt ? asked() : { state: 'interested', askedAt: null, confirmedAt: null } });
            // Whoever set the time knows about it: their own runner is just coming
            if (sessionAt) await tx.gigSlot.updateMany({ where: { gigId: id, userId: user.id }, data: { ...confirmedNow(), askedAt: null } });
            return (await tx.gigSlot.findMany({ where: filled, select: { userId: true } })).map((s) => s.userId!).filter((u) => u !== user.id);
        });

        this.post(id, sessionAt ? { note: voice.sessionSet(sessionAt, endAt), ask: others } : { note: voice.sessionCleared() });
        // Setting a time asks everyone to confirm, which always goes; clearing it is a copy
        if (!sessionAt && gig.sessionAt) this.notify.fire('gigUpdates', others, linked(voice.sessionClearedFor(gig.name), 'Open on board', boardLink(gig)));
        return this.view(id, user);
    }

    /**
     * Starts the session now, skipping the scheduling: everyone in a slot is coming, nobody is
     * asked to confirm or reminded. The gig's chat opens for them (see ChatsService.syncGig).
     */
    async start(user: Me, id: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const gig = await this.row(id);
        if (gig.operation) throw new BadRequestException('Each team has its own session. Start it there.');
        if (!ACTIVE.includes(gig.status)) throw new BadRequestException(voice.notActive);
        const now = new Date();
        if (gig.sessionAt && gig.sessionAt <= now) throw new BadRequestException('This gig has already started.');
        await this.prisma.$transaction(async (tx) => {
            await tx.gig.update({
                where: { id },
                // A planned end that's still ahead stays
                data: { sessionAt: now, sessionEndAt: gig.sessionEndAt && gig.sessionEndAt > now ? gig.sessionEndAt : null, remindedDay: true, remindedSoon: true },
            });
            await tx.gigSlot.updateMany({ where: { gigId: id, userId: { not: null } }, data: { ...confirmedNow(), askedAt: null, nudged: false } });
        });
        this.post(id, { note: voice.sessionStarted() });
        return this.view(id, user);
    }

    /** Lifts a crew's hold on its slots in this gig, so any runner can take them. */
    async openCrewSlots(user: Me, id: string, crewId: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        if (!ACTIVE.includes((await this.row(id)).status)) throw new BadRequestException(voice.notActive);
        const crew = await this.prisma.crew.findUnique({ where: { id: crewId }, select: { name: true } });
        const { count } = await this.prisma.gigSlot.updateMany({ where: { gigId: id, crewId }, data: { crewId: null } });
        if (!count) throw new NotFoundException();

        await this.afterRemoval(id, voice.slotsOpened(crew?.name ?? 'The crew'));
        return this.view(id, user);
    }

    /**
     * Takes a runner off every unfinished gig, slots and reserves, when they're deleted, retire
     * or die. Reserves move up into the slots they leave. Finished gigs keep their record.
     */
    async dropRunner(runnerId: string) {
        const live = await this.prisma.gig.findMany({
            where: { status: { in: [...ACTIVE, 'pending'] }, OR: [{ slots: { some: { runnerId } } }, { reserves: { some: { runnerId } } }] },
            select: { id: true },
        });
        const liveIds = live.map((g) => g.id);
        await this.prisma.gigSlot.updateMany({ where: { runnerId, gigId: { in: liveIds } }, data: emptied });
        await this.prisma.gigReserve.deleteMany({ where: { runnerId, gigId: { in: liveIds } } });
        // Deleting the runner clears the rest itself: older slots lose the link, fixer links go
        for (const id of liveIds) await this.afterRemoval(id);
    }

    /** Takes a slot or a place on the reserves. The gig is locked meanwhile, so two people can't take the same slot. */
    /** `by`: the admin putting the runner on, or null when their player signs up. */
    private async add(runner: Runner, id: string, by: string | null): Promise<{ state?: RunnerState; left: number | null; reserve?: number }> {
        const userId = runner.ownerId!;
        const assigned = by !== null;
        const crewIds = await this.crewIds(runner.id);
        const { operationId } = await this.row(id);
        const result = await this.prisma.$transaction(async (tx) => {
            // A team's Operation too, first: a runner can only be on one of its teams
            if (operationId) await lockGig(tx, operationId);
            await lockGig(tx, id);
            const gig = await tx.gig.findUniqueOrThrow({ where: { id }, include: { parent: true } });
            if (gig.operation) throw new BadRequestException('Pick a team to put them on.');
            // Admins can still add runners once sign-ups are locked
            if (assigned ? !ACTIVE.includes(gig.status) : gig.status !== 'open') throw new BadRequestException(assigned ? voice.notActive : voice.notOpen);

            const slots = await tx.gigSlot.findMany({ where: { gigId: id } });
            if (slots.some((s) => s.userId === userId)) throw new BadRequestException(assigned ? voice.playerAlreadyIn : voice.alreadyIn);
            if (await tx.gigReserve.findUnique({ where: { gigId_userId: { gigId: id, userId } } })) {
                throw new BadRequestException(assigned ? voice.playerAlreadyReserve : voice.alreadyReserve);
            }
            if (gig.parent) {
                const other = { runnerId: runner.id, gig: { operationId: gig.parent.id, id: { not: id }, status: { not: 'cancelled' as const } } };
                if ((await tx.gigSlot.count({ where: other })) || (await tx.gigReserve.count({ where: other }))) throw new BadRequestException(`${runner.handle} is on another team of this Operation.`);
                // Admins can put anyone on
                if (!assigned) checkEntry(gig.parent, runner);
            }
            // Admins putting someone on a gig can go over the limit
            if (!assigned && this.maxSignups()) {
                // One sign-up per player at a time, or two quick ones on different gigs could both fit
                await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;
                await this.checkLimit(tx, userId, gig);
            }

            const slot = pickSlot(slots, crewIds);
            if (!slot) {
                await tx.gigReserve.create({ data: { gigId: id, userId, runnerId: runner.id } });
                return { left: 0, reserve: await tx.gigReserve.count({ where: { gigId: id } }) };
            }

            // An admin's pick is asked to confirm, unless it's their own runner or the session is about to start (or has): then they're just on
            const ask = assigned && by !== userId && !tooLateToAsk(gig.sessionAt?.getTime() ?? 0);
            const state: RunnerState = !gig.sessionAt ? 'interested' : ask ? 'awaiting' : 'confirmed';
            const fields = state === 'awaiting' ? asked() : state === 'confirmed' ? confirmedNow() : { state };
            await tx.gigSlot.update({ where: { id: slot.id }, data: { userId, runnerId: runner.id, ...fields } });
            await this.keepSpares(tx, id);
            return { state, left: slots.some((s) => s.unlimited) ? null : slots.filter((s) => s.userId === null).length - 1 };
        });

        this.post(id, { ask: !result.reserve && result.state === 'awaiting' ? [userId] : [] });
        // Asked to confirm a set time instead, which always goes. An admin adding their own runner knows.
        if (assigned && by !== userId && result.state !== 'awaiting') {
            const gig = await this.row(id);
            this.notify.fire('gigUpdates', [userId], linked(voice.assigned(gig.name, runner.handle), 'Open on board', boardLink(gig)));
        }
        return result;
    }

    /**
     * After someone leaves (or slots change): fill gaps from the reserves and update the
     * post. Not once the session has happened: removing a no-show shouldn't pull a
     * reserve into a job they weren't on. `note` is for gig-wide news only; runners coming
     * and going show in the post's crew list instead of the thread.
     */
    async afterRemoval(id: string, note?: Note) {
        const gig = await this.row(id);
        const played = !!gig.sessionAt && gig.sessionAt.getTime() <= Date.now();
        const promoted = await this.promote(id, ACTIVE.includes(gig.status) && !played);
        this.post(id, { note, ask: gig.sessionAt ? promoted.map((p) => p.userId) : [] });
        if (!gig.sessionAt) {
            for (const p of promoted) this.notify.fire('gigUpdates', [p.userId], async () => linked(voice.movedUp(gig.name, await this.handle(p.runnerId)), 'Open on board', boardLink(gig)));
        }
    }

    /**
     * Moves reserves into any empty slots they can take. A crew member sitting in an open slot
     * moves over to an empty slot of their crew first, so the open slot goes to a reserve.
     * `fill` false only tidies the spare slots. Returns who moved up.
     */
    private async promote(id: string, fill: boolean): Promise<{ userId: string; runnerId: string }[]> {
        return this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const gig = await tx.gig.findUniqueOrThrow({ where: { id } });
            const reserves = fill ? await tx.gigReserve.findMany({ where: { gigId: id }, orderBy: { joinedAt: 'asc' } }) : [];
            // An unlimited group has room for every reserve. Back to one spare afterwards.
            await this.keepSpares(tx, id, Math.max(reserves.length, 1));
            if (!reserves.length) return [];
            let slots = await tx.gigSlot.findMany({ where: { gigId: id } });
            const runnerIds = [...reserves.map((r) => r.runnerId), ...slots.flatMap((s) => (s.runnerId ? [s.runnerId] : []))];
            const memberships = await tx.crewMember.findMany({ where: { runnerId: { in: runnerIds } } });
            const crewsOf = (runnerId: string | null) => memberships.filter((m) => m.runnerId === runnerId).map((m) => m.crewId);

            for (const { from, to } of shiftToCrewSlots(slots.map((s) => ({ ...s, crewIds: crewsOf(s.runnerId) })))) {
                const { userId, runnerId, state, askedAt, nudged, confirmedAt } = slots.find((s) => s.id === from)!;
                await tx.gigSlot.update({ where: { id: from }, data: emptied });
                await tx.gigSlot.update({ where: { id: to }, data: { userId, runnerId, state, askedAt, nudged, confirmedAt } });
                slots = slots.map((s) => (s.id === to ? { ...s, userId, runnerId } : s.id === from ? { ...s, userId: null, runnerId: null } : s));
            }

            const moves = fillFromReserves(
                slots,
                reserves.map((r) => ({ userId: r.userId, crewIds: crewsOf(r.runnerId) })),
            );
            const moved: { userId: string; runnerId: string }[] = [];
            for (const { slotId, userId } of moves) {
                const runnerId = reserves.find((r) => r.userId === userId)!.runnerId;
                await tx.gigSlot.update({ where: { id: slotId }, data: { userId, runnerId, ...(gig.sessionAt ? asked() : { state: 'interested' }) } });
                await tx.gigReserve.delete({ where: { gigId_userId: { gigId: id, userId } } });
                moved.push({ userId, runnerId });
            }
            await this.keepSpares(tx, id);
            return moved;
        });
    }

    /** The live gigs the player has a runner in a slot or on the reserves of. An Operation is one, however many of its teams they're on. */
    private async signups(db: PrismaService | Tx, userId: string): Promise<Set<string>> {
        const mine = {
            where: { userId, gig: { status: { in: ACTIVE } } },
            select: { gigId: true, gig: { select: { operationId: true } } },
        };
        const rows = [...(await db.gigSlot.findMany(mine)), ...(await db.gigReserve.findMany(mine))];
        return new Set(rows.map((r) => r.gig.operationId ?? r.gigId));
    }

    /** Whether one more would be too many. Another team of an Operation they're on already isn't one more. */
    private async atLimit(db: PrismaService | Tx, userId: string, gig: { id: string; operationId: string | null }): Promise<boolean> {
        const maxSignups = this.maxSignups();
        if (!maxSignups) return false;
        const on = await this.signups(db, userId);
        return on.size >= maxSignups && !on.has(gig.operationId ?? gig.id);
    }

    private async checkLimit(db: PrismaService | Tx, userId: string, gig: { id: string; operationId: string | null }) {
        if (await this.atLimit(db, userId, gig)) throw new BadRequestException(voice.atLimit(this.maxSignups()));
    }

    async mySignups(userId: string): Promise<MySignups> {
        return { used: (await this.signups(this.prisma, userId)).size, max: this.maxSignups() };
    }

    /** Which of the player's runners is signing up. One runner means no need to ask. */
    private async pickRunner(userId: string, runnerId?: string): Promise<Runner> {
        const mine = await this.runnersOf(userId);
        if (runnerId !== undefined) {
            const runner = mine.find((r) => r.id === runnerId);
            if (!runner) throw new BadRequestException("That runner isn't yours, or isn't taking gigs.");
            return runner;
        }
        if (mine.length === 1) return mine[0];
        throw new BadRequestException(mine.length ? voice.pickRunner : voice.noRunner(config.PUBLIC_URL));
    }

    /** The player's runners still taking gigs. */
    private runnersOf(userId: string): Promise<Runner[]> {
        return this.prisma.runner.findMany({ where: { ownerId: userId, status: 'active' }, orderBy: { handle: 'asc' } });
    }

    private async crewIds(runnerId: string): Promise<string[]> {
        return (await this.prisma.crewMember.findMany({ where: { runnerId }, select: { crewId: true } })).map((m) => m.crewId);
    }

    private slotOf(id: string, userId: string) {
        return this.prisma.gigSlot.findFirst({ where: { gigId: id, userId } });
    }

    private async isReserve(id: string, userId: string): Promise<boolean> {
        return !!(await this.prisma.gigReserve.findUnique({ where: { gigId_userId: { gigId: id, userId } } }));
    }

    /** A runner's handle for the bot's messages. */
    async handle(runnerId: string | null): Promise<string> {
        const runner = runnerId ? await this.prisma.runner.findUnique({ where: { id: runnerId }, select: { handle: true } }) : null;
        return runner?.handle ?? 'A runner';
    }

    /** Active gigs with slots for this crew. Look them up before deleting a crew, then refresh them. */
    async gigsForCrew(crewId: string): Promise<string[]> {
        const rows = await this.prisma.gig.findMany({ where: { status: { in: ACTIVE }, slots: { some: { crewId } } }, select: { id: true } });
        return rows.map((r) => r.id);
    }

    /** Fills open slots from the reserves (after crew changes) and updates the posts. */
    async refill(ids: string[]) {
        for (const id of ids) await this.afterRemoval(id);
    }

    /** Re-posts gigs after something they show changes (a crew renamed, a runner edited). */
    refresh(ids: string[]) {
        for (const id of ids) this.post(id);
    }

    /** Gigs that are live (open or locked), newest first. For /gig suggestions. */
    live(): Promise<{ id: string; name: string }[]> {
        return this.prisma.gig.findMany({ where: { ...LISTED, status: { in: ACTIVE } }, select: { id: true, name: true }, orderBy: { createdAt: 'desc' } });
    }

    /** Live gigs where the player has a runner in a slot or on the reserves. For /mygigs. */
    async forPlayer(userId: string): Promise<GigView[]> {
        const rows = await this.prisma.gig.findMany({
            where: { status: { in: ACTIVE }, OR: [{ slots: { some: { userId } } }, { reserves: { some: { userId } } }] },
            include: GIG_INCLUDE,
        });
        const ratings = await this.ratingsOf(userId, rows);
        const views = await Promise.all(rows.map((g) => this.toView(g, userId, ratings)));
        return views.sort((a, b) => (a.sessionAt ?? Infinity) - (b.sessionAt ?? Infinity));
    }

    countOpen(): Promise<number> {
        return this.prisma.gig.count({ where: { ...LISTED, status: 'open' } });
    }

    /** Brings back the post of a live gig that Discord archived or someone closed. */
    async keepOpen(threadId: string) {
        const gig = await this.prisma.gig.findUnique({ where: { threadId }, select: { id: true, status: true } });
        if (gig && ACTIVE.includes(gig.status)) this.post(gig.id);
    }

    /** Refreshes every live post: on startup (so format changes reach old posts) and every few hours. */
    @Once('clientReady')
    async refreshAll() {
        const live = await this.prisma.gig.findMany({ where: { ...LISTED, status: { in: ACTIVE } }, select: { id: true } });
        for (const { id } of live) this.post(id);
        if (!this.timers.length) {
            this.timers.push(
                setInterval(() => void this.refreshAll().catch((err) => this.logger.error(`Refresh failed: ${err}`)), SWEEP_MS),
                setInterval(() => void this.tick().catch((err) => this.logger.error(`Clock failed: ${err}`)), CLOCK_MS),
            );
            this.timers.forEach((t) => t.unref());
            await this.tick();
        }
    }

    /** Posts scheduled drafts and sends whatever reminders, nudges and no-response drops are due. Runs every minute. */
    async tick(now = Date.now()) {
        await this.postScheduled(now);
        // Sessions that have just begun open their gig's chat
        const begun = await this.prisma.gig.findMany({ where: { status: { in: ACTIVE }, sessionAt: { lte: new Date(now) }, chat: { is: null } }, select: { id: true } });
        for (const { id } of begun) this.post(id);
        const { reminderHours, confirmHours } = this.settings.get();
        const upcoming = await this.prisma.gig.findMany({ where: { status: { in: ACTIVE }, sessionAt: { gt: new Date(now) } }, include: { slots: true } });

        for (const gig of upcoming) {
            const sessionAt = gig.sessionAt!.getTime();
            const awaiting = gig.slots.filter((s) => s.userId && s.state === 'awaiting');
            const work = sessionWork({
                now,
                sessionAt,
                reminderHours,
                confirmHours,
                remindedDay: gig.remindedDay,
                remindedSoon: gig.remindedSoon,
                awaiting: awaiting.map((s) => ({ userId: s.userId!, askedAt: s.askedAt?.getTime() ?? now, nudged: s.nudged })),
            });

            if (work.remind) {
                // The 30-minute reminder covers the day-of one too, so that never comes after it
                await this.prisma.gig.update({ where: { id: gig.id }, data: work.remind === 'soon' ? { remindedDay: true, remindedSoon: true } : { remindedDay: true } });
                // The day reminder skips anyone who confirmed within the last reminderHours: they've only just said yes
                const recent = now - reminderHours * HOUR;
                const confirmed = gig.slots
                    .filter((s) => s.userId && s.state === 'confirmed' && (work.remind === 'soon' || !s.confirmedAt || s.confirmedAt.getTime() < recent))
                    .map((s) => s.userId!);
                const wanting: string[] = [];
                for (const userId of confirmed) if ((await this.prefs.get(userId)).reminders) wanting.push(userId);
                const kind = work.remind;
                this.post(gig.id, { after: (view, threadId) => this.posts.remind(view, threadId, wanting, kind) });
            }

            for (const userId of work.nudge) {
                const slot = awaiting.find((s) => s.userId === userId)!;
                await this.prisma.gigSlot.update({ where: { id: slot.id }, data: { nudged: true } });
                const confirmBy = confirmDeadline(slot.askedAt?.getTime() ?? now, sessionAt, confirmHours);
                this.post(gig.id, { after: (view, threadId) => this.posts.askToConfirm(view, threadId, [userId], confirmBy, true) });
            }

            if (work.drop.length) {
                // Not anyone who confirmed since this was read
                const dropped: string[] = [];
                for (const userId of work.drop) {
                    const { count } = await this.prisma.gigSlot.updateMany({ where: { gigId: gig.id, userId, state: 'awaiting' }, data: emptied });
                    if (count) dropped.push(userId);
                }
                if (!dropped.length) continue;
                await this.afterRemoval(gig.id);
                this.post(gig.id, { after: (view) => this.posts.notifyDropped(view, dropped) });
            }
        }
    }

    // Helpers

    /**
     * Fills in the fixer and picture. A fixer's gig comes from one of their fixer
     * characters. Admins pick any fixer character or type a name. No picture means a
     * random one for the location.
     */
    /** Live gigs per player: the Settings page's number, or MAX_SIGNUPS when that's 0. 0 is no limit. */
    private maxSignups(): number {
        return this.settings.get().maxSignups || config.MAX_SIGNUPS;
    }

    /** MAX_PENDING_GIGS: a fixer's gigs waiting for an admin. Each one DMs every admin. */
    private async checkPending(user: Me) {
        const pending = await this.prisma.gig.count({ where: { ...LISTED, createdBy: user.id, status: 'pending' } });
        checkCount(pending, config.MAX_PENDING_GIGS, `you have ${config.MAX_PENDING_GIGS} gigs waiting for an admin. wait for some to be approved first.`);
    }

    /** MAX_PAY on the pay and each objective bonus, for everyone. */
    private checkMoney(input: { pay: number; objectives: { bonus: number | null }[] }) {
        checkEb(input.pay, 'pay');
        for (const o of input.objectives) checkEb(o.bonus, 'an objective bonus');
    }

    private async prepare(user: Me, input: GigInput) {
        this.checkMoney(input);
        const fixer = await this.resolveFixer(user, input);
        if (input.imageId && !(await this.library.exists(input.imageId))) throw new BadRequestException('That picture is gone. Pick another.');
        const imageId = input.imageId ?? (await this.library.pick(input.location));
        return { ...input, fixerName: fixer.name, fixerRunnerId: fixer.runnerId, fixerId: fixer.userId, imageId };
    }

    /** The same for a draft, which can leave things blank. A fixer who can't be worked out yet stays empty. */
    private async prepareDraft(user: Me, input: GigDraftInput) {
        this.checkMoney(input);
        const fixer = await this.resolveFixer(user, input).catch((err) => {
            if (err instanceof BadRequestException) return { name: input.fixerName, runnerId: null, userId: null };
            throw err;
        });
        if (input.imageId && !(await this.library.exists(input.imageId))) throw new BadRequestException('That picture is gone. Pick another.');
        return { ...input, fixerName: fixer.name, fixerRunnerId: fixer.runnerId, fixerId: fixer.userId };
    }

    private async resolveFixer(user: Me, input: GigInput): Promise<{ name: string; runnerId: string | null; userId: string | null }> {
        if (input.fixerRunnerId) {
            const runner = await this.prisma.runner.findUnique({ where: { id: input.fixerRunnerId } });
            if (!runner || !this.members.isFixerRunner({ ...runner, extraRoles: stringList(runner.extraRoles) })) throw new BadRequestException("That character isn't a fixer.");
            if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException();
            return { name: runner.fixerAlias ?? runner.handle, runnerId: runner.id, userId: runner.ownerId };
        }
        if (user.isAdmin) {
            if (!input.fixerName) throw new BadRequestException('Pick a fixer or type a name.');
            return { name: input.fixerName, runnerId: null, userId: null };
        }
        // A fixer with a single fixer character doesn't need to pick
        const own = (await this.runnersOf(user.id)).filter((r) => this.members.isFixerRunner({ ...r, extraRoles: stringList(r.extraRoles) }));
        if (own.length === 1) return { name: own[0].fixerAlias ?? own[0].handle, runnerId: own[0].id, userId: user.id };
        throw new BadRequestException(own.length ? 'Pick which of your fixers this gig is from.' : 'Make a fixer character first: a runner with the Fixer role.');
    }

    /**
     * Updates the gig's post, then posts `note` in its thread, asks the `ask` players to
     * confirm the session time by DM, and runs `after` for anything else that needs the post.
     * Queued per gig and run in the background; failures are logged.
     */
    post(id: string, news: News = {}) {
        void this.queued(id, async () => {
            // The gig's chat first, on its own: Discord being down shouldn't stop it
            await this.chats?.syncGig(id).catch((err) => this.logger.error(`Couldn't update the chat for gig ${id}: ${err}`));
            const row = await this.prisma.gig.findUnique({ where: { id }, select: { operationId: true } }).catch(() => null);
            // A team's news goes on its Operation's post, in turn with everything else there
            if (row?.operationId) await this.queued(row.operationId, () => this.syncPost(row.operationId!, id, news));
            else await this.syncPost(id, null, news);
        });
    }

    /** Runs one thing at a time per gig. */
    private queued(id: string, work: () => Promise<void>): Promise<void> {
        const next = (this.postQueue.get(id) ?? Promise.resolve()).then(work);
        this.postQueue.set(id, next);
        void next.finally(() => {
            if (this.postQueue.get(id) === next) this.postQueue.delete(id);
        });
        return next;
    }

    /** `team`: whose news it is, on an Operation's post. */
    private async syncPost(id: string, team: string | null, { note, ask = [], after }: News) {
        try {
            const gig = await this.row(id);
            const whole = await this.view(id);
            // All of a team's debrief, for its own runners
            const view = team ? await this.view(team, undefined, true) : whole;
            const overflow = stringList(gig.overflowMessageIds);
            const { threadId, overflowIds } = await this.posts.sync(whole, { threadId: gig.threadId, overflowIds: overflow, cardKey: gig.cardKey }, team ? teamNote(view, note) : note);
            if (threadId !== gig.threadId || overflowIds.join() !== overflow.join()) {
                await this.prisma.gig.update({ where: { id }, data: { threadId, overflowMessageIds: overflowIds } });
            }
            if (!threadId) return;
            // Only players still waiting to confirm by now (someone may have pulled out meanwhile)
            const stillAsked = ask.filter((userId) => view.slots.some((s) => s.runner?.ownerId === userId && s.state === 'awaiting'));
            if (stillAsked.length && view.sessionAt) {
                const confirmBy = confirmDeadline(Date.now(), view.sessionAt, this.settings.get().confirmHours);
                await this.posts.askToConfirm(view, threadId, stillAsked, confirmBy);
            }
            await after?.(view, threadId);
            // Runners on a live gig follow its post, so its news reaches them
            if (ACTIVE.includes(whole.status)) {
                const players = whole.slots.flatMap((s) => (s.runner?.ownerId ? [s.runner.ownerId] : []));
                await Promise.resolve()
                    .then(() => this.posts.syncFollowers(threadId, id, players))
                    .catch((err) => this.logger.warn(`Couldn't update who follows gig ${id}'s post: ${err}`));
            }
        } catch (err) {
            this.logger.error(`Couldn't update the post for gig ${id}: ${err}`);
        }
    }

    async row(id: string) {
        const gig = await this.prisma.gig.findUnique({ where: { id } });
        if (!gig) throw new NotFoundException('No such gig.');
        return gig;
    }

    /**
     * `viewer` fills in their own rating of the fixer. A signed in admin, or the gig's fixer or
     * poster, also gets undisclosed objectives' details. No viewer (Discord) gets the public view.
     * `open`: with a team's debrief even while it's kept from the others.
     */
    async view(id: string, viewer?: Me | string, open = false): Promise<GigView> {
        const gig = await this.prisma.gig.findUnique({ where: { id }, include: GIG_INCLUDE });
        if (!gig) throw new NotFoundException('No such gig.');
        return this.toView(gig, viewer, undefined, open);
    }

    /** When an awaiting runner gets dropped if they don't confirm. */
    private confirmBy(slot: { state: RunnerState; askedAt: Date | null }, sessionAt: Date | null): number | null {
        if (slot.state !== 'awaiting' || !sessionAt || !slot.askedAt) return null;
        return confirmDeadline(slot.askedAt.getTime(), sessionAt.getTime(), this.settings.get().confirmHours);
    }

    /** The viewer's fixer ratings for these gigs, in one query instead of one a gig. */
    private async ratingsOf(userId: string, gigs: Pick<GigRow, 'id'>[]): Promise<Ratings> {
        const ids = gigs.map((g) => g.id);
        if (!ids.length) return new Map();
        const rows = await this.prisma.fixerRating.findMany({ where: { userId, gigId: { in: ids } }, select: { gigId: true, stars: true, comment: true } });
        return new Map(rows.map((r) => [r.gigId, { stars: r.stars, comment: r.comment }]));
    }

    /** `ratings`: the viewer's, fetched once for a list; left out, this looks theirs up. */
    private async toView(gig: GigRow, viewer?: Me | string, ratings?: Ratings, open = false): Promise<GigView> {
        const userId = typeof viewer === 'string' ? viewer : viewer?.id;
        const insider = typeof viewer === 'object' && (viewer.isAdmin || viewer.id === gig.createdBy || viewer.id === gig.fixerId);
        const parent = gig.parent;
        const wasOn = !!userId && gig.slots.some((s) => s.userId === userId);
        // A finished team's debrief can be kept from the rest until they've all played
        const sealed = !open && gig.status === 'completed' && !!parent?.hideDebriefs && !parent.debriefsShown && ACTIVE.includes(parent.status) && !insider && !wasOn;
        const revealed = objectivesRevealed(gig.status) && !sealed;
        const teams = gig.operation ? await Promise.all((gig.teams ?? []).map((t) => this.toView(t, viewer, ratings))) : [];
        const running = teams.filter((t) => t.status !== 'cancelled');
        const onTeams = teams.filter((t) => t.status !== 'cancelled' && userId && t.slots.some((s) => s.runner?.ownerId === userId)).map((t) => t.id);
        const rating = !userId ? null : ratings ? (ratings.get(gig.id) ?? null) : await this.prisma.fixerRating.findUnique({ where: { gigId_userId: { gigId: gig.id, userId } } });
        const done = gig.status === 'completed' && !sealed;
        const fixer = gig.fixerRunner;
        const threadId = parent ? parent.threadId : gig.threadId;

        return {
            id: gig.id,
            ref: gigRef(gig),
            name: gig.name,
            operation: gig.operation
                ? {
                      teams,
                      conditions: stringList(gig.conditions),
                      minIp: gig.minIp,
                      needRoles: stringList(gig.needRoles),
                      inviteOnly: gig.inviteOnly,
                      allBonus: gig.allBonus,
                      hideDebriefs: gig.hideDebriefs,
                      debriefsShown: gig.debriefsShown,
                      // For the runners on it: everyone's, and their own team's
                      intel: (gig.intel ?? [])
                          .filter((i) => insider || (onTeams.length && (!i.teamId || onTeams.includes(i.teamId))))
                          .map((i) => ({ id: i.id, title: i.title, text: i.text, imageId: i.imageId, teamId: i.teamId })),
                  }
                : null,
            team: parent
                ? {
                      operation: { id: parent.id, ref: gigRef(parent), name: parent.name },
                      name: gig.teamName ?? '',
                      failed: gig.teamFailed && !sealed,
                      payHeld: gig.status === 'completed' && !gig.paidAt,
                      sealed,
                  }
                : null,
            fixerName: fixer ? (fixer.fixerAlias ?? fixer.handle) : gig.fixerName,
            fixerRunnerId: gig.fixerRunnerId,
            fixerImageId: fixer?.imageId ?? null,
            fixerId: gig.fixerId,
            location: gig.location,
            type: gig.type,
            pay: gig.pay,
            splitPay: gig.splitPay,
            danger: gig.danger,
            noCombat: gig.noCombat,
            brief: gig.brief,
            primaryObjective: stringList(gig.primaryObjective),
            imageId: gig.imageId,
            objectives: gig.objectives.map((o) => {
                const secret = o.hidden && !revealed;
                // Players don't get an undisclosed objective's details at all, not just hidden on screen
                if (secret && !insider) return { text: '', bonus: null, each: false, hidden: true, secret };
                return { text: o.text, bonus: o.bonus, each: o.each, hidden: o.hidden, secret };
            }),
            slots: gig.operation ? running.flatMap((t) => t.slots) : gig.slots.map((s) => ({
                id: s.id,
                crew: s.crew ? { id: s.crew.id, name: s.crew.name } : null,
                runner: s.userId ? (s.runner ? toCard(s.runner) : unknownRunner(s.userId)) : null,
                state: s.state,
                confirmBy: this.confirmBy(s, gig.sessionAt),
                unlimited: s.unlimited,
            })),
            reserves: gig.operation ? running.flatMap((t) => t.reserves) : gig.reserves.map((r) => toCard(r.runner)),
            sessionAt: gig.sessionAt?.getTime() ?? null,
            sessionEndAt: gig.sessionEndAt?.getTime() ?? null,
            scheduled: gig.status === 'draft' && gig.postAt && gig.postBy ? { at: gig.postAt.getTime(), by: this.members.member(gig.postBy) } : null,
            status: gig.status,
            createdBy: this.members.member(gig.createdBy),
            threadUrl: threadId ? `https://discord.com/channels/${this.settings.get().guildId}/${threadId}` : null,
            createdAt: gig.createdAt.getTime(),
            summary: done ? gig.summary : null,
            crewRewards: done ? { eb: gig.rewardEb, ip: gig.rewardIp, hqIp: gig.rewardHqIp, text: gig.rewardText } : null,
            runnerRewards: sealed ? [] : gig.rewards.map((r) => ({ runner: toCard(r.runner), eb: r.eb, ip: r.ip, hqIp: r.hqIp, text: r.text, share: r.share })),
            crewHqIp: done ? gig.crewHq.map((e) => ({ crew: { id: e.crew.id, slug: e.crew.slug, name: e.crew.name, imageId: e.crew.imageId }, hqIp: e.amount })) : [],
            canRate: done && !!gig.fixerRunnerId && wasOn,
            myRating: rating ? { stars: rating.stars, comment: rating.comment } : null,
            fixerCutDefault: typeof viewer === 'object' && viewer.isAdmin && isLive(gig.status) && fixer?.ownerId ? (fixer.fixerCut ?? DEFAULT_FIXER_CUT) : null,
            fixerCut:
                done && gig.fixerCutPercent !== null && gig.fixerCutEb !== null && typeof viewer === 'object' && (viewer.isAdmin || viewer.id === gig.fixerId)
                    ? { percent: gig.fixerCutPercent, eb: gig.fixerCutEb }
                    : null,
        };
    }

    async writeObjectives(tx: Tx, gigId: string, objectives: GigInput['objectives']) {
        if (!objectives.length) return;
        await tx.gigObjective.createMany({ data: objectives.map((o, position) => ({ gigId, text: o.text, bonus: o.bonus, each: o.each, hidden: o.hidden, position })) });
    }

    async writeSlots(tx: Tx, gigId: string, groups: GigInput['slots']) {
        const existing = await tx.gigSlot.findMany({ where: { gigId }, orderBy: { position: 'asc' } });
        let changes;
        try {
            changes = diffSlots(existing, groups);
        } catch (err) {
            throw new BadRequestException((err as Error).message);
        }
        if (changes.remove.length) await tx.gigSlot.deleteMany({ where: { id: { in: changes.remove }, userId: null } });
        if (changes.add.length) {
            const start = existing.length ? Math.max(...existing.map((s) => s.position)) + 1 : 0;
            await tx.gigSlot.createMany({ data: changes.add.map((crewId, i) => ({ gigId, crewId, position: start + i })) });
        }
        const unlimited = unlimitedGroups(groups);
        for (const crewId of new Set(groups.map((g) => g.crewId))) await tx.gigSlot.updateMany({ where: { gigId, crewId }, data: { unlimited: unlimited.has(crewId) } });
    }

    /** Gives each unlimited group `spare` empty slots. */
    private async keepSpares(tx: Tx, gigId: string, spare = 1) {
        const slots = await tx.gigSlot.findMany({ where: { gigId }, orderBy: { position: 'asc' } });
        const { add, remove } = spareChanges(slots, spare);
        if (remove.length) await tx.gigSlot.deleteMany({ where: { id: { in: remove }, userId: null } });
        if (add.length) {
            const start = Math.max(...slots.map((s) => s.position)) + 1;
            await tx.gigSlot.createMany({ data: add.map((crewId, i) => ({ gigId, crewId, unlimited: true, position: start + i })) });
        }
    }
}

/**
 * Holds the gig's row until the transaction ends, so changes to its slots and reserves happen
 * one at a time. Without it, two people could take the same last slot.
 */
export async function lockGig(tx: Tx, id: string) {
    await tx.$queryRaw`SELECT id FROM gigs WHERE id = ${id}::uuid FOR UPDATE`;
}

/** A gig's page on the board. */
const boardLink = (gig: { id: string; name: string }) => `${config.PUBLIC_URL}/gigs/${gigRef(gig)}`;

/** A sign-up whose runner was deleted. */
const unknownRunner = (userId: string): RunnerCard => ({ id: '', slug: '', handle: 'Unknown runner', role: '', extraRoles: [], roles: [], ranks: {}, imageId: null, tagline: null, ownerId: userId, status: 'active' });

type AfterPost = (view: GigView, threadId: string) => Promise<void>;
/** What goes with an update of a gig's post. */
interface News {
    note?: Note;
    ask?: string[];
    after?: AfterPost;
}

/** News about one team, for the thread the whole Operation shares: a line says which team, and a debrief is the team's. */
const teamNote = (team: GigView, note?: Note): Note | undefined => (typeof note === 'function' ? (_, emoji) => note(team, emoji) : note && forTeam(team, note));

/** What an Operation's teams have from it. */
export const sharedWithTeams = (g: Gig) => ({
    fixerName: g.fixerName,
    fixerRunnerId: g.fixerRunnerId,
    fixerId: g.fixerId,
    location: g.location,
    type: g.type,
    danger: g.danger,
    imageId: g.imageId,
    primaryObjective: g.primaryObjective as Prisma.InputJsonValue,
    splitPay: g.splitPay,
});

/** Whether a player's runner can sign up to an Operation. */
function checkEntry(operation: Gig, runner: Runner) {
    if (operation.inviteOnly) throw new BadRequestException('this one is invite only. an admin puts runners on it.');
    const roles = stringList(operation.needRoles);
    if (roles.length && ![runner.role, ...stringList(runner.extraRoles)].some((r) => roles.includes(r))) throw new BadRequestException(`this one needs a ${roles.join(' or ')}. ${runner.handle} isn't one.`);
    if (!operation.minIp) return;
    if (runner.ipEarned === null) throw new BadRequestException(`this one needs ${operation.minIp} IP earned, and ${runner.handle}'s isn't tracked. turn it on from their profile, or ask an admin.`);
    if (runner.ipEarned < operation.minIp) throw new BadRequestException(`this one needs ${operation.minIp} IP earned. ${runner.handle} has ${runner.ipEarned}.`);
}
