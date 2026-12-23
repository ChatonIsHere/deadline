import { Body, Controller, Delete, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { rentSpaceInput, type RentSpaceInput, streetInput, type StreetInput } from '../shared/rented-parking';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { ParkingService } from './parking.service';

/** Where a runner keeps one of their vehicles (see ParkingService). */
@Controller('api/runners/:runnerId/vehicles/:vehicleId/parking')
@UseGuards(AuthGuard)
export class ParkingController {
    constructor(private readonly parking: ParkingService) {}

    @Put()
    @HttpCode(204)
    street(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string, @Body(new ZodPipe(streetInput)) body: StreetInput) {
        return this.parking.street(user, runnerId, vehicleId, body.street);
    }

    @Post()
    @HttpCode(204)
    rent(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string, @Body(new ZodPipe(rentSpaceInput)) body: RentSpaceInput) {
        return this.parking.rent(user, runnerId, vehicleId, body);
    }

    @Delete()
    @HttpCode(204)
    stop(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('vehicleId', ParseUUIDPipe) vehicleId: string) {
        return this.parking.stop(user, runnerId, vehicleId);
    }
}
