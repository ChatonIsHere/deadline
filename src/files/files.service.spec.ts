import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { LibraryService } from '../library/library.service';
import type { ChatsService } from '../chats/chats.service';
import { allFilesQuery, type FileOwner } from '../shared/files';
import { blankDesign, type NetDesign } from '../shared/net';
import type { CrewView, Me } from '../shared/schemas';
import type { CrewsService } from '../crews/crews.service';
import { AllFilesService } from './all-files.service';
import { FilesService } from './files.service';

const person = (id: string): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false });
const [founder, member, other, outsider] = ['a', 'b', 'c', 'd'].map(person);

const withFiles = (vehicle: boolean, ...ids: string[]): NetDesign => {
    const design = blankDesign(vehicle);
    ids.forEach((id, i) => design.branches[0].floors[i].items.push({ id, kind: 'file', name: id, dv: 6 }));
    return design;
};

describe('FilesService', () => {
    let files: FilesService;
    let crewId: string;
    let crew: FileOwner;
    const told: string[] = [];
    let netId: string;
    let drive: { netId: string; nodeId: string };
    const refreshed: (string | null | undefined)[] = [];

    beforeEach(async () => {
        await emptyDb();
        refreshed.length = 0;
        crewId = (await prisma.crew.create({ data: { name: 'Moxes', slug: 'moxes', ownerId: 'a', ranks: ['Boss', 'Runner'] } })).id;
        const at = (ownerId: string, rank: string) => ({ ownerId, rank, role: 'Solo', extraRoles: [] as string[] });
        crew = { kind: 'crews', id: crewId };
        told.length = 0;
        const view = { id: crewId, name: 'Moxes', slug: 'moxes', ranks: ['Boss', 'Runner'], inventoryRank: null, members: [at('a', 'Boss'), at('b', 'Runner'), at('c', 'Runner')] } as unknown as CrewView;
        const library = { exists: async () => true, refreshUsage: async (ids: string[]) => void refreshed.push(...ids) } as unknown as LibraryService;
        const chats = {
            announce: async (id: string, n: { title: string }) => void told.push(`${id === crewId ? 'crew' : id}: ${n.title}`),
            system: async (id: string, _: string, __: unknown, n: { title: string }) => void told.push(`${id}: ${n.title}`),
            fileSent: async () => ({ file: { id: crewId, type: 'memo', name: 'tip', fields: { text: 'psst' }, imageId: null }, from: 'Dex' }),
        } as unknown as ChatsService;
        files = new FilesService(prisma, { get: async () => view } as unknown as CrewsService, library, chats);
        netId = (await prisma.netArchitecture.create({ data: { crewId, kind: 'hq', design: withFiles(false, 'one', 'two'), settings: {} } })).id;
        drive = { netId, nodeId: 'one' };
    });
    after(() => prisma.$disconnect());

    const memo = (user: Me, place: { folderId: string } | typeof drive, name = 'note') => files.addFile(user, crew, { place, type: 'memo', name, fields: { text: 'hello' }, imageId: null });

    it("has an Inbox and a drive for each File node, the HQ's and the vehicles'", async () => {
        const vehicle = await prisma.crewVehicle.create({ data: { crewId, name: 'Thorton', nickname: 'Betsy' } });
        await prisma.netArchitecture.create({ data: { crewId, kind: 'vehicle', vehicleId: vehicle.id, forVehicle: true, design: withFiles(true, 'van'), settings: {} } });
        assert.deepEqual((await files.list(member, crew)).drives.map((d) => [d.name, d.group, d.floor]), [['Inbox', null, null], ['one', 'HQ', 1], ['two', 'HQ', 2], ['van', 'Betsy', 1]]);
        await assert.rejects(files.list(outsider, crew), /Only the crew/);
    });

    it("puts a crew's Inbox on its first drive that can hold it, or the one its NET designers pick, and nowhere without one", async () => {
        const at = async () => (await files.list(member, crew)).drives.filter((d) => d.primary).map((d) => d.name);
        const { nodeId } = await files.addStorage(member, crew, { kind: 'shard', name: 'Loot' });
        assert.deepEqual(await at(), ['one']);
        assert.deepEqual([(await files.list(member, crew)).canSetPrimary, (await files.list(founder, crew)).canSetPrimary], [false, true]);
        await assert.rejects(files.setPrimary(member, crew, { netId, nodeId: 'two' }), /Only/);
        await assert.rejects(files.setPrimary(founder, crew, { netId: null, nodeId }), /can't be a shard/);
        await assert.rejects(files.setPrimary(founder, crew, { netId: null, nodeId: 'inbox' }), /can't be/);
        await files.setPrimary(founder, crew, { netId, nodeId: 'two' });
        assert.deepEqual(await at(), ['two']);
        // The one picked is gone: back to the first
        await prisma.netArchitecture.update({ where: { id: netId }, data: { design: withFiles(false, 'one') } });
        assert.deepEqual(await at(), ['one']);

        // With only a shard there's no Inbox: what's sent waits unsorted, and is in it once there is
        await prisma.netArchitecture.update({ where: { id: netId }, data: { design: withFiles(false) } });
        const viper = await runner('Viper', 'b');
        const note = await files.addFile(member, viper, { place: main, type: 'memo', name: 'tip', fields: {}, imageId: null });
        await files.send(member, viper, note.id, crew);
        const sent = async () => (await files.list(member, crew)).files[0].drive?.nodeId ?? null;
        assert.deepEqual([(await files.list(member, crew)).drives.map((d) => d.name), await sent()], [['Loot'], null]);
        await prisma.netArchitecture.update({ where: { id: netId }, data: { design: withFiles(false, 'one') } });
        assert.equal(await sent(), 'inbox');
    });

    it("gives a vehicle with a Communications Center its onboard Agent, which goes with the upgrade", async () => {
        const vehicle = await prisma.crewVehicle.create({ data: { crewId, name: 'Thorton', nickname: 'Betsy', upgrades: ['Heavy Chassis', 'Communications Center (Scrambled)'] } });
        const agent = { netId: null, nodeId: vehicle.id };
        const agents = async () => (await files.list(member, crew)).drives.filter((d) => d.storage).map((d) => [d.name, d.group, d.storage!.kind, d.storage!.canEdit]);
        assert.deepEqual(await agents(), [['Onboard Agent', 'Betsy', 'agent', false]]);
        const note = await files.addFile(member, crew, { place: agent, type: 'memo', name: 'route', fields: {}, imageId: null });
        await assert.rejects(files.saveStorage(founder, crew, vehicle.id, { kind: 'shard', name: 'x' }), /isn't here/);
        await assert.rejects(files.removeStorage(founder, crew, vehicle.id), /isn't here/);
        await files.setPrimary(founder, crew, agent);
        await prisma.crewVehicle.update({ where: { id: vehicle.id }, data: { upgrades: [] } });
        assert.deepEqual(await agents(), []);
        assert.equal((await files.get(member, crew, note.id)).drive, null);
    });

    it('keeps the thing itself or a description of it, never both', async () => {
        const image = await prisma.image.create({ data: { inLibrary: false, kind: 'art' } });
        const still = await files.addFile(member, crew, { place: drive, type: 'image', name: 'still', fields: { text: 'a caption' }, imageId: image.id });
        assert.deepEqual([still.fields, still.imageId], [{ text: 'a caption' }, image.id]);
        await files.save(member, crew, still.id, { name: 'still', fields: { text: 'a caption', description: 'a handshake' }, imageId: image.id, updatedAt: still.updatedAt });
        const now = await files.get(member, crew, still.id);
        assert.deepEqual([now.fields, now.imageId], [{ description: 'a handshake' }, null]);
    });

    it('keeps files in folders, which anyone in the crew adds to', async () => {
        const folder = await files.addFolder(founder, crew, { place: drive, name: 'Arasaka' });
        const sub = await files.addFolder(member, crew, { place: { folderId: folder.id }, name: 'Payroll' });
        const note = await memo(member, { folderId: sub.id });
        assert.equal((await files.get(other, crew, note.id)).fields.text, 'hello');
        const list = await files.list(member, crew);
        assert.deepEqual(list.files.map((f) => [f.name, f.folderId, !!f.drive, f.canEdit]), [['Arasaka', null, true, false], ['Payroll', folder.id, false, true], ['note', sub.id, false, true]]);
        await assert.rejects(memo(member, { netId, nodeId: 'nope' }), /isn't in the architecture/);
        await assert.rejects(memo(member, { folderId: note.id }), /folder is gone/);
        await assert.rejects(memo(outsider, drive), /Only the crew/);
    });

    it('lets whoever added it, and the founders, change it; from the version they saw', async () => {
        const note = await memo(member, drive);
        const edit = { name: 'plan', fields: { text: 'new', junk: 'x' }, imageId: null, updatedAt: note.updatedAt };
        await assert.rejects(files.save(other, crew, note.id, edit), /Only whoever added it/);
        await files.save(member, crew, note.id, edit);
        const now = await files.get(member, crew, note.id);
        assert.deepEqual([now.name, now.fields], ['plan', { text: 'new' }]);
        await assert.rejects(files.save(founder, crew, note.id, edit), /Someone else changed/);
        await files.save(founder, crew, note.id, { ...edit, name: 'final', updatedAt: now.updatedAt });
    });

    it("moves folders with what's in them, never inside themselves or too deep", async () => {
        const top = await files.addFolder(founder, crew, { place: drive, name: 'top' });
        const low = await files.addFolder(founder, crew, { place: { folderId: top.id }, name: 'low' });
        await assert.rejects(files.move(founder, crew, top.id, { folderId: low.id }), /inside itself/);
        await assert.rejects(files.move(founder, crew, top.id, { folderId: top.id }), /inside itself/);
        const moved = await files.move(founder, crew, top.id, { netId, nodeId: 'two' });
        assert.deepEqual([moved.drive?.nodeId, moved.updatedAt], ['two', top.updatedAt]);
        let deep = low.id;
        for (let i = 3; i <= 8; i++) deep = (await files.addFolder(founder, crew, { place: { folderId: deep }, name: `${i}` })).id;
        await assert.rejects(files.addFolder(founder, crew, { place: { folderId: deep }, name: '9' }), /8 deep/);
        const pair = await files.addFolder(founder, crew, { place: drive, name: 'pair' });
        await assert.rejects(files.move(founder, crew, pair.id, { folderId: deep }), /8 deep/);
    });

    it("deletes a folder with everything in it, but not someone else's files unless you run the NET", async () => {
        const folder = await files.addFolder(member, crew, { place: drive, name: 'mine' });
        const image = await prisma.image.create({ data: { inLibrary: false, kind: 'art' } });
        await files.addFile(other, crew, { place: { folderId: folder.id }, type: 'image', name: 'still', fields: {}, imageId: image.id });
        await assert.rejects(files.remove(member, crew, folder.id), /Someone else's files/);
        refreshed.length = 0;
        await files.remove(founder, crew, folder.id);
        assert.equal(await prisma.storedFile.count(), 0);
        assert.ok(refreshed.includes(image.id));
    });

    it('leaves what was on a File node loose when the node or the architecture goes, to move elsewhere', async () => {
        const note = await memo(member, drive);
        await prisma.netArchitecture.update({ where: { id: netId }, data: { design: withFiles(false, 'two') } });
        const seen = async () => (await files.list(member, crew)).files[0];
        assert.deepEqual([(await seen()).drive, (await seen()).folderId], [null, null]);
        await files.move(member, crew, note.id, { netId, nodeId: 'two' });
        assert.equal((await seen()).drive?.nodeId, 'two');
        await prisma.netArchitecture.delete({ where: { id: netId } });
        assert.equal((await seen()).drive, null);
        assert.equal((await files.get(member, crew, note.id)).fields.text, 'hello');
    });

    const runner = async (handle: string, ownerId: string | null, status: 'active' | 'dead' = 'active'): Promise<FileOwner> => ({ kind: 'runners', id: (await prisma.runner.create({ data: { handle, slug: handle.toLowerCase(), ownerId, role: 'Solo', status } })).id });

    it("keeps a runner's on their storages and their player's own architectures, for that player alone", async () => {
        const viper = await runner('Viper', 'b');
        await prisma.netArchitecture.create({ data: { ownerId: 'b', kind: 'personal', name: 'Den', design: withFiles(false, 'stash'), settings: {} } });
        await prisma.netArchitecture.create({ data: { ownerId: 'c', kind: 'personal', name: 'Not theirs', design: withFiles(false, 'x'), settings: {} } });
        const { drives } = await files.list(member, viper);
        assert.deepEqual(drives.map((d) => [d.name, d.group]), [['Inbox', null], ['Holophone', null], ['stash', 'Den']]);
        await files.addFile(member, viper, { place: { netId: null, nodeId: 'agent' }, type: 'memo', name: 'mine', fields: {}, imageId: null });
        await assert.rejects(files.list(other, viper), /Only Viper's player/);
        await assert.rejects(memo(member, { netId: drive.netId, nodeId: 'agent' }), /isn't in the architecture/);
        // Nobody's crew file opens through a runner's address
        const crews = await memo(member, drive);
        await assert.rejects(files.get(member, viper, crews.id), /isn't here/);
    });

    it('sends copies to the Inbox of a runner or a crew, a folder with everything in it', async () => {
        const viper = await runner('Viper', 'b');
        const sho = await runner('Sho', 'd');
        const top = await files.addFolder(member, viper, { place: { netId: null, nodeId: 'agent' }, name: 'Job' });
        const sub = await files.addFolder(member, viper, { place: { folderId: top.id }, name: 'Pics' });
        await files.addFile(member, viper, { place: { folderId: sub.id }, type: 'memo', name: 'plan', fields: { text: 'go in' }, imageId: null });
        await files.send(member, viper, top.id, sho);
        const got = (await files.list(outsider, sho)).files;
        assert.deepEqual(got.map((f) => [f.name, f.from, f.canEdit, f.drive?.nodeId ?? null]), [['Job', 'Viper', true, 'inbox'], ['Pics', 'Viper', true, null], ['plan', 'Viper', true, null]]);
        assert.equal(got[2].folderId, got[1].id);
        assert.equal((await files.get(outsider, sho, got[2].id)).fields.text, 'go in');
        assert.equal((await files.list(member, viper)).files.length, 3);
        assert.deepEqual(told, ['d: Viper sent Sho a folder']);
        await assert.rejects(files.send(member, viper, top.id, viper), /there already/);
        await assert.rejects(files.send(member, viper, top.id, await runner('Ghost', 'c', 'dead')), /Ghost is dead/);
        await assert.rejects(files.send(other, viper, top.id, sho), /Only Viper's player/);

        // To the crew, from outside it: anyone in the crew can put it away, only the founders change it
        await files.send(outsider, sho, got[2].id, crew);
        assert.equal(told.at(-1), 'crew: Sho sent the crew a file');
        const [sent] = (await files.list(other, crew)).files;
        assert.deepEqual([sent.drive?.nodeId, sent.from, sent.canEdit, sent.canMove], ['inbox', 'Sho', false, true]);
        await files.move(other, crew, sent.id, drive);
        assert.equal((await files.list(other, crew)).files[0].canMove, false);
        await assert.rejects(files.move(founder, crew, sent.id, { netId: null, nodeId: 'inbox' }), /Inbox is for what others send/);
    });

    const main = { netId: null, nodeId: 'agent' };
    const storages = async (user: Me, owner: FileOwner) => (await files.list(user, owner)).drives.flatMap((d) => (d.storage ? [[d.name, d.storage.kind, d.storage.main, d.storage.from]] : []));

    it('lets the primary storage be renamed and be another kind but a shard, and more be added', async () => {
        const viper = await runner('Viper', 'b');
        assert.deepEqual(await storages(member, viper), [['Holophone', 'holophone', true, null]]);
        const note = await files.addFile(member, viper, { place: main, type: 'memo', name: 'mine', fields: {}, imageId: null });
        await files.saveStorage(member, viper, 'agent', { kind: 'internal_agent', name: 'In my head' });
        await files.saveStorage(member, viper, 'agent', { kind: 'agent', name: 'Burner' });
        await assert.rejects(files.saveStorage(member, viper, 'agent', { kind: 'shard', name: 'x' }), /can't be a shard/);
        await assert.rejects(files.setPrimary(member, viper, main), /stays/);
        const { nodeId } = await files.addStorage(member, viper, { kind: 'shard', name: 'Payload' });
        assert.deepEqual(await storages(member, viper), [['Burner', 'agent', true, null], ['Payload', 'shard', false, null]]);
        // What was on it stays on it, and can go to the other
        assert.deepEqual((await files.list(member, viper)).files[0].drive, main);
        await files.move(member, viper, note.id, { netId: null, nodeId });
        await assert.rejects(files.saveStorage(other, viper, 'agent', { kind: 'agent', name: 'x' }), /Only Viper's player/);
        // Nobody else's is found through them
        await assert.rejects(files.saveStorage(outsider, await runner('Sho', 'd'), nodeId, { kind: 'agent', name: 'x' }), /isn't here/);
        await files.removeStorage(member, viper, nodeId);
        assert.equal((await files.list(member, viper)).files.length, 0);
        assert.equal((await storages(member, viper)).length, 1);
    });

    it('gives a shard away with everything on it, and nothing but a shard', async () => {
        const viper = await runner('Viper', 'b');
        const sho = await runner('Sho', 'd');
        const { nodeId } = await files.addStorage(member, viper, { kind: 'shard', name: 'Payload' });
        const folder = await files.addFolder(member, viper, { place: { netId: null, nodeId }, name: 'Job' });
        const plan = await files.addFile(member, viper, { place: { folderId: folder.id }, type: 'memo', name: 'plan', fields: { text: 'go in' }, imageId: null });
        await files.addFile(member, viper, { place: main, type: 'memo', name: 'diary', fields: {}, imageId: null });
        await files.give(member, viper, nodeId, sho);
        assert.deepEqual([(await files.list(member, viper)).files.map((f) => f.name), await storages(member, viper)], [['diary'], [['Holophone', 'holophone', true, null]]]);
        assert.deepEqual(await storages(outsider, sho), [['Holophone', 'holophone', true, null], ['Payload', 'shard', false, 'Viper']]);
        const got = await files.get(outsider, sho, plan.id);
        assert.deepEqual([got.fields.text, got.folderId, got.canEdit, got.updatedAt], ['go in', folder.id, true, plan.updatedAt]);
        assert.deepEqual((await files.list(outsider, sho)).files.find((f) => f.name === 'Job')?.drive, { netId: null, nodeId });
        assert.deepEqual(told, ['d: Viper gave Sho a shard']);

        await assert.rejects(files.give(member, viper, nodeId, sho), /isn't here/);
        await assert.rejects(files.give(outsider, sho, nodeId, sho), /there already/);
        const phone = await files.addStorage(member, viper, { kind: 'agent', name: 'Old one' });
        await assert.rejects(files.give(member, viper, phone.nodeId, sho), /Only shards/);

        // To a crew: everyone sees what's on it, and only whoever could take all of it passes it on
        await files.give(outsider, sho, nodeId, crew);
        assert.equal(told.at(-1), 'crew: Sho gave the crew a shard');
        assert.deepEqual(await storages(other, crew), [['Payload', 'shard', false, 'Sho']]);
        await assert.rejects(files.give(other, crew, nodeId, viper), /Only whoever added it/);
        await assert.rejects(files.removeStorage(other, crew, nodeId), /Only whoever added it/);
        await files.give(founder, crew, nodeId, viper);
        assert.equal((await files.get(member, viper, plan.id)).fields.text, 'go in');
    });

    it("lets a crew hold shards, and nothing else, with nobody giving away another's files", async () => {
        await assert.rejects(files.addStorage(member, crew, { kind: 'agent', name: 'x' }), /only holds shards/);
        const { nodeId } = await files.addStorage(member, crew, { kind: 'shard', name: 'Loot' });
        await assert.rejects(files.saveStorage(member, crew, nodeId, { kind: 'holophone', name: 'x' }), /only holds shards/);
        await files.addFile(other, crew, { place: { netId: null, nodeId }, type: 'memo', name: 'hers', fields: {}, imageId: null });
        await assert.rejects(files.give(member, crew, nodeId, await runner('Viper', 'b')), /Someone else's files/);
        await assert.rejects(files.removeStorage(member, crew, nodeId), /Someone else's files/);
        await files.removeStorage(founder, crew, nodeId);
        assert.equal(await prisma.storedFile.count(), 0);
    });

    it('copies files and folders, with everything in them, anywhere among the same files', async () => {
        const folder = await files.addFolder(founder, crew, { place: drive, name: 'Job' });
        await memo(founder, { folderId: folder.id }, 'plan');
        // Anyone who sees it can, and the copy is theirs
        const beside = await files.copy(member, crew, folder.id, drive);
        assert.deepEqual([beside.name, beside.canEdit, beside.drive?.nodeId], ['Job copy', true, 'one']);
        const away = await files.copy(member, crew, folder.id, { netId, nodeId: 'two' });
        assert.deepEqual([away.name, away.drive?.nodeId], ['Job', 'two']);
        // Into itself is fine: it's what was in it before
        await files.copy(founder, crew, folder.id, { folderId: folder.id });
        const list = (await files.list(founder, crew)).files;
        assert.deepEqual([list.filter((f) => f.type === 'folder').length, list.filter((f) => f.name === 'plan').length], [4, 4]);
        const long = await memo(member, drive, 'x'.repeat(60));
        assert.equal((await files.copy(member, crew, long.id, drive)).name, `${'x'.repeat(55)} copy`);
        await assert.rejects(files.copy(member, crew, long.id, { netId: null, nodeId: 'inbox' }), /Inbox is for what others send/);
        let deep = folder.id;
        for (let i = 2; i <= 8; i++) deep = (await files.addFolder(founder, crew, { place: { folderId: deep }, name: `${i}` })).id;
        await assert.rejects(files.copy(founder, crew, beside.id, { folderId: deep }), /8 deep/);
    });

    it('copies everything on a drive onto a new shard, theirs or someone else\'s', async () => {
        const viper = await runner('Viper', 'b');
        const sho = await runner('Sho', 'd');
        const folder = await files.addFolder(member, viper, { place: main, name: 'Job' });
        await files.addFile(member, viper, { place: { folderId: folder.id }, type: 'memo', name: 'plan', fields: { text: 'go in' }, imageId: null });
        await files.addFile(member, viper, { place: main, type: 'memo', name: 'diary', fields: {}, imageId: null });
        const { nodeId } = await files.copyDrive(member, viper, { drive: main, name: 'Backup', to: null });
        assert.deepEqual((await storages(member, viper))[1], ['Backup', 'shard', false, null]);
        assert.equal((await files.list(member, viper)).files.length, 6);
        assert.deepEqual(told, []);

        await files.copyDrive(member, viper, { drive: { netId: null, nodeId }, name: 'For Sho', to: sho });
        assert.deepEqual([(await storages(outsider, sho))[1], (await files.list(outsider, sho)).files.map((f) => f.name)], [['For Sho', 'shard', false, 'Viper'], ['Job', 'diary', 'plan']]);
        assert.equal((await files.list(member, viper)).files.length, 6);
        assert.deepEqual(told, ['d: Viper gave Sho a shard']);
        // A File node too
        await memo(founder, drive, 'loot');
        await files.copyDrive(member, crew, { drive, name: 'one', to: viper });
        assert.deepEqual((await storages(member, viper))[2], ['one', 'shard', false, 'Moxes']);
        await assert.rejects(files.copyDrive(member, viper, { drive: { netId, nodeId: 'one' }, name: 'x', to: null }), /isn't in the architecture/);
    });

    it("gives an NPC files and shards, which only admins see, with everyone else's", async () => {
        const gm = { ...person('gm'), isAdmin: true };
        const all = new AllFilesService(prisma);
        const find = (query: object) => all.files(gm, allFilesQuery.parse(query)).then((r) => r.files.map((f) => [f.name, f.holder.name, f.holder.npc, f.place, f.from]).sort());
        const viper = await runner('Viper', 'b');
        const regina = await runner('Regina', null);
        const { nodeId } = await files.addStorage(member, viper, { kind: 'shard', name: 'Payload' });
        const job = await files.addFolder(member, viper, { place: { netId: null, nodeId }, name: 'Job' });
        await files.addFile(member, viper, { place: { folderId: job.id }, type: 'memo', name: 'plan', fields: {}, imageId: null });
        const tip = await files.addFile(member, viper, { place: main, type: 'ledger', name: 'books', fields: {}, imageId: null });
        await memo(member, drive, 'crew note');
        await files.send(member, viper, tip.id, regina);
        await files.give(member, viper, nodeId, regina);

        assert.deepEqual(told, []);
        await assert.rejects(files.list(member, regina), /Only Regina's player/);
        assert.deepEqual((await files.list(gm, regina)).drives.map((d) => d.name), ['Inbox', 'Holophone', 'Payload']);

        const hers = [['books', 'Regina', true, 'Inbox', 'Viper'], ['plan', 'Regina', true, 'Payload / Job', null]];
        assert.deepEqual(await find({ held: 'npcs' }), hers);
        assert.deepEqual(await find({ who: `runners:${regina.id}` }), hers);
        assert.deepEqual(await find({ held: 'runners' }), [['books', 'Viper', false, 'Holophone', null]]);
        assert.deepEqual(await find({ held: 'crews' }), [['crew note', 'Moxes', false, 'one', null]]);
        assert.equal((await find({})).length, 4);
        assert.deepEqual((await find({ type: 'ledger', q: 'VIPER' })).length, 1);
        const { shards } = await all.shards(gm, allFilesQuery.parse({ held: 'npcs' }));
        assert.deepEqual(shards.map((s) => [s.name, s.holder.name, s.from, s.files]), [['Payload', 'Regina', 'Viper', 1]]);
        await assert.rejects(all.files(member, allFilesQuery.parse({})), /Admins only/);
        assert.equal(allFilesQuery.safeParse({ who: 'runners:x' }).success, false);
    });

    it('copies the Inbox with the primary storage, as a folder', async () => {
        const viper = await runner('Viper', 'b');
        const note = await memo(member, drive, 'tip');
        await files.send(member, crew, note.id, viper);
        const { nodeId } = await files.copyDrive(member, viper, { drive: main, name: 'Backup', to: null });
        const { files: all } = await files.list(member, viper);
        const inbox = all.find((f) => f.type === 'folder')!;
        assert.deepEqual([inbox.name, inbox.drive?.nodeId, all.filter((f) => f.folderId === inbox.id).map((f) => f.name)], ['Inbox', nodeId, ['tip']]);
    });

    it('keeps a copy of a file sent with a message', async () => {
        const viper = await runner('Viper', 'b');
        const kept = await files.keep(member, viper, { chatFileId: crewId, place: { netId: null, nodeId: 'agent' } });
        assert.deepEqual([kept.name, kept.fields, kept.from, kept.drive?.nodeId], ['tip', { text: 'psst' }, 'Dex', 'agent']);
        assert.equal((await files.keep(member, crew, { chatFileId: crewId, place: drive })).drive?.nodeId, 'one');
        await assert.rejects(files.keep(outsider, crew, { chatFileId: crewId, place: null }), /Only the crew/);
    });
});
