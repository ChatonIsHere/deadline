import { useSyncExternalStore } from 'react';

/**
 * Sound, made on the spot with the Web Audio API (no files to load): a blip for new messages,
 * a chirp when yours goes, a thud for a stamp, a heart monitor for a flatline. Off until
 * someone turns it on, per device: the first time in, the board asks (useSoundPrompt in
 * layout.tsx), and the Me page has the switch. The boot screen's key clicks read the same
 * setting (assets/boot.js). Browsers only allow sound once the page has been tapped or typed
 * in, so the first few may stay quiet.
 */
export type Sound = 'key' | 'blip' | 'send' | 'stamp' | 'beep' | 'flatline' | 'open';

const KEY = 'deadline-sound';
const listeners = new Set<() => void>();

/** 'on', 'off', or null for not asked yet on this device. */
export const soundSetting = (): 'on' | 'off' | null => {
    const v = localStorage.getItem(KEY);
    return v === 'on' || v === 'off' ? v : null;
};

export function setSound(on: boolean) {
    localStorage.setItem(KEY, on ? 'on' : 'off');
    listeners.forEach((fn) => fn());
    if (on) play('open');
}

export const useSoundSetting = () =>
    useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => void listeners.delete(fn);
        },
        soundSetting,
    );

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
    try {
        ctx ??= new AudioContext();
    } catch {
        return null;
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    return ctx;
}

// The first tap or key wakes the audio up, if sound is on
for (const event of ['pointerdown', 'keydown'] as const) {
    window.addEventListener(event, () => soundSetting() === 'on' && audio(), { capture: true, passive: true });
}

/** One tone: `type` wave at `freq` (sliding to `to`), from `at` seconds for `dur`, at `gain`. `hold` keeps it at full volume until the very end. */
function tone(c: AudioContext, { freq, to, at = 0, dur, gain, type = 'sine', hold = false }: { freq: number; to?: number; at?: number; dur: number; gain: number; type?: OscillatorType; hold?: boolean }) {
    const start = c.currentTime + at;
    const osc = c.createOscillator();
    const amp = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, start + dur);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.005);
    if (hold) amp.gain.setValueAtTime(gain, start + dur * 0.9);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp).connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
}

export function play(sound: Sound) {
    if (soundSetting() !== 'on') return;
    const c = audio();
    if (!c || c.state !== 'running') return;
    switch (sound) {
        case 'key':
            tone(c, { freq: 1800 + Math.random() * 1400, dur: 0.012, gain: 0.025, type: 'square' });
            break;
        case 'blip':
            tone(c, { freq: 880, dur: 0.05, gain: 0.07 });
            tone(c, { freq: 1320, at: 0.06, dur: 0.08, gain: 0.07 });
            break;
        case 'send':
            tone(c, { freq: 1100, to: 1650, dur: 0.07, gain: 0.04 });
            break;
        case 'open':
            tone(c, { freq: 660, dur: 0.06, gain: 0.05 });
            tone(c, { freq: 990, at: 0.07, dur: 0.06, gain: 0.05 });
            tone(c, { freq: 1320, at: 0.14, dur: 0.1, gain: 0.05 });
            break;
        case 'stamp':
            tone(c, { freq: 140, to: 50, dur: 0.16, gain: 0.35 });
            tone(c, { freq: 2400, to: 300, dur: 0.04, gain: 0.04, type: 'square' });
            break;
        case 'beep':
            tone(c, { freq: 1000, dur: 0.09, gain: 0.06 });
            break;
        case 'flatline':
            tone(c, { freq: 1000, dur: 1.6, gain: 0.05, hold: true });
            break;
    }
}
