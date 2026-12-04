import { Children, isValidElement, type ReactElement, type ReactNode, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { splitColumns } from '@shared/columns';
import { useMediaQuery } from '@/lib/media';
import { cn } from '@/lib/utils';

/** How long after the page (or its set of cards) changes that cards may still move column: data arriving, pictures loading. */
const SETTLE_MS = 2500;

interface Layout {
    /** Card key → column */
    col: Record<string, number>;
    /** Card key → top, in pixels */
    top: Record<string, number>;
    height: number;
}

/**
 * Cards in equal columns, split so the columns end as close together as they can, each reading
 * down in the order given. The split is made when the page loads (and again if a card appears or
 * goes, or the screen changes how many columns fit), never because a card grows or shrinks
 * as someone uses it: a card opening up pushes down only what's under it, in its own column,
 * and nothing jumps across. Below `minWidth` it's one column, in order.
 *
 * Children need keys. A card that renders nothing takes no room. Cards stay where they are in the
 * page (only their position changes), so nothing in them resets when they move.
 */
export function BalancedColumns({ children, columns = 2, minWidth = '64rem', gap = 20, className }: { children: ReactNode; columns?: number; minWidth?: string; gap?: number; className?: string }) {
    const wide = useMediaQuery(`(min-width: ${minWidth})`);
    const cols = wide ? columns : 1;
    const items = Children.toArray(children).filter(isValidElement) as ReactElement[];
    const keys = items.map((i) => String(i.key));
    const keySig = `${cols}|${keys.join(',')}`;

    const box = useRef<HTMLDivElement>(null);
    const nodes = useRef(new Map<string, HTMLDivElement>());
    const [layout, setLayout] = useState<Layout | null>(null);
    // The split in use, and what it was made for
    const split = useRef<{ sig: string; shown: string; col: Record<string, number>; until: number }>({ sig: '', shown: '', col: {}, until: 0 });

    const measure = useCallback(() => {
        if (cols === 1) return null;
        const heights = keys.map((k) => nodes.current.get(k)?.offsetHeight ?? 0);
        const shown = keys.filter((_, i) => heights[i] > 0).join(',');
        const s = split.current;
        const now = Date.now();
        if (s.sig !== keySig) Object.assign(s, { sig: keySig, until: now + SETTLE_MS });
        // A new split while the page settles, or when a card appears or goes; otherwise keep it
        if (now < s.until || s.shown !== shown || keys.some((k, i) => heights[i] > 0 && s.col[k] === undefined)) {
            s.col = splitColumns(keys, heights, cols, gap);
            s.shown = shown;
        }
        const tops = Array.from({ length: cols }, () => 0);
        const top: Record<string, number> = {};
        keys.forEach((k, i) => {
            const c = s.col[k] ?? 0;
            top[k] = tops[c];
            if (heights[i] > 0) tops[c] += heights[i] + gap;
        });
        return { col: { ...s.col }, top, height: Math.max(0, ...tops.map((t) => t - gap)) };
    }, [cols, gap, keySig]); // eslint-disable-line react-hooks/exhaustive-deps

    // Before the first paint, and whenever the cards or columns change
    useLayoutEffect(() => {
        setLayout(measure());
    }, [measure]);

    // Cards changing size (data arriving, someone opening a form) move what's under them
    useLayoutEffect(() => {
        if (cols === 1) return;
        const observer = new ResizeObserver(() => flushSync(() => setLayout(measure())));
        for (const node of nodes.current.values()) observer.observe(node);
        return () => observer.disconnect();
    }, [measure, cols]);

    const width = `calc((100% - ${(cols - 1) * gap}px) / ${cols})`;
    return (
        <div ref={box} className={cn('relative', cols === 1 && 'flex flex-col', className)} style={cols === 1 ? { gap } : { height: layout?.height }}>
            {items.map((item) => {
                const k = String(item.key);
                const c = layout?.col[k] ?? 0;
                return (
                    <div
                        key={k}
                        ref={(node) => {
                            if (node) nodes.current.set(k, node);
                            else nodes.current.delete(k);
                        }}
                        className="empty:hidden"
                        style={cols === 1 ? undefined : { position: 'absolute', width, left: `calc(${c} * (${width} + ${gap}px))`, top: layout?.top[k] ?? 0 }}
                    >
                        {item}
                    </div>
                );
            })}
        </div>
    );
}
