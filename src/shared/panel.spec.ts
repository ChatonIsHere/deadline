import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { findEntry, KIND_BY_ID, priceText } from './compendium';
import { entryCard, entryRows, entryText, gigCard, gigText, itemText, plain, roll20Card } from './panel';

describe('the Roll20 panel', () => {
    it('makes the quick reference markup plain', () => {
        assert.equal(plain('Roll `1d10`, **Unconscious** at *1 HP*: see [Ranged](/reference/combat#ranged), {pill|Exotic}.'), 'Roll 1d10, Unconscious at 1 HP: see Ranged, Exotic.');
    });

    it("writes Roll20's default template, rolling dice and keeping braces and new lines from ending it early", () => {
        assert.equal(roll20Card('Heavy Pistol', [['Damage', '3d6'], ['Bonus', '2d6 + 2'], ['ROF', '2'], ['Empty', ' ']]), '&{template:default} {{name=Heavy Pistol}} {{Damage=[[3d6]]}} {{Bonus=[[2d6+2]]}} {{ROF=2}}');
        assert.equal(roll20Card('a}}b', [['Notes', 'one\n\ntwo {{x}} [[1d6]]']]), '&{template:default} {{name=a} }b}} {{Notes=one two { {x} } [ [1d6] ]}}');
    });

    it("gives an entry's facts as its table does, as text and as a card", () => {
        const pistol = findEntry('weapons', 'heavy-pistol')!;
        const rows = entryRows(pistol, KIND_BY_ID.weapons, priceText(pistol));
        assert.deepEqual(rows[0], ['Type', 'Weapon, Heavy Pistol']);
        assert.ok(rows.some(([label, value]) => label === 'Cost' && value.startsWith('100eb')));
        const text = entryText(pistol, rows);
        assert.match(text, /^Heavy Pistol\nType: Weapon, Heavy Pistol\n/);
        assert.match(text, /\n\nCore weapon type\./);
        const card = entryCard(pistol, rows);
        assert.match(card, /^&\{template:default\} \{\{name=Heavy Pistol\}\} \{\{Type=Weapon, Heavy Pistol\}\}/);
        assert.match(card, /\[\[3d6\]\]/);
        assert.ok(!card.includes('\n'));
    });

    it('says what a thing is and how many', () => {
        assert.equal(itemText({ name: 'Grenade', quantity: 3, description: '' }), '3× Grenade');
        assert.equal(itemText({ name: 'Rope', quantity: 1, description: ' for [@Vex](/runners/abc-1) ' }), '1× Rope (for @Vex)');
    });

    it("gives a gig's brief and the objectives a player can read", () => {
        const gig = {
            name: 'The Konpeki Job',
            location: 'Konpeki Plaza',
            brief: 'In and out.\n\n\n\nNo noise.',
            primaryObjective: ['Get the chip'],
            objectives: [
                { text: 'No alarms', bonus: 500, each: false, hidden: false, secret: false },
                { text: '', bonus: null, each: false, hidden: true, secret: true },
                { text: 'Each guard', bonus: 50, each: true, hidden: false, secret: false },
            ],
        };
        assert.equal(gigText(gig), 'The Konpeki Job\nWhere: Konpeki Plaza\n\nIn and out.\n\nNo noise.\n\nObjectives:\n- Get the chip\n- No alarms (+500eb)\n- Each guard (+50eb each)');
        assert.equal(gigCard(gig), '&{template:default} {{name=The Konpeki Job}} {{Where=Konpeki Plaza}} {{Objectives=Get the chip; No alarms (+500eb); Each guard (+50eb each)}}');
        assert.equal(gigText({ ...gig, location: '', objectives: [], primaryObjective: [] }), 'The Konpeki Job\n\nIn and out.\n\nNo noise.');
    });
});
