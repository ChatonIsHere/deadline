import { BadRequestException, ForbiddenException, Injectable, NotFoundException, type OnApplicationBootstrap } from '@nestjs/common';
import type { Prisma, PropertyTemplate } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_TEMPLATES, type PropertyTemplateInput, propertyTemplateInput, type PropertyTemplateView } from '../shared/properties';
import type { Me } from '../shared/schemas';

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
    constructor(private readonly prisma: PrismaService) {}

    onApplicationBootstrap() {
        return this.addDefaults();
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
