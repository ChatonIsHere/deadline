import { Body, Controller, Delete, Get, Param, ParseEnumPipe, ParseUUIDPipe, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type FileOwner, storageGive, type StorageGive } from '../shared/files';
import { type SpacesInput, spacesInput } from '../shared/parking';
import { type Me, vehicleInput, type VehicleInput } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { GarageService } from './garage.service';

type Kind = FileOwner['kind'];
const OwnerKind = () => Param('kind', new ParseEnumPipe({ crews: 'crews', runners: 'runners' }));
const OwnerId = () => Param('id', ParseUUIDPipe);
const VehicleId = () => Param('vehicleId', ParseUUIDPipe);

/** A crew's or a runner's vehicles (see GarageService): /api/garage/crews/<id>, /api/garage/runners/<id>. */
@Controller('api/garage/:kind/:id')
@UseGuards(AuthGuard)
export class GarageController {
    constructor(private readonly garage: GarageService) {}

    @Get()
    show(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string) {
        return this.garage.show(user, { kind, id });
    }

    @Post()
    add(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(vehicleInput)) body: VehicleInput) {
        return this.garage.add(user, { kind, id }, body);
    }

    /** What its parking spaces are for. */
    @Put('spaces')
    setSpaces(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @Body(new ZodPipe(spacesInput)) body: SpacesInput) {
        return this.garage.setSpaces(user, { kind, id }, body);
    }

    @Patch(':vehicleId')
    save(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @VehicleId() vehicleId: string, @Body(new ZodPipe(vehicleInput)) body: VehicleInput) {
        return this.garage.save(user, { kind, id }, vehicleId, body);
    }

    @Delete(':vehicleId')
    remove(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @VehicleId() vehicleId: string) {
        return this.garage.remove(user, { kind, id }, vehicleId);
    }

    /** To a crew its runner is in, or to one of the crew's runners. */
    @Post(':vehicleId/give')
    give(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @OwnerId() id: string, @VehicleId() vehicleId: string, @Body(new ZodPipe(storageGive)) body: StorageGive) {
        return this.garage.give(user, { kind, id }, vehicleId, body.to);
    }
}
