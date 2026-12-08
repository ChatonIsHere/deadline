import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { analyse, blankDesign, buyEverything, changesBetween, craftOf, formatDays, NET_HOUSE, type NetDesign, netDesign, type NetFloor, tierOf } from './net';

const floor = (id: string, items: NetFloor['items'] = [], extra: Partial<NetFloor> = {}): NetFloor => ({ id, items, shared: false, barrier: null, ...extra });

/** The spec's test case: the spec expected 6,340eb before crafted stacked ICE doubled its materials (now 6,380eb) and 35.5 days, passing with ICE sharing on. */
const van: NetDesign = {
    floor0: { node: 'Van', driveIce: 2, how: 'craft' },
    branches: [
        {
            id: 'main',
            from: null,
            floors: [
                floor('f1', [
                    { id: 'wisp', kind: 'ice', ice: 'wisp', how: 'craft' },
                    { id: 'raven', kind: 'ice', ice: 'raven', how: 'craft' },
                ]),
                floor('f2', [
                    { id: 'file', kind: 'file', name: 'Logs', dv: 6 },
                    { id: 'hound', kind: 'ice', ice: 'hellhound', how: 'craft' },
                ]),
                floor(
                    'f3',
                    [
                        { id: 'sec', kind: 'node', name: 'Security', dv: 6 },
                        { id: 'agent', kind: 'node', name: 'Agent', dv: 6 },
                        { id: 'imp', kind: 'demon', demon: 'imp', how: 'craft' },
                    ],
                    { shared: true, barrier: { id: 'pw', dv: 6 } },
                ),
            ],
        },
    ],
    programs: [],
};

describe('NET architecture', () => {
    it('prices the crew van at 6,380eb and 35.5 days (the stacked Wisp and Raven at double materials), passing with ICE sharing on', () => {
        const r = analyse(van, { ...NET_HOUSE, iceSharing: true }, { vehicle: true });
        assert.deepEqual(r.issues, []);
        assert.equal(r.total, 6_380);
        assert.equal(r.purchase, 5_500);
        assert.equal(r.materials, 880);
        assert.equal(r.days, 35.5);
        assert.equal(formatDays(r.days), '35.5 days');
        assert.equal(r.lines.find((l) => l.key === 'item:pw')?.floor, '2–3');
    });

    it('fails check 4 on the van with ICE sharing off', () => {
        const r = analyse(van, { ...NET_HOUSE, iceSharing: false }, { vehicle: true });
        assert.deepEqual(
            r.issues.map((i) => [i.check, i.floorId]),
            [[4, 'f2']],
        );
    });

    it('prices floors at their own tier, or all at the top tier by RAW', () => {
        const design = blankDesign(false);
        design.branches[0].floors = Array.from({ length: 7 }, (_, i) => floor(`f${i}`));
        assert.equal(analyse(design, NET_HOUSE, { vehicle: false }).purchase, 6 * 1_000 + 5_000);
        assert.equal(analyse(design, { ...NET_HOUSE, tieredPricing: false }, { vehicle: false }).purchase, 7 * 5_000);
        assert.equal(tierOf(13).nodes, null);
    });

    it('caps a vehicle at 6 floors and checks nodes, demons and branches', () => {
        const design = blankDesign(true);
        design.branches[0].floors = Array.from({ length: 7 }, (_, i) => floor(`f${i}`, [{ id: `n${i}`, kind: 'node', name: '', dv: 6 }]));
        design.branches[0].floors[0].items.push({ id: 'd1', kind: 'demon', demon: 'imp', how: 'buy' }, { id: 'd2', kind: 'demon', demon: 'imp', how: 'buy' });
        design.branches.push({ id: 'side', from: 2, floors: [floor('s1')] });
        const checks = new Set(analyse(design, NET_HOUSE, { vehicle: true }).issues.map((i) => i.check));
        assert.deepEqual([...checks].sort(), [1, 2, 6, 7]);
    });

    it('asks for the shared-floor upgrade before two nodes go on one floor', () => {
        const design = blankDesign(false);
        design.branches[0].floors[0].items = [
            { id: 'a', kind: 'node', name: '', dv: 6 },
            { id: 'b', kind: 'node', name: '', dv: 6 },
        ];
        assert.deepEqual(
            analyse(design, NET_HOUSE, { vehicle: false }).issues.map((i) => i.check),
            [3],
        );
        design.branches[0].floors[0].shared = true;
        assert.deepEqual(analyse(design, NET_HOUSE, { vehicle: false }).issues, []);
    });

    it('takes a Password before floor 1, and a File beside a Control Node with the shared-floor upgrade', () => {
        const design = blankDesign(false);
        design.branches[0].floors[0] = floor('f1', [
            { id: 'n', kind: 'node', name: 'Cameras', dv: 6 },
            { id: 'f', kind: 'file', name: 'Logs', dv: 6 },
        ], { barrier: { id: 'pw', dv: 8 } });
        const issues = () => analyse(design, NET_HOUSE, { vehicle: false }).issues.map((i) => i.text);
        assert.deepEqual(issues(), ['Floor 1 needs the shared-floor upgrade to hold a Control Node and a File.']);
        design.branches[0].floors[0].shared = true;
        assert.deepEqual(issues(), []);
        assert.equal(analyse(design, NET_HOUSE, { vehicle: false }).lines.find((l) => l.key === 'item:pw')?.floor, 'entry–1');
        design.branches[0].floors[0].items.push({ id: 'f2', kind: 'file', name: 'More', dv: 6 });
        assert.deepEqual(issues(), ['Floor 1 holds 1 Control Node and 2 Files. Two at most, with the shared-floor upgrade.']);
    });

    it('crafts Control Nodes, Files and Passwords at their DV price when picked, and buys them otherwise', () => {
        const design = blankDesign(false);
        design.branches[0].floors[0] = floor('f1', [{ id: 'n', kind: 'node', name: 'Cameras', dv: 6, how: 'craft' }], { barrier: { id: 'pw', dv: 8, how: 'craft' } });
        design.branches[0].floors[1] = floor('f2', [{ id: 'f', kind: 'file', name: 'Logs', dv: 10 }]);
        const lines = analyse(design, NET_HOUSE, { vehicle: false }).lines;
        const line = (key: string) => lines.find((l) => l.key === key)!;
        // 500eb is Expensive: a week and 100eb of materials; 1,000eb Very Expensive: two weeks and 500eb
        assert.deepEqual([line('item:n').how, line('item:n').cost, line('item:n').craft?.days], ['craft', 100, 7]);
        assert.deepEqual([line('item:pw').how, line('item:pw').cost, line('item:pw').craft?.days], ['craft', 500, 14]);
        // A design from before the choice has none: bought
        assert.deepEqual([line('item:f').how, line('item:f').cost], ['buy', 5_000]);
        const bought = analyse(buyEverything(design), NET_HOUSE, { vehicle: false, buyOnly: true });
        assert.deepEqual(bought.lines.filter((l) => l.how === 'craft'), []);
    });

    it('doubles and triples bought Black ICE stacked on a floor', () => {
        const design = blankDesign(false);
        design.branches[0].floors[0].items = [
            { id: 'a', kind: 'ice', ice: 'asp', how: 'buy' },
            { id: 'b', kind: 'ice', ice: 'asp', how: 'buy' },
        ];
        assert.equal(analyse(design, NET_HOUSE, { vehicle: false }).purchase, 3_000 + 2 * 200);
    });

    it('doubles and triples the materials of crafted Black ICE stacked on a floor', () => {
        const design = blankDesign(false);
        design.branches[0].floors[0].items = [
            { id: 'a', kind: 'ice', ice: 'asp', how: 'craft' },
            { id: 'b', kind: 'ice', ice: 'asp', how: 'craft' },
            { id: 'c', kind: 'ice', ice: 'asp', how: 'craft' },
        ];
        // Asp is 100eb, Premium: 50eb of materials each, tripled
        const report = analyse(design, NET_HOUSE, { vehicle: false });
        assert.equal(report.materials, 3 * 3 * 50);
        assert.match(report.lines.find((l) => l.key === 'item:a')!.label, /3 stacked, ×3 materials/);
    });

    it('prices only what was added since it was bought, and blocks new floors by RAW', () => {
        const bought = blankDesign(false);
        const now = structuredClone(bought);
        now.branches[0].floors.push(floor('new'));
        assert.equal(analyse(now, NET_HOUSE, { vehicle: false, bought }).sinceBought, 1_000);
        assert.deepEqual(
            analyse(now, { ...NET_HOUSE, addFloorsLater: false }, { vehicle: false, bought }).issues.map((i) => i.check),
            [1],
        );
    });

    it('works out crafting and chances like the spec', () => {
        assert.deepEqual(craftOf(10_000), { category: 'Super Luxury', dv: 29, days: 28, materials: 5_000 });
    });

    it('lists what changed between two versions, with what each costs', () => {
        const before = blankDesign(false);
        before.branches[0].floors[0].items = [{ id: 'f', kind: 'file', name: 'Logs', dv: 6 }];
        const after = structuredClone(before);
        after.branches[0].floors[0].items = [{ id: 'f', kind: 'file', name: 'Logs', dv: 8 }];
        after.branches[0].floors[1].items = [{ id: 'h', kind: 'ice', ice: 'hellhound', how: 'craft' }];
        after.branches[0].floors.splice(2, 1);
        const changes = changesBetween(analyse(before, NET_HOUSE, { vehicle: false }), analyse(after, NET_HOUSE, { vehicle: false }));
        assert.deepEqual(
            changes.map((c) => [c.kind, c.label, c.cost, c.days]),
            [
                ['changed', 'File DV8: Logs', 500, 0],
                ['added', 'Hellhound (crafted)', 100, 7],
                ['removed', 'Floor 3', -1_000, -0],
            ],
        );
    });

    it('reads a saved design back', () => {
        assert.deepEqual(netDesign.parse(van), van);
        assert.throws(() => netDesign.parse({ ...van, branches: [] }));
    });
});
