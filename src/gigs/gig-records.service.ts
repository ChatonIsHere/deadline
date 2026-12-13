import { BadRequestException, ConflictException, ForbiddenException, HttpException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, type Runner } from '@prisma/client';
import { MembersService } from '../discord/members.service';
import { FilesService } from '../files/files.service';
import { type Db, PrismaService } from '../prisma/prisma.service';
import { MAIN_NODE, type NewFile, type SaveTo } from '../shared/files';
import { autoFiles, type AutoRecords, autoRecords, type AutoRecordsView, type GigRecordsView, NO_AUTO, recordNames, recordsFolder, recordsPath, type SavedRecords, type SaveRecords } from '../shared/gig-records';
import type { GigView, Me } from '../shared/schemas';
import { GigsService, toCard } from './gigs.service';

/** What happened to a runner's records when the gig finished, for their payout message */
export interface SavedByItself {
    text: string;
    /** Where they are. Null when they couldn't be saved */
    path: string | null;
}

const autoOf = (runner: Pick<Runner, 'autoRecords'>): AutoRecords => {
    const saved = autoRecords.safeParse(runner.autoRecords);
    return saved.success ? saved.data : NO_AUTO;
};
const own = (runnerId: string): SaveTo => ({ owner: { kind: 'runners', id: runnerId }, place: { netId: null, nodeId: MAIN_NODE } });

/**
 * Records of finished gigs (shared/gig-records.ts): files a runner keeps of one, in a folder
 * among their own or a crew's. Their player saves them from the gig's page, or has them saved
 * by themselves as it finishes. One folder a runner and gig: saving again adds to it, until it's
 * deleted. Admins can save any runner's.
 */
@Injectable()
export class GigRecordsService {
    private readonly logger = new Logger(GigRecordsService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly gigs: GigsService,
        private readonly files: FilesService,
        private readonly members: MembersService,
    ) {}

    /** The runners on a finished gig whose records the one asking can save, and where any are. */
    async list(user: Me, gigId: string): Promise<GigRecordsView[]> {
        const gig = await this.gigs.row(gigId);
        if (gig.status !== 'completed') return [];
        const slots = await this.prisma.gigSlot.findMany({ where: { gigId, userId: { not: null }, runner: user.isAdmin ? { isNot: null } : { ownerId: user.id } }, include: { runner: true }, orderBy: { position: 'asc' } });
        const records = new Map((await this.prisma.gigRecord.findMany({ where: { gigId } })).map((r) => [r.runnerId, r.folderId]));
        return Promise.all(slots.map(async ({ runner }) => ({ runner: toCard(runner!), auto: autoOf(runner!), saved: await this.savedAt(user, records.get(runner!.id)) })));
    }

    async save(user: Me, gigId: string, { runnerId, to, files }: SaveRecords): Promise<SavedRecords> {
        const gig = await this.gigs.row(gigId);
        if (gig.status !== 'completed') throw new BadRequestException("This gig isn't finished yet.");
        const slot = await this.prisma.gigSlot.findFirst({ where: { gigId, runnerId, userId: { not: null } }, include: { runner: true } });
        if (!slot?.runner) throw new NotFoundException("That runner wasn't on this gig.");
        if (!user.isAdmin && slot.runner.ownerId !== user.id) throw new ForbiddenException(`Only ${slot.runner.handle}'s player can save their records.`);

        const record = await this.prisma.gigRecord.findUnique({ where: { gigId_runnerId: { gigId, runnerId } } });
        const saved = await this.savedAt(user, record?.folderId);
        if (!to) {
            if (!saved) throw new NotFoundException('That folder is gone. Pick somewhere to save them.');
            await this.files.addTogether(user, saved, { folderId: saved.folderId }, files);
            return saved;
        }
        if (saved) throw new ConflictException(`They're saved already, in ${saved.name}'s files. Add to those.`);
        const folderId = await this.put(user, gigId, runnerId, to, to.folder, files, record?.folderId ?? null);
        return (await this.files.folder(user, folderId))!;
    }

    async auto(user: Me, runnerId: string): Promise<AutoRecordsView> {
        const runner = await this.theirs(user, runnerId);
        const auto = autoOf(runner);
        const to = auto.to ?? own(runnerId);
        return { ...auto, where: await this.files.placeName(this.player(runner) ?? user, to.owner, to.place) };
    }

    async setAuto(user: Me, runnerId: string, input: AutoRecords): Promise<AutoRecordsView> {
        const runner = await this.theirs(user, runnerId);
        // Where their player can keep things, whoever's setting it: that's who they're saved as
        if (input.to && !(await this.files.placeName(this.player(runner) ?? user, input.to.owner, input.to.place))) throw new BadRequestException("They can't keep files there. Pick somewhere else.");
        await this.prisma.runner.update({ where: { id: runnerId }, data: { autoRecords: input } });
        return this.auto(user, runnerId);
    }

    /**
     * The gig's just finished: saves the records of whoever has that on. Where they picked may be
     * gone, full, or a crew they've left; then it's their primary storage. One runner's going
     * wrong doesn't stop the rest. Says what happened, by runner.
     */
    async saveThemselves(gig: GigView, runners: Runner[]): Promise<Map<string, SavedByItself>> {
        const said = new Map<string, SavedByItself>();
        for (const runner of runners) {
            const auto = autoOf(runner);
            const player = this.player(runner);
            if (!auto.on || !player) continue;
            const files = autoFiles(auto, gig, runner);
            const tried = auto.to ? [auto.to, own(runner.id)] : [own(runner.id)];
            let problem = '';
            for (const to of tried) {
                try {
                    const folderId = await this.put(player, gig.id, runner.id, to, recordsFolder(gig), files, null);
                    const saved = (await this.files.folder(player, folderId))!;
                    const text = `${recordNames(files)}, in ${saved.name}'s files.${problem && ` Not where you picked: ${problem}`}`;
                    said.set(runner.id, { text, path: recordsPath(saved) });
                    break;
                } catch (err) {
                    if (!(err instanceof HttpException)) this.logger.error(`Couldn't save ${runner.handle}'s records of ${gig.name}: ${err}`);
                    problem = err instanceof HttpException ? err.message : 'something went wrong.';
                    said.set(runner.id, { text: `Not saved: ${problem}`, path: null });
                }
            }
        }
        return said;
    }

    /** Files in a new folder, and which folder it is. `had`: the one before, which they can't see any more. */
    private async put(user: Me, gigId: string, runnerId: string, to: SaveTo, folder: string, files: NewFile[], had: string | null): Promise<string> {
        const link = async (tx: Db, folderId: string) => {
            if (!had) return void (await tx.gigRecord.create({ data: { gigId, runnerId, folderId } }));
            const { count } = await tx.gigRecord.updateMany({ where: { gigId, runnerId, folderId: had }, data: { folderId } });
            if (!count) throw new ConflictException('These were saved somewhere else just now.');
        };
        try {
            return await this.files.addTogether(user, to.owner, { place: to.place, folder }, files, link);
        } catch (err) {
            // Saved twice at once: the first is kept
            if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException("They're saved already.");
            throw err;
        }
    }

    private async savedAt(user: Me, folderId: string | undefined): Promise<SavedRecords | null> {
        return folderId ? this.files.folder(user, folderId) : null;
    }

    private async theirs(user: Me, runnerId: string): Promise<Runner> {
        const runner = await this.prisma.runner.findUnique({ where: { id: runnerId } });
        if (!runner) throw new NotFoundException('No such runner.');
        if (!user.isAdmin && runner.ownerId !== user.id) throw new ForbiddenException(`Only ${runner.handle}'s player can change that.`);
        return runner;
    }

    /** Their player, to save as: with no more say than any player has. */
    private player(runner: Pick<Runner, 'ownerId'>): Me | null {
        if (!runner.ownerId) return null;
        return { ...this.members.member(runner.ownerId), isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false };
    }
}
