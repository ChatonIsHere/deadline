import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { reputationDeedInput, type ReputationDeedInput, reputationSetInput, type ReputationSetInput } from '../shared/reputation';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { ReputationService } from './reputation.service';

@Controller('api/runners/:runnerId/reputation')
@UseGuards(AuthGuard)
export class ReputationController {
    constructor(private readonly reputation: ReputationService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.reputation.view(user, runnerId);
    }

    @Put()
    set(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(reputationSetInput)) body: ReputationSetInput) {
        return this.reputation.set(user, runnerId, body);
    }

    @Post('deeds')
    deed(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(reputationDeedInput)) body: ReputationDeedInput) {
        return this.reputation.deed(user, runnerId, body);
    }

    @Post('heard')
    heard(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.reputation.heard(user, runnerId);
    }
}
