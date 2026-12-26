import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import type { NewsArticle, NewsBox } from '@prisma/client';
import { NewsPostService } from '../discord/news-post.service';
import { LibraryService } from '../library/library.service';
import { PrismaService } from '../prisma/prisma.service';
import { CouponsService } from '../rewards/coupons.service';
import { SettingsService } from '../settings/settings.service';
import { plainFile } from '../shared/images';
import { type Me, type NewsArticleView, type NewsBoxStyle, type NewsInput, type NewsSection, type NewsSummary } from '../shared/schemas';
import { gigRefPrefix, isUuid, newsRef } from '../shared/slug';
import { StorageService } from '../storage/storage.service';

/** How much of the body a list shows. */
const EXCERPT = 280;

/** Markdown to a line of plain text, for the excerpt. */
export function plainText(markdown: string): string {
    return markdown
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^\s{0,3}(>|[-*+]|\d+\.)\s+/gm, '')
        .replace(/[*_~`#]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

const excerpt = (body: string) => {
    const text = plainText(body);
    if (text.length <= EXCERPT) return text;
    const cut = text.slice(0, EXCERPT);
    return `${cut.slice(0, cut.lastIndexOf(' ') > 0 ? cut.lastIndexOf(' ') : EXCERPT)}...`;
};

/**
 * Night City Today, the campaign's news site. Admins write, publish and take down articles;
 * everyone signed in reads the published ones. Drafts are admins only.
 */
@Injectable()
export class NewsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly library: LibraryService,
        private readonly storage: StorageService,
        private readonly settings: SettingsService,
        private readonly coupons: CouponsService,
        private readonly posts: NewsPostService,
    ) {}

    /** Whether a story is in the breaking news ticker: breaking, published, and within the time limit. */
    private inTicker(row: NewsArticle, now = Date.now()): boolean {
        if (!row.breaking || !row.publishedAt) return false;
        const hours = this.settings.get().breakingHours;
        return !hours || now - row.publishedAt.getTime() < hours * 3_600_000;
    }

    /** Newest first. Admins get drafts too, at the top. */
    async list(user: Me): Promise<NewsSummary[]> {
        const rows = await this.prisma.newsArticle.findMany({
            where: user.isAdmin ? {} : { publishedAt: { not: null } },
            orderBy: [{ publishedAt: { sort: 'desc', nulls: 'first' } }, { createdAt: 'desc' }],
        });
        return rows.map((row) => summary(row, this.inTicker(row)));
    }

    /** An article's ID from its link ("9c1e0b7a-cyberpsycho-on-the-loose") or UUID. */
    async resolve(ref: string): Promise<string> {
        if (isUuid(ref)) {
            const row = await this.prisma.newsArticle.findUnique({ where: { id: ref.toLowerCase() }, select: { id: true } });
            if (row) return row.id;
        }
        const prefix = gigRefPrefix(ref);
        if (prefix) {
            const [row] = await this.prisma.$queryRaw<{ id: string }[]>`SELECT id FROM news_articles WHERE id::text LIKE ${`${prefix}%`} LIMIT 1`;
            if (row) return row.id;
        }
        throw new NotFoundException('No such article.');
    }

    async get(user: Me, ref: string): Promise<NewsArticleView> {
        const row = await this.prisma.newsArticle.findUnique({ where: { id: await this.resolve(ref) }, include: { boxes: { orderBy: { position: 'asc' } } } });
        // Drafts don't exist for players
        if (!row || (!row.publishedAt && !user.isAdmin)) throw new NotFoundException('No such article.');
        return { ...view(row, this.inTicker(row)), coupons: await this.coupons.forArticle(user, row.id, !!row.publishedAt), ...(user.isAdmin && { onDiscord: !!row.discordMessageId }) };
    }

    async create(user: Me, input: NewsInput): Promise<NewsArticleView> {
        this.admin(user);
        await this.checkImages(input);
        this.coupons.check(input.coupons);
        const row = await this.prisma.$transaction(async (tx) => {
            const made = await tx.newsArticle.create({
                data: { ...fields(input), publishedAt: input.published ? new Date() : null, createdBy: user.id, boxes: { create: boxes(input) } },
            });
            await this.coupons.sync(tx, made.id, input.coupons);
            return made;
        });
        await this.library.refreshUsage(imagesOf(input));
        return this.get(user, row.id);
    }

    async update(user: Me, id: string, input: NewsInput): Promise<NewsArticleView> {
        this.admin(user);
        const before = await this.prisma.newsArticle.findUnique({ where: { id }, include: { boxes: true } });
        if (!before) throw new NotFoundException('No such article.');
        await this.checkImages(input);
        this.coupons.check(input.coupons);
        // Publishing keeps the first date it went out; taking it down makes it a draft again
        const publishedAt = input.published ? (before.publishedAt ?? new Date()) : null;
        await this.prisma.$transaction(async (tx) => {
            await tx.newsBox.deleteMany({ where: { articleId: id } });
            await tx.newsArticle.update({ where: { id }, data: { ...fields(input), publishedAt, boxes: { create: boxes(input) } } });
            await this.coupons.sync(tx, id, input.coupons);
        });
        await this.library.refreshUsage([...imagesOf(input), before.imageId, ...before.boxes.map((b) => b.imageId)]);
        if (before.discordMessageId) {
            // The coupons follow by themselves; the tabloid waits for someone to send it again
            if (publishedAt) this.posts.refresh(id);
            else void this.posts.takeDown(id);
        }
        return this.get(user, id);
    }

    async delete(user: Me, id: string) {
        this.admin(user);
        const before = await this.prisma.newsArticle.findUnique({ where: { id }, include: { boxes: true } });
        if (!before) throw new NotFoundException('No such article.');
        await this.prisma.newsArticle.delete({ where: { id } });
        await this.library.refreshUsage([before.imageId, ...before.boxes.map((b) => b.imageId)]);
        if (before.discordMessageId) void this.posts.deleted(id, before);
    }

    /**
     * A picture's full-size file, from this server rather than the bucket. The tabloid export
     * draws the page onto a canvas in the browser, which needs pictures from the same origin
     * (the bucket doesn't send CORS headers).
     */
    async picture(id: string): Promise<Buffer> {
        const data = await this.storage.get(plainFile(id));
        if (!data) throw new NotFoundException();
        return data;
    }

    private admin(user: Me) {
        if (!user.isAdmin) throw new ForbiddenException('Only admins write the news.');
    }

    private async checkImages(input: NewsInput) {
        for (const id of imagesOf(input)) {
            if (!(await this.library.exists(id))) throw new BadRequestException('A picture is gone. Upload it again.');
        }
    }
}

const imagesOf = (input: NewsInput) => [input.imageId, ...input.boxes.map((b) => b.imageId)].filter((i): i is string => !!i);

const fields = (input: NewsInput) => ({
    headline: input.headline,
    subheadline: input.subheadline,
    tagline: input.tagline,
    section: input.section,
    desk: input.desk,
    byline: input.byline,
    body: input.body,
    imageId: input.imageId,
    imageCaption: input.imageCaption,
    slogan: input.slogan,
    breaking: input.breaking,
});

const boxes = (input: NewsInput) => input.boxes.map((b, position) => ({ position, style: b.style, title: b.title, body: b.body, imageId: b.imageId }));

function summary(row: NewsArticle, inTicker: boolean): NewsSummary {
    return {
        id: row.id,
        ref: newsRef(row),
        headline: row.headline,
        subheadline: row.subheadline,
        section: row.section as NewsSection,
        desk: row.desk,
        byline: row.byline,
        imageId: row.imageId,
        breaking: row.breaking,
        inTicker,
        published: !!row.publishedAt,
        publishedAt: row.publishedAt?.getTime() ?? null,
        updatedAt: row.updatedAt.getTime(),
        excerpt: excerpt(row.body),
    };
}

function view(row: NewsArticle & { boxes: NewsBox[] }, inTicker: boolean): Omit<NewsArticleView, 'coupons'> {
    return {
        ...summary(row, inTicker),
        tagline: row.tagline,
        body: row.body,
        imageCaption: row.imageCaption,
        slogan: row.slogan,
        boxes: row.boxes.map((b) => ({ style: b.style as NewsBoxStyle, title: b.title, body: b.body, imageId: b.imageId })),
    };
}
