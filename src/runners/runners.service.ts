import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { publicWill, WillService } from '../bank/will.service';
import { ipView } from './ip.service';
import { type Gig, Prisma, type Runner } from '@prisma/client';
import { CrewsService } from '../crews/crews.service';
import { MembersService } from '../discord/members.service';
import { GigsService, toCard } from '../gigs/gigs.service';
import { LibraryService } from '../library/library.service';
import { stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { SettingsService } from '../settings/settings.service';
import { MAIN_ROLE_START, orderedRoles } from '../shared/roles';
import { canLogIn, canSeeGig } from '../shared/permissions';
import { runnerParking } from '../garage/vehicles';
import { CREW_LIVING, type CrewHomeChoice, CUSTOM_LIVING, hasLiving, inVehicle, LIVING, ROOM_LIVING, VEHICLE_HOME } from '../shared/downtime';
import { roomPlace } from '../shared/hq';
import { HQ_ROOMS, hqRoomGives } from '../crews/hq-perks';
import { type NeuroportInput, savedNeuroport } from '../shared/neuroport';
import { config } from '../config';
import { checkCount } from '../limits';
import { DEFAULT_FIXER_CUT, FIXER_ROLE, type FixerSummary, type GigLink, type HandleCheck, type HandleToSet, type LivingInput, type Me, type Rating, type RetireInput, type RunnerCard, type Review, type RunnerInput, type RunnerSummary, type RunnerView } from '../shared/schemas';
import { gigRef, HANDLE, HANDLE_RULES, isFreeSlugWord, isUuid, RESERVED_SLUGS, toSlug } from '../shared/slug';
import { adoptRunner, afterMove, cityMonth, fromTemplate, housed, tenantsOf, vehiclesWith, writeRunner } from '../properties/homes';
import { bedroomsIn } from '../shared/properties';
import { livable } from '../shared/vehicles';
import { asCustom } from './sharing';
import { DowntimeService } from './downtime.service';
import { SharingService } from './sharing.service';

const UNFINISHED = ['pending', 'open', 'closed'] as const;
const LIVE = ['open', 'closed'] as const;

/** Players' characters, and the fixers among them (plus NPC fixers that admins add). */
@Injectable()
export class RunnersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly members: MembersService,
        private readonly settings: SettingsService,
        private readonly library: LibraryService,
        private readonly gigs: GigsService,
        private readonly crews: CrewsService,
        private readonly downtime: DowntimeService,
        private readonly sharing: SharingService,
        @Optional() private readonly will?: WillService,
    ) {}

    /**
     * A runner's ID from a URL part: its UUID or its handle, or a link it had before (a handle it
     * changed when confirming it, or the old /fixers/<fixer alias> link).
     */
    async resolve(ref: string): Promise<string> {
        if (isUuid(ref)) {
            const r = await this.prisma.runner.findUnique({ where: { id: ref.toLowerCase() }, select: { id: true } });
            if (!r) throw new NotFoundException('No such runner.');
            return r.id;
        }
        const slug = toSlug(ref);
        const r =
            (await this.prisma.runner.findUnique({ where: { slug }, select: { id: true } })) ??
            (await this.prisma.runnerOldSlug.findUnique({ where: { slug }, select: { runnerId: true } }).then((o) => (o ? { id: o.runnerId } : null))) ??
            (await this.prisma.runner.findUnique({ where: { fixerSlug: slug }, select: { id: true } }));
        if (!r) throw new NotFoundException('No such runner.');
        return r.id;
    }

    /** The player's runners whose handle hasn't been picked or confirmed: made before handles were fixed. */
    async unsetHandles(userId: string): Promise<HandleToSet[]> {
        const rows = await this.prisma.runner.findMany({ where: { ownerId: userId, handleSetAt: null }, orderBy: { createdAt: 'asc' }, select: { id: true, handle: true, slug: true, imageId: true } });
        return rows;
    }

    /** Whether a handle is free, as it's typed. `except`: the runner it's for (its own link counts as free). */
    async checkHandle(slug: string, except?: string): Promise<HandleCheck> {
        const reason = await this.handleProblem(slug.trim().toLowerCase(), except);
        return { free: !reason, reason };
    }

    /**
     * Picks or confirms the handle of a runner made before handles were fixed: once, by their
     * player. Admins can change one any time (a typo, a clash). A different one from today's link
     * keeps that link finding them.
     */
    async setHandle(user: Me, id: string, slug: string): Promise<RunnerView> {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        if (r.handleSetAt && !user.isAdmin) throw new BadRequestException("This runner's handle is set. Only an admin can change it.");
        const problem = await this.handleProblem(slug, id);
        if (problem) throw (problem.includes('taken') ? new ConflictException(problem) : new BadRequestException(problem));
        await this.prisma.$transaction(async (tx) => {
            if (slug !== r.slug) {
                await tx.runnerOldSlug.upsert({ where: { slug: r.slug }, create: { slug: r.slug, runnerId: id }, update: { runnerId: id } });
                // Their new handle may be one of their own old links
                await tx.runnerOldSlug.deleteMany({ where: { slug, runnerId: id } });
            }
            await tx.runner.update({ where: { id }, data: { slug, handleSetAt: new Date() } });
        });
        this.gigs.refresh(await this.liveGigs(id));
        return this.get(user, id);
    }

    /** Every player's runners. NPC fixers only show on the Fixers tab. */
    async list(): Promise<RunnerSummary[]> {
        const rows = await this.prisma.runner.findMany({ where: { ownerId: { not: null } }, orderBy: { handle: 'asc' } });
        return rows.map((r) => this.summary(r));
    }

    /** Runners that count as fixers, with their ratings. Retired and dead ones are left out. */
    async fixers(): Promise<FixerSummary[]> {
        const rows = await this.prisma.runner.findMany({ where: { status: 'active' }, orderBy: { handle: 'asc' }, include: { _count: { select: { fixedGigs: { where: { operationId: null } } } } } });
        const fixers = rows.filter((r) => this.isFixer(r));
        const ids = fixers.map((r) => r.id);
        const [ratings, latest] = await Promise.all([
            this.ratings(ids),
            // Drafts and turned-down gigs never went out, so they're not activity
            this.prisma.gig.groupBy({
                by: ['fixerRunnerId'],
                where: { fixerRunnerId: { in: ids }, status: { notIn: ['draft', 'rejected'] } },
                _max: { createdAt: true, sessionAt: true },
            }),
        ]);
        const lastGigAt = new Map(latest.map((g) => [g.fixerRunnerId, Math.max(g._max.createdAt?.getTime() ?? 0, g._max.sessionAt?.getTime() ?? 0) || null]));
        return fixers.map((r) => ({
            ...this.summary(r),
            officeLocation: r.officeLocation,
            specialties: r.specialties,
            rating: ratings.get(r.id) ?? { average: null, count: 0 },
            gigCount: r._count.fixedGigs,
            lastGigAt: lastGigAt.get(r.id) ?? null,
        }));
    }

    /** Runners whose handle contains `query`, for Discord command suggestions. */
    async search(query: string, fixersOnly = false): Promise<RunnerCard[]> {
        const typed = query.trim().toLowerCase();
        if (fixersOnly) {
            // Fixers go by their fixer alias, and are found by it or their handle: the card's handle is the fixer name
            const rows = await this.prisma.runner.findMany({ where: { status: 'active' } });
            return rows
                .filter((r) => this.isFixer(r) && ((r.fixerAlias ?? r.handle).toLowerCase().includes(typed) || r.slug.includes(typed)))
                .map((r) => ({ ...toCard(r), handle: r.fixerAlias ?? r.handle }))
                .sort((a, b) => a.handle.localeCompare(b.handle))
                .slice(0, 25);
        }
        // By alias or handle
        const rows = await this.prisma.runner.findMany({ where: { OR: [{ handle: { contains: query.trim(), mode: 'insensitive' } }, { slug: { contains: typed } }], ownerId: { not: null } }, orderBy: { handle: 'asc' } });
        return rows.slice(0, 25).map(toCard);
    }

    /** The signed in player's runners still taking gigs. */
    async mine(userId: string): Promise<RunnerCard[]> {
        return (await this.prisma.runner.findMany({ where: { ownerId: userId, status: 'active' }, orderBy: { handle: 'asc' } })).map(toCard);
    }

    async get(user: Me, id: string): Promise<RunnerView> {
        const r = await this.row(id);
        const visible = (gig: Gig) => canSeeGig(user, gig);
        const link = (g: Gig): GigLink => ({ id: g.id, ref: gigRef(g), name: g.name, status: g.status, sessionAt: g.sessionAt?.getTime() ?? null, imageId: g.imageId });
        const newest = { createdAt: 'desc' } as const;

        const isFixer = this.isFixer(r);
        const mine = !!r.ownerId && this.canManage(user, r);
        // Everything at once: the database is on another host, so each wait costs a round trip
        const [ran, fixed, memberOf, ratings, artIds, reviews, panels, ip, garage, will] = await Promise.all([
            this.prisma.gig.findMany({ where: { slots: { some: { runnerId: id } } }, orderBy: newest }),
            this.prisma.gig.findMany({ where: { fixerRunnerId: id, operationId: null }, orderBy: newest }),
            this.prisma.crewMember.findMany({ where: { runnerId: id }, include: { crew: { select: { id: true, slug: true, name: true, imageId: true } } }, orderBy: { crew: { name: 'asc' } } }),
            this.ratings([id]),
            this.photoIds(id),
            isFixer ? this.reviews(id) : [],
            mine ? this.downtime.panels(r) : null,
            mine ? ipView(this.prisma, r) : null,
            mine ? runnerParking(this.prisma, r) : null,
            r.status === 'dead' ? publicWill(this.prisma, id) : null,
        ]);

        return {
            ...this.summary(r),
            fixerAlias: r.fixerAlias,
            officeLocation: r.officeLocation,
            specialties: r.specialties,
            contact: r.contact,
            bio: r.bio,
            artIds,
            obituary: r.status === 'dead' ? r.obituary : null,
            crews: memberOf.map((m) => ({ ...m.crew, rank: m.rank })),
            gigs: ran.filter(visible).map(link),
            fixerGigs: fixed.filter(visible).map(link),
            rating: ratings.get(id) ?? { average: null, count: 0 },
            reviews,
            downtime: panels?.downtime ?? null,
            humanity: panels?.humanity ?? null,
            ip,
            neuroport: mine ? { on: r.neuroportOn, design: savedNeuroport(r.neuroport) } : null,
            garage: garage && { parking: garage.parking, vehicles: garage.mine },
            will,
            fixerCut: user.isAdmin && r.ownerId && isFixer ? (r.fixerCut ?? DEFAULT_FIXER_CUT) : null,
        };
    }

    /** Admins: a player fixer's usual cut of their completed gigs, which the debrief starts from. */
    async setFixerCut(user: Me, id: string, percent: number) {
        if (!user.isAdmin) throw new ForbiddenException();
        const r = await this.row(id);
        if (!r.ownerId || !this.isFixer(r)) throw new BadRequestException(`${r.handle} isn't a player fixer.`);
        await this.prisma.runner.update({ where: { id }, data: { fixerCut: percent } });
    }

    /**
     * Anyone signed in can make runners for themselves. On the web, admins can also make
     * them for any player, or NPC fixers with no player.
     */
    async create(user: Me, input: RunnerInput): Promise<RunnerView> {
        const { ownerId: requested, artIds, slug, templateId, vehicleId: _vehicle, ...fields } = input;
        const ownerId = requested === undefined ? user.id : requested;
        await this.checkOwner(user, ownerId, input);
        await this.check(input);
        if (!user.isAdmin && ownerId) await this.checkActiveLimit(ownerId);
        // The handle is picked once, here
        if (!slug) throw new BadRequestException('Pick a handle.');
        const problem = await this.handleProblem(slug);
        if (problem) throw (problem.includes('taken') ? new ConflictException(problem) : new BadRequestException(problem));
        const aliasKey = await this.aliasKey(input.handle);
        const alias = await this.alias(fields.fixerAlias, aliasKey);
        const place = ownerId && templateId ? await this.firstPlace(templateId) : null;
        const { starts, ...living } = await this.livingFields(place ? { ...input, living: null } : input, ownerId);
        // A player's runner starts at Rank 4 or more in their main role (the table's rule); NPCs don't need to
        const ranks = ranksOf(input);
        if (ownerId) {
            if (input.roleRanks?.[input.role] === undefined) ranks[input.role] = Math.max(ranks[input.role], MAIN_ROLE_START);
            else if (ranks[input.role] < MAIN_ROLE_START) throw new BadRequestException(`A new runner's main role starts at Rank ${MAIN_ROLE_START} or higher.`);
        }
        const row = await this.prisma.runner.create({ data: { ...fields, roleOrder: orderedRoles(input), roleRanks: ranks, ...alias, ...living, ownerId, slug, aliasKey, handleSetAt: new Date(), photos: { create: photoRows(artIds) } } });
        if (place) {
            const month = await this.downtime.startMonth(ownerId!);
            const housed = await this.prisma.$transaction(async (tx) => {
                await tx.property.create({ data: { runnerId: row.id, ...place, home: true } });
                await tx.runner.update({ where: { id: row.id }, data: { downtimeGrantedFor: month } });
                return writeRunner(tx, row.id);
            });
            await this.downtime.startFirstMonth(housed);
        } else await adoptRunner(this.prisma, row.id);
        if (starts) await this.downtime.startFirstMonth(row);
        await this.library.refreshUsage([row.imageId, ...artIds]);
        await this.linkPastGigs(user, row);
        this.gigs.refresh(await this.liveGigs(row.id));
        return this.get(user, row.id);
    }

    /** Players edit their own runners. Admins edit any, and can hand a runner to another player. */
    async update(user: Me, id: string, input: RunnerInput): Promise<RunnerView> {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        // The handle (slug) never changes here
        const { ownerId: requested, artIds, slug: _handle, templateId: _first, vehicleId: _vehicle, ...fields } = input;
        const ownerId = requested === undefined ? r.ownerId : requested;
        if (ownerId !== r.ownerId) {
            await this.checkOwner(user, ownerId, input);
            // Moving a runner mid-gig could give their new player two runners on it
            if (await this.onUnfinishedGigs(id)) throw new BadRequestException('Take this runner off their live gigs before giving them to another player.');
        } else if (!ownerId && !hasFixerRole(input)) {
            throw new BadRequestException('An NPC needs the Fixer role.');
        }
        await this.check(input, r);
        // A new alias keeps the link: that's the handle
        const aliasKey = await this.aliasKey(input.handle, id);
        const alias = await this.alias(fields.fixerAlias, aliasKey, id);
        this.checkMonth(user, r, input);
        await this.sharing.checkMove(r, { living: input.living, customLiving: input.living === CUSTOM_LIVING ? input.customLiving : null });
        const { starts, ...living } = await this.livingFields(input, ownerId, r);
        const hadArt = await this.photoIds(id);
        const updated = await this.prisma.runner.update({ where: { id }, data: { ...fields, roleOrder: orderedRoles(input), roleRanks: ranksOf(input), ...alias, ...living, ownerId, aliasKey, photos: { deleteMany: {}, create: photoRows(artIds) } } });
        await this.sharing.moved(user, r, updated);
        await this.rehome(user, r, updated);
        if (starts) await this.downtime.startFirstMonth(updated);
        await this.linkPastGigs(user, updated);
        // A fixer character's gigs follow it to its new player
        if (ownerId !== r.ownerId) await this.prisma.gig.updateMany({ where: { fixerRunnerId: id }, data: { fixerId: ownerId } });
        await this.library.refreshUsage([input.imageId, r.imageId, ...artIds, ...hadArt]);
        this.gigs.refresh(await this.liveGigs(id));
        return this.get(user, id);
    }

    /** Whether there's a Neuroport tab, and what's in it. Turning the tab off keeps the design. */
    async setNeuroport(user: Me, id: string, { on, design }: NeuroportInput): Promise<RunnerView> {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        if (!r.ownerId) throw new BadRequestException('NPC fixers have no Neuroport tab.');
        await this.prisma.runner.update({ where: { id }, data: { neuroportOn: on, neuroport: design } });
        return this.get(user, id);
    }

    /** Only where and how they live, from their downtime page. Their player or an admin. */
    async setLiving(user: Me, id: string, input: LivingInput): Promise<RunnerView> {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        if (!r.ownerId) throw new BadRequestException('NPC fixers have no downtime.');
        this.checkMonth(user, r, input);
        await this.sharing.checkMove(r, { living: input.living, customLiving: input.living === CUSTOM_LIVING ? input.customLiving : null });
        const { starts, ...living } = await this.livingFields(input, r.ownerId, r);
        const updated = await this.prisma.runner.update({ where: { id }, data: { living: input.living, lifestyle: input.lifestyle, ...living } });
        await this.sharing.moved(user, r, updated);
        await this.rehome(user, r, updated);
        // Living somewhere else now: their HQ room is empty again (what they put into its share stays the crew's)
        if (r.crewRoomId && !living.crewRoomId) await this.leaveRoom(r.crewRoomId, id);
        if (starts) await this.downtime.startFirstMonth(updated);
        return this.get(user, id);
    }

    /** Where a new runner starts out, rented: any listed place runners can live in */
    private async firstPlace(templateId: string) {
        const t = await this.prisma.propertyTemplate.findFirst({ where: { id: templateId, listed: true, takers: { in: ['both', 'runners'] }, rent: { not: null } } });
        const place = t && (t as unknown as Parameters<typeof fromTemplate>[0]);
        if (!place || !bedroomsIn(place.rooms)) throw new BadRequestException("That place isn't there to rent now. Pick another.");
        return fromTemplate(place);
    }

    /**
     * Custom numbers only stay while living is custom. Crew accommodation has to be in an HQ of a
     * crew they're in, with room for them, and a vehicle theirs and fit for it. The first time a
     * character has somewhere to live, their monthly DT starts from next month, and their first month is free in a cube
     * hotel or that place's rent anywhere else (startFirstMonth).
     */
    private async livingFields(input: LivingInput, ownerId: string | null, existing?: Runner) {
        const customLiving = input.living === CUSTOM_LIVING ? input.customLiving : null;
        const crewHome = input.living === CREW_LIVING ? await this.crewHome(input.crewHomeId!, existing) : input.living === ROOM_LIVING ? await this.crewRoom(existing) : null;
        const homeVehicleId = await this.homeVehicle(input, existing);
        // A lifestyle alone doesn't start their months: the first place's rent is still to come
        const starts = !!ownerId && !!input.living && !existing?.downtimeGrantedFor && hasLiving({ ...input, customLiving, crewHome });
        return {
            customLiving: customLiving ?? Prisma.DbNull,
            crewHomeId: input.living === CREW_LIVING && crewHome ? input.crewHomeId : null,
            crewRoomId: input.living === ROOM_LIVING ? existing!.crewRoomId : null,
            homeVehicleId,
            ...(starts && { downtimeGrantedFor: await this.downtime.startMonth(ownerId) }),
            starts,
        };
    }

    /** The vehicle they live or sleep in: the one asked for, or the one they're in already, or the first of theirs that's fit */
    private async homeVehicle(input: LivingInput, existing?: Runner): Promise<string | null> {
        if (!inVehicle(input.living)) return null;
        const same = existing?.living === input.living;
        if (same && (!input.vehicleId || input.vehicleId === existing.homeVehicleId)) return existing.homeVehicleId;
        const home = input.living === VEHICLE_HOME;
        const fit = existing ? (await vehiclesWith(this.prisma, existing.id)).filter((v) => !home || livable(v)) : [];
        const picked = input.vehicleId ? fit.find((v) => v.id === input.vehicleId) : fit[0];
        if (!picked) throw new BadRequestException(home ? 'They need a vehicle of their own fitted to live in: a groundcar, AV or boat with Housing Capacity.' : 'They need an enclosed vehicle of their own to sleep in.');
        return picked.id;
    }

    /** The HQ room a runner lives in, kept as it is: moving into one is accepting the founders' offer of it. */
    private async crewRoom(runner?: Runner): Promise<CrewHomeChoice> {
        const room = runner?.crewRoomId ? await this.prisma.crewRentShare.findUnique({ where: { id: runner.crewRoomId }, include: { account: { include: { crew: { select: { name: true, ...HQ_ROOMS } } } } } }) : null;
        const crew = room?.account.crew;
        const gives = crew && hqRoomGives(crew, room.room);
        if (!room?.room || !gives) throw new BadRequestException("Move into an HQ room by accepting the crew's offer of it.");
        return { living: roomPlace(crew.hqLiving) ?? crew.hqLiving ?? '', crew: crew.name, room: room.room, gives };
    }

    /** Out of an HQ room: it's empty again, if it was theirs. */
    /** Moving from one place of their own to another is once a (Night City) month, but for admins */
    private checkMonth(user: Me, r: Runner, next: LivingInput) {
        if (user.isAdmin || r.homeMovedFor !== cityMonth() || !housed(next.living, next.customLiving)) return;
        if (r.living === next.living && (r.living !== CUSTOM_LIVING || housed(r.living, asCustom(r.customLiving)))) return;
        throw new BadRequestException(`${r.handle} has moved home this month already. They can again from the 1st, or an admin can move them.`);
    }

    /** Where they live changed: their property is that place now, and the month they're in goes by it */
    private async rehome(user: Me, before: Runner, after: Runner) {
        const elsewhere = before.living !== after.living;
        await this.prisma.$transaction((tx) => adoptRunner(tx, after.id));
        if (elsewhere && !user.isAdmin && housed(before.living, asCustom(before.customLiving))) await this.prisma.runner.update({ where: { id: after.id }, data: { homeMovedFor: cityMonth() } });
        await afterMove(this.prisma, [after.id, ...(await tenantsOf(this.prisma, after.id))]);
    }

    private async leaveRoom(roomId: string, runnerId: string) {
        await this.prisma.crewRentShare.updateMany({ where: { id: roomId, runnerId, room: { not: null } }, data: { runnerId: null } });
    }

    /** Accommodation a runner can claim: in a crew they're in, with a bed free (theirs counts as free). */
    private async crewHome(homeId: string, runner?: Runner): Promise<CrewHomeChoice> {
        const home = await this.prisma.crewHome.findUnique({ where: { id: homeId }, include: { crew: { include: { members: true } }, _count: { select: { runners: true } } } });
        if (!home) throw new BadRequestException('That crew accommodation is gone. Pick somewhere else.');
        if (!runner || !home.crew.members.some((m) => m.runnerId === runner.id)) throw new BadRequestException(`Only ${home.crew.name}'s runners can live in its HQ.`);
        if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
        const place = LIVING.find((l) => l.key === home.living)!;
        const others = home._count.runners - (runner.crewHomeId === home.id ? 1 : 0);
        if (place.occupants !== null && others >= place.occupants) throw new BadRequestException(`${home.crew.name}'s ${place.label} is full.`);
        return { living: home.living, crew: home.crew.name };
    }

    private async photoIds(runnerId: string): Promise<string[]> {
        return (await this.prisma.runnerPhoto.findMany({ where: { runnerId }, orderBy: { position: 'asc' }, select: { imageId: true } })).map((p) => p.imageId);
    }

    /** Only admins pick someone else (or nobody) as the player. Players must be on the server with a role. */
    private async checkOwner(user: Me, ownerId: string | null, input: RunnerInput) {
        if (ownerId === user.id) return;
        if (!user.isAdmin) throw new ForbiddenException();
        if (ownerId === null) {
            if (!hasFixerRole(input)) throw new BadRequestException('An NPC needs the Fixer role.');
            return;
        }
        const player = await this.members.me(ownerId);
        if (!player || !canLogIn(player)) throw new BadRequestException("That person isn't on the server with a role.");
    }

    /**
     * Gigs posted with this fixer's name typed in rather than picked (before they were on file)
     * become theirs: the fixer's profile lists them and their runners can review them. Matches
     * the name they go by as a fixer, ignoring case. Gigs already tied to a fixer stay as they are.
     * A gig that isn't over is only an admin's to give: whoever has it runs it and is paid for it.
     */
    private async linkPastGigs(user: Me, r: Runner) {
        if (!this.isFixer(r)) return;
        const name = r.fixerAlias ?? r.handle;
        await this.prisma.gig.updateMany({
            where: { fixerRunnerId: null, fixerName: { equals: name, mode: 'insensitive' }, ...(!user.isAdmin && { status: 'completed' }) },
            data: { fixerRunnerId: r.id, fixerId: r.ownerId, fixerName: name },
        });
    }

    /** MAX_ACTIVE_RUNNERS: retired and flatlined runners don't count. */
    private async checkActiveLimit(ownerId: string) {
        const active = await this.prisma.runner.count({ where: { ownerId, status: 'active' } });
        checkCount(active, config.MAX_ACTIVE_RUNNERS, `that's ${config.MAX_ACTIVE_RUNNERS} active runners, the most a player can have. retire one first.`);
    }

    /** In a slot or on the reserves of a gig that isn't finished. */
    private async onUnfinishedGigs(id: string): Promise<boolean> {
        const unfinished = { status: { in: [...UNFINISHED] } };
        const [inSlot, reserved] = await Promise.all([
            this.prisma.gigSlot.findFirst({ where: { runnerId: id, gig: unfinished }, select: { id: true } }),
            this.prisma.gigReserve.findFirst({ where: { runnerId: id, gig: unfinished }, select: { gigId: true } }),
        ]);
        return !!inSlot || !!reserved;
    }

    /**
     * Retires a runner, kills them off, or brings a retired one back. Either way out takes them
     * off live gigs. Their player or an admin can retire them or bring them back; only admins
     * can undo a death.
     */
    async retire(user: Me, id: string, input: RetireInput): Promise<RunnerView> {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        // Their player can still edit the obituary
        if (r.status === 'dead' && input.status !== 'dead' && !user.isAdmin) throw new ForbiddenException('Only admins can bring back the dead.');
        if (input.status === r.status && input.status !== 'dead') return this.get(user, id);
        if (input.status === 'active' && !user.isAdmin && r.ownerId) await this.checkActiveLimit(r.ownerId);

        await this.prisma.runner.update({
            where: { id },
            data:
                input.status === 'active'
                    ? { status: 'active', retiredAt: null, obituary: null }
                    : { status: input.status, retiredAt: r.status === 'active' ? new Date() : r.retiredAt, obituary: input.status === 'dead' ? input.obituary : null },
        });
        // What they left waits for an admin to go through; bringing them back lets them change their will again
        if (input.status === 'dead' && r.status !== 'dead') await this.will?.hold(id, user);
        if (input.status === 'active' && r.status === 'dead') await this.will?.reopen(id);
        if (input.status !== 'active') {
            await this.gigs.dropRunner(id);
            await this.prisma.crewInvite.deleteMany({ where: { runnerId: id } });
            // Their bed in a crew HQ (or their room) goes back to the crew
            if (r.crewHomeId || r.crewRoomId) await this.prisma.runner.update({ where: { id }, data: { crewHomeId: null, crewRoomId: null, living: null } });
            if (r.crewRoomId) await this.leaveRoom(r.crewRoomId, id);
            await this.prisma.crewRentShare.updateMany({ where: { offeredToId: id }, data: { offeredToId: null } });
            // Out of any place they share, either way
            await this.sharing.gone(user, r);
        }
        this.gigs.refresh(await this.liveGigs(id));
        return this.get(user, id);
    }

    async delete(user: Me, id: string) {
        const r = await this.row(id);
        if (!this.canManage(user, r)) throw new ForbiddenException();
        await this.gigs.dropRunner(id);
        const crewIds = await this.crews.crewsOf(id);
        const hadArt = await this.photoIds(id);
        const filed = await this.prisma.storedFile.findMany({ where: { runnerId: id, imageId: { not: null } }, select: { imageId: true } });
        await this.sharing.gone(user, r);
        // An HQ room they had is the crew's still, and empty
        await this.prisma.crewRentShare.updateMany({ where: { runnerId: id, room: { not: null } }, data: { runnerId: null } });
        await this.prisma.runner.delete({ where: { id } });
        await this.crews.keepFounders(crewIds);
        await this.library.refreshUsage([r.imageId, ...hadArt, ...filed.map((f) => f.imageId)]);
    }

    canManage(user: Me, runner: { ownerId: string | null }) {
        return user.isAdmin || runner.ownerId === user.id;
    }

    private isFixer(r: Runner): boolean {
        return this.members.isFixerRunner({ role: r.role, extraRoles: stringList(r.extraRoles), ownerId: r.ownerId });
    }

    private summary(r: Runner): RunnerSummary {
        return {
            ...toCard(r),
            owner: r.ownerId ? this.members.member(r.ownerId) : null,
            canTakeGigs: !!r.ownerId && r.status === 'active' && this.members.isEdgerunner(r.ownerId),
            isFixer: this.isFixer(r),
            retiredAt: r.retiredAt?.getTime() ?? null,
            fixerName: r.fixerAlias ?? r.handle,
            // Fixer pages are at the handle; an old /fixers/<alias> link still finds them (resolve)
            fixerSlug: r.slug,
        };
    }

    /** Average stars from players who went on each fixer's gigs, in one query. */
    private async ratings(fixerIds: string[]): Promise<Map<string, Rating>> {
        if (!fixerIds.length) return new Map();
        const rows = await this.prisma.$queryRaw<{ fixer: string; average: number; count: bigint }[]>`
            SELECT g.fixer_runner_id AS fixer, avg(r.stars)::float AS average, count(*) AS count
            FROM fixer_ratings r JOIN gigs g ON g.id = r.gig_id
            WHERE g.fixer_runner_id = ANY(${fixerIds}::uuid[])
            GROUP BY g.fixer_runner_id`;
        return new Map(rows.map((r) => [r.fixer, { average: r.average, count: Number(r.count) }]));
    }

    /** The fixer's latest five ratings, newest first, with the runner each rater had on the gig. */
    private async reviews(fixerId: string): Promise<Review[]> {
        const rows = await this.prisma.fixerRating.findMany({
            where: { gig: { fixerRunnerId: fixerId } },
            include: { gig: { include: { slots: { include: { runner: true } } } } },
            orderBy: { ratedAt: 'desc' },
            take: 5,
        });
        return rows.map((r) => {
            const by = r.gig.slots.find((s) => s.userId === r.userId)?.runner;
            return { stars: r.stars, comment: r.comment, gig: { id: r.gig.id, ref: gigRef(r.gig), name: r.gig.name }, by: by ? toCard(by) : null, at: r.ratedAt.getTime() };
        });
    }

    /** Roles have to come from the list in Settings, but a runner keeps roles that were taken off it since. */
    private async check(input: RunnerInput, existing?: Runner) {
        const allowed = new Set([...this.settings.get().runnerRoles, ...(existing ? [existing.role, ...stringList(existing.extraRoles)] : [])]);
        if (new Set([input.role, ...input.extraRoles]).size !== input.extraRoles.length + 1) throw new BadRequestException('Each role only once.');
        for (const role of [input.role, ...input.extraRoles]) {
            if (!allowed.has(role)) throw new BadRequestException(`"${role}" isn't one of the roles.`);
        }
        for (const imageId of [input.imageId, ...input.artIds]) {
            if (imageId && !(await this.library.exists(imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
        }
    }

    /** Live gigs that show this runner, as a runner or the fixer. */
    private async liveGigs(id: string): Promise<string[]> {
        const rows = await this.prisma.gig.findMany({
            where: { status: { in: [...LIVE] }, OR: [{ fixerRunnerId: id, operationId: null }, { slots: { some: { runnerId: id } } }] },
            select: { id: true },
        });
        return rows.map((g) => g.id);
    }

    /**
     * What's wrong with a handle, or null if it's free. Handles are one of a kind, and so are the
     * links runners had before (they still find them). `except`: the runner it's for.
     */
    private async handleProblem(slug: string, except?: string): Promise<string | null> {
        if (!HANDLE.test(slug)) return `a handle is ${HANDLE_RULES}.`;
        if (RESERVED_SLUGS.includes(slug)) return "that's a word the site already uses.";
        const [other, old] = await Promise.all([
            this.prisma.runner.findFirst({ where: { slug, ...(except && { NOT: { id: except } }) }, select: { id: true } }),
            this.prisma.runnerOldSlug.findFirst({ where: { slug, ...(except && { NOT: { runnerId: except } }) }, select: { slug: true } }),
        ]);
        return other || old ? "that handle's taken." : null;
    }

    /**
     * An alias's key. Aliases are one of a kind in Night City, so two that compare the same
     * ("Mr. B" and "Mr B") can't both exist, nor match a fixer alias. `except` is the runner being renamed.
     */
    private async aliasKey(alias: string, except?: string): Promise<string> {
        const key = toSlug(alias);
        if (!isFreeSlugWord(key)) throw new BadRequestException("That alias can't be used. It needs a letter in it, and can't be new, edit, mine or invites.");
        if (await this.aliasTaken(key, except)) throw new ConflictException("That alias is taken. Aliases are one of a kind in Night City.");
        return key;
    }

    /**
     * A fixer alias and its key. One of a kind among aliases too. One that's the same as the
     * runner's own alias is no fixer alias at all.
     */
    private async alias(alias: string | null, aliasKey: string, except?: string): Promise<{ fixerAlias: string | null; fixerSlug: string | null }> {
        const fixerSlug = alias ? toSlug(alias) : '';
        if (!alias || fixerSlug === aliasKey) return { fixerAlias: null, fixerSlug: null };
        if (!isFreeSlugWord(fixerSlug)) throw new BadRequestException("That fixer alias can't be used. It needs a letter in it, and can't be new, edit, mine or invites.");
        if (await this.aliasTaken(fixerSlug, except)) throw new ConflictException("That fixer alias is taken. Aliases are one of a kind in Night City.");
        return { fixerAlias: alias, fixerSlug };
    }

    /** Someone else already goes by this, as an alias or a fixer alias. */
    private async aliasTaken(key: string, except?: string): Promise<boolean> {
        const other = await this.prisma.runner.findFirst({ where: { OR: [{ aliasKey: key }, { fixerSlug: key }], ...(except && { NOT: { id: except } }) }, select: { id: true } });
        return !!other;
    }

    private async row(id: string): Promise<Runner> {
        const r = await this.prisma.runner.findUnique({ where: { id } });
        if (!r) throw new NotFoundException('No such runner.');
        return r;
    }
}

const photoRows = (artIds: string[]) => artIds.map((imageId, position) => ({ imageId, position }));

/** A rank for each role the runner has, in the order they have them: 1 for any not given. */
const ranksOf = (input: Pick<RunnerInput, 'role' | 'extraRoles' | 'roleRanks'>) => Object.fromEntries([input.role, ...input.extraRoles].map((role) => [role, input.roleRanks?.[role] ?? 1]));

const hasFixerRole = (r: { role: string; extraRoles: string[] }) => r.role === FIXER_ROLE || r.extraRoles.includes(FIXER_ROLE);
