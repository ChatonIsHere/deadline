import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { inventionQuinn, type InventionQuinn, inventionRolled, type InventionRolled } from '../shared/inventions';
import { type ProjectAnswer, projectAnswer, type ProjectDt, projectDt, type ProjectEdit, projectEdit, projectInvite, type ProjectNeed, projectNeed, type ProjectPay, projectPay, type ProjectStart, projectStart } from '../shared/projects';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { ProjectsService } from './projects.service';

/** Runners' projects: what they're inventing, making, fitting and anything else (see ProjectsService). */
@Controller('api/projects')
@UseGuards(AuthGuard)
export class ProjectsController {
    constructor(private readonly projects: ProjectsService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.projects.list(user);
    }

    @Post()
    start(@CurrentUser() user: Me, @Body(new ZodPipe(projectStart)) body: ProjectStart) {
        return this.projects.start(user, body);
    }

    /** DT into several at once */
    @Post('dt')
    putDt(@CurrentUser() user: Me, @Body(new ZodPipe(projectDt)) body: ProjectDt) {
        return this.projects.putDt(user, body);
    }

    @Get(':id')
    get(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.projects.get(user, id);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectEdit)) body: ProjectEdit) {
        return this.projects.edit(user, id, body);
    }

    @Put(':id/money')
    need(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectNeed)) body: ProjectNeed) {
        return this.projects.need(user, id, body);
    }

    @Post(':id/money')
    pay(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectPay)) body: ProjectPay) {
        return this.projects.pay(user, id, body);
    }

    @Delete(':id/money/:paymentId')
    @HttpCode(204)
    takeBack(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('paymentId', ParseUUIDPipe) paymentId: string) {
        return this.projects.takeBack(user, id, paymentId);
    }

    @Post(':id/invites')
    invite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectInvite)) body: { runnerId: string }) {
        return this.projects.invite(user, id, body.runnerId);
    }

    @Delete(':id/invites/:runnerId')
    @HttpCode(204)
    uninvite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.projects.uninvite(user, id, runnerId);
    }

    @Post(':id/roll')
    roll(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionRolled)) body: InventionRolled) {
        return this.projects.roll(user, id, body);
    }

    /** Quinn rolls the d10s */
    @Post(':id/quinn')
    quinn(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventionQuinn)) body: InventionQuinn) {
        return this.projects.quinn(user, id, body);
    }

    @Post(':id/finish')
    close(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectAnswer)) body: ProjectAnswer) {
        return this.projects.close(user, id, body);
    }

    @Post(':id/drop')
    drop(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectAnswer)) body: ProjectAnswer) {
        return this.projects.drop(user, id, body);
    }
}
