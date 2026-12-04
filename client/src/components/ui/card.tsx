import { Lock } from 'lucide-react';
import type { ComponentProps } from 'react';
import { Help } from '@/components/common';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'div'>) {
    return <div className={cn('cut-frame p-5', className)} {...props} />;
}

/** A card's heading. `help` adds a "?" with an explanation next to it. `private` adds a lock: only the runner's player and the admins see it. */
export function CardTitle({ className, help, private: secret, ...props }: ComponentProps<'h2'> & { help?: string; private?: boolean }) {
    const title = <h2 className={cn('mb-3 text-xs text-accent', (help || secret) && 'mb-0', className)} {...props} />;
    if (!help && !secret) return title;
    return (
        <div className="mb-3 flex items-center gap-2">
            {title}
            {secret && <PrivateMark />}
            {help && <Help>{help}</Help>}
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
