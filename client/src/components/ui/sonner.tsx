import { Toaster as Sonner } from 'sonner';

/**
 * Notifications as lines from the board: "// DEADLINE:" (or "// ERROR:") in front, the
 * message typed out, a blinking cursor after. No icons. The frame takes the type's colour.
 */
export function Toaster() {
    return (
        <Sonner
            theme="dark"
            position="bottom-right"
            // Lives outside the pages, so a message stays up when the page changes; it fades after this
            duration={10_000}
            // Listed one above another like lines in a log, not stacked behind each other: a
            // stacked one peeked out above the newest as a dark sliver with odd bits of frame
            expand
            visibleToasts={3}
            // Flick one away in any direction but up (it's in the corner, so only right and down by default)
            swipeDirections={['left', 'right', 'bottom']}
            gap={8}
            // Clear the prompt bar on desktop, and the channel bar on phones
            offset={{ bottom: '4rem' }}
            mobileOffset={{ bottom: '5rem' }}
            toastOptions={{
                classNames: {
                    toast: 'group cut-frame !flex-wrap !rounded-none !shadow-none !px-4 !py-3 font-mono !text-sm !text-muted-foreground [--fill:var(--color-background)] [--frame:var(--color-accent)]',
                    icon: '!hidden',
                    // Two buttons go under the words together, at the right; beside them, the words were left a sliver
                    content: '!min-w-0 !flex-[1_1_13rem] group-has-[[data-cancel]]:!basis-full',
                    title: cn(
                        '!font-normal motion-safe:animate-[type-in_300ms_steps(16,end)_backwards_120ms]',
                        // The prefix, in the board's cyan, or pink for errors
                        "before:mr-[1ch] before:text-accent before:content-['//_DEADLINE:']",
                        "group-data-[type=error]:before:text-destructive group-data-[type=error]:before:content-['//_ERROR:']",
                        // A block cursor after the text
                        "after:ml-1 after:inline-block after:h-[1em] after:w-[0.5em] after:translate-y-[0.15em] after:bg-accent after:content-[''] motion-safe:after:blink",
                    ),
                    description: '!text-muted-foreground',
                    // Its buttons (Open, Sound on) look like the board's: outline, and the yellow one for the main one
                    actionButton: '[[data-cancel]+&]:!ml-0 !cut !h-7 !rounded-none !bg-primary !px-3 !font-display !text-xs !font-semibold !tracking-wider !text-primary-foreground !uppercase hover:!bg-primary/80',
                    cancelButton: '!cut !h-7 !rounded-none !bg-muted !px-3 !font-display !text-xs !font-semibold !tracking-wider !text-foreground !uppercase hover:!bg-muted/70',
                    error: '[--frame:var(--color-destructive)]',
                    success: '[--frame:var(--color-primary)]',
                },
            }}
        />
    );
}

const cn = (...classes: string[]) => classes.join(' ');
