import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { nightMarketEdit, type NightMarketEdit, nightMarketInput, type NightMarketInput } from '../shared/night-market';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { NightMarketService } from './night-market.service';

@Controller('api/runners/:runnerId/night-markets')
@UseGuards(AuthGuard)
export class NightMarketController {
    constructor(private readonly markets: NightMarketService) {}

    @Get()
    view(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string) {
        return this.markets.view(user, runnerId);
    }

    @Post()
    setUp(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Body(new ZodPipe(nightMarketInput)) body: NightMarketInput) {
        return this.markets.setUp(user, runnerId, body);
    }

    @Put(':id')
    edit(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(nightMarketEdit)) body: NightMarketEdit) {
        return this.markets.edit(user, runnerId, id, body);
    }

    @Delete(':id')
    remove(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.markets.remove(user, runnerId, id);
    }

    @Post(':id/post')
    post(@CurrentUser() user: Me, @Param('runnerId', ParseUUIDPipe) runnerId: string, @Param('id', ParseUUIDPipe) id: string) {
        return this.markets.post(user, runnerId, id);
    }
}
