import { DEFAULT_PINS, type Pin, type Prefs } from '@shared/schemas';
import type { Entry } from '@shared/compendium';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, usePrefs } from '@/lib/api';

export type { Pin };

/** What's pinned to the Navigation page, in order. The defaults until the prefs are in. */
export function usePins(): Pin[] {
    return usePrefs().data?.pins ?? DEFAULT_PINS;
}

/**
 * Saving the pins: the whole list, shown at once and put back if the save fails. `pin` and
 * `unpin` add one at the end or take one out; `save` sets the list (a new order, the defaults).
 */
export function useSetPins() {
    const queryClient = useQueryClient();
    const current = usePins();
    const mutation = useMutation({
        mutationFn: ({ pins }: { pins: Pin[]; message: string }) => api<Prefs>('/api/prefs', 'PUT', { pins }),
        onMutate: async ({ pins }) => {
            await queryClient.cancelQueries({ queryKey: ['prefs'] });
            const before = queryClient.getQueryData<Prefs>(['prefs']);
            if (before) queryClient.setQueryData<Prefs>(['prefs'], { ...before, pins });
            return { before };
        },
        onSuccess: (prefs, { message }) => {
            queryClient.setQueryData(['prefs'], prefs);
            toast.success(message);
        },
        onError: (err, _vars, context) => {
            if (context?.before) queryClient.setQueryData(['prefs'], context.before);
            toast.error(err.message);
        },
    });
    const isPinned = (to: string) => current.some((p) => p.to === to);
    return {
        isPinned,
        save: (pins: Pin[], message = 'navigation saved.') => mutation.mutate({ pins, message }),
        toggle: (pin: Pin) =>
            isPinned(pin.to)
                ? mutation.mutate({ pins: current.filter((p) => p.to !== pin.to), message: `unpinned ${pin.label}.` })
                : mutation.mutate({ pins: [...current, pin], message: `pinned ${pin.label}.` }),
    };
}

/**
 * What's pinned in the compendium ("kind/id"), and pinning or unpinning an entry. Shown at once;
 * saves go one at a time, so the last click is what's kept. Undefined until the prefs are in: the
 * whole list is saved each time, so changing it before then would lose the rest.
 */
export function useCompendiumPins() {
    const queryClient = useQueryClient();
    const pins = usePrefs().data?.compendiumPins;
    const { mutate } = useMutation({
        mutationKey: ['compendium-pins'],
        scope: { id: 'compendium-pins' },
        mutationFn: (compendiumPins: string[]) => api<Prefs>('/api/prefs', 'PUT', { compendiumPins }),
        onError: (err) => toast.error(err.message),
        // The last save's answer (or, if one failed, what was really kept)
        onSettled: () => {
            if (queryClient.isMutating({ mutationKey: ['compendium-pins'] }) === 1) void queryClient.invalidateQueries({ queryKey: ['prefs'] });
        },
    });
    const pinOf = (e: Entry) => `${e.kind}/${e.id}`;
    return {
        ready: !!pins,
        isPinned: (e: Entry) => !!pins?.includes(pinOf(e)),
        toggle: async (e: Entry) => {
            // A fetch under way would put the old list back over this one
            await queryClient.cancelQueries({ queryKey: ['prefs'] });
            // From the cache, not the last render: two quick clicks both count
            const prefs = queryClient.getQueryData<Prefs>(['prefs']);
            if (!prefs?.compendiumPins) return;
            const pin = pinOf(e);
            const compendiumPins = prefs.compendiumPins.includes(pin) ? prefs.compendiumPins.filter((p) => p !== pin) : [...prefs.compendiumPins, pin];
            queryClient.setQueryData<Prefs>(['prefs'], { ...prefs, compendiumPins });
            mutate(compendiumPins);
        },
    };
}

/** Opens the command palette from anywhere (the layout listens) */
export const openPalette = () => window.dispatchEvent(new Event('deadline:palette'));
