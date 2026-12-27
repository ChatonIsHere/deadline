import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type Invention, Prisma } from '@prisma/client';
import { BankService } from '../bank/bank.service';
import { HomebrewService } from '../compendium/homebrew.service';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { LibraryService } from '../library/library.service';
import { rankMap } from '../prisma/json';
import { PrismaService } from '../prisma/prisma.service';
import { type Addons, inventorOf } from '../projects/inventor';
import { ProjectsService } from '../projects/projects.service';
import { blueprinted, pricingOf, SchematicsService, shapeOf } from '../projects/schematics.service';
import { SettingsService } from '../settings/settings.service';
import { type EntryData, type HomebrewKind, readEntry } from '../shared/compendium/homebrew';
import { categoryText, commissionCost, type InventionAccept, type InventionAnswer, type InventionContents, type InventionDecline, type InventionEditRaw, type InventionEvent, type InventionInput, type InventionPricing, type InventionRef, type InventionsList, type InventionStatus, type InventionView, inventProblem, type InventsAs, isOpen, MAX_OPEN, nameOf, OPEN_STATUSES, type Paying, readEdit } from '../shared/inventions';
import { eb } from '../shared/money';
import type { ProjectView } from '../shared/projects';
import type { Me } from '../shared/schemas';
import { atHandle } from '../shared/slug';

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

const contentsOf = (r: Invention): InventionContents => ({
    data: r.data as EntryData,
    proposal: r.proposal as EntryData,
    refs: r.refs as unknown as InventionRef[],
    imageId: r.imageId,
});
function view(r: Row, projects: ProjectView[] = []): InventionView {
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
        projects,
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

/**
 * Inventions players propose for their runners (see shared/inventions.ts). Each one goes back
 * and forth: its player sends it, an admin changes it and sends it back or prices it, its player
 * takes the price or sends it back again. Taken, the runner invents it (a project: ProjectsService) or, commissioned from an NPC Tech, knows it straight away. Known, its schematic goes in
 * the runner's files, and its player can put it in the compendium. Only its player and admins see it.
 */
@Injectable()
export class InventionsService {
    private readonly logger = new Logger(InventionsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly notify: NotifyService,
        private readonly library: LibraryService,
        private readonly homebrew: HomebrewService,
        private readonly bank: BankService,
        private readonly projects: ProjectsService,
        private readonly schematics: SchematicsService,
        @Inject(SettingsService) private readonly settings: Addons,
    ) {}

    /** Their own runners' inventions; every one for admins. Newest change first. */
    async list(user: Me): Promise<InventionsList> {
        const rows = await this.prisma.invention.findMany({
            where: user.isAdmin ? {} : { runner: { ownerId: user.id } },
            include: WITH,
            orderBy: { updatedAt: 'desc' },
        });
        const projects = await this.projects.ofInventions(user, rows.map((r) => r.id));
        return { inventions: rows.map((r) => view(r, projects.get(r.id))) };
    }

    /** One, with everything that happened to it */
    async get(user: Me, id: string): Promise<InventionView> {
        const row = await this.find(user, id);
        const [events, worked, projects] = await Promise.all([
            this.prisma.inventionEvent.findMany({ where: { inventionId: id }, orderBy: { at: 'asc' } }),
            this.prisma.projectEvent.findMany({ where: { project: { inventionId: id }, action: { in: ['start', 'dt', 'roll', 'done', 'drop'] }, NOT: { action: 'start', project: { kind: 'invent' } } }, orderBy: { seq: 'asc' } }),
            this.projects.ofInventions(user, [id]),
        ]);
        const history: InventionEvent[] = events.map((e) => ({
            id: e.id,
            action: e.action,
            by: e.byName,
            admin: e.admin,
            note: e.note,
            contents: e.contents as InventionEvent['contents'],
            at: e.at.getTime(),
        }));
        history.push(...worked.map((e) => ({ id: e.id, action: e.action, by: e.byName, admin: e.admin, note: e.note, contents: null, at: e.at.getTime() })));
        return { ...view(row, projects.get(id)), history: history.sort((a, b) => a.at - b.at) };
    }

    /** What a runner can invent as, and in which tables: their roles, and their crews' Upgraded Medbay or Server Room */
    async canInvent(user: Me, runnerId: string): Promise<InventsAs> {
        const { runner, can, byRank, studios } = await inventorOf(this.prisma, this.settings, user, runnerId);
        return { can: can.map((c) => ({ as: c.as, tables: [...c.tables] })), byRank, studios, interfaceRank: rankMap(runner.roleRanks).Netrunner ?? null };
    }

    async create(user: Me, input: InventionInput): Promise<InventionView> {
        const { runner, can, byRank } = await inventorOf(this.prisma, this.settings, user, input.runnerId);
        if (!runner.ownerId) throw new BadRequestException("NPCs don't invent here.");
        if (runner.status === 'dead') throw new BadRequestException(`${runner.handle} is dead.`);
        const { shape } = input;
        // Admins can make one for anyone: the rules are theirs to bend
        if (!user.isAdmin && shape.route === 'invent') {
            const problem = inventProblem(shape.as!, shape.table, can, byRank);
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
            if (status === 'accepted') await this.projects.reprice(user, updated);
            await this.carryOver(updated);
            // An admin who lets a commission's blueprint come with it afterwards: it's filed now
            if (updated.status === 'known' && !updated.fileId && blueprinted(updated)) await this.schematics.file(user, updated);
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
            const taken = await this.update(row, { status: known ? 'known' : 'accepted', events: { create: this.event(user, 'accept', [note, paidText(cost, from)].filter(Boolean).join(' ')) } }, tx);
            if (!known) await this.projects.startInventing(tx, user, taken);
            return taken;
        });
        if (known) await this.paidFrom(user, paying, cost);
        if (known && blueprinted(updated)) await this.schematics.file(user, updated);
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
        await this.prisma
            .$transaction(async (tx) => {
                await this.projects.forget(tx, id);
                await tx.invention.delete({ where: { id } });
            })
            .catch(changed);
        await this.library.refreshUsage([row.imageId]);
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
        if (!blueprinted(row)) throw new BadRequestException('No blueprint came with it.');
        await this.schematics.file(user, row);
        return this.get(user, id);
    }

    // ---- Underneath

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

    /** An admin's change to one that's been taken: its schematic and its compendium entry follow */
    private async carryOver(row: Row) {
        await this.schematics.refresh(row);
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
