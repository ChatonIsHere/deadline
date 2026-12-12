import { Markdown as MarkdownExtension } from '@tiptap/markdown';
import { EditorContent, Extension, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Bold, Code, Italic, Link, List, ListOrdered, type LucideIcon, Quote, Strikethrough } from 'lucide-react';
import { useEffect } from 'react';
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

/** `max`: a character limit, counted on the markdown. Shown on the toolbar once the text gets close. */
/** `fill`: as tall as the box it's in (a flex column), the typing area stretching to fill it. */
export default function MarkdownEditorImpl({ value, onChange, singleLine = false, max, fill = false, label = 'Text' }: { value: string; onChange: (markdown: string) => void; singleLine?: boolean; max?: number; fill?: boolean; label?: string }) {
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
        editorProps: { attributes: { 'aria-label': label, class: cn(fieldClass, 'md py-2', singleLine ? 'min-h-9' : 'min-h-32') } },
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
        }),
    });

    if (!editor) return null;
    const chain = () => editor.chain().focus();

    const setLink = () => {
        if (editor.isActive('link')) return chain().unsetLink().run();
        const href = window.prompt('Link URL');
        if (href) chain().setLink({ href }).run();
    };

    const tools: [LucideIcon, string, boolean | undefined, () => void][] = [
        [Bold, 'Bold', active?.bold, () => chain().toggleBold().run()],
        [Italic, 'Italic', active?.italic, () => chain().toggleItalic().run()],
        [Strikethrough, 'Strikethrough', active?.strike, () => chain().toggleStrike().run()],
        [Code, 'Code', active?.code, () => chain().toggleCode().run()],
        [Link, 'Link', active?.link, setLink],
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
                {max && <CharCount length={value.length} max={max} className="ml-auto self-center" />}
            </div>
            <EditorContent editor={editor} className={cn(fill && 'flex flex-1 flex-col [&>div]:flex-1')} />
        </div>
    );
}

