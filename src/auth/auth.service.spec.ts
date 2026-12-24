import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import type { Client } from 'discord.js';
import type { CacheService } from '../cache/cache.service';
import type { MembersService } from '../discord/members.service';
import type { Me } from '../shared/schemas';
import { AuthService, PANEL_DAYS, SESSION_DAYS } from './auth.service';

const person = (id: string, roles: Partial<Me> = {}): Me => ({ id, name: id, avatar: null, isOwner: false, isAdmin: false, isFixer: false, isEdgerunner: true, timezone: null, needsSetup: false, ...roles });

describe('AuthService', () => {
    let people: Map<string, Me>;
    let kept: Map<string, { value: unknown; seconds: number }>;
    let auth: AuthService;

    beforeEach(() => {
        people = new Map([['vex', person('vex')]]);
        kept = new Map();
        const cache = {
            get: async (key: string) => kept.get(key)?.value ?? null,
            set: async (key: string, value: unknown, seconds: number) => void kept.set(key, { value, seconds }),
            del: async (key: string) => void kept.delete(key),
        } as unknown as CacheService;
        const members = { me: async (id: string) => people.get(id) ?? null } as unknown as MembersService;
        auth = new AuthService({} as Client, members, cache);
    });

    it('signs in someone with a role, for 30 days, and out again', async () => {
        const id = await auth.start('vex');
        assert.ok(id);
        assert.equal((await auth.user(id))?.id, 'vex');
        assert.equal([...kept.values()][0].seconds, SESSION_DAYS * 86_400);
        await auth.end(id);
        assert.equal(await auth.user(id), null);
    });

    it("doesn't sign in someone with no role, or who isn't on the server", async () => {
        people.set('nobody', person('nobody', { isEdgerunner: false }));
        assert.equal(await auth.start('nobody'), null);
        assert.equal(await auth.start('stranger'), null);
        assert.equal(kept.size, 0);
    });

    it('stops a session once their role goes, or they leave', async () => {
        const id = (await auth.start('vex'))!;
        people.set('vex', person('vex', { isEdgerunner: false }));
        assert.equal(await auth.user(id), null);
        people.delete('vex');
        assert.equal(await auth.user(id), null);
    });

    it('knows no session it never gave', async () => {
        assert.equal(await auth.user(undefined), null);
        assert.equal(await auth.user('made-up'), null);
        assert.equal(await auth.panelUser('made-up'), null);
    });

    it("starts the sidebar's session from a code, once", async () => {
        const code = await auth.panelCode('vex');
        const id = (await auth.startPanel(code))!;
        assert.equal((await auth.panelUser(id))?.id, 'vex');
        assert.equal(kept.get(`panel:${id}`)?.seconds, PANEL_DAYS * 86_400);
        assert.equal(await auth.startPanel(code), null);
    });

    it("keeps the sidebar's session and the board's apart", async () => {
        const panel = (await auth.startPanel(await auth.panelCode('vex')))!;
        const board = (await auth.start('vex'))!;
        assert.equal(await auth.user(panel), null);
        assert.equal(await auth.panelUser(board), null);
    });
});
