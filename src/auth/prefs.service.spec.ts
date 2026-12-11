import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { availabilityInput, DEFAULT_PINS, NOTIFY_DEFAULTS } from '../shared/schemas';
import { TOUR_PARTS } from '../shared/tour';
import { PrefsService } from './prefs.service';

describe('PrefsService', () => {
    let prefs: PrefsService;

    beforeEach(async () => {
        await emptyDb();
        prefs = new PrefsService(prisma);
    });

    after(() => prisma.$disconnect());

    it('needs a runner before setup ends, unless an admin', async () => {
        await assert.rejects(prefs.finishSetup('a', false, { timezone: 'Europe/London', reminders: true }), /Make a runner first/);
        assert.equal(await prefs.setUp('a'), false);

        await prisma.runner.create({ data: { handle: 'Vex', slug: 'vex', role: 'Solo', ownerId: 'a' } });
        await prefs.finishSetup('a', false, { timezone: 'Europe/London', reminders: false });
        assert.equal(await prefs.setUp('a'), true);
        assert.deepEqual(await prefs.get('a'), { reminders: false, playerView: false, timezone: 'Europe/London', notify: NOTIFY_DEFAULTS, infiniteScroll: false, gifs: false, quinnDice: false, oneTapHustle: false, pins: DEFAULT_PINS });

        await prefs.finishSetup('admin', true, { timezone: 'America/New_York', reminders: true });
        assert.equal(await prefs.setUp('admin'), true);
    });

    it('starts with the default pins, then keeps the list given, in order, each link once', async () => {
        assert.deepEqual((await prefs.get('a')).pins, DEFAULT_PINS);
        const bank = { to: '/runners/gato/bank', label: 'Gato: Banking', tag: 'TAB' };
        const gigs = { to: '/gigs', label: 'Gigs', tag: 'PAGE' };
        await prefs.set('a', { pins: [bank, gigs, { ...bank, label: 'again' }] });
        assert.deepEqual((await prefs.get('a')).pins, [bank, gigs]);
        // Other prefs leave them alone, and an empty list stays empty rather than going back to the defaults
        await prefs.set('a', { gifs: true });
        assert.deepEqual((await prefs.get('a')).pins, [bank, gigs]);
        await prefs.set('a', { pins: [] });
        assert.deepEqual((await prefs.get('a')).pins, []);
    });

    it('keeps the walkthrough step, and done stays done', async () => {
        assert.deepEqual(await prefs.tour('a'), { step: null, done: false });
        assert.deepEqual(await prefs.setTour('a', { step: 'channels' }), { step: 'channels', done: false });
        assert.deepEqual(await prefs.setTour('a', { done: true }), { step: 'channels', done: true });
        // Taking it again moves the step, not done
        assert.deepEqual(await prefs.setTour('a', { step: 'welcome', done: false }), { step: 'welcome', done: true });
        // Other prefs are left alone
        assert.equal((await prefs.get('a')).reminders, true);
    });

    it('picks the walkthrough up again at a part added since it was finished, once', async () => {
        await prefs.setTour('a', { step: 'done', done: true });
        // Finished before the first part went out
        await prisma.userPrefs.update({ where: { userId: 'a' }, data: { tourDoneAt: new Date(new Date(TOUR_PARTS[0].at).getTime() - 60_000) } });
        assert.deepEqual(await prefs.tour('a'), { step: TOUR_PARTS[0].from, done: false });
        // Carries on from there, and done again is done for good
        assert.deepEqual(await prefs.setTour('a', { step: 'banking' }), { step: 'banking', done: false });
        assert.deepEqual(await prefs.setTour('a', { done: true }), { step: 'banking', done: true });
        assert.deepEqual(await prefs.tour('a'), { step: 'banking', done: true });
        // Finished between parts: the later part
        await prisma.userPrefs.update({ where: { userId: 'a' }, data: { tourDoneAt: new Date(new Date(TOUR_PARTS.at(-1)!.at).getTime() - 60_000) } });
        assert.deepEqual(await prefs.tour('a'), { step: TOUR_PARTS.at(-1)!.from, done: false });
    });

    it('changes only the prefs given', async () => {
        await prefs.set('a', { timezone: 'Asia/Tokyo' });
        await prefs.set('a', { reminders: false });
        assert.deepEqual(await prefs.get('a'), { reminders: false, playerView: false, timezone: 'Asia/Tokyo', notify: NOTIFY_DEFAULTS, infiniteScroll: false, gifs: false, quinnDice: false, oneTapHustle: false, pins: DEFAULT_PINS });
        // Roll with Quinn has its own switch (through Dox Box), and leaves the rest alone
        await prefs.setQuinnDice('a', true);
        assert.deepEqual([(await prefs.get('a')).quinnDice, (await prefs.get('a')).timezone, await prefs.quinnDice('a'), await prefs.quinnDice('b')], [true, 'Asia/Tokyo', true, false]);
        // One-tap hustle is off until switched on, like any other pref
        await prefs.set('a', { oneTapHustle: true });
        assert.deepEqual([(await prefs.get('a')).oneTapHustle, (await prefs.get('a')).quinnDice, (await prefs.get('b')).oneTapHustle], [true, true, false]);
    });

    it('keeps availability as sorted, unique hours', async () => {
        const { hours } = availabilityInput.parse({ hours: [20, 19, 19, 167, 0] });
        await prefs.setAvailability('a', hours);
        assert.deepEqual(await prefs.availability('a'), { timezone: null, hours: [0, 19, 20, 167] });
        assert.equal(availabilityInput.safeParse({ hours: [168] }).success, false);
    });
});
