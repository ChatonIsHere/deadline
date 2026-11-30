import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    crewInput,
    type CrewInput,
    crewItemCountInput,
    crewItemInput,
    type CrewItemInput,
    frameInput,
    type FrameInput,
    hqInput,
    type HqInput,
    inventoryRankInput,
    type Me,
    newCrewInput,
    type NewCrewInput,
    rankInput,
    runnerRefInput,
} from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { CrewsService } from './crews.service';
import { InventoryService } from './inventory.service';

type RunnerRef = { runnerId: string };

@Controller('api/crews')
@UseGuards(AuthGuard)
export class CrewsController {
    constructor(
        private readonly crews: CrewsService,
        private readonly inventory: InventoryService,
    ) {}

    @Get()
    list() {
        return this.crews.list();
    }

    /** Invites waiting on the signed in player's runners. */
    @Get('invites')
    invites(@CurrentUser() user: Me) {
        return this.crews.invitesFor(user.id);
    }

    /** By link (name or handle) or UUID. */
    @Get(':id')
    async get(@Param('id') ref: string) {
        return this.crews.get(await this.crews.resolve(ref));
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(newCrewInput)) body: NewCrewInput) {
        return this.crews.create(user, body);
    }

    @Patch(':id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(crewInput)) body: CrewInput) {
        return this.crews.update(user, id, body);
    }

    @Delete(':id')
    @HttpCode(204)
    delete(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.crews.delete(user, id);
    }

    /** Founders spend HQ IP. Admins can add or take it away too. */
    @Post(':id/hq')
    hq(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(hqInput)) body: HqInput) {
        return this.crews.hq(user, id, body);
    }

    // The hideout's inventory. The crew's players see it; founders (and inventoryRank) keep it.

    @Get(':id/inventory')
    items(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.inventory.list(user, id);
    }

    @Post(':id/inventory')
    addItem(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(crewItemInput)) body: CrewItemInput) {
        return this.inventory.add(user, id, body);
    }

    @Patch(':id/inventory/:itemId')
    updateItem(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Body(new ZodPipe(crewItemInput)) body: CrewItemInput) {
        return this.inventory.update(user, id, itemId, body);
    }

    @Post(':id/inventory/:itemId/count')
    countItem(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string, @Body(new ZodPipe(crewItemCountInput)) body: { by: number }) {
        return this.inventory.count(user, id, itemId, body.by);
    }

    @Delete(':id/inventory/:itemId')
    removeItem(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('itemId', ParseUUIDPipe) itemId: string) {
        return this.inventory.remove(user, id, itemId);
    }

    /** Founders pick a rank to keep the inventory with them (null: founders only). */
    @Patch(':id/inventory-rank')
    inventoryRank(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(inventoryRankInput)) body: { rank: string | null }) {
        return this.inventory.setRank(user, id, body.rank);
    }

    /** The logo in another frame, as a new picture for the edit form to save. */
    @Post(':id/frame')
    frame(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(frameInput)) body: FrameInput) {
        return this.crews.frame(user, id, body.imageId, body.variant);
    }

    @Post(':id/members')
    addMember(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerRefInput)) body: RunnerRef) {
        return this.crews.addMember(user, id, body.runnerId);
    }

    @Patch(':id/members/:runnerId')
    setRank(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(rankInput)) body: { rank: string }) {
        return this.crews.setRank(user, id, runnerId, body.rank);
    }

    @Delete(':id/members/:runnerId')
    removeMember(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.crews.removeMember(user, id, runnerId);
    }

    @Post(':id/allies')
    addAlly(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerRefInput)) body: RunnerRef) {
        return this.crews.addAlly(user, id, body.runnerId);
    }

    @Delete(':id/allies/:runnerId')
    removeAlly(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.crews.removeAlly(user, id, runnerId);
    }

    @Post(':id/invites')
    invite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(runnerRefInput)) body: RunnerRef) {
        return this.crews.invite(user, id, body.runnerId);
    }

    /** Founders cancel, the runner's player declines. */
    @Delete(':id/invites/:runnerId')
    @HttpCode(204)
    cancelInvite(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.crews.cancelInvite(user, id, runnerId);
    }

    @Post(':id/invites/:runnerId/accept')
    async accept(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        await this.crews.accept(user.id, id, runnerId);
        return this.crews.get(id);
    }
}
