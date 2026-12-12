import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/**
 * What a button's colour says, everywhere on the board:
 * - default (yellow): the main thing to do here, that does it: save, send, spend, create. One a card or window.
 * - accent (blue): answering something that's waiting on you: confirm a slot, accept an invite or terms, approve, join, pay what's due.
 * - outline (grey): everything else: opening a window or menu, going somewhere, a second choice.
 * - ghost: backing out (Cancel, Back) and small fixes (Correct).
 * - danger (red frame): losing something: delete, close, leave, decline, stop, flatline. It asks first (ConfirmButton),
 *   and the Confirm in that window is destructive (solid red).
 * Things done now and then go in a More menu (MoreMenu) rather than a row of buttons. A card's own
 * buttons go in its title row (CardTitle `actions`), at the right-hand edge; a form's submit at its
 * bottom right. On a touch screen the small sizes grow a little, for fingers.
 */
const buttonVariants = cva(
    // An icon in it is size-4 (size-3.5 in a small one) unless it says otherwise
    'cut inline-flex h-9 cursor-pointer outline-none items-center justify-center gap-2 px-4 [&_svg:not([class*=size-])]:size-4 font-display text-sm font-semibold tracking-wider whitespace-nowrap uppercase transition-[color,background-color,box-shadow,translate] duration-150 active:translate-y-px disabled:pointer-events-none disabled:opacity-40',
    {
        variants: {
            variant: {
                // Filled buttons show focus as a dark line just inside the edge
                default: 'bg-primary text-primary-foreground hover:bg-primary/80 focus-visible:shadow-[inset_0_0_0_2px_var(--color-background)]',
                accent: 'bg-accent text-accent-foreground hover:bg-accent/80 focus-visible:shadow-[inset_0_0_0_2px_var(--color-background)]',
                destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/80 focus-visible:shadow-[inset_0_0_0_2px_var(--color-background)]',
                // Its own grey frame, or it takes the yellow one of the window it's in and reads as the main thing to do
                outline: 'cut-frame [--fill:var(--color-background)] [--frame:var(--color-border)] hover:[--frame:var(--color-primary)] focus-visible:[--frame:var(--color-accent)]',
                danger: 'cut-frame text-destructive [--fill:var(--color-background)] [--frame:color-mix(in_oklab,var(--color-destructive)_60%,transparent)] hover:[--frame:var(--color-destructive)] hover:[--fill:color-mix(in_oklab,var(--color-destructive)_12%,var(--color-background))] focus-visible:[--frame:var(--color-accent)]',
                ghost: 'text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
            },
            size: {
                default: '',
                sm: 'h-7 px-3 text-xs [--cut:6px] pointer-coarse:h-8 [&_svg:not([class*=size-])]:size-3.5',
                // Profile actions: big enough for a thumb on phones, a little over sm on wider screens.
                // In a narrow column a long one (Downtime 12 DT · Humanity 42/48) wraps instead of spilling out
                action: 'h-auto min-h-10 max-w-full flex-wrap gap-x-2 gap-y-0 px-4 py-1 text-sm [--cut:8px] sm:min-h-8 sm:px-3 sm:text-xs sm:[--cut:6px]',
                icon: 'size-8 shrink-0 px-0 [--cut:6px] pointer-coarse:size-9',
                // Beside small buttons and in tight rows (a chat's tools, a list's remove)
                'icon-sm': 'size-7 shrink-0 px-0 [--cut:5px] pointer-coarse:size-8 [&_svg:not([class*=size-])]:size-3.5',
            },
        },
        defaultVariants: { variant: 'default', size: 'default' },
    },
);

type ButtonProps = ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
    const Comp = asChild ? Slot.Root : 'button';
    return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
