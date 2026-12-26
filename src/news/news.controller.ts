import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Patch, Post, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { AuthGuard, CurrentUser } from '../auth/auth.guard';
import { NewsPostService } from '../discord/news-post.service';
import { MAX_TABLOID } from '../shared/images';
import { type Me, newsInput, type NewsInput } from '../shared/schemas';
import { ZodPipe } from '../zod.pipe';
import { NewsService } from './news.service';

@Controller('api/news')
@UseGuards(AuthGuard)
export class NewsController {
    constructor(
        private readonly news: NewsService,
        private readonly posts: NewsPostService,
    ) {}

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

    /** Posts a published story to the news channel, or updates it there. Multipart, with the tabloid as `file`. */
    @Post(':id/discord')
    @HttpCode(200)
    @UseInterceptors(FileInterceptor('file', { limits: { fileSize: MAX_TABLOID } }))
    async discord(@CurrentUser() user: Me, @Param('id', ParseUUIDPipe) id: string, @UploadedFile() file: Express.Multer.File | undefined) {
        if (!file) throw new BadRequestException('No picture.');
        await this.posts.post(user, id, file.buffer);
        return this.news.get(user, id);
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
