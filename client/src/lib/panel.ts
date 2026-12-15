// The sidebar: Deadline in a browser extension's frame (pages/panel.tsx), and its Connect window.

/** This page is the sidebar's, or its Connect window */
export const inPanel = location.pathname === '/panel' || location.pathname.startsWith('/panel/');

/** Deadline's own pages, opened from the sidebar: in a window of their own, the same one each time, so the tab beside it stays put */
export function popOut(path: string) {
    window.open(path, 'deadline-popout', 'popup,width=1100,height=850')?.focus();
}
