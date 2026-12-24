import { BookOpen, Minus, Plus } from 'lucide-react';
import { type ComponentProps, type ReactNode, type Ref, useRef } from 'react';
import { Link } from 'react-router';
import { Help } from '@/components/common';
import { cn } from '@/lib/utils';

export const fieldClass =
    'cut w-full border-b-3 border-input bg-muted px-3 text-sm outline-none transition-[border-color,box-shadow] duration-150 [--cut:8px] placeholder:text-muted-foreground focus:border-primary aria-invalid:border-destructive aria-invalid:shadow-[inset_0_0_0_2px_var(--color-destructive)] disabled:cursor-not-allowed disabled:opacity-40';

/** Limits only show once you're close: within the last 10%. */
const nearLimit = (length: number, max?: number) => !!max && length >= max * 0.9;

/** "38 / 40", for a field that's nearly full. Red once it's full or over. */
export function CharCount({ length, max, className }: { length: number; max: number; className?: string }) {
    if (!nearLimit(length, max)) return null;
    return <span className={cn('text-xs tabular-nums', length >= max ? 'text-destructive' : 'text-accent', className)}>{`${length} / ${max}`}</span>;
}

/**
 * A text box. A number one (type="number") gets − and + either side instead of the browser's
 * arrows, still typed in; `before` and `after` sit inside it (an eb mark, a %).
 */
export function Input({ className, before, after, ...props }: ComponentProps<'input'> & { before?: ReactNode; after?: ReactNode }) {
    if (props.type === 'number') return <NumberInput className={className} before={before} after={after} {...props} />;
    const length = String(props.value ?? '').length;
    const input = <input className={cn(fieldClass, 'h-9', nearLimit(length, props.maxLength) && 'pr-24', className)} {...props} />;
    if (!props.maxLength) return input;
    return (
        <div className="relative w-full min-w-0">
            {input}
            <CharCount length={length} max={props.maxLength} className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" />
        </div>
    );
}

/** The − and + either side of a number box, and of counters that save as they go (Humanity's cyberware). */
export const stepButtonClass =
    'cut grid w-7 shrink-0 cursor-pointer pointer-coarse:w-8 place-items-center bg-muted text-muted-foreground transition-colors duration-150 [--cut:6px] hover:bg-primary hover:text-primary-foreground active:translate-y-px disabled:pointer-events-none disabled:opacity-40';

/** Classes that place or size the whole thing (−, box and +), not just the box. Any variant (sm:w-32) counts. */
const OUTER = /^(-?m[trblxy]?-|w-|min-w-|max-w-|flex-|flex$|shrink|grow|basis-|self-|col-|row-|order-)/;

const nativeValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;

/**
 * − box +. The buttons step by `step` (1 unless given) within min and max, and tell the page
 * as typing would, so its onChange sees it. Arrow keys still step too. An empty box steps to
 * 1 (or the min) going up, and the min (or 0) going down.
 */
function NumberInput({ className, before, after, ref, ...props }: ComponentProps<'input'> & { before?: ReactNode; after?: ReactNode }) {
    const box = useRef<HTMLInputElement>(null);
    const classes = (className ?? '').split(/\s+/).filter(Boolean);
    const isOuter = (c: string) => OUTER.test(c.slice(c.lastIndexOf(':') + 1));
    const outer = classes.filter(isOuter);
    const inner = classes.filter((c) => !isOuter(c));
    const step = Number(props.step) || 1;
    const min = props.min === undefined || props.min === '' ? undefined : Number(props.min);
    const max = props.max === undefined || props.max === '' ? undefined : Number(props.max);
    const value = props.value === undefined || props.value === '' ? NaN : Number(props.value);
    const off = !!props.disabled || !!props.readOnly;

    const bump = (dir: 1 | -1) => {
        const el = box.current;
        if (!el) return;
        const now = el.value === '' ? NaN : Number(el.value);
        let next = Number.isFinite(now) ? now + dir * step : dir > 0 ? Math.max(min ?? 1, 1) : (min ?? 0);
        if (min !== undefined) next = Math.max(min, next);
        if (max !== undefined) next = Math.min(max, next);
        // Round away float noise from steps like 0.1
        next = Math.round(next * 1e6) / 1e6;
        nativeValue.call(el, String(next));
        el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const setRef = (node: HTMLInputElement | null) => {
        box.current = node;
        if (typeof ref === 'function') ref(node);
        else if (ref) (ref as { current: HTMLInputElement | null }).current = node;
    };
    const stepButton = (dir: 1 | -1) => (
        <button
            type="button"
            tabIndex={-1}
            aria-label={dir > 0 ? `Up ${step}` : `Down ${step}`}
            title={dir > 0 ? `+${step}` : `−${step}`}
            disabled={off || (Number.isFinite(value) && (dir > 0 ? max !== undefined && value >= max : min !== undefined && value <= min))}
            onClick={() => bump(dir)}
            className={stepButtonClass}
        >
            {dir > 0 ? <Plus className="size-3.5" aria-hidden /> : <Minus className="size-3.5" aria-hidden />}
        </button>
    );
    return (
        <div className={cn('flex min-w-0 items-stretch gap-0.5', !outer.some((c) => /^w-|:w-/.test(c)) && 'w-full', outer)}>
            {stepButton(-1)}
            <div className="relative min-w-0 flex-1">
                {before && <span className="pointer-events-none absolute top-1/2 left-2 z-10 -translate-y-1/2 text-muted-foreground">{before}</span>}
                <input
                    ref={setRef as Ref<HTMLInputElement>}
                    className={cn(
                        fieldClass,
                        'h-9 px-2 text-center tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
                        !!before && 'pl-7',
                        !!after && 'pr-6',
                        inner,
                    )}
                    {...props}
                />
                {after && <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground">{after}</span>}
            </div>
            {stepButton(1)}
        </div>
    );
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
    const length = String(props.value ?? '').length;
    const textarea = <textarea className={cn(fieldClass, 'min-h-20 py-2', nearLimit(length, props.maxLength) && 'pb-6', className)} {...props} />;
    if (!props.maxLength) return textarea;
    return (
        <div className="relative w-full min-w-0">
            {textarea}
            <CharCount length={length} max={props.maxLength} className="pointer-events-none absolute right-3 bottom-2" />
        </div>
    );
}

/** Where a field's suggestions come from: the compendium's page for them, opened in a new tab so the form keeps what's typed */
export interface FieldSource {
    to: string;
    /** What's there, for the button's name: "furnishings" gives "Browse furnishings in the compendium" */
    what: string;
}

/** A field with a book at its end that opens the compendium's page for it: one group, like − box +. Without a source it's just the field. */
export function WithSource({ source, className, children }: { source?: FieldSource; className?: string; children: ReactNode }) {
    if (!source) return children;
    const browse = `Browse ${source.what} in the compendium`;
    return (
        <div className={cn('flex min-w-0 items-stretch gap-0.5', className)}>
            <div className="min-w-0 flex-1">{children}</div>
            <Link to={source.to} target="_blank" aria-label={browse} title={browse} className={cn(stepButtonClass, 'w-9 outline-none [--cut:8px] focus-visible:bg-primary focus-visible:text-primary-foreground')}>
                <BookOpen className="size-4" aria-hidden />
            </Link>
        </div>
    );
}

/** A field's label. `help` adds a "?" with an explanation next to it (outside the label, which can't hold a button). */
export function Label({ className, help, ...props }: ComponentProps<'label'> & { help?: string }) {
    const label = <label className={cn('mb-1 block font-display text-xs tracking-widest text-muted-foreground uppercase', help && 'mb-0', className)} {...props} />;
    if (!help) return label;
    return (
        <div className="mb-1 flex items-center gap-2">
            {label}
            <Help end>{help}</Help>
        </div>
    );
}
