import { Body, Controller, Delete, Get, HttpCode, Param, ParseEnumPipe, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import {
    type BedroomClassInput,
    bedroomClassInput,
    buyPropertyInput,
    handoverInput,
    improvementRoomInput,
    type InstallBedroomInput,
    installBedroomInput,
    movePropertyInput,
    type MovePropertyInput,
    type ParkingSpotsInput,
    parkingSpotsInput,
    type PropertyAdminInput,
    propertyAdminInput,
    propertyRoomsInput,
    type PropertyRoomsInput,
    saleInput,
    sellPropertyInput,
    type SellPropertyInput,
    takePropertyInput,
    type TakePropertyInput,
} from '../shared/properties';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { type Holder, HoldingsService } from './holdings.service';

const KINDS = { runners: 'runners', crews: 'crews' } as const;
const answerInput = z.object({ yes: z.boolean() });

/** The places runners and crews rent and own */
@Controller('api/properties')
@UseGuards(AuthGuard)
export class HoldingsController {
    constructor(private readonly holdings: HoldingsService) {}

    /** Orders to sell, for admins */
    @Get('sales')
    sales(@CurrentUser() user: Me) {
        return this.holdings.sales(user);
    }

    @Post('sales/:id')
    sale(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(saleInput)) body: { amount: number | null }) {
        return this.holdings.finishSale(user, id, body.amount);
    }

    @Get('of/:kind/:holder')
    view(@CurrentUser() user: Me, @Param('kind', new ParseEnumPipe(KINDS)) kind: Holder['kind'], @Param('holder', ParseUUIDPipe) id: string) {
        return this.holdings.view(user, { kind, id });
    }

    @Post('of/:kind/:holder')
    take(@CurrentUser() user: Me, @Param('kind', new ParseEnumPipe(KINDS)) kind: Holder['kind'], @Param('holder', ParseUUIDPipe) id: string, @Body(new ZodPipe(takePropertyInput)) body: TakePropertyInput) {
        return this.holdings.take(user, { kind, id }, body);
    }

    @Post(':id/buy')
    buy(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(buyPropertyInput)) body: { accountId: string | null }) {
        return this.holdings.buy(user, id, body.accountId);
    }

    @Post(':id/home')
    move(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(movePropertyInput)) body: MovePropertyInput) {
        return this.holdings.move(user, id, body);
    }

    @Delete(':id')
    leave(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.holdings.leave(user, id);
    }

    @Put(':id/handover')
    handover(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(handoverInput)) body: { runnerId: string | null }) {
        return this.holdings.handover(user, id, body.runnerId);
    }

    @Post(':id/handover')
    answer(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(answerInput)) body: { yes: boolean }) {
        return this.holdings.answerHandover(user, id, body.yes);
    }

    @Post(':id/sale')
    sell(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(sellPropertyInput)) body: SellPropertyInput) {
        return this.holdings.sell(user, id, body);
    }

    @Delete(':id/sale')
    @HttpCode(200)
    unsell(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.holdings.unsell(user, id);
    }

    @Put(':id/rooms')
    rooms(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(propertyRoomsInput)) body: PropertyRoomsInput) {
        return this.holdings.setRooms(user, id, body);
    }

    @Post(':id/bedrooms')
    install(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(installBedroomInput)) body: InstallBedroomInput) {
        return this.holdings.installBedroom(user, id, body);
    }

    @Put(':id/bedrooms/:room')
    bedroom(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('room', ParseUUIDPipe) room: string, @Body(new ZodPipe(bedroomClassInput)) body: BedroomClassInput) {
        return this.holdings.setBedroomClass(user, id, room, body);
    }

    @Put(':id/parking')
    parking(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(parkingSpotsInput)) body: ParkingSpotsInput) {
        return this.holdings.setSpots(user, id, body);
    }

    @Put(':id/improvements/:key')
    improvement(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('key') key: string, @Body(new ZodPipe(improvementRoomInput)) body: { roomId: string | null }) {
        return this.holdings.placeImprovement(user, id, key, body.roomId);
    }

    /** An admin changing its numbers */
    @Put(':id')
    adjust(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(propertyAdminInput)) body: PropertyAdminInput) {
        return this.holdings.adjust(user, id, body);
    }
}
