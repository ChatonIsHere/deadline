import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useScrollFade } from '@/lib/media';
import { cn } from '@/lib/utils';

export interface PageNavItem {
    to: string;
    label: string;
    /** Beside the label, smaller: what's there ("1,200eb", "3") */
    extra?: ReactNode;
    /** Blue count: what's waiting on you there, one line each */
    waiting?: string[];
    /** Whether it's the open tab. Left out, it's open when the address is exactly `to`. */
    active?: boolean;
    /** Called when the tab is pointed at or focused, to start loading what it opens before the click. */
    prefetch?: () => void;
}

const tabClass = (active: boolean) =>
    cn('relative flex shrink-0 items-baseline gap-1.5 border-b-3 px-3 py-2 font-display text-sm tracking-wider uppercase hover:text-foreground', active ? 'border-primary text-primary' : 'border-transparent text-muted-foreground');

/**
 * A page's tabs as links, the first thing on the page, pinned to the top as it scrolls (a
 * runner's pages, a crew's). It has to be a child of the page itself, not of a smaller box, or it
 * only stays pinned while that box is on screen.
 */
export function PageNav({ label, items, className, tour }: { label: string; items: PageNavItem[]; className?: string; /** Marks it for the walkthrough */ tour?: string }) {
    const bar = useRef<HTMLDivElement>(null);
    useScrollFade(bar);
    const brought = useRef('');
    const { pathname } = useLocation();
    // With more tabs than fit, the open one could be off the end: bring it in, again if the tabs grow
    // (a balance loading), then leave the bar where it's scrolled. Only the bar moves, never the page.
    useLayoutEffect(() => {
        const now = `${pathname} ${bar.current?.scrollWidth}`;
        if (brought.current === now) return;
        brought.current = now;
        const tab = bar.current?.querySelector<HTMLElement>('[aria-current="page"]');
        if (!bar.current || !tab) return;
        const [b, t] = [bar.current.getBoundingClientRect(), tab.getBoundingClientRect()];
        if (t.right > b.right) bar.current.scrollLeft += t.right - b.right + 24;
        else if (t.left < b.left) bar.current.scrollLeft -= b.left - t.left + 24;
    });
    return (
        // Bottom line as an inset shadow so the tabs sit on it without hanging over (which made a scrollbar).
        // As wide as the page, like other pages' tab bars, over a solid background so what scrolls under it doesn't show through.
        // What scrolls is inside it, so the fade at its edges shows that background and not the page.
        <nav aria-label={label} data-tour={tour} className={cn('sticky top-0 z-20 bg-background shadow-[inset_0_-2px_0_var(--color-border)]', className)}>
            <div ref={bar} className="scroll-fade flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
            {items.map((t) => {
                const inner = (
                    <>
                        {t.label}
                        {t.extra !== undefined && t.extra !== null && <span className="text-xs tracking-normal normal-case opacity-80">{t.extra}</span>}
                        {/* Blue: something there is waiting on you */}
                        {!!t.waiting?.length && (
                            <span className="cut grid h-4 min-w-4 self-center place-items-center bg-accent px-1 font-display text-2xs leading-none tracking-normal text-accent-foreground [--cut:3px]" title={t.waiting.join('\n')}>
                                {t.waiting.length}
                                <span className="sr-only"> waiting on you</span>
                            </span>
                        )}
                    </>
                );
                return t.active === undefined ? (
                    <NavLink key={t.to} to={t.to} end className={({ isActive }) => tabClass(isActive)} onPointerEnter={t.prefetch} onFocus={t.prefetch}>
                        {inner}
                    </NavLink>
                ) : (
                    <Link key={t.to} to={t.to} aria-current={t.active ? 'page' : undefined} className={tabClass(t.active)} onPointerEnter={t.prefetch} onFocus={t.prefetch}>
                        {inner}
                    </Link>
                );
            })}
            </div>
        </nav>
    );
}

/** Under the tabs, on every page but the main one: who or what it is (back to the main page), what this page is, and anything on the right. */
export function PageHeader({ to, picture, label, mark, name, handle, aside }: { to: string; picture: ReactNode; label: string; mark?: ReactNode; name: string; /** A runner's: @handle under the name */ handle?: string; aside?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-end justify-between gap-4">
            <Link to={to} className="group flex w-fit items-center gap-3">
                {picture}
                <div>
                    <p className="flex items-center gap-1.5 text-xs tracking-widest text-muted-foreground">
                        // {label}
                        {mark}
                    </p>
                    <h1 className="text-2xl text-primary group-hover:underline">{name}</h1>
                    {handle && <p className="text-xs text-muted-foreground">@{handle}</p>}
                </div>
            </Link>
            {aside}
        </div>
    );
}

/**
 * A page with tabs: the tabs pinned to the top, and the page under them. Desktop: the page fills
 * the height so the tabs start at the top, and what's under them sits in the middle of the rest
 * (taller pages start under the tabs). Without `nav`, just the page.
 */
export function PageFrame({ nav, gap = 'gap-5', children }: { nav: ReactNode; gap?: 'gap-5' | 'gap-6'; children: ReactNode }) {
    // No tabs: the page as it is, centred by the layout like any other
    if (!nav) return <div className={cn('flex flex-col', gap)}>{children}</div>;
    return (
        <div className={cn('flex flex-col xl:flex-1', gap)}>
            {nav}
            <div className={cn('flex flex-col xl:my-auto', gap)}>{children}</div>
        </div>
    );
}
