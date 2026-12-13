import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { CrewsService } from '../crews/crews.service';
import type { MembersService } from '../discord/members.service';
import { FilesService } from '../files/files.service';
import type { LibraryService } from '../library/library.service';
import { cleanFields, FILE_TYPES, MAIN_NODE, MAX_FILES, type NewFile } from '../shared/files';
import { autoRecords, gigRecord, gigReport, RECORD_KEYS, type RecordedGig, recordsFolder, saveRecords } from '../shared/gig-records';
import { shownText } from '../shared/mentions';
import type { CrewView, GigView, Me } from '../shared/schemas';
import { GigRecordsService } from './gig-records.service';
import type { GigsService } from './gigs.service';

const person = (id: string, isAdmin = false): Me => ({ id, name: `Player ${id}`, avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false });
const [a, b, outsider, admin] = [person('a'), person('b'), person('z'), person('admin', true)];
const main = { netId: null, nodeId: MAIN_NODE };

describe('gig records', () => {
    let files: FilesService;
    let records: GigRecordsService;
    let crewId: string;
    let crewMembers: string[];
    let nix: { id: string };
    let rook: { id: string };
    let gigId: string;

    const note = (name = 'note'): NewFile => ({ type: 'memo', name, fields: { text: 'hello' }, imageId: null });
    const view = (patch: Partial<RecordedGig> = {}): GigView =>
        ({
            id: gigId,
            ref: 'abc-the-heist',
            name: 'The Heist',
            type: 'Theft',
            location: 'Konpeki Plaza',
            fixerName: 'Dex',
            fixerRunnerId: null,
            primaryObjective: ['Get the chip.', 'Get out.'],
            objectives: [
                { text: 'No alarms', bonus: null, each: false, hidden: false, secret: false },
                { text: 'Something nobody found', bonus: null, each: false, hidden: true, secret: true },
            ],
            sessionAt: new Date('2026-11-06T09:00:00Z').getTime(),
            summary: 'It went wrong.',
            crewRewards: { eb: 2000, ip: 60, text: null, hqIp: null },
            splitPay: false,
            slots: [{ runner: { id: nix.id, handle: 'Nix', role: 'Netrunner' } }, { runner: { id: rook.id, handle: 'Rook', role: 'Solo' } }, { runner: null }],
            ...patch,
        }) as unknown as GigView;
    const names = async (runnerId: string) => (await prisma.storedFile.findMany({ where: { runnerId }, orderBy: { createdAt: 'asc' } })).map((f) => f.name).sort();
    const save = (user: Me, runnerId: string, list = [note()], to: object | null = { owner: { kind: 'runners', id: runnerId }, place: main, folder: 'The Heist' }) =>
        records.save(user, gigId, saveRecords.parse({ runnerId, to, files: list }));
    const row = (id: string) => prisma.runner.findUniqueOrThrow({ where: { id } });

    beforeEach(async () => {
        await emptyDb();
        const runner = (handle: string, ownerId: string) => prisma.runner.create({ data: { handle, slug: handle.toLowerCase(), role: 'Solo', ownerId } });
        [nix, rook] = [await runner('Nix', 'a'), await runner('Rook', 'b')];
        crewId = (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss', 'Runner'] } })).id;
        crewMembers = ['a', 'b'];
        const crews = {
            get: async () => ({ id: crewId, name: 'Moxes', slug: 'moxes', ranks: ['Boss', 'Runner'], inventoryRank: null, members: crewMembers.map((ownerId) => ({ ownerId, rank: 'Runner', role: 'Solo', extraRoles: [] })) }) as unknown as CrewView,
        } as unknown as CrewsService;
        const library = { exists: async () => true, refreshUsage: async () => {} } as unknown as LibraryService;
        files = new FilesService(prisma, crews, library);
        const gig = await prisma.gig.create({ data: { name: 'The Heist', fixerName: 'Dex', location: 'Konpeki Plaza', brief: 'b', pay: 1, createdBy: 'x', status: 'completed' } });
        gigId = gig.id;
        for (const [i, r] of [nix, rook].entries()) await prisma.gigSlot.create({ data: { gigId, runnerId: r.id, userId: i ? 'b' : 'a', position: i } });
        const gigs = { row: (id: string) => prisma.gig.findUniqueOrThrow({ where: { id } }) } as unknown as GigsService;
        records = new GigRecordsService(prisma, gigs, files, { member: (id: string) => ({ id, name: `Player ${id}`, avatar: null }) } as unknown as MembersService);
    });
    after(() => prisma.$disconnect());

    it('writes a report of what the board knows, and no more', () => {
        const report = gigReport(view());
        const text = shownText(report.fields.text);
        for (const said of ['Gig: @The Heist', 'Fixer: Dex', 'When: 06 NOV 2077', '- @Nix, Netrunner', '- Get the chip.', '- No alarms', 'It went wrong.', 'Paid: 2,000eb each']) assert.ok(text.includes(said), said);
        assert.ok(!text.includes('nobody found'));
        // A gig with next to nothing filled in
        const bare = gigReport(view({ type: null, location: '', fixerName: '', primaryObjective: [], objectives: [], sessionAt: null, summary: null, crewRewards: null, slots: [] }));
        assert.equal(shownText(bare.fields.text), 'Gig: @The Heist');
    });

    it('starts every kind off with only fields it has, within their limits', () => {
        const long = view({ name: 'N'.repeat(100), location: 'L'.repeat(300), primaryObjective: Array.from({ length: 30 }, () => 'o'.repeat(500)) });
        for (const gig of [view(), long]) {
            for (const file of [gigReport(gig), ...RECORD_KEYS.map((k) => gigRecord(k, gig, { id: nix.id, handle: 'Nix' }, 'Kiroshi optics'))]) {
                const kept = cleanFields(file.type, file.fields);
                assert.deepEqual(Object.keys(kept).sort(), Object.keys(file.fields).sort(), file.name);
                assert.ok(file.type in FILE_TYPES);
            }
        }
        assert.ok(gigRecord('video', view(), { id: nix.id, handle: 'Nix' }, 'Kiroshi optics').fields.source === "Nix's Kiroshi optics");
        assert.ok(gigRecord('video', view(), { id: nix.id, handle: 'Nix' }).fields.text.includes('With Rook.'));
        assert.equal(recordsFolder({ name: 'N'.repeat(100) }).length, 60);
    });

    it("saves a runner's in a folder, adds to it, and can start again once it's deleted", async () => {
        const saved = await save(a, nix.id, [note('one'), note('two')]);
        assert.deepEqual([saved.kind, saved.slug, saved.folder], ['runners', 'nix', 'The Heist']);
        assert.deepEqual(await names(nix.id), ['The Heist', 'one', 'two']);
        await assert.rejects(save(a, nix.id), /saved already/);
        await save(a, nix.id, [note('three')], null);
        assert.equal(await prisma.storedFile.count({ where: { folderId: saved.folderId } }), 3);

        await files.remove(a, { kind: 'runners', id: nix.id }, saved.folderId);
        assert.equal((await records.list(a, gigId))[0].saved, null);
        await assert.rejects(save(a, nix.id, [note()], null), /folder is gone/);
        await save(a, nix.id);
    });

    it("is for the player of a runner who went, or an admin, on a finished gig", async () => {
        assert.deepEqual((await records.list(a, gigId)).map((r) => r.runner.handle), ['Nix']);
        assert.deepEqual((await records.list(outsider, gigId)).length, 0);
        assert.deepEqual((await records.list(admin, gigId)).map((r) => r.runner.handle), ['Nix', 'Rook']);
        await assert.rejects(save(b, nix.id), /Only Nix's player/);
        // Nor into someone else's files
        await assert.rejects(save(a, nix.id, [note()], { owner: { kind: 'runners', id: rook.id }, place: main, folder: 'x' }), /Only Rook's player/);
        await save(admin, rook.id);
        await prisma.gig.update({ where: { id: gigId }, data: { status: 'closed' } });
        await assert.rejects(save(a, nix.id), /isn't finished/);
        assert.deepEqual(await records.list(a, gigId), []);
    });

    it('writes all of them or none', async () => {
        await prisma.storedFile.createMany({ data: Array.from({ length: MAX_FILES - 2 }, (_, i) => ({ runnerId: nix.id, nodeId: MAIN_NODE, type: 'memo', name: `f${i}`, byUserId: 'a', byName: 'a' })) });
        await assert.rejects(save(a, nix.id, [note(), note()]), /can't keep more/);
        assert.equal(await prisma.storedFile.count({ where: { runnerId: nix.id } }), MAX_FILES - 2);
        assert.equal(await prisma.gigRecord.count(), 0);
    });

    it('can be saved again by someone who lost sight of where they were', async () => {
        await save(a, nix.id, [note()], { owner: { kind: 'crews', id: crewId }, place: { netId: null, nodeId: (await files.addStorage(a, { kind: 'crews', id: crewId }, { kind: 'shard', name: 'Jobs' })).nodeId }, folder: 'The Heist' });
        crewMembers = ['b'];
        assert.equal((await records.list(a, gigId))[0].saved, null);
        assert.equal((await save(a, nix.id)).kind, 'runners');
    });

    describe('by themselves', () => {
        const auto = (patch: object = {}) => autoRecords.parse({ on: true, kinds: [], to: null, ...patch });

        it('saves the report, and what the runner always records, as their player', async () => {
            await records.setAuto(a, nix.id, auto({ kinds: [{ key: 'audio', how: '' }, { key: 'video', how: 'Kiroshi optics' }] }));
            const said = await records.saveThemselves(view(), [await row(nix.id), await row(rook.id)]);
            assert.deepEqual([...said.keys()], [nix.id]);
            assert.match(said.get(nix.id)!.text, /^Gig report\.dossier, Video\.cam, Audio\.echo, in Nix's files\.$/);
            assert.match(said.get(nix.id)!.path!, /^\/runners\/nix\/files\?at=/);
            assert.deepEqual(await names(nix.id), ['Audio', 'Gig report', 'The Heist', 'Video']);
            assert.deepEqual(await names(rook.id), []);
            assert.equal((await prisma.storedFile.findFirstOrThrow({ where: { name: 'Video' } })).byName, 'Player a');
            assert.ok((await records.list(a, gigId))[0].saved);
        });

        it("goes to their own storage when where they picked is gone or the crew's isn't theirs any more, and says so", async () => {
            const { nodeId } = await files.addStorage(a, { kind: 'runners', id: nix.id }, { kind: 'shard', name: 'Jobs' });
            assert.equal((await records.setAuto(a, nix.id, auto({ to: { owner: { kind: 'runners', id: nix.id }, place: { netId: null, nodeId } } }))).where, 'Nix: Jobs');
            await files.removeStorage(a, { kind: 'runners', id: nix.id }, nodeId);
            assert.equal((await records.auto(a, nix.id)).where, null);
            const shard = await files.addStorage(b, { kind: 'crews', id: crewId }, { kind: 'shard', name: 'Loot' });
            await records.setAuto(b, rook.id, auto({ to: { owner: { kind: 'crews', id: crewId }, place: { netId: null, nodeId: shard.nodeId } } }));
            crewMembers = ['a'];
            const said = await records.saveThemselves(view(), [await row(nix.id), await row(rook.id)]);
            for (const r of [nix, rook]) {
                assert.match(said.get(r.id)!.text, /Not where you picked: /);
                assert.deepEqual(await names(r.id), ['Gig report', 'The Heist']);
            }
        });

        it("says when there's no room, and still does everyone else's", async () => {
            await prisma.storedFile.createMany({ data: Array.from({ length: MAX_FILES }, (_, i) => ({ runnerId: nix.id, nodeId: MAIN_NODE, type: 'memo', name: `f${i}`, byUserId: 'a', byName: 'a' })) });
            for (const [u, r] of [[a, nix], [b, rook]] as const) await records.setAuto(u, r.id, auto());
            const said = await records.saveThemselves(view(), [await row(nix.id), await row(rook.id)]);
            assert.match(said.get(nix.id)!.text, /^Not saved: Nix can't keep more/);
            assert.equal(said.get(nix.id)!.path, null);
            assert.ok(said.get(rook.id)!.path);
        });

        it("is the runner's player's to set, somewhere they can keep things", async () => {
            await assert.rejects(records.setAuto(b, nix.id, auto()), /Only Nix's player/);
            await assert.rejects(records.setAuto(a, nix.id, auto({ to: { owner: { kind: 'runners', id: rook.id }, place: main } })), /can't keep files there/);
            // An admin can see Rook's files, but Nix's player can't
            await assert.rejects(records.setAuto(admin, nix.id, auto({ to: { owner: { kind: 'runners', id: rook.id }, place: main } })), /can't keep files there/);
            assert.ok(!autoRecords.safeParse({ on: true, kinds: [{ key: 'video' }, { key: 'video' }], to: null }).success);
        });
    });
});
