import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    buyInput,
    type BuyInput,
    hqDetailsInput,
    type HqDetailsInput,
    homeInput,
    improvementInput,
    type ImprovementInput,
    type Me,
    practiceInput,
    prisonerInput,
    projectInput,
    runnerOnlyInput,
    vehicleInput,
    fundInput,
    type FundInput,
    fundWithdrawInput,
    type FundWithdrawInput,
    rentInput,
    type VehicleInput,
} from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { HqService } from './hq.service';

const ENDINGS = ['done', 'fumble', 'abandon'] as const;

/** A crew's headquarters. Its players see it; founders run it (see HqService). */
@Controller('api/crews/:id/hq')
@UseGuards(AuthGuard)
export class HqController {
    constructor(private readonly hq: HqService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.hq.view(user, id);
    }

    @Patch()
    details(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hqDetailsInput)) body: HqDetailsInput) {
        return this.hq.details(user, id, body);
    }

    @Post('improvements/:key')
    buy(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('key') key: string, @Body(new ZodPipe(buyInput)) body: BuyInput) {
        return this.hq.buy(user, id, key, body);
    }

    @Patch('improvements/:key')
    improvement(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('key') key: string, @Body(new ZodPipe(improvementInput)) body: ImprovementInput) {
        return this.hq.improvement(user, id, key, body);
    }

    /** The Garage's groundcar destroyed beyond repair. */
    @Delete('improvements/garage')
    destroyGarage(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.hq.destroyGarage(user, id);
    }

    @Post('rent')
    payRent(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rentInput)) body: { fromFund: boolean }) {
        return this.hq.payRent(user, id, body.fromFund);
    }

    @Post('fund/withdraw')
    withdraw(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(fundWithdrawInput)) body: FundWithdrawInput) {
        return this.hq.withdraw(user, id, body);
    }

    @Post('fund')
    donate(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(fundInput)) body: FundInput) {
        return this.hq.donate(user, id, body);
    }

    @Post('homes')
    installHome(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(homeInput)) body: { living: string }) {
        return this.hq.installHome(user, id, body.living);
    }

    @Patch('homes/:homeId')
    upgradeHome(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('homeId', ParseUUIDPipe) homeId: string, @Body(new ZodPipe(homeInput)) body: { living: string }) {
        return this.hq.upgradeHome(user, id, homeId, body.living);
    }

    @Delete('homes/:homeId')
    removeHome(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('homeId', ParseUUIDPipe) homeId: string) {
        return this.hq.removeHome(user, id, homeId);
    }

    @Post('vehicles')
    addVehicle(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(vehicleInput)) body: VehicleInput) {
        return this.hq.addVehicle(user, id, body);
    }

    @Patch('vehicles/:vehicleId')
    updateVehicle(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string, @Body(new ZodPipe(vehicleInput)) body: VehicleInput) {
        return this.hq.updateVehicle(user, id, vehicleId, body);
    }

    @Delete('vehicles/:vehicleId')
    removeVehicle(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string) {
        return this.hq.removeVehicle(user, id, vehicleId);
    }

    @Post('prisoners')
    jail(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(prisonerInput)) body: { name: string; note: string }) {
        return this.hq.jail(user, id, body);
    }

    @Delete('prisoners/:prisonerId')
    release(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('prisonerId', ParseUUIDPipe) prisonerId: string) {
        return this.hq.release(user, id, prisonerId);
    }

    @Post('practice')
    practice(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(practiceInput)) body: { runnerId: string; skills: string[] }) {
        return this.hq.practice(user, id, body.runnerId, body.skills);
    }

    @Post('projects')
    startProject(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(projectInput)) body: { runnerId: string; name: string }) {
        return this.hq.startProject(user, id, body.runnerId, body.name);
    }

    @Post('projects/:projectId/week')
    projectWeek(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('projectId', ParseUUIDPipe) projectId: string) {
        return this.hq.projectWeek(user, id, projectId);
    }

    @Delete('projects/:projectId')
    endProject(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('projectId', ParseUUIDPipe) projectId: string, @Query('how') how: string) {
        if (!(ENDINGS as readonly string[]).includes(how)) throw new BadRequestException('Say how it ended: done, fumble or abandon.');
        return this.hq.endProject(user, id, projectId, how as (typeof ENDINGS)[number]);
    }

    @Post('respec')
    respec(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerOnlyInput)) body: { runnerId: string }) {
        return this.hq.respec(user, id, body.runnerId);
    }
}
