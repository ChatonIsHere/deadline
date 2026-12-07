import type { RunnerView } from '@shared/schemas';
import { isUuid } from '@shared/slug';
import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { api } from '@/lib/api';

const RUNNER_PATH = /^\/(runners|fixers)\/([^/]+)(\/.*)?$/;

/**
 * An old link (a runner's link before they confirmed a different handle, or a fixer's from their
 * alias) still finds them; once they're loaded, the address bar swaps to their handle's link,
 * keeping the rest of the path (/bank, /edit).
 */
export function CanonicalRunnerPath() {
    const { pathname, search, hash } = useLocation();
    const navigate = useNavigate();
    const [, kind, ref, rest] = RUNNER_PATH.exec(pathname) ?? [];
    const old = !!ref && !isUuid(ref) && ref !== 'new' && ref !== 'mine';
    // What the page loaded for this ref (useRunner's key): watched, never fetched from here
    const { data: runner } = useQuery({ queryKey: ['runners', ref], queryFn: () => api<RunnerView>(`/api/runners/${ref}`), enabled: false });
    const slug = old ? runner?.slug : undefined;
    useEffect(() => {
        if (slug && slug !== decodeURIComponent(ref)) void navigate(`/${kind}/${slug}${rest ?? ''}${search}${hash}`, { replace: true });
    }, [slug, ref, kind, rest, search, hash, navigate]);
    return null;
}
