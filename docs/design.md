# Deadline design standards

How the web client looks, reads and behaves. Follow it for anything new, and bring old parts into line when you're changing them anyway. Where this and a comment in the code disagree, fix whichever is wrong in the same commit.

## The idea

Deadline is a fixer's job board running on a terminal in Night City. Every page is a program on that terminal: the prompt bar says where you are, the channels are tuned by number, panels power on from a flat line, and the board itself talks in lines that start `// DEADLINE:`.

Three things carry the look. Spend effort there and keep everything else plain:

1. **The cut corner**: top right and bottom left, on every framed thing.
2. **Yellow on near-black**, with yellow meaning "this is the one".
3. **The board's voice**: short, dry, lowercase.

Some of this would be cliché elsewhere: capitals for labels, numbered navigation, `//` markers, neon on black. Here each has a job. The numbers are the keys that open the channels, `//` marks the terminal speaking, and capitals separate the display face from the typed one. Don't add more decoration in the same spirit. If a number, marker or label tells nobody anything, leave it out.

## Colour

Tokens are in `client/src/styles/globals.css`. Use them by name (`text-primary`, `bg-muted`), never a hex value or a Tailwind palette colour.

| Token | Value | Means |
|---|---|---|
| `background` | `#0a0a12` | The page |
| `card` | `#11111c` | A panel on it |
| `muted` | `#1a1a29` | Fields, hovered rows, quiet fills |
| `foreground` | `#e6e6f0` | Text |
| `muted-foreground` | `#9d9dbb` | Secondary text. The dimmest text allowed |
| `border` | `#3b3b5c` | Frames and dividers |
| `input` | `#6e6e94` | The edge of anything you type in or pick from |
| `primary` | `#f3e600` | The main action, what's selected, names of things, money |
| `accent` | `#00e5ff` | Headings, links, help, focus, and anything waiting on you |
| `destructive` | `#ff3b30` | Losing something, owing, errors |
| `success` | `#39ff88` | Done, paid, money in |
| `role` | `#ff2a6d` | Who a character is: role tags, and the eb mark's shadow. Nothing else |

- Text on a yellow, cyan, green or red fill is always dark. White on the red is hard to read.
- Don't fade text with `/50` or `opacity-`. Muted text at 60% falls to 3.3:1, and at 50% to 2.7:1. To make something quieter, use `muted-foreground` or make it smaller. Disabled controls are the exception, at 40%.
- `border` on a panel is only 1.75:1, so it can't be the one thing showing that something is a control. Fields use `input`.
- Colour never carries a meaning alone. Put a word, sign or icon with it: `owes 500`, `+` and `−`.
- Bank accounts and charts use `ACCOUNT_COLOURS` (`components/pay-split.tsx`), in that order. Don't use them elsewhere.

## Type

Two faces. **Chakra Petch** (`font-display`) names things: titles, labels, tabs, buttons, badges. **JetBrains Mono** (the default) is everything that's read or typed: text, values, messages.

| Use | Style |
|---|---|
| Title of a profile (runner, fixer, crew, gig) | `h1`, `text-3xl text-primary` |
| Title of any other page | `h1`, `text-2xl text-primary` |
| Title of a tool page, beside its search and filters | `h1`, `text-lg text-primary` |
| Card title | `CardTitle` |
| Section heading inside a card or page | `headingClass` (cyan) |
| Label over a value or group | `overlineClass` (muted) |
| Field label | `Label` |
| A card's big number | `Stat` |
| Text | `text-sm`, the default |
| Secondary text | `text-xs text-muted-foreground` |
| Tags, counters, terms in a dense stat list | `text-2xs`, the smallest size |

- `headingClass` and `overlineClass` are in `components/ui/card.tsx`. Import them instead of copying the classes out.
- `h1` to `h3` are already Chakra Petch, bold and uppercase. Don't repeat those classes.
- Use the scale. No `text-[13px]`, and no tracking beyond `wide`, `wider` and `widest`.
- **Don't shrink standard text to make something fit.** Split the row evenly, widen the column, or let it wrap.
- Numbers that line up or change get `tabular-nums`.
- Type capitals normally and let CSS do the uppercase, so screen readers and copied text stay readable.

## Shape

Use `cut` for a filled shape and `cut-frame` for a framed one, with `--cut`, `--frame` and `--fill` to adjust it. No rounded corners and no drop shadows. The size of the cut follows the size of the thing:

| `--cut` | For |
|---|---|
| 3px | Counters, the knob of a switch |
| 4px | Avatars, small tags, key caps |
| 5px | Badges, the `?`, the smallest icon buttons |
| 6px | Small buttons, framed rows in a list |
| 8px | Fields, menus, popovers, panels inside a card |
| 10px | Cards in chat, choice tiles |
| 12px (default) | Cards, windows, full-size buttons |
| 16px | The tabs at the window's edges, the chat window |

- Square pictures use `squareCut` or `SquareCrop` (`components/picture.tsx`), which cut a share of the width so they match the art's own frame.
- A frame is grey at rest, yellow when hovered or when it's the thing you're working in, cyan when focused or waiting on you, red when something's wrong.
- Hazard stripes (`hazard`, through `OperationStrip`) mark an Operation and nothing else. Its card on the board has a 4px frame as well.
- Avoid a framed panel inside a framed panel inside a card. Use space or a `border-t border-border` instead.

## Layout

- Pages sit in the layout's `main`, which sets the width and the gap to the side tabs. Don't set your own page width.
- A page with tabs uses `PageFrame` and `PageNav`, then `PageHeader`.
- Spacing comes from four steps: `gap-2` inside a control group, `gap-3` between related rows, `gap-4` between groups, `gap-5` between cards. Cards have `p-5`, which `Card` gives you.
- Text is left-aligned. In tables, money and totals are right-aligned so they line up, and short stats (ROF, Hands) are centred. Only an empty page's single line is centred on the page.
- When a list or entry scrolls, it scrolls inside its own box (`useFillHeight`) and keeps its header in view. If it's cut short, show half the next row so it's clear there's more.
- Opening or closing something shouldn't move what's around it. Keep its space (`SteadyPanels`, the compendium's entry column).
- Keep lines of reading text under about 80 characters.

**Sizes to design for:** 1280 and 1920 wide, and 390. Nothing may scroll sideways at 320. Phones become one column below `md`. The side tabs give way to the bar at the bottom below `xl`. Where a component can land in a narrow column, use container queries (`@container`) and not the window's width.

## Actions

Pick a button's variant by what it says:

| Variant | Says |
|---|---|
| `default` (yellow) | The main thing to do here. One to a card or window |
| `accent` (cyan) | Answering something that's waiting on you |
| `outline` | Everything else |
| `ghost` | Backing out, and small fixes |
| `danger` | Losing something. It asks first (`ConfirmButton`) |

- **The yellow one goes last**, against the right-hand edge, with the others to its left.
- **Actions are real buttons.** No underlined text, no small cyan text, no `→`. A name that links to its own page (a runner, a crew, a gig) is a link, and so is a link inside a sentence.
- A card's buttons go in `CardTitle actions`. A form's submit goes at its bottom right.
- Things done now and then go in `MoreMenu`.
- If a button is asked for in a certain place and doesn't fit, make room there before moving it.
- A button says what it does: `Save changes`, `Send`, `Split the rent`. Never `Submit` or `OK`. The notice after it uses the same verb.
- An icon on its own needs an `aria-label` and a `title`.

## Forms

- Use `Input`, `Textarea`, `Select`, `Combobox`, `TagInput`, `Toggle` and `Label`. Never a browser `select`, `alert`, `confirm` or `prompt`.
- `Toggle` takes effect straight away. A tick box is for something saved with the rest of a form.
- Search pickers list nothing until three characters are typed (`MIN_SEARCH`).
- A search box shows its own text, never text read back from the address or the server: that loses letters and throws the cursor to the end. To keep a search in the address, use `useUrlText`.
- Explanations go behind the `?` (`help` on `Label`, `CardTitle` and `DialogTitle`), at the far right of the row. Don't write paragraphs over a form or repeat what the screen already shows.
- A `?` in a row of buttons is button-sized (`Help size="button"`; `CardTitle` does it when it has `actions`), so it lines up with them.
- A field whose suggestions come from the compendium has the book at its end, in one group with the box (`WithSource`), not up by its label.
- A window with no description gets `aria-describedby={undefined}`.
- Placeholders are an example (`e.g. War chest`) or a short prompt (`Pick one`), never the only label.
- What's wrong goes under the field (`FieldError`), and says how to fix it.
- Anything long enough to regret losing uses `useUnsavedForm` or `useDraft`.

## Words

There are two voices. Keep them apart.

**The board's own lines** are lowercase, with full stops: `Say`, `Loading`, notices, and the text behind a `?`. Names keep their capitals (Humanity, DT, HQ, Night Market).

> `// DEADLINE:` the hideout's empty.

**Everything you act on or read as a document** is in sentence case: buttons, labels, titles, menu items, placeholders, confirmations, errors from the server.

> Take Vex out of the crew? Their rent share goes back to the pot.

- Plain words and short sentences. Say what happened and what to do next. No apologies, no "please", no "successfully".
- An empty list says it's empty in a few words and, if there's something to do, what that is.
- In the interface, a runner's **handle** is the fixed `@tag` and their **alias** is the name that's shown. In the code those are `Runner.slug` and `Runner.handle`.
- Money is `Eb` in a line of text, `Money` on its own and `Pay` for a gig, which draw the symbol. Where only plain text will do (a notice, an `aria-label`), it's `1,500eb`.
- Dates and times go through `lib/time.ts`, in the reader's timezone.

## Motion

- Keep it to 200ms or less, and only in answer to something the person did or something that arrived. `cut-frame` and headings come with their entrance; don't add your own.
- What arrives comes in steps, like a terminal redrawing (`steps(4, end)`). Hovers and things changing size are eased.
- Menus and popovers appear at once, with no entrance.
- All of it goes inside `@media (prefers-reduced-motion: no-preference)`, or uses `motion-safe:`.
- Big moments are rare on purpose: the stamp on a finished gig, the flatline. Don't add another without asking.

## Access

- Everything works by keyboard, and you can see where you are. A cut shape clips the normal outline, so it draws its focus inside (see `button.tsx`) or turns its frame cyan. Never use `outline-none` without one of those.
- Text is at least 4.5:1, and icons and the edges of controls at least 3:1.
- Touch targets are at least 32px. `Button` grows by itself on touch screens; a bare `button` needs `pointer-coarse:`.
- Nothing important is only in a `title`, which phones never show.
- Pages don't put the cursor in a search box on touch screens (`useTouch`), or the keyboard covers them.

## Night City Today

The news site (`pages/news.tsx`, `components/news.tsx`) is a different publication shown in a window, and looks it on purpose: Anton, Oswald and Roboto Condensed, red on black, square corners, its own sizes and colours. None of that comes out into the board, and the board's parts don't go into it. Its editor is a board page and follows this document. For small red text on its black, use `news-bright`.

## Before it's done

1. Look at it at 1280 and 390 wide, with nothing in it, with a normal amount, and with far too much (long names, 40 rows).
2. Go through it with only the keyboard.
3. One yellow button, at the right-hand edge?
4. Is there any text that could go behind a `?`, or go altogether?
5. Is anything here a copy of a component that already exists?
6. `npm run typecheck`
