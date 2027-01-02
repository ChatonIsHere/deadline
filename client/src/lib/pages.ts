/**
 * The pages that load when first opened, each its own small file, so the app starts with less
 * to read (main.tsx). Once the board is up they're all fetched while the browser is idle, and
 * a card being pointed at fetches its page at once (lib/prefetch.ts).
 */
export const pages = {
    'all-chats': () => import('@/pages/all-chats'),
    'all-files': () => import('@/pages/all-files'),
    'compendium-entries': () => import('@/pages/compendium-entries'),
    'crew': () => import('@/pages/crew'),
    'crews': () => import('@/pages/crews'),
    'gig': () => import('@/pages/gig'),
    'gig-complete': () => import('@/pages/gig-complete'),
    'fixer-edit': () => import('@/pages/fixer-edit'),
    'gig-edit': () => import('@/pages/gig-edit'),
    'library': () => import('@/pages/library'),
    'fixer': () => import('@/pages/fixer'),
    'me': () => import('@/pages/me'),
    'nav': () => import('@/pages/nav'),
    'news': () => import('@/pages/news'),
    'panel': () => import('@/pages/panel'),
    'news-edit': () => import('@/pages/news-edit'),
    'availability': () => import('@/pages/availability'),
    'discounts': () => import('@/pages/discounts'),
    'bills': () => import('@/pages/bills'),
    'downtime-activities': () => import('@/pages/downtime-activities'),
    'property-templates': () => import('@/pages/property-templates'),
    'inventions': () => import('@/pages/inventions'),
    'projects': () => import('@/pages/projects'),
    'wills': () => import('@/pages/wills'),
    'rewards': () => import('@/pages/rewards'),
    'rumours': () => import('@/pages/rumours'),
    'setup': () => import('@/pages/setup'),
    'runner': () => import('@/pages/runner'),
    'runner-bank': () => import('@/pages/runner-bank'),
    'runner-files': () => import('@/pages/runner-files'),
    'runner-garage': () => import('@/pages/runner-garage'),
    'runner-inventory': () => import('@/pages/runner-inventory'),
    'runner-neuroport': () => import('@/pages/runner-neuroport'),
    'runner-bedroom': () => import('@/pages/runner-bedroom'),
    'runner-downtime': () => import('@/pages/runner-downtime'),
    'crew-net': () => import('@/pages/crew-net'),
    'net': () => import('@/pages/net'),
    'runner-edit': () => import('@/pages/runner-edit'),
    'runners': () => import('@/pages/runners'),
    'settings': () => import('@/pages/settings'),
} as const;
export type Pages = typeof pages;

/** Starts fetching a page's file, if it isn't already. */
export const preloadPage = (name: keyof Pages) => void pages[name]().catch(() => undefined);
