import { Body, Controller, Delete, Get, Param, ParseEnumPipe, ParseUUIDPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import type { FileOwner } from '../shared/files';
import { type ContainerInput, containerInput, type ContainerPatch, containerPatch, type ItemMove, itemMove, type LogQuery, logQuery, roomInput } from '../shared/inventory';
import { crewItemCountInput, crewItemInput, type CrewItemInput, type Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { InventoryService } from './inventory.service';

type Kind = FileOwner['kind'];
const OwnerKind = () => Param('kind', new ParseEnumPipe({ crews: 'crews', runners: 'runners' }));
const Id = (name: string) => Param(name, ParseUUIDPipe);

/** What a crew or a runner keeps (see InventoryService): /api/inventory/crews/<id>, /api/inventory/runners/<id>. */
@Controller('api/inventory/:kind/:id')
@UseGuards(AuthGuard)
export class InventoryController {
    constructor(private readonly inventory: InventoryService) {}

    @Get()
    show(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string) {
        return this.inventory.show(user, { kind, id });
    }

    /** Where things from here can go. */
    @Get('places')
    places(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string) {
        return this.inventory.places(user, { kind, id });
    }

    /** What's been stored, taken and moved, newest first: one container's, or all they can see into. */
    @Get('history')
    history(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Query(new ZodPipe(logQuery)) query: LogQuery) {
        return this.inventory.history(user, { kind, id }, query);
    }

    @Post('rooms')
    addRoom(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Body(new ZodPipe(roomInput)) body: { name: string }) {
        return this.inventory.addRoom(user, { kind, id }, body.name);
    }

    @Patch('rooms/:roomId')
    renameRoom(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('roomId') roomId: string, @Body(new ZodPipe(roomInput)) body: { name: string }) {
        return this.inventory.renameRoom(user, { kind, id }, roomId, body.name);
    }

    @Delete('rooms/:roomId')
    removeRoom(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('roomId') roomId: string) {
        return this.inventory.removeRoom(user, { kind, id }, roomId);
    }

    @Post('containers')
    addContainer(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Body(new ZodPipe(containerInput)) body: ContainerInput) {
        return this.inventory.addContainer(user, { kind, id }, body);
    }

    @Patch('containers/:containerId')
    saveContainer(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('containerId') containerId: string, @Body(new ZodPipe(containerPatch)) body: ContainerPatch) {
        return this.inventory.saveContainer(user, { kind, id }, containerId, body);
    }

    @Delete('containers/:containerId')
    removeContainer(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('containerId') containerId: string) {
        return this.inventory.removeContainer(user, { kind, id }, containerId);
    }

    @Post('containers/:containerId/items')
    store(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('containerId') containerId: string, @Body(new ZodPipe(crewItemInput)) body: CrewItemInput) {
        return this.inventory.store(user, { kind, id }, containerId, body);
    }

    @Patch('items/:itemId')
    saveItem(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('itemId') itemId: string, @Body(new ZodPipe(crewItemInput)) body: CrewItemInput) {
        return this.inventory.saveItem(user, { kind, id }, itemId, body);
    }

    @Delete('items/:itemId')
    removeItem(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('itemId') itemId: string) {
        return this.inventory.removeItem(user, { kind, id }, itemId);
    }

    @Post('items/:itemId/count')
    count(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('itemId') itemId: string, @Body(new ZodPipe(crewItemCountInput)) body: { by: number }) {
        return this.inventory.count(user, { kind, id }, itemId, body.by);
    }

    /** Some or all of it to another container: here, or between a crew and a runner of yours in it. */
    @Post('items/:itemId/move')
    move(@CurrentUser() user: Me, @OwnerKind() kind: Kind, @Id('id') id: string, @Id('itemId') itemId: string, @Body(new ZodPipe(itemMove)) body: ItemMove) {
        return this.inventory.move(user, { kind, id }, itemId, body);
    }
}
