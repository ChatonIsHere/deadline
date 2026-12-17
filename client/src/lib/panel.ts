import { useEffect } from 'react';

// The sidebar: Deadline in a browser extension's frame (pages/panel.tsx), and its Connect window.
// What it opens of Deadline opens as a popout: one record in a window of its own (?popout), with
// none of the board around it, whose links to other records open popouts of their own.

/** This page is the sidebar's, or its Connect window */
export const inPanel = location.pathname === '/panel' || location.pathname.startsWith('/panel/');

/** The sidebar, in the browser extension's frame: the extension's own page is around it */
export const inExtension = inPanel && window.parent !== window;

/**
 * A word to the extension around the sidebar (extension/src/panel.js): that Deadline's answered
 * here, or that the player wants another Deadline. They say nothing private, so they go to any
 * parent: the extension's address differs in every browser.
 */
const toExtension = (said: { ready: true } | { change: true }) => {
    if (inExtension) window.parent.postMessage({ type: 'deadline-extension', ...said }, '*');
};
/** Deadline's here: the extension keeps this address */
export const tellExtensionReady = () => toExtension({ ready: true });
/** The extension asks for another Deadline's address */
export const askForAddress = () => toExtension({ change: true });

const POPOUT_KEY = 'deadline-popout';

/**
 * This window is a popout. Opened with ?popout, which comes off the address at once (before the
 * router reads it), and stays one for as long as the window's open (sessionStorage is the window's).
 */
export const inPopout = (() => {
    const url = new URL(location.href);
    if (url.searchParams.has('popout')) {
        sessionStorage.setItem(POPOUT_KEY, '1');
        url.searchParams.delete('popout');
        history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    return sessionStorage.getItem(POPOUT_KEY) === '1';
})();

/** The record a path is: /gigs/abc/edit → /gigs/abc. Its tabs and sub-pages are the same record. */
const recordOf = (path: string) => path.split('/').slice(0, 3).join('/');

/** One of Deadline's pages in a popout: a window of its own for each record, the same one each time it's opened */
export function popOut(path: string) {
    const url = new URL(path, location.origin);
    url.searchParams.set('popout', '1');
    window.open(url.pathname + url.search + url.hash, `deadline${recordOf(url.pathname).replace(/\W+/g, '-')}`, 'popup,width=1000,height=850')?.focus();
}

/**
 * Links don't take the sidebar or a popout away from what it shows: another of Deadline's records
 * opens in a popout, another site in a tab. In a popout, a link within the record it shows (a tab,
 * a section) still goes there. A link that opens a tab of its own (target="_blank") is left to do
 * that. Caught before the router's links see the click.
 */
export function useLinksOut(on = true) {
    useEffect(() => {
        if (!on) return;
        const out = (e: MouseEvent) => {
            if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            const a = (e.target as Element | null)?.closest?.('a[href]');
            if (!(a instanceof HTMLAnchorElement) || a.hasAttribute('download') || a.target === '_blank') return;
            const url = new URL(a.href, location.href);
            const ours = url.origin === location.origin;
            if (ours && (url.pathname === '/panel' || url.pathname.startsWith('/panel/'))) return;
            if (ours && !inPanel && recordOf(url.pathname) === recordOf(location.pathname)) return;
            e.preventDefault();
            if (ours) popOut(url.pathname + url.search + url.hash);
            else window.open(url.href, '_blank', 'noopener');
        };
        document.addEventListener('click', out, true);
        return () => document.removeEventListener('click', out, true);
    }, [on]);
}
