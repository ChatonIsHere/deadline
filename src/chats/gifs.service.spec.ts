import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { CacheService } from '../cache/cache.service';
import type { SettingsService } from '../settings/settings.service';
import { GifsService } from './gifs.service';

/** GIPHY's answer, trimmed to what the board reads */
const giphy = (id: string, title = 'Choom waving') => ({
    id,
    title,
    images: {
        fixed_width: { url: `https://media2.giphy.com/media/${id}/200w.gif`, width: '200', height: '150' },
        downsized: { url: `https://media2.giphy.com/media/${id}/giphy-downsized.gif`, width: '480', height: '360' },
    },
});

const realFetch = globalThis.fetch;
let asked: string[] = [];
const answer = (body: unknown, status = 200) => {
    globalThis.fetch = (async (url: string) => {
        asked.push(String(url));
        return new Response(JSON.stringify(body), { status });
    }) as typeof fetch;
};

describe('GifsService', () => {
    afterEach(() => {
        globalThis.fetch = realFetch;
        asked = [];
    });
    const make = (key: string | null = 'k3y') => new GifsService({ giphyKey: () => key } as unknown as SettingsService, new CacheService());

    it('searches from three characters, trending with none, and keeps only GIPHY pictures', async () => {
        const gifs = make();
        answer({ data: [giphy('abc'), { id: 'bad', images: { downsized: { url: 'https://evil.example/x.gif' } } }], pagination: { total_count: 2 } });
        const found = await gifs.search('  Wave Hello ');
        assert.equal(found.results.length, 1);
        assert.deepEqual(found.results[0], {
            id: 'abc',
            title: 'Choom waving',
            url: 'https://media2.giphy.com/media/abc/giphy-downsized.gif',
            width: 480,
            height: 360,
            preview: { id: 'abc', title: 'Choom waving', url: 'https://media2.giphy.com/media/abc/200w.gif', width: 200, height: 150 },
        });
        assert.equal(found.next, null);
        assert.match(asked[0], /\/search\?.*rating=pg-13.*q=wave\+hello.*api_key=k3y/);
        // Cached: the same search doesn't ask again
        await gifs.search('wave hello');
        assert.equal(asked.length, 1);
        assert.deepEqual(await gifs.search('wa'), { results: [], next: null });
        assert.equal(asked.length, 1);
        await gifs.search('');
        assert.match(asked[1], /\/trending\?/);
    });

    it('looks a GIF up by its ID for a message, and says when it is not set up or GIPHY says no', async () => {
        answer({ data: giphy('xyz', '') });
        assert.deepEqual(await make().get('xyz'), { id: 'xyz', title: 'GIF', url: 'https://media2.giphy.com/media/xyz/giphy-downsized.gif', width: 480, height: 360 });
        await assert.rejects(make().get('../etc'), /No such GIF/);
        await assert.rejects(make(null).get('xyz2'), /aren't set up/);
        answer({ message: 'slow down' }, 429);
        await assert.rejects(make().search('dancing'), /Too many/);
        assert.equal(make(null).ready(), false);
    });
});
