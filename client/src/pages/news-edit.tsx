import { DEFAULT_SLOGAN, MAX_NEWS_BOXES, NEWS_BOX_STYLES, NEWS_SECTIONS, type NewsArticleView, type NewsBoxInput, type NewsBoxStyle, newsInput, type NewsInput, type NewsSection } from '@shared/schemas';
import { COUPON_SCOPES, couponProblem, type CouponInput, type CouponScope, type CouponView, MAX_COUPONS, MAX_REWARD_DT } from '@shared/rewards';
import { ArrowDown, ArrowUp, Download, Plus, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton, FieldError, Help, Loading, Say } from '@/components/common';
import { MarkdownEditor } from '@/components/markdown';
import { PageHeader } from '@/components/page-nav';
import { CouponFace, couponMeta, exportTabloid, postTabloid, SECTION_LABELS, SiteArticle, Tabloid, TABLOID_WIDTH, type PaperArticle } from '@/components/news';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UploadButton } from '@/components/upload-button';
import { api, artPreviewUrl, useAction, useNewsArticle, useSettings, useUser } from '@/lib/api';
import { formatSession, fromInput, toInput, useTimeZone } from '@/lib/time';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

/** Boxes carry a key while they're edited, so moving one keeps its editor. The server never sees it. */
type BoxForm = NewsBoxInput & { key: string };
/** A coupon as it's edited: numbers and the end time as typed. */
interface CouponForm {
    key: string;
    id: string | null;
    title: string;
    text: string;
    scope: CouponScope;
    ip: string;
    eb: string;
    dt: string;
    hqIp: string;
    /** A datetime-local value, on the admin's clock */
    endsAt: string;
    maxClaims: string;
    open: boolean;
}
type Form = Omit<NewsInput, 'boxes' | 'published' | 'coupons'> & { boxes: BoxForm[]; coupons: CouponForm[] };

const SCOPE_LABELS: Record<CouponScope, string> = { player: 'One runner a player picks', runner: 'Every runner a player has', crew: 'One per crew (HQ IP)' };
const typed = (n: number | null) => (n === null ? '' : String(n));
const count = (s: string) => (s.trim() ? Number(s) : null);

const couponForm = (c: CouponView, tz: string): CouponForm => ({
    key: crypto.randomUUID(),
    id: c.id,
    title: c.title,
    text: c.text,
    scope: c.scope,
    ip: typed(c.ip),
    eb: typed(c.eb),
    dt: typed(c.dt),
    hqIp: typed(c.hqIp),
    endsAt: c.endsAt === null ? '' : toInput(c.endsAt, tz),
    maxClaims: typed(c.maxClaims),
    open: c.open,
});
const newCoupon = (): CouponForm => ({ key: crypto.randomUUID(), id: null, title: '', text: '', scope: 'player', ip: '', eb: '', dt: '', hqIp: '', endsAt: '', maxClaims: '', open: true });

/** What the server gets: a crew's gives HQ IP only, anyone else's anything but. */
function couponInputOf(c: CouponForm, tz: string): CouponInput {
    const crew = c.scope === 'crew';
    return {
        id: c.id,
        title: c.title,
        text: c.text,
        scope: c.scope,
        ip: crew ? null : count(c.ip),
        eb: crew ? null : count(c.eb),
        dt: crew ? null : count(c.dt),
        hqIp: crew ? count(c.hqIp) : null,
        endsAt: c.endsAt ? fromInput(c.endsAt, tz) : null,
        maxClaims: count(c.maxClaims),
        open: c.open,
    };
}

const BOX_STYLE_LABELS: Record<NewsBoxStyle, string> = { box: 'Panel', alert: 'Red panel', quote: 'Quote' };

const newBox = (style: NewsBoxStyle = 'box'): BoxForm => ({ key: crypto.randomUUID(), style, title: '', body: '', imageId: null });

/** Writing or editing a Night City Today article. Admins only. */
export function NewsEdit() {
    const { id } = useParams();
    const me = useUser();
    const { data: article, isError } = useNewsArticle(id);
    if (!me.isAdmin) return <Say>admins only.</Say>;
    if (isError) return <Say>no such article.</Say>;
    if (id && !article) return <Loading>pulling records...</Loading>;
    return <NewsForm key={article?.id ?? 'new'} article={article} />;
}

function NewsForm({ article }: { article?: NewsArticleView }) {
    const navigate = useNavigate();
    const [error, setError] = useState('');
    const [preview, setPreview] = useState<'tabloid' | 'site'>('tabloid');
    const tz = useTimeZone();
    const [form, setForm, start] = useDraft<Form>('news', () => ({
        headline: article?.headline ?? '',
        subheadline: article?.subheadline ?? '',
        tagline: article?.tagline ?? '',
        section: article?.section ?? 'local',
        desk: article?.desk ?? '',
        byline: article?.byline ?? '',
        body: article?.body ?? '',
        imageId: article?.imageId ?? null,
        imageCaption: article?.imageCaption ?? '',
        slogan: article?.slogan ?? '',
        breaking: article?.breaking ?? false,
        boxes: (article?.boxes ?? []).map((b) => ({ ...b, key: crypto.randomUUID() })),
        coupons: (article?.coupons ?? []).map((c) => couponForm(c, tz)),
    }));
    const setCoupon = (key: string, patch: Partial<CouponForm>) => setForm((f) => ({ ...f, coupons: f.coupons.map((c) => (c.key === key ? { ...c, ...patch } : c)) }));
    const removeCoupon = (key: string) => setForm((f) => ({ ...f, coupons: f.coupons.filter((c) => c.key !== key) }));
    const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
    const setBox = (key: string, patch: Partial<BoxForm>) => setForm((f) => ({ ...f, boxes: f.boxes.map((b) => (b.key === key ? { ...b, ...patch } : b)) }));
    const moveBox = (index: number, by: number) =>
        setForm((f) => {
            const boxes = [...f.boxes];
            const [box] = boxes.splice(index, 1);
            boxes.splice(index + by, 0, box);
            return { ...f, boxes };
        });
    useUnsavedForm(form, start);

    // Publishing posts it to the news channel too, unless that's unticked or there isn't one
    const channel = !!useSettings().data?.settings.newsChannelId;
    const [toDiscord, setToDiscord] = useState(true);
    const save = useAction(
        async (input: NewsInput) => {
            const saved = article ? await api<NewsArticleView>(`/api/news/${article.id}`, 'PATCH', input) : await api<NewsArticleView>('/api/news', 'POST', input);
            if (!channel || !toDiscord || !saved.published || article?.published) return { saved, posted: false, problem: null };
            // It's out whatever happens here
            return postTabloid(saved).then(
                () => ({ saved, posted: true, problem: null }),
                (err: Error) => ({ saved, posted: false, problem: err.message }),
            );
        },
        ({ saved, posted }) => (saved.published ? (article?.published ? 'story updated.' : posted ? 'story is live, and on discord.' : 'story is live.') : 'draft saved.'),
        ({ saved, problem }) => {
            if (problem) toast.error(`It isn't on Discord: ${problem}`);
            navigate(`/news/${saved.ref}`);
        },
    );
    const remove = useAction(
        () => api(`/api/news/${article!.id}`, 'DELETE'),
        'story pulled.',
        () => navigate('/news'),
    );

    const submit = (published: boolean) => {
        const result = newsInput.safeParse({ ...form, published, coupons });
        if (!result.success) {
            setError(firstIssue(result.error));
            return;
        }
        const problem = result.data.coupons.map(couponProblem).find(Boolean);
        if (problem) {
            setError(problem);
            return;
        }
        setError('');
        save.mutate(result.data);
    };
    const onSubmit = (e: FormEvent) => {
        e.preventDefault();
        submit(article?.published ?? false);
    };

    // What the previews and the export show: the form as it stands
    const coupons = form.coupons.map((c) => couponInputOf(c, tz));
    const paper: PaperArticle = { ...form, coupons, publishedAt: article?.publishedAt ?? Date.now(), ref: article?.ref };
    const [exporting, setExporting] = useState(false);
    const runExport = async () => {
        setExporting(true);
        try {
            await exportTabloid(paper);
        } catch (err) {
            toast.error(`couldn't make the picture: ${(err as Error).message}`);
        }
        setExporting(false);
    };

    return (
        <form onSubmit={onSubmit} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="xl:col-span-2">
                {article ? (
                    <PageHeader to={`/news/${article.id}`} picture={null} label="EDIT STORY" name={article.headline} />
                ) : (
                    <>
                        <p className="text-xs tracking-widest text-muted-foreground">// NEW STORY</p>
                        <h1 className="text-2xl text-primary">Write a story</h1>
                    </>
                )}
            </div>
            <div className="min-w-0 space-y-5">
                <Card className="space-y-4">
                    <CardTitle help="the story as it runs on Night City Today. players see it once it's published.">Story</CardTitle>
                    <div>
                        <Label htmlFor="headline">Headline</Label>
                        <Input id="headline" value={form.headline} onChange={(e) => set({ headline: e.target.value })} maxLength={120} placeholder="Cyberpsycho on the loose!" />
                    </div>
                    <div>
                        <Label htmlFor="subheadline">Subheadline</Label>
                        <Input id="subheadline" value={form.subheadline} onChange={(e) => set({ subheadline: e.target.value })} maxLength={240} placeholder="MAX-TAC response ends in bloodshed as suspect escapes" />
                    </div>
                    <div>
                        <Label htmlFor="tagline" help="a short strip under the subheadline. split it into parts with |.">Tagline</Label>
                        <Input id="tagline" value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} maxLength={200} placeholder="No casualties. | Minimal alerts. | And a weapon tied to a legend." />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <Label htmlFor="section" help="lights up in the paper's nav, and files it under that section.">Section</Label>
                            <Select id="section" value={form.section} onChange={(section) => set({ section: section as NewsSection })} options={NEWS_SECTIONS.map((s) => ({ value: s, label: SECTION_LABELS[s] }))} />
                        </div>
                        <div>
                            <Label htmlFor="desk" help="the kicker over the headline. the section if left empty.">Desk</Label>
                            <Input id="desk" value={form.desk} onChange={(e) => set({ desk: e.target.value })} maxLength={60} placeholder="Crime & Security" />
                        </div>
                        <div>
                            <Label htmlFor="byline">Byline</Label>
                            <Input id="byline" value={form.byline} onChange={(e) => set({ byline: e.target.value })} maxLength={60} placeholder="Night City Today Staff" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                    <label className="flex cursor-pointer items-center gap-2">
                        <input type="checkbox" checked={form.breaking} onChange={(e) => set({ breaking: e.target.checked })} />
                        <span>Breaking news</span>
                    </label>
                    <Help end>runs in the ticker for a while after it's published (Settings), and the tabloid says so.</Help>
                    </div>
                </Card>

                <Card className="space-y-3">
                    <CardTitle help="any shape. it sits beside the story on the site and the tabloid.">Picture</CardTitle>
                    <PictureField imageId={form.imageId} onChange={(imageId) => set({ imageId })} />
                    {form.imageId && (
                        <div>
                            <Label htmlFor="caption">Caption</Label>
                            <Input id="caption" value={form.imageCaption} onChange={(e) => set({ imageCaption: e.target.value })} maxLength={240} placeholder="Photo: NC Today News / Citizen Submission" />
                        </div>
                    )}
                </Card>

                <Card className="space-y-2">
                    <CardTitle help="opens with a NIGHT CITY, NUSA dateline. on the tabloid it fills the column beside the picture.">Story</CardTitle>
                    <MarkdownEditor cards={false} label="Story" value={form.body} onChange={(body) => set({ body })} max={12000} />
                </Card>

                <Card className="space-y-4">
                    <CardTitle help="panels and quotes. on the tabloid the first two sit under the picture and the rest go along the bottom.">Boxes</CardTitle>
                    {form.boxes.map((box, i) => (
                        <div key={box.key} className="space-y-3 border-l-3 border-primary/40 pl-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Select aria-label={`Box ${i + 1} style`} value={box.style} onChange={(style) => setBox(box.key, { style: style as NewsBoxStyle })} options={NEWS_BOX_STYLES.map((s) => ({ value: s, label: BOX_STYLE_LABELS[s] }))} className="w-40" />
                                <span className="ml-auto flex gap-1">
                                    <Button type="button" variant="ghost" size="icon" title="Move up" aria-label={`Move box ${i + 1} up`} disabled={i === 0} onClick={() => moveBox(i, -1)}>
                                        <ArrowUp className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Move down" aria-label={`Move box ${i + 1} down`} disabled={i === form.boxes.length - 1} onClick={() => moveBox(i, 1)}>
                                        <ArrowDown className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Remove" aria-label={`Remove box ${i + 1}`} onClick={() => set({ boxes: form.boxes.filter((b) => b.key !== box.key) })}>
                                        <X className="size-4" />
                                    </Button>
                                </span>
                            </div>
                            <div>
                                <Label>{box.style === 'quote' ? 'Who said it' : 'Title'}</Label>
                                <Input value={box.title} onChange={(e) => setBox(box.key, { title: e.target.value })} maxLength={80} placeholder={box.style === 'quote' ? 'Broadcast message (transcribed)' : 'NCPD investigation underway'} />
                            </div>
                            <div>
                                <Label>{box.style === 'quote' ? 'Quote' : 'Text'}</Label>
                                <MarkdownEditor cards={false} label="Box text" value={box.body} onChange={(body) => setBox(box.key, { body })} max={2000} />
                            </div>
                            <PictureField imageId={box.imageId} onChange={(imageId) => setBox(box.key, { imageId })} small />
                        </div>
                    ))}
                    {form.boxes.length < MAX_NEWS_BOXES && (
                        <div className="flex flex-wrap gap-2">
                            {NEWS_BOX_STYLES.map((s) => (
                                <Button key={s} type="button" variant="outline" size="sm" onClick={() => set({ boxes: [...form.boxes, newBox(s)] })}>
                                    <Plus className="size-3.5" /> {BOX_STYLE_LABELS[s]}
                                </Button>
                            ))}
                        </div>
                    )}
                </Card>

                <Card className="space-y-4">
                    <CardTitle help="under the story, for players to claim once each. a crew's gives HQ IP, claimed once by one of its founders. a coupon kept keeps its claims; one taken off loses its record of who claimed it, not what they got.">Coupons</CardTitle>
                    {form.coupons.map((c) => (
                        <CouponFields key={c.key} coupon={c} claims={article?.coupons.find((x) => x.id === c.id)?.claims ?? 0} onChange={(patch) => setCoupon(c.key, patch)} onRemove={() => removeCoupon(c.key)} />
                    ))}
                    {form.coupons.length < MAX_COUPONS && (
                        <div>
                            <Button type="button" variant="outline" size="sm" onClick={() => set({ coupons: [...form.coupons, newCoupon()] })}>
                                <Plus className="size-3.5" /> Coupon
                            </Button>
                        </div>
                    )}
                </Card>

                <Card>
                    <Label htmlFor="slogan" help="the strip along the bottom of the tabloid.">Tabloid footer</Label>
                    <Input id="slogan" value={form.slogan} onChange={(e) => set({ slogan: e.target.value })} maxLength={80} placeholder={DEFAULT_SLOGAN} />
                </Card>

                {channel && !article?.published && (
                    <div className="flex justify-end">
                        <label className="flex cursor-pointer items-center gap-2 pointer-coarse:min-h-8">
                            <input type="checkbox" checked={toDiscord} onChange={(e) => setToDiscord(e.target.checked)} />
                            <span>Post to Discord when published</span>
                        </label>
                    </div>
                )}
                <div className="flex flex-wrap items-center justify-end gap-2">
                    {article && (
                        <div className="mr-auto">
                            <ConfirmButton label="Delete" title="Delete this story?" description="It's gone for good, from the site and the ticker." onConfirm={() => remove.mutate()} />
                        </div>
                    )}
                    <FieldError>{error}</FieldError>
                    {article?.published ? (
                        <>
                            <Button type="button" variant="outline" disabled={save.isPending} onClick={() => submit(false)}>
                                Unpublish
                            </Button>
                            <Button type="submit" disabled={save.isPending}>
                                Save changes
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button type="submit" variant="outline" disabled={save.isPending}>
                                Save draft
                            </Button>
                            <Button type="button" disabled={save.isPending} onClick={() => submit(true)}>
                                Publish
                            </Button>
                        </>
                    )}
                </div>
            </div>

            {/* The preview follows you down the form on wide screens */}
            <div className="min-w-0 space-y-3 xl:sticky xl:top-6">
                <div className="flex flex-wrap items-center gap-2">
                    {(['tabloid', 'site'] as const).map((p) => (
                        <Button key={p} type="button" size="sm" variant={preview === p ? 'accent' : 'ghost'} onClick={() => setPreview(p)}>
                            {p === 'tabloid' ? 'Tabloid' : 'Site'}
                        </Button>
                    ))}
                    <Button type="button" size="sm" variant="outline" className="ml-auto" disabled={exporting} onClick={() => void runExport()}>
                        <Download className="size-3.5" /> {exporting ? 'Printing' : 'Export PNG'}
                    </Button>
                </div>
                <div className="max-h-[calc(100dvh-8rem)] overflow-y-auto border-2 border-border">
                    {preview === 'tabloid' ? (
                        <Scaled>
                            <Tabloid article={paper} />
                        </Scaled>
                    ) : (
                        <div className="bg-[#0c0e14] p-5 font-paper text-neutral-200">
                            <SiteArticle article={paper} />
                            {coupons.length > 0 && (
                                <div className="mt-8 grid gap-6 border-t border-white/10 pt-8 sm:grid-cols-2">
                                    {coupons.map((c, i) => (
                                        <CouponFace key={i} coupon={c} meta={couponMeta({ endsAt: c.endsAt, left: c.maxClaims === null ? null : Math.max(0, c.maxClaims - (article?.coupons.find((x) => x.id === c.id)?.claims ?? 0)) }, (ms) => formatSession(ms, tz))} stamp={c.open ? undefined : 'Withdrawn'} />
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </form>
    );
}

/** One coupon's fields. Taking off one that's been claimed asks first. */
function CouponFields({ coupon: c, claims, onChange, onRemove }: { coupon: CouponForm; claims: number; onChange: (patch: Partial<CouponForm>) => void; onRemove: () => void }) {
    const id = (field: string) => `coupon-${c.key}-${field}`;
    const amounts: [keyof CouponForm, string][] = c.scope === 'crew' ? [['hqIp', 'HQ IP']] : [['ip', 'IP'], ['eb', 'Eddies'], ['dt', 'DT']];
    return (
        <div className="space-y-3 border-l-3 border-primary/40 pl-3">
            <div className="flex flex-wrap items-center gap-2">
                <Select aria-label="Who claims it" value={c.scope} onChange={(scope) => onChange({ scope: scope as CouponScope })} options={COUPON_SCOPES.map((s) => ({ value: s, label: SCOPE_LABELS[s] }))} className="w-64" />
                {claims > 0 && <span className="text-xs text-muted-foreground">{claims} claimed</span>}
                <span className="ml-auto">
                    {claims > 0 ? (
                        <ConfirmButton label={<X className="size-4" />} aria-label="Remove" size="icon" title="Take this coupon off?" description={`What ${claims} claimed stays theirs, but the record of who claimed it goes when you save.`} onConfirm={onRemove} />
                    ) : (
                        <Button type="button" variant="ghost" size="icon" title="Remove" aria-label="Remove" onClick={onRemove}>
                            <X className="size-4" />
                        </Button>
                    )}
                </span>
            </div>
            <div>
                <Label htmlFor={id('title')}>Title</Label>
                <Input id={id('title')} value={c.title} onChange={(e) => onChange({ title: e.target.value })} maxLength={60} placeholder="e.g. Free drink at the Afterlife" />
            </div>
            <div>
                <Label htmlFor={id('text')}>Small print</Label>
                <Input id={id('text')} value={c.text} onChange={(e) => onChange({ text: e.target.value })} maxLength={200} placeholder="e.g. Show this at the bar." />
            </div>
            <div className={cn('grid gap-4', amounts.length === 1 ? 'grid-cols-2' : 'grid-cols-3')}>
                {amounts.map(([field, label]) => (
                    <div key={field}>
                        <Label htmlFor={id(field)}>{label}</Label>
                        <Input id={id(field)} type="number" min={1} max={field === 'dt' ? MAX_REWARD_DT : undefined} value={c[field] as string} onChange={(e) => onChange({ [field]: e.target.value })} />
                    </div>
                ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
                <div>
                    <Label htmlFor={id('ends')} help="claims stop after it. empty: no end.">
                        Ends
                    </Label>
                    <Input id={id('ends')} type="datetime-local" value={c.endsAt} onChange={(e) => onChange({ endsAt: e.target.value })} />
                </div>
                <div>
                    <Label htmlFor={id('max')} help="only the first so many players, or crews. empty: no limit.">
                        Claims
                    </Label>
                    <Input id={id('max')} type="number" min={1} value={c.maxClaims} onChange={(e) => onChange({ maxClaims: e.target.value })} placeholder="No limit" />
                </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={c.open} onChange={(e) => onChange({ open: e.target.checked })} />
                <span>Open for claims</span>
            </label>
        </div>
    );
}

/** A picture with Upload and Remove. Pictures keep their shape. */
function PictureField({ imageId, onChange, small = false }: { imageId: string | null; onChange: (id: string | null) => void; small?: boolean }) {
    return (
        <div className={cn('flex gap-3', small ? 'items-center' : 'flex-col')}>
            {imageId && <img src={artPreviewUrl(imageId)} alt="" className={cn('border border-border object-cover', small ? 'h-14 w-20' : 'max-h-72 w-full object-contain')} />}
            <div className="flex gap-2">
                <UploadButton options={{ kind: 'art' }} onUploaded={([id]) => onChange(id)} />
                {imageId && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
                        Remove
                    </Button>
                )}
                {small && !imageId && <span className="self-center text-xs text-muted-foreground">optional picture</span>}
            </div>
        </div>
    );
}

/** Shrinks the 1024px-wide tabloid to fit the space it's given. */
function Scaled({ children }: { children: ReactNode }) {
    const outer = useRef<HTMLDivElement>(null);
    const inner = useRef<HTMLDivElement>(null);
    const [size, setSize] = useState({ scale: 0.5, height: 0 });
    useLayoutEffect(() => {
        const measure = () => {
            if (!outer.current || !inner.current) return;
            const scale = outer.current.clientWidth / TABLOID_WIDTH;
            setSize({ scale, height: inner.current.offsetHeight * scale });
        };
        measure();
        const observer = new ResizeObserver(measure);
        if (outer.current) observer.observe(outer.current);
        if (inner.current) observer.observe(inner.current);
        return () => observer.disconnect();
    }, []);
    return (
        <div ref={outer} className="overflow-hidden" style={{ height: size.height || undefined }}>
            <div ref={inner} style={{ width: TABLOID_WIDTH, transform: `scale(${size.scale})`, transformOrigin: 'top left' }}>
                {children}
            </div>
        </div>
    );
}
