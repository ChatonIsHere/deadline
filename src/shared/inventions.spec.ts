import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { CRAFT, craftOf, materialsText } from './net';
import { categoryText, fabricationMaterials, halfwayDt, inventionDt, inventionEdit, inventionInput, inventionPricing, inventionRoll, inventProblem, inventsAs, pricingProblem, readEdit, type InventionShape } from './inventions';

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

    it('says what to roll, by who invents it', () => {
        assert.equal(inventionRoll('Tech', 'Weaponstech', null), 'TECH + Weaponstech + Invention + 1d10');
        assert.equal(inventionRoll('Medtech', undefined, null), 'TECH + Science (Chemistry) + Medical Tech + 1d10');
        assert.equal(inventionRoll('Netrunner', undefined, 6), 'TECH + Electronics/Security Tech + Interface (6) + 1d10');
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
        assert.equal(pricingProblem(drug, price({ dose: 50 })), null);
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
});
