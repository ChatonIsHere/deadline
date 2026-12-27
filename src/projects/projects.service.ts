import { BadRequestException, ConflictException, ForbiddenException, HttpException, Inject, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { type Invention, Prisma } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { config } from '../config';
import type { DiceRoller } from '../dice/quinn.service';
import { QuinnService } from '../dice/quinn.service';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { InventoryService, type PutIn } from '../inventory/inventory.service';
import { rankMap } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { SettingsService } from '../settings/settings.service';
import { type Entry, findEntry, KIND_BY_ID } from '../shared/compendium';
import { type EntryData, homebrewEntry, type HomebrewKind } from '../shared/compendium/homebrew';
import { CHECK_DIE, checkDice, signed } from '../shared/dice';
import { beats, categoryOf, inventionBonus, type InventionDice, inventionDt, type InventionQuinn, type InventionRolled, type InventorRole, jobBonus, jobCost, jobKindOf, lostDt, makeProblem, makerIn, makerRole, makesText, nameOf, planJob } from '../shared/inventions';
import { eb } from '../shared/money';
import {
    begun,
    bookUpgrade,
    canMake,
    complete,
    costsTotal,
    dtRoom,
    funded,
    madeText,
    MAX_INVITES,
    MAX_PROJECTS,
    noContainer,
    planEntry,
    planUpgrade,
    type ProjectAnswer,
    type ProjectContainer,
    type ProjectDt,
    type ProjectEdit,
    projectHalf,
    type ProjectKind,
    type ProjectNeed,
    type ProjectPay,
    projectRolls,
    type ProjectsList,
    type ProjectSpec,
    type ProjectStart,
    type ProjectStatus,
    projectTitle,
    type ProjectView,
    rollDue,
    STUDIO_WEEK,
    type StudioProjectView,
    TABLE_SKILL,
} from '../shared/projects';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';
import { type Addons, inventorOf } from './inventor';
import { blueprinted, pricingOf, SchematicsService, shapeOf, WITH_RUNNER } from './schematics.service';

type Tx = Prisma.TransactionClient;
const GONE = "That project is gone, or isn't yours to see.";
const CHANGED = 'It changed while you were on it. Have another look, then try again.';
/** Finished and dropped ones the page shows */
const PAST_SHOWN = 100;

const RUNNER = { select: { id: true, slug: true, handle: true, ownerId: true } } as const;
const WITH = {
    runner: RUNNER,
    costs: { orderBy: { position: 'asc' } },
    payments: { orderBy: { createdAt: 'asc' }, include: { runner: { select: { ownerId: true } } } },
    invites: { orderBy: { createdAt: 'asc' }, include: { runner: RUNNER } },
} as const satisfies Prisma.ProjectInclude;
type Row = Prisma.ProjectGetPayload<{ include: typeof WITH }>;

const changed = (err: unknown) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') throw new ConflictException(CHANGED);
    throw err;
};
/** A container that's gone or full doesn't stop a project finishing. Anything else that goes wrong does. */
const refusal = (err: unknown): HttpException => {
    if (err instanceof HttpException) return err;
    throw err;
};
const specOf = (r: { spec: Prisma.JsonValue }) => r.spec as unknown as ProjectSpec;
const givenOf = (r: Pick<Row, 'payments'>) => r.payments.reduce((sum, p) => sum + (p.returnedAt ? 0 : p.amount), 0);
const stateOf = (r: Row) => ({ ...r, given: givenOf(r) });
const titleOf = (r: Row) => projectTitle({ kind: r.kind as ProjectKind, name: r.name, spec: specOf(r) });

/**
 * Runners' projects (shared/projects.ts): what each costs goes in first, from its runner or
 * whoever they ask, then the runner's DT, stopping halfway for the roll when there is one. Dropped
 * before any work, everyone's money goes back to them. Inventing something is one too: it starts
 * when its price is taken (InventionsService), and finished, the invention's known.
 */
@Injectable()
export class ProjectsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly notify: NotifyService,
        private readonly schematics: SchematicsService,
        private readonly downtime: DowntimeService,
        private readonly inventory: InventoryService,
        private readonly bank: BankService,
        @Inject(SettingsService) private readonly settings: Addons,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    /** Their runners' and ones they're asked to help with, newest first; everyone's for admins */
    async list(user: Me): Promise<ProjectsList> {
        const theirs: Prisma.ProjectWhereInput = user.isAdmin ? {} : { OR: [{ runner: { ownerId: user.id } }, { invites: { some: { runner: { ownerId: user.id } } } }, { payments: { some: { returnedAt: null, runner: { ownerId: user.id } } } }] };
        const [open, past, studio] = await Promise.all([
            this.prisma.project.findMany({ where: { AND: [theirs, { status: 'open' }] }, include: WITH, orderBy: { createdAt: 'desc' } }),
            this.prisma.project.findMany({ where: { AND: [theirs, { status: { not: 'open' } }] }, include: WITH, orderBy: { closedAt: 'desc' }, take: PAST_SHOWN }),
            this.prisma.crewProject.findMany({ where: user.isAdmin ? {} : { runner: { ownerId: user.id } }, include: { crew: { select: { id: true, slug: true, name: true } } }, orderBy: { createdAt: 'asc' } }),
        ]);
        return { projects: [...open, ...past].map((p) => this.view(user, p)), studio: studio.map((s): StudioProjectView => ({ id: s.id, runnerId: s.runnerId, crew: s.crew, name: s.name, weeks: s.weeks })) };
    }

    async get(user: Me, id: string): Promise<ProjectView> {
        const row = await this.find(user, id);
        const view = this.view(user, row);
        if (view.access === 'helper') return view;
        const events = await this.prisma.projectEvent.findMany({ where: { projectId: id }, orderBy: { seq: 'asc' } });
        return { ...view, history: events.map((e) => ({ id: e.id, action: e.action, by: e.byName, note: e.note, at: e.at.getTime() })) };
    }

    /** Every open project of these inventions, for their pages */
    async ofInventions(user: Me, inventionIds: string[]): Promise<Map<string, ProjectView[]>> {
        const rows = inventionIds.length ? await this.prisma.project.findMany({ where: { inventionId: { in: inventionIds }, status: 'open' }, include: WITH, orderBy: { createdAt: 'asc' } }) : [];
        const out = new Map<string, ProjectView[]>();
        for (const r of rows) out.set(r.inventionId!, [...(out.get(r.inventionId!) ?? []), this.view(user, r)]);
        return out;
    }

    // ---- Starting

    async start(user: Me, input: ProjectStart): Promise<ProjectView> {
        const invention = input.from === 'invention' ? await this.prisma.invention.findUnique({ where: { id: input.inventionId }, include: WITH_RUNNER }) : null;
        if (input.from === 'invention' && (!invention || (!user.isAdmin && invention.runner.ownerId !== user.id))) throw new NotFoundException("That invention is gone, or isn't yours.");
        const who = await inventorOf(this.prisma, this.settings, user, input.from === 'invention' ? invention!.runnerId : input.runnerId);
        const { runner } = who;
        if (!runner.ownerId) throw new BadRequestException("NPCs don't have projects here.");
        if (runner.status === 'dead') throw new BadRequestException(`${runner.handle} is dead.`);
        /** Whether they can, as this role, in this table. Admins can start one for anyone. */
        const allow = (as: InventorRole, table: HomebrewKind, kind: 'make' | 'fit') => {
            const problem = user.isAdmin ? null : makeProblem(as, table, kind, who.can, who.byRank);
            if (problem) throw new BadRequestException(problem);
        };
        const interfaceRank = rankMap(runner.roleRanks).Netrunner ?? null;
        let data: Omit<Prisma.ProjectUncheckedCreateInput, 'runnerId' | 'byName'>;
        let cost: number;
        if (input.from === 'invention') {
            const i = invention!;
            if (i.status !== 'known') throw new ConflictException(CHANGED);
            const shape = shapeOf(i);
            const pricing = pricingOf(i)!;
            const kind = jobKindOf(shape);
            if (!blueprinted(i)) throw new BadRequestException(`No blueprint came with it, so there's nothing to ${kind} it from.`);
            const as = makerRole(shape);
            allow(as, shape.table, kind);
            if (kind === 'fit') this.fitted(input);
            const plan = planJob({ ...shape, pricing }, input)!;
            const container = kind === 'make' ? await this.container(user, runner.id, shape.table, input.container) : undefined;
            // Cost #2 of a kit is paid with it: once, so not while another's under way either
            const earlier = i.made + (await this.prisma.project.count({ where: { inventionId: i.id, kind: 'fit', status: 'open' } }));
            cost = jobCost({ ...shape, pricing, made: earlier }, plan);
            const from = i.route === 'commission' ? (pricing.npc ?? 'an NPC Tech') : i.runner.handle;
            data = {
                kind,
                name: nameOf(i).slice(0, 80),
                inventionId: i.id,
                dv: plan.dv,
                dtNeed: plan.dt,
                quantity: kind === 'fit' ? 1 : input.quantity,
                spec: this.spec({
                    as,
                    bonus: jobBonus(as, kind, (i.proposal as EntryData).skill as string | undefined, interfaceRank),
                    category: plan.category,
                    materials: plan.materials,
                    description: `${makesText({ ...shape, proposal: i.proposal as EntryData }, KIND_BY_ID[shape.table].one)}, from ${from}'s schematic.`.slice(0, 500),
                    ...(kind === 'fit' ? { item: input.item!, itemPrice: input.itemPrice! } : { yields: plan.yields, unit: shape.table === 'drugs' ? 'dose' : undefined, container }),
                }),
            };
        } else if (input.from === 'entry') {
            const entry = await this.entry(input.kind, input.id);
            if (!canMake(entry)) throw new BadRequestException(`${entry.name} isn't something Fabrication makes.`);
            const as = makerIn(input.kind, who.can, who.roles);
            allow(as, input.kind, 'make');
            const plan = planEntry(entry, input.quantity);
            const container = await this.container(user, runner.id, input.kind, input.container);
            cost = plan.materials;
            data = {
                kind: 'make',
                name: entry.name.slice(0, 80),
                dv: plan.dv,
                dtNeed: plan.dt,
                quantity: input.quantity,
                spec: this.spec({ as, bonus: jobBonus(as, 'make', TABLE_SKILL[input.kind], interfaceRank), category: plan.category, materials: plan.materials, yields: plan.yields, unit: input.kind === 'drugs' && entry.unit === 'per dose' ? 'dose' : undefined, description: `${entry.category}. Made by ${runner.handle}.`.slice(0, 500), container, entry: { kind: input.kind, id: input.id } }),
            };
        } else if (input.from === 'upgrade') {
            const up = bookUpgrade(input.upgrade);
            // A Netrunner fits these to cyberdecks and hardware. None of them goes in a drug
            const as = makerIn('hardware', who.can, who.roles);
            allow(as, 'hardware', 'fit');
            if (as === 'Netrunner' && input.upgrade !== 'slot' && input.upgrade !== 'simplify') throw new BadRequestException('A Netrunner upgrades cyberdecks, hardware and programs: that one takes a Tech.');
            if (up.price) {
                if (!input.item) throw new BadRequestException("Say what it's fitted to.");
                if (!input.which) throw new BadRequestException('Say which vehicle upgrade.');
            } else this.fitted(input);
            const plan = planUpgrade(input.upgrade, input.itemPrice)!;
            cost = plan.materials;
            data = {
                kind: 'fit',
                name: (up.price ? input.which : up.name).slice(0, 80),
                dv: plan.dv,
                dtNeed: plan.dt,
                spec: this.spec({ as, bonus: jobBonus(as, 'fit', undefined, interfaceRank), category: plan.category, materials: plan.materials, item: input.item!, itemPrice: input.itemPrice ?? undefined, description: up.price ? 'A vehicle upgrade.' : up.text }),
            };
        } else {
            cost = costsTotal(input.costs);
            data = { kind: 'custom', name: input.name, description: input.description, dtNeed: input.dt, rolled: true, costs: { create: input.costs.map((c, position) => ({ position, ...c })) } } as typeof data;
        }
        const money = (input.from === 'custom' ? null : input.money) ?? cost;
        const pay = input.pay ?? null;
        const id = await this.prisma.$transaction(async (tx) => {
            // One at a time for a runner, so two starts can't both be the last one allowed
            await tx.$queryRaw`SELECT id FROM runners WHERE id = ${runner.id}::uuid FOR UPDATE`;
            if ((await tx.project.count({ where: { runnerId: runner.id, status: 'open' } })) >= MAX_PROJECTS) throw new BadRequestException(`${runner.handle} has ${MAX_PROJECTS} projects going. Finish or drop one first.`);
            const row = await tx.project.create({ data: { ...data, money, runnerId: runner.id, byName: user.name } as Prisma.ProjectUncheckedCreateInput, include: WITH });
            const takes = [row.dv && `DV${row.dv}`, row.dtNeed && `${row.dtNeed} DT`, cost && `${eb(cost)}${row.kind === 'custom' ? '' : ' of materials'}`].filter(Boolean).join(', ');
            await this.event(tx, user, row.id, 'start', `${titleOf(row)}: ${takes}.${money === cost ? '' : ` ${money ? `It comes to ${eb(money)}` : 'Nothing to pay'}.`}`);
            if (pay) await this.payIn(tx, user, row, { runnerId: runner.id, ...pay }, runner);
            return row.id;
        });
        if (pay) await this.bank.tellHolders([pay.accountId], [user.id]);
        return this.get(user, id);
    }

    /** Inventing it, once its price is taken: in the transaction that takes it */
    async startInventing(tx: Tx, user: Me, i: Invention & { runner: { roleRanks: Prisma.JsonValue } }) {
        const row = await tx.project.create({ data: { runnerId: i.runnerId, kind: 'invent', name: nameOf(i).slice(0, 80), inventionId: i.id, byName: user.name, ...this.inventing(i) } });
        await this.event(tx, user, row.id, 'start', `DV${row.dv}, ${row.dtNeed} DT.`);
    }

    /** An admin changed an invention that's being invented: its DV and time follow. DT past the new time isn't given back. */
    async reprice(user: Me, i: Invention & { runner: { roleRanks: Prisma.JsonValue } }) {
        const row = await this.prisma.project.findFirst({ where: { inventionId: i.id, kind: 'invent', status: 'open' }, include: WITH });
        if (!row) return;
        const next = await this.prisma.project.update({ where: { id: row.id }, data: { name: nameOf(i).slice(0, 80), ...this.inventing(i), version: { increment: 1 } }, include: WITH });
        if (complete(stateOf(next))) await this.wrapUp(user, next);
    }

    private inventing(i: Invention & { runner: { roleRanks: Prisma.JsonValue } }) {
        const p = pricingOf(i)!;
        const { as } = shapeOf(i);
        const c = categoryOf(p.category);
        return { dv: c.dv, dtNeed: inventionDt(p), spec: this.spec({ as: as ?? 'Tech', category: c.name, bonus: inventionBonus(as ?? 'Tech', (i.proposal as EntryData).skill as string | undefined, rankMap(i.runner.roleRanks).Netrunner ?? null) }) };
    }

    /** An invention's being deleted: inventing it stops. What's being made or fitted from it carries on. */
    async forget(tx: Tx, inventionId: string) {
        await tx.project.deleteMany({ where: { inventionId, kind: 'invent' } });
    }

    // ---- Changing it

    /** A custom one's name, costs and DT. Never less than what's in it already. */
    async edit(user: Me, id: string, { version, dt, costs, name, description }: ProjectEdit): Promise<ProjectView> {
        await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id, version);
            if (row.kind !== 'custom') throw new BadRequestException('What it takes is set by the rules.');
            const money = costsTotal(costs);
            this.notUnder(row, money);
            if (dt < row.dtPut) throw new BadRequestException(`${row.dtPut} DT is in it already.`);
            if (begun(stateOf(row)) && money > givenOf(row)) throw new BadRequestException("Work on it has started, so it can't cost more now. Start another for what's extra.");
            await tx.projectCost.deleteMany({ where: { projectId: id } });
            await tx.projectCost.createMany({ data: costs.map((c, position) => ({ projectId: id, position, ...c })) });
            await tx.project.update({ where: { id }, data: { name, description, dtNeed: dt, money, version: { increment: 1 } } });
            await this.event(tx, user, id, 'edit', `${dt} DT, ${eb(money)}.`);
        });
        return this.get(user, id);
    }

    /** What it comes to after all: parts they had, or got for less */
    async need(user: Me, id: string, { version, money }: ProjectNeed): Promise<ProjectView> {
        await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id, version);
            if (row.kind === 'custom') throw new BadRequestException('Change its costs instead.');
            if (row.kind === 'invent') throw new BadRequestException("Inventing it doesn't cost anything.");
            if (begun(stateOf(row))) throw new BadRequestException('Work on it has started: the materials are bought.');
            this.notUnder(row, money);
            await tx.project.update({ where: { id }, data: { money, version: { increment: 1 } } });
            await this.event(tx, user, id, 'need', `${eb(row.money)} to ${eb(money)}.`);
        });
        return this.get(user, id);
    }

    private notUnder(row: Row, money: number) {
        const given = givenOf(row);
        if (money < given) throw new BadRequestException(`${eb(given)} is in it already.`);
    }

    // ---- Money

    /** Money in, by its runner or one who's asked to help, up to what it still needs */
    async pay(user: Me, id: string, input: ProjectPay): Promise<ProjectView> {
        const { row, left, giver } = await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id, undefined, true);
            const giver = row.runnerId === input.runnerId ? row.runner : row.invites.find((i) => i.runnerId === input.runnerId)?.runner;
            if (!giver) throw new ForbiddenException("That runner isn't asked to help with it.");
            const left = await this.payIn(tx, user, row, input, giver);
            return { row, left, giver };
        });
        await this.bank.tellHolders([input.accountId], [user.id]);
        const { ownerId } = row.runner;
        if (ownerId && ownerId !== user.id) this.notify.fire('bank', [ownerId], linked(voice.projectMoney(giver.handle, eb(input.amount), titleOf(row), left ? eb(left) : null), 'Open it', this.url(id)));
        return this.get(user, id);
    }

    /** Takes it out of their account and puts it in. What's still needed. */
    private async payIn(tx: Tx, user: Me, row: Row, { runnerId, accountId, amount }: ProjectPay, giver: { handle: string; slug: string }): Promise<number> {
        const left = row.money - givenOf(row);
        if (left <= 0) throw new BadRequestException("It's all paid for.");
        if (amount > left) throw new BadRequestException(`It only needs ${eb(left)} more.`);
        const account = (await this.bank.payingFrom(user, runnerId, accountId, tx))!;
        await this.bank.debit(tx, account.id, amount, { kind: 'spend', note: titleOf(row).slice(0, 200), runnerId, byName: atHandle(giver), byUserId: user.id });
        await tx.projectPayment.create({ data: { projectId: row.id, runnerId, byName: giver.handle, accountId: account.id, accountName: account.name, amount } });
        await tx.project.update({ where: { id: row.id }, data: { version: { increment: 1 } } });
        await this.event(tx, user, row.id, 'money', `${eb(amount)} from ${giver.handle}.`);
        return left - amount;
    }

    /** Whoever put it in takes it back out, before any work */
    async takeBack(user: Me, id: string, paymentId: string): Promise<void> {
        const accountId = await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id, undefined, true);
            const payment = row.payments.find((p) => p.id === paymentId && !p.returnedAt);
            if (!payment) throw new ConflictException(CHANGED);
            if (!user.isAdmin && payment.runner?.ownerId !== user.id) throw new ForbiddenException('Only whoever put it in takes it back.');
            if (begun(stateOf(row))) throw new BadRequestException('Work on it has started, so the money is spent.');
            const to = await this.giveBack(tx, user, row, payment);
            await tx.project.update({ where: { id }, data: { version: { increment: 1 } } });
            await this.event(tx, user, id, 'back', `${eb(payment.amount)} back to ${payment.byName}.`);
            return to?.id;
        });
        if (accountId) await this.bank.tellHolders([accountId], [user.id]);
    }

    /** One payment back: where it came from while they still hold it, otherwise their primary. Null when they don't bank any more. */
    private async giveBack(tx: Tx, user: Me, row: Row, p: Row['payments'][number]): Promise<{ id: string; name: string } | null> {
        await tx.projectPayment.update({ where: { id: p.id }, data: { returnedAt: new Date() } });
        if (!p.runnerId) return null;
        const entry = { kind: 'spend' as const, note: `Back from ${titleOf(row)}`.slice(0, 200), runnerId: p.runnerId, byName: p.byName, byUserId: user.id };
        const held = p.accountId && (await tx.bankHolder.findFirst({ where: { accountId: p.accountId, runnerId: p.runnerId, account: { closedAt: null } }, include: { account: true } }));
        if (!held) return this.bank.depositPrimary(tx, p.runnerId, p.amount, entry);
        await tx.bankEntry.create({ data: { accountId: held.accountId, amount: p.amount, ...entry } });
        return { id: held.accountId, name: held.account.name };
    }

    /** Asks another runner to help pay for it */
    async invite(user: Me, id: string, runnerId: string): Promise<ProjectView> {
        const { row, guest } = await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id);
            if (funded(stateOf(row))) throw new BadRequestException("It doesn't need any money.");
            if (runnerId === row.runnerId) throw new BadRequestException("It's their own.");
            if (row.invites.some((i) => i.runnerId === runnerId)) return { row, guest: null };
            if (row.invites.length >= MAX_INVITES) throw new BadRequestException(`${MAX_INVITES} runners at most.`);
            const guest = await tx.runner.findUnique({ where: { id: runnerId } });
            if (!guest?.ownerId || guest.status === 'dead') throw new BadRequestException('Pick a runner with a player.');
            await tx.projectInvite.create({ data: { projectId: id, runnerId } });
            await this.event(tx, user, id, 'invite', guest.handle);
            return { row, guest };
        });
        if (guest?.ownerId && guest.ownerId !== user.id) this.notify.fire('bank', [guest.ownerId], linked(voice.projectInvite(row.runner.handle, guest.handle, titleOf(row)), 'Open it', this.url(id)));
        return this.get(user, id);
    }

    /** Its runner stops asking them, or they'd rather not. What they've put in stays, theirs to take back until work starts. */
    async uninvite(user: Me, id: string, runnerId: string): Promise<void> {
        const row = await this.find(user, id);
        const theirs = row.invites.find((i) => i.runnerId === runnerId)?.runner.ownerId === user.id;
        if (!theirs && this.access(user, row) !== 'runner') throw new ForbiddenException();
        await this.prisma.projectInvite.deleteMany({ where: { projectId: id, runnerId } });
    }

    // ---- Work

    /** DT into several at once, out of this month's. All of it goes in, or none does. */
    async putDt(user: Me, { runnerId, puts, studio }: ProjectDt, now = Date.now()): Promise<ProjectsList> {
        if (!puts.length && !studio.length) throw new BadRequestException('Put DT into at least one.');
        if (new Set(puts.map((p) => p.id)).size < puts.length || new Set(studio.map((p) => p.id)).size < studio.length) throw new BadRequestException('Each project goes in once.');
        const rows = await Promise.all(puts.map(async (p) => ({ put: p, row: await this.working(user, p.id, p.version) })));
        const next = await Promise.all(
            rows.map(async ({ put, row }) => {
                if (row.runnerId !== runnerId) throw new BadRequestException('Only its own runner puts DT in.');
                const s = stateOf(row);
                const room = dtRoom(s);
                const which = rows.length > 1 ? `${titleOf(row)}. ` : '';
                if (!funded(s)) throw new BadRequestException(`${which}It needs ${eb(s.money - s.given)} more before any DT goes in.`);
                if (room <= 0) throw new BadRequestException(`${which}${row.rolled ? "It's all in." : 'Record the roll first: they find out halfway whether it works.'}`);
                if (put.amount > room) throw new BadRequestException(`${which}${room} DT more at most${row.rolled ? '' : ' until the roll'}.`);
                const done = row.kind !== 'custom' && complete({ ...s, dtPut: row.dtPut + put.amount });
                return { put, row, done, into: done ? await this.finishing(user, row) : null };
            }),
        );
        const weeks = await Promise.all(studio.map(async (s) => ({ ...s, project: await this.studio(user, runnerId, s.id) })));
        const finished = await this.prisma
            .$transaction(async (tx) => {
                const finished: Row[] = [];
                for (const { put, row, done, into } of next) {
                    await this.downtime.spendWithin(tx, user, runnerId, put.amount, (row.kind === 'custom' ? `Working on ${row.name}` : titleOf(row)).slice(0, 200), now);
                    const updated = await tx.project.update({ where: { id: row.id, version: put.version, status: 'open' }, data: { dtPut: { increment: put.amount }, version: { increment: 1 } }, include: WITH });
                    await this.event(tx, user, row.id, 'dt', `${put.amount} DT`);
                    if (done) {
                        await this.finish(tx, user, updated, into);
                        finished.push(updated);
                    }
                }
                for (const w of weeks) {
                    await this.downtime.spendWithin(tx, user, runnerId, w.weeks * STUDIO_WEEK, `Studio ${w.weeks === 1 ? 'week' : `weeks (${w.weeks})`} at ${w.project.crew.name} HQ: ${w.project.name}`.slice(0, 200), now);
                    await tx.crewProject.update({ where: { id: w.id }, data: { weeks: { increment: w.weeks } } });
                }
                return finished;
            })
            .catch(changed);
        for (const row of finished) await this.known(user, row);
        return this.list(user);
    }

    /** A Studio project of this runner's, while their crew's Studio is Upgraded */
    private async studio(user: Me, runnerId: string, id: string) {
        const project = await this.prisma.crewProject.findFirst({ where: { id, runnerId }, include: { runner: true, crew: { include: { improvements: true, members: { where: { runnerId } } } } } });
        if (!project || (!user.isAdmin && project.runner.ownerId !== user.id)) throw new NotFoundException('That Studio project is over.');
        if (!project.crew.members.length) throw new BadRequestException(`${project.runner.handle} isn't in ${project.crew.name} any more.`);
        if (project.runner.status !== 'active') throw new BadRequestException(`${project.runner.handle} is ${project.runner.status}.`);
        if (!project.crew.improvements.some((i) => i.key === 'studio' && i.upgrades >= 1)) throw new BadRequestException('Projects need the Studio Upgraded.');
        return project;
    }

    /**
     * The rolls, halfway: one for each being made (the table's ruling). The ones that work wait for
     * the rest. Each that doesn't loses its part of the half, keeps its materials, and is rolled
     * for again once the DT's back in.
     */
    async roll(user: Me, id: string, { version, bonus, rolls }: InventionRolled): Promise<ProjectView> {
        const row = await this.working(user, id, version);
        const s = stateOf(row);
        if (row.rolled) throw new BadRequestException("It's rolled already.");
        if (!rollDue(s)) throw new BadRequestException(funded(s) ? `Put in ${projectHalf(s) - row.dtPut} DT more first: they find out halfway.` : 'Pay for it first.');
        const left = projectRolls(row);
        if (rolls.length !== left) throw new BadRequestException(left === 1 ? "That's one roll." : `That's ${rolls.length} roll${rolls.length === 1 ? '' : 's'}. It needs ${left}, one for each.`);
        const totals = rolls.map((r) => r + bonus);
        const failed = totals.filter((t) => !beats(t, row.dv!)).length;
        const lost = lostDt(projectHalf(s), row.quantity, failed);
        const after = { bonus, worked: row.quantity - failed, rolled: !failed, dtPut: row.dtPut - lost, failures: row.failures + failed };
        const done = complete({ ...s, ...after });
        const into = done ? await this.finishing(user, row) : null;
        const worked = left === 1 ? (failed ? "It doesn't work" : 'It works') : failed === left ? 'None work' : failed ? `${left - failed} of ${left} work` : `All ${left} work`;
        const updated = await this.prisma
            .$transaction(async (tx) => {
                const updated = await tx.project.update({ where: { id, version, status: 'open' }, data: { ...after, version: { increment: 1 } }, include: WITH });
                await this.event(tx, user, id, 'roll', `${worked} (rolled ${totals.join(', ')}).${failed ? ` ${lost} DT lost${row.kind === 'invent' ? '' : '; the materials are kept'}.` : ''}`);
                if (done) await this.finish(tx, user, updated, into);
                return updated;
            })
            .catch(changed);
        if (done) await this.known(user, updated);
        return this.get(user, id);
    }

    /** Quinn rolls the d10s for them, one for each still to work, with what they add to every one. */
    async quinn(user: Me, id: string, { bonus }: InventionQuinn): Promise<InventionDice> {
        const row = await this.find(user, id);
        if (this.access(user, row) !== 'runner') throw new ForbiddenException();
        if (row.status !== 'open' || row.rolled) throw new BadRequestException('Nothing to roll for.');
        if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        const about = `${row.runner.handle}: ${titleOf(row).replace(/^./, (c) => c.toLowerCase())}`;
        const count = projectRolls(row);
        if (count === 1) {
            const one = await this.dice.roll(user.id, `${CHECK_DIE}${signed(bonus)}`, `${about} (DV${row.dv})`);
            return { ...one, checks: [one.total - bonus] };
        }
        // Together, so it's one post: the bonus goes on each, not on their sum
        const all = await this.dice.roll(user.id, `${count}${CHECK_DIE.slice(1)}`, `${about}, ${count} rolls (DV${row.dv}${bonus ? `, ${signed(bonus)} to each` : ''})`);
        return { ...all, checks: checkDice(all.faces) };
    }

    /** A custom one, once everything's in: its player says when it's finished */
    async close(user: Me, id: string, { version }: ProjectAnswer): Promise<ProjectView> {
        const row = await this.working(user, id, version);
        if (row.kind !== 'custom') throw new BadRequestException('It finishes by itself.');
        if (!complete(stateOf(row))) throw new BadRequestException("It isn't all in yet.");
        await this.prisma.$transaction((tx) => this.finish(tx, user, row, null)).catch(changed);
        return this.get(user, id);
    }

    /** Stops it. Before any work, everyone's money goes back. After, it's spent, like the DT. */
    async drop(user: Me, id: string, { version, note }: ProjectAnswer): Promise<ProjectView> {
        const { row, back } = await this.prisma.$transaction(async (tx) => {
            const row = await this.lock(tx, user, id, version);
            if (row.kind === 'invent') throw new BadRequestException("Its price is taken, so it's kept until it's invented. An admin can delete the invention.");
            const back: { payment: Row['payments'][number]; to: { id: string; name: string } | null }[] = [];
            if (!begun(stateOf(row))) for (const payment of row.payments.filter((p) => !p.returnedAt)) back.push({ payment, to: await this.giveBack(tx, user, row, payment) });
            await tx.project.update({ where: { id }, data: { status: 'dropped', closedAt: new Date(), version: { increment: 1 } } });
            const said = [note, row.dtPut ? `${row.dtPut} DT put in.` : '', ...back.map((b) => `${eb(b.payment.amount)} back ${b.to ? `into ${b.payment.byName}'s ${b.to.name}` : `to ${b.payment.byName}, by hand: they don't bank`}.`)];
            await this.event(tx, user, id, 'drop', said.filter(Boolean).join(' '));
            return { row, back };
        });
        await this.bank.tellHolders(back.flatMap((b) => (b.to ? [b.to.id] : [])), [user.id]);
        for (const { payment, to } of back) {
            const owner = payment.runner?.ownerId;
            if (owner && owner !== user.id) this.notify.fire('bank', [owner], linked(voice.projectBack(payment.byName, eb(payment.amount), titleOf(row), to?.name ?? null), 'Open it', this.url(id)));
        }
        return this.get(user, id);
    }

    // ---- Underneath

    /** Its container, checked before the transaction that finishes it. If nothing can go in, why not. */
    private async finishing(user: Me, row: Row): Promise<PutIn | HttpException | null> {
        const { container } = specOf(row);
        return container ? this.inventory.storing(user, container.owner, container.id).catch(refusal) : null;
    }

    /**
     * All in: with the DT or roll that finished it. What's made goes in its container (if it won't,
     * the history says so, and they put it in themselves). An invention becomes known, or counts
     * one more made. Fitting changes nothing in the inventory: the item's theirs already.
     */
    private async finish(tx: Tx, user: Me, row: Row, into: PutIn | HttpException | null) {
        const spec = specOf(row);
        let note: string | null = null;
        if (row.kind === 'fit') note = `Fitted to ${spec.item}.`;
        if (row.kind === 'invent') note = `${row.runner.handle} knows how to make it.`;
        if (row.kind === 'make') {
            const made = madeText({ name: row.name, spec });
            if (!spec.container) note = `Made ${made}. Add it to the garage by hand.`;
            else {
                const refused = typeof into === 'function' ? await into(tx, { name: row.name, quantity: spec.yields ?? 1, description: spec.description ?? '' }).then(() => null, refusal) : into;
                note = refused ? `Made ${made}, but they wouldn't go into ${spec.container.name} (${refused.message}) Put them in by hand.` : `Made ${made}, into ${spec.container.name}.`;
            }
        }
        await tx.project.update({ where: { id: row.id, version: row.version }, data: { status: 'done', closedAt: new Date(), version: { increment: 1 } } });
        await this.event(tx, user, row.id, 'done', note);
        if (row.inventionId) await tx.invention.updateMany({ where: { id: row.inventionId }, data: { ...(row.kind === 'invent' ? { status: 'known' } : { made: { increment: 1 } }), version: { increment: 1 } } });
    }

    private async wrapUp(user: Me, row: Row) {
        const into = await this.finishing(user, row);
        await this.prisma.$transaction((tx) => this.finish(tx, user, row, into)).catch(changed);
        await this.known(user, row);
    }

    /** Invented: its schematic goes in their files */
    private async known(user: Me, row: Row) {
        if (row.kind !== 'invent' || !row.inventionId) return;
        const invention = await this.prisma.invention.findUnique({ where: { id: row.inventionId }, include: WITH_RUNNER });
        if (invention) await this.schematics.file(user, invention);
    }

    private fitted(input: { item: string | null; itemPrice: number | null }) {
        if (!input.item) throw new BadRequestException("Say what it's fitted to.");
        if (!input.itemPrice) throw new BadRequestException("Give the price of what it's fitted to: it sets the DV, the time and the materials.");
    }

    /** What's in the compendium, a player's approved entry included */
    private async entry(kind: HomebrewKind, id: string): Promise<Pick<Entry, 'name' | 'cost' | 'price' | 'unit' | 'category'>> {
        const printed = findEntry(kind, id);
        if (printed) return printed;
        const own = await this.prisma.compendiumEntry.findUnique({ where: { kind_slug: { kind, slug: id } } });
        if (!own?.data) throw new NotFoundException("That isn't in the compendium any more.");
        return homebrewEntry({ kind, slug: id, data: own.data as EntryData });
    }

    /** Where what's made goes, one they can store in. Vehicles go in the garage. */
    private async container(user: Me, runnerId: string, table: HomebrewKind, to: { owner: ProjectContainer['owner']; id: string } | null): Promise<ProjectContainer | undefined> {
        if (noContainer(table)) return undefined;
        if (!to) throw new BadRequestException("Pick where what's made goes.");
        const places = await this.inventory.places(user, { kind: 'runners', id: runnerId });
        const place = places.find((p) => p.owner.kind === to.owner.kind && p.owner.id === to.owner.id);
        const found = place?.containers.find((c) => c.id === to.id);
        if (!place || !found) throw new BadRequestException("That container isn't one they can store in.");
        return { owner: place.owner, id: found.id, name: `${found.name} (${place.name})` };
    }

    private spec(spec: ProjectSpec) {
        return JSON.parse(JSON.stringify(spec)) as Prisma.InputJsonValue;
    }

    private access(user: Me, row: Row): ProjectView['access'] | null {
        if (user.isAdmin || row.runner.ownerId === user.id) return 'runner';
        return row.invites.some((i) => i.runner.ownerId === user.id) || row.payments.some((p) => !p.returnedAt && p.runner?.ownerId === user.id) ? 'helper' : null;
    }

    private async find(user: Me, id: string, db: Tx = this.prisma): Promise<Row> {
        const row = await db.project.findUnique({ where: { id }, include: WITH });
        if (!row || !this.access(user, row)) throw new NotFoundException(GONE);
        return row;
    }

    /** One its own player (or an admin) is working on, as they saw it */
    private async working(user: Me, id: string, version: number): Promise<Row> {
        const row = await this.find(user, id);
        if (this.access(user, row) !== 'runner') throw new ForbiddenException('Only its runner works on it.');
        if (row.version !== version || row.status !== 'open') throw new ConflictException(CHANGED);
        return row;
    }

    /** The same, held until the transaction ends. `helper`: whoever's helping to pay may too. */
    private async lock(tx: Tx, user: Me, id: string, version?: number, helper = false): Promise<Row> {
        await tx.$queryRaw`SELECT id FROM projects WHERE id = ${id}::uuid FOR UPDATE`;
        const row = await this.find(user, id, tx);
        if (!helper && this.access(user, row) !== 'runner') throw new ForbiddenException('Only its runner does that.');
        if (row.status !== 'open' || (version !== undefined && row.version !== version)) throw new ConflictException(CHANGED);
        return row;
    }

    private async event(tx: Tx, user: Me, projectId: string, action: string, note: string | null) {
        await tx.projectEvent.create({ data: { projectId, action, byName: user.name, admin: user.isAdmin, note } });
    }

    private url(id: string) {
        return `${config.PUBLIC_URL}/projects/${id}`;
    }

    private view(user: Me, r: Row): ProjectView {
        const access = this.access(user, r) ?? 'helper';
        const mine = access === 'runner';
        const { container, ...spec } = specOf(r);
        return {
            id: r.id,
            runner: r.runner,
            kind: r.kind as ProjectKind,
            name: r.name,
            description: r.description,
            status: r.status as ProjectStatus,
            // Where it goes is the runner's business
            spec: mine && container ? { ...spec, container } : spec,
            inventionId: mine ? r.inventionId : null,
            money: r.money,
            given: givenOf(r),
            dtNeed: r.dtNeed,
            dtPut: r.dtPut,
            dv: r.dv,
            quantity: r.quantity,
            worked: r.worked,
            rolled: r.rolled,
            bonus: r.bonus,
            failures: r.failures,
            costs: r.costs.map((c) => ({ name: c.name, cost: c.cost, quantity: c.quantity })),
            payments: r.payments.map((p) => {
                const own = p.runner?.ownerId === user.id;
                return { id: p.id, by: p.byName, runnerId: p.runnerId, account: own || user.isAdmin ? p.accountName : null, amount: p.amount, at: p.createdAt.getTime(), returned: !!p.returnedAt, mine: own };
            }),
            invites: r.invites.map((i) => ({ id: i.runner.id, slug: i.runner.slug, handle: i.runner.handle })),
            access,
            version: r.version,
            createdAt: r.createdAt.getTime(),
            closedAt: r.closedAt?.getTime() ?? null,
        };
    }
}
