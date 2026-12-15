import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Me } from '../shared/schemas';
import { AuthGuard, PANEL_COOKIE, SESSION_COOKIE, SidebarMay } from './auth.guard';
import type { AuthService } from './auth.service';

const vex = { id: 'u1', isAdmin: false } as Me;
const auth = {
    user: async (id: string | undefined) => (id === 'own' ? vex : null),
    panelUser: async (id: string | undefined) => (id === 'panel' ? vex : null),
} as unknown as AuthService;

class Handlers {
    change() {}
    @SidebarMay()
    send() {}
}

function ask(method: string, cookies: Record<string, string>, handler: keyof Handlers = 'change') {
    const req: { method: string; cookies: Record<string, string>; user?: Me; panel?: boolean } = { method, cookies };
    const context = { switchToHttp: () => ({ getRequest: () => req }), getHandler: () => Handlers.prototype[handler] } as unknown as ExecutionContext;
    return { req, go: () => new AuthGuard(auth, new Reflector()).canActivate(context) };
}

describe('AuthGuard and the sidebar', () => {
    it("lets the sidebar's session read, and says so on the request", async () => {
        const { req, go } = ask('GET', { [PANEL_COOKIE]: 'panel' });
        assert.equal(await go(), true);
        assert.equal(req.user, vex);
        assert.equal(req.panel, true);
    });

    it("refuses the sidebar's session any change not marked for it", async () => {
        for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']) {
            await assert.rejects(ask(method, { [PANEL_COOKIE]: 'panel' }).go(), ForbiddenException, method);
        }
    });

    it('lets it do what is marked for it', async () => {
        const { req, go } = ask('POST', { [PANEL_COOKIE]: 'panel' }, 'send');
        assert.equal(await go(), true);
        assert.equal(req.panel, true);
    });

    it('lets the usual session do anything, even with a sidebar cookie there too', async () => {
        const { req, go } = ask('POST', { [SESSION_COOKIE]: 'own', [PANEL_COOKIE]: 'panel' });
        assert.equal(await go(), true);
        assert.equal(req.panel, false);
    });

    it('turns away no session, or one that has ended', async () => {
        await assert.rejects(ask('GET', {}).go(), UnauthorizedException);
        await assert.rejects(ask('GET', { [PANEL_COOKIE]: 'gone', [SESSION_COOKIE]: 'gone' }).go(), UnauthorizedException);
    });
});
