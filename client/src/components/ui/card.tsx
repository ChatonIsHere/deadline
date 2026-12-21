import { Lock } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Help } from '@/components/common';
import { cn } from '@/lib/utils';

/** A section's heading inside a card or page: small caps in cyan. CardTitle is the same, for a card's own title. */
export const headingClass = 'font-display text-xs tracking-widest text-accent uppercase';
/** A small-caps label over a value or group (like a field's Label): muted, so headings stay the cyan ones. */
export const overlineClass = 'font-display text-xs tracking-widest text-muted-foreground uppercase';

export function Card({ className, ...props }: ComponentProps<'div'>) {
    return <div className={cn('cut-frame p-5', className)} {...props} />;
}

/**
 * A card's heading. `help` adds a "?" with an explanation next to it. `private` adds a lock: only
 * the runner's player and the admins see it. `actions`, the card's buttons, sit at the right-hand
 * edge of the same row, in the same place on every card whatever is under them: the yellow main
 * one last, against the edge, with More and the rest before it.
 */
export function CardTitle({ className, help, private: secret, actions, ...props }: ComponentProps<'h2'> & { help?: string; private?: boolean; actions?: ReactNode }) {
    const extras = help || secret || actions;
    const title = <h2 className={cn('mb-3 text-xs text-accent', extras && 'mb-0 min-w-0', className)} {...props} />;
    if (!extras) return title;
    return (
        // Only buttons drop to a row of their own when there's no room. A "?" alone stays beside the title.
        <div className={cn('mb-3 flex items-center gap-2', actions && 'flex-wrap')}>
            {title}
            {secret && <PrivateMark />}
            {/* Actions, then the "?" at the far right, where every card has it */}
            {(actions || help) && (
                // Too many buttons for the width wrap onto more rows, right-aligned, rather than spill out
                // past the card's left edge. The "?" stays beside the last of them (the main one).
                <div className="ml-auto flex max-w-full items-end gap-2">
                    {actions && <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">{actions}</div>}
                    {help && (
                        <Help end size={actions ? 'button' : 'mark'}>
                            {help}
                        </Help>
                    )}
                </div>
            )}
        </div>
    );
}

/** A small lock: only the runner's player and the admins see this. */
export function PrivateMark({ className }: { className?: string }) {
    return (
        <span title="only you and the admins see this" className={cn('inline-flex text-muted-foreground', className)}>
            <Lock className="size-3.5" aria-hidden />
            <span className="sr-only">only you and the admins see this</span>
        </span>
    );
}
