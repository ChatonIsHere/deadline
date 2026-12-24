import { MAX_ART } from '@shared/images';
import { Star, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { Card, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UploadButton } from '@/components/upload-button';
import { artPreviewUrl, artThumbUrl, artUrl } from '@/lib/api';
import { cn } from '@/lib/utils';

/** A card, or with `bare`, just its contents (inside a form that's already framed). */
function Frame({ bare, className, children }: { bare?: boolean; className?: string; children: ReactNode }) {
    return bare ? <div className="space-y-3">{children}</div> : <Card className={cn('space-y-3', className)}>{children}</Card>;
}

/** Picking a gallery on an edit form: a runner's, or a crew vehicle's (`max`, `title`, `bare`). */
export function ArtField({ value, onChange, max = MAX_ART, title = 'Gallery', bare }: { value: string[]; onChange: (artIds: string[]) => void; max?: number; title?: string; bare?: boolean }) {
    const room = max - value.length;
    return (
        <Frame bare={bare}>
            <CardTitle
                help={`up to ${max} pictures, any shape, 15 MB each. they're scaled to 2000px on the longest side and compressed. the starred one is the main picture: it shows first. tap another's star to make it the main one.`}
            >
                {title}
            </CardTitle>
            {value.length > 0 && (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-1.5">
                    {value.map((id, i) => (
                        <div key={id} className={cn('relative', i === 0 && value.length > 1 && 'outline-2 outline-primary')}>
                            <img src={artThumbUrl(id)} alt="" loading="lazy" decoding="async" className="aspect-square w-full object-cover" />
                            {value.length > 1 && (
                                <button
                                    type="button"
                                    aria-label={i === 0 ? 'Main picture' : 'Make this the main picture'}
                                    aria-pressed={i === 0}
                                    title={i === 0 ? 'main picture' : 'make main'}
                                    onClick={() => i > 0 && onChange([id, ...value.filter((other) => other !== id)])}
                                    className={cn(
                                        'absolute top-0 left-0 grid size-5 pointer-coarse:size-8 place-items-center bg-background/85',
                                        i === 0 ? 'text-primary' : 'cursor-pointer text-foreground hover:text-primary',
                                    )}
                                >
                                    <Star className={cn('size-3.5', i === 0 && 'fill-current')} />
                                </button>
                            )}
                            <button
                                type="button"
                                aria-label="Remove picture"
                                onClick={() => onChange(value.filter((other) => other !== id))}
                                className="absolute top-0 right-0 grid size-5 pointer-coarse:size-8 cursor-pointer place-items-center bg-background/85 text-foreground hover:text-destructive"
                            >
                                <X className="size-3.5" />
                            </button>
                        </div>
                    ))}
                </div>
            )}
            {room > 0 && <UploadButton className="w-full sm:w-fit" multiple limit={room} options={{ kind: 'art' }} onUploaded={(ids) => onChange([...value, ...ids])} />}
            <p className="text-xs text-muted-foreground">
                {value.length}/{max} pictures
            </p>
        </Frame>
    );
}

/**
 * A gallery of uploaded pictures: a runner's on their profile; a crew vehicle's (`bare`, wide
 * pictures) in the HQ's list.
 */
export function ArtGallery({ artIds, name, gone, bare, wide }: { artIds: string[]; name: string; gone?: boolean; bare?: boolean; wide?: boolean }) {
    return <Gallery pictures={artIds.map((id) => ({ key: id, full: artUrl(id), preview: artPreviewUrl(id), thumb: artThumbUrl(id) }))} name={name} gone={gone} bare={bare} wide={wide} />;
}

export interface GalleryPicture {
    key: string;
    full: string;
    preview: string;
    thumb: string;
}

/**
 * A gallery: one big picture, which opens full size, and a row to pick from. Uploaded pictures
 * (ArtGallery), or any others: the compendium's (`fit`: wide, the whole picture shown).
 */
export function Gallery({ pictures, name, gone, bare, wide, fit, title }: { pictures: GalleryPicture[]; name: string; gone?: boolean; bare?: boolean; wide?: boolean; /** Wide, but the whole picture shown rather than cropped to fill */ fit?: boolean; /** A title in `bare` mode too */ title?: boolean }) {
    const [picked, setPicked] = useState(0);
    // Pictures can go while the page is open
    const index = Math.min(picked, pictures.length - 1);
    const shown = pictures[index];
    const fade = gone && 'grayscale';
    if (!shown) return null;

    return (
        <Frame bare={bare} className="[--frame:var(--color-accent)]">
            {(!bare || title) && <CardTitle>Gallery</CardTitle>}
            <Dialog>
                <DialogTrigger asChild>
                    <button
                        type="button"
                        aria-label={`Full size picture of ${name}`}
                        className="cut-frame block w-full cursor-zoom-in p-1 [--cut:14px] [--fill:var(--color-background)] [--frame:var(--color-primary)]"
                    >
                        {/* A fixed shape, so changing picture doesn't move the page. Cut to stay inside the border's corners */}
                        <span className="cut block [--cut:10px]">
                            <img src={shown.preview} alt="" className={cn('w-full', fit ? 'aspect-video object-contain' : wide ? 'aspect-video object-cover' : 'aspect-[3/4] object-contain', fade)} />
                        </span>
                    </button>
                </DialogTrigger>
                <DialogContent className="max-w-[95vw] sm:max-w-fit">
                    <DialogTitle className="sr-only">{name}</DialogTitle>
                    <DialogDescription className="sr-only">Full size picture</DialogDescription>
                    <img src={shown.full} alt="" className={cn('mx-auto max-h-[85vh] max-w-full object-contain', fade)} />
                </DialogContent>
            </Dialog>
            {pictures.length > 1 && (
                <div className={cn('grid gap-2', wide || fit ? 'grid-cols-6' : 'grid-cols-4')}>
                    {pictures.map((p, i) => (
                        <button
                            key={p.key}
                            type="button"
                            aria-label={`Picture ${i + 1} of ${pictures.length}`}
                            aria-pressed={i === index}
                            onClick={() => setPicked(i)}
                            className={cn(
                                'cut-frame cursor-pointer p-0.5 [--cut:8px] [--fill:var(--color-background)]',
                                i === index ? '[--frame:var(--color-primary)]' : 'opacity-70 hover:opacity-100 hover:[--frame:var(--color-accent)]',
                            )}
                        >
                            <span className="cut block [--cut:6px]">
                                <img src={p.thumb} alt="" loading="lazy" className={cn('aspect-square w-full object-cover', fade)} />
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </Frame>
    );
}
