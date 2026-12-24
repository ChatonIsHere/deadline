import { emptyDb, prisma } from '../test-db';
import assert from 'node:assert/strict';
import { after, beforeEach, describe, it } from 'node:test';
import { config } from '../config';
import type { CrewsService } from '../crews/crews.service';
import type { MembersService } from '../discord/members.service';
import type { GigsService } from '../gigs/gigs.service';
import type { RunnersService } from '../runners/runners.service';
import type { StorageService } from '../storage/storage.service';
import { LinkPreviewService } from './link-preview.service';

const asked = { resolve: async (ref: string) => ref };
const previews = new LinkPreviewService(
    prisma,
    { base: 'https://bucket/' } as unknown as StorageService,
    { isFixerRunner: (r: { role: string }) => r.role === 'Fixer' } as unknown as MembersService,
    asked as unknown as GigsService,
    asked as unknown as RunnersService,
    asked as unknown as CrewsService,
);

const NOWHERE = '00000000-0000-4000-8000-000000000000';
const gig = (status: 'draft' | 'pending' | 'rejected' | 'open' | 'completed') =>
    prisma.gig.create({
        data: {
            name: 'Quiet Exit',
            fixerName: 'Rook',
            location: 'Watson',
            brief: 'Get **in**, get out.',
            status,
            pay: 1000,
            createdBy: 'f',
            primaryObjective: ['Steal the shard'],
            objectives: { create: [{ position: 0, text: 'Leave no witnesses', hidden: true, bonus: 500 }] },
        } as never,
    });

/** Whether it's the site's own preview, which says nothing about the page */
const isSite = (p: { title: string }) => p.title.startsWith('DEADLINE //');

describe('LinkPreviewService', () => {
    beforeEach(emptyDb);
    after(() => prisma.$disconnect());

    it("shows a gig on the board, without anything hidden", async () => {
        const { id } = await gig('open');
        const p = await previews.forPath(`/gigs/${id}`);
        assert.equal(p.title, 'Quiet Exit');
        assert.match(p.description, /Open .* Rook .* Watson/);
        assert.match(p.description, /Get in, get out\./);
        assert.doesNotMatch(JSON.stringify(p), /witnesses|500/);
        assert.equal(p.url, `${config.PUBLIC_URL}/gigs/${id}`);
    });

    it("says nothing about a gig that isn't on the board yet", async () => {
        for (const status of ['draft', 'pending', 'rejected'] as const) {
            const { id } = await gig(status);
            const p = await previews.forPath(`/gigs/${id}`);
            assert.ok(isSite(p), status);
            assert.doesNotMatch(JSON.stringify({ ...p, url: '' }), /Quiet Exit/);
            assert.equal(await previews.card(`/gigs/${id}`), null, status);
        }
    });

    it("shows a fixer's page only for a fixer", async () => {
        const make = (handle: string, role: string) => prisma.runner.create({ data: { handle, slug: handle.toLowerCase(), role, ownerId: 'a' } as never });
        const [vex, rook] = [await make('Vex', 'Solo'), await make('Rook', 'Fixer')];
        assert.equal((await previews.forPath(`/runners/${vex.id}`)).title, 'Vex');
        assert.ok(isSite(await previews.forPath(`/fixers/${vex.id}`)));
        assert.equal((await previews.forPath(`/fixers/${rook.id}`)).title, 'Rook');
    });

    it("doesn't give away a story that isn't published", async () => {
        const story = (publishedAt: Date | null) => prisma.newsArticle.create({ data: { headline: 'Arasaka falls', subheadline: '', body: 'x', createdBy: 'f', publishedAt } as never });
        const [draft, out] = [await story(null), await story(new Date())];
        assert.ok(isSite(await previews.forPath(`/news/${draft.id}`)));
        assert.equal((await previews.forPath(`/news/${out.id}`)).title, 'Arasaka falls');
    });

    it("gives the site's own preview for every other page, and for a bad link", async () => {
        for (const path of ['/', '/admin/settings', '/gigs', `/gigs/${NOWHERE}`, '/gigs/not-an-id', '/runners/%E0%A4%A', `/runners/${NOWHERE}/bank`]) assert.ok(isSite(await previews.forPath(path)), path);
    });
});
