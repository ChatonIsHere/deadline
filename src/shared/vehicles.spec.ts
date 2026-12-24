import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { upgradeLimit } from './vehicle-models';
import { fittedCount, fitUpgrade, joinUpgrades, lessUpgrade, upgradeText, vehicleStorage } from './vehicles';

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
        assert.deepEqual(fitUpgrade(['Bulletproof Glass'], 'Bulletproof Glass'), ['Bulletproof Glass ×2']);
        assert.deepEqual([lessUpgrade('NOS ×3'), lessUpgrade('NOS ×2'), lessUpgrade('NOS')], ['NOS ×2', 'NOS', null]);
        assert.equal(fittedCount(['Onboard Machine Gun ×2 (Autoloader)', 'Onboard Machine Gun'], 'Onboard Machine Gun'), 3);
        // What a model comes with doesn't list the same thing twice
        assert.deepEqual(joinUpgrades(['Bulletproof Glass', 'NOS ×3'], ['Bulletproof Glass ×2', 'NOS', 'Heavy Chassis']), ['Bulletproof Glass ×2', 'NOS ×3', 'Heavy Chassis']);
    });

    it("says what Bulletproof Glass's HP is", () => {
        assert.equal(upgradeText('Bulletproof Glass', 'Superbike'), 'Bulletproof Glass (Thin, 15 HP)');
        for (const u of ['Bulletproof Glass ×2', 'Bulletproof Glass (30 HP)', 'bulletproof glass x2']) assert.match(upgradeText(u, 'Compact Groundcar'), /^bulletproof glass ×2 \(Thick, 30 HP\)$/i);
        assert.equal(upgradeText('Bulletproof Glass', 'Bicycle'), 'Bulletproof Glass (7 HP)');
        assert.equal(upgradeText('NOS ×2', 'Superbike'), 'NOS ×2');
        assert.equal(upgradeText('Reinforced Hull/Tires', ''), 'Reinforced Hull/Tires');
    });

    it('takes as many as the books say', () => {
        const car = 'Compact Groundcar';
        assert.deepEqual(['Bulletproof Glass', 'NOS', 'Smuggling Upgrade', 'Heavy Chassis', 'Homemade Horn'].map((u) => upgradeLimit(u, car)), [2, Infinity, Infinity, 1, Infinity]);
        assert.deepEqual([upgradeLimit('Smuggling Upgrade', 'Superbike'), upgradeLimit('Bulletproof Glass', 'Bicycle'), upgradeLimit('Housing Capacity', 'Yacht'), upgradeLimit('Housing Capacity', car), upgradeLimit('Armor', 'Punknaught')], [1, 1, Infinity, 1, 2]);
    });
});
