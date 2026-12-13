import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';

// Filters kept in the page's address, so Back and a shared link come back to the same list.

/** How long after the last key the address follows what's typed */
const SETTLE = 200;

/**
 * The address's ?key=value filters, and a way to set several at once (null or '' takes one out).
 * Each change starts from the address as it is now: the params from the last render can be behind
 * it, so building on those undid a change made a moment before.
 */
export function useUrlFilters() {
    const [params, setParams] = useSearchParams();
    const latest = useRef(setParams);
    useEffect(() => {
        latest.current = setParams;
    });
    const setMany = useCallback((values: Record<string, string | null>) => {
        const next = new URLSearchParams(window.location.search);
        for (const [key, value] of Object.entries(values)) {
            if (value) next.set(key, value);
            else next.delete(key);
        }
        latest.current(next, { replace: true, preventScrollReset: true });
    }, []);
    return { params, setMany };
}

/**
 * A search box's text, kept in the address. The box shows its own text, never the address's: the
 * router changes the address a moment after each key, and a box showing that has its old text put
 * back, which loses letters and throws the cursor to the end. The address follows once typing
 * stops, and a change from elsewhere (Back, a link, Clear) comes into the box.
 */
export function useUrlText(key = 'q'): [string, (text: string) => void] {
    const { params, setMany } = useUrlFilters();
    const { pathname } = useLocation();
    const inUrl = params.get(key) ?? '';
    const [text, setText] = useState(inUrl);
    const written = useRef(inUrl);

    useEffect(() => {
        // Still catching up with an address that's moved on, or it's what was typed here
        if (inUrl !== (new URLSearchParams(window.location.search).get(key) ?? '') || inUrl === written.current) return;
        written.current = inUrl;
        setText(inUrl);
    }, [inUrl, key]);

    useEffect(() => {
        const to = text.trim() ? text : '';
        if (to === written.current) return;
        const timer = setTimeout(() => {
            // On the way to another page: it's written from there, if the box still is
            if (window.location.pathname !== pathname) return;
            written.current = to;
            setMany({ [key]: to });
        }, SETTLE);
        return () => clearTimeout(timer);
    }, [text, key, pathname, setMany]);

    return [text, setText];
}
