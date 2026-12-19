import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards, ForbiddenException } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { rumourInput, type RumourInput, rumourRollInput, type RumourRollInput } from '../shared/rumours';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { RumoursService } from './rumours.service';

@Controller('api')
@UseGuards(AuthGuard)
export class RumoursController {
    constructor(private readonly rumours: RumoursService) {}

    @Get('rumours')
    list(@CurrentUser() user: Me) {
        return this.rumours.list(user);
    }

    @Post('rumours')
    create(@CurrentUser() user: Me, @Body(new ZodPipe(rumourInput)) body: RumourInput) {
        return this.rumours.save(user, null, body);
    }

    /** Checks for every Media runner now, as the twice-weekly ones do */
    @Post('rumours/ask')
    async ask(@CurrentUser() user: Me) {
        if (!user.isAdmin) throw new ForbiddenException();
        return { asked: await this.rumours.ask() };
    }

    @Put('rumours/:id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rumourInput)) body: RumourInput) {
        return this.rumours.save(user, id, body);
    }

    @Delete('rumours/:id')
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.rumours.remove(user, id);
    }

    @Get('runners/:runnerId/rumours')
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.rumours.view(user, runnerId);
    }

    @Post('runners/:runnerId/rumours/:checkId/roll')
    roll(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('checkId', ParseUUIDPipe) checkId: string, @Body(new ZodPipe(rumourRollInput)) body: RumourRollInput) {
        return this.rumours.roll(user, runnerId, checkId, body);
    }
}
