import { Injectable, Logger } from '@nestjs/common';
import type { Invention, Prisma } from '@prisma/client';
import { FilesService } from '../files/files.service';
import { PrismaService } from '../prisma/prisma.service';
import { KIND_BY_ID } from '../shared/compendium';
import type { EntryData, HomebrewKind } from '../shared/compendium/homebrew';
import { MAIN_NODE, MAX_FILE_NAME } from '../shared/files';
import { categoryOf, categoryText, fabricationMaterials, hasBlueprint, type InventionPricing, type InventionShape, makesText, nameOf, OFFER_TEXT } from '../shared/inventions';
import { eb } from '../shared/money';
import type { Me } from '../shared/schemas';

export const WITH_RUNNER = { runner: { select: { id: true, slug: true, handle: true, ownerId: true, roleRanks: true } } } satisfies Prisma.InventionInclude;
export type InventionRow = Prisma.InventionGetPayload<{ include: typeof WITH_RUNNER }>;

export const shapeOf = (r: Invention): InventionShape => ({
    route: r.route as InventionShape['route'],
    as: r.inventAs as InventionShape['as'],
    upgrade: r.upgrade,
    table: r.kind as HomebrewKind,
});
export const pricingOf = (r: Invention) => r.pricing as InventionPricing | null;
/** Whether the runner has its blueprint (see hasBlueprint) */
export const blueprinted = (row: Invention) => hasBlueprint({ route: row.route as InventionShape['route'], pricing: pricingOf(row) });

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

/** An invention's schematic, in its runner's files */
@Injectable()
export class SchematicsService {
    private readonly logger = new Logger(SchematicsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly files: FilesService,
    ) {}

    /** What it makes, who invented it, and what it does and takes */
    private fields(row: InventionRow): Record<string, string> {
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
     * Puts it in the runner's primary storage. If it won't go (their files are full), it's known
     * all the same: the page offers to try again.
     */
    async file(user: Me, row: InventionRow) {
        try {
            const file = await this.files.addFile(
                user,
                { kind: 'runners', id: row.runnerId },
                { type: 'schematic', name: nameOf(row).slice(0, MAX_FILE_NAME), fields: this.fields(row), imageId: row.imageId, place: { netId: null, nodeId: MAIN_NODE } },
            );
            const { count } = await this.prisma.invention.updateMany({ where: { id: row.id, fileId: null }, data: { fileId: file.id, version: { increment: 1 } } });
            // Filed twice at once: the first one is the one it has
            if (!count) await this.prisma.storedFile.delete({ where: { id: file.id } });
        } catch (err) {
            this.logger.warn(`Couldn't put the schematic of ${row.id} in its runner's files: ${(err as Error).message}`);
        }
    }

    /** An admin's change to the invention: the one that's filed follows */
    async refresh(row: InventionRow) {
        if (row.status !== 'known' || !row.fileId) return;
        await this.prisma.storedFile.update({ where: { id: row.fileId }, data: { fields: this.fields(row), name: nameOf(row).slice(0, MAX_FILE_NAME) } }).catch(() => undefined);
    }
}
