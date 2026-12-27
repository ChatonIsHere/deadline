import { cn } from '@/lib/utils';
import { Eb, Help } from '@/components/common';
import { eb } from '@shared/money';


/**
 * How far an account is to what it's saving up to: "of 5,000eb" and a thin bar that goes from
 * red, through yellow, to green as it fills.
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
            <Bar part={part} tone={part >= 1 ? 'success' : part >= 0.5 ? 'primary' : 'destructive'} label={`${percent}% of the way to ${eb(goal)}`} className="mt-1" />
        </span>
    );
}

const BAR_TONES = { success: 'bg-success', primary: 'bg-primary', destructive: 'bg-destructive' };

/** A thin bar, `part` (0 to 1) of it filled. What it says goes in words beside it too. */
export function Bar({ part, tone, label, className }: { part: number; tone: keyof typeof BAR_TONES; label: string; className?: string }) {
    const filled = Math.max(0, Math.min(1, part));
    return (
        <span className={cn('block h-1 bg-border', className)} role="progressbar" aria-valuenow={Math.floor(filled * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
            <span className={cn('block h-full motion-safe:transition-[width]', BAR_TONES[tone])} style={{ width: `${filled * 100}%` }} />
        </span>
    );
}

/**
 * Where a rent share stands: owing, credit past this month's part, or how far toward it. With
 * `owed` (what's owed in the rent account altogether), says when it's credit covering for shares
 * that came up short, or a shortfall others' credit is covering.
 */
export function ShareStanding({ share, className, barred = false }: { share: { balance: number; due: number; owed?: number }; className?: string; /** A goal bar shows how far toward its part it is: don't say it again */ barred?: boolean }) {
    const othersOwe = (share.owed ?? 0) - Math.max(0, -share.balance);
    return share.balance < 0 ? (
        <span className={cn('inline-flex items-center gap-1.5 text-destructive', className)}>
            <span>
                owes <Eb amount={-share.balance} />
            </span>
            {share.owed !== undefined && (
                <Help>{`the rent took more out of this share than was in it. the rent still went through, because other members' credit in the rent account covered it: paying ${(-share.balance).toLocaleString('en-GB')}eb in puts that back, and next month's part comes on top.`}</Help>
            )}
        </span>
    ) : (
        <span className={cn('inline-flex flex-wrap items-center gap-x-1.5 text-muted-foreground', className)}>
            {share.balance > share.due ? (
                <span>
                    <Eb amount={share.balance - share.due} /> in credit
                </span>
            ) : (
                // Its goal bar already says how far toward its part it is, when it's only here to say it's covering others
                !barred && (
                    <span>
                        <Eb amount={share.balance} /> of <Eb amount={share.due} />
                    </span>
                )
            )}
            {share.balance > 0 && othersOwe > 0 && (
                // Wraps as one, so the ? never sits alone on a line
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span className="text-accent">covering others</span>
                    <Help>{`other shares owe ${othersOwe.toLocaleString('en-GB')}eb between them. the rent was paid with what's in the rent account, so it holds that much less than everyone's credit until they pay in. what's in this share stays yours and goes toward your next rent.`}</Help>
                </span>
            )}
        </span>
    );
}
