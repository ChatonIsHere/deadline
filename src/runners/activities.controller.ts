import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type ActivityInput, activityInput, activityOrderInput, type Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { ActivitiesService } from './activities.service';

/** Admins' downtime activities. Players get theirs with their downtime. */
@Controller('api/activities')
@UseGuards(AuthGuard)
export class ActivitiesController {
    constructor(private readonly activities: ActivitiesService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.activities.list(user);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(activityInput)) body: ActivityInput) {
        return this.activities.create(user, body);
    }

    @Put('order')
    reorder(@CurrentUser() user: Me, @Body(new ZodPipe(activityOrderInput)) body: { ids: string[] }) {
        return this.activities.reorder(user, body.ids);
    }

    @Put(':id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(activityInput)) body: ActivityInput) {
        return this.activities.update(user, id, body);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.activities.remove(user, id);
    }
}
