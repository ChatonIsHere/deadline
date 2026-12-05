import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../cache/cache.service';
import { SettingsService } from '../settings/settings.service';
import type { ChatGif, GifResults } from '../shared/schemas';

const API = 'https://api.giphy.com/v1/gifs';
const PAGE = 24;
/** What GIPHY lets through: kept to PG-13, like Discord's own picker */
const RATING = 'pg-13';
/** Searches and trending are cached, so a busy table doesn't spend the key's hourly allowance */
const LIST_SECONDS = 10 * 60;
const GIF_SECONDS = 24 * 60 * 60;

interface GiphyImage {
    url?: string;
    width?: string;
    height?: string;
}
interface GiphyGif {
    id: string;
    title?: string;
    images?: { fixed_width?: GiphyImage; downsized?: GiphyImage; original?: GiphyImage };
}

/**
 * The chat's GIF keyboard, from GIPHY. Searches go through here with the board's key (set by an
 * admin in Settings), so players' browsers only load the pictures. A GIF sent in a message is
 * looked up again by its ID, so only GIPHY's own pictures can be posted that way.
 */
@Injectable()
export class GifsService {
    private readonly logger = new Logger(GifsService.name);

    constructor(
        private readonly settings: SettingsService,
        private readonly cache: CacheService,
    ) {}

    /** Whether there's a key to search with */
    ready(): boolean {
        return !!this.settings.giphyKey();
    }

    /** What's trending (no words), or a search (3 characters or more). `offset` for the next page. */
    async search(words: string, offset = 0): Promise<GifResults> {
        const q = words.trim().replace(/\s+/g, ' ').slice(0, 50).toLowerCase();
        const at = Math.max(0, Math.min(Math.floor(offset), 4900));
        if (q && q.length < 3) return { results: [], next: null };
        return this.cache.remember(`gifs:${q || '~trending'}:${at}`, LIST_SECONDS, async () => {
            const params = new URLSearchParams({ limit: String(PAGE), offset: String(at), rating: RATING, ...(q && { q, lang: 'en' }) });
            const body = await this.call<{ data: GiphyGif[]; pagination?: { total_count?: number; count?: number; offset?: number } }>(`${q ? '/search' : '/trending'}?${params}`);
            const results = body.data.map(toGif).filter((g): g is ChatGif & { preview: ChatGif } => !!g);
            const total = body.pagination?.total_count ?? 0;
            const next = at + body.data.length;
            return { results, next: body.data.length === PAGE && (!total || next < total) ? next : null };
        });
    }

    /** One GIF by its GIPHY ID, for a message. */
    async get(id: string): Promise<ChatGif> {
        if (!/^\w{1,40}$/.test(id)) throw new BadRequestException('No such GIF.');
        const gif = await this.cache.remember(`gif:${id}`, GIF_SECONDS, async () => {
            const body = await this.call<{ data: GiphyGif | [] }>(`/${id}?${new URLSearchParams({ rating: RATING })}`);
            const found = Array.isArray(body.data) ? null : toGif(body.data);
            return found ? { id: found.id, title: found.title, url: found.url, width: found.width, height: found.height } : null;
        });
        if (!gif) throw new BadRequestException('No such GIF.');
        return gif;
    }

    /** Whether GIPHY takes a key, before an admin saves it. */
    async check(key: string): Promise<boolean> {
        const res = await fetch(`${API}/trending?${new URLSearchParams({ api_key: key, limit: '1' })}`).catch(() => null);
        return !!res?.ok;
    }

    private async call<T>(path: string): Promise<T> {
        const key = this.settings.giphyKey();
        if (!key) throw new BadRequestException("GIFs aren't set up on this board.");
        const res = await fetch(`${API}${path}${path.includes('?') ? '&' : '?'}api_key=${encodeURIComponent(key)}`).catch((err: Error) => {
            this.logger.warn(`GIPHY unreachable: ${err.message}`);
            return null;
        });
        if (!res?.ok) {
            if (res) this.logger.warn(`GIPHY said ${res.status} for ${path.split('?')[0]}`);
            throw new BadRequestException(res?.status === 429 ? 'Too many GIF searches right now. Try again in a bit.' : "Couldn't reach GIPHY.");
        }
        return (await res.json()) as T;
    }
}

/** A GIPHY result as the board keeps it: the picture for messages (under 2MB) and a small one for the picker. */
function toGif(g: GiphyGif): (ChatGif & { preview: ChatGif }) | null {
    const full = g.images?.downsized?.url ? g.images.downsized : g.images?.original;
    const small = g.images?.fixed_width ?? full;
    if (!full?.url || !small?.url || !isGiphy(full.url) || !isGiphy(small.url)) return null;
    const title = (g.title ?? '').slice(0, 140) || 'GIF';
    const size = (i: GiphyImage) => ({ width: Number(i.width) || 200, height: Number(i.height) || 200 });
    return { id: g.id, title, url: full.url, ...size(full), preview: { id: g.id, title, url: small.url, ...size(small) } };
}

const isGiphy = (url: string) => /^https:\/\/media\d*\.giphy\.com\//.test(url);
