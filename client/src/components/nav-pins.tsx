import { useQuery } from '@tanstack/react-query';
import {
    Archive,
    BookOpen,
    Bookmark,
    Briefcase,
    Building2,
    Coffee,
    Flag,
    Handshake,
    IdCard,
    LayoutGrid,
    Library,
    Lock,
    MessageSquare,
    Network,
    Newspaper,
    Package,
    Pencil,
    PinOff,
    Plus,
    RotateCcw,
    Shield,
    User,
    UserCog,
    Users,
    UsersRound,
    Wrench,
} from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router';
import { EbMark, Help } from '@/components/common';
import { Button } from '@/components/ui/button';
import { mediumUrl, queries } from '@/lib/api';
import { DEFAULT_PINS } from '@shared/schemas';
import { openPalette, type Pin, usePins, useSetPins } from '@/lib/pins';
import { cn } from '@/lib/utils';

const icon = 'size-8';

/** A pin's icon, from where it goes: the eb mark for anything to do with money, and so on */
export function pinIcon(to: string): ReactNode {
    const [path] = to.split(/[?#]/);
    const [, top, slug, tab] = path.split('/');
    if (tab === 'bank' || tab === 'banking') return <EbMark className={icon} />;
    switch (top) {
        case 'gigs':
            return <Briefcase className={icon} />;
        case 'runners':
            if (tab === 'downtime') return <Coffee className={icon} />;
            if (tab === 'edit') return <Pencil className={icon} />;
            return slug ? <User className={icon} /> : <Users className={icon} />;
        case 'fixers':
            return <Handshake className={icon} />;
        case 'crews':
            if (!slug) return <UsersRound className={icon} />;
            if (tab === 'headquarters') return <Building2 className={icon} />;
            if (tab === 'membership') return <IdCard className={icon} />;
            if (tab === 'improvements') return <Wrench className={icon} />;
            if (tab === 'inventory') return <Package className={icon} />;
            if (tab === 'net') return <Network className={icon} />;
            if (tab === 'lockup') return <Lock className={icon} />;
            return tab ? <Archive className={icon} /> : <Flag className={icon} />;
        case 'net':
            return <Network className={icon} />;
        case 'news':
            return <Newspaper className={icon} />;
        case 'messages':
            return <MessageSquare className={icon} />;
        case 'reference':
            return <BookOpen className={icon} />;
        case 'compendium':
            return <Library className={icon} />;
        case 'me':
            return <UserCog className={icon} />;
        case 'admin':
            return <Shield className={icon} />;
        case 'nav':
            return <LayoutGrid className={icon} />;
        default:
            return <Bookmark className={icon} />;
    }
}

/** The runner, fixer or crew a pin is about, if any: its picture goes behind the pin, faded */
function usePictures(pins: Pin[]) {
    const about = (top: string) => pins.some((p) => p.to.split('/')[1] === top && p.to.split('/')[2]);
    const runners = useQuery({ ...queries.runners, enabled: about('runners') }).data;
    const fixers = useQuery({ ...queries.fixers, enabled: about('fixers') }).data;
    const crews = useQuery({ ...queries.crews, enabled: about('crews') }).data;
    return (to: string): string | null => {
        const [, top, slug] = to.split(/[?#]/)[0].split('/');
        if (!slug) return null;
        if (top === 'runners') return runners?.find((r) => r.slug === slug)?.imageId ?? null;
        if (top === 'fixers') return fixers?.find((f) => f.fixerSlug === slug)?.imageId ?? null;
        if (top === 'crews') return crews?.find((c) => c.slug === slug)?.imageId ?? null;
        return null;
    };
}

/**
 * The pins, as a grid of squares: each its icon, name and the palette's tag for it, over the
 * picture of the runner, fixer or crew it's about. `onGo`: after one is picked (the tray closes).
 */
export function PinGrid({ onGo, className }: { onGo?: () => void; className?: string }) {
    const pins = usePins();
    const { toggle } = useSetPins();
    const picture = usePictures(pins);
    return (
        <ul className={cn('grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5 3xl:grid-cols-6', className)}>
            {pins.map((p) => {
                const image = picture(p.to);
                return (
                    <li key={p.to} className="relative aspect-square">
                        <Link
                            to={p.to}
                            onClick={onGo}
                            className="cut-frame flex h-full flex-col justify-between overflow-hidden p-2.5 outline-none sm:p-3 motion-safe:hover:-translate-y-0.5 hover:[--fill:var(--color-muted)] hover:[--frame:var(--color-primary)] focus-visible:[--fill:var(--color-muted)] focus-visible:[--frame:var(--color-accent)]"
                        >
                            {image && <img src={mediumUrl(image)} alt="" loading="lazy" className="cut pointer-events-none absolute inset-0 size-full object-cover opacity-50 [--cut:10px]" />}
                            <span className="relative text-primary drop-shadow-[0_1px_2px_var(--color-background)]">{pinIcon(p.to)}</span>
                            <span className="relative min-w-0 drop-shadow-[0_1px_2px_var(--color-background)]">
                                <span className="line-clamp-3 font-display text-sm leading-tight tracking-normal [overflow-wrap:anywhere] uppercase sm:tracking-wider">{p.label}</span>
                                <span className="text-2xs tracking-widest text-muted-foreground">{p.tag}</span>
                            </span>
                        </Link>
                        <Button variant="ghost" size="icon-sm" aria-label={`Unpin ${p.label}`} title="Unpin" onClick={() => toggle(p)} className="absolute top-1.5 right-1.5 z-10">
                            <PinOff />
                        </Button>
                    </li>
                );
            })}
        </ul>
    );
}

/**
 * Phones: the channel bar slides up into a tray of the pins. Swipe the bar (or its handle) up to
 * open it, and the tray down, its backdrop or Esc to close it.
 */
export function useSwipeUp(onUp: () => void) {
    const start = useRef<{ x: number; y: number } | null>(null);
    const swiped = useRef(false);
    return {
        onPointerDown: (e: React.PointerEvent) => {
            start.current = { x: e.clientX, y: e.clientY };
            swiped.current = false;
        },
        onPointerMove: (e: React.PointerEvent) => {
            const s = start.current;
            if (!s || swiped.current) return;
            const up = s.y - e.clientY;
            // Heading up: keep hearing from it after it leaves the bar (a finger does anyway, a mouse doesn't)
            if (up > 8 && !e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.setPointerCapture(e.pointerId);
            if (up > 32 && up > Math.abs(e.clientX - s.x)) {
                swiped.current = true;
                start.current = null;
                onUp();
            }
        },
        onPointerUp: () => {
            start.current = null;
        },
        onPointerCancel: () => {
            start.current = null;
        },
        // Dragging a channel's link would take the pointer away from the swipe
        onDragStart: (e: React.DragEvent) => e.preventDefault(),
        // A swipe that started on a channel doesn't also open it
        onClickCapture: (e: React.MouseEvent) => {
            if (swiped.current) {
                e.preventDefault();
                e.stopPropagation();
                swiped.current = false;
            }
        },
    };
}

/** What the pins are and how to add them, behind the ? */
export const PINS_HELP =
    'Your own page of shortcuts. Pin anything you can reach from Ctrl+K (the prompt bar): a page, a gig, a runner, a crew, or one of their tabs, such as a runner\'s Banking. In the palette, press the pin beside it, or Shift+Enter on the highlighted one. The pin on a square here takes it off. On phones, swipe the channel bar up to open them.';

/** Under the grid: back to the defaults, and Pin more (the palette), the main action last */
export function PinActions({ onPinMore }: { onPinMore?: () => void }) {
    const pins = usePins();
    const { save } = useSetPins();
    const same = pins.length === DEFAULT_PINS.length && pins.every((p, i) => p.to === DEFAULT_PINS[i].to);
    return (
        <div className="flex flex-wrap justify-end gap-2">
            {!same && (
                <Button variant="outline" onClick={() => save(DEFAULT_PINS, 'navigation back to the defaults.')}>
                    <RotateCcw /> Defaults
                </Button>
            )}
            <Button
                onClick={() => {
                    onPinMore?.();
                    openPalette();
                }}
            >
                <Plus /> Pin more
            </Button>
        </div>
    );
}

/** Phones: the pins in a tray that slides up over the channel bar */
export function NavTray({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const start = useRef<number | null>(null);
    const close = () => onOpenChange(false);
    // Swiping the top of the tray down closes it
    const swipeDown = {
        onPointerDown: (e: React.PointerEvent) => {
            start.current = e.clientY;
        },
        onPointerMove: (e: React.PointerEvent) => {
            if (start.current !== null && e.clientY - start.current > 48) {
                start.current = null;
                close();
            }
        },
        onPointerUp: () => {
            start.current = null;
        },
        onPointerCancel: () => {
            start.current = null;
        },
    };
    const pins = usePins();
    return (
        <D.Root open={open} onOpenChange={onOpenChange}>
            <D.Portal>
                <D.Overlay className="overlay fixed inset-0 z-40 bg-background/80" />
                <D.Content aria-describedby={undefined} className="tray fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col border-t-2 border-primary bg-background pb-[env(safe-area-inset-bottom)]">
                    <div {...swipeDown} className="shrink-0 touch-none px-4 pt-2 pb-3">
                        <div className="mx-auto mb-3 h-1 w-12 bg-primary/60" aria-hidden />
                        <div className="flex items-center gap-2">
                            <D.Title className="font-display text-sm tracking-widest text-primary uppercase">00 Navigation</D.Title>
                            <Help end>{PINS_HELP}</Help>
                        </div>
                    </div>
                    <div className="min-h-0 space-y-4 overflow-y-auto px-4 pb-4">
                        {pins.length ? <PinGrid onGo={close} /> : <p className="py-6 text-center text-sm text-muted-foreground">// nothing pinned.</p>}
                        <PinActions onPinMore={close} />
                    </div>
                </D.Content>
            </D.Portal>
        </D.Root>
    );
}
