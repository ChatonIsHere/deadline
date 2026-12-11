import { useEffect, useState } from 'react';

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
