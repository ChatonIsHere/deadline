import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { MembersService } from '../discord/members.service';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { cyberwareInstallInput, type CyberwareInstallInput, cyberwareRemoveInput, type CyberwareRemoveInput, DOWNTIME_MONTH, downtimeInput, type DowntimeInput, humanityChangeInput, humanityEnvironmentInput, type HumanityEnvironmentInput, humanityIncidentInput, type HumanityIncidentInput, payBillInput, type PayBillInput, type HumanityChangeInput, humanityRestoreInput, humanitySetInput, type HumanitySetInput, hustleInput, type HustleInput, type HustleResult, fixerCutInput, type FixerCutInput, foundInput, ipSetInput, type IpSetInput, ipSpendInput, type IpSpendInput, type FoundInput, handleInput, type HandleInput, livingInput, type LivingInput, type Me, retireInput, type RetireInput, runnerInput, type RunnerInput } from '../shared/schemas';
import { neuroportInput, type NeuroportInput } from '../shared/neuroport';
import type { EntryRolled, QuinnRoll } from '../shared/dice';
import { ZodPipe } from '../zod.pipe';
import { HqService } from '../crews/hq.service';
import { DowntimeService } from './downtime.service';
import { ImprovementService } from './ip.service';
import { RunnersService } from './runners.service';
import { SharingService } from './sharing.service';
import { FurnishingsService } from './furnishings.service';
import { furnishingRoomInput } from '../shared/properties';
import { furnishingInput, type FurnishingInput } from '../shared/furnishings';
import { roomAnswerInput, type RoomAnswerInput, roomOfferInput, type RoomOfferInput, roomShareInput, type RoomShareInput } from '../shared/schemas';

@Controller('api')
@UseGuards(AuthGuard)
export class RunnersController {
    constructor(
        private readonly runners: RunnersService,
        private readonly members: MembersService,
        private readonly downtime: DowntimeService,
        private readonly hq: HqService,
        private readonly ip: ImprovementService,
        private readonly sharing: SharingService,
        private readonly furnishings: FurnishingsService,
    ) {}

    /** A runner's bedroom and what's in it */
    @Get('runners/:id/bedroom')
    bedroom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.furnishings.view(user, id);
    }

    @Post('runners/:id/bedroom')
    furnish(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(furnishingInput)) body: FurnishingInput) {
        return this.furnishings.add(user, id, body);
    }

    @Delete('runners/:id/bedroom/:furnishingId')
    unfurnish(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('furnishingId', ParseUUIDPipe) furnishingId: string) {
        return this.furnishings.remove(user, id, furnishingId);
    }

    /** Which room a furnishing is in */
    @Put('runners/:id/bedroom/:furnishingId/room')
    placeFurnishing(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('furnishingId', ParseUUIDPipe) furnishingId: string, @Body(new ZodPipe(furnishingRoomInput)) body: { propertyId: string | null; roomId: string | null }) {
        return this.furnishings.place(user, id, furnishingId, body);
    }

    /** The bedrooms a runner lets in their place, and the one they live in or are offered at someone else's. */
    @Get('runners/:id/sharing')
    sharingView(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.sharing.view(user, id);
    }

    @Post('runners/:id/rooms')
    offerRoom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(roomOfferInput)) body: RoomOfferInput) {
        return this.sharing.offer(user, id, body);
    }

    @Put('runners/:id/rooms/:roomId')
    changeRoom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('roomId', ParseUUIDPipe) roomId: string, @Body(new ZodPipe(roomShareInput)) body: RoomShareInput) {
        return this.sharing.change(user, id, roomId, body);
    }

    @Delete('runners/:id/rooms/:roomId')
    removeRoom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('roomId', ParseUUIDPipe) roomId: string) {
        return this.sharing.remove(user, id, roomId);
    }

    /** Moving in, taking a new share, or staying after the host moved */
    @Post('rooms/:roomId/accept')
    acceptRoom(@CurrentUser() user: Me, @Param('roomId', ParseUUIDPipe) roomId: string, @Body(new ZodPipe(roomAnswerInput)) body: RoomAnswerInput) {
        return this.sharing.accept(user, roomId, body.runnerId);
    }

    /** Declining an offer, or moving out */
    @Post('rooms/:roomId/leave')
    leaveRoom(@CurrentUser() user: Me, @Param('roomId', ParseUUIDPipe) roomId: string, @Body(new ZodPipe(roomAnswerInput)) body: RoomAnswerInput) {
        return this.sharing.leave(user, roomId, body.runnerId);
    }

    @Get('runners')
    list() {
        return this.runners.list();
    }

    /** The signed in player's runners, for picking who signs up. */
    @Get('runners/mine')
    mine(@CurrentUser() user: Me) {
        return this.runners.mine(user.id);
    }

    /** The signed in player's runners made before handles were fixed, whose handle they haven't picked or confirmed yet. */
    @Get('runners/handles/unset')
    unsetHandles(@CurrentUser() user: Me) {
        return this.runners.unsetHandles(user.id);
    }

    /** The signed in player's runners whose long term Humanity effects for this month are still to tick. */
    @Get('runners/humanity/due')
    humanityDue(@CurrentUser() user: Me) {
        return this.downtime.humanityDue(user.id);
    }

    /** Whether a handle is free, as it's typed. */
    @Get('runners/handles/check')
    checkHandle(@Query('slug') slug: string | undefined, @Query('except') except: string | undefined) {
        if (typeof slug !== 'string' || slug.length > 100) throw new BadRequestException('Give a handle.');
        if (except !== undefined && !/^[0-9a-f-]{36}$/i.test(except)) throw new BadRequestException('Bad runner.');
        return this.runners.checkHandle(slug, except);
    }

    /** Picks or confirms the handle of a runner made before handles were fixed: once. */
    @Put('runners/:id/handle')
    setHandle(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(handleInput)) body: HandleInput) {
        return this.runners.setHandle(user, id, body.slug);
    }

    /** By link (their handle, or one they had) or UUID. */
    @Get('runners/:id')
    async get(@CurrentUser() user: Me, @Param('id') ref: string) {
        const id = await this.runners.resolve(ref);
        return this.runners.get(user, id);
    }

    @Post('runners')
    create(@CurrentUser() user: Me, @Body(new ZodPipe(runnerInput)) body: RunnerInput) {
        return this.runners.create(user, body);
    }

    @Patch('runners/:id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerInput)) body: RunnerInput) {
        return this.runners.update(user, id, body);
    }

    /** Retire, die, or come back. */
    @Post('runners/:id/status')
    retire(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(retireInput)) body: RetireInput) {
        return this.runners.retire(user, id, body);
    }

    /** Recording DT spent. Their player or an admin. */
    /** What the runner gets from their crews' HQs, and crew accommodation they could claim. Their player and admins. */
    @Get('runners/:id/hq')
    hqPerks(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.hq.perks(user, id);
    }

    /** An earlier month of a runner's downtime, "2026-10". Their player or an admin. */
    @Get('runners/:id/downtime/months/:month')
    downtimeMonth(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('month') month: string) {
        if (!DOWNTIME_MONTH.test(month)) throw new BadRequestException('A month looks like 2026-10.');
        return this.downtime.month(user, id, month);
    }

    /** Where and how they live, on its own. Their player or an admin. */
    @Put('runners/:id/living')
    setLiving(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(livingInput)) body: LivingInput) {
        return this.runners.setLiving(user, id, body);
    }

    /** Found resources for the next month start: a lifestyle, or null to take it back. Their player or an admin. */
    @Put('runners/:id/downtime/found')
    @HttpCode(204)
    setFound(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(foundInput)) body: FoundInput) {
        return this.downtime.setFound(user, id, body.lifestyle);
    }

    @Post('runners/:id/downtime/spend')
    @HttpCode(204)
    spend(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(downtimeInput)) body: DowntimeInput) {
        return this.downtime.spend(user, id, body);
    }

    /** Admins adding DT by hand. */
    @Post('runners/:id/downtime/add')
    @HttpCode(204)
    addDowntime(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(downtimeInput)) body: DowntimeInput) {
        return this.downtime.add(user, id, body);
    }

    /** Setting or correcting Humanity and its maximum. Their player or an admin. */
    @Put('runners/:id/humanity')
    @HttpCode(204)
    setHumanity(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(humanitySetInput)) body: HumanitySetInput) {
        return this.downtime.setHumanity(user, id, body);
    }

    /** Starting to track Improvement Points (their player, once), or correcting them (admins). */
    @Put('runners/:id/ip')
    @HttpCode(204)
    setIp(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ipSetInput)) body: IpSetInput) {
        return this.ip.set(user, id, body);
    }

    /** Spending Improvement Points: on anything with a note, or on a role's next rank. */
    @Post('runners/:id/ip/spend')
    @HttpCode(204)
    spendIp(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(ipSpendInput)) body: IpSpendInput) {
        return this.ip.spend(user, id, body);
    }

    /** Admins: a player fixer's usual cut of their completed gigs. */
    @Put('runners/:id/fixer-cut')
    @HttpCode(204)
    setFixerCut(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(fixerCutInput)) body: FixerCutInput) {
        return this.runners.setFixerCut(user, id, body.percent);
    }

    /** Whether a runner has a Neuroport tab, and what's in the Neuroport. Their player or an admin. */
    @Put('runners/:id/neuroport')
    setNeuroport(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(neuroportInput)) body: NeuroportInput) {
        return this.runners.setNeuroport(user, id, body);
    }

    /** A piece of cyberware going in: its Humanity Loss, and 2 off the maximum. Their player or an admin. `roll`: Quinn rolls the loss (their player), and what it rolled comes back. */
    @Post('runners/:id/cyberware')
    @HttpCode(200)
    async installCyberware(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(cyberwareInstallInput)) body: CyberwareInstallInput): Promise<{ roll: QuinnRoll | null }> {
        return { roll: await this.downtime.installCyberware(user, id, body) };
    }

    /** A piece of cyberware coming out: 2 back on the maximum. */
    @Post('runners/:id/cyberware/remove')
    @HttpCode(204)
    removeCyberware(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(cyberwareRemoveInput)) body: CyberwareRemoveInput) {
        return this.downtime.removeCyberware(user, id, body);
    }

    /** A Humanity change recorded by hand. */
    @Post('runners/:id/humanity/change')
    @HttpCode(204)
    changeHumanity(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(humanityChangeInput)) body: HumanityChangeInput) {
        return this.downtime.changeHumanity(user, id, body);
    }

    /** An incident from the Mission Kit's table, with what its dice came to; `roll`: Quinn rolls them (their player), and what it rolled comes back. */
    @Post('runners/:id/humanity/incident')
    @HttpCode(200)
    async recordIncident(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(humanityIncidentInput)) body: HumanityIncidentInput): Promise<{ roll: QuinnRoll | null }> {
        return { roll: await this.downtime.recordIncident(user, id, body) };
    }

    /** This month's Long Term Environmental Effects, Loss and Gain together. Once a month. */
    @Post('runners/:id/humanity/effects')
    @HttpCode(200)
    recordEnvironment(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(humanityEnvironmentInput)) body: HumanityEnvironmentInput) {
        return this.downtime.recordEnvironment(user, id, body);
    }

    /** This month's living change, for a runner whose Humanity wasn't tracked when the month started. */
    @Post('runners/:id/humanity/monthly')
    @HttpCode(204)
    applyMonthHumanity(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.downtime.applyMonthHumanity(user, id);
    }

    /** Leaving this month's living change out, when the Humanity they set already counts it. */
    @Post('runners/:id/humanity/monthly/dismiss')
    @HttpCode(204)
    dismissMonthHumanity(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.downtime.dismissMonthHumanity(user, id);
    }

    /** Every change to their Humanity, newest first. Their player or an admin. */
    @Get('runners/:id/humanity/history')
    humanityHistory(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.downtime.humanityHistory(user, id);
    }

    /** Roll with Quinn: Quinn makes this month's crew Morale Boost roll, and it's recorded. Their player. */
    @Post('runners/:id/humanity/restore/roll')
    @HttpCode(200)
    rollRestore(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string): Promise<QuinnRoll> {
        return this.downtime.rollRestore(user, id);
    }

    /** Roll with Quinn: an activity's roll from the downtime log, made and recorded. Their player. */
    @Post('runners/:id/downtime/entries/:entryId/roll')
    @HttpCode(200)
    rollEntry(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('entryId', ParseUUIDPipe) entryId: string): Promise<EntryRolled> {
        return this.downtime.rollEntry(user, id, entryId);
    }

    /** One-tap hustle: a hustle spent, rolled by Quinn and banked in one go. Their player, with it switched on. */
    @Post('runners/:id/downtime/hustle')
    @HttpCode(200)
    hustle(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hustleInput)) body: HustleInput): Promise<HustleResult> {
        return this.downtime.hustle(user, id, body.activityId);
    }

    /** The pay an activity's roll came to, into their primary account. Once; their player or an admin. */
    @Post('runners/:id/downtime/entries/:entryId/bank')
    @HttpCode(200)
    bankEntry(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('entryId', ParseUUIDPipe) entryId: string): Promise<{ account: string; amount: number }> {
        return this.downtime.bankEntry(user, id, entryId);
    }

    /** What this month's crew Morale Boost roll came to. */
    @Post('runners/:id/humanity/restore')
    @HttpCode(204)
    restoreHumanity(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(humanityRestoreInput)) body: { amount: number }) {
        return this.downtime.restoreHumanity(user, id, body.amount);
    }

    /** Paying a month's living costs from one of the runner's accounts, when the month start couldn't. */
    @Post('runners/:id/downtime/bills')
    @HttpCode(204)
    payBill(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(payBillInput)) body: PayBillInput) {
        return this.downtime.payBill(user, id, body);
    }

    /** Skipping this month after not playing last month. */
    @Post('runners/:id/downtime/skip')
    @HttpCode(204)
    async skip(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        await this.downtime.skip(user, id);
    }

    @Delete('runners/:id')
    @HttpCode(204)
    delete(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.runners.delete(user, id);
    }

    /** People who can be given a runner. Admins only. */
    @Get('players')
    players(@CurrentUser() user: Me) {
        if (!user.isAdmin) throw new ForbiddenException();
        return this.members.players();
    }

    @Get('fixers')
    fixers() {
        return this.runners.fixers();
    }
}
