import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addSpaces, fits, park, type Parked, savedSpaces, type Spaces, spacesFor, spacesInput } from './parking';
import { VEHICLE_STATS } from './vehicle-models';

const v = (id: string, category: string, type: Parked['type'] = 'land'): Parked => ({ id, category, type });
const car = (id: string) => v(id, 'Compact Groundcar');
const bike = (id: string) => v(id, 'Roadbike');
const av = (id: string) => v(id, 'AV-4', 'air');

describe('parking', () => {
    /** The BLACKOUT HQ's */
    const hq: Spaces[] = [{ kind: 'compact', count: 2 }, { kind: 'bike', count: 2 }, { kind: 'air', count: 1 }];

    it('puts each vehicle where it fits, and says which are left out', () => {
        assert.deepEqual(park(hq, [car('a'), bike('b'), av('c')]), { taken: [1, 1, 1], out: [] });
        assert.deepEqual(park(hq, [av('a'), av('b'), v('c', 'Super Groundcar'), v('d', 'Yacht', 'sea')]), { taken: [0, 0, 1], out: ['b', 'c', 'd'] });
        // A third bike takes a car's, which a later car then goes without
        assert.deepEqual(park(hq, [bike('a'), bike('b'), bike('c'), car('d'), car('e')]), { taken: [2, 2, 0], out: ['e'] });
        assert.deepEqual(park([], [bike('a')]), { taken: [], out: ['a'] });
    });

    it('moves one over to make room for another', () => {
        // The car could take either; the van only the one for any vehicle
        assert.deepEqual(park([{ kind: 'any', count: 1 }, { kind: 'car', count: 1 }], [av('a'), car('b')]), { taken: [1, 1], out: [] });
        assert.deepEqual(park([{ kind: 'truck', count: 1 }, { kind: 'any', count: 1 }], [car('a'), v('b', 'Truck & van')]), { taken: [1, 1], out: [] });
        assert.deepEqual(park([{ kind: 'car', count: 1 }, { kind: 'truck', count: 1 }], [v('a', ''), v('b', 'Truck & van'), car('c')]).out.length, 1);
    });

    it('knows the size of everything in the books that drives', () => {
        const size = (category: string) => (['bike', 'compact', 'car', 'truck'] as const).find((k) => fits(k, v('x', category)));
        assert.deepEqual(['Bicycle', 'Superbike', 'Compact Groundcar', 'High Performance Groundcar', 'Super Groundcar', 'Truck & van'].map(size), ['bike', 'bike', 'compact', 'car', 'car', 'truck']);
        for (const s of VEHICLE_STATS) {
            if (s.type !== 'land') assert.ok(fits(s.type, { ...s }) && !fits('truck', { ...s }), s.name);
            // One with no type of its own fits anywhere: there shouldn't be any in the books
            else if (s.category && s.category !== 'Skates & boards' && !/bike|cycle|scooter/i.test(s.category)) assert.ok(!fits('bike', { ...s }), `${s.name}: ${s.category}`);
        }
        // Typed in, and it doesn't say
        assert.ok(fits('bike', v('x', 'Salvage special')) && !fits('air', v('x', 'Salvage special')));
    });

    it('is kept with the place it was set for', () => {
        const value = { for: spacesFor('middle-4', 2), spaces: hq };
        assert.deepEqual(savedSpaces(value, 'middle-4', 2), hq);
        assert.deepEqual([savedSpaces(value, 'high-5', 2), savedSpaces(value, 'middle-4', 3), savedSpaces(null, 'middle-4', 2)], [null, null, null]);
        assert.deepEqual(addSpaces([{ kind: 'bike', count: 1 }], 'any', 2), [{ kind: 'bike', count: 1 }, { kind: 'any', count: 2 }]);
        assert.deepEqual(addSpaces([{ kind: 'any', count: 1 }], 'any', 2), [{ kind: 'any', count: 3 }]);
        const ok = (spaces: unknown) => spacesInput.safeParse({ spaces }).success;
        assert.deepEqual([ok(hq), ok(null), ok([]), ok([{ kind: 'bike', count: 0 }]), ok([{ kind: 'bike', count: 1 }, { kind: 'bike', count: 1 }]), ok([{ kind: 'bike', count: 30 }, { kind: 'any', count: 30 }])], [true, true, true, false, false, false]);
    });
});
