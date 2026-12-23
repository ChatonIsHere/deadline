import { BadRequestException, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_PINS, type MyAvailability, NEW_GIG_SCOPES, type Pin, pinInput, NOTIFY_DEFAULTS, NOTIFY_KINDS, type NotifySettings, type Prefs, type PrefsInput, type SetupInput, type TourInput, type TourState } from '../shared/schemas';
import { tourPartAfter } from '../shared/tour';
import { vehiclePath } from '../shared/vehicle-links';

const DEFAULTS: Prefs = { reminders: true, notify: NOTIFY_DEFAULTS, playerView: false, timezone: null, infiniteScroll: false, gifs: false, quinnDice: false, oneTapHustle: false, pins: DEFAULT_PINS, compendiumPins: [] };

/** Stored notification settings over the defaults. Anything unknown or the wrong type is dropped. */
export function notifySettings(value: Prisma.JsonValue): NotifySettings {
    const stored = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    const settings: NotifySettings = { ...NOTIFY_DEFAULTS, newGigFixers: [] };
    for (const kind of NOTIFY_KINDS) if (typeof stored[kind] === 'boolean') settings[kind] = stored[kind];
    if (NEW_GIG_SCOPES.includes(stored.newGigs as never)) settings.newGigs = stored.newGigs as NotifySettings['newGigs'];
    if (Array.isArray(stored.newGigFixers)) settings.newGigFixers = stored.newGigFixers.filter((f): f is string => typeof f === 'string');
    return settings;
}

/** Stored pins, or the defaults if they never changed them. Anything that isn't a pin is dropped. */
export function pinsOf(value: Prisma.JsonValue | null | undefined): Pin[] {
    if (!Array.isArray(value)) return DEFAULT_PINS;
    const pins = value.flatMap((v) => {
        const pin = pinInput.safeParse(v);
        // A runner's vehicles were at /garage: pins from then go straight to where they are now
        return pin.success ? [{ ...pin.data, to: vehiclePath(pin.data.to) }] : [];
    });
    return pins.filter((p, i) => pins.findIndex((q) => q.to === p.to) === i);
}

/** Stored compendium pins. Anything that isn't text is dropped. */
const compendiumPinsOf = (value: Prisma.JsonValue): string[] => (Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : []);

/** A jsonb list of hours. Anything else is dropped. */
export const hourList = (value: Prisma.JsonValue): number[] => (Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number') : []);

/** Each person's own choices: reminders and notifications, their timezone and when they can play. */
@Injectable()
export class PrefsService {
    constructor(private readonly prisma: PrismaService) {}

    async get(userId: string): Promise<Prefs> {
        const row = await this.prisma.userPrefs.findUnique({ where: { userId } });
        return row ? { reminders: row.reminders, notify: notifySettings(row.notify), playerView: row.playerView, timezone: row.timezone, infiniteScroll: row.infiniteScroll, gifs: row.gifs, quinnDice: row.quinnDice, oneTapHustle: row.oneTapHustle, pins: pinsOf(row.pins), compendiumPins: compendiumPinsOf(row.compendiumPins) } : DEFAULTS;
    }

    /** Notification settings for several people at once. People without a row get the defaults. */
    async notifyFor(userIds: string[]): Promise<Map<string, NotifySettings>> {
        const rows = await this.prisma.userPrefs.findMany({ where: { userId: { in: userIds } }, select: { userId: true, notify: true } });
        const stored = new Map(rows.map((r) => [r.userId, notifySettings(r.notify)]));
        return new Map(userIds.map((id) => [id, stored.get(id) ?? NOTIFY_DEFAULTS]));
    }

    /** Everyone who asked to hear about new gigs, with how. */
    async newGigWatchers(): Promise<{ userId: string; notify: NotifySettings }[]> {
        const rows = await this.prisma.userPrefs.findMany({ where: { notify: { path: ['newGigs'], not: 'off' } }, select: { userId: true, notify: true } });
        return rows.map((r) => ({ userId: r.userId, notify: notifySettings(r.notify) })).filter((w) => w.notify.newGigs !== 'off');
    }

    /** Changes only what's given. Notification settings merge into the ones already saved; pins (the Navigation page's and the compendium's) replace the list, each once. */
    async set(userId: string, { notify, pins, compendiumPins, ...prefs }: PrefsInput) {
        const data = { ...prefs, ...(pins && { pins: pins.filter((p, i) => pins.findIndex((q) => q.to === p.to) === i) }), ...(compendiumPins && { compendiumPins: [...new Set(compendiumPins)] }), ...(notify && { notify: { ...notifySettings((await this.prisma.userPrefs.findUnique({ where: { userId }, select: { notify: true } }))?.notify ?? {}), ...notify } }) };
        await this.prisma.userPrefs.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    }

    /** Roll with Quinn on or off. Through DiceController, which tells Dox Box first. */
    async setQuinnDice(userId: string, on: boolean) {
        await this.prisma.userPrefs.upsert({ where: { userId }, create: { userId, quinnDice: on }, update: { quinnDice: on } });
    }

    /** Whether they switched Roll with Quinn on */
    async quinnDice(userId: string): Promise<boolean> {
        return !!(await this.prisma.userPrefs.findUnique({ where: { userId }, select: { quinnDice: true } }))?.quinnDice;
    }

    /** Whether they've been through first-time setup. */
    async setUp(userId: string): Promise<boolean> {
        const row = await this.prisma.userPrefs.findUnique({ where: { userId }, select: { setupAt: true } });
        return !!row?.setupAt;
    }

    /** Ends first-time setup. They need a runner first, unless they're an admin. */
    async finishSetup(userId: string, isAdmin: boolean, { timezone, reminders }: SetupInput) {
        if (!isAdmin && !(await this.prisma.runner.count({ where: { ownerId: userId } }))) throw new BadRequestException('Make a runner first.');
        const data = { timezone, reminders, setupAt: new Date() };
        await this.prisma.userPrefs.upsert({ where: { userId }, create: { userId, ...data }, update: data });
    }

    /** Where they are in the walkthrough. */
    /**
     * Where they are in the walkthrough. Finished before a part was added: it isn't finished any
     * more, and carries on from that part (once: finishing it again is after every part so far).
     */
    async tour(userId: string): Promise<TourState> {
        const row = await this.prisma.userPrefs.findUnique({ where: { userId }, select: { tourStep: true, tourDoneAt: true } });
        const part = row?.tourDoneAt ? tourPartAfter(row.tourDoneAt) : null;
        if (part) {
            await this.prisma.userPrefs.update({ where: { userId }, data: { tourStep: part.from, tourDoneAt: null } });
            return { step: part.from, done: false };
        }
        return { step: row?.tourStep ?? null, done: !!row?.tourDoneAt };
    }

    /** A step on, or done. Done stays done: taking the tour again doesn't make it start by itself. */
    async setTour(userId: string, { step, done }: TourInput): Promise<TourState> {
        const data = { ...(step !== undefined && { tourStep: step }), ...(done && { tourDoneAt: new Date() }) };
        await this.prisma.userPrefs.upsert({ where: { userId }, create: { userId, ...data }, update: data });
        return this.tour(userId);
    }

    async availability(userId: string): Promise<MyAvailability> {
        const row = await this.prisma.userPrefs.findUnique({ where: { userId }, select: { timezone: true, availability: true } });
        return { timezone: row?.timezone ?? null, hours: row ? hourList(row.availability) : [] };
    }

    async setAvailability(userId: string, hours: number[]) {
        await this.prisma.userPrefs.upsert({ where: { userId }, create: { userId, availability: hours }, update: { availability: hours } });
    }
}
