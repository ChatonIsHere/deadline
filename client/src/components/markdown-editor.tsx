import { TableKit } from '@tiptap/extension-table';
import { Markdown as MarkdownExtension } from '@tiptap/markdown';
import { Fragment, Slice } from '@tiptap/pm/model';
import { mentionBeing, mentionsIn, shownLength } from '@shared/mentions';
import { type Editor, EditorContent, Extension, type JSONContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { AtSign, Bold, Code, Heading, Italic, Link, List, ListOrdered, type LucideIcon, Quote, Strikethrough } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { FieldError } from '@/components/common';
import { freeLabel, MENTION_TITLE, type MentionItem, type MentionKeys, MentionList, MentionPopover } from '@/components/mentions';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { CharCount, fieldClass, Input, Label } from '@/components/ui/input';
import { keepAll, tidyPasted } from '@/lib/paste';
import { cn } from '@/lib/utils';

// The rich text editor, loaded the first time one is shown (MarkdownEditor in markdown.tsx):
// the editor library is a big part of the app, and most pages never need it.

// Only what Discord embeds render the same way: bold, italic, strike, code, links, lists, quotes.
// No underline (markdown's __ is bold, Discord's is underline). `rich` adds what a whole document has:
// headings, dividers, blocks of code and tables.

/** Stops Enter making new paragraphs, for one-line fields. */
const OneLine = Extension.create({
    name: 'oneLine',
    addKeyboardShortcuts: () => ({ Enter: () => true, 'Shift-Enter': () => true }),
});

/**
 * Line breaks as breaks of their own. In markdown one can be only a new line in the text, which the
 * editor shows but turns into a space as soon as that paragraph is typed in.
 */
function withBreaks(node: JSONContent): JSONContent {
    if (node.type === 'codeBlock' || !node.content) return node;
    return {
        ...node,
        content: node.content.flatMap((n) =>
            n.type !== 'text'
                ? [withBreaks(n)]
                : n.text!.split(/\n|<br\s*\/?>/i).flatMap((text, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...(text ? [{ ...n, text }] : [])]),
        ),
    };
}
function read(editor: Editor, markdown: string, { rich, singleLine }: { rich: boolean; singleLine: boolean }): JSONContent {
    const doc = editor.markdown!.parse(rich ? keepAll(markdown) : markdown);
    return singleLine ? doc : withBreaks(doc);
}

/** What's being typed after an @, and where the @ is in the document. Links, finished mentions among them, don't count. */
function typingMention(editor: Editor): { from: number; query: string } | null {
    const { $from, empty } = editor.state.selection;
    if (!empty || !$from.parent.isTextblock) return null;
    let before = '';
    $from.parent.forEach((node, offset) => {
        const size = Math.min(node.nodeSize, $from.parentOffset - offset);
        if (size <= 0) return;
        // As many characters as the node is long, so places in the text are places in the document
        before += node.isText && !node.marks.some((m) => m.type.name === 'link') ? node.text!.slice(0, size) : '\n'.repeat(size);
    });
    const typing = mentionBeing(before);
    return typing && { from: $from.start() + typing.start, query: typing.query };
}

/** What's typed as a link, as an address: https:// put in front if it's left off, a page on the board (/gigs/...) or a mailto: as it is. Null if it isn't one. */
function linkAddress(typed: string): string | null {
    const text = typed.trim();
    if (!text || /\s/.test(text)) return null;
    if (/^\/(?!\/)/.test(text) || /^mailto:[^@]+@[^@]+$/i.test(text)) return text;
    const address = /^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`;
    try {
        const url = new URL(address);
        return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? address : null;
    } catch {
        return null;
    }
}

/** Where a link goes. Its own window, so it can sit over a form: submitting it mustn't submit the form behind. */
function LinkDialog({ open, onOpenChange, onLink, onClosed }: { open: boolean; onOpenChange: (open: boolean) => void; onLink: (href: string) => void; onClosed: () => void }) {
    const id = useId();
    const [text, setText] = useState('');
    const [error, setError] = useState('');
    const change = (to: boolean) => {
        setText('');
        setError('');
        onOpenChange(to);
    };
    return (
        <Dialog open={open} onOpenChange={change}>
            <DialogContent
                aria-describedby={undefined}
                onCloseAutoFocus={(e) => {
                    e.preventDefault();
                    onClosed();
                }}
            >
                <DialogTitle>Add a link</DialogTitle>
                <form
                    noValidate
                    className="space-y-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const href = linkAddress(text);
                        if (!href) return setError("That isn't a web address. Try one like https://example.com.");
                        change(false);
                        onLink(href);
                    }}
                >
                    <div>
                        <Label htmlFor={id}>Address</Label>
                        <Input id={id} inputMode="url" autoFocus autoComplete="off" autoCapitalize="none" spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. https://example.com" aria-invalid={!!error} />
                        <FieldError className="mt-1">{error}</FieldError>
                    </div>
                    <div className="flex justify-end gap-2">
                        <DialogClose asChild>
                            <Button type="button" variant="ghost">
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button type="submit">Add link</Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}

/** `max`: a character limit, counted on the markdown, a mention as its name. Shown on the toolbar once the text gets close. */
/** `fill`: as tall as the box it's in (a flex column), the typing area stretching to fill it. `rich`: a whole document, with headings, dividers, code and tables; it scrolls in its own box. */
export default function MarkdownEditorImpl({ value, onChange, singleLine = false, max, fill = false, rich = false, cards = !singleLine, label = 'Text' }: { value: string; onChange: (markdown: string) => void; singleLine?: boolean; max?: number; fill?: boolean; rich?: boolean; cards?: boolean; label?: string }) {
    const keys = useRef<MentionKeys>(null);
    const [dismissed, setDismissed] = useState<number | null>(null);
    const [linking, setLinking] = useState(false);
    /** The text as it was last read in or typed. Anything else came from outside. */
    const known = useRef(value);
    const self = useRef<Editor>(null);
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                ...(!rich && { heading: false, codeBlock: false, horizontalRule: false }),
                underline: false,
                link: { openOnClick: false },
                ...(singleLine && { bulletList: false, orderedList: false, listItem: false, blockquote: false, hardBreak: false }),
            }),
            MarkdownExtension,
            ...(rich ? [TableKit.configure({ table: { resizable: false } })] : []),
            ...(singleLine ? [OneLine] : []),
        ],
        onBeforeCreate: ({ editor }) => {
            self.current = editor;
            const doc = read(editor, known.current, { rich, singleLine });
            // Nothing in it: the editor's own empty document
            if (doc.content?.length) editor.options.content = doc;
        },
        onUpdate: ({ editor }) => {
            known.current = editor.getMarkdown();
            onChange(known.current);
        },
        editorProps: {
            // While there's a mention to pick, the arrows, Enter and Escape are its list's
            handleKeyDown: (_, e) => {
                if (!keys.current?.press(e.key)) return false;
                e.stopPropagation();
                return true;
            },
            transformPastedHTML: (html) => tidyPasted(html, rich),
            // Plain text with several lines is read as markdown: what chats and notes copy is often that
            clipboardTextParser: (text, _, __, view) => {
                if (!rich || !self.current || !/\n/.test(text.trim())) return null as unknown as Slice;
                const blocks = Fragment.fromJSON(view.state.schema, read(self.current, text.trim().replace(/\r\n?/g, '\n'), { rich, singleLine }).content);
                // Joined to what's around it only where it's a paragraph
                return new Slice(blocks, blocks.firstChild?.type.name === 'paragraph' ? 1 : 0, blocks.lastChild?.type.name === 'paragraph' ? 1 : 0);
            },
            // A code editor copies its colours as HTML: the text is what's wanted
            handlePaste: (view, e) => {
                if (!rich || !e.clipboardData?.types.includes('vscode-editor-data')) return false;
                return view.pasteText(e.clipboardData.getData('text/plain'));
            },
            attributes: { 'aria-label': label, class: cn(fieldClass, 'md py-2', singleLine ? 'min-h-9' : rich ? 'max-h-[50dvh] min-h-48 overflow-y-auto' : 'min-h-32') },
        },
    });

    // Follow changes from outside (e.g. a row above being removed). Reading a text in isn't a change:
    // only typing is, however differently the editor would write the same thing.
    useEffect(() => {
        if (!editor || editor.isDestroyed || value === known.current) return;
        known.current = value;
        editor.commands.setContent(read(editor, value, { rich, singleLine }), { emitUpdate: false });
    }, [editor, value, singleLine, rich]);

    const active = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e?.isActive('bold'),
            italic: e?.isActive('italic'),
            strike: e?.isActive('strike'),
            code: e?.isActive('code'),
            heading: e?.isActive('heading'),
            link: e?.isActive('link'),
            bulletList: e?.isActive('bulletList'),
            orderedList: e?.isActive('orderedList'),
            blockquote: e?.isActive('blockquote'),
            mention: e?.isFocused ? typingMention(e) : null,
        }),
    });

    if (!editor) return null;
    const chain = () => editor.chain().focus();

    const setLink = () => {
        if (editor.isActive('link')) return chain().unsetLink().run();
        setLinking(true);
    };
    // With nothing selected, the address is the text too
    const addLink = (href: string) =>
        editor.state.selection.empty ? chain().insertContent([{ type: 'text', text: href, marks: [{ type: 'link', attrs: { href } }] }]).run() : chain().setLink({ href }).run();

    const typing = active?.mention && active.mention.from !== dismissed ? active.mention : null;
    const pick = (item: MentionItem) => {
        if (!typing) return;
        const label = freeLabel(item, mentionsIn(value));
        chain()
            .deleteRange({ from: typing.from, to: editor.state.selection.from })
            .insertContent([
                { type: 'text', text: `@${label}`, marks: [{ type: 'link', attrs: { href: item.path } }] },
                { type: 'text', text: ' ' },
            ])
            .run();
    };
    const mention = () => {
        const { $from } = editor.state.selection;
        const before = $from.parent.textBetween(0, $from.parentOffset, ' ', ' ');
        setDismissed(null);
        chain().insertContent(!before || /\s$/.test(before) ? '@' : ' @').run();
    };

    const tools: [LucideIcon, string, boolean | undefined, () => void][] = [
        [Bold, 'Bold', active?.bold, () => chain().toggleBold().run()],
        [Italic, 'Italic', active?.italic, () => chain().toggleItalic().run()],
        [Strikethrough, 'Strikethrough', active?.strike, () => chain().toggleStrike().run()],
        [Code, 'Code', active?.code, () => chain().toggleCode().run()],
        [Link, 'Link', active?.link, setLink],
        [AtSign, MENTION_TITLE, false, mention],
    ];
    if (rich) tools.unshift([Heading, 'Heading', active?.heading, () => (active?.heading ? chain().setParagraph() : chain().setHeading({ level: 2 })).run()]);
    if (!singleLine) {
        tools.push(
            [List, 'Bullet list', active?.bulletList, () => chain().toggleBulletList().run()],
            [ListOrdered, 'Numbered list', active?.orderedList, () => chain().toggleOrderedList().run()],
            [Quote, 'Quote', active?.blockquote, () => chain().toggleBlockquote().run()],
        );
    }

    return (
        <div className={cn('min-w-0 flex-1', fill && 'flex flex-col')}>
            <div className={cn('mb-1 flex pointer-coarse:gap-0.5', rich && 'flex-wrap')}>
                {tools.map(([Icon, label, on, run]) => (
                    <button
                        key={label}
                        type="button"
                        title={label}
                        aria-label={label}
                        aria-pressed={!!on}
                        onClick={run}
                        className={cn(
                            'grid size-7 cursor-pointer place-items-center text-muted-foreground pointer-coarse:size-9 outline-none hover:text-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)]',
                            on && 'text-primary hover:text-primary',
                        )}
                    >
                        <Icon className="size-3.5 pointer-coarse:size-4" aria-hidden />
                    </button>
                ))}
                {max && <CharCount length={shownLength(value)} max={max} className="ml-auto self-center" />}
            </div>
            <MentionPopover open={!!typing} list={typing && <MentionList cards={cards} key={typing.from} ref={keys} query={typing.query} onPick={pick} onClose={() => setDismissed(typing.from)} />}>
                <div className={cn(fill && 'flex flex-1 flex-col')}>
                    <EditorContent editor={editor} className={cn(fill && 'flex flex-1 flex-col [&>div]:flex-1')} />
                </div>
            </MentionPopover>
            <LinkDialog open={linking} onOpenChange={setLinking} onLink={addLink} onClosed={() => editor.commands.focus()} />
        </div>
    );
}

