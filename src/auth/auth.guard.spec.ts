import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Me } from '../shared/schemas';
import { AuthGuard, PANEL_COOKIE, SESSION_COOKIE } from './auth.guard';
import type { AuthService } from './auth.service';

const vex = { id: 'u1', isAdmin: false } as Me;
const auth = {
    user: async (id: string | undefined) => (id === 'own' ? vex : null),
    panelUser: async (id: string | undefined) => (id === 'panel' ? vex : null),
} as unknown as AuthService;

function ask(method: string, cookies: Record<string, string>) {
    const req: { method: string; cookies: Record<string, string>; user?: Me; panel?: boolean } = { method, cookies };
    const context = { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext;
    return { req, go: () => new AuthGuard(auth).canActivate(context) };
}

describe('AuthGuard and the Roll20 panel', () => {
    it("lets the panel's session read, and says so on the request", async () => {
        const { req, go } = ask('GET', { [PANEL_COOKIE]: 'panel' });
        assert.equal(await go(), true);
        assert.equal(req.user, vex);
        assert.equal(req.panel, true);
    });

    it("refuses the panel's session anything but reading", async () => {
        for (const method of ['POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']) {
            await assert.rejects(ask(method, { [PANEL_COOKIE]: 'panel' }).go(), ForbiddenException, method);
        }
    });

    it('lets the usual session do anything, even with a panel cookie there too', async () => {
        const { req, go } = ask('POST', { [SESSION_COOKIE]: 'own', [PANEL_COOKIE]: 'panel' });
        assert.equal(await go(), true);
        assert.equal(req.panel, false);
    });

    it('turns away no session, or one that has ended', async () => {
        await assert.rejects(ask('GET', {}).go(), UnauthorizedException);
        await assert.rejects(ask('GET', { [PANEL_COOKIE]: 'gone', [SESSION_COOKIE]: 'gone' }).go(), UnauthorizedException);
    });
});
