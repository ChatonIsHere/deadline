import { BadRequestException, ForbiddenException, Injectable, Logger, NotFoundException, type OnApplicationBootstrap } from '@nestjs/common';
import { Prisma, type PropertyTemplate } from '@prisma/client';
import { perksFor, perksOf } from '../crews/hq-perks';
import { PrismaService } from '../prisma/prisma.service';
import { CLASS_KEYS, DEFAULT_TEMPLATES, INSTALL_COSTS, type InstallCosts, type PropertyTemplateInput, propertyTemplateInput, type PropertyTemplateView } from '../shared/properties';
import type { Me } from '../shared/schemas';
import { choiceOf } from '../runners/living';
import { adoptCrew, adoptRunner, countedHome } from './homes';

const ORDER = [{ position: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }] satisfies Prisma.PropertyTemplateOrderByWithRelationInput[];

/** A template as saved, read back as its form has it */
const inputOf = (t: PropertyTemplate): PropertyTemplateInput => ({
    name: t.name,
    description: t.description,
    source: t.source,
    takers: t.takers as PropertyTemplateInput['takers'],
    open: t.open,
    listed: t.listed,
    rent: t.rent,
    price: t.price,
    dtMonth: t.dtMonth,
    dtGig: t.dtGig,
    humanity: t.humanity,
    rooms: t.rooms as unknown as PropertyTemplateInput['rooms'],
    parking: t.parking as unknown as PropertyTemplateInput['parking'],
});

/** The same, whatever order the database keeps a row's keys in. Whether it's listed doesn't count: that isn't a change to the place. */
const same = (a: PropertyTemplateInput, b: PropertyTemplateInput) => {
    const text = (t: PropertyTemplateInput) => JSON.stringify(propertyTemplateInput.parse({ ...t, listed: true }));
    return text(a) === text(b);
};

const view = (t: PropertyTemplate): PropertyTemplateView => {
    const input = inputOf(t);
    const original = t.key ? DEFAULT_TEMPLATES.get(t.key) : undefined;
    return { id: t.id, ...input, builtIn: !!original, changed: !!original && !same(input, original) };
};

const data = (input: PropertyTemplateInput) => ({ ...input, rooms: input.rooms as unknown as Prisma.InputJsonValue, parking: input.parking as unknown as Prisma.InputJsonValue });

/** The kinds of place there are (shared/properties.ts). Admins make, change, order and unlist them; the board's own can't be deleted. */
@Injectable()
export class PropertiesService implements OnApplicationBootstrap {
    private readonly logger = new Logger(PropertiesService.name);

    constructor(private readonly prisma: PrismaService) {}

    async onApplicationBootstrap() {
        await this.addDefaults();
        await this.adoptAll();
    }

    /**
     * Gives every home and HQ set before properties were kept its property, and notes what the month
     * runners are in counted for their home, so moving changes it from there. Nothing they pay or get
     * changes. Those that have theirs are left alone.
     */
    async adoptAll() {
        const [runners, crews] = await Promise.all([
            this.prisma.runner.findMany({ where: { ownerId: { not: null }, living: { not: null }, properties: { none: { home: true } } }, select: { id: true, handle: true } }),
            this.prisma.crew.findMany({ where: { hqLiving: { not: null }, properties: { none: { home: true } } }, select: { id: true, name: true } }),
        ]);
        // One that can't be done doesn't stop the board starting: it's done when it's next opened
        for (const r of runners) await this.prisma.$transaction((tx) => adoptRunner(tx, r.id)).catch((err) => this.logger.error(`Couldn't make ${r.handle}'s home a property: ${err}`));
        for (const c of crews) await this.prisma.$transaction((tx) => adoptCrew(tx, c.id)).catch((err) => this.logger.error(`Couldn't make ${c.name}'s HQ a property: ${err}`));
        const months = await this.prisma.downtimeEntry.findMany({ where: { kind: 'monthly', first: false, home: { equals: Prisma.DbNull }, amount: { gt: 0 } }, include: { runner: true }, orderBy: { createdAt: 'desc' }, take: 5000 });
        const now = months.filter((e) => e.month === e.runner.downtimeGrantedFor);
        const perks = await perksOf(this.prisma, now.map((e) => e.runner));
        for (const e of now) await this.prisma.downtimeEntry.update({ where: { id: e.id }, data: { home: { ...countedHome(choiceOf(e.runner, perksFor(perks, e.runnerId))) } } });
    }

    /** What a runner or crew can take now. Admins can give one that's unlisted. */
    async toTake(kind: 'runners' | 'crews', unlisted = false): Promise<(PropertyTemplateView & { key: string | null })[]> {
        const rows = await this.prisma.propertyTemplate.findMany({ where: { takers: { in: ['both', kind] }, ...(!unlisted && { listed: true }) }, orderBy: ORDER });
        return rows.map((t) => ({ ...view(t), key: t.key }));
    }

    /** What installing a bedroom of each class in an open building costs */
    async installCosts(): Promise<InstallCosts> {
        const rows = await this.prisma.livingClassCost.findMany();
        return { ...INSTALL_COSTS, ...Object.fromEntries(rows.filter((r) => (CLASS_KEYS as readonly string[]).includes(r.key)).map((r) => [r.key, r.install])) };
    }

    async setInstallCosts(user: Pick<Me, 'isAdmin'>, costs: InstallCosts): Promise<InstallCosts> {
        this.admin(user);
        await this.prisma.$transaction(CLASS_KEYS.map((key) => this.prisma.livingClassCost.upsert({ where: { key }, create: { key, install: costs[key] }, update: { install: costs[key] } })));
        return this.installCosts();
    }

    /** Adds the board's own that aren't there yet. One that is stays as admins left it. */
    async addDefaults() {
        await this.prisma.propertyTemplate.createMany({ data: [...DEFAULT_TEMPLATES].map(([key, input], position) => ({ ...data(input), key, position })), skipDuplicates: true });
    }

    async list(user: Pick<Me, 'isAdmin'>): Promise<PropertyTemplateView[]> {
        this.admin(user);
        return (await this.prisma.propertyTemplate.findMany({ orderBy: ORDER })).map(view);
    }

    async create(user: Pick<Me, 'isAdmin'>, input: PropertyTemplateInput): Promise<PropertyTemplateView> {
        this.admin(user);
        const last = await this.prisma.propertyTemplate.aggregate({ _max: { position: true } });
        return view(await this.prisma.propertyTemplate.create({ data: { ...data(input), position: (last._max.position ?? -1) + 1 } }));
    }

    async update(user: Pick<Me, 'isAdmin'>, id: string, input: PropertyTemplateInput): Promise<PropertyTemplateView> {
        this.admin(user);
        await this.row(id);
        return view(await this.prisma.propertyTemplate.update({ where: { id }, data: data(input) }));
    }

    /** Puts one of the board's own back as it came. Whether it's listed stays. */
    async reset(user: Pick<Me, 'isAdmin'>, id: string): Promise<PropertyTemplateView> {
        this.admin(user);
        const row = await this.row(id);
        const original = row.key ? DEFAULT_TEMPLATES.get(row.key) : undefined;
        if (!original) throw new BadRequestException("Only the board's own properties have something to go back to.");
        return view(await this.prisma.propertyTemplate.update({ where: { id }, data: data({ ...original, listed: row.listed }) }));
    }

    async remove(user: Pick<Me, 'isAdmin'>, id: string): Promise<void> {
        this.admin(user);
        const row = await this.row(id);
        // It'd be back the next time the board starts
        if (row.key && DEFAULT_TEMPLATES.has(row.key)) throw new BadRequestException("The board's own properties can't be deleted. Unlist it instead.");
        await this.prisma.propertyTemplate.delete({ where: { id } });
    }

    /** Puts them in this order. Any left out keep theirs. */
    async reorder(user: Pick<Me, 'isAdmin'>, ids: string[]): Promise<PropertyTemplateView[]> {
        this.admin(user);
        await this.prisma.$transaction(ids.map((id, position) => this.prisma.propertyTemplate.updateMany({ where: { id }, data: { position } })));
        return this.list(user);
    }

    private admin(user: Pick<Me, 'isAdmin'>) {
        if (!user.isAdmin) throw new ForbiddenException();
    }

    private async row(id: string) {
        const row = await this.prisma.propertyTemplate.findUnique({ where: { id } });
        if (!row) throw new NotFoundException('No such property.');
        return row;
    }
}
