import { Lock } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Help } from '@/components/common';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'div'>) {
    return <div className={cn('cut-frame p-5', className)} {...props} />;
}

/**
 * A card's heading. `help` adds a "?" with an explanation next to it. `private` adds a lock: only
 * the runner's player and the admins see it. `actions`, the card's buttons (its yellow main one
 * first), sit at the right-hand edge of the same row, in the same place on every card whatever
 * is under them.
 */
export function CardTitle({ className, help, private: secret, actions, ...props }: ComponentProps<'h2'> & { help?: string; private?: boolean; actions?: ReactNode }) {
    const extras = help || secret || actions;
    const title = <h2 className={cn('mb-3 text-xs text-accent', extras && 'mb-0', className)} {...props} />;
    if (!extras) return title;
    return (
        <div className="mb-3 flex flex-wrap items-center gap-2">
            {title}
            {secret && <PrivateMark />}
            {help && <Help>{help}</Help>}
            {actions && <div className="ml-auto flex gap-2">{actions}</div>}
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
