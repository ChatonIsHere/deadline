import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { baseBeds, baseParking, bedsEntered, canUseImprovement, HQ_PLACES, improvementRule, parkingEntered, placeOf, reducedRent, rolesFor } from './hq';
import { hqDetailsInput } from './schemas';

describe('HQ places', () => {
    it('has the living table with rent and the listings, keys unique', () => {
        assert.equal(HQ_PLACES.length, 10 + 7);
        assert.equal(new Set(HQ_PLACES.map((p) => p.key)).size, HQ_PLACES.length);
        assert.ok(!HQ_PLACES.some((p) => p.key.startsWith('homeless')));
    });

    it("gives the listings parking from the living table's place nearest their rent, none to the industrial ones and a lot's worth to the Abandoned Motel", () => {
        const parking = (living: string) => placeOf({ living })!.parking;
        assert.equal(parking('luxury-penthouse'), placeOf({ living: 'high-5' })!.parking);
        assert.equal(parking('upscale-conapt'), placeOf({ living: 'middle-4' })!.parking);
        assert.deepEqual([parking('industrial-unit'), parking('abandoned-factory')], [0, 0]);
        assert.equal(parking('abandoned-motel'), 20);
        assert.ok(HQ_PLACES.every((p) => typeof p.parking === 'number'));
    });

    it("keeps a listed property's beds and starts its parking at its own, which the founders can change; the living table's are fixed", () => {
        const penthouse = { living: 'luxury-penthouse', customRent: null, customBeds: null, customParking: null };
        assert.deepEqual([baseBeds(penthouse), baseParking(penthouse)], [5, 5]);
        assert.deepEqual([baseBeds({ ...penthouse, customBeds: 7 }), baseParking({ ...penthouse, customParking: 0 })], [5, 0]);
        assert.ok(!bedsEntered('luxury-penthouse') && parkingEntered('luxury-penthouse') && bedsEntered('custom') && !bedsEntered('high-5') && !parkingEntered('high-5'));
        const high = { living: 'high-5', customRent: null, customBeds: 9, customParking: 9 };
        assert.deepEqual([baseBeds(high), baseParking(high)], [5, 5]);
        const own = { living: 'custom', customRent: 800, customBeds: 2, customParking: 1 };
        assert.deepEqual([baseBeds(own), baseParking(own)], [2, 1]);
    });

    it('merges the Cargo Container into Low class for one', () => {
        const low = placeOf({ living: 'low-1' })!;
        assert.equal(low.label, 'Low class, 1 occupant (Cargo Container)');
        assert.equal(low.stars, 1);
        assert.equal(low.price, 15_000);
        assert.equal(low.rent, 1_000);
        assert.ok(!HQ_PLACES.some((p) => /cargo/.test(p.key)));
    });

    it("starts an open building with no beds and takes as many as the founders have built", () => {
        assert.deepEqual(['industrial-unit', 'abandoned-motel', 'abandoned-factory'].map((living) => baseBeds({ living, customRent: null, customBeds: null })), [0, 0, 0]);
        assert.equal(baseBeds({ living: 'abandoned-motel', customRent: null, customBeds: 120 }), 120);
        assert.equal(hqDetailsInput.parse({ living: 'abandoned-factory', customBeds: 120 }).customBeds, 120);
        assert.deepEqual([bedsEntered('abandoned-motel'), bedsEntered('custom'), bedsEntered('upscale-conapt'), bedsEntered('low-2'), bedsEntered(null)], [true, true, false, false, false]);
        assert.deepEqual(HQ_PLACES.filter((p) => p.open).map((p) => p.key), ['industrial-unit', 'abandoned-motel', 'abandoned-factory']);
        // A place on the living table keeps its own
        assert.equal(baseBeds({ living: 'low-2', customRent: null, customBeds: 9 }), 2);
    });

    it('lets the HQ form pick a listing', () => {
        assert.equal(hqDetailsInput.parse({ living: 'luxury-penthouse' }).living, 'luxury-penthouse');
        assert.throws(() => hqDetailsInput.parse({ living: 'homeless-wild' }));
    });
});

describe('reducedRent', () => {
    it('goes one category down the living table', () => {
        assert.equal(reducedRent(14_000, 'high-5'), 12_000);
        assert.equal(reducedRent(1_000, 'low-1'), 500);
        assert.equal(reducedRent(500, 'coffin'), 100);
        assert.equal(reducedRent(0, null), 0);
    });

    it("goes one below the living table's place a listed property is taken as", () => {
        assert.equal(reducedRent(15_000, 'luxury-penthouse'), 12_000);
        assert.equal(reducedRent(7_500, 'abandoned-factory'), 6_000);
        assert.equal(reducedRent(5_000, 'abandoned-motel'), 4_000);
        assert.equal(reducedRent(3_500, 'industrial-unit'), 2_000);
        assert.equal(reducedRent(1_500, 'studio-apartment'), 1_000);
    });
});

describe('rolesFor', () => {
    const workshop = improvementRule('workshop')!;
    it('counts a Medtech as a Tech in the Workshop once the Medbay is Upgraded', () => {
        assert.deepEqual(rolesFor('workshop', ['Medtech'], [{ key: 'medbay', upgrades: 1 }]), ['Medtech', 'Tech']);
        assert.deepEqual(rolesFor('workshop', ['Medtech'], [{ key: 'medbay', upgrades: 0 }]), ['Medtech']);
    });
    it('counts a Netrunner as a Tech in the Workshop once the Server Room is Upgraded', () => {
        assert.deepEqual(rolesFor('workshop', ['Netrunner'], [{ key: 'server-room', upgrades: 1 }]), ['Netrunner', 'Tech']);
        assert.equal(canUseImprovement(workshop, rolesFor('workshop', ['Netrunner'], [{ key: 'server-room', upgrades: 1 }])), true);
    });
    it('not before the Upgrade, not for other roles, and not for other Improvements', () => {
        assert.deepEqual(rolesFor('workshop', ['Netrunner'], [{ key: 'server-room', upgrades: 0 }]), ['Netrunner']);
        assert.deepEqual(rolesFor('workshop', ['Solo'], [{ key: 'server-room', upgrades: 1 }]), ['Solo']);
        assert.deepEqual(rolesFor('medbay', ['Netrunner'], [{ key: 'server-room', upgrades: 1 }]), ['Netrunner']);
        assert.deepEqual(rolesFor('workshop', ['Medtech'], [{ key: 'server-room', upgrades: 1 }]), ['Medtech']);
        assert.equal(canUseImprovement(workshop, rolesFor('workshop', ['Netrunner'], [])), false);
    });
});
