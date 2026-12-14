import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { LiveTopic } from '../shared/schemas';
import { whatChanged } from './changes';
import { LiveService, merge } from './live.service';

describe('LiveService viewing', () => {
    it('counts every chat a page has in view, across its pages, until it says otherwise', () => {
        const live = new LiveService();
        live.setViewing('s1', 'a', ['c1', 'c2']);
        live.setViewing('s2', 'a', ['c3']);
        assert.deepEqual(['c1', 'c2', 'c3', 'c4'].map((c) => live.isViewing('a', c)), [true, true, true, false]);
        assert.equal(live.isViewing('b', 'c1'), false);
        live.setViewing('s1', 'a', ['c2']);
        assert.deepEqual(['c1', 'c2'].map((c) => live.isViewing('a', c)), [false, true]);
        live.setViewing('s1', 'a', []);
        live.setViewing('s2', 'a', []);
        assert.equal(live.isViewing('a', 'c3'), false);
    });
});

describe('what a write changed', () => {
    const w = (operation: string, args: unknown, result: unknown = undefined) => ({ operation, args, result });

    it("refreshes only a runner's own page when only their private columns change", () => {
        const c = whatChanged('Runner', w('update', { where: { id: 'r1' }, data: { humanity: 30, ip: { increment: 2 } } }, { id: 'r1', humanity: 30 }));
        assert.deepEqual(c, { topics: [], lists: [], records: [['runners', 'r1']] });
    });

    it('refreshes everywhere a runner shows when their card changes', () => {
        const c = whatChanged('Runner', w('update', { where: { id: 'r1' }, data: { handle: 'Vex' } }, { id: 'r1' }));
        assert.deepEqual(c?.topics, ['runners', 'fixers', 'gigs', 'crews']);
    });

    it('adds the fixer list for an office, and every runner page for a change to all of them', () => {
        assert.deepEqual(whatChanged('Runner', w('update', { where: { id: 'r1' }, data: { officeLocation: 'Afterlife' } }, { id: 'r1' })), { topics: [], lists: ['fixers'], records: [['runners', 'r1']] });
        assert.deepEqual(whatChanged('Runner', w('updateMany', { where: { status: 'active' }, data: { downtimeGrantedFor: '2077-01' } }, { count: 9 }))?.topics, ['runners']);
    });

    it('refreshes everywhere when a write reaches other tables through a relation', () => {
        const c = whatChanged('Runner', w('update', { where: { id: 'r1' }, data: { humanity: 30, memberships: { create: { crewId: 'c1' } } } }, { id: 'r1' }));
        assert.deepEqual(c?.topics, ['runners', 'fixers', 'gigs', 'crews']);
    });

    it("pins a downtime entry to its runner, from what it was made with or the row that came back", () => {
        assert.deepEqual(whatChanged('DowntimeEntry', w('create', { data: { runnerId: 'r1', dt: 7 } }, { id: 'd1', runnerId: 'r1' }))?.records, [['runners', 'r1']]);
        assert.deepEqual(whatChanged('DowntimeEntry', w('delete', { where: { id: 'd1' } }, { id: 'd1', runnerId: 'r2' }))?.records, [['runners', 'r2']]);
        assert.deepEqual(whatChanged('DowntimeEntry', w('createMany', { data: [{ runnerId: 'r1' }, { runnerId: 'r3' }] }, { count: 2 }))?.records, [['runners', 'r1'], ['runners', 'r3']]);
        // Deleted by filter with nothing to go on: every runner page
        assert.deepEqual(whatChanged('DowntimeEntry', w('deleteMany', { where: { createdAt: { lt: new Date() } } }, { count: 3 }))?.topics, ['runners']);
    });

    it('pins a slot to its gig, runner and crew, but not when it changes hands', () => {
        assert.deepEqual(whatChanged('GigSlot', w('update', { where: { id: 's1' }, data: { state: 'confirmed' } }, { id: 's1', gigId: 'g1', runnerId: 'r1', crewId: null })), {
            topics: [],
            lists: ['gigs'],
            records: [
                ['gigs', 'g1'],
                ['runners', 'r1'],
            ],
        });
        assert.deepEqual(whatChanged('GigSlot', w('update', { where: { id: 's1' }, data: { runnerId: null } }, { id: 's1', gigId: 'g1', runnerId: null, crewId: null }))?.topics, ['gigs', 'runners', 'crews']);
    });

    it('reads compound keys, and ignores a NOT', () => {
        assert.deepEqual(whatChanged('CrewMember', w('delete', { where: { crewId_runnerId: { crewId: 'c1', runnerId: 'r1' } } }, { count: 1 }))?.records, [['crews', 'c1'], ['runners', 'r1']]);
        assert.deepEqual(whatChanged('CrewPrisoner', w('deleteMany', { where: { NOT: { crewId: 'c1' } } }, { count: 1 }))?.topics, ['crews']);
    });

    it("keeps gig details to the gig, and its name to everywhere it's listed", () => {
        assert.deepEqual(whatChanged('Gig', w('update', { where: { id: 'g1' }, data: { remindedSoon: true } }, { id: 'g1' })), { topics: [], lists: ['gigs'], records: [['gigs', 'g1']] });
        assert.deepEqual(whatChanged('Gig', w('update', { where: { id: 'g1' }, data: { status: 'open' } }, { id: 'g1' }))?.topics, ['gigs', 'runners', 'fixers', 'crews']);
    });

    it('says nothing for tables no page shows to everyone', () => {
        assert.equal(whatChanged('BankEntry', w('create', { data: {} })), null);
        assert.equal(whatChanged('ChatMessage', w('create', { data: {} })), null);
    });
});

describe('merging changes', () => {
    it('lets a whole topic cover its records and lists, and drops repeats', () => {
        const out = merge([
            { topics: [], lists: ['gigs'], records: [['gigs', 'g1'], ['runners', 'r1']] },
            { topics: ['gigs'], lists: [], records: [['runners', 'r1']] },
        ]);
        assert.deepEqual(out, { topics: ['gigs'], lists: [], records: [['runners', 'r1']] });
        assert.equal(merge([]), null);
    });

    it('refreshes the whole topic past a few dozen records', () => {
        const many = Array.from({ length: 50 }, (_, i) => ({ topics: [], lists: [], records: [['runners', `r${i}`]] as [LiveTopic, string][] }));
        assert.deepEqual(merge(many), { topics: ['runners'], lists: [], records: [] });
    });
});

describe('LiveService sending', () => {
    it("holds a request's writes until it's answered, then sends them at once; later writes wait as usual", async () => {
        const sent: unknown[] = [];
        const live = new LiveService();
        live.attach({ to: () => ({ emit: (_e: string, payload: unknown) => sent.push(payload) }) });
        const { held } = live.hold(() => live.changed('DowntimeEntry', { operation: 'create', args: { data: { runnerId: 'r1' } }, result: undefined }));
        assert.equal(sent.length, 0);
        live.release(held);
        assert.deepEqual(sent, [{ topics: [], lists: [], records: [['runners', 'r1']] }]);
    });
});
