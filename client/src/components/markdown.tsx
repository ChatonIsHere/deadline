import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { lazy, Suspense, useMemo } from 'react';
import { fieldClass } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const Editor = lazy(() => import('@/components/markdown-editor'));
/** Fetches the editor ahead of time (when the browser is idle), so the first form doesn't wait for it. */
export const preloadMarkdownEditor = () => import('@/components/markdown-editor');

type EditorProps = { value: string; onChange: (markdown: string) => void; singleLine?: boolean; max?: number; fill?: boolean; /** What it's called, for screen readers: the heading or label over it */ label?: string };

/**
 * A rich text box that writes markdown (bold, italic, strike, code, links, lists, quotes: what
 * Discord embeds show the same). `max`: a character limit, counted on the markdown, shown on
 * the toolbar once the text gets close. `fill`: as tall as the box it's in (a flex column).
 * The editor loads the first time one is shown; until then the same shape holds its place,
 * with the text in it, so the form doesn't jump.
 */
export function MarkdownEditor(props: EditorProps) {
    return (
        <Suspense fallback={<EditorPlaceholder {...props} />}>
            <Editor {...props} />
        </Suspense>
    );
}

function EditorPlaceholder({ value, singleLine = false, fill = false }: EditorProps) {
    return (
        <div className={cn('min-w-0 flex-1', fill && 'flex flex-col')} aria-busy>
            {/* The toolbar's height */}
            <div className="mb-1 h-7 pointer-coarse:h-9" />
            <div className={cn(fieldClass, 'md py-2 whitespace-pre-wrap text-muted-foreground', singleLine ? 'min-h-9' : 'min-h-32', fill && 'flex-1')}>{value}</div>
        </div>
    );
}

/** Renders stored markdown the way Discord would (single newlines are line breaks). */
export function Markdown({ text, inline = false, className }: { text: string; inline?: boolean; className?: string }) {
    // Parsed and cleaned once per text, not on every redraw of the page around it
    const html = useMemo(() => {
        const parse = inline ? marked.parseInline : marked.parse;
        return DOMPurify.sanitize(parse(text, { async: false, breaks: true }), { ADD_ATTR: ['target'] });
    }, [text, inline]);
    const Tag = inline ? 'span' : 'div';
    return <Tag className={cn('md', className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
