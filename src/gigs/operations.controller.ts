import { Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type FinishInput, finishInput, type IntelInput, intelInput, type Me, type OperationInput, operationInput, type TeamInput, teamInput } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { OperationsService } from './operations.service';

/** Operations: gigs several teams run. `:id` is the Operation's; `:teamId` one of its teams', which is a gig's too (/api/gigs/:teamId/join, /session, /complete...). */
@Controller('api/operations')
@UseGuards(AuthGuard)
export class OperationsController {
    constructor(private readonly operations: OperationsService) {}

    /** Turns a gig into an Operation, with everything on it as its first team. */
    @Post(':id')
    upgrade(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.operations.upgrade(user, id);
    }

    /** Back to a normal gig, once it has one team. */
    @Delete(':id')
    downgrade(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.operations.downgrade(user, id);
    }

    @Patch(':id')
    settings(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(operationInput)) body: OperationInput) {
        return this.operations.settings(user, id, body);
    }

    @Post(':id/teams')
    addTeam(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(teamInput)) body: TeamInput) {
        return this.operations.addTeam(user, id, body);
    }

    @Patch('teams/:teamId')
    updateTeam(@CurrentUser() user: Me, @Param('teamId', ParseUUIDPipe) teamId: string, @Body(new ZodPipe(teamInput)) body: TeamInput) {
        return this.operations.updateTeam(user, teamId, body);
    }

    @Delete('teams/:teamId')
    removeTeam(@CurrentUser() user: Me, @Param('teamId', ParseUUIDPipe) teamId: string) {
        return this.operations.removeTeam(user, teamId);
    }

    /** A finished team's money, ahead of the other teams. */
    @Post('teams/:teamId/pay')
    release(@CurrentUser() user: Me, @Param('teamId', ParseUUIDPipe) teamId: string) {
        return this.operations.release(user, teamId);
    }

    @Post(':id/intel')
    addIntel(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(intelInput)) body: IntelInput) {
        return this.operations.addIntel(user, id, body);
    }

    @Patch(':id/intel/:intelId')
    updateIntel(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('intelId', ParseUUIDPipe) intelId: string, @Body(new ZodPipe(intelInput)) body: IntelInput) {
        return this.operations.updateIntel(user, id, intelId, body);
    }

    @Delete(':id/intel/:intelId')
    removeIntel(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('intelId', ParseUUIDPipe) intelId: string) {
        return this.operations.removeIntel(user, id, intelId);
    }

    /** Shows everyone the debriefs kept with their teams. */
    @Post(':id/reveal')
    reveal(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.operations.reveal(user, id);
    }

    /** Every team's done: pays the main objective and whatever waited for it, and closes the gig. */
    @Post(':id/finish')
    finish(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(finishInput)) body: FinishInput) {
        return this.operations.finish(user, id, body);
    }
}
