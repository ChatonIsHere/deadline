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
        inventions = new InventionsService(prisma, notify, library, files, new HomebrewService(prisma, library, notify), downtime, new InventoryService(prisma, new CrewsService(prisma, members, gigs, notify, library)), bank);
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
            inventions.roll(a, i.id, {
                version: i.version,
                bonus: 14, rolls: [9]
            }),
            /4 DT more/,
        );
        await assert.rejects(inventions.progress(a, i.id, { version: i.version, amount: 5 }), /4 DT more at most until the roll/);
        i = await inventions.progress(a, i.id, {
            version: i.version,
            amount: 4,
        });
        await assert.rejects(inventions.progress(a, i.id, { version: i.version, amount: 1 }), /Record the roll first/);
        i = await inventions.roll(a, i.id, {
            version: i.version,
            bonus: 14, rolls: [0]
        });
        assert.deepEqual([i.dtPut, i.failures, i.rolled], [0, 1, false]);
        assert.match(i.history!.at(-1)!.note!, /rolled 14.*4 DT lost/);

        i = await inventions.progress(a, i.id, {
            version: i.version,
            amount: 4,
        });
        i = await inventions.roll(a, i.id, {
            version: i.version,
            bonus: 14, rolls: [9]
        });
        assert.equal(i.status, 'accepted');
        await assert.rejects(inventions.progress(a, i.id, { version: i.version, amount: 4 }), /3 DT more at most/);
        // 20 given, 4 + 4 spent: 12 left, and inventing doesn't go past it
        await assert.rejects(inventions.progress(b, i.id, { version: i.version, amount: 3 }), /gone/);
        i = await inventions.progress(a, i.id, {
            version: i.version,
            amount: 3,
        });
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
        await assert.rejects(inventions.progress(a, i.id, { version: i.version, amount: 5 }), /DT/);
        assert.equal((await inventions.get(a, i.id)).dtPut, 0);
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
        i = await inventions.progress(a, i.id, {
            version: i.version,
            amount: 4,
        });
        i = await inventions.roll(a, i.id, {
            version: i.version,
            bonus: 14, rolls: [9]
        });
        await assert.rejects(inventions.publish(a, i.id, { version: i.version, note: '' }), /changed/);
        i = await inventions.progress(a, i.id, {
            version: i.version,
            amount: 3,
        });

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

    /** One priced, taken and invented, straight to known (an admin's 1 DT category for speed) */
    const known = async (user: Me, runnerId: string, shape: InventionShape = UPGRADE, data: object = THING, proposal: object = PROPOSAL, extra: object = {}) => {
        let i = await propose(user, runnerId, shape, data, proposal);
        i = await edit(admin, i, { action: 'price', pricing: { category: shape.upgrade ? 'premium' : 'expensive', price: shape.upgrade ? 100 : 500, dose: null, cost1: null, installDv: null, npc: null, offer: null, batch: null, blueprint: false, blueprintCost: null, ...extra } });
        i = await inventions.accept(user, i.id, { version: i.version, note: '' });
        await dt(runnerId, 30);
        const half = shape.upgrade ? 1 : 4;
        i = await inventions.progress(user, i.id, { version: i.version, amount: half });
        i = await inventions.roll(user, i.id, { version: i.version, bonus: 14, rolls: [9] });
        if (i.status !== 'known') i = await inventions.progress(user, i.id, { version: i.version, amount: 3 });
        assert.equal(i.status, 'known');
        return i;
    };

    it('makes batches of a drug into a container: a roll for each batch, the doses its admin set', async () => {
        const r = await runner('a', 'Medtech');
        const crew = await prisma.crew.create({ data: { name: 'Wolves', slug: 'wolves', ownerId: 'a', ranks: ['Boss'], improvements: { create: { key: 'medbay', upgrades: 1 } } } });
        await prisma.crewMember.create({ data: { crewId: crew.id, runnerId: r.id, rank: 'Boss' } });
        const fridge = await prisma.inventoryContainer.create({ data: { runnerId: r.id, name: 'Fridge' } });
        const drug: InventionShape = { route: 'invent', as: 'Medtech', upgrade: false, table: 'drugs' };
        let i = await known(a, r.id, drug, { name: 'Glow', category: 'Street drug', primary: 'REF +1 for an hour.', text: 'A blue inhaler.' }, { how: 'x' }, { dose: 50, batch: 3 });

        const container = { owner: { kind: 'runners' as const, id: r.id }, id: fridge.id };
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, quantity: 2, item: null, itemPrice: null, container: null }), /where/);
        await assert.rejects(inventions.startJob(b, i.id, { version: i.version, quantity: 2, item: null, itemPrice: null, container }), /gone/);
        i = await inventions.startJob(a, i.id, { version: i.version, quantity: 2, item: null, itemPrice: null, container });
        // A dose is Costly: DV13, 6 hours and 20eb a batch. Two batches: 12 hours, 1 DT
        assert.deepEqual([i.job!.dv, i.job!.dt, i.job!.materials, i.job!.yields, i.job!.container!.name], [13, 1, 40, 6, `Fridge (${r.handle})`]);
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, quantity: 1, item: null, itemPrice: null, container }), /under way/);
        await assert.rejects(inventions.jobRoll(a, i.id, { version: i.version, bonus: 14, rolls: [9, 9] }), /1 DT more/);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 1 });
        await assert.rejects(inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [4] }), /1 roll. It needs 2/);
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [4, 8] });
        assert.deepEqual([i.job, i.made], [null, 1]);
        const items = await prisma.inventoryItem.findMany({ where: { containerId: fridge.id } });
        assert.deepEqual(
            items.map((x) => [x.name, x.quantity]),
            [['Glow', 6]],
        );
        assert.deepEqual(
            i.history!.slice(-4).map((e) => e.action),
            ['make', 'work', 'check', 'made'],
        );
        assert.match(i.history!.at(-1)!.note!, /Made 6 doses, into Fridge/);
        const spent = await prisma.downtimeEntry.findMany({ where: { runnerId: r.id, kind: 'spend', note: 'Making Glow' } });
        assert.equal(spent.length, 1);
    });

    it('rolls again only for the ones that failed, which lose their part of the half', async () => {
        const rolled: [string, string][] = [];
        const dice = { roll: async (_: string, d: string, about: string) => (rolled.push([d, about]), d.startsWith('4') ? { dice: d, total: 0, result: '', faces: [10, 4, 1, -7, 5, 9], posted: true } : { dice: d, total: 17, result: '', faces: [5], posted: true }) };
        (inventions as unknown as { dice: unknown }).dice = dice;
        const r = await runner('a', 'Tech');
        const box = await prisma.inventoryContainer.create({ data: { runnerId: r.id, name: 'Box' } });
        const drug: InventionShape = { route: 'invent', as: 'Tech', upgrade: false, table: 'drugs' };
        let i = await known(a, r.id, drug, { name: 'Glow', category: 'Street drug', primary: 'REF +1 for an hour.', text: 'A blue inhaler.' }, { how: 'x', skill: 'Basic Tech' }, { dose: 100, batch: 1 });
        i = await inventions.startJob(a, i.id, { version: i.version, quantity: 4, item: null, itemPrice: null, container: { owner: { kind: 'runners', id: r.id }, id: box.id } });
        assert.deepEqual([i.job!.dv, i.job!.dt], [17, 4]);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 2 });
        // All four in one post, each with its extra die: 14, -6, 5 and 9
        assert.deepEqual((await inventions.quinn(a, i.id, { bonus: 12 })).checks, [14, -6, 5, 9]);
        assert.equal(rolled[0][0], '4d10!b');
        assert.match(rolled[0][1], /4 rolls \(DV17, \+12 to each\)/);
        // 5 + 12 only meets DV17: it has to beat it
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [14, -6, 5, 9] });
        assert.deepEqual([i.job!.worked, i.job!.rolled, i.job!.dtPut, i.job!.failures, i.job!.bonus], [2, false, 1, 2, 12]);
        assert.match(i.history!.at(-1)!.note!, /2 of 4 work \(rolled 26, 6, 17, 21\)\. 1 DT lost/);
        await assert.rejects(inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [9, 9] }), /1 DT more/);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 1 });
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [1, 9] });
        assert.deepEqual([i.job!.worked, i.job!.dtPut], [3, 1]);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 1 });
        assert.deepEqual((await inventions.quinn(a, i.id, { bonus: 12 })).checks, [5]);
        assert.equal(rolled[1][0], '1d10!b+12');
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 12, rolls: [9] });
        assert.equal(i.job!.rolled, true);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 2 });
        assert.equal(i.job, null);
        assert.equal((await prisma.inventoryItem.findFirstOrThrow({ where: { containerId: box.id } })).quantity, 4);
    });

    it("a job finishes with its last roll or DT, or neither is saved; a container that's gone doesn't stop it", async () => {
        const r = await runner('a', 'Tech');
        const box = await prisma.inventoryContainer.create({ data: { runnerId: r.id, name: 'Box' } });
        const drug: InventionShape = { route: 'invent', as: 'Tech', upgrade: false, table: 'drugs' };
        let i = await known(a, r.id, drug, { name: 'Glow', category: 'Street drug', primary: 'REF +1 for an hour.', text: 'A blue inhaler.' }, { how: 'x', skill: 'Basic Tech' }, { dose: 100, batch: 1 });
        i = await inventions.startJob(a, i.id, { version: i.version, quantity: 4, item: null, itemPrice: null, container: { owner: { kind: 'runners', id: r.id }, id: box.id } });
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 2 });
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 20, rolls: [9, 9, 9, 9] });
        const spent = () => prisma.downtimeEntry.count({ where: { runnerId: r.id, kind: 'spend' } });
        const before = await spent();
        const inside = inventions as unknown as { finish: () => Promise<void> };
        inside.finish = async () => {
            throw new Error('Power cut');
        };
        await assert.rejects(inventions.jobProgress(a, i.id, { version: i.version, amount: 2 }), /Power cut/);
        delete (inside as { finish?: unknown }).finish;
        i = await inventions.get(a, i.id);
        assert.deepEqual([i.job!.dtPut, i.made, await spent()], [2, 0, before]);

        await prisma.inventoryContainer.delete({ where: { id: box.id } });
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 2 });
        assert.deepEqual([i.job, i.made], [null, 1]);
        assert.deepEqual(i.history!.slice(-2).map((e) => e.action), ['work', 'made']);
        assert.match(i.history!.at(-1)!.note!, /wouldn't go into Box .*by hand/);
    });

    it("fits an upgrade at the item's DV and time; a failure loses the half and it can be dropped", async () => {
        const r = await runner('a');
        let i = await known(a, r.id);
        const start = { quantity: 1, item: 'Militech Avenger', itemPrice: 500, container: null };
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, ...start, itemPrice: null }), /price/);
        i = await inventions.startJob(a, i.id, { version: i.version, ...start });
        // A 500eb pistol: Expensive, DV21 and a week. Cost #1 500eb and Cost #2 100eb
        assert.deepEqual([i.job!.kind, i.job!.dv, i.job!.dt, i.job!.materials, i.job!.yields], ['fit', 21, 7, 600, 0]);
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 4 });
        i = await inventions.jobRoll(a, i.id, { version: i.version, bonus: 14, rolls: [-2] });
        assert.deepEqual([i.job!.dtPut, i.job!.failures], [0, 1]);
        assert.match(i.history!.at(-1)!.note!, /4 DT lost; the materials are kept/);
        i = await inventions.dropJob(a, i.id, { version: i.version, note: '' });
        assert.equal(i.job, null);
        assert.equal(i.made, 0);

        // A Solo who bought one can't fit it: that's a Tech's job
        const solo = await runner('a', 'Solo');
        let bought = await propose(a, solo.id, { route: 'commission', as: null, upgrade: true, table: 'gear' }, THING, { fits: 'Any firearm', how: 'x' });
        bought = await edit(admin, bought, { action: 'price', pricing: { category: 'premium', price: 100, dose: null, cost1: null, installDv: null, npc: 'Tweak', offer: 'both', batch: null, blueprint: true, blueprintCost: null } });
        bought = await inventions.accept(a, bought.id, { version: bought.version, note: '' });
        await assert.rejects(inventions.startJob(a, bought.id, { version: bought.version, ...start }), /Only a Tech can fit it/);
    });

    it('takes the materials from the account they pick, and gives them back only if nothing went into it', async () => {
        const r = await runner('a');
        const account = await prisma.bankAccount.create({ data: { name: 'Main', holders: { create: { runnerId: r.id, primary: true } } } });
        await prisma.bankEntry.create({ data: { accountId: account.id, amount: 1_000, kind: 'opening', byName: 'x' } });
        const balance = async () => (await prisma.bankEntry.aggregate({ where: { accountId: account.id }, _sum: { amount: true } }))._sum.amount;
        const start = { quantity: 1, item: 'Militech Avenger', itemPrice: 500, container: null };
        let i = await known(a, r.id);
        // More than's there: no job, and nothing taken
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, ...start, itemPrice: 5_000, accountId: account.id }), /Main has 1,000eb/);
        assert.equal((await inventions.get(a, i.id)).job, null);
        // Someone else's account
        const other = await runner('b');
        const theirs = await prisma.bankAccount.create({ data: { name: 'Other', holders: { create: { runnerId: other.id, primary: true } } } });
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, ...start, accountId: theirs.id }), /doesn't hold that account/);
        // An old version takes nothing
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version - 1, ...start, accountId: account.id }), /changed/);
        assert.equal(await balance(), 1_000);

        i = await inventions.startJob(a, i.id, { version: i.version, ...start, accountId: account.id });
        assert.equal(await balance(), 400);
        assert.deepEqual([i.job!.paid!.name, i.job!.paid!.amount], ['Main', 600]);
        assert.match(i.history!.at(-1)!.note!, /600eb from Main/);
        i = await inventions.dropJob(a, i.id, { version: i.version, note: '' });
        assert.equal(await balance(), 1_000);
        assert.match(i.history!.at(-1)!.note!, /600eb back into Main/);

        // Their own amount, and DT put in: it stays spent
        i = await inventions.startJob(a, i.id, { version: i.version, ...start, accountId: account.id, paid: 450 });
        i = await inventions.jobProgress(a, i.id, { version: i.version, amount: 1 });
        i = await inventions.dropJob(a, i.id, { version: i.version, note: '' });
        assert.equal(await balance(), 550);
        // Paid already: nothing taken, and the history says so
        i = await inventions.startJob(a, i.id, { version: i.version, ...start });
        assert.equal(await balance(), 550);
        assert.equal(i.job!.paid, null);
        assert.match(i.history!.at(-1)!.note!, /Nothing taken from the bank/);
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
        i = await inventions.startJob(a, i.id, { version: i.version, quantity: 1, item: 'Pistol', itemPrice: 500, container: null, accountId: account.id });
        assert.equal(await balance(), 3_200);
    });

    it('gives no blueprint with a commission unless the admin says so, and files it when they do', async () => {
        const r = await runner('a');
        let i = await propose(a, r.id, { route: 'commission', as: null, upgrade: true, table: 'gear' }, THING, { fits: 'Any firearm', how: 'x' });
        const pricing = { category: 'premium' as const, price: 100, dose: null, cost1: null, installDv: null, npc: 'Tweak', offer: 'install' as const, batch: null, blueprint: false, blueprintCost: 500 };
        await assert.rejects(edit(admin, i, { action: 'price', pricing }), /needs the blueprint/);
        i = await edit(admin, i, { action: 'price', pricing: { ...pricing, blueprintCost: null } });
        i = await inventions.accept(a, i.id, { version: i.version, note: '' });
        assert.deepEqual([i.status, i.fileId], ['known', null]);
        await assert.rejects(inventions.startJob(a, i.id, { version: i.version, quantity: 1, item: 'Pistol', itemPrice: 100, container: null }), /No blueprint came with it/);
        await assert.rejects(inventions.refile(a, i.id, { version: i.version, note: '' }), /No blueprint/);
        // The admin lets it come after all
        i = await edit(admin, i, { action: 'save', pricing: { ...pricing, blueprint: true } });
        assert.ok(i.fileId);
    });
});
