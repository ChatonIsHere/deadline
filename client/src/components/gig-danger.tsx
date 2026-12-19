import { DANGER, DANGERS, type Danger } from '@shared/gig-danger';
import { Shield, ShieldAlert, Skull } from 'lucide-react';
import type { SelectOption } from '@/components/ui/select';
import { overlineClass } from '@/components/ui/card';
import { cn } from '@/lib/utils';

const LOOK: Record<Danger, { icon: typeof Shield; colour: string }> = {
    easy: { icon: Shield, colour: 'text-success' },
    typical: { icon: ShieldAlert, colour: 'text-accent' },
    dangerous: { icon: Skull, colour: 'text-destructive' },
};

/** How hard a job is meant to be, as a tag beside its type. `plain`: in the run of the text, as a gig's details have it. */
export function DangerTag({ danger, plain, className }: { danger: Danger | null; plain?: boolean; className?: string }) {
    if (!danger) return null;
    const { icon: Glyph, colour } = LOOK[danger];
    return (
        <span className={cn(!plain && overlineClass, 'inline-flex items-center gap-1', colour, className)} title={`${DANGER[danger].name}: ${DANGER[danger].expect}`}>
            <Glyph className={plain ? 'size-4 shrink-0' : 'size-3.5 shrink-0'} aria-hidden />
            {DANGER[danger].name}
        </span>
    );
}

/** The three, with Core's guideline pay each, and '' for not saying */
export const DANGER_OPTIONS: SelectOption[] = [
    { value: '', label: 'Not said' },
    ...DANGERS.map((d) => ({ value: d, label: DANGER[d].name, hint: `${DANGER[d].pay.toLocaleString('en-GB')}eb each`, detail: DANGER[d].expect })),
];

export const DANGER_HELP =
    "how hard the job is meant to be, from Core's fixer rules. the pay beside each is the book's guideline for each runner, the best case: a fixer's Operator Rank and haggling move it. a Dangerous job that's paid counts for Payday, and a Typical or Dangerous one with no combat counts for Going Dark.";
