import { createContext, Fragment, type ReactNode, useContext } from 'react';
import { Link, useLocation } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { DICE_IN_TEXT, type QuinnRoll } from '@shared/dice';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { RefText } from '@/reference/types';

// The quick reference's inline markup, shared with the compendium.

export const TONES = { ice: 'border-destructive bg-destructive/15 text-destructive', good: 'border-success bg-success/15 text-success', warn: 'border-accent bg-accent/15 text-accent', pill: 'border-border text-muted-foreground' } as const;
export const CARD_FRAMES = { threat: '[--frame:var(--color-destructive)]', ok: '[--frame:var(--color-success)]', note: '[--frame:var(--color-accent)]' } as const;
const LINK = 'text-primary underline underline-offset-2';

/** In search results, the page a block came from: its links to a section go to that page, not this one. */
export const ResultPage = createContext<string | null>(null);

/** Roll with Quinn is on for them: what the rolls are for (the page), or null to leave dice as text */
export const DiceFor = createContext<string | null>(null);

/** Dice in a `roll`, for Quinn to roll: posted to the table's Dox Box campaign, nothing kept here. */
function DiceChip({ dice }: { dice: string }) {
    const where = useContext(DiceFor);
    const roll = useMutation({
        mutationFn: () => api<QuinnRoll>('/api/dice/roll', 'POST', { dice, description: where ?? '' }),
        onSuccess: (r) => toast.success(`${dice}: ${r.total}`, { description: `${r.result}${r.posted ? ' · posted to Discord' : ''}` }),
        onError: (err) => toast.error(err.message),
    });
    return (
        <button type="button" title={`Roll ${dice} with Quinn`} disabled={roll.isPending} onClick={() => roll.mutate()} className="cut cursor-pointer bg-primary px-1 text-primary-foreground [--cut:3px] hover:brightness-110 disabled:opacity-60">
            {dice}
        </button>
    );
}

/** A `roll`'s text, its dice as chips to roll when Roll with Quinn is on. */
function RollText({ text }: { text: string }) {
    const on = useContext(DiceFor) !== null;
    if (!on) return <>{text}</>;
    const parts: ReactNode[] = [];
    let last = 0;
    for (const m of text.matchAll(DICE_IN_TEXT)) {
        if (m.index > last) parts.push(text.slice(last, m.index));
        parts.push(<DiceChip key={m.index} dice={m[0]} />);
        last = m.index + m[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return <>{parts}</>;
}

/** A title without its tags, for links and the section list. */
export const bareTitle = (t: RefText) => t.replace(/\s*\{[^}]*\}/g, '');

/**
 * A link to a section of this page. The layout scrolls to whatever the URL's #hash names, so this
 * only changes the hash (keeping any search), and Back doesn't fill up with section jumps.
 */
export function JumpLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
    const { search } = useLocation();
    return (
        <Link to={{ search, hash: id }} replace className={className}>
            {children}
        </Link>
    );
}

// A price at the start of a line: "1,000eb (Very Expensive)", "50–500eb", kept on one line
// (The amount and its category each stay whole; the category may drop below the amount.)
const LEADING_PRICE = /^(?:Free|[\d,.]+(?:–[\d,.]+)?eb)(?: \([^)]*\))?/;

/**
 * A table cell's text, a line per `\n`: several costs in one cell each get their own line. With
 * `cost`, each line's leading price doesn't break, and the cell wraps at a cost column's width.
 */
export function Lines({ children, cost = false }: { children: RefText; cost?: boolean }) {
    const lines = children.split('\n');
    if (!cost && lines.length === 1) return <Text>{children}</Text>;
    return (
        <div className={cn(cost && 'max-w-56')}>
            {lines.map((line, i) => {
                const price = cost ? LEADING_PRICE.exec(line)?.[0] : undefined;
                return (
                    <span key={i} className="block">
                        {price ? (
                            <>
                                {price.split(' (').map((part, j) => (
                                    <Fragment key={j}>
                                        {j ? ' ' : null}
                                        <span className="whitespace-nowrap">{j ? `(${part}` : part}</span>
                                    </Fragment>
                                ))}
                                <Text>{line.slice(price.length)}</Text>
                            </>
                        ) : (
                            <Text>{line}</Text>
                        )}
                    </span>
                );
            })}
        </div>
    );
}

// `roll`, **bold**, *em*, [label](#id or /reference/...), {tone|tag}
const INLINE = /(`[^`]+`)|(\*\*.+?\*\*)|(\*[^*]+\*)|\[([^\]]+)\]\(((?:#|\/reference|\/compendium)[^)]+)\)|(\{(?:ice|good|warn|pill)\|[^}]+\})/g;

/** The inline markup: `roll`, **bold**, *em*, [link](#id), {tone|tag}. */
export function Text({ children }: { children: RefText }) {
    const resultPage = useContext(ResultPage);
    const parts: ReactNode[] = [];
    let last = 0;
    for (const m of children.matchAll(INLINE)) {
        if (m.index > last) parts.push(children.slice(last, m.index));
        const t = m[0];
        const key = m.index;
        if (m[1])
            parts.push(
                <code key={key} className="bg-muted px-1.5 py-0.5 font-mono text-[0.85em] text-primary [box-decoration-break:clone]">
                    <RollText text={t.slice(1, -1)} />
                </code>,
            );
        else if (m[2]) parts.push(<strong key={key} className="font-semibold text-foreground"><Text>{t.slice(2, -2)}</Text></strong>);
        else if (m[3]) parts.push(<em key={key}>{t.slice(1, -1)}</em>);
        else if (m[4]) {
            const [label, target] = [m[4], m[5]];
            // A section on this page, or another page (and maybe one of its sections)
            parts.push(
                target.startsWith('#') && !resultPage ? (
                    <JumpLink key={key} id={target.slice(1)} className={LINK}>
                        {label}
                    </JumpLink>
                ) : (
                    <Link key={key} to={target.startsWith('#') ? `/reference/${resultPage}${target}` : target} className={LINK}>
                        {label}
                    </Link>
                ),
            );
        } else {
            const [tone, label] = t.slice(1, -1).split('|') as [keyof typeof TONES, string];
            parts.push(<span key={key} className={cn('ml-1 inline-block border px-1.5 align-middle font-mono text-2xs leading-4 font-normal tracking-normal whitespace-nowrap normal-case', TONES[tone])}>{label}</span>);
        }
        last = m.index + t.length;
    }
    if (last < children.length) parts.push(children.slice(last));
    return <>{parts}</>;
}
