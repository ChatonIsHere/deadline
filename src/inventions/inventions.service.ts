import { BadRequestException, ConflictException, ForbiddenException, HttpException, Inject, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { type Invention, Prisma } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { HomebrewService } from '../compendium/homebrew.service';
import { config } from '../config';
import type { DiceRoller } from '../dice/quinn.service';
import { QuinnService } from '../dice/quinn.service';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { FilesService } from '../files/files.service';
import { InventoryService, type PutIn } from '../inventory/inventory.service';
import { LibraryService } from '../library/library.service';
import { rankMap, stringList } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { DowntimeService } from '../runners/downtime.service';
import { KIND_BY_ID } from '../shared/compendium';
import { type EntryData, type HomebrewKind, readEntry } from '../shared/compendium/homebrew';
import { CHECK_DIE, checkDice, signed } from '../shared/dice';
import { MAIN_NODE, MAX_FILE_NAME } from '../shared/files';
import { beats, categoryOf, categoryText, type InventionDice, type InventionQuinn, lostDt, rollsLeft, fabricationMaterials, halfwayDt, hasBlueprint, type InventionAccept, type InventionAnswer, commissionCost, jobCost, type Paying, refundable, type InventionContents, type InventionDecline, type InventionEditRaw, type InventionEvent, type InventionInput, type InventionPricing, type InventionProgress, type InventionRef, type InventionRolled, type InventionShape, type InventionsList, type InventsAs, type InventionStatus, type InventionView, inventionDt, inventProblem, inventsAs, isOpen, type InventionJob, jobHalfway, type JobInput, jobKindOf, makeProblem, makerRole, makesText, planJob, yieldsText, MAX_OPEN, nameOf, OPEN_STATUSES, OFFER_TEXT, readEdit } from '../shared/inventions';
import { orderedRoles } from '../shared/roles';
import { atHandle } from '../shared/slug';
import type { Me } from '../shared/schemas';
import { eb } from '../shared/money';

const GONE = 'That invention is gone.';
const CHANGED = 'It changed while you were looking at it. Look again.';

const WITH = {
    runner: {
        select: {
            id: true,
            slug: true,
            handle: true,
            ownerId: true,
            roleRanks: true,
        },
    },
    compendium: { select: { kind: true, slug: true } },
} satisfies Prisma.InventionInclude;
type Row = Prisma.InventionGetPayload<{ include: typeof WITH }>;

/** For the history: where the money came from */
const paidText = (cost: number, from: { name: string } | null) => (cost > 0 ? (from ? `${eb(cost)} from ${from.name}.` : 'Nothing taken from the bank.') : '');

/** For a write to a row that's moved on: says so, rather than a server error. */
const changed = (err: unknown) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') throw new ConflictException(CHANGED);
    throw err;
};

/** A container that's gone or full doesn't stop a job finishing. Anything else that goes wrong does. */
const refusal = (err: unknown): HttpException => {
    if (err instanceof HttpException) return err;
    throw err;
};

const isDone = (job: InventionJob) => job.rolled && job.dtPut >= job.dt;

const shapeOf = (r: Invention): InventionShape => ({
    route: r.route as InventionShape['route'],
    as: r.inventAs as InventionShape['as'],
    upgrade: r.upgrade,
    table: r.kind as HomebrewKind,
});
const contentsOf = (r: Invention): InventionContents => ({
    data: r.data as EntryData,
    proposal: r.proposal as EntryData,
    refs: r.refs as unknown as InventionRef[],
    imageId: r.imageId,
});
const pricingOf = (r: Invention) => r.pricing as InventionPricing | null;

function view(r: Row): InventionView {
    return {
        id: r.id,
        runner: {
            id: r.runner.id,
            slug: r.runner.slug,
            handle: r.runner.handle,
            ownerId: r.runner.ownerId,
        },
        by: r.byName,
        ...shapeOf(r),
        ...contentsOf(r),
        status: r.status as InventionStatus,
        pricing: pricingOf(r),
        interfaceRank: rankMap(r.runner.roleRanks).Netrunner ?? null,
        dtPut: r.dtPut,
        rolled: r.rolled,
        failures: r.failures,
        job: (r.job as InventionJob | null) ?? null,
        made: r.made,
        compendium: r.compendium
            ? {
                  kind: r.compendium.kind as HomebrewKind,
                  slug: r.compendium.slug,
              }
            : null,
        fileId: r.fileId,
        version: r.version,
        sentAt: r.sentAt?.getTime() ?? null,
        updatedAt: r.updatedAt.getTime(),
    };
}

/** What making it takes, a line for its schematic */
function makingText(shape: InventionShape, p: InventionPricing): string {
    if (shape.upgrade) {
        const dv = p.installDv ? `DV${p.installDv}` : "the DV of the item's price category";
        return `Fitting it: Upgrade Expertise against ${dv}, taking that category's time. Materials: Cost #1 ${p.cost1 || "the item's cost"}, and Cost #2 ${eb(p.price)}.`;
    }
    if (shape.table === 'drugs' && p.dose) {
        const batch = p.batch ?? 1;
        return `A dose sells for ${eb(p.dose)}. Making it: Fabrication against the DV and time for a dose's price category, with materials one category below, for a batch of ${batch} dose${batch === 1 ? '' : 's'}.`;
    }
    return `Making it: Fabrication Expertise against DV${categoryOf(p.category).dv}, taking ${p.category === 'super-luxury' ? 'a month per 10,000eb' : categoryOf(p.category).time}, with ${eb(fabricationMaterials(p))} of materials.`;
}

/**
 * Inventions players propose for their runners (see shared/inventions.ts). Each one goes back
 * and forth: its player sends it, an admin changes it and sends it back or prices it, its player
 * takes the price or sends it back again. Taken, the runner invents it (DT, and the roll halfway
 * through) or, commissioned from an NPC Tech, knows it straight away. Known, its schematic goes in
 * the runner's files, and its player can put it in the compendium. Only its player and admins see it.
 */
@Injectable()
export class InventionsService {
    private readonly logger = new Logger(InventionsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly notify: NotifyService,
        private readonly library: LibraryService,
        private readonly files: FilesService,
        private readonly homebrew: HomebrewService,
        private readonly downtime: DowntimeService,
        private readonly inventory: InventoryService,
        private readonly bank: BankService,
        @Optional() @Inject(QuinnService) private readonly dice?: DiceRoller,
    ) {}

    /** Their own runners' inventions; every one for admins. Newest change first. */
    async list(user: Me): Promise<InventionsList> {
        const rows = await this.prisma.invention.findMany({
            where: user.isAdmin ? {} : { runner: { ownerId: user.id } },
            include: WITH,
            orderBy: { updatedAt: 'desc' },
        });
        return { inventions: rows.map(view) };
    }

    /** One, with everything that happened to it */
    async get(user: Me, id: string): Promise<InventionView> {
        const row = await this.find(user, id);
        const events = await this.prisma.inventionEvent.findMany({
            where: { inventionId: id },
            orderBy: { at: 'asc' },
        });
        const history: InventionEvent[] = events.map((e) => ({
            id: e.id,
            action: e.action,
            by: e.byName,
            admin: e.admin,
            note: e.note,
            contents: e.contents as InventionEvent['contents'],
            at: e.at.getTime(),
        }));
        return { ...view(row), history };
    }

    /** What a runner can invent as, and in which tables: their roles, and their crews' Upgraded Medbay or Server Room */
    async canInvent(user: Me, runnerId: string): Promise<InventsAs> {
        const { can } = await this.inventor(user, runnerId);
        return { can: can.map((c) => ({ as: c.as, tables: [...c.tables] })) };
    }

    async create(user: Me, input: InventionInput): Promise<InventionView> {
        const { runner, can } = await this.inventor(user, input.runnerId);
        if (!runner.ownerId) throw new BadRequestException("NPCs don't invent here.");
        if (runner.status === 'dead') throw new BadRequestException(`${runner.handle} is dead.`);
        const { shape } = input;
        // Admins can make one for anyone: the rules are theirs to bend
        if (!user.isAdmin && shape.route === 'invent') {
            const problem = inventProblem(shape.as!, shape.table, can);
            if (problem) throw new BadRequestException(problem);
        }
        if (!user.isAdmin) await this.checkRoom(runner.ownerId);
        await this.checkPicture(input.imageId, []);
        const now = new Date();
        const row = await this.prisma.invention.create({
            data: {
                runnerId: runner.id,
                byUserId: user.id,
                byName: user.name,
                route: shape.route,
                inventAs: shape.as,
                upgrade: shape.upgrade,
                kind: shape.table,
                status: 'sent',
                ...this.write(input),
                sentAt: now,
                events: {
                    create: this.event(user, 'create', input.note, {
                        ...input,
                        pricing: null,
                    }),
                },
            },
            include: WITH,
        });
        await this.library.refreshUsage([input.imageId]);
        if (!user.isAdmin) this.tellAdmins(row);
        return view(row);
    }

    /**
     * A change. Its player sends it (back) to the admins; an admin saves it, sends it back to its
     * player with what to change, or prices it. An admin's change to one that's been taken goes
     * through to its schematic and its compendium entry, and its player is told.
     */
    async edit(user: Me, id: string, raw: InventionEditRaw): Promise<InventionView> {
        const row = await this.find(user, id);
        const shape = shapeOf(row);
        const { contents, problem } = readEdit(shape, raw);
        if (problem) throw new BadRequestException(problem);
        if (raw.version !== row.version) throw new ConflictException(CHANGED);
        const status = row.status as InventionStatus;
        const theirs = row.runner.ownerId === user.id;
        let next: InventionStatus = status;
        let pricing = pricingOf(row);
        switch (raw.action) {
            case 'send':
                if (!theirs) throw new ForbiddenException('Only its player sends it in.');
                if (!isOpen(status)) throw new BadRequestException("It's past sending in.");
                next = 'sent';
                break;
            case 'save':
                this.adminOnly(user);
                if (status === 'withdrawn') throw new BadRequestException('Its player withdrew it.');
                if (raw.pricing) {
                    if (!pricing) throw new BadRequestException("Price it first: it hasn't been.");
                    pricing = raw.pricing;
                }
                break;
            case 'return':
                this.adminOnly(user);
                if (!isOpen(status)) throw new BadRequestException("It's past sending back.");
                next = 'returned';
                break;
            case 'price':
                this.adminOnly(user);
                if (!isOpen(status)) throw new BadRequestException("It's been taken already. Save the change instead.");
                next = 'priced';
                pricing = raw.pricing;
                break;
        }
        await this.checkPicture(contents.imageId, [row.imageId]);
        const updated = await this.update(row, {
            ...this.write(contents),
            status: next,
            pricing: pricing ?? Prisma.DbNull,
            ...(next === 'sent' && status !== 'sent' && { sentAt: new Date() }),
            events: {
                create: this.event(user, raw.action, raw.note, {
                    ...contents,
                    pricing,
                }),
            },
        });
        await this.library.refreshUsage([contents.imageId, row.imageId]);
        const name = nameOf(updated);
        if (next === 'sent' && status !== 'sent') this.tellAdmins(updated);
        if (raw.action === 'return') this.tellPlayer(user, updated, voice.inventionReturned(name, raw.note));
        if (raw.action === 'price') this.tellPlayer(user, updated, voice.inventionPriced(name, categoryText(pricing!.category, shape.upgrade)));
        if (raw.action === 'save' && (status === 'accepted' || status === 'known')) {
            await this.carryOver(updated);
            // An admin who lets a commission's blueprint come with it afterwards: it's filed now
            if (updated.status === 'known' && !updated.fileId && this.blueprinted(updated)) await this.schematic(user, updated);
            this.tellPlayer(user, updated, voice.inventionRevised(name, raw.note || null));
        }
        return this.get(user, id);
    }

    /** Its player takes the price: the runner sets about inventing it, or knows a commissioned one already. */
    async accept(user: Me, id: string, { version, note, ...paying }: InventionAccept): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'priced');
        if (!user.isAdmin && row.runner.ownerId !== user.id) throw new ForbiddenException('Only its player takes the price.');
        const known = row.route === 'commission';
        const cost = known ? (paying.paid ?? commissionCost({ ...shapeOf(row), pricing: pricingOf(row)! })) : 0;
        const updated = await this.prisma.$transaction(async (tx) => {
            const from = await this.pay(tx, user, row, paying, cost, `Commissioned: ${nameOf(row)}`);
            return this.update(row, { status: known ? 'known' : 'accepted', events: { create: this.event(user, 'accept', [note, paidText(cost, from)].filter(Boolean).join(' ')) } }, tx);
        });
        if (known) await this.paidFrom(user, paying, cost);
        if (known && this.blueprinted(updated)) await this.schematic(user, updated);
        return this.get(user, id);
    }

    async decline(user: Me, id: string, { version, note }: InventionDecline): Promise<InventionView> {
        this.adminOnly(user);
        const row = await this.answering(user, id, version);
        if (!isOpen(row.status as InventionStatus)) throw new BadRequestException("It's been taken already.");
        const updated = await this.update(row, {
            status: 'declined',
            events: { create: this.event(user, 'decline', note) },
        });
        this.tellPlayer(user, updated, voice.inventionDeclined(nameOf(updated), note));
        return this.get(user, id);
    }

    /** Its player takes it back, before it's taken. Kept to read, until they delete it. */
    async withdraw(user: Me, id: string, { version, note }: InventionAnswer): Promise<InventionView> {
        const row = await this.answering(user, id, version);
        if (row.runner.ownerId !== user.id) throw new ForbiddenException('Only its player withdraws it.');
        if (!isOpen(row.status as InventionStatus)) throw new BadRequestException("It's been taken already.");
        await this.update(row, {
            status: 'withdrawn',
            events: { create: this.event(user, 'withdraw', note) },
        });
        return this.get(user, id);
    }

    /** Gone for good. Its player's, once it's withdrawn or turned down; an admin's, any. What it made stays. */
    async remove(user: Me, id: string): Promise<void> {
        const row = await this.find(user, id);
        if (!user.isAdmin && !['withdrawn', 'declined'].includes(row.status)) throw new BadRequestException('Withdraw it first.');
        await this.prisma.invention.delete({ where: { id } }).catch(changed);
        await this.library.refreshUsage([row.imageId]);
    }

    /**
     * DT put into inventing it, from this month's. Up to halfway until the roll's made (they find
     * out halfway whether it works, Core p. 149), the rest after it worked. All of it in, it's known.
     */
    async progress(user: Me, id: string, { version, amount }: InventionProgress, now = Date.now()): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'accepted');
        const p = pricingOf(row)!;
        const need = inventionDt(p);
        const room = (row.rolled ? need : halfwayDt(p)) - row.dtPut;
        if (room <= 0) throw new BadRequestException(row.rolled ? "It's all in." : 'Record the roll first: they find out halfway whether it works.');
        if (amount > room) throw new BadRequestException(`${room} DT more at most${row.rolled ? '' : ' until the roll'}.`);
        const done = row.rolled && row.dtPut + amount >= need;
        const updated = await this.prisma
            .$transaction(async (tx) => {
                await this.downtime.spendWithin(tx, user, row.runnerId, amount, `Inventing ${nameOf(row)}`, now);
                return tx.invention.update({
                    where: { id, version },
                    data: {
                        dtPut: { increment: amount },
                        ...(done && { status: 'known' }),
                        version: { increment: 1 },
                        events: {
                            create: this.event(user, 'progress', `${amount} DT`),
                        },
                    },
                    include: WITH,
                });
            })
            .catch(changed);
        if (done) await this.schematic(user, updated);
        return this.get(user, id);
    }

    /** The roll, made halfway. It worked: the rest of the time to go. It didn't: the half's lost, and they start again. */
    async roll(user: Me, id: string, { version, bonus, rolls }: InventionRolled): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'accepted');
        const p = pricingOf(row)!;
        if (row.rolled) throw new BadRequestException("It's rolled already.");
        if (row.dtPut < halfwayDt(p)) throw new BadRequestException(`Put in ${halfwayDt(p) - row.dtPut} DT more first: they find out halfway.`);
        if (rolls.length !== 1) throw new BadRequestException('Inventing it is one roll.');
        const total = rolls[0] + bonus;
        const success = beats(total, categoryOf(p.category).dv);
        const rolled = ` (rolled ${total})`;
        const done = success && row.dtPut >= inventionDt(p);
        const updated = await this.update(row, {
            ...(success ? { rolled: true } : { dtPut: 0, failures: { increment: 1 } }),
            ...(done && { status: 'known' }),
            events: {
                create: this.event(user, 'roll', success ? `It works${rolled}.` : `It doesn't work${rolled}. ${row.dtPut} DT lost.`),
            },
        });
        if (done) await this.schematic(user, updated);
        return this.get(user, id);
    }

    /** Quinn rolls the d10s for them, one for each still to work, with what they add to every one. */
    async quinn(user: Me, id: string, { bonus }: InventionQuinn): Promise<InventionDice> {
        const row = await this.find(user, id);
        const job = row.job as InventionJob | null;
        const inventing = row.status === 'accepted' && !row.rolled;
        if (!inventing && !(row.status === 'known' && job && !job.rolled)) throw new BadRequestException('Nothing to roll for.');
        if (!this.dice) throw new BadRequestException("Roll with Quinn isn't set up on this board.");
        const [doing, dv] = inventing ? ['inventing', categoryOf(pricingOf(row)!.category).dv] : [job!.kind === 'fit' ? 'fitting' : 'making', job!.dv];
        const about = `${row.runner.handle}: ${doing} ${nameOf(row)}`;
        const count = inventing ? 1 : rollsLeft(job!);
        if (count === 1) {
            const one = await this.dice.roll(user.id, `${CHECK_DIE}${signed(bonus)}`, `${about} (DV${dv})`);
            return { ...one, checks: [one.total - bonus] };
        }
        // Together, so it's one post: the bonus goes on each, not on their sum
        const all = await this.dice.roll(user.id, `${count}${CHECK_DIE.slice(1)}`, `${about}, ${count} rolls (DV${dv}${bonus ? `, ${signed(bonus)} to each` : ''})`);
        return { ...all, checks: checkDice(all.faces) };
    }

    // ---- Making it, or fitting it

    /**
     * Starts making some (Fabrication: items, or batches of a street drug's doses) or fitting it to
     * an item (Upgrade Expertise). One at a time. What it takes is worked out here and kept, so a
     * later change to its price doesn't move a job under way.
     */
    async startJob(user: Me, id: string, input: JobInput): Promise<InventionView> {
        const row = await this.answering(user, id, input.version, 'known');
        if (row.job) throw new BadRequestException("One's under way already. Finish it or drop it first.");
        const shape = shapeOf(row);
        const kind = jobKindOf(shape);
        if (!this.blueprinted(row)) throw new BadRequestException(`No blueprint came with it, so there's nothing to ${kind} it from.`);
        const { runner, can } = await this.inventor(user, row.runnerId);
        if (runner.status === 'dead') throw new BadRequestException(`${runner.handle} is dead.`);
        if (!user.isAdmin) {
            const problem = makeProblem(makerRole(shape), shape.table, kind, can);
            if (problem) throw new BadRequestException(problem);
        }
        if (kind === 'fit' && !input.item) throw new BadRequestException("Say what it's fitted to.");
        if (kind === 'fit' && !input.itemPrice) throw new BadRequestException("Give the price of what it's fitted to: it sets the DV, the time and Cost #1.");
        if (kind === 'make' && !input.container) throw new BadRequestException("Pick where what's made goes.");
        const plan = planJob({ ...shape, pricing: pricingOf(row)! }, input)!;
        let container: InventionJob['container'] = null;
        if (input.container) {
            const places = await this.inventory.places(user, { kind: 'runners', id: row.runnerId });
            const place = places.find((p) => p.owner.kind === input.container!.owner.kind && p.owner.id === input.container!.owner.id);
            const found = place?.containers.find((c) => c.id === input.container!.id);
            if (!place || !found) throw new BadRequestException("That container isn't one they can store in.");
            container = { owner: place.owner, id: found.id, name: `${found.name} (${place.name})` };
        }
        const cost = input.paid ?? jobCost({ ...shape, pricing: pricingOf(row)!, made: row.made }, plan);
        const job: InventionJob = {
            ...plan,
            kind,
            quantity: kind === 'fit' ? 1 : input.quantity,
            item: kind === 'fit' ? input.item : null,
            itemPrice: kind === 'fit' ? input.itemPrice : null,
            dtPut: 0,
            rolled: false,
            failures: 0,
            container,
            by: user.name,
            startedAt: Date.now(),
        };
        const takes = `DV${plan.dv}, ${plan.dt} DT, ${eb(plan.materials)} of materials`;
        const said = kind === 'fit' ? `Fitting it to ${job.item}: ${takes}.` : `Making ${yieldsText(shape, plan.yields)}: ${takes}.`;
        await this.prisma.$transaction(async (tx) => {
            const from = await this.pay(tx, user, row, input, cost, `${kind === 'fit' ? 'Fitting' : 'Making'} ${nameOf(row)}: materials`);
            job.paid = from && { accountId: from.id, name: from.name, amount: cost };
            await this.update(row, { job: job as unknown as Prisma.InputJsonValue, events: { create: this.event(user, kind, [said, paidText(cost, from)].filter(Boolean).join(' ')) } }, tx);
        });
        await this.paidFrom(user, input, cost);
        return this.get(user, id);
    }

    /** DT into the job, as for inventing it: up to halfway, then the roll, then the rest. All in, it's done. */
    async jobProgress(user: Me, id: string, { version, amount }: InventionProgress, now = Date.now()): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'known');
        const job = this.jobOf(row);
        const room = (job.rolled ? job.dt : jobHalfway(job)) - job.dtPut;
        if (room <= 0) throw new BadRequestException(job.rolled ? "It's all in." : 'Record the roll first: they find out halfway whether it works.');
        if (amount > room) throw new BadRequestException(`${room} DT more at most${job.rolled ? '' : ' until the roll'}.`);
        const next = { ...job, dtPut: job.dtPut + amount };
        const put = await this.finishing(user, next);
        await this.prisma
            .$transaction(async (tx) => {
                await this.downtime.spendWithin(tx, user, row.runnerId, amount, `${job.kind === 'fit' ? 'Fitting' : 'Making'} ${nameOf(row)}`, now);
                const updated = await tx.invention.update({
                    where: { id, version },
                    data: { job: next as unknown as Prisma.InputJsonValue, version: { increment: 1 }, events: { create: this.event(user, 'work', `${amount} DT`) } },
                    include: WITH,
                });
                if (isDone(next)) await this.finish(tx, user, updated, next, put);
            })
            .catch(changed);
        return this.get(user, id);
    }

    /**
     * The job's rolls, halfway: one for each being made (the table's ruling). The ones that work
     * wait for the rest. Each that doesn't loses its part of the half, keeps its materials, and is
     * rolled for again once the DT's back in.
     */
    async jobRoll(user: Me, id: string, { version, bonus, rolls }: InventionRolled): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'known');
        const job = this.jobOf(row);
        if (job.rolled) throw new BadRequestException("It's rolled already.");
        const half = jobHalfway(job);
        if (job.dtPut < half) throw new BadRequestException(`Put in ${half - job.dtPut} DT more first: they find out halfway.`);
        const left = rollsLeft(job);
        if (rolls.length !== left) throw new BadRequestException(`That's ${rolls.length} roll${rolls.length === 1 ? '' : 's'}. It needs ${left}, one for each.`);
        const totals = rolls.map((r) => r + bonus);
        const failed = totals.filter((t) => !beats(t, job.dv)).length;
        const lost = lostDt(half, job.quantity, failed);
        const next: InventionJob = { ...job, bonus, worked: job.quantity - failed, rolled: !failed, dtPut: job.dtPut - lost, failures: job.failures + failed };
        const rolled = ` (rolled ${totals.join(', ')})`;
        const worked = left === 1 ? (failed ? "It doesn't work" : 'It works') : failed === left ? 'None work' : failed ? `${left - failed} of ${left} work` : `All ${left} work`;
        const put = await this.finishing(user, next);
        await this.prisma.$transaction(async (tx) => {
            const updated = await this.update(
                row,
                {
                    job: next as unknown as Prisma.InputJsonValue,
                    events: { create: this.event(user, 'check', failed ? `${worked}${rolled}. ${lost} DT lost; the materials are kept.` : `${worked}${rolled}.`) },
                },
                tx,
            );
            if (isDone(next)) await this.finish(tx, user, updated, next, put);
        });
        return this.get(user, id);
    }

    /** Stops the job. The DT put in stays spent, and so do the materials, unless nothing had gone into it yet. */
    async dropJob(user: Me, id: string, { version, note }: InventionAnswer): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'known');
        const job = this.jobOf(row);
        const lost = job.dtPut ? `${job.dtPut} DT put in.` : '';
        const back = refundable(job) ? job.paid! : null;
        const into = await this.prisma.$transaction(async (tx) => {
            let to: { id: string; name: string } | null = null;
            if (back) {
                const entry = { kind: 'spend' as const, note: `Not ${job.kind === 'fit' ? 'fitting' : 'making'} ${nameOf(row)}: materials`.slice(0, 200), runnerId: row.runnerId, byName: atHandle(row.runner), byUserId: user.id };
                // Where it came from, while they still hold it. Otherwise their primary
                const held = await tx.bankHolder.findFirst({ where: { accountId: back.accountId, runnerId: row.runnerId, account: { closedAt: null } }, include: { account: true } });
                if (held) await tx.bankEntry.create({ data: { accountId: held.accountId, amount: back.amount, ...entry } });
                to = held ? { id: held.accountId, name: held.account.name } : await this.bank.depositPrimary(tx, row.runnerId, back.amount, entry);
            }
            await this.update(row, { job: Prisma.DbNull, events: { create: this.event(user, 'drop', [note, lost, to && `${eb(back!.amount)} back into ${to.name}.`].filter(Boolean).join(' ')) } }, tx);
            return to;
        });
        if (into) await this.bank.tellHolders([into.id], [user.id]);
        return this.get(user, id);
    }

    /** Its player puts it in the compendium, approved already: everyone can see it. */
    async publish(user: Me, id: string, { version }: InventionAnswer): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'known');
        if (row.compendiumId) throw new BadRequestException("It's in the compendium already.");
        const data = this.entryData(row);
        const { errors } = readEntry(row.kind as HomebrewKind, data);
        const [first] = Object.entries(errors);
        if (first) throw new BadRequestException(`It's missing what its table needs (${first[0]}: ${first[1]}). Ask an admin to fill it in.`);
        const ownerId = row.runner.ownerId ?? user.id;
        const entry = await this.homebrew.addApproved({ userId: ownerId, name: row.runner.handle }, user.id, row.kind as HomebrewKind, data, row.imageId);
        try {
            await this.update(row, {
                compendiumId: entry.id,
                events: { create: this.event(user, 'publish') },
            });
        } catch (err) {
            // Changed or published meanwhile: this entry isn't its, so it doesn't stay
            await this.prisma.compendiumEntry.delete({ where: { id: entry.id } });
            await this.library.refreshUsage([row.imageId]);
            throw err;
        }
        return this.get(user, id);
    }

    /** Its schematic in the runner's files again, when it couldn't go in or was deleted */
    async refile(user: Me, id: string, { version }: InventionAnswer): Promise<InventionView> {
        const row = await this.answering(user, id, version, 'known');
        if (row.fileId) throw new BadRequestException("It's in their files already.");
        if (!this.blueprinted(row)) throw new BadRequestException('No blueprint came with it.');
        await this.schematic(user, row);
        return this.get(user, id);
    }

    // ---- Underneath

    /** A runner their player or an admin is proposing for, and what they can invent as */
    private async inventor(user: Me, runnerId: string) {
        const runner = await this.prisma.runner.findUnique({
            where: { id: runnerId },
            include: {
                memberships: {
                    include: {
                        crew: {
                            select: {
                                improvements: {
                                    select: { key: true, upgrades: true },
                                },
                            },
                        },
                    },
                },
            },
        });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can propose inventions for them.`);
        const roles = orderedRoles({
            role: runner.role,
            extraRoles: stringList(runner.extraRoles),
        });
        return {
            runner,
            can: inventsAs(
                roles,
                runner.memberships.flatMap((m) => m.crew.improvements),
            ),
        };
    }

    private async find(user: Me, id: string): Promise<Row> {
        const row = await this.prisma.invention.findUnique({
            where: { id },
            include: WITH,
        });
        if (!row || (!user.isAdmin && row.runner.ownerId !== user.id)) throw new NotFoundException(GONE);
        return row;
    }

    /** One being answered: as they saw it, and where it should be */
    private async answering(user: Me, id: string, version: number, status?: InventionStatus): Promise<Row> {
        const row = await this.find(user, id);
        if (row.version !== version) throw new ConflictException(CHANGED);
        if (status && row.status !== status) throw new ConflictException(CHANGED);
        return row;
    }

    private adminOnly(user: Me) {
        if (!user.isAdmin) throw new ForbiddenException('Only admins can do that.');
    }

    /** Saves over the version that was read, or says it changed */
    private update(row: Row, data: Prisma.InventionUncheckedUpdateInput, db: Prisma.TransactionClient = this.prisma): Promise<Row> {
        return db.invention
            .update({
                where: { id: row.id, version: row.version },
                data: { ...data, version: { increment: 1 } },
                include: WITH,
            })
            .catch(changed);
    }

    /** What it costs, out of the account they picked. None picked: it's paid already, or they don't bank. */
    private async pay(tx: Prisma.TransactionClient, user: Me, row: Row, { accountId }: Paying, cost: number, note: string) {
        if (!accountId || cost <= 0) return null;
        const account = await this.bank.payingFrom(user, row.runnerId, accountId, tx);
        if (account) await this.bank.debit(tx, account.id, cost, { kind: 'spend', note: note.slice(0, 200), runnerId: row.runnerId, byName: atHandle(row.runner), byUserId: user.id });
        return account;
    }

    /** Everyone on the account it came out of sees it */
    private async paidFrom(user: Me, { accountId }: Paying, cost: number) {
        if (accountId && cost > 0) await this.bank.tellHolders([accountId], [user.id]);
    }

    private write(c: InventionContents) {
        return {
            data: c.data as Prisma.InputJsonValue,
            proposal: c.proposal as Prisma.InputJsonValue,
            refs: c.refs as unknown as Prisma.InputJsonValue,
            imageId: c.imageId,
        };
    }

    private event(user: Me, action: string, note?: string | null, contents?: InventionContents & { pricing: InventionPricing | null }) {
        return {
            action,
            byUserId: user.id,
            byName: user.name,
            admin: user.isAdmin,
            note: note || null,
            ...(contents && {
                contents: {
                    data: contents.data,
                    proposal: contents.proposal,
                    refs: contents.refs,
                    imageId: contents.imageId,
                    pricing: contents.pricing,
                } as unknown as Prisma.InputJsonValue,
            }),
        };
    }

    /** It as its table's entry, with its price: a dose's for a drug, Cost #2 for an upgrade */
    private entryData(row: Invention): EntryData {
        const p = pricingOf(row)!;
        const drug = row.kind === 'drugs' && !row.upgrade && p.dose;
        return {
            ...(row.data as EntryData),
            cost: drug ? p.dose! : p.price,
            ...(drug && { unit: 'per dose' }),
        };
    }

    /** Its schematic: what it makes, who invented it, and what it does and takes */
    private schematicFields(row: Row): Record<string, string> {
        const p = pricingOf(row)!;
        const shape = shapeOf(row);
        const proposal = row.proposal as EntryData;
        const parts = [String((row.data as EntryData).text ?? ''), proposal.downsides ? `**Downsides:** ${String(proposal.downsides)}` : '', `**${categoryText(p.category, shape.upgrade)}.** ${makingText(shape, p)}`, row.route === 'commission' && p.offer ? `${p.npc}: ${OFFER_TEXT[p.offer].toLowerCase()}${p.blueprint ? `, and handed over the blueprint${p.blueprintCost ? ` for ${eb(p.blueprintCost)} more` : ''}` : ''}.` : ''];
        return {
            makes: makesText({ ...shape, proposal }, KIND_BY_ID[shape.table].one).slice(0, 200),
            inventor: (row.route === 'commission' ? (p.npc ?? 'An NPC Tech') : row.runner.handle).slice(0, 200),
            text: parts.filter(Boolean).join('\n\n'),
        };
    }

    /**
     * Puts its schematic in the runner's primary storage. If it won't go (their files are full),
     * it's known all the same: the page offers to try again.
     */
    private async schematic(user: Me, row: Row) {
        try {
            const file = await this.files.addFile(
                user,
                { kind: 'runners', id: row.runnerId },
                {
                    type: 'schematic',
                    name: nameOf(row).slice(0, MAX_FILE_NAME),
                    fields: this.schematicFields(row),
                    imageId: row.imageId,
                    place: { netId: null, nodeId: MAIN_NODE },
                },
            );
            const { count } = await this.prisma.invention.updateMany({
                where: { id: row.id, fileId: null },
                data: { fileId: file.id, version: { increment: 1 } },
            });
            // Filed twice at once: the first one is the one it has
            if (!count) await this.prisma.storedFile.delete({ where: { id: file.id } });
        } catch (err) {
            this.logger.warn(`Couldn't put the schematic of ${row.id} in its runner's files: ${(err as Error).message}`);
        }
    }

    /** An admin's change to one that's been taken: its schematic and its compendium entry follow */
    private async carryOver(row: Row) {
        if (row.status === 'known' && row.fileId)
            await this.prisma.storedFile
                .update({
                    where: { id: row.fileId },
                    data: {
                        fields: this.schematicFields(row),
                        name: nameOf(row).slice(0, MAX_FILE_NAME),
                    },
                })
                .catch(() => undefined);
        if (row.compendiumId) {
            const was = await this.prisma.compendiumEntry.findUnique({
                where: { id: row.compendiumId },
                select: { imageId: true },
            });
            await this.prisma.compendiumEntry
                .update({
                    where: { id: row.compendiumId },
                    data: {
                        data: this.entryData(row) as Prisma.InputJsonValue,
                        imageId: row.imageId,
                        version: { increment: 1 },
                    },
                })
                .catch(() => undefined);
            await this.library.refreshUsage([row.imageId, was?.imageId]);
        }
    }

    /** Whether the runner has its blueprint (see hasBlueprint) */
    private blueprinted(row: Invention): boolean {
        return hasBlueprint({ route: row.route as InventionShape['route'], pricing: pricingOf(row) });
    }

    private jobOf(row: Row): InventionJob {
        const job = row.job as InventionJob | null;
        if (!job) throw new BadRequestException("Nothing's being made or fitted.");
        return job;
    }

    /**
     * For a job this finishes: its container, checked before the transaction that finishes it. If
     * nothing can go in, why not. Null while there's more to do, or nothing to put anywhere.
     */
    private async finishing(user: Me, job: InventionJob): Promise<PutIn | HttpException | null> {
        if (!isDone(job) || job.kind === 'fit') return null;
        return this.inventory.storing(user, job.container!.owner, job.container!.id).catch(refusal);
    }

    /**
     * A job done, with the DT or roll that finished it: what's made goes in its container (if it
     * won't, the line says so, and they put it in themselves), and it's counted. Fitting changes
     * nothing in the inventory: the item's theirs already.
     */
    private async finish(tx: Prisma.TransactionClient, user: Me, row: Row, job: InventionJob, put: PutIn | HttpException | null) {
        let note: string;
        if (job.kind === 'fit') note = `Fitted to ${job.item}.`;
        else {
            const made = yieldsText(shapeOf(row), job.yields);
            const shape = shapeOf(row);
            const inventor = row.route === 'commission' ? (pricingOf(row)?.npc ?? 'an NPC Tech') : row.runner.handle;
            const item = {
                name: nameOf(row).slice(0, 80),
                quantity: job.yields,
                description: `${makesText({ ...shape, proposal: row.proposal as EntryData }, KIND_BY_ID[shape.table].one)}, from ${inventor}'s schematic.`.slice(0, 500),
            };
            const refused = typeof put === 'function' ? await put(tx, item).then(() => null, refusal) : put;
            note = refused ? `Made ${made}, but they wouldn't go into ${job.container!.name} (${refused.message}) Put them in by hand.` : `Made ${made}, into ${job.container!.name}.`;
        }
        await tx.invention.update({
            where: { id: row.id },
            data: {
                job: Prisma.DbNull,
                made: { increment: 1 },
                version: { increment: 1 },
                // After the DT or roll that finished it, in the same moment
                events: { create: { ...this.event(user, job.kind === 'fit' ? 'fitted' : 'made', note), at: new Date(Date.now() + 1) } },
            },
        });
    }

    private async checkRoom(ownerId: string) {
        const open = await this.prisma.invention.count({
            where: { runner: { ownerId }, status: { in: [...OPEN_STATUSES] } },
        });
        if (open >= MAX_OPEN) throw new BadRequestException(`You have ${MAX_OPEN} inventions on the go. Finish or withdraw some first.`);
    }

    private async checkPicture(imageId: string | null, had: (string | null)[]) {
        if (imageId && !had.includes(imageId) && !(await this.library.exists(imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
    }

    private url(row: { id: string }) {
        return `${config.PUBLIC_URL}/inventions/${row.id}`;
    }

    private tellAdmins(row: Row) {
        void this.notify.toAdmins('approvals', linked(voice.inventionWaiting(row.runner.handle, nameOf(row)), 'Look at it', this.url(row))).catch((err) => this.logger.error(`Couldn't tell the admins about an invention: ${err}`));
    }

    /** Its player hears what an admin did, unless they did it themselves */
    private tellPlayer(user: Me, row: Row, said: Parameters<typeof linked>[0]) {
        const ownerId = row.runner.ownerId;
        if (ownerId && ownerId !== user.id) this.notify.fire('compendium', [ownerId], linked(said, 'Open it', this.url(row)));
    }
}
