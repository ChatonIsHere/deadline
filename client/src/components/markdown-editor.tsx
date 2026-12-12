import { Markdown as MarkdownExtension } from '@tiptap/markdown';
import { mentionBeing, mentionsIn, shownLength } from '@shared/mentions';
import { type Editor, EditorContent, Extension, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { AtSign, Bold, Code, Italic, Link, List, ListOrdered, type LucideIcon, Quote, Strikethrough } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { freeLabel, MENTION_TITLE, type MentionItem, type MentionKeys, MentionList, MentionPopover } from '@/components/mentions';
import { CharCount, fieldClass } from '@/components/ui/input';
import { cn } from '@/lib/utils';

// The rich text editor, loaded the first time one is shown (MarkdownEditor in markdown.tsx):
// the editor library is a big part of the app, and most pages never need it.

// Only what Discord embeds render the same way: bold, italic, strike, code, links, lists, quotes.
// No headings or underline (markdown's __ is bold, Discord's is underline).

/** Stops Enter making new paragraphs, for one-line fields. */
const OneLine = Extension.create({
    name: 'oneLine',
    addKeyboardShortcuts: () => ({ Enter: () => true, 'Shift-Enter': () => true }),
});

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

/** `max`: a character limit, counted on the markdown, a mention as its name. Shown on the toolbar once the text gets close. */
/** `fill`: as tall as the box it's in (a flex column), the typing area stretching to fill it. */
export default function MarkdownEditorImpl({ value, onChange, singleLine = false, max, fill = false, cards = !singleLine, label = 'Text' }: { value: string; onChange: (markdown: string) => void; singleLine?: boolean; max?: number; fill?: boolean; cards?: boolean; label?: string }) {
    const keys = useRef<MentionKeys>(null);
    const [dismissed, setDismissed] = useState<number | null>(null);
    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: false,
                codeBlock: false,
                horizontalRule: false,
                underline: false,
                link: { openOnClick: false },
                ...(singleLine && { bulletList: false, orderedList: false, listItem: false, blockquote: false, hardBreak: false }),
            }),
            MarkdownExtension,
            ...(singleLine ? [OneLine] : []),
        ],
        content: value,
        contentType: 'markdown',
        onUpdate: ({ editor }) => onChange(editor.getMarkdown()),
        editorProps: {
            // While there's a mention to pick, the arrows, Enter and Escape are its list's
            handleKeyDown: (_, e) => {
                if (!keys.current?.press(e.key)) return false;
                e.stopPropagation();
                return true;
            },
            attributes: { 'aria-label': label, class: cn(fieldClass, 'md py-2', singleLine ? 'min-h-9' : 'min-h-32') },
        },
    });

    // Follow changes from outside (e.g. a row above being removed). Typing doesn't trigger this,
    // since the editor's own text already matches.
    useEffect(() => {
        if (editor && value !== editor.getMarkdown()) editor.commands.setContent(value, { contentType: 'markdown' });
    }, [editor, value]);

    const active = useEditorState({
        editor,
        selector: ({ editor: e }) => ({
            bold: e?.isActive('bold'),
            italic: e?.isActive('italic'),
            strike: e?.isActive('strike'),
            code: e?.isActive('code'),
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
        const href = window.prompt('Link URL');
        if (href) chain().setLink({ href }).run();
    };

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
    if (!singleLine) {
        tools.push(
            [List, 'Bullet list', active?.bulletList, () => chain().toggleBulletList().run()],
            [ListOrdered, 'Numbered list', active?.orderedList, () => chain().toggleOrderedList().run()],
            [Quote, 'Quote', active?.blockquote, () => chain().toggleBlockquote().run()],
        );
    }

    return (
        <div className={cn('min-w-0 flex-1', fill && 'flex flex-col')}>
            <div className="mb-1 flex pointer-coarse:gap-0.5">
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
        </div>
    );
}

