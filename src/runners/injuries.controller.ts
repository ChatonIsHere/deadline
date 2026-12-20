import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { injuryInput, type InjuryInput, treatInput, type TreatInput } from '../shared/injuries';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { InjuriesService } from './injuries.service';

@Controller('api/runners/:runnerId/injuries')
@UseGuards(AuthGuard)
export class InjuriesController {
    constructor(private readonly injuries: InjuriesService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.injuries.view(user, runnerId);
    }

    @Post()
    add(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(injuryInput)) body: InjuryInput) {
        return this.injuries.add(user, runnerId, body);
    }

    @Post('treat')
    treat(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(treatInput)) body: TreatInput) {
        return this.injuries.treat(user, runnerId, body);
    }

    @Delete(':id')
    remove(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.injuries.remove(user, runnerId, id);
    }
}
