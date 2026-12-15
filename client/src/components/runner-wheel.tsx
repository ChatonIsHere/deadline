import type { RunnerCard } from '@shared/schemas';
import { type KeyboardEvent, type PointerEvent, useRef, useState } from 'react';
import { UnreadBadge } from '@/components/chat';
import { RunnerAvatar } from '@/components/runner';
import { cn } from '@/lib/utils';

// The sidebar's runner picker (pages/panel.tsx): their runners round a wheel seen from just above,
// the picked one at the front. Picking another turns the wheel the short way round to bring it
// to the front, the others swinging round with it, smaller and faded the further back they are.

/** How far the next runner round sits from the front one, as it looks */
const SIDE = 108;
/** How far the eye is from the front of the wheel (CSS perspective) */
const EYE = 600;
/** How much of their turn the ones round the side keep, so they look turned away */
const TURNED = 0.25;
/** How deep the wheel is for how wide: a flattened circle, so the ones round the side are only a little smaller */
const DEPTH = 0.45;

/** Degrees apart round the wheel. Two are a quarter apart, as half would hide one behind the other. */
const stepFor = (n: number) => (n === 2 ? 90 : 360 / n);

/** The wheel's radius that puts the next runner round SIDE from the front one, as it looks */
function radiusFor(step: number) {
    const r = (step * Math.PI) / 180;
    return (SIDE * EYE) / (EYE * Math.sin(r) - SIDE * DEPTH * (1 - Math.cos(r)));
}

/** An angle as -180 to 180 */
const facing = (a: number) => ((((a + 180) % 360) + 360) % 360) - 180;

/** The turn (in runners, any whole number) that brings `index` to the front, the shortest way from `turn` */
function turnTo(turn: number, index: number, n: number) {
    if (n < 3) return index;
    let d = (((index - turn) % n) + n) % n;
    if (d > n / 2) d -= n;
    return turn + d;
}

export function RunnerWheel({ runners, current, onPick, unread }: { runners: RunnerCard[]; current: string; onPick: (id: string) => void; /** Unread messages for each runner, by ID */ unread?: Record<string, number> }) {
    const n = runners.length;
    const index = Math.max(0, runners.findIndex((r) => r.id === current));
    // How far round it's turned, in runners. Never wrapped back, so it doesn't spin the long way.
    const [turn, setTurn] = useState(index);
    const at = turnTo(turn, index, n);
    if (at !== turn) setTurn(at);
    const step = stepFor(n);
    const radius = radiusFor(step);
    const swipe = useRef<number | null>(null);

    const next = (by: number) => onPick(runners[(((index + by) % n) + n) % n].id);
    const onKeyDown = (e: KeyboardEvent) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        next(e.key === 'ArrowLeft' ? -1 : 1);
    };
    const onPointerDown = (e: PointerEvent) => {
        swipe.current = e.clientX;
    };
    const onPointerUp = (e: PointerEvent) => {
        const from = swipe.current;
        swipe.current = null;
        if (from === null || Math.abs(e.clientX - from) < 40 || n < 2) return;
        // Dragged left: the one on the right comes round to the front
        next(e.clientX < from ? 1 : -1);
    };

    return (
        <div
            role="group"
            aria-label="Your runners"
            onKeyDown={onKeyDown}
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onPointerCancel={() => (swipe.current = null)}
            className="relative h-20 touch-pan-y select-none"
            style={{ perspective: `${EYE}px` }}
        >
            {/* Flattened front to back. Clicks go through it to the runners, some of whom are behind it. */}
            <div className="pointer-events-none absolute inset-0 [transform-style:preserve-3d]" style={{ transform: `translateZ(${-radius * DEPTH}px) scale3d(1, 1, ${DEPTH})` }}>
                {runners.map((r, i) => {
                    const angle = (i - at) * step;
                    const away = Math.abs(facing(angle));
                    const front = away < 1;
                    // The front one, and the next one round each side; the rest are behind
                    const shown = front || away <= Math.min(step, 150) + 1;
                    return (
                        <button
                            key={r.id}
                            type="button"
                            tabIndex={shown ? 0 : -1}
                            aria-hidden={!shown}
                            aria-current={front ? 'true' : undefined}
                            aria-label={front ? r.handle : `Switch to ${r.handle}`}
                            title={front ? r.handle : `Switch to ${r.handle}`}
                            onClick={() => !front && onPick(r.id)}
                            className={cn(
                                'absolute top-0 left-[calc(50%-2.5rem)] size-20 outline-none [backface-visibility:hidden] focus-visible:ring-2 focus-visible:ring-accent motion-safe:transition-[transform,opacity] motion-safe:duration-500 motion-safe:ease-out',
                                front ? 'cursor-default' : 'cursor-pointer',
                                shown && 'pointer-events-auto',
                            )}
                            style={{
                                transform: `rotateY(${angle}deg) translateZ(${radius}px) rotateY(${-facing(angle) * (1 - TURNED)}deg) scale(${front ? 1 : 0.9})`,
                                opacity: front ? 1 : shown ? 0.6 : 0,
                            }}
                        >
                            <RunnerAvatar runner={r} large className="size-20 text-2xl" />
                            <UnreadBadge count={unread?.[r.id] ?? 0} className="absolute -top-1.5 -right-1.5" />
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
