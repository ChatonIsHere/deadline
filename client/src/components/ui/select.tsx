import { ChevronDown } from 'lucide-react';
import { Select as S } from 'radix-ui';
import { fieldClass } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export interface SelectOption {
    value: string;
    label: string;
    /** Shown on the right, muted. */
    hint?: string;
    /** A runner's handle: @handle after the name, muted and as typed */
    handle?: string;
    /** A second line under the label, muted */
    detail?: string;
    /** A colour swatch, e.g. a Discord role colour. */
    color?: string;
}

/** The dropdown panel and its rows. Shared with Combobox so both look the same. */
// The padding keeps rows inside the frame and clear of the cut corners
export const panelClass = 'cut-frame px-1 py-2 [--cut:8px] [--frame:var(--color-primary)]';
export const optionClass =
    'group flex cursor-pointer items-center gap-2 px-3 py-1.5 outline-none data-highlighted:bg-primary data-highlighted:text-primary-foreground! aria-selected:bg-primary aria-selected:text-primary-foreground!';

// Radix can't use '' as an item value (it means "nothing picked"), but our "none" options do.
const NONE = '__none__';
const toItem = (value: string) => (value === '' ? NONE : value);

/** A themed dropdown. `value` is '' for nothing picked (shows the placeholder) or for an option whose value is ''. */
export function Select({
    id,
    value,
    onChange,
    options,
    placeholder,
    disabled,
    className,
    onClosed,
    'aria-label': ariaLabel,
    'aria-invalid': invalid,
    'aria-describedby': describedBy,
}: {
    id?: string;
    'aria-label'?: string;
    'aria-invalid'?: boolean;
    'aria-describedby'?: string;
    value: string;
    onChange: (value: string) => void;
    options: SelectOption[];
    placeholder?: string;
    disabled?: boolean;
    className?: string;
    /** When the list closes: true to keep focus from going back to the box, for somewhere else to have it */
    onClosed?: () => boolean;
}) {
    const hasEmpty = options.some((o) => o.value === '');
    const detailed = options.some((o) => o.detail);
    return (
        <S.Root value={value === '' && !hasEmpty ? '' : toItem(value)} onValueChange={(v) => onChange(v === NONE ? '' : v)} disabled={disabled}>
            <S.Trigger id={id} aria-label={ariaLabel} aria-invalid={invalid} aria-describedby={describedBy} className={cn(fieldClass, 'flex h-9 cursor-pointer items-center justify-between gap-2 text-left disabled:cursor-not-allowed', className)}>
                <span className="truncate">
                    <S.Value placeholder={<span className="text-muted-foreground">{placeholder}</span>} />
                </span>
                <S.Icon>
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                </S.Icon>
            </S.Trigger>
            <S.Portal>
                <S.Content position="popper" sideOffset={4} collisionPadding={8} onCloseAutoFocus={(e) => onClosed?.() && e.preventDefault()} className={cn('z-50', detailed ? 'w-max max-w-[min(38rem,calc(100vw-1rem))] min-w-(--radix-select-trigger-width)' : 'w-max max-w-[min(max(var(--radix-select-trigger-width),24rem),calc(100vw-1rem))] min-w-(--radix-select-trigger-width)')}>
                    <div className={panelClass}>
                        {/* Ten single-line options before it scrolls */}
                        <S.Viewport className="max-h-[min(20.5rem,var(--radix-select-content-available-height))]">
                            {options.map((o) => (
                                <S.Item key={o.value} value={toItem(o.value)} className={cn(optionClass, 'data-[state=checked]:font-bold data-[state=checked]:text-primary')}>
                                    {o.color && <span className="size-2.5 shrink-0" style={{ background: o.color }} />}
                                    {o.detail ? (
                                        <span className="min-w-0 py-0.5">
                                            <S.ItemText>{o.label}</S.ItemText>
                                            <span className="block text-xs text-muted-foreground group-data-highlighted:text-primary-foreground/70 group-aria-selected:text-primary-foreground/70">{o.detail}</span>
                                        </span>
                                    ) : (
                                        <S.ItemText>{o.label}</S.ItemText>
                                    )}
                                    {o.handle && <span className="truncate text-xs text-muted-foreground group-data-highlighted:text-primary-foreground/70">@{o.handle}</span>}
                                    {o.hint && <span className="ml-auto text-xs tracking-wider text-muted-foreground uppercase group-data-highlighted:text-primary-foreground/70">{o.hint}</span>}
                                </S.Item>
                            ))}
                        </S.Viewport>
                    </div>
                </S.Content>
            </S.Portal>
        </S.Root>
    );
}
