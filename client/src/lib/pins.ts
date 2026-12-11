import { DEFAULT_PINS, type Pin, type Prefs } from '@shared/schemas';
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

/** Opens the command palette from anywhere (the layout listens) */
export const openPalette = () => window.dispatchEvent(new Event('deadline:palette'));
