import '../test-env';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Prisma } from '@prisma/client';
import type { Socket } from 'socket.io';
import type { AuthService } from '../auth/auth.service';
import type { ChatsService } from '../chats/chats.service';
import type { Me } from '../shared/schemas';
import { NOT_LIVE, whatChanged } from './changes';
import { cookie, LiveGateway } from './live.gateway';
import type { LiveService } from './live.service';

const ana = { id: 'a' } as Me;

function setUp() {
    const signedIn = new Set(['good']);
    const auth = { user: async (id?: string) => (id && signedIn.has(id) ? ana : null), panelUser: async () => null } as unknown as AuthService;
    const gateway = new LiveGateway({} as LiveService, auth, {} as ChatsService);
    const socket = (header: string) => {
        const s = { data: {}, handshake: { headers: { cookie: header } }, rooms: [] as string[], gone: false, join: async (r: string[]) => void s.rooms.push(...r), disconnect: () => void (s.gone = true) };
        return s;
    };
    const connect = async (header: string) => {
        const s = socket(header);
        await gateway.handleConnection(s as unknown as Socket);
        return s;
    };
    return { gateway, signedIn, connect };
}

describe('live connections', () => {
    it("turns away a cookie that can't be read, without failing", async () => {
        assert.equal(cookie('deadline_session=%', 'deadline_session'), undefined);
        assert.equal(cookie('x=1; deadline_session=a%20b', 'deadline_session'), 'a b');
        const s = await setUp().connect('deadline_session=%');
        assert.equal(s.gone, true);
        assert.deepEqual(s.rooms, []);
    });

    it('disconnects someone once they can no longer sign in', async () => {
        const { gateway, signedIn, connect } = setUp();
        const s = await connect('deadline_session=good');
        assert.equal(s.gone, false);
        await gateway.check([s as unknown as Socket]);
        assert.equal(s.gone, false);
        signedIn.clear();
        await gateway.check([s as unknown as Socket]);
        assert.equal(s.gone, true);
    });
});

describe('live rules', () => {
    it('covers every table, or says why not', () => {
        const missing = Prisma.dmmf.datamodel.models.map((m) => m.name).filter((name) => !whatChanged(name, { operation: 'create', args: {}, result: { id: 'x', runnerId: 'r', crewId: 'c', gigId: 'g' } }) && !NOT_LIVE.has(name));
        assert.deepEqual(missing, []);
    });
});
