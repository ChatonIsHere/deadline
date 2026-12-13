import { type RefObject, useLayoutEffect, useRef, useState } from 'react';

/** Where the window's usable space ends: the top of the prompt bar (desktop) or the channel bar (phones), else the window's bottom. */
export function screenBottom() {
    let bottom = window.innerHeight;
    for (const bar of ['[data-tour="prompt-bar"]', '[data-tour="channels"]']) {
        const r = document.querySelector(bar)?.getBoundingClientRect();
        if (r?.height && r.top > window.innerHeight / 2) bottom = Math.min(bottom, r.top);
    }
    return bottom;
}

/** Calls `measure` now and whenever the page's size changes, or the box's own (a hidden one being shown doesn't always resize the page). */
function useMeasure(measure: () => void, box?: RefObject<HTMLElement | null>) {
    useLayoutEffect(() => {
        measure();
        const watch = new ResizeObserver(measure);
        watch.observe(document.body);
        // Phones scroll inside the layout, so there it's the page's content that grows, not the body
        const main = document.querySelector('main');
        if (main) watch.observe(main);
        if (box?.current) watch.observe(box.current);
        // A taller or shorter window doesn't always resize the body
        window.addEventListener('resize', measure);
        return () => {
            watch.disconnect();
            window.removeEventListener('resize', measure);
        };
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * A box's height from its top to the bottom of the window, above the prompt bar (desktop) or the
 * channel bar (phones), less a gap: the table and the entry scroll inside it, not the page.
 */
export function useFillHeight<T extends HTMLElement>() {
    const ref = useRef<T>(null);
    const [height, setHeight] = useState<number>();
    useMeasure(() => {
        const el = ref.current;
        // Hidden: it has no place on the page to measure from
        if (!el?.offsetParent) return;
        // Where its top is with nothing scrolled (phones scroll inside the layout's scroller)
        const scroller = document.querySelector('main')?.parentElement;
        const top = el.getBoundingClientRect().top + window.scrollY + (scroller?.scrollTop ?? 0);
        // Less the page's own bottom padding, so the page itself doesn't scroll
        setHeight(Math.max(280, Math.floor(screenBottom() - top - 24)));
    }, ref);
    return [ref, height] as const;
}

/** The most a box stuck `top` px from the top of the window can be tall and still end above the bars, less a gap. */
export function useStuckHeight(top: number) {
    const [height, setHeight] = useState<number>();
    useMeasure(() => setHeight(Math.max(200, Math.floor(screenBottom() - top - 16))));
    return height;
}
