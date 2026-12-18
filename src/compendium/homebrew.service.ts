import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type CompendiumEntry, Prisma } from '@prisma/client';
import { config } from '../config';
import { linked, NotifyService } from '../discord/notify.service';
import { voice } from '../discord/voice';
import { LibraryService } from '../library/library.service';
import { PrismaService } from '../prisma/prisma.service';
import type { Entry } from '../shared/compendium/types';
import { type EntryData, homebrewEntry, type HomebrewInput, type HomebrewKind, type HomebrewLive, type HomebrewMade, homebrewSlug, type HomebrewVersion, type HomebrewView, MAX_WAITING } from '../shared/compendium/homebrew';
import type { Me } from '../shared/schemas';

const GONE = 'That entry is gone.';
const CHANGED = 'It changed while you were looking at it. Look again.';

/** Nothing sent in any more */
const SETTLED = { sent: Prisma.DbNull, sentImageId: null, sentAt: null, reason: null } satisfies Prisma.CompendiumEntryUncheckedUpdateInput;

/** For a write to a row that's gone or moved on: says so, rather than a server error. */
const gone = (message: string) => (err: unknown) => {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025') throw new ConflictException(message);
    throw err;
};

const nameOf = (data: Prisma.JsonValue | EntryData | null) => String((data as EntryData | null)?.name ?? 'An entry');
const versionOf = (data: Prisma.JsonValue | null, imageId: string | null): HomebrewVersion | null => (data ? { data: data as EntryData, imageId } : null);

const made = (e: CompendiumEntry): HomebrewMade => ({
    id: e.id,
    kind: e.kind as HomebrewKind,
    slug: e.slug,
    by: e.byName,
    byId: e.byUserId,
    live: versionOf(e.data, e.imageId),
    sent: versionOf(e.sent, e.sentImageId),
    state: !e.sent ? 'live' : e.sentAt ? 'waiting' : 'refused',
    reason: e.reason,
    version: e.version,
    at: e.updatedAt.getTime(),
});

/**
 * Compendium entries players make. A new one, or a change to one, waits for an admin; what's
 * already in the compendium stays up as it was meanwhile. Admins' own go straight in, and so does
 * one an admin changes. Turned down, it's kept with the reason, to fix and send again.
 */
@Injectable()
export class HomebrewService {
    private readonly logger = new Logger(HomebrewService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly library: LibraryService,
        private readonly notify: NotifyService,
    ) {}

    /** What's in the compendium, what they've made, and for admins what's waiting (longest first). */
    async list(user: Me): Promise<HomebrewView> {
        const rows = await this.prisma.compendiumEntry.findMany({
            where: { OR: [{ data: { not: Prisma.DbNull } }, { byUserId: user.id }, ...(user.isAdmin ? [{ sentAt: { not: null } }] : [])] },
            orderBy: { createdAt: 'asc' },
        });
        const live = rows.filter((e) => e.data).map((e): HomebrewLive => ({ id: e.id, kind: e.kind as HomebrewKind, slug: e.slug, data: e.data as EntryData, imageId: e.imageId, by: e.byName, byId: e.byUserId, version: e.version }));
        const waiting = user.isAdmin ? rows.filter((e) => e.sentAt).sort((a, b) => a.sentAt!.getTime() - b.sentAt!.getTime()) : [];
        return { live, mine: rows.filter((e) => e.byUserId === user.id).map(made), waiting: waiting.map(made) };
    }

    /** What's in the compendium, as entries, with who made each and its picture (for the bot's /compendium). */
    async approved(): Promise<{ entry: Entry; by: string; imageId: string | null }[]> {
        const rows = await this.prisma.compendiumEntry.findMany({ where: { data: { not: Prisma.DbNull } }, orderBy: { createdAt: 'asc' } });
        return rows.map((e) => ({ entry: homebrewEntry({ kind: e.kind as HomebrewKind, slug: e.slug, data: e.data as EntryData }), by: e.byName, imageId: e.imageId }));
    }

    async create(user: Me, input: HomebrewInput): Promise<HomebrewMade> {
        await this.checkPicture(input.imageId, []);
        if (!user.isAdmin) await this.checkRoom(user);
        const says = user.isAdmin ? { data: input.data, imageId: input.imageId, reviewedBy: user.id } : { sent: input.data, sentImageId: input.imageId, sentAt: new Date() };
        const row = await this.add({ kind: input.kind, byUserId: user.id, byName: user.name, ...says }, homebrewSlug(nameOf(input.data)));
        await this.library.refreshUsage([input.imageId]);
        if (!user.isAdmin) this.tellAdmins(user, input.data);
        return made(row);
    }

    /**
     * One the admins have already approved another way (an invention they priced, its player
     * putting it in the compendium): straight in, under its maker's name.
     */
    async addApproved(by: { userId: string; name: string }, reviewedBy: string, kind: HomebrewKind, data: EntryData, imageId: string | null): Promise<CompendiumEntry> {
        const row = await this.add({ kind, byUserId: by.userId, byName: by.name, data: data as Prisma.InputJsonValue, imageId, reviewedBy }, homebrewSlug(nameOf(data)));
        await this.library.refreshUsage([imageId]);
        return row;
    }

    /** Changing one: its player's waits for an admin, an admin's goes straight in (and answers what was waiting). */
    async update(user: Me, id: string, input: HomebrewInput): Promise<HomebrewMade> {
        const row = await this.find(id);
        if (!user.isAdmin && row.byUserId !== user.id) throw new ForbiddenException("That's someone else's entry.");
        if (input.kind !== row.kind) throw new BadRequestException("An entry can't move to another table. Add a new one there.");
        if (input.version !== undefined && input.version !== row.version) throw new ConflictException(CHANGED);
        await this.checkPicture(input.imageId, [row.imageId, row.sentImageId]);
        if (!user.isAdmin && !row.sentAt) await this.checkRoom(user);
        const next = await this.change(
            row,
            user.isAdmin ? { data: input.data, imageId: input.imageId, ...SETTLED, reviewedBy: user.id } : { sent: input.data, sentImageId: input.imageId, sentAt: row.sentAt ?? new Date(), reason: null },
        );
        await this.library.refreshUsage([input.imageId, row.imageId, row.sentImageId]);
        // Once for each time it starts waiting, not for each fix while it does
        if (!user.isAdmin && !row.sentAt) this.tellAdmins(user, input.data);
        if (user.isAdmin && row.sentAt) this.tellApproved(user, next);
        return made(next);
    }

    /** What they sent in goes in the compendium. `seen` is the version the admin was looking at. */
    async approve(user: Me, id: string, seen: number): Promise<HomebrewMade> {
        const row = await this.answering(user, id, seen);
        const next = await this.change(row, { data: row.sent as Prisma.InputJsonValue, imageId: row.sentImageId, ...SETTLED, reviewedBy: user.id });
        await this.library.refreshUsage([row.imageId, row.sentImageId]);
        this.tellApproved(user, next);
        return made(next);
    }

    async refuse(user: Me, id: string, seen: number, reason: string): Promise<HomebrewMade> {
        const row = await this.answering(user, id, seen);
        const next = await this.change(row, { sentAt: null, reason, reviewedBy: user.id });
        if (row.byUserId !== user.id) this.notify.fire('compendium', [row.byUserId], linked(voice.entryRefused(nameOf(row.sent), reason), 'Change it', `${config.PUBLIC_URL}/compendium/entries/${row.id}`));
        return made(next);
    }

    /** Its player takes back what they sent in. One that was never approved goes altogether. */
    async withdraw(user: Me, id: string): Promise<void> {
        const row = await this.find(id);
        if (row.byUserId !== user.id) throw new ForbiddenException("That's someone else's entry.");
        if (!row.sent) throw new BadRequestException('Nothing of it is waiting.');
        if (row.data) await this.change(row, SETTLED);
        else await this.prisma.compendiumEntry.delete({ where: { id, version: row.version } }).catch(gone(CHANGED));
        await this.library.refreshUsage([row.sentImageId]);
    }

    /** Out of the compendium for good, with anything sent in for it. What people own keeps its name. */
    async remove(user: Me, id: string): Promise<void> {
        if (!user.isAdmin) throw new ForbiddenException('Ask an admin to take it out: others may be using it.');
        const row = await this.find(id);
        await this.prisma.compendiumEntry.delete({ where: { id } }).catch(gone(GONE));
        await this.library.refreshUsage([row.imageId, row.sentImageId]);
        if (row.byUserId !== user.id) this.notify.fire('compendium', [row.byUserId], linked(voice.entryRemoved(nameOf(row.data ?? row.sent)), 'Your entries', `${config.PUBLIC_URL}/compendium/entries`));
    }

    private async find(id: string): Promise<CompendiumEntry> {
        const row = await this.prisma.compendiumEntry.findUnique({ where: { id } });
        if (!row) throw new NotFoundException(GONE);
        return row;
    }

    /** One an admin is answering: still waiting, and as they saw it. */
    private async answering(user: Me, id: string, seen: number): Promise<CompendiumEntry> {
        if (!user.isAdmin) throw new ForbiddenException('Only admins can answer these.');
        const row = await this.find(id);
        if (!row.sent || !row.sentAt) throw new ConflictException('Nothing of it is waiting. Someone else may have answered it.');
        if (row.version !== seen) throw new ConflictException(CHANGED);
        return row;
    }

    /** Saves over the version that was read, or says it changed: two saves at once don't undo each other. */
    private change(row: CompendiumEntry, data: Prisma.CompendiumEntryUncheckedUpdateInput): Promise<CompendiumEntry> {
        return this.prisma.compendiumEntry.update({ where: { id: row.id, version: row.version }, data: { ...data, version: { increment: 1 } } }).catch(gone(CHANGED));
    }

    /** With a link of its own in its table: "hb-silent-judge", then "hb-silent-judge-2". */
    private async add(data: Omit<Prisma.CompendiumEntryUncheckedCreateInput, 'slug'>, slug: string): Promise<CompendiumEntry> {
        for (let n = 1; n <= 50; n++) {
            try {
                return await this.prisma.compendiumEntry.create({ data: { ...data, slug: n === 1 ? slug : `${slug}-${n}` } });
            } catch (err) {
                if (!(err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002')) throw err;
            }
        }
        throw new BadRequestException('Too many entries have that name. Pick another.');
    }

    private async checkRoom(user: Me) {
        const waiting = await this.prisma.compendiumEntry.count({ where: { byUserId: user.id, sentAt: { not: null } } });
        if (waiting >= MAX_WAITING) throw new BadRequestException(`You have ${MAX_WAITING} entries waiting. Give the admins a chance to answer some first.`);
    }

    private async checkPicture(imageId: string | null, had: (string | null)[]) {
        if (imageId && !had.includes(imageId) && !(await this.library.exists(imageId))) throw new BadRequestException('That picture is gone. Upload it again.');
    }

    private tellAdmins(user: Me, data: EntryData) {
        void this.notify
            .toAdmins('approvals', linked(voice.entryWaiting(user.name, nameOf(data)), 'Review it', `${config.PUBLIC_URL}/admin/compendium`))
            .catch((err) => this.logger.error(`Couldn't tell the admins about a compendium entry: ${err}`));
    }

    private tellApproved(user: Me, row: CompendiumEntry) {
        if (row.byUserId !== user.id) this.notify.fire('compendium', [row.byUserId], linked(voice.entryApproved(nameOf(row.data)), 'See it', `${config.PUBLIC_URL}/compendium/${row.kind}/${row.slug}`));
    }
}
