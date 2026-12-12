import { cn } from '@/lib/utils';

// Pictures carry their frame (shared/frame.ts), whose cut corners grow with them. What they sit in
// has to be cut by the same share of its width, or the two sets of corners don't line up.

/** Cut like a square picture's frame, whatever its size: 72 + 2 x 4 margin in 720. Also for a card the picture fills. */
export const squareCut = 'cut [--cut:11.1%]';

/** The middle of a wide picture (a gig's, a story's), as a square: zoomed in past the frame's top and bottom, whose sides are cropped off. */
export function SquareCrop({ src, className }: { src: string; className?: string }) {
    return (
        <span className={cn(squareCut, 'block shrink-0 overflow-hidden', className)}>
            <img src={src} alt="" loading="lazy" decoding="async" className="cut size-full scale-[1.14] object-cover" />
        </span>
    );
}
