import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { Me } from '../shared/schemas';
import { subscriptionInput, type SubscriptionInput } from '../shared/subscriptions';
import { ZodPipe } from '../zod.pipe';
import { SubscriptionsService } from './subscriptions.service';

@Controller('api/runners/:runnerId/subscriptions')
@UseGuards(AuthGuard)
export class SubscriptionsController {
    constructor(private readonly subscriptions: SubscriptionsService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.subscriptions.view(user, runnerId);
    }

    @Post()
    add(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(subscriptionInput)) body: SubscriptionInput) {
        return this.subscriptions.add(user, runnerId, body);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(subscriptionInput)) body: SubscriptionInput) {
        return this.subscriptions.edit(user, runnerId, id, body);
    }

    @Delete(':id')
    remove(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.subscriptions.remove(user, runnerId, id);
    }
}
