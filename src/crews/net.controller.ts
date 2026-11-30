import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { netCreateInput, type NetCreateInput, netSaveInput, type NetSaveInput } from '../shared/net';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { NetService } from './net.service';

/** A crew's NET Architectures (see NetService). */
@Controller('api/crews/:id/net')
@UseGuards(AuthGuard)
export class NetController {
    constructor(private readonly net: NetService) {}

    @Get()
    list(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.net.list(user, id);
    }

    @Post()
    create(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(netCreateInput)) body: NetCreateInput) {
        return this.net.create(user, id, body);
    }

    @Get(':netId')
    get(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.get(user, id, netId);
    }

    @Put(':netId')
    save(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string, @Body(new ZodPipe(netSaveInput)) body: NetSaveInput) {
        return this.net.save(user, id, netId, body);
    }

    @Post(':netId/bought')
    markBought(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.markBought(user, id, netId);
    }

    @Delete(':netId/bought')
    clearBought(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.clearBought(user, id, netId);
    }

    @Delete(':netId')
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.remove(user, id, netId);
    }
}
