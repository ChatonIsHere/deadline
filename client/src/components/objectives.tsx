import type { GigView } from '@shared/schemas';
import { Icon, Money } from '@/components/common';
import { Markdown } from '@/components/markdown';
import { CardTitle } from '@/components/ui/card';

/** A gig's extra objectives, or a team's, with what each adds. */
export function SecondaryObjectives({ gig }: { gig: GigView }) {
    return (
        <>
            <CardTitle className="flex items-center gap-2">
                <Icon name="bonus" /> Secondary objectives
            </CardTitle>
            <ul className="space-y-2">
                {gig.objectives.map((o, i) => (
                    <li key={i} className="flex justify-between gap-4">
                        {/* Players get no text for an undisclosed one; admins and its fixer see it, marked */}
                        {o.secret && !o.text ? (
                            <span className="text-muted-foreground">- [ NOT DISCLOSED ]</span>
                        ) : (
                            <span>
                                - <Markdown inline text={o.text} />
                                {o.secret && <span className="ml-2 text-xs text-accent uppercase">not disclosed yet</span>}
                            </span>
                        )}
                        {o.bonus && (
                            <span className="flex shrink-0 items-center gap-1 self-start">
                                <span className="font-semibold text-primary">+</span>
                                <Money amount={o.bonus} />
                                {o.each && <span className="text-muted-foreground">each</span>}
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </>
    );
}
