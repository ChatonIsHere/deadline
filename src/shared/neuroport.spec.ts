import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { BARE_NEUROPORT, type NeuroportDesign, neuroportDesign, neuroportInput, type NeuroportPart, neuroportReport, newPart, type Passwall, savedNeuroport } from './neuroport';

const wall = (o: Partial<Passwall> = {}): Passwall => ({ ...(newPart('self-ice') as Passwall), ...o });
const hound = (): NeuroportPart => ({ ...newPart('deck'), ice: 'hellhound' }) as NeuroportPart;
/** The floors and Passwalls as the reference writes them */
const read = (d: NeuroportDesign) => neuroportReport(d).rows.map((r) => (r.type === 'passwall' ? `Passwall DV${r.dv}` : `${r.number} ${r.contents[0].text}${r.dv ? ` DV${r.dv}` : ''}`));
const design = (...parts: NeuroportPart[]): NeuroportDesign => ({ parts, deck: true });

describe("a Neuroport's NET Architecture", () => {
    it('is one floor with nothing added: the Holophone and the Quickhack node', () => {
        const { rows, floors, total } = neuroportReport(BARE_NEUROPORT);
        assert.deepEqual(rows, [{ id: 'bottom', type: 'floor', number: 1, dv: 10, contents: [{ text: 'Control Node: Holophone', tone: 'plain' }, { text: 'Quickhack node', tone: 'plain' }] }]);
        assert.equal(floors, 1);
        assert.equal(total, 0);
    });

    it('stacks a Passwall for each Self-ICE, all harder with each one', () => {
        assert.deepEqual(read(design(wall())), ['Passwall DV6', '1 Control Node: Holophone DV10']);
        assert.deepEqual(read(design(wall(), wall())), ['Passwall DV8', 'Passwall DV8', '1 Control Node: Holophone DV10']);
        assert.deepEqual(read(design(wall(), wall(), wall())), ['Passwall DV10', 'Passwall DV10', 'Passwall DV10', '1 Control Node: Holophone DV10']);
    });

    it('counts an Integrated Netstation as Self-ICE', () => {
        const d = design(wall(), wall({ from: 'netstation' }));
        assert.equal(neuroportReport(d).breachDv, 8);
        assert.equal(neuroportReport(d).total, 5500);
        assert.equal(neuroportDesign.safeParse(design(wall({ from: 'netstation' }), wall({ from: 'netstation' }))).success, false);
        assert.equal(neuroportDesign.safeParse(design(wall(), wall(), wall(), wall({ from: 'netstation' }))).success, false);
    });

    it("borrows the deck's Black ICE only while it's connected, wherever its owner puts it", () => {
        const d = design(wall(), hound(), wall());
        assert.deepEqual(read(d), ['Passwall DV8', '1 Hellhound', 'Passwall DV8', '2 Control Node: Holophone DV10']);
        assert.deepEqual(read({ ...d, deck: false }), ['Passwall DV8', 'Passwall DV8', '1 Control Node: Holophone DV10']);
        // It's the deck's, not bought for the Neuroport
        assert.equal(neuroportReport(d).total, 1000);
    });

    it('puts a Firewall Port in front of its Passwall or behind it', () => {
        const d = (side: 'front' | 'behind', ice: string | null = 'raven') => design(wall({ firewall: { ice, side } }));
        assert.deepEqual(read(d('front')), ['1 Raven', 'Passwall DV6', '2 Control Node: Holophone DV10']);
        assert.deepEqual(read(d('behind')), ['Passwall DV6', '1 Raven', '2 Control Node: Holophone DV10']);
        assert.deepEqual(read(d('behind', null)), ['Passwall DV6', '1 Empty', '2 Control Node: Holophone DV10']);
        assert.equal(neuroportReport(d('front')).total, 1550);
    });

    it('gives each synced drone a Control Node, for one headset', () => {
        const drone = (name: string): NeuroportPart => ({ ...newPart('camlink'), name }) as NeuroportPart;
        const d = design(drone('Bee'), drone(''));
        assert.deepEqual(read(d), ['1 Control Node: Bee', '2 Control Node: drone', '3 Control Node: Holophone DV10']);
        assert.equal(neuroportReport(d).total, 1000);
    });

    it('reads what was saved, and anything else as a bare one', () => {
        const d = design(wall(), hound());
        assert.deepEqual(savedNeuroport(JSON.parse(JSON.stringify(d))), d);
        assert.deepEqual(savedNeuroport(null), BARE_NEUROPORT);
        assert.deepEqual(savedNeuroport({ parts: [{ id: 'x', kind: 'deck', ice: 'godzilla' }], deck: true }), BARE_NEUROPORT);
        assert.equal(neuroportInput.safeParse({}).success, false);
        assert.equal(neuroportInput.safeParse({ on: false }).success, true);
    });
});
