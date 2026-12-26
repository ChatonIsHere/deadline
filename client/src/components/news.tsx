import { type CouponInput, givesText, SCOPE_TEXT } from '@shared/rewards';
import { MAX_TABLOID } from '@shared/images';
import { DEFAULT_SLOGAN, NEWS_SECTIONS, type NewsArticleView, type NewsBoxInput, type NewsInput, type NewsSection } from '@shared/schemas';
import { NIGHT_CITY_TZ, wallTime, YEARS_AHEAD } from '@shared/time';
import DOMPurify from 'dompurify';
import { AlertTriangle, Scissors } from 'lucide-react';
import { marked } from 'marked';
import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { api, plainImageUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

// Night City Today, the campaign's news site. The site is dark, like a news site at night; the
// tabloid is a printed front page, made to be exported as a picture and passed around.

/** What the site and the tabloid show: an article, or the editor's form as it stands. */
export type PaperArticle = Omit<NewsInput, 'published'> & { publishedAt: number | null; ref?: string };

export const SECTION_LABELS: Record<NewsSection, string> = {
    gossip: 'Gossip',
    opinion: 'Opinion',
    weather: 'Weather',
    tech: 'Tech',
    lifestyle: 'Lifestyle',
    local: 'Local',
    business: 'Business',
    world: 'World',
};

/** The site's nav order: local news first. The tabloid uses NEWS_SECTIONS' order (two rows of four). */
export const SITE_SECTIONS: NewsSection[] = ['local', 'world', 'business', 'tech', 'lifestyle', 'gossip', 'opinion', 'weather'];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n: number) => String(n).padStart(2, '0');

/** The in-game date on Night City's clock: "November 28, 2077 - 06:21 AM". */
export function newsDate(ms: number, withTime = true): string {
    const w = wallTime(ms, NIGHT_CITY_TZ);
    // Through Date so 29 Feb rolls on in a year that doesn't have one
    const d = new Date(Date.UTC(w.year + YEARS_AHEAD, w.month - 1, w.day));
    const date = `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
    if (!withTime) return date;
    return `${date} - ${pad(w.hour % 12 || 12)}:${pad(w.minute)} ${w.hour < 12 ? 'AM' : 'PM'}`;
}

/** "2 hrs ago", or the date once it's a month old. */
export function timeAgo(ms: number, now = Date.now()): string {
    const minutes = Math.floor((now - ms) / 60_000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} ${hours === 1 ? 'hr' : 'hrs'} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} ${days === 1 ? 'day' : 'days'} ago`;
    return newsDate(ms, false);
}

/** The body opens with a dateline, as papers do. */
const withDateline = (body: string, dash = '—') => (body ? `**NIGHT CITY, NUSA ${dash}** ${body}` : '');

/** Markdown in the paper's own style (news-md), without the board's colours. */
export function NewsMarkdown({ text, className }: { text: string; className?: string }) {
    const html = DOMPurify.sanitize(marked.parse(text, { async: false, breaks: true }));
    return <div className={cn('news-md', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** The tabloid's paper: off-white, a little uneven. Its picture is drawn on it too. */
const NEWSPRINT = '#e8e7e3';

/**
 * The paper's name, leaning forward: NIGHT CITY then TODAY in red. `chrome` is the site's
 * brushed metal, `white` and `ink` plain colours for the tabloid (a gradient clipped to text
 * doesn't survive the export).
 */
export function Wordmark({ className, tone = 'chrome' }: { className?: string; tone?: 'chrome' | 'white' | 'ink' }) {
    const name = { chrome: 'bg-gradient-to-b from-white via-neutral-200 to-neutral-500 bg-clip-text text-transparent', white: 'text-white', ink: 'text-neutral-900' }[tone];
    return (
        <span className={cn('inline-block font-headline leading-none whitespace-nowrap uppercase', className)} style={{ transform: 'skewX(-9deg)' }}>
            <span className={name}>Night City</span>{' '}
            <span className="text-news">Today</span>
        </span>
    );
}

/** The kicker over a headline: the desk, or the section. */
export const kicker = (a: { desk: string; section: NewsSection }) => a.desk || SECTION_LABELS[a.section];

const taglineParts = (tagline: string) =>
    tagline
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

// The site

/** A box beside an article on the site. */
function SiteBox({ box }: { box: NewsBoxInput }) {
    if (box.style === 'quote') {
        return (
            <figure className="relative border border-news/40 bg-gradient-to-br from-[#3b0b0e] to-[#140709] p-5 pl-14">
                <span className="absolute top-2 left-4 font-headline text-6xl leading-none text-news">“</span>
                {box.imageId && <img src={plainImageUrl(box.imageId)} alt="" loading="lazy" decoding="async" className="mb-3 max-h-64 w-full object-cover" />}
                <NewsMarkdown text={box.body} className="font-paper text-lg leading-snug text-white italic" />
                {box.title && <figcaption className="mt-3 text-right font-label text-xs tracking-widest text-neutral-300 uppercase">— {box.title}</figcaption>}
            </figure>
        );
    }
    const alert = box.style === 'alert';
    return (
        <section className={cn('flex gap-3 p-4', alert ? 'border-2 border-news/80 bg-news/10' : 'border border-white/10 border-l-4 border-l-news bg-white/[0.03]')}>
            {alert && <AlertTriangle className="mt-0.5 size-10 shrink-0 text-news" strokeWidth={1.75} />}
            <div className="min-w-0 flex-1">
                {box.title && <h3 className="font-label text-lg leading-tight font-semibold tracking-wide text-news uppercase">{box.title}</h3>}
                {box.imageId && <img src={plainImageUrl(box.imageId)} alt="" loading="lazy" decoding="async" className="mt-2 max-h-64 w-full object-cover" />}
                {box.body && <NewsMarkdown text={box.body} className="mt-1 font-paper text-[15px] leading-snug text-neutral-200" />}
            </div>
        </section>
    );
}

/**
 * Which boxes take both columns on the site: quotes, and a box that would sit alone in its row
 * (before a quote, or last).
 */
function fullWidth(boxes: NewsBoxInput[]): boolean[] {
    let column = 0;
    return boxes.map((box, i) => {
        if (box.style === 'quote') {
            column = 0;
            return true;
        }
        const next = boxes[i + 1];
        const alone = column === 0 && (!next || next.style === 'quote');
        column = alone ? 0 : (column + 1) % 2;
        return alone;
    });
}

/** An article as the site shows it: kicker, headline, byline, then the body beside its picture and boxes. */
export function SiteArticle({ article }: { article: PaperArticle }) {
    const parts = taglineParts(article.tagline);
    const aside = !!article.imageId || article.boxes.length > 0;
    const spans = fullWidth(article.boxes);
    return (
        <article>
            <p className="inline-block bg-news/15 px-2 py-0.5 font-label text-sm font-semibold tracking-widest text-news-bright uppercase">{kicker(article)}</p>
            <h1 className="mt-2 font-headline text-4xl leading-[1.05] font-normal tracking-normal text-white normal-case md:text-6xl">{article.headline || 'Untitled'}</h1>
            {article.subheadline && <p className="mt-3 font-paper text-xl leading-snug text-neutral-300 md:text-2xl">{article.subheadline}</p>}
            {parts.length > 0 && (
                <p className="mt-3 flex flex-wrap gap-x-3 font-label text-sm font-medium tracking-wide text-neutral-400 uppercase">
                    {parts.map((p, i) => (
                        <span key={i} className={cn(i > 0 && 'border-l border-white/20 pl-3')}>
                            {p}
                        </span>
                    ))}
                </p>
            )}
            <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 pb-4 font-paper text-sm text-neutral-400">
                <span className="grid size-6 place-items-center rounded-full bg-news font-headline text-2xs text-white">NC</span>
                <span className="text-neutral-200">By {article.byline || 'Night City Today Staff'}</span>
                <span className="text-white/20">|</span>
                <span>Night City Today News</span>
                <span className="text-white/20">|</span>
                <span>{article.publishedAt ? newsDate(article.publishedAt) : 'Not published'}</span>
            </p>

            <div className={cn('mt-6 grid gap-6', aside ? 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]' : 'max-w-3xl')}>
                <NewsMarkdown text={withDateline(article.body, '–')} className="font-paper text-[17px] leading-relaxed text-neutral-200 [&_strong]:text-white" />
                {aside && (
                    <div className="space-y-4">
                        {article.imageId && (
                            <figure>
                                <img src={plainImageUrl(article.imageId)} alt="" className="w-full border border-white/10 object-cover" />
                                {article.imageCaption && <figcaption className="mt-2 font-paper text-sm text-neutral-400 italic">{article.imageCaption}</figcaption>}
                            </figure>
                        )}
                        {article.boxes.length > 0 && (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {article.boxes.map((box, i) => (
                                    <div key={i} className={cn(spans[i] && 'sm:col-span-2')}>
                                        <SiteBox box={box} />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </article>
    );
}

/** `when` is when it ends, if it does, and how many are left of a limited one */
export function couponMeta(c: { endsAt: number | null; left: number | null }, when: (ms: number) => string): string | undefined {
    const parts = [c.endsAt !== null && `Ends ${when(c.endsAt)}`, c.left !== null && `${c.left} left`].filter(Boolean);
    return parts.length ? `${parts.join('. ')}.` : undefined;
}

/**
 * A coupon under a story, cut-out style: what it gives, who can have it, and `children` under
 * that (its buttons, or what the reader got). `stamp` says it can't be had any more.
 */
export function CouponFace({ coupon, meta, stamp, children }: { coupon: Pick<CouponInput, 'title' | 'text' | 'scope' | 'ip' | 'eb' | 'dt' | 'hqIp'>; meta?: string; stamp?: string; children?: ReactNode }) {
    return (
        <div className={cn('relative border-2 border-dashed border-news/70 bg-news/5 p-4 pt-5', stamp && 'border-white/25 bg-transparent')}>
            <Scissors aria-hidden className="absolute -top-3 left-4 size-5 bg-[#0c0e14] px-0.5 text-news-bright" />
            <p className="font-label text-xs font-semibold tracking-widest text-news-bright uppercase">Coupon: {SCOPE_TEXT[coupon.scope]}</p>
            <p className="mt-1 font-headline text-2xl leading-tight text-white">{coupon.title || 'Untitled'}</p>
            <p className="mt-1 font-label text-xl font-bold tracking-wide text-news-bright">{givesText(coupon) || 'Nothing yet'}</p>
            {coupon.text && <p className="mt-2 font-paper text-sm text-neutral-300">{coupon.text}</p>}
            {meta && <p className="mt-2 font-paper text-xs text-neutral-400">{meta}</p>}
            {stamp && <p className="mt-3 inline-block -rotate-3 border-2 border-news px-2 font-label text-sm font-bold tracking-widest text-news-bright uppercase">{stamp}</p>}
            {children && <div className="mt-3 flex flex-wrap gap-2">{children}</div>}
        </div>
    );
}

// The tabloid: a printed front page, 1024px wide, at least as tall as a 2:3 poster.

export const TABLOID_WIDTH = 1024;
const TABLOID_MIN_HEIGHT = 1536;

/**
 * Pictures come from this server for the tabloid: it's drawn onto a canvas to export, and the
 * bucket doesn't allow that from another origin.
 */
const paperPicture = (id: string) => `/api/news/pictures/${id}`;

/**
 * The headline, as big as fits on one line. If that would make it small, two lines, then three:
 * a short headline runs across the page, a long one stacks.
 */
function FitHeadline({ text }: { text: string }) {
    const ref = useRef<HTMLHeadingElement>(null);
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        // Biggest size first; the smallest each number of lines may go before trying one more
        const tiers: [lines: number, smallest: number][] = [
            [1, 92],
            [2, 76],
            [3, 48],
        ];
        const fits = (size: number, lines: number) => {
            el.style.fontSize = `${size}px`;
            return el.scrollWidth <= el.clientWidth + 1 && el.offsetHeight <= size * 0.95 * lines + 4;
        };
        const fit = () => {
            for (const [lines, smallest] of tiers) {
                for (let size = 150; size >= smallest; size -= 2) if (fits(size, lines)) return;
            }
        };
        fit();
        // Again once the font arrives, in case it wasn't loaded yet
        void document.fonts.ready.then(fit);
    }, [text]);
    return (
        <h1 ref={ref} className="font-headline leading-[0.95] font-normal tracking-normal break-words text-neutral-950 uppercase">
            {text}
        </h1>
    );
}

/** A box on the tabloid: a black-titled panel, a red-titled one or a pull quote. */
function PaperBox({ box }: { box: NewsBoxInput }) {
    if (box.style === 'quote') {
        return (
            <figure className="relative h-full border-2 border-[#5e0d10] bg-gradient-to-br from-[#4a0c10] via-[#2a0709] to-[#120405] p-5 pl-16 text-white">
                <span className="absolute top-1 left-4 font-headline text-[90px] leading-none text-news">“</span>
                {box.imageId && <img src={paperPicture(box.imageId)} alt="" loading="lazy" decoding="async" className="mb-3 w-full object-cover" />}
                <NewsMarkdown text={box.body} className="font-paper text-[21px] leading-snug italic" />
                {box.title && <figcaption className="mt-3 text-right font-label text-[13px] font-medium tracking-[0.15em] text-white/80 uppercase">— {box.title}</figcaption>}
            </figure>
        );
    }
    const alert = box.style === 'alert';
    return (
        <section className={cn('h-full border-2', alert ? 'border-news bg-white/50' : 'border-neutral-900 bg-white/30')}>
            {box.title && (
                <h3 className={cn('px-3 py-1.5 font-label text-[21px] leading-tight font-semibold tracking-normal text-white uppercase', alert ? 'bg-news' : 'bg-neutral-900')}>{box.title}</h3>
            )}
            {box.imageId && <img src={paperPicture(box.imageId)} alt="" loading="lazy" decoding="async" className="w-full border-b-2 border-neutral-900 object-cover" />}
            {box.body && <NewsMarkdown text={box.body} className="px-3 py-2.5 font-paper text-[16px] leading-snug text-neutral-900" />}
        </section>
    );
}

/** The tabloid's masthead mark: the name stacked, with a NEWS tag. */
function PaperMark() {
    return (
        <div className="flex flex-col leading-none" style={{ transform: 'skewX(-9deg)' }}>
            <span className="font-headline text-[58px] tracking-tight text-neutral-950 uppercase">Night City</span>
            <span className="mt-1 flex items-center gap-2">
                <span className="font-headline text-[58px] text-news uppercase">Today</span>
                <span className="bg-neutral-950 px-2 py-1 font-label text-[18px] font-bold tracking-[0.2em] text-white">NEWS</span>
            </span>
        </div>
    );
}

/** A section button in the tabloid's masthead, with a cut corner. The article's own is red. */
function PaperTab({ label, active }: { label: string; active: boolean }) {
    return (
        <span
            className={cn('grid h-11 place-items-center font-label text-[19px] font-semibold tracking-wider text-white uppercase', active ? 'bg-news' : 'bg-neutral-950')}
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)' }}
        >
            {label}
        </span>
    );
}

/** The front page, ready to export. Fixed size, plain colours: it's drawn to a picture as it looks here. */
export function Tabloid({ article }: { article: PaperArticle }) {
    const parts = taglineParts(article.tagline);
    const side = article.boxes.slice(0, 2);
    const rest = article.boxes.slice(2);
    const aside = !!article.imageId || side.length > 0;
    const row = (items: ReactNode[]) => <div className={cn('grid gap-4', ['', 'grid-cols-1', 'grid-cols-2', 'grid-cols-3'][Math.min(items.length, 3)])}>{items}</div>;

    return (
        <div
            className="no-motion flex flex-col p-7 font-paper text-neutral-900"
            style={{
                width: TABLOID_WIDTH,
                minHeight: TABLOID_MIN_HEIGHT,
                // Newsprint: off-white, a little uneven
                backgroundColor: NEWSPRINT,
                backgroundImage:
                    'radial-gradient(circle at 20% 15%, rgb(255 255 255 / 0.55), transparent 45%), radial-gradient(circle at 85% 70%, rgb(0 0 0 / 0.05), transparent 50%), radial-gradient(circle at 50% 100%, rgb(0 0 0 / 0.06), transparent 60%)',
            }}
        >
            <header className="flex items-center gap-8 border-b-[3px] border-neutral-900 pb-5">
                <PaperMark />
                <div className="grid flex-1 grid-cols-4 gap-2.5">
                    {NEWS_SECTIONS.map((s) => (
                        <PaperTab key={s} label={SECTION_LABELS[s]} active={s === article.section} />
                    ))}
                </div>
            </header>

            <div className="mt-5 flex h-11 items-stretch">
                <span
                    className="flex items-center gap-3 bg-news pr-8 pl-4 font-label text-[24px] font-semibold tracking-wider text-white uppercase"
                    style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 22px) 100%, 0 100%)' }}
                >
                    {article.breaking ? 'Breaking news' : `${SECTION_LABELS[article.section]} news`}
                    <span className="tracking-[-0.15em] text-white/70">///</span>
                </span>
                <span className="-ml-3 flex flex-1 items-center bg-[#16181d] pl-8 font-label text-[19px] font-medium tracking-[0.12em] text-white uppercase">
                    Night City <span className="mx-3 text-news">•</span> {kicker(article)}
                </span>
            </div>

            <div className="mt-4">
                <FitHeadline text={`${article.headline || 'Untitled'}`} />
            </div>
            {article.subheadline && <p className="mt-3 font-paper text-[34px] leading-[1.1] font-bold text-neutral-900">{article.subheadline}</p>}
            {parts.length > 0 && (
                <p className="mt-2 flex flex-wrap font-paper text-[22px] font-bold text-neutral-800">
                    {parts.map((p, i) => (
                        <span key={i} className={cn('pr-3', i > 0 && 'border-l-2 border-neutral-800 pl-3')}>
                            {p}
                        </span>
                    ))}
                </p>
            )}
            <p className="mt-3 border-b-2 border-neutral-900 pb-2 font-paper text-[17px] text-neutral-800">
                By <b className="text-neutral-950">{article.byline || 'Night City Today Staff'}</b> <span className="mx-1.5">|</span> Night City Today News
                {article.publishedAt && (
                    <>
                        <span className="mx-1.5">|</span> {newsDate(article.publishedAt, false)}
                    </>
                )}
            </p>

            <div className={cn('mt-5 grid gap-6', aside ? 'grid-cols-[290px_1fr]' : 'grid-cols-1')}>
                <NewsMarkdown
                    text={withDateline(article.body)}
                    className={cn('font-paper text-[16.5px] leading-[1.36] text-neutral-900 [&_p+p]:indent-6 [&_strong]:text-neutral-950', !aside && 'columns-3 gap-7')}
                />
                {aside && (
                    <div className="space-y-4">
                        {article.imageId && (
                            <figure>
                                <img src={paperPicture(article.imageId)} alt="" className="aspect-[16/10] w-full border-2 border-neutral-900 object-cover" />
                                {article.imageCaption && <figcaption className="mt-1.5 border-l-4 border-news pl-2 font-paper text-[13.5px] leading-snug text-neutral-700 italic">{article.imageCaption}</figcaption>}
                            </figure>
                        )}
                        {side.length > 0 && (
                            <div className={cn('grid gap-4', side.length === 2 && 'grid-cols-[3fr_2fr]')}>
                                {side.map((box, i) => (
                                    <PaperBox key={i} box={box} />
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {rest.length > 0 && <div className="mt-6 border-t-2 border-neutral-900 pt-5">{row(rest.map((box, i) => <PaperBox key={i} box={box} />))}</div>}

            {/* Short articles push the footer to the bottom of the poster */}
            <div className="min-h-6 flex-1" />
            <footer className="flex items-center gap-6 border-2 border-news/70 bg-[#0d0d10] px-6 py-4" style={{ boxShadow: 'inset 0 0 28px color-mix(in oklab, var(--color-news) 35%, transparent)' }}>
                <p className="flex-1 text-center font-label text-[27px] leading-tight font-semibold tracking-[0.12em] text-news uppercase italic">{article.slogan || DEFAULT_SLOGAN}</p>
                <span className="border border-white/20 px-3 py-1.5">
                    <Wordmark tone="white" className="text-[20px]" />
                </span>
            </footer>
        </div>
    );
}

// Export

/** The fonts the tabloid uses, loaded before it's drawn so nothing falls back. */
const PAPER_FONTS = ['400 100px Anton', '500 20px Oswald', '600 20px Oswald', '700 20px Oswald', '400 16px "Roboto Condensed"', 'italic 400 16px "Roboto Condensed"', '700 16px "Roboto Condensed"', 'italic 700 16px "Roboto Condensed"'];

const loaded = (img: HTMLImageElement) =>
    img.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
          });

/**
 * Draws the tabloid to a PNG, twice its size for sharp text. It's put together off screen, waits
 * for its fonts and pictures, then is drawn as the browser shows it. Over `max` bytes, a JPEG.
 */
async function drawTabloid(article: PaperArticle, max = Infinity): Promise<Blob> {
    await Promise.all(PAPER_FONTS.map((f) => document.fonts.load(f)));
    const host = document.createElement('div');
    host.style.cssText = `position:fixed;left:-${TABLOID_WIDTH * 3}px;top:0;width:${TABLOID_WIDTH}px;pointer-events:none;`;
    document.body.appendChild(host);
    const root = createRoot(host);
    try {
        flushSync(() => root.render(<Tabloid article={article} />));
        await Promise.all([...host.querySelectorAll('img')].map(loaded));
        await document.fonts.ready;
        const page = host.firstElementChild as HTMLElement;
        // Only fetched when someone exports
        const { domToBlob } = await import('modern-screenshot');
        const png = await domToBlob(page, { scale: 2, type: 'image/png', backgroundColor: NEWSPRINT });
        return png.size > max ? await domToBlob(page, { scale: 2, type: 'image/jpeg', quality: 0.92, backgroundColor: NEWSPRINT }) : png;
    } finally {
        root.unmount();
        host.remove();
    }
}

/** Downloads the tabloid as a PNG. */
export async function exportTabloid(article: PaperArticle) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await drawTabloid(article));
    link.download = `night-city-today-${article.ref ?? 'draft'}.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

/** Posts a published story to the news channel in Discord as its tabloid, or updates it there. */
export async function postTabloid(article: NewsArticleView): Promise<NewsArticleView> {
    const body = new FormData();
    body.append('file', await drawTabloid(article, MAX_TABLOID), 'tabloid');
    return api<NewsArticleView>(`/api/news/${article.id}/discord`, 'POST', body);
}
