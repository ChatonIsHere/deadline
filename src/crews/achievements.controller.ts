import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { achievementEditInput, type AchievementEditInput, achievementGrantInput, type AchievementGrantInput, mysteryBoxInput, type MysteryBoxInput, rerollInput } from '../shared/achievements';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { AchievementsService } from './achievements.service';

/** A crew's Achievements: anyone signed in sees them, admins give them, their runners use them. */
@Controller('api/crews/:crewId/achievements')
@UseGuards(AuthGuard)
export class AchievementsController {
    constructor(private readonly achievements: AchievementsService) {}

    @Get()
    list(@Param('crewId', ParseUUIDPipe) crewId: string) {
        return this.achievements.list(crewId);
    }

    @Post()
    grant(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) crewId: string, @Body(new ZodPipe(achievementGrantInput)) body: AchievementGrantInput) {
        return this.achievements.grant(user, crewId, body);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) crewId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(achievementEditInput)) body: AchievementEditInput) {
        return this.achievements.edit(user, crewId, id, body);
    }

    @Delete(':id')
    @HttpCode(204)
    revoke(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) crewId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.achievements.revoke(user, crewId, id);
    }

    @Post(':id/box')
    open(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) crewId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(mysteryBoxInput)) body: MysteryBoxInput) {
        return this.achievements.open(user, crewId, id, body);
    }

    @Post(':id/reroll')
    reroll(@CurrentUser() user: Me, @Param('crewId', ParseUUIDPipe) crewId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rerollInput)) body: { runnerId: string }) {
        return this.achievements.reroll(user, crewId, id, body.runnerId);
    }
}
