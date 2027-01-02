import '@/styles/globals.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ComponentType, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createRoutesFromElements, Navigate, Route, useLocation } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Layout } from '@/components/layout';
import { preloadMarkdownEditor } from '@/components/markdown';
import { NotFound, RouteError } from '@/components/route-error';
import { Toaster } from '@/components/ui/sonner';
import { ApiError, loadConfig } from '@/lib/api';
import { pages, type Pages } from '@/lib/pages';
import { warmUp } from '@/lib/boot';
import { captureInstallPrompt } from '@/lib/install';
import { registerServiceWorker } from '@/lib/offline';
import { stopFocusZoom, trackVisualViewport } from '@/lib/media';
import { UnsavedChangesGuard } from '@/lib/unsaved';
import { Board } from '@/pages/board';
import { ChatPage } from '@/pages/chat';
import { Login } from '@/pages/login';
import { MessagesPage } from '@/pages/messages';
import { inPanel } from '@/lib/panel';
import { vehiclePath } from '@shared/vehicle-links';

// Pages load when first opened (lib/pages.ts), and are all fetched once the board is idle
const page =
    <K extends keyof Pages>(file: K, name: keyof Awaited<ReturnType<Pages[K]>> & string) =>
    async () => ({ Component: ((await pages[file]()) as unknown as Record<string, ComponentType>)[name] });
function preloadPages() {
    const idle = window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 2000));
    idle(() => {
        for (const load of Object.values(pages)) void load().catch(() => undefined);
        void preloadMarkdownEditor().catch(() => undefined);
    });
}

/** An old address that moved, keeping its query (like /availability?gig=...). */
function Moved({ to }: { to: string }) {
    const { search } = useLocation();
    return <Navigate to={`${to}${search}`} replace />;
}

/** /garage and /vehicles both work for runners and crews: this goes to the one it is */
function VehiclesMoved() {
    const { pathname, search, hash } = useLocation();
    return <Navigate to={`${vehiclePath(pathname.replace(/\/+$/, ''))}${search}${hash}`} replace />;
}

const queryClient = new QueryClient({
    defaultOptions: {
        // Offline, queries still run: the service worker answers with what was saved (lib/api.ts).
        // Saves always run too, so offline they fail at once with a clear message instead of
        // hanging until the link is back. The socket says when anything changes (lib/live.ts) and
        // a reconnect catches up, so data stays fresh for minutes, and coming back to the tab
        // doesn't fetch everything again. Told no (no such gig, not yours to see), it doesn't ask
        // again: the page says so at once instead of loading for seven seconds first.
        queries: { staleTime: 5 * 60_000, refetchOnWindowFocus: false, networkMode: 'offlineFirst', retry: (failed, error) => failed < 3 && !(error instanceof ApiError && error.status < 500) },
        mutations: { networkMode: 'always' },
    },
});

registerServiceWorker();
trackVisualViewport();
stopFocusZoom();
captureInstallPrompt();

// A data router, so a page with unsaved changes can ask before you leave it (lib/unsaved.tsx)
const router = createBrowserRouter(
    createRoutesFromElements(
        <Route element={<UnsavedChangesGuard />} errorElement={<RouteError />}>
            <Route path="/login" element={<Login />} />
            {/* The sidebar, in a browser extension's frame, and its Connect window: no board around them */}
            <Route path="/panel" lazy={page('panel', 'PanelPage')} />
            <Route path="/panel/connect" lazy={page('panel', 'PanelConnectPage')} />
            <Route element={<Layout />}>
                {/* Signed in, the root is the gig list */}
                <Route index element={<Navigate to="/gigs" replace />} />
                <Route path="nav" lazy={page('nav', 'NavPage')} />
                <Route path="gigs" element={<Board />} />
                <Route path="gigs/new" lazy={page('gig-edit', 'GigEdit')} />
                <Route path="gigs/:id" lazy={page('gig', 'Gig')} />
                <Route path="gigs/:id/edit" lazy={page('gig-edit', 'GigEdit')} />
                <Route path="gigs/:id/complete" lazy={page('gig-complete', 'GigComplete')} />
                <Route path="runners" lazy={page('runners', 'RunnersPage')} />
                <Route path="runners/new" lazy={page('runner-edit', 'RunnerEdit')} />
                <Route path="runners/:id" lazy={page('runner', 'RunnerPage')} />
                <Route path="runners/:id/edit" lazy={page('runner-edit', 'RunnerEdit')} />
                <Route path="runners/:id/downtime" lazy={page('runner-downtime', 'RunnerDowntimePage')} />
                <Route path="runners/:id/bank" lazy={page('runner-bank', 'RunnerBankPage')} />
                <Route path="runners/:id/inventory" lazy={page('runner-inventory', 'RunnerInventoryPage')} />
                <Route path="runners/:id/neuroport" lazy={page('runner-neuroport', 'RunnerNeuroportPage')} />
                <Route path="runners/:id/bedroom" lazy={page('runner-bedroom', 'RunnerBedroomPage')} />
                <Route path="runners/:id/vehicles" lazy={page('runner-garage', 'RunnerGaragePage')} />
                <Route path="runners/:id/vehicle" element={<VehiclesMoved />} />
                <Route path="runners/:id/garage" element={<VehiclesMoved />} />
                <Route path="runners/:id/files" lazy={page('runner-files', 'RunnerFilesPage')} />
                <Route path="runners/:id/projects" lazy={page('projects', 'RunnerProjectsPage')} />
                <Route path="projects/:id" lazy={page('projects', 'ProjectPage')} />
                <Route path="runners/:id/inventions" lazy={page('inventions', 'OldInventionsPage')} />
                <Route path="runners/:id/inventions/new" lazy={page('inventions', 'NewInventionPage')} />
                <Route path="inventions/:id" lazy={page('inventions', 'InventionPage')} />
                <Route path="fixers" lazy={page('runners', 'FixersPage')} />
                <Route path="fixers/new" lazy={page('fixer-edit', 'FixerEdit')} />
                <Route path="fixers/:id" lazy={page('fixer', 'FixerPage')} />
                <Route path="fixers/:id/edit" lazy={page('fixer-edit', 'FixerEdit')} />
                <Route path="crews" lazy={page('crews', 'Crews')} />
                <Route path="crews/new" lazy={page('crews', 'NewCrewPage')} />
                <Route path="crews/:id" lazy={page('crew', 'Crew')} />
                <Route path="crews/:id/vehicles" element={<VehiclesMoved />} />
                <Route path="crews/:id/vehicle" element={<VehiclesMoved />} />
                <Route path="crews/:id/:tab" lazy={page('crew', 'Crew')} />
                <Route path="crews/:id/hq/:tab" lazy={page('crew', 'OldCrewTab')} />
                <Route path="crews/:id/net/:netId" lazy={page('crew-net', 'CrewNetPage')} />
                <Route path="net" lazy={page('net', 'NetListPage')} />
                <Route path="net/shared/:token" lazy={page('net', 'SharedNetPage')} />
                <Route path="net/:netId" lazy={page('net', 'OwnNetPage')} />
                {/* The rules text is big, so it loads when a reference page is opened */}
                <Route path="reference" lazy={async () => ({ Component: (await import('@/pages/reference')).ReferenceIndexPage })} />
                <Route path="reference/:page" lazy={async () => ({ Component: (await import('@/pages/reference')).ReferencePage })} />
                <Route path="compendium" lazy={async () => ({ Component: (await import('@/pages/compendium')).CompendiumIndexPage })} />
                <Route path="compendium/entries" lazy={page('compendium-entries', 'YourEntriesPage')} />
                <Route path="compendium/entries/:id" lazy={page('compendium-entries', 'EntryFormPage')} />
                {/* One route for the table and its open entry, so opening one keeps the table (and its scroll) as it is */}
                <Route path="compendium/:kind/:id?" lazy={async () => ({ Component: (await import('@/pages/compendium')).CompendiumKindPage })} />
                {/* Night City Today: a window of its own inside the board (see NewsSite) */}
                <Route path="news" lazy={page('news', 'NewsSite')}>
                    <Route index lazy={page('news', 'NewsFront')} />
                    <Route path=":id" lazy={page('news', 'NewsArticlePage')} />
                </Route>
                <Route path="news/new" lazy={page('news-edit', 'NewsEdit')} />
                <Route path="news/:id/edit" lazy={page('news-edit', 'NewsEdit')} />
                <Route path="messages" element={<MessagesPage />}>
                    <Route path="*" element={<ChatPage />} />
                </Route>
                {/* Admin: settings, the picture library, everyone's availability and every chat, as tabs */}
                <Route path="admin" element={<Navigate to="/admin/settings" replace />} />
                <Route path="admin/settings" lazy={page('settings', 'SettingsPage')} />
                <Route path="admin/library" lazy={page('library', 'LibraryPage')} />
                <Route path="admin/availability" lazy={page('availability', 'AvailabilityPage')} />
                <Route path="admin/costs" lazy={page('discounts', 'DiscountsPage')} />
                <Route path="admin/bills" lazy={page('bills', 'BillsPage')} />
                <Route path="admin/properties" lazy={page('property-templates', 'PropertyTemplatesPage')} />
                <Route path="admin/downtime" lazy={page('downtime-activities', 'DowntimeActivitiesPage')} />
                <Route path="admin/compendium" lazy={page('compendium-entries', 'WaitingEntriesPage')} />
                <Route path="admin/inventions" lazy={page('inventions', 'WaitingInventionsPage')} />
                <Route path="admin/wills" lazy={page('wills', 'WillsPage')} />
                <Route path="admin/rewards" lazy={page('rewards', 'RewardsPage')} />
                <Route path="admin/rumours" lazy={page('rumours', 'RumoursPage')} />
                <Route path="admin/files" lazy={page('all-files', 'AllFilesPage')} />
                <Route path="admin/chats" lazy={page('all-chats', 'AllChatsPage')}>
                    <Route path=":id" element={<ChatPage back="/admin/chats" />} />
                </Route>
                <Route path="me" lazy={page('me', 'MePage')} />
                <Route path="setup" lazy={page('setup', 'SetupPage')} />
                {/* Where these used to be */}
                <Route path="settings" element={<Moved to="/admin/settings" />} />
                <Route path="settings/library" element={<Moved to="/admin/library" />} />
                <Route path="library" element={<Moved to="/admin/library" />} />
                <Route path="availability" element={<Moved to="/admin/availability" />} />
                <Route path="settings/scheduling" element={<Moved to="/admin/settings" />} />
                <Route path="settings/roles" element={<Moved to="/admin/settings" />} />
                <Route path="settings/bot" element={<Moved to="/admin/settings" />} />
                <Route path="*" element={<NotFound />} />
            </Route>
        </Route>,
    ),
);

// Who's signed in and the channels' lists start loading at once, behind the boot screen
// (index.html). Where pictures live comes before the first draw: every picture link is built
// from it (it's in the page, so that's no wait, except in dev).
/** The sidebar only wants its own page: none of the board's loading ahead */
if (!inPanel) void warmUp(queryClient);
void loadConfig().then(() => {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <QueryClientProvider client={queryClient}>
                <RouterProvider router={router} />
                <Toaster />
            </QueryClientProvider>
        </StrictMode>,
    );
    if (!inPanel) preloadPages();
});
