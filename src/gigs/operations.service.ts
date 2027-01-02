import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import type { Gig, Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { config } from '../config';
import { debriefMessages } from '../discord/gig-embed';
import { GigPostService, type Note } from '../discord/gig-post.service';
import { voice } from '../discord/voice';
import { LibraryService } from '../library/library.service';
import { checkEb, checkIp } from '../limits';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { creditGigIp } from '../runners/ip.service';
import { eb } from '../shared/money';
import { splitPot } from '../shared/pay';
import { canEditGig } from '../shared/permissions';
import { type FinishInput, fixerCutOf, type GigView, type IntelInput, MAX_TEAMS, type Me, type OperationInput, TEAM_NAMES, type TeamInput } from '../shared/schemas';
import { DebriefService, type FixerCut, type Payout } from './debrief.service';
import { ACTIVE, GigsService, lockGig, sharedWithTeams, teamGigName } from './gigs.service';

/** Most things an Operation's intel can hold. */
const MAX_INTEL = 40;

/** A team's runner, and what the team's debrief gave them. */
interface Earned {
    runner: Runner;
    userId: string;
    eb: number;
}

/**
 * Operations: a gig several teams run (docs in the README). Each team is a gig of its own, with its
 * slots, session, chat, objectives and debrief (GigsService and DebriefService look after those);
 * the Operation has the brief, the main objective, the Discord post and the payout at the end.
 */
@Injectable()
export class OperationsService {
    private readonly logger = new Logger(OperationsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly gigs: GigsService,
        private readonly debrief: DebriefService,
        private readonly posts: GigPostService,
        private readonly library: LibraryService,
        @Optional() private readonly bank?: BankService,
    ) {}

    // Setting one up

    /** Turns a gig into an Operation. Everyone on it, and its session, objectives and chat, become its first team. */
    async upgrade(user: Me, id: string): Promise<GigView> {
        const gig = await this.editable(user, id);
        if (gig.operation) throw new BadRequestException('This is an Operation already.');
        const teamId = await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const g = await tx.gig.findUniqueOrThrow({ where: { id } });
            if (g.operation || g.status !== gig.status) throw new BadRequestException('Someone else just changed this gig. Look again.');
            const { id: to } = await tx.gig.create({
                data: {
                    ...sharedWithTeams(g),
                    name: teamGigName(g.name, TEAM_NAMES[0]),
                    brief: '',
                    pay: 0,
                    status: g.status,
                    createdBy: g.createdBy,
                    operationId: id,
                    teamName: TEAM_NAMES[0],
                    sessionAt: g.sessionAt,
                    sessionEndAt: g.sessionEndAt,
                    remindedDay: g.remindedDay,
                    remindedSoon: g.remindedSoon,
                },
                select: { id: true },
            });
            await this.moveParts(tx, id, to);
            await tx.gig.update({ where: { id }, data: { operation: true, sessionAt: null, sessionEndAt: null, remindedDay: false, remindedSoon: false } });
            return to;
        });
        this.gigs.post(teamId);
        return this.gigs.view(id, user);
    }

    /** Back to a normal gig, from its only team. What that team had of its own becomes the gig's. */
    async downgrade(user: Me, id: string): Promise<GigView> {
        await this.operation(user, id);
        await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const g = await tx.gig.findUniqueOrThrow({ where: { id }, include: { teams: true, intel: true } });
            if (!g.operation) throw new BadRequestException('This is a normal gig already.');
            const [team, ...more] = g.teams;
            if (!team || more.length) throw new BadRequestException('Get it down to one team first.');
            if (team.status !== g.status) throw new BadRequestException(`${team.teamName} is ${team.status}, so it has to stay an Operation.`);
            if (g.intel.length) throw new BadRequestException('Remove its intel first: normal gigs have none.');
            const brief = [g.brief, team.brief].filter(Boolean).join('\n\n');
            if (brief.length > 4000) throw new BadRequestException("Its brief and the team's are too long together. Shorten one first.");
            checkEb(g.pay + team.pay, 'pay');
            await this.moveParts(tx, team.id, id);
            await tx.gig.update({
                where: { id },
                data: {
                    operation: false,
                    brief,
                    pay: g.pay + team.pay,
                    sessionAt: team.sessionAt,
                    sessionEndAt: team.sessionEndAt,
                    remindedDay: team.remindedDay,
                    remindedSoon: team.remindedSoon,
                    conditions: [],
                    minIp: null,
                    needRoles: [],
                    inviteOnly: false,
                    allBonus: null,
                    hideDebriefs: false,
                    debriefsShown: false,
                },
            });
            await tx.gig.delete({ where: { id: team.id } });
        });
        this.gigs.post(id);
        return this.gigs.view(id, user);
    }

    /** Moves what a team has of its own between it and the gig. */
    private async moveParts(tx: Tx, from: string, to: string) {
        const where = { where: { gigId: from }, data: { gigId: to } };
        await tx.gigSlot.updateMany(where);
        await tx.gigReserve.updateMany(where);
        await tx.gigObjective.updateMany(where);
        await tx.chat.updateMany(where);
        await tx.criticalInjury.updateMany(where);
    }

    /** Conditions, who can sign up, the bonus for every team, and whether debriefs are kept back. */
    async settings(user: Me, id: string, input: OperationInput): Promise<GigView> {
        await this.operation(user, id);
        checkEb(input.allBonus, 'the bonus');
        await this.prisma.gig.update({ where: { id }, data: input });
        this.gigs.post(id);
        return this.gigs.view(id, user);
    }

    async addTeam(user: Me, id: string, input: TeamInput): Promise<GigView> {
        await this.operation(user, id);
        this.checkMoney(input);
        await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const g = await tx.gig.findUniqueOrThrow({ where: { id }, include: { teams: { select: { teamName: true, teamPosition: true } } } });
            this.checkOpen(g);
            if (g.teams.length >= MAX_TEAMS) throw new BadRequestException(`${MAX_TEAMS} teams max.`);
            this.checkName(input.name, g.teams);
            const team = await tx.gig.create({
                data: {
                    ...sharedWithTeams(g),
                    name: teamGigName(g.name, input.name),
                    teamName: input.name,
                    teamPosition: Math.max(-1, ...g.teams.map((t) => t.teamPosition)) + 1,
                    brief: input.brief,
                    pay: input.pay,
                    status: g.status,
                    createdBy: g.createdBy,
                    operationId: id,
                },
                select: { id: true },
            });
            await this.gigs.writeObjectives(tx, team.id, input.objectives);
            await this.gigs.writeSlots(tx, team.id, input.slots);
        });
        this.gigs.post(id);
        return this.gigs.view(id, user);
    }

    async updateTeam(user: Me, teamId: string, input: TeamInput): Promise<GigView> {
        const { team, id } = await this.team(user, teamId);
        this.checkMoney(input);
        await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const g = await tx.gig.findUniqueOrThrow({ where: { id }, include: { teams: { where: { id: { not: teamId } }, select: { teamName: true } } } });
            this.checkOpen(g);
            this.checkName(input.name, g.teams);
            const { count } = await tx.gig.updateMany({ where: { id: teamId, status: team.status }, data: { name: teamGigName(g.name, input.name), teamName: input.name, brief: input.brief, pay: input.pay } });
            if (!count) throw new BadRequestException('Someone else just changed this team. Look again.');
            await tx.gigObjective.deleteMany({ where: { gigId: teamId } });
            await this.gigs.writeObjectives(tx, teamId, input.objectives);
            await this.gigs.writeSlots(tx, teamId, input.slots);
        });
        // More slots can mean room for reserves
        await this.gigs.afterRemoval(teamId);
        return this.gigs.view(id, user);
    }

    /** Takes a team off. Only an empty one: anyone on it has to be taken off or moved first. */
    async removeTeam(user: Me, teamId: string): Promise<GigView> {
        const { id } = await this.team(user, teamId);
        await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            await lockGig(tx, teamId);
            if ((await tx.gigSlot.count({ where: { gigId: teamId, userId: { not: null } } })) || (await tx.gigReserve.count({ where: { gigId: teamId } }))) throw new BadRequestException('Take everyone off the team first.');
            if ((await tx.gig.count({ where: { operationId: id } })) < 2) throw new BadRequestException('An Operation needs at least one team.');
            await tx.gig.delete({ where: { id: teamId } });
        });
        this.gigs.post(id);
        return this.gigs.view(id, user);
    }

    // Intel

    async addIntel(user: Me, id: string, input: IntelInput): Promise<GigView> {
        await this.operation(user, id);
        await this.checkIntel(id, input);
        if ((await this.prisma.gigIntel.count({ where: { gigId: id } })) >= MAX_INTEL) throw new BadRequestException(`That's ${MAX_INTEL} pieces of intel, the most one Operation holds.`);
        await this.prisma.gigIntel.create({ data: { gigId: id, ...input } });
        await this.library.refreshUsage([input.imageId]);
        return this.gigs.view(id, user);
    }

    async updateIntel(user: Me, id: string, intelId: string, input: IntelInput): Promise<GigView> {
        await this.operation(user, id);
        await this.checkIntel(id, input);
        const had = await this.intel(id, intelId);
        await this.prisma.gigIntel.update({ where: { id: intelId }, data: input });
        await this.library.refreshUsage([had.imageId, input.imageId]);
        return this.gigs.view(id, user);
    }

    async removeIntel(user: Me, id: string, intelId: string): Promise<GigView> {
        await this.operation(user, id);
        const had = await this.intel(id, intelId);
        await this.prisma.gigIntel.delete({ where: { id: intelId } });
        await this.library.refreshUsage([had.imageId]);
        return this.gigs.view(id, user);
    }

    private async intel(id: string, intelId: string) {
        const row = await this.prisma.gigIntel.findFirst({ where: { id: intelId, gigId: id } });
        if (!row) throw new NotFoundException("That intel's gone.");
        return row;
    }

    private async checkIntel(id: string, input: IntelInput) {
        if (input.teamId && !(await this.prisma.gig.count({ where: { id: input.teamId, operationId: id } }))) throw new BadRequestException("That team isn't on this Operation.");
        if (input.imageId && !(await this.library.exists(input.imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
    }

    // The end

    /** Shows everyone the debriefs that were kept with their teams. */
    async reveal(user: Me, id: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const { count } = await this.prisma.gig.updateMany({ where: { id, operation: true, hideDebriefs: true, debriefsShown: false, status: { in: ACTIVE } }, data: { debriefsShown: true } });
        if (!count) throw new BadRequestException('Nothing is being kept back.');
        this.gigs.post(id, { note: teamDebriefs });
        return this.gigs.view(id, user);
    }

    /** Pays a finished team what it's waiting for, ahead of the others. */
    async release(user: Me, teamId: string): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const team = await this.gigs.row(teamId);
        if (!team.operationId) throw new BadRequestException("That isn't a team.");
        const paid = new Paying(this.bank, user);
        const earned = await this.prisma.$transaction(async (tx) => {
            await this.claim(tx, teamId);
            const earned = await this.earned(tx, team);
            for (const e of earned) await paid.pay(tx, e.runner, e.eb, team);
            return earned;
        });
        await paid.tell(earned.map((e) => e.runner));
        const payouts = earned.filter((e) => e.eb).map((e): Payout => ({ userId: e.userId, handle: e.runner.handle, eb: e.eb, ip: 0, hq: [], extras: [], banked: paid.into.get(e.runner.id) ?? null, later: true }));
        this.gigs.post(teamId, { note: voice.teamPaid(), after: (view) => this.posts.sendPayouts(view, payouts) });
        return this.gigs.view(team.operationId, user);
    }

    /**
     * Closes the Operation, once every team has played or been called off: the main objective is
     * paid to everyone on the teams that share in it, and teams still waiting for their own pay get
     * it. Anyone who died since is paid too: it goes to their account, for their will to leave.
     */
    async finish(user: Me, id: string, input: FinishInput): Promise<GigView> {
        if (!user.isAdmin) throw new ForbiddenException();
        const gig = await this.gigs.row(id);
        if (!gig.operation) throw new BadRequestException("That isn't an Operation.");
        if (!ACTIVE.includes(gig.status)) throw new BadRequestException('Only a live Operation can be paid out.');
        checkEb(input.eb, 'the pay');
        checkIp(input.ip, 'the IP');
        const fixer = gig.fixerRunnerId ? await this.prisma.runner.findUnique({ where: { id: gig.fixerRunnerId } }) : null;
        const percent = fixer?.ownerId && input.fixerCut ? input.fixerCut : null;

        const paid = new Paying(this.bank, user);
        /** What each runner gets now, a line a part */
        const totals = new Map<string, Earned & { lines: string[]; shares: boolean }>();
        const { cut, people } = await this.prisma.$transaction(async (tx) => {
            await lockGig(tx, id);
            const teams = await tx.gig.findMany({ where: { operationId: id }, orderBy: { teamPosition: 'asc' } });
            const waiting = teams.filter((t) => ACTIVE.includes(t.status));
            if (waiting.length) throw new BadRequestException(`${waiting.map((t) => t.teamName).join(' and ')} ${waiting.length === 1 ? "isn't" : "aren't"} done yet.`);
            const played = teams.filter((t) => t.status === 'completed');
            if (!played.length) throw new BadRequestException('No team played this one. Cancel it instead.');
            if (input.teamIds.some((t) => !played.some((p) => p.id === t))) throw new BadRequestException('Only teams that played can be paid.');

            // Their teams' own pay, for those still waiting for it, and all of it for the fixer's cut
            let teamPay = 0;
            const sharing: Earned[] = [];
            for (const team of played) {
                const earned = await this.earned(tx, team);
                teamPay += team.splitPay ? (team.rewardEb ?? 0) : (team.rewardEb ?? 0) * earned.length;
                if (input.teamIds.includes(team.id)) sharing.push(...earned);
                for (const e of earned) totals.set(e.runner.id, { ...e, eb: 0, lines: [], shares: input.teamIds.includes(team.id) });
                if (team.paidAt) continue;
                await this.claim(tx, team.id);
                for (const e of earned) {
                    await paid.pay(tx, e.runner, e.eb, team);
                    const t = totals.get(e.runner.id)!;
                    t.eb += e.eb;
                    if (e.eb) t.lines.push(`${team.teamName}'s pay: ${eb(e.eb)}`);
                }
            }

            // The main objective: each, or a pot with the odd eddies going to the oldest characters
            const oldestFirst = [...sharing].sort((a, b) => a.runner.createdAt.getTime() - b.runner.createdAt.getTime() || a.runner.id.localeCompare(b.runner.id));
            const shares = gig.splitPay ? splitPot(input.eb ?? 0, oldestFirst.length) : oldestFirst.map(() => input.eb ?? 0);
            const mainPay = shares.reduce((sum, n) => sum + n, 0);
            for (const [i, e] of oldestFirst.entries()) {
                if (!shares[i]) continue;
                await paid.pay(tx, e.runner, shares[i], gig);
                const t = totals.get(e.runner.id)!;
                t.eb += shares[i];
                t.lines.push(`The Operation: ${eb(shares[i])}`);
            }
            await tx.gigReward.deleteMany({ where: { gigId: id } });
            const rows = oldestFirst.flatMap((e, i) => (shares[i] ? [{ gigId: id, runnerId: e.runner.id, share: shares[i] }] : []));
            if (rows.length) await tx.gigReward.createMany({ data: rows });
            await creditGigIp(tx, { id, name: gig.name }, new Map(sharing.map((e) => [e.runner.id, input.ip ?? 0])), user.id);

            const cut: FixerCut | null =
                fixer?.ownerId && percent ? { userId: fixer.ownerId, runnerId: fixer.id, handle: fixer.fixerAlias ?? fixer.handle, percent, eb: fixerCutOf(percent, teamPay + mainPay), banked: null } : null;
            if (cut && fixer) cut.banked = await paid.pay(tx, fixer, cut.eb, gig, `Fixer's cut: ${gig.name}`);
            const now = new Date();
            const { count } = await tx.gig.updateMany({
                where: { id, status: { in: ACTIVE } },
                data: {
                    status: 'completed',
                    completedAt: now,
                    paidAt: now,
                    summary: input.summary,
                    rewardEb: mainPay ? input.eb : null,
                    rewardIp: input.ip,
                    rewardText: input.text,
                    fixerCutPercent: cut?.percent ?? null,
                    fixerCutEb: cut?.eb ?? null,
                },
            });
            if (!count) throw new BadRequestException('Only a live Operation can be paid out.');
            return { cut, people: [...totals.values()].map((t) => t.runner) };
        });
        await paid.tell([...people, ...(fixer ? [fixer] : [])]);

        const payouts = [...totals.values()].map(
            (t): Payout => ({
                userId: t.userId,
                handle: t.runner.handle,
                eb: t.eb,
                ip: t.shares ? (input.ip ?? 0) : 0,
                hq: [],
                extras: [...(t.lines.length > 1 ? t.lines : []), ...(t.shares && input.text ? [input.text] : [])],
                banked: paid.into.get(t.runner.id) ?? null,
                later: true,
            }),
        ).filter((p) => p.eb || p.ip || p.extras.length);
        const keptBack = gig.hideDebriefs && !gig.debriefsShown;
        this.gigs.post(id, {
            note: (view, emoji) => [...(keptBack ? teamDebriefs(view, emoji) : []), ...debriefMessages(view, emoji, config.PUBLIC_URL)],
            after: (view) => this.posts.sendPayouts(view, payouts),
        });
        const view = await this.gigs.view(id, user);
        if (cut && cut.eb > 0) this.debrief.tellFixer(view, cut);
        return view;
    }

    /** Marks a finished team as paid. Only one of two at once gets to. */
    private async claim(tx: Tx, teamId: string) {
        const { count } = await tx.gig.updateMany({ where: { id: teamId, operationId: { not: null }, status: 'completed', paidAt: null }, data: { paidAt: new Date() } });
        if (!count) throw new BadRequestException("That team isn't waiting for its pay.");
    }

    /** What a finished team's debrief gave each of its runners. Runners deleted since are left out. */
    private async earned(tx: Tx, team: Gig): Promise<Earned[]> {
        const slots = await tx.gigSlot.findMany({ where: { gigId: team.id, userId: { not: null }, runnerId: { not: null } }, include: { runner: true }, orderBy: { position: 'asc' } });
        const rewards = new Map((await tx.gigReward.findMany({ where: { gigId: team.id } })).map((r) => [r.runnerId, r]));
        return slots.map((s) => {
            const own = rewards.get(s.runnerId!);
            return { runner: s.runner!, userId: s.userId!, eb: (team.splitPay ? (own?.share ?? 0) : (team.rewardEb ?? 0)) + (own?.eb ?? 0) };
        });
    }

    // Checks

    private async editable(user: Me, id: string): Promise<Gig> {
        const gig = await this.gigs.row(id);
        if (!canEditGig(user, gig)) throw new ForbiddenException();
        if (gig.operationId) throw new BadRequestException("That's a team. Change it from its Operation.");
        return gig;
    }

    private async operation(user: Me, id: string): Promise<Gig> {
        const gig = await this.editable(user, id);
        if (!gig.operation) throw new BadRequestException("That isn't an Operation.");
        return gig;
    }

    private async team(user: Me, teamId: string): Promise<{ team: Gig; id: string }> {
        const team = await this.gigs.row(teamId);
        if (!team.operationId) throw new BadRequestException("That isn't a team.");
        await this.operation(user, team.operationId);
        if (team.status === 'completed' || team.status === 'cancelled') throw new BadRequestException(`${team.teamName} is done.`);
        return { team, id: team.operationId };
    }

    private checkOpen(g: Gig) {
        if (g.status === 'completed' || g.status === 'cancelled') throw new BadRequestException(voice.notActive);
    }

    private checkName(name: string, others: { teamName: string | null }[]) {
        if (others.some((t) => t.teamName?.toLowerCase() === name.toLowerCase())) throw new BadRequestException(`There's a team called ${name} already.`);
    }

    private checkMoney(input: TeamInput) {
        checkEb(input.pay, 'hazard pay');
        for (const o of input.objectives) checkEb(o.bonus, 'an objective bonus');
    }
}

/** Every finished team's debrief, one after another. */
const teamDebriefs: Extract<Note, (...args: never[]) => unknown> = (view, emoji) =>
    (view.operation?.teams ?? []).filter((t) => t.status === 'completed').flatMap((t) => debriefMessages(t, emoji, config.PUBLIC_URL));

/** Money going into runners' accounts, as a finished gig's does, and who has to hear that theirs changed. */
class Paying {
    /** The account each runner's went into */
    readonly into = new Map<string, string>();
    private readonly accounts: string[] = [];
    private readonly crews: string[] = [];

    constructor(
        private readonly bank: BankService | undefined,
        private readonly by: Me,
    ) {}

    async pay(tx: Tx, runner: Runner, amount: number, gig: { id: string; name: string }, note = gig.name): Promise<string | null> {
        if (!this.bank || !amount) return null;
        const paid = await this.bank.depositGig(tx, runner, amount, { kind: 'gig', note, gigId: gig.id, byName: this.by.name, byUserId: this.by.id });
        if (!paid) return null;
        this.into.set(runner.id, paid.label);
        this.accounts.push(...paid.accountIds);
        this.crews.push(...paid.crewIds);
        return paid.label;
    }

    async tell(runners: Runner[]) {
        if (!this.bank || !this.into.size) return;
        await this.bank.tellHolders(this.accounts, runners.filter((r) => this.into.has(r.id)).map((r) => r.ownerId));
        if (this.crews.length) await this.bank.tellCrews([...new Set(this.crews)]);
    }
}
