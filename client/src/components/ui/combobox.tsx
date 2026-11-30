import { Popover } from 'radix-ui';
import { type KeyboardEvent, useState } from 'react';
import { Input } from '@/components/ui/input';
import { optionClass, panelClass } from '@/components/ui/select';

export interface Suggestion {
    value: string;
    /** Shown on the right, and searched too. */
    hint?: string;
}

const MAX_SHOWN = 8;

/** Text as matching sees it: no case, accents or symbols. */
const plain = (s: string) =>
    s
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}]+/gu, ' ')
        .trim();

/**
 * Filters suggestions by what's typed: every word of it, in any order ("pistol ap" finds
 * "Heavy Pistol (Armor-Piercing)"). Names starting with it come first, then names with a word
 * starting with it, then the rest, then those it only matched by hint.
 */
function match(suggestions: Suggestion[], typed: string): Suggestion[] {
    const q = plain(typed);
    if (!q) return suggestions.slice(0, MAX_SHOWN);
    const words = q.split(' ');
    const ranked: { s: Suggestion; rank: number }[] = [];
    for (const s of suggestions) {
        const value = plain(s.value);
        const all = `${value} ${s.hint ? plain(s.hint) : ''}`;
        if (!words.every((w) => all.includes(w))) continue;
        const rank = value.startsWith(q) ? 0 : ` ${value}`.includes(` ${words[0]}`) ? 1 : words.every((w) => value.includes(w)) ? 2 : 3;
        ranked.push({ s, rank });
    }
    // Stable, so each rank keeps the order the suggestions came in
    return ranked
        .sort((a, b) => a.rank - b.rank)
        .slice(0, MAX_SHOWN)
        .map((r) => r.s);
}

/**
 * A text box with a list of suggestions under it. Free text is still allowed.
 * The list opens in a portal so cut-corner cards don't clip it.
 */
export function Combobox({
    id,
    value,
    onChange,
    suggestions,
    maxLength,
    placeholder,
    openEmpty = true,
}: {
    id: string;
    value: string;
    onChange: (value: string) => void;
    suggestions: Suggestion[];
    maxLength?: number;
    placeholder?: string;
    /** Whether the list shows before anything is typed */
    openEmpty?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(0);

    const matches = openEmpty || value.trim() ? match(suggestions, value) : [];
    const exact = matches.length === 1 && matches[0].value.toLowerCase() === value.trim().toLowerCase();
    const show = open && matches.length > 0 && !exact;

    const pick = (s: Suggestion) => {
        onChange(s.value);
        setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
            const step = e.key === 'ArrowDown' ? 1 : -1;
            setActive((i) => (i + step + matches.length) % matches.length);
        } else if (e.key === 'Enter' && show) {
            e.preventDefault();
            pick(matches[active] ?? matches[0]);
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <Popover.Root open={show} onOpenChange={setOpen}>
            <Popover.Anchor asChild>
                <Input
                    id={id}
                    value={value}
                    maxLength={maxLength}
                    placeholder={placeholder}
                    autoComplete="off"
                    role="combobox"
                    aria-expanded={show}
                    aria-controls={`${id}-list`}
                    aria-autocomplete="list"
                    onChange={(e) => {
                        onChange(e.target.value);
                        setOpen(true);
                        setActive(0);
                    }}
                    onFocus={() => setOpen(true)}
                    onBlur={() => setOpen(false)}
                    onKeyDown={onKeyDown}
                />
            </Popover.Anchor>
            <Popover.Portal>
                <Popover.Content
                    side="bottom"
                    align="start"
                    sideOffset={4}
                    // Keep typing in the box while the list is open
                    onOpenAutoFocus={(e) => e.preventDefault()}
                    onCloseAutoFocus={(e) => e.preventDefault()}
                    className="z-50 w-(--radix-popover-trigger-width)"
                >
                    <ul id={`${id}-list`} role="listbox" className={panelClass}>
                        {matches.map((s, i) => (
                            <li
                                key={`${s.value}-${s.hint}-${i}`}
                                role="option"
                                aria-selected={i === active}
                                // mousedown, not click, so the box doesn't lose focus first
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    pick(s);
                                }}
                                onMouseEnter={() => setActive(i)}
                                className={optionClass}
                            >
                                <span>{s.value}</span>
                                {s.hint && <span className="ml-auto text-xs tracking-wider text-muted-foreground uppercase group-aria-selected:text-primary-foreground/70">{s.hint}</span>}
                            </li>
                        ))}
                    </ul>
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}
