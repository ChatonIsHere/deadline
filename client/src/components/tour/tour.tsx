import type { RunnerCard, TourState } from '@shared/schemas';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { api, useMe, useMyRunners, useRunner, useRunnerBank } from '@/lib/api';
import { cn } from '@/lib/utils';
import { STEPS, type TourContext, type TourStep } from './steps';

/** Starts the walkthrough again from the top (the Me page, the command palette). */
export const takeTour = () => window.dispatchEvent(new Event('deadline:tour'));

/** Where a step's highlight is, on screen. */
interface Hole {
    top: number;
    left: number;
    width: number;
    height: number;
}

const PAD = 8;
const GAP = 12;
const CARD_WIDTH = 340;

/** The first element marked for a step that's on screen (a sidebar on desktop, a bar on phones), never a hidden copy (one measured for layout) */
function findAnchor(id: string): HTMLElement | null {
    for (const el of document.querySelectorAll<HTMLElement>(`[data-tour="${id}"]`)) if (el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden') return el;
    return null;
}

const holeOf = (el: HTMLElement): Hole => {
    const r = el.getBoundingClientRect();
    return { top: Math.round(r.top - PAD), left: Math.round(r.left - PAD), width: Math.round(r.width + PAD * 2), height: Math.round(r.height + PAD * 2) };
};
const sameHole = (a: Hole | null, b: Hole | null) => (!a || !b ? a === b : a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

/**
 * The walkthrough: a highlight over the real page and a card beside it, step by step (see
 * steps.tsx). Everyone gets it once, after first-time setup (and their handles, if asked): where
 * they are is kept on the server, so it carries on across devices and reloads. During setup only
 * the runner form's steps show, as they make their first runner. Nothing is changed for them:
 * steps that have them do something leave just the highlighted part of the page to use.
 */
export function Tour() {
    const me = useMe().data;
    const { pathname, search } = useLocation();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const runners = useMyRunners().data;
    const { data: state } = useQuery({ queryKey: ['tour'], queryFn: () => api<TourState>('/api/tour'), enabled: !!me && !me.needsSetup, staleTime: Infinity });
    const { data: unsetHandles } = useQuery({ queryKey: ['runners', 'handles', 'unset'], queryFn: () => api<{ id: string }[]>('/api/runners/handles/unset'), enabled: !!me, staleTime: 60_000 });
    /** The step showing, by index into STEPS; null when the tour isn't running */
    const [at, setAt] = useState<number | null>(null);
    /** Runners they had when a "make a runner" step began, to tell when the new one's saved */
    const [had, setHad] = useState<string[] | null>(null);
    /** The runner the tour shows them: the one they just made, or their first */
    const [made, setMade] = useState<RunnerCard | null>(null);
    /** The steps it'll show, as it starts: the count stays put when making a runner skips the form's steps on a Back */
    const [plan, setPlan] = useState<string[]>([]);
    const started = useRef(false);

    const setup = !!me?.needsSetup;
    const runner = made ?? runners?.[0] ?? null;
    // What's on for that runner (humanity, IP, banking), while the tour runs: the same queries as their pages, so turning one on shows here
    const looking = !setup && at !== null && !!runner;
    const { data: view } = useRunner(looking ? runner!.slug : undefined);
    const { data: bank } = useRunnerBank(runner?.id, looking);
    const ctx: TourContext = { me: me!, runners: runners ?? [], runner, setup, view: view ?? null, bank: bank ?? null };

    /** Saves where they are; done when they finish or skip */
    const save = (body: { step?: string | null; done?: boolean }) => {
        if (setup) return;
        void api<TourState>('/api/tour', 'PUT', body).then((s) => queryClient.setQueryData(['tour'], s));
    };

    /** The next step from `from` (a direction) that applies to them now, or null at the end */
    const next = (from: number, dir: 1 | -1): number | null => {
        for (let i = from + dir; i >= 0 && i < STEPS.length; i += dir) {
            const s = STEPS[i];
            if (setup && !s.setup) continue;
            if (!s.skip?.(ctx)) return i;
        }
        return null;
    };

    /** The steps it'll show, in order: counting the runner's pages as if the one they're about to make is made */
    const planNow = () => {
        const counting: TourContext = { ...ctx, runner: ctx.runner ?? ({ id: '', slug: '', handle: '' } as RunnerCard) };
        return STEPS.filter((s) => (setup ? s.setup : true) && !s.skip?.(counting)).map((s) => s.id);
    };

    const go = (i: number | null) => {
        if (i === null) return finish();
        setAt(i);
        save({ step: STEPS[i].id });
    };
    const finish = () => {
        setAt(null);
        setHad(null);
        save({ done: true });
    };

    // Setup's tips were their own start: the walkthrough proper gets its own once setup's done
    const wasSetup = useRef(setup);
    useEffect(() => {
        if (wasSetup.current && !setup) {
            started.current = false;
            setAt(null);
        }
        wasSetup.current = setup;
    }, [setup]);

    // Starts once: on their first visit after setup, or carries on where they were. During
    // setup, the runner form's steps, while they make their first runner.
    useEffect(() => {
        if (started.current || !me || !runners || unsetHandles === undefined || unsetHandles.length) return;
        if (setup) {
            if (pathname !== '/runners/new' || runners.length) return;
            started.current = true;
            setPlan(planNow());
            setAt(next(-1, 1));
            return;
        }
        if (!state || state.done) return;
        started.current = true;
        // Where they were, or the first step after it that's for them (a part added since, say, with no runner for its first steps)
        const saved = state.step ? STEPS.findIndex((s) => s.id === state.step) : -1;
        const from = saved >= 0 ? next(saved - 1, 1) : next(-1, 1);
        setPlan(planNow());
        if (from !== null) setAt(from);
        else finish();
    });

    // Again from the top, when asked
    useEffect(() => {
        const replay = () => {
            started.current = true;
            setMade(null);
            setPlan(planNow());
            go(next(-1, 1));
        };
        window.addEventListener('deadline:tour', replay);
        return () => window.removeEventListener('deadline:tour', replay);
    });

    // Setup's runner steps end once the runner's saved and the form has moved on
    useEffect(() => {
        if (setup && at !== null && pathname !== '/runners/new' && STEPS[at].route) setAt(null);
    }, [setup, at, pathname]);

    const step = at === null ? null : STEPS[at];

    // Notifications go under the walkthrough while it shows (see globals.css)
    useEffect(() => {
        if (!step) return;
        document.documentElement.setAttribute('data-touring', '');
        return () => document.documentElement.removeAttribute('data-touring');
    }, [!step]);

    // Each step's page: there first
    const route = step?.route?.(ctx) ?? null;
    useEffect(() => {
        if (route && route !== pathname + search && route !== pathname) navigate(route);
    }, [route]);

    // A step that waits on them making a runner: on once the new one's saved
    useEffect(() => {
        if (!step?.waitsForRunner || !runners) return;
        if (!had) return setHad(runners.map((r) => r.id));
        const fresh = runners.find((r) => !had.includes(r.id));
        if (!fresh) return;
        setMade(fresh);
        setHad(null);
        if (setup) setAt(null);
        else go(next(at!, 1));
    }, [step, runners, had]);

    if (!step || !me) return null;
    const shown = plan.includes(step.id) ? plan : planNow();
    return createPortal(<Overlay key={step.id} step={step} ctx={ctx} number={shown.indexOf(step.id) + 1} of={shown.length} first={next(at!, -1) === null} onBack={() => go(next(at!, -1))} onNext={() => go(next(at!, 1))} onSkip={finish} onJump={(id) => go(STEPS.findIndex((s) => s.id === id))} />, document.body);
}

/** One step: the page dimmed but for its highlight, and the card that says what it is. */
function Overlay({ step, ctx, number, of, first, onBack, onNext, onSkip, onJump }: { step: TourStep; ctx: TourContext; number: number; of: number; first: boolean; onBack: () => void; onNext: () => void; onSkip: () => void; onJump: (id: string) => void }) {
    // Some steps change with what they do there (turning banking on moves the highlight)
    const anchor = typeof step.anchor === 'function' ? step.anchor(ctx) : step.anchor;
    const interactive = typeof step.interactive === 'function' ? step.interactive(ctx) : step.interactive;
    const nextLabel = typeof step.next === 'function' ? step.next(ctx) : step.next;
    const [hole, setHole] = useState<Hole | null>(null);
    /** Gave up looking for its part of the page: the card shows in the middle */
    const [lost, setLost] = useState(false);
    const card = useRef<HTMLDivElement>(null);
    const [cardHeight, setCardHeight] = useState(0);
    const [viewport, setViewport] = useState({ width: window.innerWidth, height: window.innerHeight });

    // Finds its part of the page (it may still be loading), brings it into view, and follows it as the page moves
    useEffect(() => {
        if (!anchor) return;
        let frame = 0;
        let scrolled = false;
        const since = performance.now();
        const tick = () => {
            const el = findAnchor(anchor);
            if (el) {
                if (!scrolled) {
                    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
                    scrolled = true;
                }
                const next = holeOf(el);
                setHole((now) => (sameHole(now, next) ? now : next));
                setLost(false);
            } else if (performance.now() - since > 4000) {
                setHole(null);
                setLost(true);
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [anchor]);

    useEffect(() => {
        const resized = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
        window.addEventListener('resize', resized);
        return () => window.removeEventListener('resize', resized);
    }, []);
    useLayoutEffect(() => {
        if (card.current) setCardHeight(card.current.offsetHeight);
    });

    const centred = !anchor || lost;
    const width = Math.min(CARD_WIDTH, viewport.width - 32);
    // Where the card goes: under the highlight, over it, beside it, or (no room for any, as on a phone) over the page
    const place = ((): { at: CSSProperties; over: boolean } => {
        if (centred || !hole) return { at: { top: Math.max(16, (viewport.height - cardHeight) / 2), left: (viewport.width - width) / 2 }, over: false };
        const left = Math.min(Math.max(16, hole.left + hole.width / 2 - width / 2), viewport.width - width - 16);
        const below = hole.top + hole.height + GAP;
        const above = hole.top - GAP - cardHeight;
        if (below + cardHeight <= viewport.height - 16) return { at: { top: below, left }, over: false };
        if (above >= 16) return { at: { top: above, left }, over: false };
        const right = hole.left + hole.width + GAP;
        const top = Math.min(Math.max(16, hole.top), viewport.height - cardHeight - 16);
        if (right + width <= viewport.width - 16) return { at: { top, left: right }, over: false };
        if (hole.left - GAP - width >= 16) return { at: { top, left: hole.left - GAP - width }, over: false };
        // Something to use that's taller than the room: the card up top, and its end (where a form's button is) clear below
        if (interactive) return { at: { top: 16, left }, over: true };
        return { at: { top: viewport.height - cardHeight - 16, left }, over: false };
    })();

    // Once the card has to sit over something they're to use: brings that thing's end into view, under the card
    const lifted = useRef<string | null>(null);
    useEffect(() => {
        if (!place.over || !anchor || lifted.current === anchor) return;
        const el = findAnchor(anchor);
        if (!el) return;
        lifted.current = anchor;
        el.style.scrollMarginBottom = '5rem';
        el.scrollIntoView({ block: 'end', behavior: 'smooth' });
    }, [place.over, anchor]);

    // Still looking: nothing over the page yet, so it doesn't flash
    if (!centred && !hole) return null;

    const dim = 'pointer-events-auto fixed bg-black/65';
    return (
        // Only its parts take presses: the highlight's hole lets them through to the page
        <div className="pointer-events-none fixed inset-0 z-[45]" role="dialog" aria-modal aria-labelledby="tour-title">
            {centred || !hole ? (
                <div className={cn(dim, 'inset-0')} />
            ) : (
                <>
                    {/* Around the highlight: nothing there can be pressed */}
                    <div className={dim} style={{ top: 0, left: 0, right: 0, height: Math.max(0, hole.top) }} />
                    <div className={dim} style={{ top: hole.top + hole.height, left: 0, right: 0, bottom: 0 }} />
                    <div className={dim} style={{ top: hole.top, left: 0, width: Math.max(0, hole.left), height: hole.height }} />
                    <div className={dim} style={{ top: hole.top, left: hole.left + hole.width, right: 0, height: hole.height }} />
                    {/* The highlight: only usable when the step has them do something there */}
                    <div className={cn('fixed border-2 border-primary shadow-[0_0_24px_var(--color-primary)]', interactive ? 'pointer-events-none' : 'pointer-events-auto')} style={hole} />
                </>
            )}
            <Card ref={card} className="pointer-events-auto fixed space-y-3 [--fill:var(--color-background)] [--frame:var(--color-primary)]" style={{ ...place.at, width, visibility: cardHeight ? 'visible' : 'hidden' }}>
                <p className="text-2xs tracking-widest text-muted-foreground uppercase">
                    // walkthrough · {number} of {of}
                </p>
                <h2 id="tour-title" className="font-display text-lg tracking-wider text-primary uppercase">
                    {step.title(ctx)}
                </h2>
                <div className="space-y-2 text-sm text-muted-foreground">{step.body(ctx)}</div>
                {step.waitsForRunner && <p className="text-xs text-accent">{ctx.setup ? 'press Create when you’re ready.' : 'press Create when you’re ready: the walkthrough carries on from their profile.'}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {number < of ? (
                        <Button variant="ghost" size="sm" onClick={onSkip}>
                            {ctx.setup ? 'Hide tips' : 'Skip tour'}
                        </Button>
                    ) : (
                        <span />
                    )}
                    <div className="flex gap-2">
                        {!first && (
                            <Button variant="outline" size="sm" onClick={onBack}>
                                Back
                            </Button>
                        )}
                        {step.jump && (
                            <Button variant="outline" size="sm" onClick={() => onJump(step.jump!.to)}>
                                {step.jump.label}
                            </Button>
                        )}
                        {!step.waitsForRunner && (
                            <Button size="sm" autoFocus onClick={onNext}>
                                {nextLabel ?? (number === of ? 'Done' : 'Next')}
                            </Button>
                        )}
                    </div>
                </div>
            </Card>
        </div>
    );
}
