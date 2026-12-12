import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { allFilesQuery, type AllFilesQuery } from '../shared/files';
import type { Me } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { AllFilesService } from './all-files.service';

/** Everyone's files and shards, for admins (Admin, All files). */
@Controller('api/all-files')
@UseGuards(AuthGuard)
export class AllFilesController {
    constructor(private readonly all: AllFilesService) {}

    @Get()
    files(@CurrentUser() user: Me, @Query(new ZodPipe(allFilesQuery)) query: AllFilesQuery) {
        return this.all.files(user, query);
    }

    @Get('shards')
    shards(@CurrentUser() user: Me, @Query(new ZodPipe(allFilesQuery)) query: AllFilesQuery) {
        return this.all.shards(user, query);
    }
}
