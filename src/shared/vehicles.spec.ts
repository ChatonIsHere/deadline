import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { fitUpgrade, vehicleStorage } from './vehicles';

describe('what a vehicle has to keep things in', () => {
    const slots = (category: string, upgrades: string[] = [], type = 'land') => vehicleStorage({ category, upgrades, type }).map((s) => s.slot);

    it('is a trunk for anything enclosed', () => {
        for (const c of ['Compact Groundcar', 'Truck & van', 'Punknaught', 'Cabin Cruiser', 'AV-4', 'Helicopter', 'Hearse', '']) assert.deepEqual(slots(c), ['trunk'], c);
        for (const c of ['Superbike', 'Roadbike', 'Scooter', 'Bicycle', 'Jetski', 'Speedboat', 'Gyrocopter', 'Dirt bike']) assert.deepEqual(slots(c), [], c);
        assert.equal(vehicleStorage({ category: 'AV-4', upgrades: [], type: 'air' })[0].name, 'Cargo hold');
    });

    it('is a compartment for each Smuggling Upgrade, bikes too', () => {
        assert.deepEqual(slots('Super Groundcar', ['NOS ×2', 'Smuggling Upgrade ×2']), ['trunk', 'smuggling-1', 'smuggling-2']);
        assert.deepEqual(slots('Compact Groundcar', ['Smuggling Upgrade', 'Smuggling Upgrade (Tech Upgrade: Oversized Weapon)']), ['trunk', 'smuggling-1', 'smuggling-2']);
        assert.deepEqual(slots('Superbike', ['Smuggling Upgrade']), ['smuggling-1']);
        assert.match(vehicleStorage({ category: 'Bicycle', upgrades: ['Smuggling Compartment'], type: 'land' })[0].note, /in the frame/);
    });

    it('counts up when the same upgrade goes on again', () => {
        assert.deepEqual(fitUpgrade(['NOS'], 'Smuggling Upgrade'), ['NOS', 'Smuggling Upgrade']);
        assert.deepEqual(fitUpgrade(['Smuggling Upgrade', 'NOS'], 'Smuggling Upgrade'), ['Smuggling Upgrade ×2', 'NOS']);
        assert.deepEqual(fitUpgrade(['Smuggling Upgrade ×2'], 'Smuggling Upgrade'), ['Smuggling Upgrade ×3']);
    });
});
