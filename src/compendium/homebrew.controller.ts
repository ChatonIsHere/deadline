import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type HomebrewApproval, homebrewApproval, type HomebrewInput, homebrewInput, type HomebrewRefusal, homebrewRefusal } from '../shared/compendium/homebrew';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { HomebrewService } from './homebrew.service';

/** Compendium entries players make, and the admins' answers (see HomebrewService). */
@Controller('api/compendium')
@UseGuards(AuthGuard)
export class HomebrewController {
    constructor(private readonly homebrew: HomebrewService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.homebrew.list(user);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(homebrewInput)) body: HomebrewInput) {
        return this.homebrew.create(user, body);
    }

    @Put(':id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(homebrewInput)) body: HomebrewInput) {
        return this.homebrew.update(user, id, body);
    }

    @Post(':id/approve')
    approve(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(homebrewApproval)) { version }: HomebrewApproval) {
        return this.homebrew.approve(user, id, version);
    }

    @Post(':id/refuse')
    refuse(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(homebrewRefusal)) { version, reason }: HomebrewRefusal) {
        return this.homebrew.refuse(user, id, version, reason);
    }

    /** Takes back what they sent in. */
    @Delete(':id/sent')
    @HttpCode(204)
    withdraw(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.homebrew.withdraw(user, id);
    }

    @Delete(':id')
    @HttpCode(204)
    remove(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.homebrew.remove(user, id);
    }
}
