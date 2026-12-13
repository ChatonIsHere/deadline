import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Put, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { autoRecords, type AutoRecords, saveRecords, type SaveRecords } from '../shared/gig-records';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { GigRecordsService } from './gig-records.service';

/** Records of finished gigs, kept as files (see GigRecordsService). */
@Controller('api/gig-records')
@UseGuards(AuthGuard)
export class GigRecordsController {
    constructor(private readonly records: GigRecordsService) {}

    @Get('gigs/:id')
    list(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.records.list(user, id);
    }

    @Post('gigs/:id')
    save(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(saveRecords)) body: SaveRecords) {
        return this.records.save(user, id, body);
    }

    /** Whether a runner's are saved by themselves, which, and where. */
    @Get('runners/:id')
    auto(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.records.auto(user, id);
    }

    @Put('runners/:id')
    setAuto(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(autoRecords)) body: AutoRecords) {
        return this.records.setAuto(user, id, body);
    }
}
