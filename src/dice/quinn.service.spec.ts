import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, afterEach, beforeEach, describe, it } from 'node:test';
import { PrefsService } from '../auth/prefs.service';
import type { SettingsService } from '../settings/settings.service';
import { QuinnService } from './quinn.service';

const CAMPAIGN = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

describe('QuinnService', () => {
    const realFetch = globalThis.fetch;
    let calls: { method: string; url: string; secret: string | null; body: unknown }[] = [];
    let answer: (url: string) => { status: number; body?: unknown } = () => ({ status: 200, body: {} });
    let quinn: QuinnService;
    let prefs: PrefsService;

    beforeEach(async () => {
        await emptyDb();
        calls = [];
        answer = () => ({ status: 200, body: {} });
        globalThis.fetch = (async (url: string, init: RequestInit) => {
            calls.push({ method: init.method ?? 'GET', url, secret: (init.headers as Record<string, string>)['X-Internal-Secret'] ?? null, body: init.body ? JSON.parse(init.body as string) : undefined });
            const { status, body } = answer(url);
            return new Response(JSON.stringify(body ?? {}), { status, headers: { 'Content-Type': 'application/json' } });
        }) as typeof fetch;
        prefs = new PrefsService(prisma);
        quinn = new QuinnService({ quinnCampaignId: () => CAMPAIGN } as unknown as SettingsService, prefs);
    });
    afterEach(() => {
        globalThis.fetch = realFetch;
    });
    after(() => prisma.$disconnect());

    it('tells Dox Box before switching on, and stays off when Dox Box says the terms come first', async () => {
        answer = () => ({ status: 451 });
        await assert.rejects(quinn.switch('111111111111111111', true), /Accept the Dox Box terms first/);
        assert.deepEqual(await quinn.status('111111111111111111'), { available: true, on: false });
        answer = () => ({ status: 200, body: { linked: true } });
        await quinn.switch('111111111111111111', true);
        assert.deepEqual(calls.at(-1), { method: 'PUT', url: 'http://doxbox.test/v2/internal/deadline/link', secret: 'test-secret-that-is-long-enough-000', body: { discordId: '111111111111111111', on: true } });
        assert.equal((await quinn.status('111111111111111111')).on, true);
    });

    it("switches off on the board even when Dox Box can't be told", async () => {
        await prefs.setQuinnDice('111111111111111111', true);
        answer = () => ({ status: 503 });
        await quinn.switch('111111111111111111', false);
        assert.equal((await quinn.status('111111111111111111')).on, false);
    });

    it("rolls in the board's campaign, in Quinn's notation, and reads the faces", async () => {
        await prefs.setQuinnDice('111111111111111111', true);
        answer = () => ({ status: 201, body: { total: 2, result: 'ceil([3]/2)', rolls: [{ rolls: [{ value: 3 }] }], discord: { status: 'POSTED' } } });
        const r = await quinn.roll('111111111111111111', '1d6/2', 'Vex: crew Morale Boost');
        assert.deepEqual(r, { dice: '1d6/2', total: 2, result: 'ceil([3]/2)', faces: [3], posted: true });
        assert.deepEqual(calls[0].body, { discordId: '111111111111111111', expression: 'ceil(1d6/2)', description: 'Vex: crew Morale Boost', campaignId: CAMPAIGN });
    });

    it("won't roll for someone who hasn't switched it on, and says when Quinn is down", async () => {
        await assert.rejects(quinn.roll('111111111111111111', '1d6', 'x'), /switch it on/);
        assert.equal(calls.length, 0);
        await prefs.setQuinnDice('111111111111111111', true);
        answer = () => ({ status: 500 });
        await assert.rejects(quinn.roll('111111111111111111', '1d6', 'x'), /roll yourself and record it/);
        answer = () => ({ status: 403 });
        await assert.rejects(quinn.roll('111111111111111111', '1d6', 'x'), /switched off for you/);
    });

    it('lets each player roll 10 times a minute', async () => {
        await prefs.setQuinnDice('222222222222222222', true);
        answer = () => ({ status: 201, body: { total: 1, result: '[1]', rolls: [{ rolls: [{ value: 1 }] }] } });
        for (let i = 0; i < 10; i++) await quinn.roll('222222222222222222', '1d6', 'x');
        await assert.rejects(quinn.roll('222222222222222222', '1d6', 'x'), /too many rolls/);
    });

    it("asks after their account with the board's campaign", async () => {
        answer = () => ({ status: 200, body: { exists: true, accepted: true, linked: false, member: true, consentUrl: 'https://portal.doxbox.org/consent' } });
        const account = await quinn.account('111111111111111111');
        assert.deepEqual(account, { exists: true, accepted: true, linked: false, member: true, consentUrl: 'https://portal.doxbox.org/consent', campaign: true });
        assert.equal(calls[0].url, `http://doxbox.test/v2/internal/deadline/status?discordId=111111111111111111&campaignId=${CAMPAIGN}`);
    });
});
