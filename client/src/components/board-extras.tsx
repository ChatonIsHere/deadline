import type { ChatEvent } from '@shared/schemas';
import { NIGHT_CITY_TZ, nightCityDate, wallTime } from '@shared/time';
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router';
import { toast } from 'sonner';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useUser } from '@/lib/api';
import { isViewingChat, useLiveEvent } from '@/lib/live';
import { play, setSound, soundSetting } from '@/lib/sound';

// The signed-in board's smaller habits, kept out of layout.tsx: keys for the channels, Back
// returning to where you were, the unread count on the app's icon, the Night City clock,
// a blip for new messages, and asking about sound the first time in.

/** Where each page in the history was scrolled to, by its history entry. */
const positions = new Map<string, { inner: number; page: number }>();

/**
 * A new page starts at its top (or at the section a #link names). Back and Forward return to
 * where that page was scrolled, once its content is tall enough. Phones scroll inside
 * `scroller`; desktop scrolls the page itself.
 */
export function useScrollMemory(scroller: RefObject<HTMLDivElement | null>) {
    const location = useLocation();
    const type = useNavigationType();

    useEffect(() => {
        history.scrollRestoration = 'manual';
    }, []);

    // Noted as you scroll, so it's there before the next page replaces this one
    useEffect(() => {
        const el = scroller.current;
        let frame = 0;
        const save = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => positions.set(location.key, { inner: el?.scrollTop ?? 0, page: window.scrollY }));
        };
        el?.addEventListener('scroll', save, { passive: true });
        window.addEventListener('scroll', save, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            el?.removeEventListener('scroll', save);
            window.removeEventListener('scroll', save);
        };
    }, [location.key, scroller]);

    const last = useRef<string | null>(null);
    useLayoutEffect(() => {
        const el = scroller.current;
        const where = `${location.pathname}${location.hash}`;
        const moved = last.current !== where;
        last.current = where;
        const saved = positions.get(location.key);
        if (type === 'POP' && saved) {
            // The page may still be filling in: keep at it for a moment
            const start = performance.now();
            let frame = requestAnimationFrame(function step(now) {
                if (el) el.scrollTop = saved.inner;
                window.scrollTo(0, saved.page);
                const there = Math.abs((el?.scrollTop ?? 0) - saved.inner) < 2 && Math.abs(window.scrollY - saved.page) < 2;
                if (!there && now - start < 600) frame = requestAnimationFrame(step);
            });
            return () => cancelAnimationFrame(frame);
        }
        // Only a new page or section; a changed ?query (a tab, a filter) stays put, and so does a
        // link that asks to (a compendium row opening its entry beside the table)
        if (!moved || (location.state as { keepScroll?: boolean } | null)?.keepScroll) return;
        el?.scrollTo(0, 0);
        window.scrollTo(0, 0);
        if (!location.hash) return;
        // The section may not be there yet (an add-on's, once the add-ons have loaded): keep looking for a moment
        const id = decodeURIComponent(location.hash.slice(1));
        const start = performance.now();
        let frame = 0;
        const find = (now: number) => {
            const target = document.getElementById(id);
            if (target) target.scrollIntoView({ block: 'start' });
            else if (now - start < 2000) frame = requestAnimationFrame(find);
        };
        find(start);
        return () => cancelAnimationFrame(frame);
    }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Somewhere typing goes, where a number key is just a number. */
const typingIn = (target: EventTarget | null) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || !!target.closest('[contenteditable="true"], [role="textbox"], [role="combobox"], [role="listbox"], [role="grid"], [role="slider"], [role="menu"]'));

/**
 * 1 to 9 jump to the channels in the order they're numbered, ? lists the keys. Not while
 * typing, with a dialog open, or with Ctrl, Alt or Cmd held.
 */
export function useChannelKeys(channels: { to: string }[], onHelp: () => void) {
    const navigate = useNavigate();
    const latest = useRef({ channels, onHelp });
    latest.current = { channels, onHelp };
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || e.defaultPrevented || typingIn(e.target)) return;
            if (document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')) return;
            // 0 is Navigation, then the channels in order
            if (/^[0-9]$/.test(e.key)) {
                const channel = latest.current.channels[Number(e.key)];
                if (!channel) return;
                e.preventDefault();
                navigate(channel.to);
            } else if (e.key === '?') {
                e.preventDefault();
                latest.current.onHelp();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [navigate]);
}

/** The keys there are, from ? (or the command palette). */
export function ShortcutsDialog({ open, onOpenChange, channels }: { open: boolean; onOpenChange: (open: boolean) => void; channels: { label: string }[] }) {
    const rows: [string, string][] = [
        ...channels.map((c, i): [string, string] => [String(i), c.label]),
        ['Ctrl K', 'Jump to anything'],
        ['?', 'These keys'],
        ['Enter', 'Send a chat message (Shift+Enter for a new line)'],
        ['Esc', 'Close a dialog or the palette'],
    ];
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent>
                <DialogTitle>Keys</DialogTitle>
                <DialogDescription>Not while you're typing in a box.</DialogDescription>
                <dl className="mt-4 grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2">
                    {rows.map(([key, what]) => (
                        <div key={key} className="contents">
                            <dt>
                                <kbd className="cut inline-block min-w-8 bg-muted px-2 py-0.5 text-center text-xs tracking-widest text-primary [--cut:4px]">{key}</kbd>
                            </dt>
                            <dd className="text-muted-foreground">{what}</dd>
                        </div>
                    ))}
                </dl>
            </DialogContent>
        </Dialog>
    );
}

/** Unread messages on the installed app's icon, where the system supports it. */
export function useAppBadge(unread: number) {
    useEffect(() => {
        const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
        if (!nav.setAppBadge) return;
        void (unread ? nav.setAppBadge(unread) : nav.clearAppBadge?.())?.catch(() => undefined);
    }, [unread]);
}

/** A blip for a new message from someone else, unless it's the chat you have open. */
export function useMessageBlip() {
    const me = useUser();
    useLiveEvent<ChatEvent>('chat', (event) => {
        const m = event.message;
        if (!m || !event.title || m.editedAt || m.deleted || m.sentBy === me.id) return;
        if (isViewingChat(event.chatId)) return;
        play('blip');
    });
}

/**
 * The first time on a device, once the boot screen has gone: sound on or off? Asked once;
 * the Me page has the switch after that.
 */
export function useSoundPrompt() {
    useEffect(() => {
        if (soundSetting() !== null) return;
        let timer: ReturnType<typeof setTimeout>;
        const ask = () => {
            timer = setTimeout(
                () =>
                    toast('audio channel available. sound on for this device?', {
                        id: 'sound',
                        duration: Infinity,
                        description: 'message blips, boot clicks, the odd stamp. change it any time on your settings page.',
                        action: { label: 'Sound on', onClick: () => setSound(true) },
                        cancel: { label: 'Keep quiet', onClick: () => setSound(false) },
                    }),
                1200,
            );
        };
        if (document.getElementById('boot')) window.addEventListener('deadline:booted', ask, { once: true });
        else ask();
        return () => {
            clearTimeout(timer);
            window.removeEventListener('deadline:booted', ask);
        };
    }, []);
}

/** The date and time in Night City, 51 years on, for the prompt bar on desktop. */
export function NightCityClock() {
    const [now, setNow] = useState(Date.now);
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 15_000);
        return () => clearInterval(timer);
    }, []);
    const w = wallTime(now, NIGHT_CITY_TZ);
    return (
        <span className="hidden shrink-0 items-center gap-2 text-xs tracking-widest text-muted-foreground tabular-nums xl:flex" title="Night City time">
            <span className="text-accent">NC</span>
            {nightCityDate(now)}
            <span className="text-foreground">
                {String(w.hour).padStart(2, '0')}
                <span className="blink">:</span>
                {String(w.minute).padStart(2, '0')}
            </span>
        </span>
    );
}
