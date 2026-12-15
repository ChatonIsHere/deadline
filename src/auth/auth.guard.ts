import { CanActivate, createParamDecorator, ExecutionContext, ForbiddenException, HttpException, HttpStatus, Injectable, SetMetadata, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { config } from '../config';
import { Window } from '../limits';
import type { Me } from '../shared/schemas';
import { AuthService } from './auth.service';

export const SESSION_COOKIE = 'deadline_session';
/** The sidebar's session (AuthService.panelUser): partitioned, so it only works inside the extension's frame */
export const PANEL_COOKIE = 'deadline_panel';

const SIDEBAR_MAY = 'sidebar-may';
/** The sidebar's session may do this as well as read: sending messages and the like. */
export const SidebarMay = () => SetMetadata(SIDEBAR_MAY, true);

type AuthedRequest = Request & { user?: Me; panel?: boolean };

/** Changes in the last minute, per person, for MAX_WRITES_PER_MINUTE. */
const writes = new Window(60_000);

/**
 * Lets signed in users through and puts them on the request. Anything but reading counts toward the
 * write limit. The sidebar's session reads, and does only what's marked SidebarMay.
 */
@Injectable()
export class AuthGuard implements CanActivate {
    constructor(
        private readonly auth: AuthService,
        private readonly reflector: Reflector,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest<AuthedRequest>();
        const own = await this.auth.user(req.cookies?.[SESSION_COOKIE]);
        const user = own ?? (await this.auth.panelUser(req.cookies?.[PANEL_COOKIE]));
        if (!user) throw new UnauthorizedException();
        if (!own && req.method !== 'GET' && !this.reflector.get<boolean>(SIDEBAR_MAY, context.getHandler())) throw new ForbiddenException('The sidebar can\'t do that. Do it on Deadline itself.');
        req.user = user;
        req.panel = !own;
        const max = config.MAX_WRITES_PER_MINUTE;
        if (max && req.method !== 'GET' && !user.isAdmin && writes.hit(user.id) >= max) {
            throw new HttpException('slow down: too many changes in a minute. try again shortly.', HttpStatus.TOO_MANY_REQUESTS);
        }
        return true;
    }
}

/** Whether it came from the sidebar's session. Only use behind AuthGuard. */
export const FromSidebar = createParamDecorator((_: unknown, context: ExecutionContext) => !!context.switchToHttp().getRequest<AuthedRequest>().panel);

/** The signed in user. Only use behind AuthGuard. */
export const CurrentUser = createParamDecorator((_: unknown, context: ExecutionContext) => {
    return context.switchToHttp().getRequest<AuthedRequest>().user!;
});
