import { useQuery } from '@tanstack/react-query';
import { complete, dtRoom, funded, type ProjectsList, type ProjectView, rollDue } from '@shared/projects';
import { api } from '@/lib/api';

// Runners' projects: the list (their own, and ones they're asked to help with; everyone's for
// admins) and one with its history. All under 'projects', which refreshes live.

export const useProjects = (enabled = true) => useQuery({ queryKey: ['projects'], queryFn: () => api<ProjectsList>('/api/projects'), enabled, staleTime: 60_000 });
export const useProject = (id: string | undefined) => useQuery({ queryKey: ['projects', id], queryFn: () => api<ProjectView>(`/api/projects/${id}`), enabled: !!id });

export const projectUrl = (id: string) => `/projects/${id}`;

/** What a change to a project can change: it, the invention it's from, the runner's DT and the bank */
export const PROJECT_SAVED = { invalidate: [['projects'], ['inventions'], ['runners'], ['bank']] };

/** What it's waiting for */
export type Next = 'roll' | 'finish' | 'dt' | 'money' | 'closed';
export function nextOf(p: ProjectView): Next {
    if (p.status !== 'open') return 'closed';
    if (rollDue(p)) return 'roll';
    if (complete(p)) return 'finish';
    return funded(p) && dtRoom(p) > 0 ? 'dt' : 'money';
}
const ORDER: Next[] = ['roll', 'finish', 'dt', 'money', 'closed'];
/** Rolls first, then those ready for DT, then those waiting for money; the longest going first in each */
export const byNext = (a: ProjectView, b: ProjectView) => ORDER.indexOf(nextOf(a)) - ORDER.indexOf(nextOf(b)) || a.createdAt - b.createdAt;

/** Cyan is waiting on its runner */
export function badgeOf(p: ProjectView): { label: string; variant: 'default' | 'accent' | 'success' | 'muted' } {
    if (p.status === 'done') return { label: 'Finished', variant: 'success' };
    if (p.status === 'dropped') return { label: 'Dropped', variant: 'muted' };
    return { roll: { label: 'Roll due', variant: 'accent' as const }, finish: { label: 'All in', variant: 'accent' as const }, dt: { label: 'Ready for DT', variant: 'default' as const }, money: { label: 'Needs money', variant: 'muted' as const }, closed: { label: '', variant: 'muted' as const } }[nextOf(p)];
}
