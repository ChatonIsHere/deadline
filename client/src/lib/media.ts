import { type RefObject, useEffect, useState } from 'react';

/** Whether a CSS media query matches, kept up to date. */
export function useMediaQuery(query: string): boolean {
    const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
    useEffect(() => {
        const mq = window.matchMedia(query);
        const update = () => setMatches(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, [query]);
    return matches;
}

/** A touch screen with no mouse (phones, tablets): its on-screen keyboard's Enter is for new lines, and Send is a button. */
const TOUCH = '(hover: none) and (pointer: coarse)';
export const useTouchKeyboard = () => useMediaQuery(TOUCH);
/** The same, checked at the moment (in a key handler). */
export const isTouchKeyboard = () => window.matchMedia(TOUCH).matches;

/** Phones and small tablets: below Tailwind's md breakpoint. */
export const usePhone = () => useMediaQuery('(max-width: 767.98px)');
/** A touch screen: a page's search doesn't take focus as it opens, or the keyboard would cover it */
export const useTouch = () => useMediaQuery('(pointer: coarse)');

/**
 * Fades the edge of a bar that scrolls sideways wherever it has more to show, so a tab cut off at
 * the side of a phone reads as one to scroll to. Goes with the scroll-fade class (globals.css).
 */
export function useScrollFade(bar: RefObject<HTMLElement | null>) {
    useEffect(() => {
        const el = bar.current;
        if (!el) return;
        const update = () => {
            el.style.setProperty('--fade-left', el.scrollLeft > 4 ? '1.75rem' : '0px');
            el.style.setProperty('--fade-right', el.scrollWidth - el.clientWidth - el.scrollLeft > 4 ? '1.75rem' : '0px');
        };
        update();
        el.addEventListener('scroll', update, { passive: true });
        // The bar itself, and each tab (a count loading in makes one wider)
        const sizes = new ResizeObserver(update);
        sizes.observe(el);
        for (const tab of el.children) sizes.observe(tab);
        return () => {
            el.removeEventListener('scroll', update);
            sizes.disconnect();
        };
    }, [bar]);
}

/**
 * An iPhone zooms the page in when you tap a box whose text is under 16px, and leaves it zoomed,
 * with the bars off the screen. Ours is 14px, so iPhones and iPads are told not to. They still
 * zoom with two fingers; other phones wouldn't, and don't zoom in by themselves, so they're left alone.
 */
export function stopFocusZoom() {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0');
}

/**
 * The part of the page that's actually on screen. On phones the keyboard covers the bottom
 * without shrinking the page, so things pinned to it measure from this instead.
 */
export function useVisualViewport(): { height: number; offsetTop: number } | null {
    const [box, setBox] = useState<{ height: number; offsetTop: number } | null>(null);
    useEffect(() => {
        const vv = window.visualViewport;
        if (!vv) return;
        const update = () => setBox({ height: vv.height, offsetTop: vv.offsetTop });
        update();
        vv.addEventListener('resize', update);
        vv.addEventListener('scroll', update);
        return () => {
            vv.removeEventListener('resize', update);
            vv.removeEventListener('scroll', update);
        };
    }, []);
    return box;
}

/**
 * The same, as CSS variables on the page for anything centred on screen (dialogs):
 * --vv-top and --vv-h, in px. Unset where the browser can't say, so CSS falls back.
 */
export function trackVisualViewport() {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement.style;
    let frame = 0;
    const update = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
            root.setProperty('--vv-top', `${vv.offsetTop}px`);
            root.setProperty('--vv-h', `${vv.height}px`);
        });
    };
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
}
