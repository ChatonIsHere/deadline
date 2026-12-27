import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import { BankService } from '../bank/bank.service';
import { HomebrewService } from '../compendium/homebrew.service';
import { CrewsService } from '../crews/crews.service';
import type { MembersService } from '../discord/members.service';
import type { GigsService } from '../gigs/gigs.service';
import type { EmojiService } from '../discord/emoji.service';
import type { NotifyService } from '../discord/notify.service';
import { FilesService } from '../files/files.service';
import { InventoryService } from '../inventory/inventory.service';
import { LibraryService } from '../library/library.service';
import type { LiveService } from '../live/live.service';
import { ProjectsService } from '../projects/projects.service';
import { SchematicsService } from '../projects/schematics.service';
import { DowntimeService } from '../runners/downtime.service';
import type { StorageService } from '../storage/storage.service';
import { type InventionEditRaw, inventionInput, type InventionShape, type InventionView, MAX_OPEN } from '../shared/inventions';
import type { Me } from '../shared/schemas';
import { InventionsService } from './inventions.service';

const person = (id: string, isAdmin = false) =>
    ({
        id,
        name: id.toUpperCase(),
        avatar: null,
        isOwner: false,
        isAdmin,
        isFixer: false,
        isEdgerunner: true,
        timezone: null,
        needsSetup: false,
    }) as Me;
const members = { member: (id: string) => ({ id, name: id, avatar: null }) } as unknown as MembersService;
const gigs = { gigsForCrew: async () => [], refresh: () => {}, refill: async () => {} } as unknown as GigsService;
const a = person('a');
const b = person('b');
const admin = person('admin', true);

const UPGRADE: InventionShape = {
    route: 'invent',
    as: 'Tech',
    upgrade: true,
    table: 'gear',
};
const THING = {
    name: 'Grip Capacitor',
    category: 'Invented upgrade',
    text: 'Adds a stun mode.',
};
const PROPOSAL = {
    fits: 'Any firearm',
    skill: 'Weaponstech',
    how: 'A capacitor in the grip.',
};
const REFS = [
    {
        name: 'Stun Gun',
        link: '/compendium/weapons/stun-gun',
        why: 'the same effect',
    },
];

describe('InventionsService', () => {
    let inventions: InventionsService;
    let downtime: DowntimeService;
    let projects: ProjectsService;
    let sent: { kind: string; to: string[]; text: string }[] = [];
    let n = 0;
    const runner = async (ownerId: string | null, role = 'Tech', more: object = {}) => {
        n++;
        return prisma.runner.create({
            data: { ownerId, handle: `R${n}`, slug: `r${n}`, role, ...more },
        });
    };
    const propose = (user: Me, runnerId: string, shape: InventionShape = UPGRADE, data: object = THING, proposal: object = PROPOSAL) =>
        inventions.create(
            user,
            inventionInput.parse({
                runnerId,
                shape,
                data,
                proposal,
                refs: REFS,
                imageId: null,
            }),
        );
    const edit = (user: Me, i: InventionView, patch: Partial<InventionEditRaw>) =>
        inventions.edit(user, i.id, {
            data: i.data,
            proposal: i.proposal,
            refs: i.refs,
            imageId: i.imageId,
            version: i.version,
            note: '',
            pricing: null,
            action: 'send',
            ...patch,
        });
    /** DT into inventing it, and its roll */
    const put = async (user: Me, i: InventionView, amount: number) => {
        const [p] = i.projects;
        await projects.putDt(user, { runnerId: i.runner.id, puts: [{ id: p.id, version: p.version, amount }], studio: [] });
        return inventions.get(user, i.id);
    };
    const roll = async (user: Me, i: InventionView, bonus: number, d10: number) => {
        const [p] = i.projects;
        await projects.roll(user, p.id, { version: p.version, bonus, rolls: [d10] });
        return inventions.get(user, i.id);
    };
    const dt = (runnerId: string, amount: number) => downtime.add(admin, runnerId, { amount, note: 'test' });

    beforeEach(async () => {
        await emptyDb();
        sent = [];
        const heard = (kind: string, to: string[], message: unknown) => sent.push({ kind, to, text: JSON.stringify(message) });
        const notify = {
            fire: heard,
            toAdmins: async (kind: string, message: never) => void heard(kind, ['admins'], message),
        } as unknown as NotifyService;
        const library = new LibraryService(prisma, {} as StorageService);
        const bank = new BankService(prisma, { toUsers: () => {} } as unknown as LiveService, notify);
        downtime = new DowntimeService(prisma, notify, { get: () => '' } as unknown as EmojiService, { isReady: () => true } as unknown as Client, bank);
        const files = new FilesService(prisma, {} as CrewsService, library);
        const schematics = new SchematicsService(prisma, files);
        const settings = { addons: () => [] as string[] };
        projects = new ProjectsService(prisma, notify, schematics, downtime, new InventoryService(prisma, new CrewsService(prisma, members, gigs, notify, library)), bank, settings);
        inventions = new InventionsService(prisma, notify, library, new HomebrewService(prisma, library, notify), bank, projects, schematics, settings);
    });
    after(() => prisma.$disconnect());

    it('goes back and forth until its player takes the price, seen only by them and admins', async () => {
        const r = await runner('a');
        let i = await propose(a, r.id);
        assert.equal(i.status, 'sent');
        assert.deepEqual(
            sent.map((s) => [s.kind, s.to]),
            [['approvals', ['admins']]],
        );
        assert.deepEqual(await inventions.list(b), { inventions: [] });
        await assert.rejects(inventions.get(b, i.id), /gone/);
        assert.equal((await inventions.list(admin)).inventions.length, 1);

        await assert.rejects(edit(a, i, { action: 'return', note: 'x' }), /Only admins/);
        await assert.rejects(edit(admin, i, { action: 'return' }), /what to change/);
        i = await edit(admin, i, {
            action: 'return',
            note: 'Say what the stun does.',
            data: { ...i.data, text: 'Adds a stun mode: DV13.' },
        });
        assert.equal(i.status, 'returned');
        assert.equal(i.data.text, 'Adds a stun mode: DV13.');
        assert.deepEqual(sent.at(-1)!.to, ['a']);

        i = await edit(a, i, { note: 'Done.' });
        assert.equal(i.status, 'sent');
        assert.equal(sent.filter((s) => s.kind === 'approvals').length, 2);
        // A fix while it waits doesn't tell them again
        i = await edit(a, i, {});
        assert.equal(sent.filter((s) => s.kind === 'approvals').length, 2);

        await assert.rejects(
            edit(admin, i, {
                action: 'price',
                pricing: {
                    category: 'super-luxury',
                    price: 500,
                    dose: null,
                    cost1: null,
                    installDv: null,
                    npc: null,
                    offer: null,
                    batch: null,
                    blueprint: false,
                    blueprintCost: null,
                },
            }),
            /10,000eb/,
        );
        i = await edit(admin, i, {
            action: 'price',
            pricing: {
                category: 'expensive',
                price: 500,
                dose: null,
                cost1: null,
                installDv: null,
                npc: null,
                offer: null,
                batch: null,
                blueprint: false,
                blueprintCost: null,
            },
        });
        assert.equal(i.status, 'priced');
        assert.match(sent.at(-1)!.text, /Expensive \(Medium\)/);

        await assert.rejects(inventions.accept(a, i.id, { version: i.version - 1, note: '' }), /changed/);
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        assert.equal(i.status, 'accepted');
        assert.deepEqual(
            i.history!.map((e) => e.action),
            ['create', 'return', 'send', 'send', 'price', 'accept'],
        );
        assert.equal(i.history![1].note, 'Say what the stun does.');
        assert.equal(i.history![1].contents!.data.text, 'Adds a stun mode: DV13.');
    });

    it('takes DT up to halfway, the roll, then the rest; a failure loses the half', async () => {
        const r = await runner('a');
        let i = await propose(a, r.id);
        i = await edit(admin, i, {
            action: 'price',
            pricing: {
                category: 'expensive',
                price: 500,
                dose: null,
                cost1: null,
                installDv: null,
                npc: null,
                offer: null,
                batch: null,
                blueprint: false,
                blueprintCost: null,
            },
        });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        await dt(r.id, 20);

        await assert.rejects(
            roll(a, i, 14, 9),
            /4 DT more/,
        );
        await assert.rejects(put(a, i, 5), /4 DT more at most until the roll/);
        i = await put(a, i, 4);
        await assert.rejects(put(a, i, 1), /Record the roll first/);
        i = await roll(a, i, 14, 0);
        assert.deepEqual([i.projects[0].dtPut, i.projects[0].failures, i.projects[0].rolled], [0, 1, false]);
        assert.match(i.history!.at(-1)!.note!, /rolled 14.*4 DT lost/);

        i = await put(a, i, 4);
        i = await roll(a, i, 14, 9);
        assert.equal(i.status, 'accepted');
        await assert.rejects(put(a, i, 4), /3 DT more at most/);
        // 20 given, 4 + 4 spent: 12 left, and inventing doesn't go past it
        await assert.rejects(put(b, i, 3), /gone/);
        i = await put(a, i, 3);
        assert.equal(i.status, 'known');
        const spent = await prisma.downtimeEntry.findMany({
            where: { runnerId: r.id, kind: 'spend' },
        });
        assert.deepEqual(
            spent.map((e) => [e.amount, e.note]),
            [
                [-4, 'Inventing Grip Capacitor'],
                [-4, 'Inventing Grip Capacitor'],
                [-3, 'Inventing Grip Capacitor'],
            ],
        );

        // Its schematic is in their files
        const file = await prisma.storedFile.findUniqueOrThrow({
            where: { id: i.fileId! },
        });
        assert.deepEqual([file.type, file.name, file.nodeId, file.runnerId], ['schematic', 'Grip Capacitor', 'agent', r.id]);
        const fields = file.fields as Record<string, string>;
        assert.equal(fields.makes, 'Upgrade for Any firearm');
        assert.equal(fields.inventor, r.handle);
        assert.match(fields.text, /Adds a stun mode\.[\s\S]*\*\*Expensive \(Medium\)\.\*\* Fitting it: Upgrade Expertise/);
    });

    it("can't spend DT they don't have", async () => {
        const r = await runner('a');
        let i = await propose(a, r.id);
        i = await edit(admin, i, {
            action: 'price',
            pricing: {
                category: 'luxury',
                price: 5_000,
                dose: null,
                cost1: null,
                installDv: null,
                npc: null,
                offer: null,
                batch: null,
                blueprint: false,
                blueprintCost: null,
            },
        });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        await dt(r.id, 3);
        await assert.rejects(put(a, i, 5), /DT/);
        assert.equal((await inventions.get(a, i.id)).projects[0].dtPut, 0);
    });

    it('lets only a Tech invent anything, and a Medtech or Netrunner what their HQ allows', async () => {
        const solo = await runner('a', 'Solo');
        await assert.rejects(propose(a, solo.id), /Only a Tech/);
        const medtech = await runner('a', 'Medtech');
        const drug: InventionShape = {
            route: 'invent',
            as: 'Medtech',
            upgrade: false,
            table: 'drugs',
        };
        const DRUG = {
            name: 'Glow',
            category: 'Street drug',
            primary: 'REF +1 for an hour.',
            text: 'A blue inhaler.',
        };
        await assert.rejects(propose(a, medtech.id, drug, DRUG, { how: 'x' }), /Upgraded Medbay/);
        const crew = await prisma.crew.create({
            data: {
                name: 'Wolves',
                slug: 'wolves',
                ownerId: 'a',
                ranks: ['Boss'],
                improvements: { create: { key: 'medbay', upgrades: 1 } },
            },
        });
        await prisma.crewMember.create({
            data: { crewId: crew.id, runnerId: medtech.id, rank: 'Boss' },
        });
        assert.equal((await propose(a, medtech.id, drug, DRUG, { how: 'x' })).status, 'sent');
        await assert.rejects(propose(a, medtech.id, { ...drug, table: 'weapons' }, { ...THING, dmg: '1d6', skill: 'Handgun', rof: 1, hands: '1' }, { how: 'x' }), /street drugs/);
        // Anyone can commission an upgrade; admins can make one for anyone
        assert.equal(
            (
                await propose(
                    a,
                    solo.id,
                    {
                        route: 'commission',
                        as: null,
                        upgrade: true,
                        table: 'gear',
                    },
                    THING,
                    { fits: 'x', how: 'x' },
                )
            ).status,
            'sent',
        );
        assert.equal((await propose(admin, solo.id)).status, 'sent');
        await assert.rejects(propose(b, solo.id), /player/);
    });

    it("follows an admin's new price while it's invented, and stops inventing it when it's deleted", async () => {
        const r = await runner('a');
        let i = await propose(a, r.id);
        const pricing = { category: 'expensive' as const, price: 500, dose: null, cost1: null, installDv: null, npc: null, offer: null, batch: null, blueprint: false, blueprintCost: null };
        i = await edit(admin, i, { action: 'price', pricing });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        await dt(r.id, 20);
        i = await put(a, i, 4);
        i = await edit(admin, i, { action: 'save', pricing: { ...pricing, category: 'very-expensive', price: 1_000 } });
        assert.deepEqual([i.projects[0].dv, i.projects[0].dtNeed, i.projects[0].dtPut], [24, 14, 4]);
        i = await put(a, i, 3);
        i = await roll(a, i, 20, 9);
        // Down to a day's work: there's nothing left to do
        i = await edit(admin, i, { action: 'save', pricing: { ...pricing, category: 'premium', price: 100 } });
        assert.deepEqual([i.status, i.projects.length, !!i.fileId], ['known', 0, true]);

        let j = await propose(a, r.id);
        j = await edit(admin, j, { action: 'price', pricing });
        j = await inventions.accept(a, j.id, { version: j.version, note: '' });
        await inventions.remove(admin, j.id);
        assert.equal(await prisma.project.count({ where: { status: 'open' } }), 0);
    });

    it('stops at so many open at once', async () => {
        const r = await runner('a');
        for (let k = 0; k < MAX_OPEN; k++) await propose(a, r.id);
        await assert.rejects(propose(a, r.id), new RegExp(`${MAX_OPEN} inventions`));
        const mine = (await inventions.list(a)).inventions;
        await inventions.withdraw(a, mine[0].id, {
            version: mine[0].version,
            note: '',
        });
        assert.equal((await propose(a, r.id)).status, 'sent');
    });

    it('gives a commissioned upgrade straight away, with who sold it on the schematic', async () => {
        const r = await runner('a', 'Solo');
        let i = await propose(a, r.id, { route: 'commission', as: null, upgrade: true, table: 'gear' }, THING, { fits: 'Any firearm', how: 'x' });
        await assert.rejects(
            edit(admin, i, {
                action: 'price',
                pricing: {
                    category: 'very-expensive',
                    price: 1_000,
                    dose: null,
                    cost1: null,
                    installDv: 21,
                    npc: null,
                    offer: null,
                    batch: null,
                    blueprint: false,
                    blueprintCost: null,
                },
            }),
            /NPC Tech/,
        );
        i = await edit(admin, i, {
            action: 'price',
            pricing: {
                category: 'very-expensive',
                price: 1_000,
                dose: null,
                cost1: null,
                installDv: 21,
                npc: 'Never Naughty Nedd',
                offer: 'kit',
                batch: null,
                blueprint: true,
                blueprintCost: 2_000,
            },
        });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        assert.equal(i.status, 'known');
        const fields = (
            await prisma.storedFile.findUniqueOrThrow({
                where: { id: i.fileId! },
            })
        ).fields as Record<string, string>;
        assert.equal(fields.inventor, 'Never Naughty Nedd');
        assert.match(fields.text, /DV21.*Cost #2 1,000eb[\s\S]*Never Naughty Nedd: sells it as a kit, and handed over the blueprint for 2,000eb more\./);
    });

    it("puts a known one in the compendium at its player's say, and an admin's change follows it there", async () => {
        const r = await runner('a', 'Medtech');
        const crew = await prisma.crew.create({
            data: {
                name: 'Wolves',
                slug: 'wolves',
                ownerId: 'a',
                ranks: ['Boss'],
                improvements: { create: { key: 'medbay', upgrades: 1 } },
            },
        });
        await prisma.crewMember.create({
            data: { crewId: crew.id, runnerId: r.id, rank: 'Boss' },
        });
        const drug: InventionShape = {
            route: 'invent',
            as: 'Medtech',
            upgrade: false,
            table: 'drugs',
        };
        let i = await propose(
            a,
            r.id,
            drug,
            {
                name: 'Glow',
                category: 'Street drug',
                primary: 'REF +1 for an hour.',
                text: 'A blue inhaler.',
            },
            { how: 'x' },
        );
        await assert.rejects(
            edit(admin, i, {
                action: 'price',
                pricing: {
                    category: 'expensive',
                    price: 500,
                    dose: null,
                    cost1: null,
                    installDv: null,
                    npc: null,
                    offer: null,
                    batch: null,
                    blueprint: false,
                    blueprintCost: null,
                },
            }),
            /dose/,
        );
        i = await edit(admin, i, {
            action: 'price',
            pricing: {
                category: 'expensive',
                price: 500,
                dose: 50,
                cost1: null,
                installDv: null,
                npc: null,
                offer: null,
                batch: 3,
                blueprint: false,
                blueprintCost: null,
            },
        });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        await dt(r.id, 10);
        i = await put(a, i, 4);
        i = await roll(a, i, 14, 9);
        await assert.rejects(inventions.publish(a, i.id, { version: i.version, note: '' }), /changed/);
        i = await put(a, i, 3);

        i = await inventions.publish(a, i.id, { version: i.version, note: '' });
        assert.deepEqual(i.compendium, { kind: 'drugs', slug: 'hb-glow' });
        const entry = await prisma.compendiumEntry.findFirstOrThrow({
            where: { slug: 'hb-glow' },
        });
        assert.deepEqual([entry.byName, entry.sentAt, (entry.data as Record<string, unknown>).cost, (entry.data as Record<string, unknown>).unit], [r.handle, null, 50, 'per dose']);
        await assert.rejects(inventions.publish(a, i.id, { version: i.version, note: '' }), /already/);

        sent = [];
        i = await edit(admin, i, {
            action: 'save',
            note: 'Too strong.',
            data: { ...i.data, primary: 'REF +1 for ten minutes.' },
        });
        assert.equal(i.status, 'known');
        assert.equal(
            (
                (
                    await prisma.compendiumEntry.findUniqueOrThrow({
                        where: { id: entry.id },
                    })
                ).data as Record<string, unknown>
            ).primary,
            'REF +1 for ten minutes.',
        );
        assert.match(
            (
                (
                    await prisma.storedFile.findUniqueOrThrow({
                        where: { id: i.fileId! },
                    })
                ).fields as Record<string, string>
            ).text,
            /A blue inhaler/,
        );
        assert.deepEqual(
            sent.map((s) => [s.kind, s.to]),
            [['compendium', ['a']]],
        );
    });

    it('is withdrawn and deleted by its player, turned down by an admin', async () => {
        const r = await runner('a');
        let i = await propose(a, r.id);
        await assert.rejects(inventions.remove(a, i.id), /Withdraw it first/);
        await assert.rejects(inventions.decline(a, i.id, { version: i.version, note: 'x' }), /Only admins/);
        i = await inventions.decline(admin, i.id, {
            version: i.version,
            note: 'Too much like a Stun Gun.',
        });
        assert.equal(i.status, 'declined');
        assert.match(sent.at(-1)!.text, /Too much like a Stun Gun/);
        await assert.rejects(edit(a, i, {}), /past sending/);
        await inventions.remove(a, i.id);
        assert.deepEqual((await inventions.list(a)).inventions, []);
    });

    it('charges a commission when its price is taken, and Cost #1 only for the first fitted from a kit', async () => {
        const r = await runner('a');
        const account = await prisma.bankAccount.create({ data: { name: 'Main', holders: { create: { runnerId: r.id, primary: true } } } });
        await prisma.bankEntry.create({ data: { accountId: account.id, amount: 5_000, kind: 'opening', byName: 'x' } });
        const balance = async () => (await prisma.bankEntry.aggregate({ where: { accountId: account.id }, _sum: { amount: true } }))._sum.amount;
        const pricing = { category: 'premium' as const, price: 100, dose: null, cost1: '1,000eb', installDv: null, npc: 'Tweak', offer: 'install' as const, batch: null, blueprint: true, blueprintCost: 50 };
        const order = async (more: object) => {
            const i = await propose(a, r.id, { route: 'commission', as: null, upgrade: true, table: 'gear' }, THING, { fits: 'Any firearm', how: 'x' });
            return edit(admin, i, { action: 'price', pricing: { ...pricing, ...more } });
        };
        // Fitted by them: Cost #2, Cost #1 and the blueprint
        let i = await order({});
        i = await inventions.accept(a, i.id, { version: i.version, note: '', accountId: account.id });
        assert.equal(await balance(), 3_850);
        assert.match(i.history!.find((e) => e.action === 'accept')!.note!, /1,150eb from Main/);
        // A kit: Cost #2 and the blueprint, then Cost #1 when it's fitted
        i = await order({ offer: 'kit' });
        i = await inventions.accept(a, i.id, { version: i.version, note: '', accountId: account.id });
        assert.equal(await balance(), 3_700);
        const p = await projects.start(a, { from: 'invention', inventionId: i.id, quantity: 1, item: 'Pistol', itemPrice: 500, container: null, pay: { accountId: account.id, amount: 500 } });
        assert.deepEqual([p.money, await balance()], [500, 3_200]);
        // A second at the same time buys Cost #2 again
        assert.equal((await projects.start(a, { from: 'invention', inventionId: i.id, quantity: 1, item: 'Pistol', itemPrice: 500, container: null })).money, 600);
    });

    it('gives no blueprint with a commission unless the admin says so, and files it when they do', async () => {
        const r = await runner('a');
        let i = await propose(a, r.id, { route: 'commission', as: null, upgrade: true, table: 'gear' }, THING, { fits: 'Any firearm', how: 'x' });
        const pricing = { category: 'premium' as const, price: 100, dose: null, cost1: null, installDv: null, npc: 'Tweak', offer: 'install' as const, batch: null, blueprint: false, blueprintCost: 500 };
        await assert.rejects(edit(admin, i, { action: 'price', pricing }), /needs the blueprint/);
        i = await edit(admin, i, { action: 'price', pricing: { ...pricing, blueprintCost: null } });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        assert.deepEqual([i.status, i.fileId], ['known', null]);
        await assert.rejects(projects.start(a, { from: 'invention', inventionId: i.id, quantity: 1, item: 'Pistol', itemPrice: 100, container: null }), /No blueprint came with it/);
        await assert.rejects(inventions.refile(a, i.id, { version: i.version, note: '' }), /No blueprint/);
        // The admin lets it come after all
        i = await edit(admin, i, { action: 'save', pricing: { ...pricing, blueprint: true } });
        assert.ok(i.fileId);
    });
});
