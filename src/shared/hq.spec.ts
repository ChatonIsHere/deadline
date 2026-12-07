import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { baseBeds, bedsEntered, HQ_PLACES, placeOf, reducedRent } from './hq';
import { hqDetailsInput } from './schemas';

describe('HQ places', () => {
    it('has the living table with rent and the listings, keys unique', () => {
        assert.equal(HQ_PLACES.length, 10 + 7);
        assert.equal(new Set(HQ_PLACES.map((p) => p.key)).size, HQ_PLACES.length);
        assert.ok(!HQ_PLACES.some((p) => p.key.startsWith('homeless')));
    });

    it("gives the listings parking from the living table's place nearest their rent, and none to the industrial ones", () => {
        const parking = (living: string) => placeOf({ living })!.parking;
        assert.equal(parking('luxury-penthouse'), placeOf({ living: 'high-5' })!.parking);
        assert.equal(parking('upscale-conapt'), placeOf({ living: 'middle-4' })!.parking);
        assert.deepEqual([parking('industrial-unit'), parking('abandoned-factory')], [0, 0]);
        assert.ok(HQ_PLACES.every((p) => typeof p.parking === 'number'));
    });

    it('merges the Cargo Container into Low class for one', () => {
        const low = placeOf({ living: 'low-1' })!;
        assert.equal(low.label, 'Low class, 1 occupant (Cargo container)');
        assert.equal(low.stars, 1);
        assert.equal(low.price, 15_000);
        assert.equal(low.rent, 1_000);
        assert.ok(!HQ_PLACES.some((p) => /cargo/.test(p.key)));
    });

    it("takes a listing's beds from the founders, since the listings don't say", () => {
        assert.equal(baseBeds({ living: 'abandoned-motel', customRent: null, customBeds: null }), null);
        assert.equal(baseBeds({ living: 'abandoned-motel', customRent: null, customBeds: 9 }), 9);
        assert.deepEqual([bedsEntered('abandoned-motel'), bedsEntered('custom'), bedsEntered('low-2'), bedsEntered(null)], [true, true, false, false]);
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

    it('goes one category down the listings for a listed property', () => {
        assert.equal(reducedRent(15_000, 'luxury-penthouse'), 7_500);
        assert.equal(reducedRent(7_500, 'abandoned-factory'), 5_000);
        assert.equal(reducedRent(1_500, 'studio-apartment'), 1_000);
    });
});
