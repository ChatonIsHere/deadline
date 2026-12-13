# Deadline

Read [docs/design.md](docs/design.md) before adding or changing anything in `client/`. It covers colour, type, shape, layout, buttons, forms, wording, motion and accessibility, and ends with a checklist.

What gets missed most:

- Use the components in `client/src/components/ui` and `common.tsx`, and the colour tokens. No hex values, rounded corners or one-off text sizes.
- Actions are real buttons, never underlined or coloured text. One yellow button to a card, last in its row.
- Explanations go behind the `?`, not in paragraphs.
- Don't shrink standard text to make something fit.
- The board's own lines are lowercase. Buttons, labels and errors are in sentence case.
- The news site (`news.tsx`) has its own look. Keep the two apart.
