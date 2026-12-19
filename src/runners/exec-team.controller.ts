import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { loyaltyInput, type LoyaltyInput, replaceInput, type ReplaceInput, teamMemberEdit, type TeamMemberEdit, teamMemberInput, type TeamMemberInput } from '../shared/exec-team';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { ExecTeamService } from './exec-team.service';

@Controller('api/runners/:runnerId/team')
@UseGuards(AuthGuard)
export class ExecTeamController {
    constructor(private readonly team: ExecTeamService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.team.view(user, runnerId);
    }

    @Post()
    add(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(teamMemberInput)) body: TeamMemberInput) {
        return this.team.add(user, runnerId, body);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(teamMemberEdit)) body: TeamMemberEdit) {
        return this.team.edit(user, runnerId, id, body);
    }

    @Delete(':id')
    remove(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.team.remove(user, runnerId, id);
    }

    @Post(':id/loyalty')
    loyalty(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(loyaltyInput)) body: LoyaltyInput) {
        return this.team.loyalty(user, runnerId, id, body);
    }

    @Post(':id/save')
    save(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.team.save(user, runnerId, id);
    }

    @Post(':id/leave')
    leave(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.team.leave(user, runnerId, id);
    }

    @Post(':id/replace')
    replace(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(replaceInput)) body: ReplaceInput) {
        return this.team.replace(user, runnerId, id, body);
    }
}
