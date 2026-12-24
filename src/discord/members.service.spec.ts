import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { type Client, Collection, PermissionFlagsBits, User } from 'discord.js';
import type { PrefsService } from '../auth/prefs.service';
import type { CacheService } from '../cache/cache.service';
import type { SettingsService } from '../settings/settings.service';
import { MembersService } from './members.service';

const someone = (id: string, roles: string[] = [], { manages = false, bot = false } = {}) => ({
    id,
    displayName: id,
    displayAvatarURL: () => `https://cdn/${id}.png`,
    user: { id, bot, displayName: id, displayAvatarURL: () => `https://cdn/${id}.png` },
    roles: { cache: new Map(roles.map((r) => [r, true])) },
    permissions: { has: (flag: bigint) => manages && flag === PermissionFlagsBits.ManageGuild },
});

describe('MembersService', () => {
    let onServer: Collection<string, ReturnType<typeof someone>>;
    let playerView: boolean;
    let kept: Map<string, unknown>;
    let members: MembersService;

    beforeEach(async () => {
        onServer = new Collection([someone('edge', ['r-edge']), someone('fixer', ['r-fixer']), someone('admin', ['r-admin']), someone('manager', [], { manages: true }), someone('bot', ['r-admin'], { bot: true }), someone('lurker'), someone('owner', ['r-edge'])].map((m) => [m.id, m]));
        playerView = false;
        kept = new Map();
        const guild = {
            name: 'Night City',
            members: {
                cache: onServer,
                fetch: async (id?: string) => {
                    if (id) throw new Error('Unknown Member');
                    return onServer;
                },
            },
        };
        const client = { guilds: { cache: new Map([['g', guild]]) }, users: { fetch: async (id: string) => someone(id) } } as unknown as Client;
        const settings = { get: () => ({ guildId: 'g', adminRoleId: 'r-admin', fixerRoleId: 'r-fixer', edgerunnerRoleId: 'r-edge' }) } as unknown as SettingsService;
        const prefs = { get: async () => ({ timezone: null, playerView }), setUp: async () => true } as unknown as PrefsService;
        const cache = { get: async (k: string) => kept.get(k) ?? null, set: async (k: string, v: unknown) => void kept.set(k, v), del: async (k: string) => void kept.delete(k) } as unknown as CacheService;
        members = new MembersService(client, settings, prefs, cache);
        const owner = Object.assign(Object.create(User.prototype), { id: 'owner' }) as User;
        await members.onReady([{ application: { fetch: async () => ({ owner }) } }] as unknown as Parameters<MembersService['onReady']>[0]);
    });

    const can = async (id: string) => {
        const me = await members.me(id);
        return me && [me.isOwner, me.isAdmin, me.isFixer, me.isEdgerunner];
    };

    it('reads what someone can do from their roles', async () => {
        assert.deepEqual(await can('edge'), [false, false, false, true]);
        assert.deepEqual(await can('fixer'), [false, false, true, false]);
        assert.deepEqual(await can('admin'), [false, true, false, false]);
        assert.deepEqual(await can('manager'), [false, true, false, false]);
        assert.deepEqual(await can('lurker'), [false, false, false, false]);
        assert.deepEqual(await can('owner'), [true, true, false, true]);
    });

    it("is nobody when they aren't on the server, unless they own the bot", async () => {
        assert.equal(await members.me('stranger'), null);
        onServer.delete('owner');
        assert.deepEqual(await can('owner'), [true, true, false, false]);
    });

    it('takes admin away from the owner in player view, and from nobody else', async () => {
        playerView = true;
        assert.deepEqual(await can('owner'), [true, false, false, true]);
        assert.deepEqual(await can('admin'), [false, true, false, false]);
    });

    it('sees a role that went once their cached sign-in is dropped', async () => {
        assert.deepEqual(await can('admin'), [false, true, false, false]);
        onServer.set('admin', someone('admin'));
        await members.forget('admin');
        assert.deepEqual(await can('admin'), [false, false, false, false]);
    });

    it('lists the admins once each, without bots', () => {
        assert.deepEqual(members.admins().sort(), ['admin', 'manager', 'owner']);
    });
});
