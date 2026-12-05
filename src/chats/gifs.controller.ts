import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import type { GifResults } from '../shared/schemas';
import { GifsService } from './gifs.service';

/** The chat's GIF keyboard: what's trending, or a search (?q=, 3 characters or more), a page at a time (?offset=). */
@Controller('api/gifs')
@UseGuards(AuthGuard)
export class GifsController {
    constructor(private readonly gifs: GifsService) {}

    @Get()
    search(@Query('q') q = '', @Query('offset') offset = '0'): Promise<GifResults> {
        return this.gifs.search(String(q), Number(offset) || 0);
    }
}
