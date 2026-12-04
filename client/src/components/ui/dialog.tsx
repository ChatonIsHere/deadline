import { Dialog as D } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;

/**
 * Centred in the part of the screen you can see, so a phone's keyboard pushes it up rather
 * than covering it (see trackVisualViewport), and scrolls inside if it's taller than that.
 */
/**
 * Notifications sit outside every dialog. A tap or swipe on one shouldn't close the dialog
 * underneath, and the dialog shouldn't stop it getting the tap (see the toaster rule in globals.css).
 */
export const onNotification = (e: { target: EventTarget | null; preventDefault: () => void }) => {
    if (e.target instanceof Element && e.target.closest('[data-sonner-toaster]')) e.preventDefault();
};

export function DialogContent({ className, children, onInteractOutside, ...props }: ComponentProps<typeof D.Content>) {
    return (
        <D.Portal>
            <D.Overlay className="overlay fixed inset-0 z-40 bg-background/80" />
            <D.Content
                className={cn('cut-frame fixed top-[calc(var(--vv-top,0px)+var(--vv-h,100dvh)/2)] left-1/2 z-50 max-h-[calc(var(--vv-h,100dvh)-2rem)] w-[calc(100%-2rem)] max-w-lg -translate-1/2 overflow-y-auto overscroll-contain p-5 sm:p-6 [--frame:var(--color-primary)]', className)}
                onInteractOutside={(e) => {
                    onNotification(e);
                    onInteractOutside?.(e);
                }}
                {...props}
            >
                {children}
            </D.Content>
        </D.Portal>
    );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof D.Title>) {
    return <D.Title className={cn('mb-2 font-display text-lg font-bold uppercase', className)} {...props} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof D.Description>) {
    return <D.Description className={cn('text-muted-foreground', className)} {...props} />;
}
