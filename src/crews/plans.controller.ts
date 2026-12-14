import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    planAccountInput,
    planCheckInput,
    type PlanCheckInput,
    planDecideInput,
    type PlanDecideInput,
    planFirstInput,
    planInput,
    type PlanInput,
    planNewInput,
    type PlanNewInput,
    planOrderInput,
    type PlanOrderInput,
    planVoteInput,
    type PlanVoteInput,
} from '../shared/plans';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { PlansService } from './plans.service';

/** A crew's projects: its players see and vote on them (see PlansService). Each answers with the whole page. */
@Controller('api/crews/:id/projects')
@UseGuards(AuthGuard)
export class PlansController {
    constructor(private readonly plans: PlansService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.plans.view(user, id);
    }

    @Post()
    create(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planNewInput)) body: PlanNewInput) {
        return this.plans.create(user, id, body);
    }

    /** The order one of this player's runners wants them done in. */
    @Put('order')
    order(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planOrderInput)) body: PlanOrderInput) {
        return this.plans.order(user, id, body);
    }

    /** Founders: the account they're paid from. */
    @Put('account')
    account(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(planAccountInput)) body: { accountId: string | null }) {
        return this.plans.setAccount(user, id, body.accountId);
    }

    @Put(':planId')
    edit(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Body(new ZodPipe(planInput)) body: PlanInput) {
        return this.plans.edit(user, id, planId, body);
    }

    @Delete(':planId')
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string) {
        return this.plans.remove(user, id, planId);
    }

    @Put(':planId/vote')
    vote(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Body(new ZodPipe(planVoteInput)) body: PlanVoteInput) {
        return this.plans.vote(user, id, planId, body);
    }

    /** Founders: settled whatever the vote says. */
    @Put(':planId/status')
    decide(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Body(new ZodPipe(planDecideInput)) body: PlanDecideInput) {
        return this.plans.decide(user, id, planId, body);
    }

    /** Founders: ahead of the crew's order. */
    @Put(':planId/first')
    first(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Body(new ZodPipe(planFirstInput)) body: { first: boolean }) {
        return this.plans.setFirst(user, id, planId, body.first);
    }

    @Put(':planId/items/:itemId/done')
    check(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Body(new ZodPipe(planCheckInput)) body: PlanCheckInput) {
        return this.plans.check(user, id, planId, itemId, body);
    }

    @Delete(':planId/items/:itemId/done')
    uncheck(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('planId', ParseUUIDPipe) planId: string, @Param('itemId', ParseUUIDPipe) itemId: string) {
        return this.plans.uncheck(user, id, planId, itemId);
    }
}
