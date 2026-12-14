import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { netCraftedInput, type NetCraftedInput, netCreateInput, type NetCreateInput, netNewInput, type NetNewInput, netSaveInput, type NetSaveInput } from '../shared/net';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { NetService } from './net.service';

/** A crew's NET Architectures, kept with the crew (see NetService). */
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

    /** Admins: what's been crafted, or hasn't after all. */
    @Put(':netId/crafted')
    markCrafted(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string, @Body(new ZodPipe(netCraftedInput)) body: NetCraftedInput) {
        return this.net.markCrafted(user, id, netId, body);
    }

    @Delete(':netId')
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.remove(user, id, netId);
    }
}

/** A player's own NET Architectures, and view-only links to them (see NetService). */
@Controller('api/net')
@UseGuards(AuthGuard)
export class OwnNetController {
    constructor(private readonly net: NetService) {}

    @Get()
    mine(@CurrentUser() user: Me) {
        return this.net.mine(user);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(netNewInput)) body: NetNewInput) {
        return this.net.createOwn(user, body);
    }

    @Get('shared/:token')
    shared(@CurrentUser() user: Me, @Param('token') token: string) {
        return this.net.shared(user, token);
    }

    @Post('shared/:token/copy')
    copyShared(@CurrentUser() user: Me, @Param('token') token: string) {
        return this.net.copy(user, { token });
    }

    @Get(':netId')
    get(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.get(user, null, netId);
    }

    @Put(':netId')
    save(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string, @Body(new ZodPipe(netSaveInput)) body: NetSaveInput) {
        return this.net.save(user, null, netId, body);
    }

    /** Copies one they can see (theirs or a crew's) into their own. */
    @Post(':netId/copy')
    copy(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.copy(user, { netId });
    }

    @Post(':netId/share')
    share(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.share(user, netId, true);
    }

    @Delete(':netId/share')
    unshare(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.share(user, netId, false);
    }

    @Post(':netId/bought')
    markBought(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.markBought(user, null, netId);
    }

    @Delete(':netId/bought')
    clearBought(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.clearBought(user, null, netId);
    }

    @Put(':netId/crafted')
    markCrafted(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string, @Body(new ZodPipe(netCraftedInput)) body: NetCraftedInput) {
        return this.net.markCrafted(user, null, netId, body);
    }

    @Delete(':netId')
    remove(@CurrentUser() user: Me, @Param('netId', ParseUUIDPipe) netId: string) {
        return this.net.remove(user, null, netId);
    }
}
