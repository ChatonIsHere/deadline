import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { addSpaces, fits, park, parkWith, shownSpaces, type Parked, savedSpaces, type Spaces, spacesFor, spacesInput } from './parking';
import { VEHICLE_STATS } from './vehicle-models';

const v = (id: string, category: string, type: Parked['type'] = 'land'): Parked => ({ id, category, type });
const car = (id: string) => v(id, 'Compact Groundcar');
const bike = (id: string) => v(id, 'Roadbike');
const av = (id: string) => v(id, 'AV-4', 'air');

/** What park says, shortly: spaces taken in each row, bikes in bigger ones, who's out */
const parks = (rows: Spaces[], vehicles: Parked[]) => {
    const { filled, out } = park(rows, vehicles);
    return { taken: filled.map((f) => f.taken), out, bikes: filled.map((f) => f.bikes && `${f.bikes.parked}/${f.bikes.fit}`) };
};
const taken = (rows: Spaces[], vehicles: Parked[]) => {
    const { bikes: _, ...said } = parks(rows, vehicles);
    return said;
};

describe('parking', () => {
    /** The BLACKOUT HQ's */
    const hq: Spaces[] = [{ kind: 'compact', count: 2 }, { kind: 'bike', count: 2 }, { kind: 'air', count: 1 }];

    it('puts each vehicle where it fits, and says which are left out', () => {
        assert.deepEqual(taken(hq, [car('a'), bike('b'), av('c')]), { taken: [1, 1, 1], out: [] });
        assert.deepEqual(taken(hq, [av('a'), av('b'), v('c', 'Super Groundcar'), v('d', 'Yacht', 'sea')]), { taken: [0, 0, 1], out: ['b', 'c', 'd'] });
        // A third bike takes a car's, which a later car then goes without
        assert.deepEqual(taken(hq, [bike('a'), bike('b'), bike('c'), car('d'), car('e')]), { taken: [2, 2, 0], out: ['e'] });
        assert.deepEqual(taken([], [bike('a')]), { taken: [], out: ['a'] });
    });

    it('fits two bikes in a space for something bigger', () => {
        const one = (kind: Spaces['kind']): Spaces[] => [{ kind, count: 1 }];
        for (const kind of ['compact', 'car', 'truck', 'any'] as const) {
            assert.deepEqual(parks(one(kind), [bike('a')]), { taken: [1], out: [], bikes: ['1/2'] });
            assert.deepEqual(parks(one(kind), [bike('a'), bike('b'), bike('c')]), { taken: [1], out: ['c'], bikes: ['2/2'] });
        }
        assert.deepEqual(parks(one('bike'), [bike('a'), bike('b')]), { taken: [1], out: ['b'], bikes: [null] });
        assert.deepEqual(parks(one('air'), [bike('a')]), { taken: [0], out: ['a'], bikes: [null] });
        // Not with a car in it, whichever came first
        assert.deepEqual(parks(one('car'), [bike('a'), car('b')]), { taken: [1], out: ['b'], bikes: ['1/2'] });
        assert.deepEqual(parks(one('car'), [car('a'), bike('b')]), { taken: [1], out: ['b'], bikes: [null] });
        // Three bikes share up, so the car still gets a space
        assert.deepEqual(parks([{ kind: 'car', count: 2 }, { kind: 'bike', count: 1 }], [bike('a'), bike('b'), bike('c'), car('d')]), { taken: [2, 1], out: [], bikes: ['2/2', null] });
        // The AV keeps to its pad, which leaves the other space for bikes
        assert.deepEqual(parks([{ kind: 'any', count: 1 }, { kind: 'air', count: 1 }], [av('a'), bike('b'), bike('c')]), { taken: [1, 1], out: [], bikes: ['2/2', null] });
        // Spaces set aside for someone are theirs first, and add up with the rest
        const { filled, out } = parkWith([{ kind: 'car', count: 2 }], [{ ...bike('a'), by: 'x' }, { ...bike('b'), by: 'y' }, { ...bike('c'), by: 'y' }], [{ runnerId: 'x', kind: 'car', count: 1 }]);
        assert.deepEqual([filled, out], [[{ taken: 2, bikes: { parked: 3, fit: 4 } }], []]);
    });

    it('shows a space that bikes share as two for roadbikes', () => {
        const shown = (rows: Spaces[], vehicles: Parked[]) => {
            const { filled } = park(rows, vehicles);
            return shownSpaces(rows.map((r, i) => ({ ...r, ...filled[i] }))).map((s) => `${s.kind} ${s.taken}/${s.count}`);
        };
        const five: Spaces[] = [{ kind: 'car', count: 5 }];
        assert.deepEqual(shown(five, [car('a'), car('b'), car('c')]), ['car 3/5']);
        assert.deepEqual(shown(five, [car('a'), car('b'), car('c'), bike('d')]), ['car 3/4', 'bike 1/2']);
        assert.deepEqual(shown(five, [bike('a'), bike('b'), bike('c')]), ['car 0/3', 'bike 3/4']);
        // With the ones that were for roadbikes already
        assert.deepEqual(shown([{ kind: 'bike', count: 1 }, { kind: 'car', count: 2 }], [bike('a'), bike('b')]), ['bike 2/3', 'car 0/1']);
        assert.deepEqual(shown([{ kind: 'any', count: 1 }], [bike('a')]), ['bike 1/2']);
    });

    it('moves one over to make room for another', () => {
        // The car could take either; the van only the one for any vehicle
        assert.deepEqual(taken([{ kind: 'any', count: 1 }, { kind: 'car', count: 1 }], [av('a'), car('b')]), { taken: [1, 1], out: [] });
        assert.deepEqual(taken([{ kind: 'truck', count: 1 }, { kind: 'any', count: 1 }], [car('a'), v('b', 'Truck & van')]), { taken: [1, 1], out: [] });
        assert.deepEqual(taken([{ kind: 'car', count: 1 }, { kind: 'truck', count: 1 }], [v('a', ''), v('b', 'Truck & van'), car('c')]).out.length, 1);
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
