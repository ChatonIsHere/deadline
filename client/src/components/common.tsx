import { type GigStatus, type Member, payRange } from '@shared/schemas';
import { Popover } from 'radix-ui';
import { useQueryClient } from '@tanstack/react-query';
import { Fragment, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useOffline } from '@/lib/offline';
import { prefetchHandlers } from '@/lib/prefetch';
import { play } from '@/lib/sound';
import { cn } from '@/lib/utils';

/** One of the bot's emoji from assets/emoji. */
export function Icon({ name, className }: { name: string; className?: string }) {
    return <img src={`/emoji/${name}.svg`} alt="" loading="lazy" decoding="async" className={cn('inline-block size-4 shrink-0 align-[-3px]', className)} />;
}

/**
 * The eb symbol, drawn inline so it takes the colour of the text around it (yellow, or red and
 * green for money out and in), with its pink offset shadow behind.
 */
export function EbMark({ className }: { className?: string }) {
    const glyph = (
        <>
            <path strokeWidth="11" d="M60 30H32L20 42V86L32 98H60" />
            <path strokeWidth="9" d="M8 56H46M8 72H46" />
            <path strokeWidth="11" d="M114 36H82L72 46V56L80 64H106L114 72V88L104 98H70" />
            <path strokeWidth="9" d="M92 16V32M92 102V118" />
        </>
    );
    return (
        <svg viewBox="0 0 128 128" fill="none" strokeLinecap="square" strokeLinejoin="miter" aria-hidden className={cn('inline-block size-4 shrink-0 align-[-3px] text-primary', className)}>
            <g opacity="0.75" transform="translate(-5 4)" stroke="var(--color-role)">
                {glyph}
            </g>
            <g stroke="currentColor">{glyph}</g>
        </svg>
    );
}

/** An amount in eddies. `roll`: a change counts up (or down) to the new amount, flashing green or red. */
export function Money({ amount, className, roll }: { amount: number; className?: string; roll?: boolean }) {
    const { shown, moved } = useRolling(amount, !!roll);
    return (
        <span className={cn('inline-flex items-center gap-1 font-semibold text-primary tabular-nums transition-colors duration-200', moved === 'up' && 'text-success', moved === 'down' && 'text-destructive', className)}>
            <EbMark />
            {shown.toLocaleString('en-GB')}
        </span>
    );
}

/**
 * An amount in a line of text: the eb symbol and the number, in the money font. The number keeps
 * the colour around it (green for money in, red for out...); the symbol is yellow, or red with a
 * negative amount. `signed`: a + or − in front.
 */
export function Eb({ amount, signed, className }: { amount: number; signed?: boolean; className?: string }) {
    return (
        <span className={cn('inline-flex items-baseline gap-0.5 font-semibold whitespace-nowrap tabular-nums', className)}>
            {signed && amount !== 0 && (amount > 0 ? '+' : '−')}
            <EbMark className={cn('size-[1em] self-center', amount < 0 && 'text-current')} />
            {(signed ? Math.abs(amount) : amount).toLocaleString('en-GB')}
        </span>
    );
}

/** Rolls a number from its last value to the new one in 200ms, and says which way it went (for a moment after). */
function useRolling(value: number, enabled: boolean): { shown: number; moved: 'up' | 'down' | null } {
    const [shown, setShown] = useState(value);
    const [moved, setMoved] = useState<'up' | 'down' | null>(null);
    const last = useRef(value);
    useEffect(() => {
        const from = last.current;
        last.current = value;
        if (!enabled || from === value || prefersStill()) return setShown(value);
        setMoved(value > from ? 'up' : 'down');
        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const t = Math.min(1, (now - start) / 200);
            // Ease out: fast at first, settling on the number
            setShown(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
            if (t < 1) frame = requestAnimationFrame(step);
        });
        const settle = setTimeout(() => setMoved(null), 700);
        return () => {
            cancelAnimationFrame(frame);
            clearTimeout(settle);
            setShown(value);
        };
    }, [value, enabled]);
    return { shown, moved };
}

/** Marks something you haven't seen on this device yet (lib/seen.ts). */
export function NewTag({ className }: { className?: string }) {
    return <span className={cn('new-tag cut inline-block bg-accent px-1.5 py-px font-display text-2xs leading-tight font-bold tracking-widest text-accent-foreground [--cut:4px]', className)}>NEW</span>;
}

/**
 * A rubber stamp across a finished gig: PAID once completed, VOID if cancelled. It slams down
 * when it first shows; with `thud` (the gig's own page, not a list of them) it makes a sound
 * too, if sound is on. Sits over its parent, which needs `relative`.
 */
export function GigStamp({ status, className, thud }: { status: GigStatus; className?: string; thud?: boolean }) {
    const label = status === 'completed' ? 'PAID' : status === 'cancelled' ? 'VOID' : null;
    useEffect(() => {
        if (label && thud && !prefersStill()) {
            const timer = setTimeout(() => play('stamp'), 120);
            return () => clearTimeout(timer);
        }
    }, [label, thud]);
    if (!label) return null;
    return (
        <span
            aria-hidden
            className={cn(
                'stamp pointer-events-none absolute z-10 border-4 px-3 py-0.5 font-display text-2xl font-bold tracking-[0.3em] uppercase',
                status === 'completed' ? 'border-success text-success' : 'border-destructive text-destructive',
                className,
            )}
        >
            {label}
        </span>
    );
}

/** A gig's pay: the primary objective alone, up to that plus every bonus. A + means per-each bonuses can take it higher. Says whether it's each or one pot. */
export function Pay({ gig, compact, className }: { gig: Parameters<typeof payRange>[0]; /** Only say so when it's a split: cards have no room for the default. */ compact?: boolean; className?: string }) {
    const { min, max, open } = payRange(gig);
    return (
        <span className={cn('inline-flex flex-wrap items-center gap-x-1 font-semibold text-primary', className)}>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <EbMark />
                {min.toLocaleString('en-GB')}
                {max > min && ` – ${max.toLocaleString('en-GB')}`}
                {open && '+'}
            </span>
            {(gig.splitPay || !compact) && <span className="text-xs font-normal whitespace-nowrap text-muted-foreground">{gig.splitPay ? 'split' : 'per head'}</span>}
        </span>
    );
}

export function Avatar({ member, className }: { member: Member; className?: string }) {
    return member.avatar ? (
        <img src={member.avatar} alt="" loading="lazy" decoding="async" className={cn('cut size-6 shrink-0 [--cut:4px]', className)} />
    ) : (
        <span className={cn('cut grid size-6 shrink-0 place-items-center bg-muted text-xs [--cut:4px]', className)}>{member.name[0]}</span>
    );
}

export function Person({ member }: { member: Member }) {
    return (
        <span className="inline-flex items-center gap-2 align-middle">
            <Avatar member={member} />
            {member.name}
        </span>
    );
}

const STATUS_BADGE = {
    draft: 'muted',
    pending: 'muted',
    open: 'default',
    closed: 'accent',
    completed: 'success',
    cancelled: 'destructive',
    rejected: 'destructive',
} as const;

export function StatusBadge({ status }: { status: GigStatus }) {
    return <Badge variant={STATUS_BADGE[status]}>{status}</Badge>;
}

/**
 * A line from the board's AI, typed out quickly when it appears. Plain text only; anything
 * else just shows. The untyped rest is there but transparent, so nothing jumps around and
 * screen readers get the whole line.
 */
export function Say({ children, className }: { children: ReactNode; className?: string }) {
    const text = plainText(children);
    const shown = useTyped(text ?? '');
    const typing = text !== null && shown < text.length;
    return (
        // Always body size, so every line from the board matches wherever it sits
        <p className={cn('text-sm text-muted-foreground', className)}>
            <span className="text-accent">// DEADLINE:</span>{' '}
            {text === null ? (
                children
            ) : (
                <>
                    {text.slice(0, shown)}
                    {/* The cursor takes no room (its width is cancelled out), so lines don't rewrap while typing */}
                    {typing && <span className="-mr-[0.5em] inline-block h-[1em] w-[0.5em] translate-y-[0.15em] bg-accent" aria-hidden />}
                    <span className="text-transparent">{text.slice(shown)}</span>
                </>
            )}
        </p>
    );
}

const ALERT_TONES = {
    destructive: 'bg-destructive text-destructive-foreground',
    accent: 'bg-accent text-accent-foreground',
    muted: 'bg-muted text-foreground',
} as const;

/**
 * A strip across a card or page for something that needs doing or is wrong (rent due, a lost
 * Workstation), the same shape everywhere. `action`: its buttons, at the right-hand end.
 */
export function Alert({ tone = 'destructive', icon, action, className, children }: { tone?: keyof typeof ALERT_TONES; icon?: ReactNode; action?: ReactNode; className?: string; children: ReactNode }) {
    return (
        <div role="alert" className={cn('cut flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 text-sm [--cut:8px]', ALERT_TONES[tone], className)}>
            {icon}
            <div className="min-w-0 flex-1">{children}</div>
            {/* Its buttons in their own colours, not the banner's text colour */}
            {action && <div className="flex flex-wrap gap-2 text-foreground">{action}</div>}
        </div>
    );
}

/** What's wrong with a field or a form, under it (or beside its buttons). */
export function FieldError({ id, children, className }: { /** For the field's aria-describedby */ id?: string; children: ReactNode; className?: string }) {
    if (!children) return null;
    return (
        <p id={id} role="alert" className={cn('text-xs text-destructive', className)}>
            {children}
        </p>
    );
}

/**
 * A card's big number (DT left, IP, Humanity 38/48) with what it is beside it on the baseline,
 * the same size and treatment on every card.
 */
export function Stat({ value, label, className, valueClassName }: { value: ReactNode; label?: ReactNode; className?: string; valueClassName?: string }) {
    return (
        <p className={cn('flex flex-wrap items-baseline gap-x-2', className)}>
            <span className={cn('font-display text-4xl leading-none text-primary tabular-nums', valueClassName)}>{value}</span>
            {label && <span className="text-sm text-muted-foreground">{label}</span>}
        </p>
    );
}

/** A loading line, only once loading has taken a moment, so pages that load fast don't flash it. */
export function Loading({ children, className }: { children: ReactNode; className?: string }) {
    const [late, setLate] = useState(false);
    useEffect(() => {
        const timer = setTimeout(() => setLate(true), 400);
        return () => clearTimeout(timer);
    }, []);
    const offline = useOffline();
    if (!late) return null;
    return <Say className={className}>{offline ? "no carrier. this page isn't saved on this device yet. it loads when the link is back." : children}</Say>;
}

/** Children as one string, or null if there's more than text in there. */
function plainText(children: ReactNode): string | null {
    const parts = Array.isArray(children) ? children : [children];
    return parts.every((p) => typeof p === 'string' || typeof p === 'number') ? parts.join('') : null;
}

/** How much of `text` to show. Types the whole thing in about a third of a second, or at once for people who turn motion off. */
function useTyped(text: string): number {
    const [shown, setShown] = useState(() => (prefersStill() ? text.length : 0));
    useEffect(() => {
        if (prefersStill()) return setShown(text.length);
        setShown(0);
        const perChar = Math.min(12, 350 / Math.max(text.length, 1));
        const start = performance.now();
        let frame = requestAnimationFrame(function step(now) {
            const n = Math.min(text.length, Math.ceil((now - start) / perChar));
            setShown(n);
            if (n < text.length) frame = requestAnimationFrame(step);
        });
        return () => cancelAnimationFrame(frame);
    }, [text]);
    return shown;
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A cyan "?" that opens a short explanation from the board's AI, typed out like the rest. Where it
 * explains a whole card, window or section it sits at the far right of its row, lined up with the
 * others (`end`: it opens leftwards from there); one for a figure or an option sits beside it.
 */
export function Help({
    children,
    label = 'What is this?',
    end = false,
    size = 'mark',
}: {
    children: string;
    label?: string;
    end?: boolean;
    /** mark: small, beside text. button: as big as a small Button (size="sm"), for a row of them */
    size?: 'mark' | 'button';
}) {
    return (
        <Popover.Root>
            <Popover.Trigger asChild>
                <button
                    type="button"
                    aria-label={label}
                    className={cn(
                        'group/help relative inline-grid shrink-0 cursor-pointer outline-none',
                        size === 'button'
                            ? // A small Button's size, so it sits in a row of them
                              'size-7 pointer-coarse:size-8'
                            : // The negative margin keeps it no taller than the small text it sits by, so a row with one lines up with a row without.
                              // A finger needs more than the mark itself: it can land a little around it too
                              "-my-0.5 size-5 pointer-coarse:before:absolute pointer-coarse:before:-inset-x-3 pointer-coarse:before:-top-3 pointer-coarse:before:-bottom-1.5 pointer-coarse:before:content-['']",
                        end && 'ml-auto',
                    )}
                >
                    {/* The cut is on the mark, not the button, or it would clip the room for a finger */}
                    <span
                        className={cn(
                            'cut grid place-items-center bg-accent font-display leading-none font-bold text-accent-foreground [--cut:5px] group-hover/help:bg-accent/80 group-focus-visible/help:shadow-[inset_0_0_0_2px_var(--color-background)]',
                            size === 'button' ? 'text-sm' : 'text-xs',
                        )}
                    >
                        ?
                    </span>
                </button>
            </Popover.Trigger>
            <Popover.Portal>
                <Popover.Content side="bottom" align={end ? 'end' : 'start'} sideOffset={6} collisionPadding={16} className="z-50 w-72 max-w-[calc(100vw-2rem)]">
                    <div className="cut-frame p-3 text-xs [--cut:8px] [--frame:var(--color-accent)]">
                        <Say>{children}</Say>
                    </div>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

/** A button that asks before doing something hard to undo. */
export function ConfirmButton({
    label,
    confirmLabel,
    title,
    description,
    onConfirm,
    variant = 'destructive',
    size,
    className,
    disabled,
    'aria-label': ariaLabel,
}: {
    label: ReactNode;
    /** What the window's button says. Left out, the same as the one that opened it; an icon's is its aria-label's first word ("Delete message": Delete) */
    confirmLabel?: string;
    title: string;
    description: string;
    /** What an icon-only one (an ×) is called, for screen readers */
    'aria-label'?: string;
    onConfirm: () => void;
    /** destructive (the default): a red-framed button, and a solid red one in the window. accent: answering something waiting on you. */
    variant?: 'destructive' | 'default' | 'accent' | 'outline';
    size?: 'sm' | 'icon' | 'icon-sm' | 'action';
    className?: string;
    disabled?: boolean;
}) {
    const [open, setOpen] = useState(false);
    return (
        <>
            <Button variant={variant === 'destructive' ? 'danger' : variant} size={size} className={className} disabled={disabled} aria-label={ariaLabel} onClick={() => setOpen(true)}>
                {label}
            </Button>
            <ConfirmDialog open={open} onOpenChange={setOpen} title={title} description={description} onConfirm={onConfirm} variant={variant} confirmLabel={confirmLabel ?? (typeof label === 'string' ? label : ariaLabel?.split(' ')[0])} />
        </>
    );
}

/** The window ConfirmButton opens, for opening from elsewhere (a menu item, say). */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    onConfirm,
    confirmLabel = 'Confirm',
    variant = 'destructive',
    focusConfirm,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description: string;
    onConfirm: () => void;
    confirmLabel?: string;
    variant?: 'destructive' | 'default' | 'accent' | 'outline';
    /** Confirm has the focus, not Cancel: for one asked from the keyboard, where Enter again means yes */
    focusConfirm?: boolean;
}) {
    const confirm = useRef<HTMLButtonElement>(null);
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                onOpenAutoFocus={(e) => {
                    if (!focusConfirm) return;
                    e.preventDefault();
                    confirm.current?.focus();
                }}
            >
                <DialogTitle>{title}</DialogTitle>
                <DialogDescription>{description}</DialogDescription>
                <div className="mt-6 flex justify-end gap-2">
                    <DialogClose asChild>
                        <Button variant="ghost">{confirmLabel.startsWith('Cancel') ? 'Back' : 'Cancel'}</Button>
                    </DialogClose>
                    <Button
                        ref={confirm}
                        variant={variant === 'outline' ? 'default' : variant}
                        onClick={() => {
                            onConfirm();
                            onOpenChange(false);
                        }}
                    >
                        {confirmLabel}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

/** A card that links somewhere, lighting up its frame on hover. */
export function LinkCard({ to, seed, className, tour, children }: { to: string; seed?: unknown; className?: string; /** Marks it for the walkthrough (data-tour) */ tour?: string; children: ReactNode }) {
    const queryClient = useQueryClient();
    // What it opens starts loading as it's pointed at, focused or pressed (seed: what the card already has of it)
    const prefetch = useMemo(() => prefetchHandlers(queryClient, to, seed), [queryClient, to, seed]);
    return (
        <Link to={to} {...prefetch} data-tour={tour} className={cn('cut-frame block p-4 outline-none motion-safe:hover:-translate-y-0.5 hover:[--fill:var(--color-muted)] hover:[--frame:var(--color-primary)] focus-visible:[--fill:var(--color-muted)] focus-visible:[--frame:var(--color-accent)]', className)}>
            {children}
        </Link>
    );
}

/** Discord's logo, for links into the server. */
export function DiscordIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={cn('size-4 shrink-0', className)}>
            <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
        </svg>
    );
}

/** A short fingerprint of some data, for React keys that change when the data does. */
export function fingerprint(value: unknown): string {
    const text = JSON.stringify(value) ?? '';
    let hash = 5381;
    for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
    return hash.toString(36);
}

/**
 * Draws its children again when `value` changes, so a live update plays the same entrance
 * as a page load: panels power on, headings type out, pictures fill in. Don't wrap anything
 * holding unsaved input, or a change elsewhere would clear it.
 */
export function Live({ value, children }: { value: unknown; children: ReactNode }) {
    return <Fragment key={fingerprint(value)}>{children}</Fragment>;
}

/** A list row's key: its ID plus a fingerprint, so a changed row redraws (with live-in, see globals.css). */
export const liveKey = (id: string, value: unknown) => `${id}:${fingerprint(value)}`;

/** One of a few choices, as a framed tile that lights up when picked. */
export function Choice({ active, onClick, title, hint, danger }: { active: boolean; onClick: () => void; title: string; hint: string; danger?: boolean }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            className={cn(
                'cut-frame flex cursor-pointer flex-col justify-start p-3 text-left [--cut:10px]',
                active ? (danger ? '[--fill:color-mix(in_oklab,var(--color-destructive)_20%,transparent)] [--frame:var(--color-destructive)]' : '[--fill:color-mix(in_oklab,var(--color-primary)_15%,transparent)] [--frame:var(--color-primary)]') : '[--frame:var(--color-border)] hover:[--fill:var(--color-muted)]',
            )}
        >
            <span className={cn('block font-display tracking-wider uppercase', active && (danger ? 'text-destructive' : 'text-primary'))}>{title}</span>
            <span className="text-xs text-muted-foreground">{hint}</span>
        </button>
    );
}
