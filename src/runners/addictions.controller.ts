import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { addictionInput, type AddictionInput, cureInput, type CureInput } from '../shared/addictions';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { AddictionsService } from './addictions.service';

@Controller('api/runners/:runnerId/addictions')
@UseGuards(AuthGuard)
export class AddictionsController {
    constructor(private readonly addictions: AddictionsService) {}

    @Get()
    list(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.addictions.list(user, runnerId);
    }

    @Post()
    add(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(addictionInput)) body: AddictionInput) {
        return this.addictions.add(user, runnerId, body);
    }

    @Post(':id/cure')
    cure(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(cureInput)) body: CureInput) {
        return this.addictions.cure(user, runnerId, id, body);
    }

    @Delete(':id')
    remove(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.addictions.remove(user, runnerId, id);
    }
}
