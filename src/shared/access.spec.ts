import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { accessInput, type AccessRule, crewRights, readRules, renameRanks, rightsOf, ruleProblem, withoutRunner } from './access';

const member = (id: string, rank: string, role = 'Solo', extraRoles: string[] = []) => ({ id, rank, role, extraRoles, ownerId: `player-${id}` });
const crew = { ranks: ['Boss', 'Runner', 'Kid'], members: [member('boss', 'Boss'), member('vex', 'Runner', 'Solo', ['Medtech']), member('moth', 'Kid', 'Netrunner')] };
const as = (id: string, isAdmin = false) => ({ id: `player-${id}`, isAdmin });
const can = (id: string, rules: AccessRule[]) =>
    Object.entries(crewRights(as(id), crew, rules))
        .filter(([, yes]) => yes)
        .map(([grant]) => grant)
        .join(' ');

describe('access', () => {
    it('lets founders and admins do everything, and nobody else anything without a rule', () => {
        assert.equal(can('boss', []), 'see store take manage');
        assert.equal(crewRights(as('someone', true), crew, []).manage, true);
        assert.equal(can('vex', []), '');
        assert.equal(can('outsider', [{ to: 'everyone', can: ['see'] }]), '');
    });

    it('adds up what the rules give: everyone, a rank, a role (any of them) and one runner', () => {
        const rules: AccessRule[] = [
            { to: 'everyone', can: ['store'] },
            { to: 'role:Medtech', can: ['see'] },
            { to: 'runner:vex', can: ['take'] },
            { to: 'rank:Kid', can: ['see'] },
        ];
        assert.equal(can('vex', rules), 'see store take');
        assert.equal(can('moth', rules), 'see store');
        // A player with both
        assert.equal(rightsOf(rules, crew.members.slice(1)).take, true);
    });

    it('takes what something needs as read: taking is seeing, managing is all of it, storing stands alone', () => {
        assert.equal(can('vex', [{ to: 'everyone', can: ['take'] }]), 'see take');
        assert.equal(can('vex', [{ to: 'everyone', can: ['manage'] }]), 'see store take manage');
        assert.equal(can('vex', [{ to: 'everyone', can: ['store'] }]), 'store');
    });

    it('saves one rule for each, without the empty ones, and reads only what makes sense', () => {
        const sent = accessInput.parse([
            { to: 'everyone', can: [] },
            { to: 'rank:Kid', can: ['see'] },
            { to: 'rank:Kid', can: ['take'] },
        ]);
        assert.deepEqual(sent, [{ to: 'rank:Kid', can: ['see', 'take'] }]);
        assert.throws(() => accessInput.parse([{ to: 'nobody', can: ['see'] }]));
        assert.deepEqual(readRules([{ to: 'everyone', can: ['see', 'fly'] }, { to: 'x', can: ['see'] }, 3, null]), [{ to: 'everyone', can: ['see'] }]);
        assert.deepEqual(readRules('no'), []);
    });

    it('says when a rule is for someone who is not there', () => {
        const rule = (to: string): AccessRule[] => [{ to, can: ['see'] }];
        for (const to of ['everyone', 'rank:Kid', 'role:Tech', 'runner:vex']) assert.equal(ruleProblem(crew, rule(to)), null);
        assert.match(ruleProblem(crew, rule('rank:Boss'))!, /always/);
        assert.match(ruleProblem(crew, rule('rank:Gone'))!, /no Gone rank/);
        assert.match(ruleProblem(crew, rule('role:Baker'))!, /no Baker role/);
        assert.match(ruleProblem(crew, rule('runner:zed'))!, /isn't in the crew/);
    });

    it('follows renamed ranks, and drops removed ones and the new top one', () => {
        const rules: AccessRule[] = [
            { to: 'everyone', can: ['see'] },
            { to: 'rank:Runner', can: ['take'] },
            { to: 'rank:Kid', can: ['store'] },
        ];
        assert.deepEqual(renameRanks(rules, new Map([['Boss', 'Boss'], ['Runner', 'Crew']]), 'Boss'), [
            { to: 'everyone', can: ['see'] },
            { to: 'rank:Crew', can: ['see', 'take'] },
        ]);
        assert.deepEqual(renameRanks(rules, new Map([['Runner', 'Runner'], ['Kid', 'Kid']]), 'Runner').map((r) => r.to), ['everyone', 'rank:Kid']);
        assert.deepEqual(withoutRunner([{ to: 'runner:vex', can: ['see'] }, { to: 'runner:moth', can: ['see'] }], 'vex').map((r) => r.to), ['runner:moth']);
    });
});
