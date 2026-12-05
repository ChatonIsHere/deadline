import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dueAt, type LoanFacts, reminderKey, reminderStage, standing, weeksPassed } from './loans';

const utc = (s: string) => Date.parse(`${s}Z`);
const facts = (patch: Partial<LoanFacts> = {}): LoanFacts => ({
    amount: 1000,
    termWeeks: 3,
    repayment: 'weekly',
    startedAt: utc('2027-01-10T15:00:00'),
    tz: 'UTC',
    interest: [],
    repaid: 0,
    owed: 1000,
    ...patch,
});

describe('loan schedule', () => {
    it('falls due at noon each week on the day it started, across months, years and clock changes', () => {
        const start = utc('2027-01-10T09:00:00');
        assert.equal(dueAt(start, 1, 'UTC'), utc('2027-01-17T12:00:00'));
        assert.equal(dueAt(start, 2, 'UTC'), utc('2027-01-24T12:00:00'));
        assert.equal(dueAt(utc('2027-01-28T09:00:00'), 1, 'UTC'), utc('2027-02-04T12:00:00'));
        assert.equal(dueAt(utc('2027-12-30T09:00:00'), 1, 'UTC'), utc('2028-01-06T12:00:00'));
        // On the borrower's clock: noon in Tokyo is 03:00 UTC, and London's noon is 11:00 UTC once the clocks go forward
        assert.equal(dueAt(utc('2027-01-10T05:00:00'), 1, 'Asia/Tokyo'), utc('2027-01-17T03:00:00'));
        assert.equal(dueAt(utc('2027-03-22T09:00:00'), 1, 'Europe/London'), utc('2027-03-29T11:00:00'));
    });

    it('counts the weeks turned over, each at noon on its day', () => {
        const start = utc('2027-01-10T15:00:00');
        assert.equal(weeksPassed(start, utc('2027-01-17T11:59:00'), 'UTC'), 0);
        assert.equal(weeksPassed(start, utc('2027-01-17T12:00:00'), 'UTC'), 1);
        assert.equal(weeksPassed(start, utc('2027-01-31T12:00:00'), 'UTC'), 3);
        assert.equal(weeksPassed(start, start, 'UTC'), 0);
    });

    it('splits weekly payments evenly, the last taking the odd eddies, and paying early lowers the later ones', () => {
        const dates = ['2027-01-17', '2027-01-24', '2027-01-31'].map((d) => utc(`${d}T12:00:00`));
        const now = utc('2027-01-12T00:00:00');
        assert.deepEqual(standing(facts(), now), { dueDates: dates, next: { n: 1, at: dates[0], amount: 333 }, overdue: false });
        assert.deepEqual(standing(facts({ repaid: 333, owed: 667 }), now).next, { n: 2, at: dates[1], amount: 333 });
        assert.deepEqual(standing(facts({ repaid: 666, owed: 334 }), now).next, { n: 3, at: dates[2], amount: 334 });
        assert.deepEqual(standing(facts({ repaid: 500, owed: 500 }), now).next, { n: 2, at: dates[1], amount: 166 });
        assert.equal(standing(facts({ repaid: 1000, owed: 0 }), now).next, null);
    });

    it('adds interest to the payment it came before', () => {
        const f = facts({ interest: [{ amount: 100, at: utc('2027-01-14T12:00:00') }], owed: 1100 });
        assert.equal(standing(f, 0).next?.amount, 433);
        // Interest after the last due date is owed straight away
        const late = facts({ interest: [{ amount: 50, at: utc('2027-02-10T12:00:00') }], repaid: 1000, owed: 50 });
        assert.deepEqual(standing(late, 0).next, { n: 3, at: utc('2027-01-31T12:00:00'), amount: 50 });
    });

    it('asks for everything at the end when it is all paid back at the end', () => {
        const f = facts({ repayment: 'end', interest: [{ amount: 100, at: utc('2027-01-14T12:00:00') }], owed: 1100 });
        assert.deepEqual(standing(f, 0).next, { n: 3, at: utc('2027-01-31T12:00:00'), amount: 1100 });
    });

    it('is late a day after it was due, and reminds the day before and on the day', () => {
        const at = utc('2027-01-17T12:00:00');
        const next = { n: 1, at, amount: 333 };
        assert.equal(standing(facts(), at + 86_400_000).overdue, false);
        assert.equal(standing(facts(), at + 86_400_001).overdue, true);
        assert.equal(reminderStage(next, at - 86_400_001), null);
        assert.equal(reminderStage(next, at - 86_400_000), 'soon');
        assert.equal(reminderStage(next, at), 'day');
        assert.equal(reminderStage(next, at + 86_400_001), 'overdue');
        assert.equal(reminderStage(null, at), null);
        // Keys sort in the order the reminders go
        const keys = [reminderKey(2, 'soon'), reminderKey(1, 'overdue'), reminderKey(1, 'soon'), reminderKey(10, 'day'), reminderKey(1, 'day')];
        assert.deepEqual([...keys].sort(), ['001:1', '001:2', '001:3', '002:1', '010:2']);
    });
});
