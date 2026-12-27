import { useQuery } from '@tanstack/react-query';
import {
    Archive,
    BookOpen,
    Bookmark,
    BrainCircuit,
    Briefcase,
    CarFront,
    Building2,
    Coffee,
    Flag,
    FolderOpen,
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
    Check,
    ChevronLeft,
    ChevronRight,
    X,
    Plus,
    RotateCcw,
    Shield,
    User,
    UserCog,
    Users,
    UsersRound,
    Wrench,
    FlaskConical,
} from 'lucide-react';
import { Dialog as D } from 'radix-ui';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Link } from 'react-router';
import { EbMark, Help, Say } from '@/components/common';
import { Button } from '@/components/ui/button';
import { mediumUrl, queries } from '@/lib/api';
import { DEFAULT_PINS } from '@shared/schemas';
import { openPalette, type Pin, usePins, useSetPins } from '@/lib/pins';
import { cn } from '@/lib/utils';

/** Big, in the middle of the square */
const icon = 'size-14 xl:size-16';

/** A pin's icon, from where it goes: the eb mark for anything to do with money, and so on */
export function pinIcon(to: string): ReactNode {
    const [path] = to.split(/[?#]/);
    const [, top, slug, tab] = path.split('/');
    if (tab === 'bank' || tab === 'banking') return <EbMark className={icon} />;
    if (tab === 'inventory') return <Package className={icon} />;
    if (tab === 'garage' || tab === 'vehicles') return <CarFront className={icon} />;
    if (tab === 'files') return <FolderOpen className={icon} />;
    switch (top) {
        case 'gigs':
            return <Briefcase className={icon} />;
        case 'runners':
            if (tab === 'downtime') return <Coffee className={icon} />;
            if (tab === 'neuroport') return <BrainCircuit className={icon} />;
            if (tab === 'projects' || tab === 'inventions') return <FlaskConical className={icon} />;
            if (tab === 'edit') return <Pencil className={icon} />;
            return slug ? <User className={icon} /> : <Users className={icon} />;
        case 'fixers':
            return <Handshake className={icon} />;
        case 'crews':
            if (!slug) return <UsersRound className={icon} />;
            if (tab === 'headquarters') return <Building2 className={icon} />;
            if (tab === 'membership') return <IdCard className={icon} />;
            if (tab === 'improvements') return <Wrench className={icon} />;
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

/** A tile's look: its icon in the middle and its name at the bottom, over the faded picture. Its corners, and the picture's, are cut where the picture's frame is (components/picture.tsx) */
const tileClass = 'cut-frame flex h-full flex-col overflow-hidden p-2.5 outline-none [--cut:11.1%] sm:p-3';

function TileBody({ pin, image }: { pin: Pin; image: string | null }) {
    return (
        <>
            {image && <img src={mediumUrl(image)} alt="" loading="lazy" className="cut pointer-events-none absolute inset-0 size-full object-cover opacity-50" />}
            <span className="relative grid flex-1 place-items-center text-primary drop-shadow-[0_1px_2px_var(--color-background)]">{pinIcon(pin.to)}</span>
            <span className="relative min-w-0 drop-shadow-[0_1px_2px_var(--color-background)]">
                <span className="line-clamp-3 font-display text-sm leading-tight tracking-normal [overflow-wrap:anywhere] uppercase sm:tracking-wider">{pin.label}</span>
                <span className="text-2xs tracking-widest text-muted-foreground">{pin.tag}</span>
            </span>
        </>
    );
}

/**
 * The pins, as a grid of squares: each its icon, name and the palette's tag for it, over the
 * picture of the runner, fixer or crew it's about. Editing, they don't open: each has a remove
 * button and buttons to move it earlier or later. `onGo`: after one is picked (the tray closes).
 */
function PinGrid({ editing, onGo }: { editing: boolean; onGo?: () => void }) {
    const pins = usePins();
    const { save } = useSetPins();
    const picture = usePictures(pins);
    // Dragging: the order as it's being rearranged, and the pin being carried
    const [order, setOrder] = useState<Pin[] | null>(null);
    const [carried, setCarried] = useState<string | null>(null);
    const shown = order ?? pins;
    const move = (from: number, to: number) => {
        const next = [...pins];
        next.splice(to, 0, ...next.splice(from, 1));
        save(next, `moved ${pins[from].label}.`);
    };
    const remove = (pin: Pin) => save(pins.filter((p) => p.to !== pin.to), `unpinned ${pin.label}.`);

    // Pick a square up (not by its buttons), and the others make room as it passes over them. The
    // grid holds the pointer, not the square: a square moved in the page would lose it
    const pickUp = (pin: Pin) => (e: React.PointerEvent<HTMLLIElement>) => {
        if (!editing || e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
        e.currentTarget.parentElement?.setPointerCapture(e.pointerId);
        setCarried(pin.to);
        setOrder(pins);
    };
    const drop = () => {
        const pin = order?.find((p) => p.to === carried);
        if (pin && order!.some((p, i) => p.to !== pins[i]?.to)) save(order!, `moved ${pin.label}.`);
        setCarried(null);
        setOrder(null);
    };
    const dragging = {
        onPointerMove: (e: React.PointerEvent<HTMLUListElement>) => {
            if (!carried || !order) return;
            const over = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-pin]')?.dataset.pin;
            if (!over || over === carried) return;
            const from = order.findIndex((p) => p.to === carried);
            const to = order.findIndex((p) => p.to === over);
            const next = [...order];
            next.splice(to, 0, ...next.splice(from, 1));
            setOrder(next);
        },
        onPointerUp: drop,
        onPointerCancel: () => {
            setCarried(null);
            setOrder(null);
        },
    };

    return (
        <ul {...dragging} className="grid grid-cols-2 gap-2 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 3xl:grid-cols-6">
            {shown.map((p, i) => (
                <li
                    key={p.to}
                    data-pin={p.to}
                    onPointerDown={pickUp(p)}
                    // Editing, a finger on a square drags it rather than scrolling
                    className={cn('relative aspect-square', editing && 'cursor-grab touch-none select-none', carried === p.to && 'z-20 cursor-grabbing opacity-80')}
                >
                    {editing ? (
                        <div className={cn(tileClass, '[--frame:var(--color-primary)]', carried === p.to && '[--fill:var(--color-muted)] [--frame:var(--color-accent)]')}>
                            <TileBody pin={p} image={picture(p.to)} />
                        </div>
                    ) : (
                        <Link
                            to={p.to}
                            onClick={onGo}
                            className={cn(tileClass, 'motion-safe:hover:-translate-y-0.5 hover:[--fill:var(--color-muted)] hover:[--frame:var(--color-primary)] focus-visible:[--fill:var(--color-muted)] focus-visible:[--frame:var(--color-accent)]')}
                        >
                            <TileBody pin={p} image={picture(p.to)} />
                        </Link>
                    )}
                    {editing && (
                        <>
                            <Button variant="danger" size="icon-sm" aria-label={`Remove ${p.label}`} title="Remove" onClick={() => remove(p)} className="absolute top-1.5 right-1.5 z-10">
                                <X />
                            </Button>
                            {/* Moving without dragging: a keyboard, or anyone who'd rather tap */}
                            <div className="absolute top-1.5 left-1.5 z-10 flex gap-1">
                                <Button variant="outline" size="icon-sm" aria-label={`Move ${p.label} earlier`} title="Earlier" disabled={i === 0} onClick={() => move(i, i - 1)}>
                                    <ChevronLeft />
                                </Button>
                                <Button variant="outline" size="icon-sm" aria-label={`Move ${p.label} later`} title="Later" disabled={i === shown.length - 1} onClick={() => move(i, i + 1)}>
                                    <ChevronRight />
                                </Button>
                            </div>
                        </>
                    )}
                </li>
            ))}
        </ul>
    );
}

/**
 * The grid and the buttons under it: Edit, or while editing Defaults (once changed), Pin more
 * (the palette) and Done, the main action last. `onGo`: after a pin is picked or Pin more pressed.
 */
export function PinBoard({ onGo }: { onGo?: () => void }) {
    const pins = usePins();
    const { save } = useSetPins();
    const [editing, setEditing] = useState(false);
    const same = pins.length === DEFAULT_PINS.length && pins.every((p, i) => p.to === DEFAULT_PINS[i].to);
    return (
        <div className="space-y-4">
            {pins.length ? <PinGrid editing={editing} onGo={onGo} /> : <Say className="py-10 text-center">nothing pinned yet. Edit, then Pin more, finds anything on the board to put here.</Say>}
            <div className="flex flex-wrap justify-end gap-2">
                {editing ? (
                    <>
                        {!same && (
                            <Button variant="outline" onClick={() => save(DEFAULT_PINS, 'navigation back to the defaults.')}>
                                <RotateCcw /> Defaults
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            onClick={() => {
                                setEditing(false);
                                onGo?.();
                                openPalette();
                            }}
                        >
                            <Plus /> Pin more
                        </Button>
                        <Button onClick={() => setEditing(false)}>
                            <Check /> Done
                        </Button>
                    </>
                ) : (
                    <Button variant="outline" onClick={() => setEditing(true)}>
                        <Pencil /> Edit
                    </Button>
                )}
            </div>
        </div>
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

/**
 * Swiping the tray down, from anywhere on it, takes it along with the finger and closes it. Pins
 * that have been scrolled go back to their top first, and while editing, a finger on a square
 * carries the square. Touch events, as the browser takes the pointer away once it might scroll.
 */
function useSwipeDown(tray: HTMLElement | null, onDown: () => void) {
    const down = useEffectEvent(onDown);
    useEffect(() => {
        if (!tray) return;
        let from: { x: number; y: number } | null = null;
        let pulling = false;
        let last = { y: 0, at: 0, speed: 0 };
        const start = (e: TouchEvent) => {
            const on = e.target as HTMLElement;
            const scrolled = on.closest('[data-tray-pins]')?.scrollTop ?? 0;
            const { clientX: x, clientY: y } = e.touches[0];
            from = e.touches.length === 1 && scrolled <= 0 && !on.closest('[data-pin].touch-none') ? { x, y } : null;
            last = { y, at: e.timeStamp, speed: 0 };
        };
        const move = (e: TouchEvent) => {
            if (!from) return;
            const { clientX: x, clientY: y } = e.touches[0];
            // The first move says which it is: down is ours, anything else is the browser's
            if (!pulling && (y <= from.y || y - from.y < Math.abs(x - from.x) || !e.cancelable)) {
                if (x !== from.x || y !== from.y) from = null;
                return;
            }
            pulling = true;
            e.preventDefault();
            last = { y, at: e.timeStamp, speed: (y - last.y) / Math.max(1, e.timeStamp - last.at) };
            tray.style.translate = `0 ${Math.max(0, y - from.y)}px`;
        };
        const end = (e: TouchEvent) => {
            const far = pulling && from ? last.y - from.y : 0;
            // Far enough, or a quick flick. It slides the rest of the way from where it was let go
            const flicked = last.speed > 0.4 && e.timeStamp - last.at < 100;
            if (e.type === 'touchend' && (far > 80 || (far > 24 && flicked))) down();
            else tray.style.translate = '';
            from = null;
            pulling = false;
        };
        tray.addEventListener('touchstart', start, { passive: true });
        tray.addEventListener('touchmove', move, { passive: false });
        tray.addEventListener('touchend', end);
        tray.addEventListener('touchcancel', end);
        return () => {
            tray.removeEventListener('touchstart', start);
            tray.removeEventListener('touchmove', move);
            tray.removeEventListener('touchend', end);
            tray.removeEventListener('touchcancel', end);
        };
    }, [tray]);
}

/** What the pins are and how to add them, behind the ? */
export const PINS_HELP =
    'Your own page of shortcuts. Pin anything you can reach from Ctrl+K (the prompt bar): a page, a gig, a runner, a crew, or one of their tabs, such as a runner\'s Banking. In the palette, press the pin beside it, or Shift+Enter on the highlighted one. Edit lets you drag them into a new order (or move them with the arrows) and take them off. On phones, swipe the channel bar up to open them, and down to put them away.';

/** Phones: the pins in a tray that slides up over the channel bar */
export function NavTray({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
    const close = () => onOpenChange(false);
    const [tray, setTray] = useState<HTMLElement | null>(null);
    useSwipeDown(tray, close);
    return (
        <D.Root open={open} onOpenChange={onOpenChange}>
            <D.Portal>
                <D.Overlay className="overlay fixed inset-0 z-40 bg-background/80" />
                <D.Content ref={setTray} aria-describedby={undefined} className="tray fixed inset-x-0 bottom-0 z-50 flex max-h-[85dvh] flex-col border-t-2 border-primary bg-background pb-[env(safe-area-inset-bottom)]">
                    <div className="shrink-0 touch-none px-4 pt-2 pb-3">
                        <div className="mx-auto mb-3 h-1 w-12 bg-primary/60" aria-hidden />
                        <div className="flex items-center gap-2">
                            <D.Title className="font-display text-sm tracking-widest text-primary uppercase">00 Navigation</D.Title>
                            <Help end>{PINS_HELP}</Help>
                        </div>
                    </div>
                    <div data-tray-pins className="min-h-0 overflow-y-auto overscroll-contain px-4 pb-4">
                        <PinBoard onGo={close} />
                    </div>
                </D.Content>
            </D.Portal>
        </D.Root>
    );
}
