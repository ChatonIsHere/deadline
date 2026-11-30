import { useEffect } from 'react';
import { useRouteError } from 'react-router';
import { Say } from '@/components/common';
import { reloadKeepingDrafts } from '@/lib/unsaved';

const RELOADED_AT = 'chunk-reloaded-at';

/** What browsers say when a lazily loaded part of the app isn't there any more. */
const isMissingChunk = (error: unknown) => error instanceof Error && /dynamically imported module|importing a module script failed|error loading dynamically imported module/i.test(error.message);

/**
 * When a page fails to load. Usually a tab from before a deploy asking for a part of the old build
 * that's gone (the quick reference loads that way): reload once for the new one.
 */
export function RouteError() {
    const error = useRouteError();
    const missing = isMissingChunk(error);
    // Once: if the new build is broken too, say so rather than reloading for ever
    const retry = missing && Date.now() - Number(sessionStorage.getItem(RELOADED_AT) ?? 0) > 10_000;

    useEffect(() => {
        if (!retry) return;
        sessionStorage.setItem(RELOADED_AT, String(Date.now()));
        reloadKeepingDrafts();
    }, [retry]);

    if (retry) return <Say className="p-8 text-center">// DEADLINE: loading the new build...</Say>;
    return <Say className="p-8 text-center">// DEADLINE: this page failed to load. reload to try again.</Say>;
}
