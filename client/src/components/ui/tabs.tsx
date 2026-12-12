import { Tabs as T } from 'radix-ui';
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useScrollFade } from '@/lib/media';
import { cn } from '@/lib/utils';

export const Tabs = T.Root;
export const TabsContent = T.Content;

export function TabsList({ className, ...props }: ComponentProps<typeof T.List>) {
    const bar = useRef<HTMLDivElement>(null);
    useScrollFade(bar);
    return <T.List ref={bar} className={cn('scroll-fade mb-5 flex gap-1 overflow-x-auto overflow-y-hidden shadow-[inset_0_-2px_0_var(--color-border)] [scrollbar-width:none]', className)} {...props} />;
}

/** The focus outline sits inside the tab, because the list scrolls and would clip it to a stray line. */
export function TabsTrigger({ className, ...props }: ComponentProps<typeof T.Trigger>) {
    return (
        <T.Trigger
            className={cn(
                'shrink-0 cursor-pointer border-b-3 whitespace-nowrap border-transparent px-3 py-2 transition-colors duration-150 font-display text-sm tracking-wider text-muted-foreground uppercase hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-primary focus-visible:-outline-offset-2',
                className,
            )}
            {...props}
        />
    );
}

/**
 * Tab panels on top of each other, so the tallest sets the height and switching tabs moves
 * nothing under them. Each panel inside is a SteadyTabsContent.
 */
export function SteadyPanels({ className, ...props }: ComponentProps<'div'>) {
    // One column no wider than the space it has: a wide panel mustn't push every panel out of its card
    return <div className={cn('grid grid-cols-[minmax(0,1fr)] *:col-start-1 *:row-start-1 *:min-w-0', className)} {...props} />;
}

/** A tab panel that keeps its room, unseen, while another tab is open: inside SteadyPanels. What's typed in it stays too. */
export function SteadyTabsContent({ className, ...props }: Omit<ComponentProps<typeof T.Content>, 'forceMount'>) {
    return <T.Content forceMount className={cn('data-[state=inactive]:invisible', className)} {...props} />;
}

/** The tab each page had open, so going to a card and back returns to it. */
const openTabs = new Map<string, string>();

export interface PageTab {
    key: string;
    label: string;
    count: number;
    content: ReactNode;
}

/**
 * A page's tabs. Empty tabs are hidden, and with only one left there's no tab bar, just its
 * content. With none, `empty` shows. If the open tab empties (say, a live update), the first
 * one left opens. ?tab=<key> in the address opens that one (the command palette's links to tabs).
 */
export function PageTabs({ tabs, empty }: { tabs: PageTab[]; empty: ReactNode }) {
    const shown = tabs.filter((t) => t.count > 0);
    const { pathname } = useLocation();
    const [params] = useSearchParams();
    const asked = params.get('tab');
    const [picked, setPicked] = useState(asked ?? openTabs.get(pathname) ?? shown[0]?.key ?? '');
    const pick = (key: string) => {
        openTabs.set(pathname, key);
        setPicked(key);
    };
    // Asked for again while the page is open (the palette from the same page)
    useEffect(() => {
        if (asked) {
            openTabs.set(pathname, asked);
            setPicked(asked);
        }
    }, [asked, pathname]);
    if (!shown.length) return <>{empty}</>;
    if (shown.length === 1) return <>{shown[0].content}</>;
    const value = shown.some((t) => t.key === picked) ? picked : shown[0].key;
    return (
        <Tabs value={value} onValueChange={pick} className="xl:flex xl:flex-1 xl:flex-col">
            <TabsList>
                {shown.map((t) => (
                    <TabsTrigger key={t.key} value={t.key}>
                        {t.label} <span className="text-xs opacity-80">{t.count}</span>
                    </TabsTrigger>
                ))}
            </TabsList>
            {shown.map((t) => (
                <TabsContent key={t.key} value={t.key} className="xl:data-[state=active]:flex xl:data-[state=active]:flex-1 xl:data-[state=active]:flex-col">
                    {t.content}
                </TabsContent>
            ))}
        </Tabs>
    );
}
