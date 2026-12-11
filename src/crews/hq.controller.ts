import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    buyInput,
    type BuyInput,
    crewAccountInput,
    crewAccountPatch,
    crewAccountPinInput,
    crewIncomeInput,
    type CrewIncomeInput,
    type CrewAccountPatch,
    crewMoveInput,
    type CrewMoveInput,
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
    type RentInput,
    rentSharesInput,
    type RentSharesInput,
    type VehicleInput,
    roomAnswerInput,
    type RoomAnswerInput,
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
    payRent(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rentInput)) body: RentInput) {
        return this.hq.payRent(user, id, body);
    }

    @Post('fund/withdraw')
    withdraw(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(fundWithdrawInput)) body: FundWithdrawInput) {
        return this.hq.withdraw(user, id, body);
    }

    /** Founders: the crew's accounts. */
    @Post('accounts')
    openAccount(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(crewAccountInput)) body: { name: string; goal: number | null }) {
        return this.hq.openAccount(user, id, body);
    }

    @Post('accounts/move')
    moveBetween(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(crewMoveInput)) body: CrewMoveInput) {
        return this.hq.moveBetween(user, id, body);
    }

    @Patch('accounts/:accountId')
    patchAccount(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('accountId', ParseUUIDPipe) accountId: string, @Body(new ZodPipe(crewAccountPatch)) body: CrewAccountPatch) {
        return this.hq.patchAccount(user, id, accountId, body);
    }

    /** Founders: who covers what part of the HQ rent. */
    @Put('rent-shares')
    setRentShares(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(rentSharesInput)) body: RentSharesInput) {
        return this.hq.setRentShares(user, id, body);
    }

    /** A runner's player: moving into an HQ room offered to them. */
    @Post('rooms/:roomId/move-in')
    moveIn(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('roomId', ParseUUIDPipe) roomId: string, @Body(new ZodPipe(roomAnswerInput)) body: RoomAnswerInput) {
        return this.hq.moveIn(user, id, roomId, body.runnerId);
    }

    /** A runner's player: no to an HQ room offered to them. */
    @Post('rooms/:roomId/decline')
    declineRoom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('roomId', ParseUUIDPipe) roomId: string, @Body(new ZodPipe(roomAnswerInput)) body: RoomAnswerInput) {
        return this.hq.declineRoom(user, id, roomId, body.runnerId);
    }

    /** Founders: how money coming in to the crew as a whole is divided between its accounts. */
    @Put('income')
    setIncome(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(crewIncomeInput)) body: CrewIncomeInput) {
        return this.hq.setIncome(user, id, body);
    }

    /** Founders: keep an account on their own bank tab, or take it off. */
    @Put('accounts/:accountId/pin')
    pin(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('accountId', ParseUUIDPipe) accountId: string, @Body(new ZodPipe(crewAccountPinInput)) body: { pinned: boolean }) {
        return this.hq.pin(user, id, accountId, body.pinned);
    }

    @Post('accounts/:accountId/close')
    closeAccount(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('accountId', ParseUUIDPipe) accountId: string) {
        return this.hq.closeAccount(user, id, accountId);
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
