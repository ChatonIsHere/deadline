import { ChevronDown, EllipsisVertical } from 'lucide-react';
import { ContextMenu as C, DropdownMenu as M } from 'radix-ui';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { optionClass, panelClass } from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface MenuItem {
    key: string;
    label: ReactNode;
    /** A line under it, saying when you'd want it */
    hint?: string;
    onSelect: () => void;
    /** Loses something: red */
    danger?: boolean;
    disabled?: boolean;
}

const shownOf = (items: (MenuItem | false | null | undefined)[]) => items.filter((i): i is MenuItem => !!i);
const itemClass = (i: MenuItem) => cn(optionClass, 'flex-col items-start gap-0 data-disabled:opacity-40', i.danger && 'text-destructive data-highlighted:bg-destructive data-highlighted:text-destructive-foreground!');
const itemText = (i: MenuItem) => (
    <>
        <span>{i.label}</span>
        {i.hint && <span className="text-xs text-muted-foreground normal-case group-data-highlighted:text-primary-foreground/70">{i.hint}</span>}
    </>
);

/** The same menu where it's right-clicked (or held, on a touch screen). For what a button offers too: not everyone looks here. */
export function RightClickMenu({ items, children }: { items: (MenuItem | false | null | undefined)[]; /** One element */ children: ReactNode }) {
    const shown = shownOf(items);
    return (
        <C.Root modal={false}>
            <C.Trigger asChild>{children}</C.Trigger>
            {shown.length > 0 && (
                <C.Portal>
                    <C.Content collisionPadding={8} className="z-50 min-w-48 max-w-72">
                        <div className={panelClass}>
                            {shown.map((i) => (
                                <C.Item key={i.key} disabled={i.disabled} onSelect={i.onSelect} className={itemClass(i)}>
                                    {itemText(i)}
                                </C.Item>
                            ))}
                        </div>
                    </C.Content>
                </C.Portal>
            )}
        </C.Root>
    );
}

/**
 * "More": things done now and then, in a menu rather than a row of buttons. Items that open a
 * window set state here and the window sits outside the menu, so it stays open once the menu
 * closes. Nothing to show, no button. `size="icon"`: just the dots, in a row of icon buttons.
 */
export function MoreMenu({ items, label = 'More', size = 'sm', className }: { items: (MenuItem | false | null | undefined)[]; label?: string; size?: 'sm' | 'default' | 'icon'; className?: string }) {
    const shown = shownOf(items);
    if (!shown.length) return null;
    return (
        <M.Root modal={false}>
            <M.Trigger asChild>
                {size === 'icon' ? (
                    <Button variant="ghost" size="icon" className={className} aria-label={label} title={label}>
                        <EllipsisVertical className="size-4" aria-hidden />
                    </Button>
                ) : (
                    <Button variant="outline" size={size} className={className}>
                        {label} <ChevronDown className="size-3.5" aria-hidden />
                    </Button>
                )}
            </M.Trigger>
            <M.Portal>
                <M.Content align="end" sideOffset={4} collisionPadding={8} className="z-50 min-w-48 max-w-72">
                    <div className={panelClass}>
                        {shown.map((i) => (
                            <M.Item key={i.key} disabled={i.disabled} onSelect={i.onSelect} className={itemClass(i)}>
                                {itemText(i)}
                            </M.Item>
                        ))}
                    </div>
                </M.Content>
            </M.Portal>
        </M.Root>
    );
}
