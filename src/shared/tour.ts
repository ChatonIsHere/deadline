/**
 * Parts added to the walkthrough since it began, oldest first. Someone who finished it before a
 * part went out picks it up again at that part, once (see PrefsService.tour). `at`: when the part
 * went out. `from`: its first step's id (client/src/components/tour/steps.tsx).
 */
export const TOUR_PARTS: { at: string; from: string }[] = [
    { at: '2026-12-07T18:45:00Z', from: 'lifestyle-downtime' },
    { at: '2026-12-07T19:01:00Z', from: 'gigs' },
];

/** The first part someone hasn't had: the earliest to go out after they finished. */
export const tourPartAfter = (doneAt: Date) => TOUR_PARTS.find((p) => new Date(p.at) > doneAt) ?? null;
