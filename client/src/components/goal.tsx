import { cn } from '@/lib/utils';
import { Eb } from '@/components/common';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

/**
 * How far an account is to what it's saving up to: "of 5,000eb" and a thin bar that goes from
 * red to green as it fills.
 */
export function Goal({ balance, goal, className }: { balance: number; goal: number; className?: string }) {
    const part = Math.max(0, Math.min(1, balance / goal));
    const percent = Math.floor(part * 100);
    return (
        <span className={cn('block', className)}>
            <span className="flex justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate">of <Eb amount={goal} /></span>
                <span className="shrink-0">{part >= 1 ? 'reached' : `${percent}%`}</span>
            </span>
            <span className="mt-1 block h-1 bg-border" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${percent}% of the way to ${eb(goal)}`}>
                <span className="block h-full transition-[width]" style={{ width: `${part * 100}%`, backgroundColor: `hsl(${Math.round(part * 120)} 90% 50%)` }} />
            </span>
        </span>
    );
}
