import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { NotifyService } from '../discord/notify.service';
import { CleanupService } from '../library/cleanup.service';
import { LibraryService } from '../library/library.service';
import type { StorageService } from '../storage/storage.service';
import { ALL_ENTRIES, compendiumUrl, KIND_BY_ID, priceText } from '../shared/compendium';
import { entryFields, HOMEBREW_KINDS, homebrewEntry, homebrewInput, type HomebrewInput, type HomebrewKind, homebrewSlug, MAX_WAITING, readEntry } from '../shared/compendium/homebrew';
import { compendiumPinInput, type Me } from '../shared/schemas';
import { HomebrewService } from './homebrew.service';

const person = (id: string, isAdmin = false) => ({ id, name: id.toUpperCase(), avatar: null, isOwner: false, isAdmin, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false }) as Me;
const a = person('a');
const b = person('b');
const admin = person('admin', true);

const GUN = { name: 'Silent Judge', category: 'Heavy Pistol', dmg: '3d6', rof: '2', mag: '8', hands: '1', skill: 'Handgun', concealable: true, cost: '500', tags: 'Smart, Quiet', text: 'Makes **no** sound.' };
const gun = (patch: object = {}, more: Partial<HomebrewInput> = {}) => homebrewInput.parse({ kind: 'weapons', data: { ...GUN, ...patch }, imageId: null, ...more });

describe('homebrew entries', () => {
    it('keeps what a kind asks for, tidied, and drops the rest', () => {
        const { data, errors } = readEntry('weapons', { ...GUN, name: '  Silent \n Judge ', tags: ['Smart', 'Smart', ' '], id: 'x', kind: 'npcs', sources: [] });
        assert.deepEqual(errors, {});
        assert.deepEqual(data, { name: 'Silent Judge', category: 'Heavy Pistol', dmg: '3d6', skill: 'Handgun', rof: 2, mag: 8, hands: '1', concealable: true, cost: 500, tags: ['Smart'], text: 'Makes **no** sound.' });
    });

    it('says what is wrong by field', () => {
        const { errors } = readEntry('weapons', { ...GUN, name: ' ', rof: '1.5', mag: '-1', hands: '3', cost: '999999999999', dmg: 'x'.repeat(41), tags: 'x'.repeat(31) });
        assert.deepEqual(Object.keys(errors).sort(), ['cost', 'dmg', 'hands', 'mag', 'name', 'rof', 'tags']);
        assert.equal(errors.name, 'Fill this in.');
        assert.ok(!homebrewInput.safeParse({ kind: 'weapons', data: {}, imageId: null }).success);
        // Only the tables of things
        assert.ok(!homebrewInput.safeParse({ kind: 'npcs', data: GUN, imageId: null }).success);
    });

    it('asks for every column its table shows', () => {
        for (const kind of HOMEBREW_KINDS) {
            const full = Object.fromEntries(entryFields(kind).map((f) => [f.key, f.type === 'number' ? 1 : f.type === 'choice' ? f.options![0] : f.type === 'yes' ? true : f.type === 'list' ? ['One', 'Two'] : 'Text']));
            const { data, errors } = readEntry(kind, full);
            assert.deepEqual(errors, {}, kind);
            const entry = homebrewEntry({ kind, slug: 'hb-x', data });
            for (const c of KIND_BY_ID[kind].columns) assert.ok(c.value(entry) !== undefined, `${kind}: ${c.label}`);
            assert.equal(priceText(entry), '1eb Text');
        }
    });

    it("takes what the books' own entries say, to start one from", () => {
        // A few printed as they are don't fit the form (no SP printed, say), and are for the player to fill in
        const wrong = ALL_ENTRIES.filter((e) => (HOMEBREW_KINDS as readonly string[]).includes(e.kind) && Object.keys(readEntry(e.kind as HomebrewKind, { ...e, hands: 'hands' in e ? String(e.hands) : undefined }).errors).length > 0);
        const all = ALL_ENTRIES.filter((e) => (HOMEBREW_KINDS as readonly string[]).includes(e.kind));
        assert.ok(wrong.length < all.length * 0.03, `${wrong.length} of ${all.length}: ${wrong.slice(0, 10).map((e) => `${e.kind}/${e.id} ${JSON.stringify(readEntry(e.kind as HomebrewKind, { ...e }).errors)}`)}`);
    });

    it("gives each a link that can be pinned and that no book's entry has", () => {
        for (const name of ['Silent Judge', '__x__', 'Ünïcode "gun"', '???', 'x'.repeat(80)]) assert.ok(compendiumPinInput.safeParse(`weapons/${homebrewSlug(name)}-2`).success, name);
        assert.equal(homebrewSlug('???'), 'hb-entry');
        assert.deepEqual(ALL_ENTRIES.filter((e) => e.id.startsWith('hb-')), []);
        assert.equal(compendiumUrl('weapons', homebrewSlug('Silent Judge')), '/compendium/weapons/hb-silent-judge');
    });
});

describe('HomebrewService', () => {
    let homebrew: HomebrewService;
    let library: LibraryService;
    let sent: { kind: string; to: string[]; text: string }[] = [];
    const picture = async () => (await prisma.image.create({ data: { inLibrary: false, kind: 'art', createdBy: 'a', unusedSince: new Date() } })).id;
    const unused = async (id: string) => !!(await prisma.image.findUniqueOrThrow({ where: { id } })).unusedSince;
    const names = async (user: Me) => (await homebrew.list(user)).live.map((e) => e.data.name);

    beforeEach(async () => {
        await emptyDb();
        sent = [];
        const heard = (kind: string, to: string[], message: { embeds: { data: { description?: string } }[] }) => sent.push({ kind, to, text: JSON.stringify(message) });
        const notify = { fire: heard, toAdmins: async (kind: string, message: never) => void heard(kind, ['admins'], message) } as unknown as NotifyService;
        library = new LibraryService(prisma, {} as StorageService);
        homebrew = new HomebrewService(prisma, library, notify);
    });
    after(() => prisma.$disconnect());

    it("waits for an admin, seen only by its player and admins, then it's everyone's", async () => {
        const made = await homebrew.create(a, gun());
        assert.equal(made.state, 'waiting');
        assert.equal(made.live, null);
        assert.equal(made.slug, 'hb-silent-judge');
        assert.deepEqual(sent.map((s) => [s.kind, s.to]), [['approvals', ['admins']]]);
        assert.equal((await homebrew.list(a)).mine.length, 1);
        assert.deepEqual(await homebrew.list(b), { live: [], mine: [], waiting: [] });
        assert.equal((await homebrew.list(admin)).waiting[0].by, 'A');

        await assert.rejects(homebrew.approve(a, made.id, made.version), /Only admins/);
        await homebrew.approve(admin, made.id, made.version);
        assert.deepEqual(await names(b), ['Silent Judge']);
        assert.deepEqual((await homebrew.list(admin)).waiting, []);
        assert.deepEqual(sent.slice(1).map((s) => [s.kind, s.to]), [['compendium', ['a']]]);
        await assert.rejects(homebrew.approve(admin, made.id, made.version + 1), /Nothing of it is waiting/);
    });

    it("puts admins' own straight in, with nobody told", async () => {
        assert.equal((await homebrew.create(admin, gun())).state, 'live');
        assert.deepEqual(await names(b), ['Silent Judge']);
        assert.deepEqual(sent, []);
    });

    it('keeps what is live up while a change to it waits', async () => {
        const made = await homebrew.create(a, gun());
        const live = await homebrew.approve(admin, made.id, made.version);
        const changed = await homebrew.update(a, made.id, gun({ name: 'Loud Judge', dmg: '4d6' }));
        assert.equal(changed.state, 'waiting');
        assert.equal(changed.slug, live.slug);
        assert.deepEqual(await names(b), ['Silent Judge']);
        // Taken back: as it was
        await homebrew.withdraw(a, made.id);
        assert.equal((await homebrew.list(a)).mine[0].state, 'live');
        const again = await homebrew.update(a, made.id, gun({ dmg: '4d6' }));
        await homebrew.approve(admin, made.id, again.version);
        assert.equal((await homebrew.list(b)).live[0].data.dmg, '4d6');
    });

    it('turns one down with the reason, kept to fix and send again', async () => {
        const made = await homebrew.create(a, gun());
        const refused = await homebrew.refuse(admin, made.id, made.version, 'Too strong.');
        assert.equal(refused.state, 'refused');
        assert.ok(sent.at(-1)!.text.includes('Too strong.'));
        assert.deepEqual((await homebrew.list(admin)).waiting, []);
        const [mine] = (await homebrew.list(a)).mine;
        assert.equal(mine.reason, 'Too strong.');
        assert.equal(mine.sent!.data.name, 'Silent Judge');
        const again = await homebrew.update(a, made.id, gun({ dmg: '2d6' }));
        assert.deepEqual([again.state, again.reason], ['waiting', null]);
        assert.equal(sent.filter((s) => s.kind === 'approvals').length, 2);
        // Another fix while it waits: the admins aren't told twice
        await homebrew.update(a, made.id, gun({ dmg: '1d6' }));
        assert.equal(sent.filter((s) => s.kind === 'approvals').length, 2);
    });

    it("doesn't answer or save over a version that changed since it was read", async () => {
        const made = await homebrew.create(a, gun());
        await homebrew.update(a, made.id, gun({ dmg: '9d6' }));
        await assert.rejects(homebrew.approve(admin, made.id, made.version), /It changed/);
        await assert.rejects(homebrew.refuse(admin, made.id, made.version, 'no'), /It changed/);
        await assert.rejects(homebrew.update(admin, made.id, gun({}, { version: made.version })), /It changed/);
        assert.deepEqual(await names(b), []);
    });

    it('lets an admin change one as they approve it', async () => {
        const made = await homebrew.create(a, gun());
        const done = await homebrew.update(admin, made.id, gun({ cost: '1000' }, { version: made.version }));
        assert.deepEqual([done.state, done.sent, done.by, done.live!.data.cost], ['live', null, 'A', 1000]);
        assert.ok(sent.at(-1)!.kind === 'compendium' && sent.at(-1)!.to[0] === 'a');
    });

    it("leaves others' entries alone, and the ones in the compendium to admins", async () => {
        const made = await homebrew.create(a, gun());
        await assert.rejects(homebrew.update(b, made.id, gun()), /someone else/);
        await assert.rejects(homebrew.withdraw(b, made.id), /someone else/);
        await homebrew.approve(admin, made.id, made.version);
        await assert.rejects(homebrew.remove(a, made.id), /Ask an admin/);
        await assert.rejects(homebrew.withdraw(a, made.id), /Nothing of it/);
        await assert.rejects(homebrew.update(a, made.id, homebrewInput.parse({ kind: 'gear', data: { name: 'x', category: 'x', text: 'x' }, imageId: null })), /another table/);
        await homebrew.remove(admin, made.id);
        assert.deepEqual(await names(a), []);
        await assert.rejects(homebrew.remove(admin, made.id), /gone/);
    });

    it('takes back one that was never approved altogether', async () => {
        const made = await homebrew.create(a, gun());
        await homebrew.withdraw(a, made.id);
        assert.deepEqual(await homebrew.list(a), { live: [], mine: [], waiting: [] });
    });

    it('tells two with one name apart by their links', async () => {
        const slugs = [await homebrew.create(a, gun()), await homebrew.create(b, gun()), await homebrew.create(admin, gun())].map((e) => e.slug);
        assert.deepEqual(slugs, ['hb-silent-judge', 'hb-silent-judge-2', 'hb-silent-judge-3']);
    });

    it('holds a player to so many waiting at once', async () => {
        const all = [];
        for (let i = 0; i < MAX_WAITING; i++) all.push(await homebrew.create(a, gun({ name: `Gun ${i}` })));
        await assert.rejects(homebrew.create(a, gun()), /entries waiting/);
        // One that's waiting can still be fixed, and an answer makes room
        await homebrew.update(a, all[0].id, gun({ name: 'Gun 0b' }));
        await homebrew.refuse(admin, all[1].id, all[1].version, 'No.');
        await homebrew.create(a, gun());
        await homebrew.create(b, gun());
    });

    it('keeps its pictures for as long as either version has them', async () => {
        const [one, two] = [await picture(), await picture()];
        const made = await homebrew.create(a, gun({}, { imageId: one }));
        assert.equal(await unused(one), false);
        await homebrew.approve(admin, made.id, made.version);
        const changed = await homebrew.update(a, made.id, gun({}, { imageId: two }));
        assert.deepEqual([await unused(one), await unused(two)], [false, false]);
        // The cleanup checks for itself, whatever the marks say
        await prisma.image.updateMany({ data: { unusedSince: new Date(0) } });
        const cleanup = new CleanupService(prisma, { list: async () => [], delete: async () => undefined } as unknown as StorageService);
        assert.equal((await cleanup.run()).images, 0);
        await homebrew.approve(admin, made.id, changed.version);
        assert.deepEqual([await unused(one), await unused(two)], [true, false]);
        await assert.rejects(homebrew.create(a, gun({}, { imageId: '00000000-0000-4000-8000-000000000000' })), /picture is gone/);
    });
});
