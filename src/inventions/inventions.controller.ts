import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type InventionAnswer, inventionAnswer, type InventionDecline, inventionDecline, inventionEdit, type InventionEditRaw, inventionInput, type InventionInput, inventionProgress, type InventionProgress, inventionRolled, type InventionRolled } from '../shared/inventions';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { InventionsService } from './inventions.service';

/** Inventions players propose for their runners, and the admins' answers (see InventionsService). */
@Controller('api/inventions')
@UseGuards(AuthGuard)
export class InventionsController {
    constructor(private readonly inventions: InventionsService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.inventions.list(user);
    }

    @Get('runners/:runnerId/can')
    can(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.inventions.canInvent(user, runnerId);
    }

    @Get(':id')
    get(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.inventions.get(user, id);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(inventionInput)) body: InventionInput) {
        return this.inventions.create(user, body);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionEdit)) body: InventionEditRaw) {
        return this.inventions.edit(user, id, body);
    }

    @Post(':id/accept')
    accept(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionAnswer)) body: InventionAnswer) {
        return this.inventions.accept(user, id, body);
    }

    @Post(':id/decline')
    decline(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionDecline)) body: InventionDecline) {
        return this.inventions.decline(user, id, body);
    }

    @Post(':id/withdraw')
    withdraw(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionAnswer)) body: InventionAnswer) {
        return this.inventions.withdraw(user, id, body);
    }

    @Post(':id/progress')
    progress(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionProgress)) body: InventionProgress) {
        return this.inventions.progress(user, id, body);
    }

    @Post(':id/roll')
    roll(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionRolled)) body: InventionRolled) {
        return this.inventions.roll(user, id, body);
    }

    /** Quinn rolls the d10 */
    @Post(':id/quinn')
    quinn(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.inventions.quinn(user, id);
    }

    @Post(':id/publish')
    publish(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionAnswer)) body: InventionAnswer) {
        return this.inventions.publish(user, id, body);
    }

    @Post(':id/schematic')
    refile(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionAnswer)) body: InventionAnswer) {
        return this.inventions.refile(user, id, body);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.inventions.remove(user, id);
    }
}
