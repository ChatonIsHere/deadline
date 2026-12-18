import { useQuery } from '@tanstack/react-query';
import type { EntryData, EntryField } from '@shared/compendium/homebrew';
import { type InventionsList, type InventionStatus, type InventionView, type InventsAs, playersTurn } from '@shared/inventions';
import { api } from '@/lib/api';

// Inventions: the list (their own runners', or everyone's for admins), one with its history, and
// what a runner can invent as. All under 'inventions', which refreshes live.

export const useInventions = (enabled = true) =>
    useQuery({
        queryKey: ['inventions'],
        queryFn: () => api<InventionsList>('/api/inventions'),
        enabled,
        staleTime: 60_000,
    });
export const useInvention = (id: string | undefined) =>
    useQuery({
        queryKey: ['inventions', id],
        queryFn: () => api<InventionView>(`/api/inventions/${id}`),
        enabled: !!id,
    });
export const useCanInvent = (runnerId: string | undefined) =>
    useQuery({
        queryKey: ['inventions', 'can', runnerId],
        queryFn: () => api<InventsAs>(`/api/inventions/runners/${runnerId}/can`),
        enabled: !!runnerId,
    });

export const inventionUrl = (id: string) => `/inventions/${id}`;

/** A form's values: everything as text, but for tick boxes */
export type Values = Record<string, string | boolean>;

/** What an entry says, as a form has it */
export const toValues = (fields: EntryField[], data: EntryData): Values =>
    Object.fromEntries(
        fields.map((f) => {
            const v = data[f.key];
            return [f.key, f.type === 'yes' ? v === true : Array.isArray(v) ? v.join(', ') : v == null ? '' : String(v)];
        }),
    );

/** Its status in a word or two, and the badge's colour. Cyan is waiting on whoever's looking. */
export function statusOf(
    status: InventionStatus,
    admin: boolean,
    /** Known without its blueprint: a commission bought as it is */
    blueprint = true,
): {
    label: string;
    variant: 'accent' | 'muted' | 'success' | 'destructive' | 'default';
} {
    switch (status) {
        case 'sent':
            return admin ? { label: 'Waiting', variant: 'accent' } : { label: 'With the admins', variant: 'muted' };
        case 'returned':
            return {
                label: 'Changes asked for',
                variant: admin ? 'muted' : 'accent',
            };
        case 'priced':
            return { label: 'Priced', variant: admin ? 'muted' : 'accent' };
        case 'accepted':
            return { label: 'Inventing', variant: 'default' };
        case 'known':
            if (!blueprint) return { label: 'Bought', variant: 'success' };
            return { label: 'Known', variant: 'success' };
        case 'declined':
            return { label: 'Turned down', variant: 'destructive' };
        case 'withdrawn':
            return { label: 'Withdrawn', variant: 'muted' };
    }
}

/** Its player's turn: what the runner tab counts */
export const waitingOnPlayer = (i: InventionView) => playersTurn(i.status);
