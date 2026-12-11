import { DEFAULT_SLOGAN, MAX_NEWS_BOXES, NEWS_BOX_STYLES, NEWS_SECTIONS, type NewsArticleView, type NewsBoxInput, type NewsBoxStyle, newsInput, type NewsInput, type NewsSection } from '@shared/schemas';
import { ArrowDown, ArrowUp, Download, Plus, X } from 'lucide-react';
import { type FormEvent, type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import { ConfirmButton, FieldError, Help, Loading, Say } from '@/components/common';
import { MarkdownEditor } from '@/components/markdown';
import { PageHeader } from '@/components/page-nav';
import { exportTabloid, SECTION_LABELS, SiteArticle, Tabloid, TABLOID_WIDTH, type PaperArticle } from '@/components/news';
import { Button } from '@/components/ui/button';
import { Card, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { UploadButton } from '@/components/upload-button';
import { api, artPreviewUrl, useAction, useNewsArticle, useUser } from '@/lib/api';
import { useDraft, useUnsavedForm } from '@/lib/unsaved';
import { cn, firstIssue } from '@/lib/utils';

/** Boxes carry a key while they're edited, so moving one keeps its editor. The server never sees it. */
type BoxForm = NewsBoxInput & { key: string };
type Form = Omit<NewsInput, 'boxes' | 'published'> & { boxes: BoxForm[] };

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
    const [form, setForm] = useDraft<Form>('news', () => ({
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
    }));
    const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));
    const setBox = (key: string, patch: Partial<BoxForm>) => setForm((f) => ({ ...f, boxes: f.boxes.map((b) => (b.key === key ? { ...b, ...patch } : b)) }));
    const moveBox = (index: number, by: number) =>
        setForm((f) => {
            const boxes = [...f.boxes];
            const [box] = boxes.splice(index, 1);
            boxes.splice(index + by, 0, box);
            return { ...f, boxes };
        });
    useUnsavedForm(form);

    const save = useAction(
        (input: NewsInput) => (article ? api<NewsArticleView>(`/api/news/${article.id}`, 'PATCH', input) : api<NewsArticleView>('/api/news', 'POST', input)),
        (saved) => (saved.published ? (article?.published ? 'story updated.' : 'story is live.') : 'draft saved.'),
        (saved) => navigate(`/news/${saved.ref}`),
    );
    const remove = useAction(
        () => api(`/api/news/${article!.id}`, 'DELETE'),
        'story pulled.',
        () => navigate('/news'),
    );

    const submit = (published: boolean) => {
        const result = newsInput.safeParse({ ...form, published });
        if (!result.success) {
            setError(firstIssue(result.error));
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
    const paper: PaperArticle = { ...form, publishedAt: article?.publishedAt ?? Date.now(), ref: article?.ref };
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
                        <input type="checkbox" checked={form.breaking} onChange={(e) => set({ breaking: e.target.checked })} className="size-4 cursor-pointer accent-[var(--color-primary)]" />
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
                    <MarkdownEditor value={form.body} onChange={(body) => set({ body })} max={12000} />
                </Card>

                <Card className="space-y-4">
                    <CardTitle help="panels and quotes. on the tabloid the first two sit under the picture and the rest go along the bottom.">Boxes</CardTitle>
                    {form.boxes.map((box, i) => (
                        <div key={box.key} className="space-y-3 border-l-3 border-primary/40 pl-3">
                            <div className="flex flex-wrap items-center gap-2">
                                <Select value={box.style} onChange={(style) => setBox(box.key, { style: style as NewsBoxStyle })} options={NEWS_BOX_STYLES.map((s) => ({ value: s, label: BOX_STYLE_LABELS[s] }))} className="w-40" />
                                <span className="ml-auto flex gap-1">
                                    <Button type="button" variant="ghost" size="icon" title="Move up" disabled={i === 0} onClick={() => moveBox(i, -1)}>
                                        <ArrowUp className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Move down" disabled={i === form.boxes.length - 1} onClick={() => moveBox(i, 1)}>
                                        <ArrowDown className="size-4" />
                                    </Button>
                                    <Button type="button" variant="ghost" size="icon" title="Remove" onClick={() => set({ boxes: form.boxes.filter((b) => b.key !== box.key) })}>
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
                                <MarkdownEditor value={box.body} onChange={(body) => setBox(box.key, { body })} max={2000} />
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

                <Card>
                    <Label htmlFor="slogan" help="the strip along the bottom of the tabloid.">Tabloid footer</Label>
                    <Input id="slogan" value={form.slogan} onChange={(e) => set({ slogan: e.target.value })} maxLength={80} placeholder={DEFAULT_SLOGAN} />
                </Card>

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
                        </div>
                    )}
                </div>
            </div>
        </form>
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
