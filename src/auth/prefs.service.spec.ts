import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { ALL_ENTRIES } from '../shared/compendium';
import { availabilityInput, DEFAULT_PINS, NOTIFY_DEFAULTS, prefsInput } from '../shared/schemas';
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
        assert.deepEqual(await prefs.get('a'), { reminders: false, playerView: false, timezone: 'Europe/London', notify: NOTIFY_DEFAULTS, infiniteScroll: false, gifs: false, quinnDice: false, oneTapHustle: false, pins: DEFAULT_PINS, compendiumPins: [] });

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

    it("a runner's vehicles pinned at their old address go to the new one, once; a crew's garage stays", async () => {
        const pin = (to: string) => ({ to, label: 'x', tag: 'Tab' });
        await prisma.userPrefs.create({ data: { userId: 'a', pins: ['/runners/ash/garage', '/runners/ash/vehicles', '/crews/rust/garage', '/crews/rust/vehicles?x=1', '/runners/garage'].map(pin) } });
        assert.deepEqual((await prefs.get('a')).pins.map((p) => p.to), ['/runners/ash/vehicles', '/crews/rust/garage', '/crews/rust/garage?x=1', '/runners/garage']);
    });

    it('keeps what they pinned in the compendium, each entry once, apart from their Navigation pins', async () => {
        assert.deepEqual((await prefs.get('a')).compendiumPins, []);
        await prefs.set('a', { compendiumPins: ['weapons/tech-bow', 'cyberware/smart-lens', 'weapons/tech-bow'] });
        await prefs.set('a', { gifs: true });
        const saved = await prefs.get('a');
        assert.deepEqual(saved.compendiumPins, ['weapons/tech-bow', 'cyberware/smart-lens']);
        assert.deepEqual(saved.pins, DEFAULT_PINS);
        await prefs.set('a', { compendiumPins: [] });
        assert.deepEqual((await prefs.get('a')).compendiumPins, []);
    });

    it('takes every entry in the compendium as a pin, and nothing else', () => {
        for (const e of ALL_ENTRIES) assert.ok(prefsInput.safeParse({ compendiumPins: [`${e.kind}/${e.id}`] }).success, `${e.kind}/${e.id}`);
        for (const bad of ['weapons', '/weapons/x', 'weapons/<b>', 'a/b/c']) assert.equal(prefsInput.safeParse({ compendiumPins: [bad] }).success, false);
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
        assert.deepEqual(await prefs.get('a'), { reminders: false, playerView: false, timezone: 'Asia/Tokyo', notify: NOTIFY_DEFAULTS, infiniteScroll: false, gifs: false, quinnDice: false, oneTapHustle: false, pins: DEFAULT_PINS, compendiumPins: [] });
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
