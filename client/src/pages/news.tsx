import type { CouponState, CouponView } from '@shared/rewards';
import type { NewsArticleView, NewsSummary } from '@shared/schemas';
import { ChevronRight, Download, Home, Pencil, Plus, Radio, Rss, Search, Send, Tv } from 'lucide-react';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Loading } from '@/components/common';
import { CouponFace, couponMeta, exportTabloid, kicker, newsDate, postTabloid, SECTION_LABELS, SITE_SECTIONS, SiteArticle, timeAgo, Wordmark } from '@/components/news';
import { Button } from '@/components/ui/button';
import { api, artPreviewUrl, artThumbUrl, plainImageUrl, useAction, useMe, useMyRunners, useNews, useNewsArticle, useSettings, useUser } from '@/lib/api';
import { useNewMarkers } from '@/lib/seen';
import { formatSession, useTimeZone } from '@/lib/time';
import { cn } from '@/lib/utils';

// Night City Today: the campaign's news site, in a window of its own inside the board. Most of
// its links are set dressing and go nowhere; the sections filter the front page.

/** A button in the site's style: red, or outlined. */
function SiteButton({ children, onClick, to, outline = false, disabled = false }: { children: ReactNode; onClick?: () => void; to?: string; outline?: boolean; disabled?: boolean }) {
    const className = cn(
        'inline-flex items-center gap-2 px-3 py-1.5 font-label text-sm font-semibold tracking-wider uppercase transition-colors disabled:opacity-50',
        outline ? 'border border-white/25 text-neutral-200 hover:border-news hover:text-white' : 'bg-news text-white hover:bg-[#ff2a31]',
    );
    if (to) {
        return (
            <Link to={to} className={className}>
                {children}
            </Link>
        );
    }
    return (
        <button type="button" onClick={onClick} disabled={disabled} className={cn(className, 'cursor-pointer')}>
            {children}
        </button>
    );
}

/** Saves the article as a tabloid front page. */
export function ExportButton({ article, outline = true }: { article: Parameters<typeof exportTabloid>[0]; outline?: boolean }) {
    const [busy, setBusy] = useState(false);
    const run = async () => {
        setBusy(true);
        try {
            await exportTabloid(article);
        } catch (err) {
            toast.error(`couldn't make the picture: ${(err as Error).message}`);
        }
        setBusy(false);
    };
    return (
        <SiteButton outline={outline} onClick={() => void run()} disabled={busy}>
            <Download className="size-4" /> {busy ? 'Printing...' : 'Export tabloid'}
        </SiteButton>
    );
}

/** Admins: posts the story to the news channel, or updates the picture there. Not without a channel to post to. */
function DiscordButton({ article }: { article: NewsArticleView }) {
    const { data } = useSettings();
    const post = useAction(() => postTabloid(article), article.onDiscord ? 'story updated on discord.' : 'story posted to discord.');
    if (!article.onDiscord && !data?.settings.newsChannelId) return null;
    return (
        <SiteButton outline onClick={() => post.mutate()} disabled={post.isPending}>
            <Send className="size-4" /> {post.isPending ? 'Posting...' : article.onDiscord ? 'Update on Discord' : 'Post to Discord'}
        </SiteButton>
    );
}

/**
 * The site, as a window inside the board. Desktop: it fills the space between the channel tab,
 * the chats tab and the prompt bar, and scrolls inside itself. Phones: it fills the page between
 * the prompt bar and the channel bar. Either way its section bar stays pinned to the top as it
 * scrolls, like a news site's.
 */
export function NewsSite() {
    const me = useUser();
    const { pathname, search } = useLocation();
    const scroller = useRef<HTMLDivElement>(null);
    // A new page or section starts at the top: the window's own scroll on desktop, the board's page
    // on phones. Braces: scrollTo can return a promise.
    useEffect(() => {
        scroller.current?.scrollTo(0, 0);
        scroller.current?.parentElement?.parentElement?.scrollTo(0, 0);
    }, [pathname, search]);
    const address = `net://nightcity.today${pathname.replace(/^\/news/, '')}${search}`;

    return (
        <div className="flex flex-1 flex-col bg-[#07080c] font-paper text-neutral-200 xl:fixed xl:top-4 xl:right-56 xl:bottom-16 xl:left-56 xl:z-20 xl:border-2 xl:border-primary/40 xl:shadow-[0_0_48px_rgb(0_0_0/0.7)]">
            {/* The window's address bar */}
            <div className="flex min-h-10 shrink-0 items-center gap-3 border-b border-primary/30 bg-background px-3 font-mono text-xs">
                <span className="hidden shrink-0 gap-1.5 xl:flex" aria-hidden>
                    <i className="size-2.5 bg-primary" />
                    <i className="size-2.5 bg-accent" />
                    <i className="size-2.5 bg-role" />
                </span>
                <span className="min-w-0 truncate text-muted-foreground">{address}</span>
                {me.isAdmin && (
                    <Button asChild variant="outline" size="sm" className="ml-auto shrink-0">
                        <Link to="/news/new">
                            <Plus aria-hidden /> New story
                        </Link>
                    </Button>
                )}
            </div>
            <div ref={scroller} className="flex flex-1 flex-col xl:min-h-0 xl:overflow-y-auto">
                <Masthead />
                <SectionNav />
                <Ticker />
                <main className="mx-auto w-full max-w-[90rem] flex-1 px-4 py-6 md:px-6">
                    <Outlet />
                </main>
                <SiteFooter />
            </div>
        </div>
    );
}

function Masthead() {
    return (
        <header
            className="relative overflow-hidden border-b border-white/10"
            style={{
                backgroundImage: 'linear-gradient(90deg, #07080c 0%, rgb(7 8 12 / 0.9) 32%, rgb(7 8 12 / 0.35) 70%, rgb(7 8 12 / 0.7) 100%), url(/pool/15.webp)',
                backgroundSize: 'cover',
                backgroundPosition: 'center 62%',
            }}
        >
            {/* A wash of neon over the photo */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-fuchsia-900/10 to-sky-900/25 mix-blend-screen" />
            <div className="relative mx-auto flex max-w-[90rem] items-end justify-between gap-4 px-4 py-4 md:px-6 md:py-8">
                <Link to="/news" aria-label="Night City Today home">
                    <Wordmark className="text-[2.6rem] sm:text-6xl md:text-7xl" />
                </Link>
                <p className="hidden font-label text-xl font-semibold tracking-wide text-white uppercase italic drop-shadow md:block">Real news. Right now.</p>
            </div>
        </header>
    );
}

function SectionNav() {
    const [params] = useSearchParams();
    const section = params.get('section');
    const item = 'flex shrink-0 items-center px-4 font-label text-[15px] font-semibold tracking-wider uppercase';
    return (
        // Pinned to the top as the page scrolls
        <nav className="sticky top-0 z-10 border-b border-white/10 bg-[#0d0f15]">
            <div className="mx-auto flex h-11 max-w-[90rem] items-stretch overflow-x-auto px-2 md:px-4">
                <NavLink to="/news" end aria-label="Home" className={cn(item, 'px-3 text-white hover:bg-white/5')}>
                    <Home className="size-5" />
                </NavLink>
                <Link to="/news" className={cn(item, !section ? 'bg-news text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white')}>
                    News
                </Link>
                {SITE_SECTIONS.map((s) => (
                    <Link key={s} to={`/news?section=${s}`} className={cn(item, section === s ? 'bg-news text-white' : 'text-neutral-300 hover:bg-white/5 hover:text-white')}>
                        {SECTION_LABELS[s]}
                    </Link>
                ))}
                {/* Set dressing */}
                <button type="button" aria-label="Search" className="ml-auto flex shrink-0 cursor-pointer items-center px-3 text-white hover:bg-white/5">
                    <Search className="size-5" />
                </button>
            </div>
        </nav>
    );
}

/** The red bar: breaking stories scrolling past, or a quiet night. */
function Ticker() {
    const { data } = useNews();
    const breaking = (data ?? []).filter((a) => a.inTicker).slice(0, 5);
    // Twice over, so it scrolls round without a gap
    const items = breaking.length ? [...breaking, ...breaking] : [];
    return (
        <div className="relative flex h-10 items-stretch overflow-hidden bg-gradient-to-r from-[#b10d13] via-news to-[#8f0a0f]">
            <span className="relative z-10 flex shrink-0 items-center bg-[#9e0b10] pr-6 pl-4 font-label text-base font-bold tracking-wider text-white uppercase md:pl-6" style={{ clipPath: 'polygon(0 0, 100% 0, calc(100% - 16px) 100%, 0 100%)' }}>
                Breaking news
            </span>
            <div className="flex min-w-0 flex-1 items-center overflow-hidden font-label text-[15px] font-semibold tracking-wide text-white uppercase">
                {breaking.length ? (
                    <div className="flex shrink-0 gap-12 pl-6 whitespace-nowrap motion-safe:animate-[news-ticker_linear_infinite]" style={{ animationDuration: `${breaking.length * 14}s` }}>
                        {items.map((a, i) => (
                            <Link key={i} to={`/news/${a.ref}`} className="hover:underline">
                                {a.headline}
                            </Link>
                        ))}
                    </div>
                ) : (
                    <span className="truncate pl-6 text-white/85">All quiet in Night City. For now.</span>
                )}
            </div>
            <Link to="/news" className="relative z-10 hidden shrink-0 items-center px-4 font-label text-sm font-semibold tracking-wider text-white/80 uppercase hover:text-white md:flex">
                <ChevronRight className="size-4" /> More updates
            </Link>
        </div>
    );
}

function SiteFooter() {
    const links = ['About Us', 'Contact', 'Careers', 'Advertise', 'Privacy Policy', 'Terms of Service'];
    return (
        <footer className="mt-10 border-t border-white/10 bg-[#0b0c11]">
            <div className="mx-auto flex max-w-[90rem] flex-wrap items-center gap-x-8 gap-y-4 px-4 py-6 md:px-6">
                <Wordmark className="text-3xl" />
                <nav className="hidden flex-wrap gap-x-4 gap-y-1 font-paper text-sm text-neutral-300 sm:flex">
                    {links.map((l, i) => (
                        // Set dressing
                        <span key={l} className={cn('cursor-pointer hover:text-white', i > 0 && 'border-l border-white/15 pl-4')}>
                            {l}
                        </span>
                    ))}
                </nav>
                <div className="ml-auto flex items-center gap-4 text-sm text-neutral-300">
                    Follow us:
                    <Tv className="size-5" />
                    <Radio className="size-5" />
                    <Rss className="size-5" />
                </div>
            </div>
        </footer>
    );
}

/** A picture, or a dark panel with the paper's initials when there isn't one. */
function Thumb({ id, size, className }: { id: string | null; size: 'thumb' | 'preview' | 'full'; className?: string }) {
    if (!id) {
        return (
            <div className={cn('grid place-items-center bg-gradient-to-br from-[#1b1030] via-[#0f1424] to-[#2a0b10]', className)}>
                <span className="font-headline text-2xl text-white/20">NCT</span>
            </div>
        );
    }
    const src = size === 'thumb' ? artThumbUrl(id) : size === 'preview' ? artPreviewUrl(id) : plainImageUrl(id);
    return <img src={src} alt="" loading="lazy" decoding="async" className={cn('object-cover', className)} />;
}

const DraftTag = () => <span className="mr-2 inline-block bg-primary px-1.5 align-middle font-label text-2xs font-bold tracking-widest text-primary-foreground">DRAFT</span>;
/** A story this device hasn't shown you yet (lib/seen.ts), in the paper's red. */
const NewStoryTag = () => <span className="new-tag mr-2 inline-block bg-news px-1.5 align-middle font-label text-2xs font-bold tracking-widest text-white">NEW</span>;

/** When it went out, or that it hasn't. */
const when = (a: NewsSummary) => (a.publishedAt ? timeAgo(a.publishedAt) : 'not published');

/** Top stories with pictures, then more headlines. */
function Sidebar({ list, exclude }: { list: NewsSummary[]; exclude?: string }) {
    const others = list.filter((a) => a.id !== exclude);
    const top = others.slice(0, 4);
    const more = others.slice(4, 9);
    if (!top.length) return null;
    return (
        <aside className="space-y-6">
            <section className="border border-white/10 bg-[#0c0e14]">
                <h2 className="bg-gradient-to-r from-news to-[#8f0a0f] px-4 py-2 font-label text-xl font-bold tracking-wide text-white uppercase">Top stories</h2>
                <ul className="divide-y divide-white/10 px-3">
                    {top.map((a) => (
                        <li key={a.id}>
                            <Link to={`/news/${a.ref}`} className="group flex gap-3 py-3">
                                <Thumb id={a.imageId} size="thumb" className="h-20 w-24 shrink-0 border border-white/10" />
                                <span className="min-w-0">
                                    <span className="block font-paper text-[17px] leading-snug text-neutral-100 group-hover:text-white group-hover:underline">
                                        {!a.published && <DraftTag />}
                                        {a.headline}
                                    </span>
                                    <span className="mt-1 block text-xs text-neutral-400">{when(a)}</span>
                                </span>
                            </Link>
                        </li>
                    ))}
                </ul>
            </section>
            {more.length > 0 && (
                <section className="border border-white/10 bg-[#0c0e14]">
                    <h2 className="bg-gradient-to-r from-news to-transparent px-4 py-1.5 font-label text-lg font-bold tracking-wide text-white uppercase">More news</h2>
                    <ul className="space-y-2.5 px-4 py-3">
                        {more.map((a) => (
                            <li key={a.id}>
                                <Link to={`/news/${a.ref}`} className="flex gap-2 font-paper text-[15px] leading-snug text-neutral-200 hover:text-white hover:underline">
                                    <ChevronRight className="mt-0.5 size-4 shrink-0 text-news" />
                                    {a.headline}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </aside>
    );
}

/** The front page: the latest story big, the rest in a grid. A section in the nav narrows it. */
export function NewsFront() {
    const me = useMe().data!;
    const { data, isPending } = useNews();
    const [params] = useSearchParams();
    const section = params.get('section');
    const fresh = useNewMarkers(me.id, 'news', data?.filter((a) => a.published).map((a) => a.id));
    if (isPending) return <Loading className="p-5 md:p-8">loading the news...</Loading>;
    const all = data ?? [];
    const list = section ? all.filter((a) => a.section === section) : all;
    const [lead, ...rest] = list;

    if (!lead) {
        return (
            <div className="py-24 text-center">
                <p className="font-headline text-4xl text-white">No news is good news.</p>
                <p className="mt-2 text-neutral-400">{section ? `Nothing in ${SECTION_LABELS[section as keyof typeof SECTION_LABELS] ?? 'this section'} yet.` : 'Nothing has run yet.'}</p>
                {me.isAdmin && (
                    <div className="mt-6">
                        <SiteButton to="/news/new">
                            <Plus className="size-4" /> Write the first story
                        </SiteButton>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-6">
                <h1 className="sr-only">Night City Today{section ? `: ${SECTION_LABELS[section as keyof typeof SECTION_LABELS] ?? section}` : ''}</h1>
                <Link to={`/news/${lead.ref}`} className="group grid border border-white/10 bg-[#0c0e14] md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                    <Thumb id={lead.imageId} size="full" className="aspect-[16/10] h-full w-full md:aspect-auto md:min-h-80" />
                    <div className="flex flex-col p-5 md:p-7">
                        <p className="font-label text-sm font-semibold tracking-widest text-news-bright uppercase">{kicker(lead)}</p>
                        <h2 className="mt-2 font-headline text-3xl leading-[1.05] font-normal tracking-normal text-white normal-case group-hover:underline md:text-5xl">
                            {!lead.published && <DraftTag />}
                            {fresh.has(lead.id) && <NewStoryTag />}
                            {lead.headline}
                        </h2>
                        {lead.subheadline && <p className="mt-3 font-paper text-lg leading-snug text-neutral-300">{lead.subheadline}</p>}
                        {lead.excerpt && <p className="mt-3 font-paper text-[15px] leading-relaxed text-neutral-400">{lead.excerpt}</p>}
                        <p className="mt-auto pt-4 text-sm text-neutral-400">
                            {lead.byline ? `By ${lead.byline} · ` : ''}
                            {lead.publishedAt ? newsDate(lead.publishedAt) : 'Not published'}
                        </p>
                    </div>
                </Link>

                {rest.length > 0 && (
                    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {rest.map((a) => (
                            <Link key={a.id} to={`/news/${a.ref}`} className="group flex flex-col border border-white/10 bg-[#0c0e14]">
                                <Thumb id={a.imageId} size="preview" className="aspect-[16/10] w-full" />
                                <div className="flex flex-1 flex-col p-4">
                                    <p className="font-label text-xs font-semibold tracking-widest text-news-bright uppercase">{kicker(a)}</p>
                                    <h3 className="mt-1 font-paper text-xl leading-snug font-bold tracking-normal text-white normal-case group-hover:underline">
                                        {!a.published && <DraftTag />}
                                        {fresh.has(a.id) && <NewStoryTag />}
                                        {a.headline}
                                    </h3>
                                    {a.subheadline && <p className="mt-1.5 line-clamp-2 text-sm text-neutral-400">{a.subheadline}</p>}
                                    <p className="mt-auto pt-3 text-xs text-neutral-400">{when(a)}</p>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
            <Sidebar list={all} exclude={lead.id} />
        </div>
    );
}

/** One article, with the latest beside it. */
export function NewsArticlePage() {
    const { id } = useParams();
    const me = useMe().data!;
    const { data: article, isError } = useNewsArticle(id);
    const { data: list } = useNews();
    if (isError) {
        return (
            <div className="py-24 text-center">
                <p className="font-headline text-4xl text-white">Story not found.</p>
                <p className="mt-2 text-neutral-400">It may have been pulled. This is Night City, after all.</p>
                <div className="mt-6">
                    <SiteButton to="/news" outline>
                        Back to the front page
                    </SiteButton>
                </div>
            </div>
        );
    }
    if (!article) return <Loading className="p-5 md:p-8">loading the story...</Loading>;

    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 border border-white/10 bg-[#0c0e14] p-5 md:p-8">
                <ArticleTools article={article} admin={me.isAdmin} />
                <SiteArticle article={article} />
                <Coupons coupons={article.coupons} />
            </div>
            <Sidebar list={list ?? []} exclude={article.id} />
        </div>
    );
}

function ArticleTools({ article, admin }: { article: NewsArticleView; admin: boolean }) {
    return (
        <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
            {!article.published && <span className="mr-auto font-mono text-xs text-primary">DRAFT: only admins can see this.</span>}
            <span className={cn('flex flex-wrap gap-2', article.published && 'ml-auto')}>
                <ExportButton article={article} />
                {admin && article.published && <DiscordButton article={article} />}
                {admin && (
                    <SiteButton to={`/news/${article.ref}/edit`}>
                        <Pencil className="size-4" /> Edit
                    </SiteButton>
                )}
            </span>
        </div>
    );
}

/** What a coupon that can't be had says over itself */
const STAMP: Record<Exclude<CouponState, 'open'>, string> = { draft: 'Not out yet', off: 'Withdrawn', ended: 'Expired', full: 'All gone' };

/** The story's coupons, for readers to claim. */
function Coupons({ coupons }: { coupons: CouponView[] }) {
    if (!coupons.length) return null;
    return (
        <section aria-label="Coupons" className="mt-8 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2">
            {coupons.map((c) => (
                <Coupon key={c.id} coupon={c} />
            ))}
        </section>
    );
}

function Coupon({ coupon: c }: { coupon: CouponView }) {
    const tz = useTimeZone();
    const runners = (useMyRunners().data ?? []).filter((r) => r.status === 'active');
    const claim = useAction(
        (body: { runnerId?: string; crewId?: string }) => api<{ got: string }>(`/api/rewards/coupons/${c.id}/claim`, 'POST', body),
        (r) => `claimed. ${r.got}.`,
    );
    const done = c.scope !== 'crew' && c.mine.length > 0;
    const stamp = c.state !== 'open' ? STAMP[c.state] : undefined;
    const buttons =
        c.state !== 'open' || done
            ? null
            : c.scope === 'player'
              ? runners.map((r) => (
                    <SiteButton key={r.id} disabled={claim.isPending} onClick={() => claim.mutate({ runnerId: r.id })}>
                        Claim for {r.handle}
                    </SiteButton>
                ))
              : c.scope === 'runner'
                ? runners.length > 0 && (
                      <SiteButton disabled={claim.isPending} onClick={() => claim.mutate({})}>
                          Claim for {runners.length === 1 ? runners[0].handle : `all ${runners.length} of your runners`}
                      </SiteButton>
                  )
                : c.crews.map((k) => (
                      <SiteButton key={k.id} disabled={claim.isPending} onClick={() => claim.mutate({ crewId: k.id })}>
                          Claim for {k.name}
                      </SiteButton>
                  ));
    const none = c.state === 'open' && !done && (c.scope === 'crew' ? !c.crews.length && !c.mine.length : !runners.length);
    return (
        <CouponFace coupon={c} meta={couponMeta(c, (ms) => formatSession(ms, tz))} stamp={stamp}>
            {buttons}
            {c.mine.map((m) => (
                <p key={m} className="w-full font-paper text-sm text-neutral-200">
                    <span className="font-label font-semibold tracking-wider text-news-bright uppercase">Claimed:</span> {m}
                </p>
            ))}
            {none && <p className="font-paper text-sm text-neutral-400">{c.scope === 'crew' ? "Only a crew's founder can claim this." : 'Only active runners can claim this.'}</p>}
        </CouponFace>
    );
}
