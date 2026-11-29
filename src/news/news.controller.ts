import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { type Me, newsInput, type NewsInput } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { NewsService } from './news.service';

@Controller('api/news')
@UseGuards(AuthGuard)
export class NewsController {
    constructor(private readonly news: NewsService) {}

    @Get()
    list(@CurrentUser() user: Me) {
        return this.news.list(user);
    }

    /** By link or UUID. */
    @Get(':id')
    get(@CurrentUser() user: Me, @Param('id') ref: string) {
        return this.news.get(user, ref);
    }

    @Post()
    create(@CurrentUser() user: Me, @Body(new ZodPipe(newsInput)) body: NewsInput) {
        return this.news.create(user, body);
    }

    @Patch(':id')
    update(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @Body(new ZodPipe(newsInput)) body: NewsInput) {
        return this.news.update(user, id, body);
    }

    @Delete(':id')
    @HttpCode(204)
    delete(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string) {
        return this.news.delete(user, id);
    }
}

/**
 * A picture from this server, for the tabloid export (see NewsService.picture). Public, like
 * the pictures themselves (in the bucket, or /images locally).
 */
@Controller('api/news/pictures')
export class NewsPicturesController {
    constructor(private readonly news: NewsService) {}

    @Get(':id')
    async picture(@Param('id', ParseUUIDPipe) id: string, @Res() res: Response) {
        const data = await this.news.picture(id);
        res.setHeader('Content-Type', 'image/webp');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(data);
    }
}
