import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CRAFT, craftOf, materialsText } from './net';
import { categoryText, fabricationMaterials, halfwayDt, inventionDt, inventionEdit, inventionInput, inventionPricing, checkRoll, inventionBonus, inventProblem, inventsAs, jobBonus, lostDt, makeProblem, planJob, pricingProblem, readEdit, type InventionShape } from './inventions';

const tech: InventionShape = {
    route: 'invent',
    as: 'Tech',
    upgrade: true,
    table: 'weapons',
};
const price = (patch: object) => inventionPricing.parse({ category: 'expensive', price: 500, ...patch });
const GUN_UPGRADE = {
    name: 'Stun Bunny',
    category: 'Invented upgrade',
    dmg: '3d6',
    skill: 'Handgun',
    rof: 2,
    hands: '1',
    text: 'Adds a Microwaver mode.',
};

describe('inventions', () => {
    it('lets a Tech invent anything, and a Medtech or Netrunner only with their HQ upgraded', () => {
        const none = inventsAs(['Medtech', 'Netrunner'], [{ key: 'medbay', upgrades: 0 }]);
        assert.deepEqual(none, []);
        const upgraded = inventsAs(
            ['Medtech', 'Netrunner'],
            [
                { key: 'medbay', upgrades: 1 },
                { key: 'server-room', upgrades: 1 },
            ],
        );
        assert.deepEqual(
            upgraded.map((c) => [c.as, c.tables]),
            [
                ['Medtech', ['drugs']],
                ['Netrunner', ['programs', 'hardware']],
            ],
        );
        assert.equal(inventProblem('Medtech', 'drugs', upgraded), null);
        assert.match(inventProblem('Medtech', 'weapons', upgraded)!, /street drugs/);
        assert.match(inventProblem('Netrunner', 'programs', none)!, /Server Room/);
        assert.match(inventProblem('Tech', 'drugs', upgraded)!, /Only a Tech/);
        assert.equal(inventProblem('Tech', 'drugs', inventsAs(['Solo', 'Tech'], [])), null);
    });

    it('lets rank 5 do without the HQ room, when ranks count', () => {
        const as = (ranks: Record<string, number>) => inventsAs(['Medtech', 'Netrunner'], [], ranks).map((c) => c.as);
        assert.deepEqual(as({ Medtech: 4, Netrunner: 5 }), ['Netrunner']);
        assert.deepEqual(as({ Medtech: 5 }), ['Medtech']);
        assert.match(inventProblem('Medtech', 'drugs', [], true)!, /Medicine 5, or their crew's Upgraded Medbay/);
        assert.doesNotMatch(inventProblem('Medtech', 'drugs', [])!, /Medicine 5/);
    });

    it('says what to roll, by who invents it', () => {
        assert.equal(checkRoll(inventionBonus('Tech', 'Weaponstech', null)), 'TECH + Weaponstech + Invention + 1d10!b');
        assert.equal(checkRoll(inventionBonus('Medtech', undefined, null)), 'TECH + Science (Chemistry) + Medical Tech + 1d10!b');
        assert.equal(checkRoll(inventionBonus('Netrunner', undefined, 6)), 'TECH + Electronics/Security Tech + Interface (6) + 1d10!b');
    });

    it('prices an upgrade from Premium and anything else from Expensive', () => {
        assert.equal(pricingProblem(tech, price({ category: 'premium', price: 100 })), null);
        assert.match(pricingProblem({ ...tech, upgrade: false }, price({ category: 'premium', price: 100 }))!, /Expensive at the lowest/);
        assert.match(pricingProblem(tech, price({ category: 'super-luxury', price: 9_000 }))!, /10,000eb/);
        assert.equal(pricingProblem(tech, price({ category: 'super-luxury', price: 25_000 })), null);
    });

    it("gives a street drug a price for a dose, beside the invention's category", () => {
        const drug: InventionShape = {
            route: 'invent',
            as: 'Medtech',
            upgrade: false,
            table: 'drugs',
        };
        assert.match(pricingProblem(drug, price({}))!, /dose/);
        assert.match(pricingProblem(drug, price({ dose: 50 }))!, /doses a batch/);
        assert.equal(pricingProblem(drug, price({ dose: 50, batch: 3 })), null);
        // An upgrade to a drug (Piranha Smash) is priced as any upgrade
        assert.equal(pricingProblem({ ...drug, upgrade: true }, price({})), null);
    });

    it('wants to know who sells a commissioned upgrade', () => {
        const bought: InventionShape = {
            route: 'commission',
            as: null,
            upgrade: true,
            table: 'attachments',
        };
        assert.match(pricingProblem(bought, price({}))!, /NPC Tech/);
        assert.equal(pricingProblem(bought, price({ npc: 'Never Naughty Nedd', offer: 'kit' })), null);
    });

    it('takes the time by category, a month per 10,000eb for Super Luxury, rounded up', () => {
        assert.equal(inventionDt({ category: 'premium', price: 100 }), 1);
        assert.equal(inventionDt({ category: 'very-expensive', price: 1_000 }), 14);
        assert.equal(inventionDt({ category: 'super-luxury', price: 10_000 }), 28);
        assert.equal(inventionDt({ category: 'super-luxury', price: 15_000 }), 56);
        assert.equal(halfwayDt({ category: 'expensive', price: 500 }), 4);
        assert.equal(halfwayDt({ category: 'premium', price: 100 }), 1);
    });

    it('costs materials a category below to make, half the price for Super Luxury', () => {
        assert.equal(fabricationMaterials({ category: 'expensive', price: 500 }), 100);
        assert.equal(fabricationMaterials({ category: 'super-luxury', price: 25_000 }), 12_500);
        assert.equal(categoryText('very-expensive', true), 'Very Expensive (Hot)');
        assert.equal(categoryText('very-expensive', false), 'Very Expensive');
    });

    it('takes Core materials for crafting too: 5eb for Cheap, half the price for Super Luxury', () => {
        assert.equal(craftOf(10).materials, 5);
        assert.equal(craftOf(20).materials, 10);
        assert.equal(craftOf(25_000).materials, 12_500);
        assert.deepEqual(CRAFT.map(materialsText).slice(0, 2), ['5eb', '10eb']);
        assert.equal(materialsText(CRAFT.at(-1)!), 'Half the price');
    });

    it('checks what it says against its table, and wants something to compare it with', () => {
        const raw = {
            runnerId: crypto.randomUUID(),
            shape: tech,
            data: GUN_UPGRADE,
            proposal: {
                fits: 'Any firearm',
                skill: 'Weaponstech',
                how: 'A capacitor in the grip.',
            },
            refs: [],
            imageId: null,
        };
        const empty = inventionInput.safeParse(raw);
        assert.ok(!empty.success);
        assert.deepEqual(
            empty.error.issues.map((i) => i.path.join('.')),
            ['refs'],
        );
        const ok = inventionInput.parse({
            ...raw,
            refs: [
                {
                    name: 'Microwaver',
                    link: '/compendium/weapons/microwaver',
                    why: 'the same effect',
                },
            ],
            data: { ...GUN_UPGRADE, cost: 999, junk: 1 },
        });
        // The price is the admins' to set
        assert.equal(ok.data.cost, undefined);
        assert.equal((ok.data as Record<string, unknown>).junk, undefined);
        assert.ok(
            !inventionInput.safeParse({
                ...raw,
                shape: { ...tech, route: 'commission' },
                refs: ok.refs,
            }).success,
        );
        assert.ok(
            !inventionInput.safeParse({
                ...raw,
                shape: { ...tech, as: null },
                refs: ok.refs,
            }).success,
        );
    });

    it('asks a sent-back one for what to change, and a priced one for its price', () => {
        const base = {
            data: GUN_UPGRADE,
            proposal: { fits: 'Any firearm', skill: 'Weaponstech', how: 'x' },
            refs: [{ name: 'Microwaver', link: null, why: '' }],
            imageId: null,
            version: 1,
        };
        assert.match(readEdit(tech, inventionEdit.parse({ ...base, action: 'return' })).problem!, /what to change/);
        assert.match(readEdit(tech, inventionEdit.parse({ ...base, action: 'price' })).problem!, /price/);
        assert.equal(
            readEdit(
                tech,
                inventionEdit.parse({
                    ...base,
                    action: 'price',
                    pricing: { category: 'premium', price: 100 },
                }),
            ).problem,
            null,
        );
        assert.match(readEdit(tech, inventionEdit.parse({ ...base, proposal: {}, action: 'send' })).problem!, /Goes in/);
    });

    it('works out what making or fitting one takes: whole DT for the lot, rounded up', () => {
        const item: InventionShape = { route: 'invent', as: 'Tech', upgrade: false, table: 'weapons' };
        assert.deepEqual(planJob({ ...item, pricing: price({}) }, { quantity: 2, itemPrice: null }), { dv: 21, dt: 14, materials: 200, yields: 2, category: 'Expensive' });
        assert.deepEqual(planJob({ ...item, pricing: price({ category: 'super-luxury', price: 15_000 }) }, { quantity: 1, itemPrice: null }), { dv: 29, dt: 56, materials: 7_500, yields: 1, category: 'Super Luxury' });
        // Three batches of a Cheap drug: 3 hours, a whole DT; four doses a batch
        const drug: InventionShape = { route: 'invent', as: 'Medtech', upgrade: false, table: 'drugs' };
        assert.deepEqual(planJob({ ...drug, pricing: price({ dose: 10, batch: 4 }) }, { quantity: 3, itemPrice: null }), { dv: 9, dt: 1, materials: 15, yields: 12, category: 'Cheap' });
        // Fitting: the item's category, unless the admin set the DV; Cost #1 and Cost #2
        const upgrade: InventionShape = { route: 'invent', as: 'Tech', upgrade: true, table: 'gear' };
        assert.equal(planJob({ ...upgrade, pricing: price({ category: 'premium', price: 100 }) }, { quantity: 1, itemPrice: null }), null);
        assert.deepEqual(planJob({ ...upgrade, pricing: price({ category: 'premium', price: 100, installDv: 17 }) }, { quantity: 1, itemPrice: 20_000 }), { dv: 17, dt: 56, materials: 20_100, yields: 0, category: 'Super Luxury' });
        // 1 DT is 12 hours: 6 hours a dose is two to a DT
        assert.equal(planJob({ ...drug, pricing: price({ dose: 30, batch: 1 }) }, { quantity: 5, itemPrice: null })!.dt, 3);
        assert.deepEqual([lostDt(1, 4, 1), lostDt(4, 4, 1), lostDt(4, 1, 1), lostDt(4, 4, 0)], [1, 1, 4, 0]);
    });

    it('lets those who could invent it make or fit it, with Fabrication or Upgrade Expertise', () => {
        const medbay = inventsAs(['Medtech'], [{ key: 'medbay', upgrades: 1 }]);
        assert.equal(makeProblem('Medtech', 'drugs', 'make', medbay), null);
        assert.match(makeProblem('Medtech', 'drugs', 'make', inventsAs(['Medtech'], []))!, /Upgraded Medbay to make/);
        assert.match(makeProblem('Tech', 'gear', 'fit', inventsAs(['Solo'], []))!, /Only a Tech can fit/);
        assert.equal(checkRoll(jobBonus('Tech', 'fit', 'Weaponstech', null)), 'TECH + Weaponstech + Upgrade + 1d10!b');
        assert.equal(checkRoll(jobBonus('Tech', 'make', 'Basic Tech', null)), 'TECH + Basic Tech + Fabrication + 1d10!b');
        assert.equal(checkRoll(jobBonus('Netrunner', 'make', undefined, 3)), 'TECH + Electronics/Security Tech + Interface (3) + 1d10!b');
    });
});
