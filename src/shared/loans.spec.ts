import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { dueAt, type LoanFacts, reminderKey, reminderStage, standing } from './loans';

const utc = (s: string) => Date.parse(`${s}Z`);
const facts = (patch: Partial<LoanFacts> = {}): LoanFacts => ({
    amount: 1000,
    termMonths: 3,
    repayment: 'monthly',
    startedAt: utc('2027-01-10T15:00:00'),
    tz: 'UTC',
    interest: [],
    repaid: 0,
    owed: 1000,
    ...patch,
});

describe('loan schedule', () => {
    it('falls due at noon on the same day each month, or the last day of a shorter month', () => {
        const start = utc('2027-01-31T09:00:00');
        assert.equal(dueAt(start, 1, 'UTC'), utc('2027-02-28T12:00:00'));
        assert.equal(dueAt(start, 2, 'UTC'), utc('2027-03-31T12:00:00'));
        assert.equal(dueAt(utc('2028-01-31T09:00:00'), 1, 'UTC'), utc('2028-02-29T12:00:00'));
        assert.equal(dueAt(utc('2027-11-15T09:00:00'), 2, 'UTC'), utc('2028-01-15T12:00:00'));
        // On the borrower's clock: noon in Tokyo is 03:00 UTC
        assert.equal(dueAt(utc('2027-01-10T05:00:00'), 1, 'Asia/Tokyo'), utc('2027-02-10T03:00:00'));
    });

    it('splits monthly payments evenly, the last taking the odd eddies, and paying early lowers the later ones', () => {
        const dates = ['2027-02-10', '2027-03-10', '2027-04-10'].map((d) => utc(`${d}T12:00:00`));
        const now = utc('2027-01-20T00:00:00');
        assert.deepEqual(standing(facts(), now), { dueDates: dates, next: { n: 1, at: dates[0], amount: 333 }, overdue: false });
        assert.deepEqual(standing(facts({ repaid: 333, owed: 667 }), now).next, { n: 2, at: dates[1], amount: 333 });
        assert.deepEqual(standing(facts({ repaid: 666, owed: 334 }), now).next, { n: 3, at: dates[2], amount: 334 });
        assert.deepEqual(standing(facts({ repaid: 500, owed: 500 }), now).next, { n: 2, at: dates[1], amount: 166 });
        assert.equal(standing(facts({ repaid: 1000, owed: 0 }), now).next, null);
    });

    it('adds interest to the payment it came before', () => {
        const f = facts({ interest: [{ amount: 100, at: utc('2027-02-01T12:00:00') }], owed: 1100 });
        assert.equal(standing(f, 0).next?.amount, 433);
        // Interest after the last due date is owed straight away
        const late = facts({ interest: [{ amount: 50, at: utc('2027-05-01T12:00:00') }], repaid: 1000, owed: 50 });
        assert.deepEqual(standing(late, 0).next, { n: 3, at: utc('2027-04-10T12:00:00'), amount: 50 });
    });

    it('asks for everything at the end when it is all paid back at the end', () => {
        const f = facts({ repayment: 'end', interest: [{ amount: 100, at: utc('2027-02-01T12:00:00') }], owed: 1100 });
        assert.deepEqual(standing(f, 0).next, { n: 3, at: utc('2027-04-10T12:00:00'), amount: 1100 });
    });

    it('is late a day after it was due, and reminds a week before and on the day', () => {
        const at = utc('2027-02-10T12:00:00');
        const next = { n: 1, at, amount: 333 };
        assert.equal(standing(facts(), at + 86_400_000).overdue, false);
        assert.equal(standing(facts(), at + 86_400_001).overdue, true);
        assert.equal(reminderStage(next, at - 8 * 86_400_000), null);
        assert.equal(reminderStage(next, at - 7 * 86_400_000), 'week');
        assert.equal(reminderStage(next, at), 'day');
        assert.equal(reminderStage(next, at + 86_400_001), 'overdue');
        assert.equal(reminderStage(null, at), null);
        // Keys sort in the order the reminders go
        const keys = [reminderKey(2, 'week'), reminderKey(1, 'overdue'), reminderKey(1, 'week'), reminderKey(10, 'day'), reminderKey(1, 'day')];
        assert.deepEqual([...keys].sort(), ['01:1', '01:2', '01:3', '02:1', '10:2']);
    });
});
