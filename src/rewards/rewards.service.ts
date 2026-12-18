import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import type { Runner } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { ChatsService } from '../chats/chats.service';
import { checkEb, checkIp } from '../limits';
import { PrismaService, type Tx } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { type CrewEb, type Gives, type GrantInput, grantProblem, type GrantResult, type GrantView, givesText } from '../shared/rewards';
import type { ChatNoticeView, Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';

type By = Pick<Me, 'id' | 'isAdmin' | 'name'>;
type Recipient = Pick<Runner, 'id' | 'handle' | 'slug' | 'ownerId' | 'ip'>;

/** What one runner got, for their player's message. */
export interface RunnerGot {
    runner: Recipient;
    /** What it was */
    gives: Pick<Gives, 'ip' | 'eb' | 'dt'>;
    ip: 'given' | 'untracked' | null;
    /** The account it went into, or unbanked: they don't bank, so it's theirs to add by hand */
    eb: { into: string } | 'unbanked' | null;
    dt: boolean;
    accountIds: string[];
}

/** What one crew got. */
export interface CrewGot {
    crew: { id: string; name: string };
    hqIp: number | null;
    /** Eddies into its accounts, and which */
    eb: { amount: number; into: string[] } | null;
}

const RUNNER_SELECT = { id: true, handle: true, slug: true, ownerId: true, ip: true } as const;

/** Players with runners that can be given things: active, with a player. */
const ACTIVE = { status: 'active', ownerId: { not: null } } as const;

/** Long enough for a grant to everyone, which writes a few rows a runner. */
const LONG_TX = { timeout: 120_000, maxWait: 10_000 };

/**
 * Giving runners and crews IP, eddies, DT and HQ IP, through each ledger, for grants (admins, to
 * a runner, a crew or everyone) and coupons (the news). Runners who don't track their IP, or
 * don't bank, get nothing recorded for those: their players are told what to add themselves.
 */
@Injectable()
export class RewardsService {
    private readonly logger = new Logger(RewardsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly downtime: DowntimeService,
        private readonly bank: BankService,
        @Optional() private readonly chats?: ChatsService,
    ) {}

    // Giving, inside the caller's transaction

    /** IP, eddies and DT to one runner. */
    async toRunner(tx: Tx, by: By, runner: Recipient, g: Pick<Gives, 'ip' | 'eb' | 'dt'>, note: string, now = Date.now()): Promise<RunnerGot> {
        const got: RunnerGot = { runner, gives: { ip: g.ip, eb: g.eb, dt: g.dt }, ip: null, eb: null, dt: false, accountIds: [] };
        if (g.ip) {
            const { count } = await tx.runner.updateMany({ where: { id: runner.id, ip: { not: null } }, data: { ip: { increment: g.ip }, ipEarned: { increment: g.ip } } });
            if (count) await tx.ipEntry.create({ data: { runnerId: runner.id, amount: g.ip, kind: 'grant', note, createdBy: by.id } });
            got.ip = count ? 'given' : 'untracked';
        }
        if (g.eb) {
            const into = await this.bank.depositPrimary(tx, runner.id, g.eb, { kind: 'reward', note, byName: by.name ?? 'Admin', byUserId: by.id });
            got.eb = into ? { into: into.name } : 'unbanked';
            if (into) got.accountIds.push(into.id);
        }
        if (g.dt) {
            await this.downtime.addWithin(tx, by, runner.id, g.dt, note, now);
            got.dt = true;
        }
        return got;
    }

    /** HQ IP, and eddies into its accounts (its income split divides them), to one crew. */
    async toCrew(tx: Tx, by: By, crew: { id: string; name: string }, g: { hqIp: number | null; eb: number | null }, note: string): Promise<CrewGot> {
        if (g.hqIp) await tx.crewHqEntry.create({ data: { crewId: crew.id, amount: g.hqIp, note, byUserId: by.id, byName: by.name } });
        const parts = g.eb ? await this.bank.creditCrewIncome(tx, crew.id, g.eb, { byName: by.name ?? 'Admin', byUserId: by.id, note }) : [];
        return { crew, hqIp: g.hqIp, eb: parts.length ? { amount: g.eb!, into: parts.map((p) => p.account.name) } : null };
    }

    /** After the transaction: bank pages refresh for whoever's money moved. */
    async refreshBanks(runners: RunnerGot[], crewIds: string[]) {
        const accounts = runners.flatMap((r) => r.accountIds);
        if (accounts.length) await this.bank.tellHolders(accounts);
        if (crewIds.length) await this.bank.tellCrews(crewIds);
    }

    // Grants

    /** Admins giving IP, eddies, DT or HQ IP to a runner, a crew or everyone. Their players hear from DEADLINE. */
    async grant(user: Me, input: GrantInput, now = Date.now()): Promise<GrantResult> {
        if (!user.isAdmin) throw new ForbiddenException();
        const problem = grantProblem(input);
        if (problem) throw new BadRequestException(problem);
        checkIp(input.ip, 'IP');
        checkIp(input.hqIp, 'HQ IP');
        checkEb(input.eb, 'Eddies');

        const crewEb: CrewEb | null = input.to === 'crew' && input.eb ? input.crewEb : null;
        const { runners, crews, label } = await this.recipients(input);
        // Each runner's IP, DT and (unless a crew's go to its accounts) eddies
        const each = { ip: input.ip, dt: input.dt, eb: crewEb === 'account' ? null : input.eb };
        const forCrews = { hqIp: input.hqIp, eb: crewEb === 'account' ? input.eb : null };
        const giveRunners = !!(each.ip || each.dt || each.eb);
        const giveCrews = !!(forCrews.hqIp || forCrews.eb);
        if (giveRunners && !runners.length && !giveCrews) throw new BadRequestException(input.to === 'crew' ? 'Nobody in that crew is active.' : 'No active runners to give it to.');

        const note = input.note;
        const done = await this.prisma.$transaction(async (tx) => {
            const got: RunnerGot[] = [];
            if (giveRunners) for (const r of runners) got.push(await this.toRunner(tx, user, r, each, note, now));
            const crewGot: CrewGot[] = [];
            if (giveCrews) for (const c of crews) crewGot.push(await this.toCrew(tx, user, c, forCrews, note));
            await tx.grant.create({
                data: {
                    target: input.to,
                    runnerId: input.to === 'runner' ? input.runnerId : null,
                    crewId: input.to === 'crew' ? input.crewId : null,
                    label,
                    ip: input.ip,
                    eb: input.eb,
                    dt: input.dt,
                    hqIp: input.hqIp,
                    crewEb,
                    note,
                    runners: got.length,
                    crews: crewGot.length,
                    byUserId: user.id,
                    byName: user.name ?? 'Admin',
                },
            });
            return { got, crewGot };
        }, LONG_TX);

        await this.refreshBanks(
            done.got,
            done.crewGot.filter((c) => c.eb).map((c) => c.crew.id),
        );
        void this.tellPlayers(done.got, done.crewGot, note).catch((err) => this.logger.error(`Couldn't tell players about a grant: ${err}`));
        return {
            runners: done.got.length,
            crews: done.crewGot.length,
            unbanked: done.got.filter((g) => g.eb === 'unbanked').map((g) => atHandle(g.runner)),
            untracked: done.got.filter((g) => g.ip === 'untracked').map((g) => atHandle(g.runner)),
        };
    }

    /** The latest grants. Admins only. */
    async grants(user: Me): Promise<GrantView[]> {
        if (!user.isAdmin) throw new ForbiddenException();
        const rows = await this.prisma.grant.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
        return rows.map((g) => ({
            id: g.id,
            target: g.target as GrantView['target'],
            label: g.label,
            ip: g.ip,
            eb: g.eb,
            dt: g.dt,
            hqIp: g.hqIp,
            crewEb: g.crewEb as CrewEb | null,
            note: g.note,
            runners: g.runners,
            crews: g.crews,
            by: g.byName,
            at: g.createdAt.getTime(),
        }));
    }

    /** Who a grant reaches, and what to call them. */
    private async recipients(input: GrantInput): Promise<{ runners: Recipient[]; crews: { id: string; name: string }[]; label: string }> {
        if (input.to === 'runner') {
            const runner = await this.prisma.runner.findUnique({ where: { id: input.runnerId! }, select: { ...RUNNER_SELECT, status: true } });
            if (!runner) throw new NotFoundException('No such runner.');
            if (!runner.ownerId) throw new BadRequestException(`${runner.handle} is an NPC.`);
            if (runner.status !== 'active') throw new BadRequestException(`${runner.handle} is ${runner.status}.`);
            return { runners: [runner], crews: [], label: atHandle(runner) };
        }
        if (input.to === 'crew') {
            const crew = await this.prisma.crew.findUnique({ where: { id: input.crewId! }, select: { id: true, name: true } });
            if (!crew) throw new NotFoundException('No such crew.');
            const runners = await this.prisma.runner.findMany({ where: { ...ACTIVE, memberships: { some: { crewId: crew.id } } }, select: RUNNER_SELECT, orderBy: { handle: 'asc' } });
            return { runners, crews: [crew], label: crew.name };
        }
        const [runners, crews] = await Promise.all([this.prisma.runner.findMany({ where: ACTIVE, select: RUNNER_SELECT, orderBy: { handle: 'asc' } }), this.prisma.crew.findMany({ select: { id: true, name: true }, orderBy: { name: 'asc' } })]);
        return { runners, crews, label: 'Everyone' };
    }

    /**
     * One DEADLINE message to each player reached: their runners and what each got, and their
     * crews'. Crew HQ IP and eddies go to everyone in the crew.
     */
    private async tellPlayers(got: RunnerGot[], crewGot: CrewGot[], note: string) {
        if (!this.chats) return;
        const players = new Map<string, { name: string; value: string }[]>();
        const add = (userId: string | null, field: { name: string; value: string }) => {
            if (!userId) return;
            const list = players.get(userId) ?? [];
            if (!list.some((f) => f.name === field.name)) list.push(field);
            players.set(userId, list);
        };
        for (const g of got) add(g.runner.ownerId, { name: atHandle(g.runner), value: runnerLine(g) });
        if (crewGot.length) {
            const members = await this.prisma.crewMember.findMany({ where: { crewId: { in: crewGot.map((c) => c.crew.id) } }, select: { crewId: true, runner: { select: { ownerId: true } } } });
            for (const c of crewGot) {
                const value = crewLine(c);
                for (const m of members.filter((m) => m.crewId === c.crew.id)) add(m.runner.ownerId, { name: c.crew.name, value });
            }
        }
        for (const [userId, fields] of players) {
            const notice: ChatNoticeView = {
                icon: '🎁',
                title: 'From the admins',
                lines: [note, ...(fields.some((f) => f.value.includes('(by hand)')) ? ['The board isn\'t tracking what says "by hand" for them yet: add it to their sheet.'] : [])],
                fields,
                tone: 'green',
                link: null,
            };
            await this.chats.system(userId, '', [], notice).catch((err) => this.logger.error(`Couldn't tell ${userId} about a grant: ${err}`));
        }
    }
}

/** "+5 IP, 1,000eb into Main, +2 DT" */
export function runnerLine({ gives, ip, eb, dt }: RunnerGot): string {
    const parts: string[] = [];
    if (ip && gives.ip) parts.push(`+${gives.ip} IP${ip === 'untracked' ? ' (by hand)' : ''}`);
    if (eb && gives.eb) parts.push(`${gives.eb.toLocaleString('en-GB')}eb${eb === 'unbanked' ? ' (by hand)' : ` into ${eb.into}`}`);
    if (dt && gives.dt) parts.push(`+${gives.dt} DT`);
    return parts.join(', ');
}

/** "+5 HQ IP, 2,000eb into Crew fund" */
export function crewLine(c: CrewGot): string {
    return givesText({ ip: null, eb: null, dt: null, hqIp: c.hqIp }) + (c.eb ? `${c.hqIp ? ', ' : ''}${c.eb.amount.toLocaleString('en-GB')}eb into ${c.eb.into.join(' and ')}` : '');
}
