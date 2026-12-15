import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findEntry, KIND_BY_ID, priceText } from './compendium';
import { entryRows, entryText, itemText, plain } from './panel';

describe('the sidebar', () => {
    it('makes the quick reference markup plain', () => {
        assert.equal(plain('Roll `1d10`, **Unconscious** at *1 HP*: see [Ranged](/reference/combat#ranged), {pill|Exotic}.'), 'Roll 1d10, Unconscious at 1 HP: see Ranged, Exotic.');
    });

    it("gives an entry's facts as its table does", () => {
        const pistol = findEntry('weapons', 'heavy-pistol')!;
        const rows = entryRows(pistol, KIND_BY_ID.weapons, priceText(pistol));
        assert.deepEqual(rows[0], ['Type', 'Weapon, Heavy Pistol']);
        assert.ok(rows.some(([label, value]) => label === 'Cost' && value.startsWith('100eb')));
        const text = entryText(pistol, rows);
        assert.match(text, /^Heavy Pistol\nType: Weapon, Heavy Pistol\n/);
        assert.match(text, /\n\nCore weapon type\./);
    });

    it('says what a thing is and how many', () => {
        assert.equal(itemText({ name: 'Grenade', quantity: 3, description: '' }), '3× Grenade');
        assert.equal(itemText({ name: 'Rope', quantity: 1, description: ' for [@Vex](/runners/abc-1) ' }), '1× Rope (for @Vex)');
    });
});
