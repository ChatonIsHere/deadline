import '@/styles/globals.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createRoutesFromElements, Navigate, Route, useLocation } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { Layout } from '@/components/layout';
import { RouteError } from '@/components/route-error';
import { Toaster } from '@/components/ui/sonner';
import { loadConfig } from '@/lib/api';
import { warmUp } from '@/lib/boot';
import { captureInstallPrompt } from '@/lib/install';
import { registerServiceWorker } from '@/lib/offline';
import { trackVisualViewport } from '@/lib/media';
import { UnsavedChangesGuard } from '@/lib/unsaved';
import { AllChatsPage } from '@/pages/all-chats';
import { Board } from '@/pages/board';
import { ChatPage } from '@/pages/chat';
import { Crew } from '@/pages/crew';
import { Crews, NewCrewPage } from '@/pages/crews';
import { Gig } from '@/pages/gig';
import { GigComplete } from '@/pages/gig-complete';
import { FixerEdit } from '@/pages/fixer-edit';
import { GigEdit } from '@/pages/gig-edit';
import { Login } from '@/pages/login';
import { LibraryPage } from '@/pages/library';
import { FixerPage } from '@/pages/fixer';
import { MePage } from '@/pages/me';
import { MessagesPage } from '@/pages/messages';
import { NewsArticlePage, NewsFront, NewsSite } from '@/pages/news';
import { NewsEdit } from '@/pages/news-edit';
import { AvailabilityPage } from '@/pages/availability';
import { DiscountsPage } from '@/pages/discounts';
import { DowntimeActivitiesPage } from '@/pages/downtime-activities';
import { SetupPage } from '@/pages/setup';
import { RunnerPage } from '@/pages/runner';
import { RunnerBankPage } from '@/pages/runner-bank';
import { RunnerDowntimePage } from '@/pages/runner-downtime';
import { CrewNetPage } from '@/pages/crew-net';
import { NetListPage, OwnNetPage, SharedNetPage } from '@/pages/net';
import { RunnerEdit } from '@/pages/runner-edit';
import { FixersPage, RunnersPage } from '@/pages/runners';
import { SettingsPage } from '@/pages/settings';

/** An old address that moved, keeping its query (like /availability?gig=...). */
function Moved({ to }: { to: string }) {
    const { search } = useLocation();
    return <Navigate to={`${to}${search}`} replace />;
}

const queryClient = new QueryClient({
    defaultOptions: {
        // Offline, queries still run: the service worker answers with what was saved (lib/api.ts).
        // Saves always run too, so offline they fail at once with a clear message instead of
        // hanging until the link is back.
        queries: { staleTime: 10_000, networkMode: 'offlineFirst' },
        mutations: { networkMode: 'always' },
    },
});

registerServiceWorker();
trackVisualViewport();
captureInstallPrompt();

// A data router, so a page with unsaved changes can ask before you leave it (lib/unsaved.tsx)
const router = createBrowserRouter(
    createRoutesFromElements(
        <Route element={<UnsavedChangesGuard />} errorElement={<RouteError />}>
            <Route path="/login" element={<Login />} />
            <Route element={<Layout />}>
                {/* Signed in, the root is the gig list */}
                <Route index element={<Navigate to="/gigs" replace />} />
                <Route path="gigs" element={<Board />} />
                <Route path="gigs/new" element={<GigEdit />} />
                <Route path="gigs/:id" element={<Gig />} />
                <Route path="gigs/:id/edit" element={<GigEdit />} />
                <Route path="gigs/:id/complete" element={<GigComplete />} />
                <Route path="runners" element={<RunnersPage />} />
                <Route path="runners/new" element={<RunnerEdit />} />
                <Route path="runners/:id" element={<RunnerPage />} />
                <Route path="runners/:id/edit" element={<RunnerEdit />} />
                <Route path="runners/:id/downtime" element={<RunnerDowntimePage />} />
                <Route path="runners/:id/bank" element={<RunnerBankPage />} />
                <Route path="fixers" element={<FixersPage />} />
                <Route path="fixers/new" element={<FixerEdit />} />
                <Route path="fixers/:id" element={<FixerPage />} />
                <Route path="fixers/:id/edit" element={<FixerEdit />} />
                <Route path="crews" element={<Crews />} />
                <Route path="crews/new" element={<NewCrewPage />} />
                <Route path="crews/:id" element={<Crew />} />
                <Route path="crews/:id/bank" element={<Crew />} />
                <Route path="crews/:id/membership" element={<Crew />} />
                <Route path="crews/:id/hq" element={<Crew />} />
                <Route path="crews/:id/hq/:tab" element={<Crew />} />
                <Route path="crews/:id/net/:netId" element={<CrewNetPage />} />
                <Route path="net" element={<NetListPage />} />
                <Route path="net/shared/:token" element={<SharedNetPage />} />
                <Route path="net/:netId" element={<OwnNetPage />} />
                {/* The rules text is big, so it loads when a reference page is opened */}
                <Route path="reference" lazy={async () => ({ Component: (await import('@/pages/reference')).ReferenceIndexPage })} />
                <Route path="reference/:page" lazy={async () => ({ Component: (await import('@/pages/reference')).ReferencePage })} />
                {/* Night City Today: a window of its own inside the board (see NewsSite) */}
                <Route path="news" element={<NewsSite />}>
                    <Route index element={<NewsFront />} />
                    <Route path=":id" element={<NewsArticlePage />} />
                </Route>
                <Route path="news/new" element={<NewsEdit />} />
                <Route path="news/:id/edit" element={<NewsEdit />} />
                <Route path="messages" element={<MessagesPage />}>
                    <Route path=":id" element={<ChatPage />} />
                </Route>
                {/* Admin: settings, the picture library, everyone's availability and every chat, as tabs */}
                <Route path="admin" element={<Navigate to="/admin/settings" replace />} />
                <Route path="admin/settings" element={<SettingsPage />} />
                <Route path="admin/library" element={<LibraryPage />} />
                <Route path="admin/availability" element={<AvailabilityPage />} />
                <Route path="admin/costs" element={<DiscountsPage />} />
                <Route path="admin/downtime" element={<DowntimeActivitiesPage />} />
                <Route path="admin/chats" element={<AllChatsPage />}>
                    <Route path=":id" element={<ChatPage back="/admin/chats" />} />
                </Route>
                <Route path="me" element={<MePage />} />
                <Route path="setup" element={<SetupPage />} />
                {/* Where these used to be */}
                <Route path="settings" element={<Moved to="/admin/settings" />} />
                <Route path="settings/library" element={<Moved to="/admin/library" />} />
                <Route path="library" element={<Moved to="/admin/library" />} />
                <Route path="availability" element={<Moved to="/admin/availability" />} />
                <Route path="settings/scheduling" element={<Moved to="/admin/settings" />} />
                <Route path="settings/roles" element={<Moved to="/admin/settings" />} />
                <Route path="settings/bot" element={<Moved to="/admin/settings" />} />
            </Route>
        </Route>,
    ),
);

// Where pictures live comes first: every picture link is built from it. The app draws behind
// the boot screen (index.html) while warmUp loads the channels' lists.
void loadConfig().then(() => {
    createRoot(document.getElementById('root')!).render(
        <StrictMode>
            <QueryClientProvider client={queryClient}>
                <RouterProvider router={router} />
                <Toaster />
            </QueryClientProvider>
        </StrictMode>,
    );
    void warmUp(queryClient);
});
