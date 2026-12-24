import { randomBytes } from 'node:crypto';
import { BadRequestException, Body, Controller, ForbiddenException, Get, HttpCode, Logger, Post, Put, Query, Req, Res, UnauthorizedException, UseGuards } from '@nestjs/common';
import type { CookieOptions, Request, Response } from 'express';
import { isProd } from '../config';
import { MembersService } from '../discord/members.service';
import { LiveService } from '../live/live.service';
import { SettingsService } from '../settings/settings.service';
import { type Me, type PanelSessionInput, panelSessionInput, type PrefsInput, prefsInput, type SetupInput, setupInput, type TourInput, tourInput } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { AuthGuard, CurrentUser, PANEL_COOKIE, SESSION_COOKIE } from './auth.guard';
import { AuthService, PANEL_DAYS, SESSION_DAYS } from './auth.service';
import { PrefsService } from './prefs.service';

const STATE_COOKIE = 'deadline_oauth_state';
/** Where to go once signed in, when it isn't the board */
const NEXT_COOKIE = 'deadline_next';
const cookie: CookieOptions = { httpOnly: true, sameSite: 'lax', secure: isProd, path: '/' };
/**
 * The sidebar's: sent in the extension's frame, a different site from the page around it.
 * Partitioned, so it's kept for that frame alone and no other site can send it.
 */
const panelCookie: CookieOptions = { httpOnly: true, sameSite: 'none', secure: true, partitioned: true, path: '/' };
/** Pages it's fine to come back to after signing in */
const nextPage = (path: unknown) => (typeof path === 'string' && /^\/panel\/connect$/.test(path) ? path : null);

type Signed = Request & { panel?: boolean };

@Controller()
export class AuthController {
    private readonly logger = new Logger(AuthController.name);

    constructor(
        private readonly auth: AuthService,
        private readonly settings: SettingsService,
        private readonly prefs: PrefsService,
        private readonly members: MembersService,
        private readonly live: LiveService,
    ) {}

    @Get('api/prefs')
    @UseGuards(AuthGuard)
    getPrefs(@CurrentUser() user: Me) {
        return this.prefs.get(user.id);
    }

    @Put('api/prefs')
    @UseGuards(AuthGuard)
    async setPrefs(@CurrentUser() user: Me, @Body(new ZodPipe(prefsInput)) body: PrefsInput) {
        await this.prefs.set(user.id, body);
        // Player view and timezone are part of the sign-in, so the cached one goes
        await this.members.forget(user.id);
        return this.prefs.get(user.id);
    }

    /** Where they are in the walkthrough. */
    @Get('api/tour')
    @UseGuards(AuthGuard)
    tour(@CurrentUser() user: Me) {
        return this.prefs.tour(user.id);
    }

    @Put('api/tour')
    @UseGuards(AuthGuard)
    setTour(@CurrentUser() user: Me, @Body(new ZodPipe(tourInput)) body: TourInput) {
        return this.prefs.setTour(user.id, body);
    }

    /** The end of first-time setup: their timezone and whether they want reminders. */
    @Post('api/setup')
    @UseGuards(AuthGuard)
    @HttpCode(204)
    async setup(@CurrentUser() user: Me, @Body(new ZodPipe(setupInput)) body: SetupInput) {
        await this.prefs.finishSetup(user.id, user.isAdmin, body);
        await this.members.forget(user.id);
    }

    @Get('auth/login')
    login(@Query('next') next: string | undefined, @Res() res: Response) {
        const state = randomBytes(16).toString('hex');
        res.cookie(STATE_COOKIE, state, { ...cookie, maxAge: 10 * 60_000 });
        const back = nextPage(next);
        if (back) res.cookie(NEXT_COOKIE, back, { ...cookie, maxAge: 10 * 60_000 });
        else res.clearCookie(NEXT_COOKIE, cookie);
        res.redirect(this.auth.loginUrl(state));
    }

    @Get('auth/callback')
    async callback(@Query('code') code: string, @Query('state') state: string, @Req() req: Request, @Res() res: Response) {
        res.clearCookie(STATE_COOKIE, cookie);
        const back = nextPage(req.cookies?.[NEXT_COOKIE]);
        res.clearCookie(NEXT_COOKIE, cookie);
        if (!code || !state || state !== req.cookies?.[STATE_COOKIE]) return res.redirect('/login?error=state');

        try {
            const sessionId = await this.auth.start(await this.auth.discordUserId(code));
            if (!sessionId) return res.redirect('/login?error=denied');
            res.cookie(SESSION_COOKIE, sessionId, { ...cookie, maxAge: SESSION_DAYS * 86_400_000 });
            res.redirect(back ?? '/gigs');
        } catch (err) {
            this.logger.warn(`Login failed: ${err}`);
            res.redirect('/login?error=failed');
        }
    }

    @Post('auth/logout')
    async logout(@Req() req: Request, @Res() res: Response) {
        await this.auth.end(req.cookies?.[SESSION_COOKIE]);
        this.live.signedOut(req.cookies?.[SESSION_COOKIE]);
        res.clearCookie(SESSION_COOKIE, cookie);
        res.status(204).end();
    }

    @Get('api/me')
    @UseGuards(AuthGuard)
    me(@CurrentUser() user: Me) {
        return user;
    }

    /** For the sidebar: a code it starts its own session with. Asked for on the board, signed in as themselves. */
    @Post('api/panel/code')
    @UseGuards(AuthGuard)
    async panelCode(@CurrentUser() user: Me, @Req() req: Signed) {
        if (req.panel) throw new ForbiddenException();
        return { code: await this.auth.panelCode(user.id) };
    }

    /** The sidebar's session, in its frame. It reads, and sends messages (AuthGuard, SidebarMay). */
    @Post('api/panel/session')
    @HttpCode(204)
    async panelSession(@Body(new ZodPipe(panelSessionInput)) body: PanelSessionInput, @Res({ passthrough: true }) res: Response) {
        const id = await this.auth.startPanel(body.code);
        if (!id) throw new UnauthorizedException('That took too long, or was used already. Connect again.');
        res.cookie(PANEL_COOKIE, id, { ...panelCookie, maxAge: PANEL_DAYS * 86_400_000 });
    }

    /** Signs the panel out. The board stays signed in. */
    @Post('api/panel/logout')
    @HttpCode(204)
    async panelLogout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
        if (!req.cookies?.[PANEL_COOKIE]) throw new BadRequestException('The panel isn\'t connected.');
        await this.auth.endPanel(req.cookies[PANEL_COOKIE]);
        res.clearCookie(PANEL_COOKIE, panelCookie);
    }

    /** The roles runners can pick, for the runner form. */
    @Get('api/roles')
    @UseGuards(AuthGuard)
    roles() {
        return this.settings.get().runnerRoles;
    }
}
