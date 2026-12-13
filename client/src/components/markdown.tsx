import DOMPurify from 'dompurify';
import { Marked } from 'marked';
import { cardParts, shownText } from '@shared/mentions';
import { lazy, type MouseEvent, Suspense, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { MentionCard } from '@/components/mentions';
import { fieldClass } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const Editor = lazy(() => import('@/components/markdown-editor'));
/** Fetches the editor ahead of time (when the browser is idle), so the first form doesn't wait for it. */
export const preloadMarkdownEditor = () => import('@/components/markdown-editor');

/**
 * HTML isn't markdown here, as it isn't on Discord or in the editor: "<REDACTED>" is what someone
 * typed, not a tag to leave out. Only a line break is one, which is how a table's cell has two lines.
 */
const marked = new Marked({
    tokenizer: {
        html: () => undefined,
        tag: (src) => {
            const raw = /^<br\s*\/?>/i.exec(src)?.[0];
            return raw ? ({ type: 'br', raw } as never) : undefined;
        },
    },
});

type EditorProps = { value: string; onChange: (markdown: string) => void; singleLine?: boolean; max?: number; fill?: boolean; /** A whole document: headings, dividers, code and tables too */ rich?: boolean; /** Off where a mention on its own line stays a name (the paper) */ cards?: boolean; /** What it's called, for screen readers: the heading or label over it */ label?: string };

/**
 * A rich text box that writes markdown (bold, italic, strike, code, links, lists, quotes: what
 * Discord embeds show the same). `max`: a character limit, counted on the markdown (a
 * mention as its name), shown on the toolbar once the text gets close. Typing @ mentions a record. `fill`: as tall as the box it's in (a flex column).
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

function EditorPlaceholder({ value, singleLine = false, fill = false, rich = false }: EditorProps) {
    return (
        <div className={cn('min-w-0 flex-1', fill && 'flex flex-col')} aria-busy>
            {/* The toolbar's height */}
            <div className="mb-1 h-7 pointer-coarse:h-9" />
            <div className={cn(fieldClass, 'md py-2 whitespace-pre-wrap text-muted-foreground', singleLine ? 'min-h-9' : rich ? 'max-h-[50dvh] min-h-48 overflow-hidden' : 'min-h-32', fill && 'flex-1')}>{shownText(value)}</div>
        </div>
    );
}

/** Renders stored markdown the way Discord would (single newlines are line breaks). A mention on a line of its own is the record's card. */
export function Markdown({ text, inline = false, className }: { text: string; inline?: boolean; className?: string }) {
    const parts = useMemo(() => (inline ? [{ text }] : cardParts(text)), [text, inline]);
    if (parts.length === 1 && 'text' in parts[0]) return <Html text={text} inline={inline} className={className} />;
    return (
        <div className={cn('space-y-3', className)}>
            {parts.map((p, i) => ('path' in p ? <MentionCard key={i} {...p} /> : <Html key={i} text={p.text} inline={false} />))}
        </div>
    );
}

function Html({ text, inline, className }: { text: string; inline: boolean; className?: string }) {
    const navigate = useNavigate();
    // Parsed and cleaned once per text, not on every redraw of the page around it
    const html = useMemo(() => {
        const parse = inline ? marked.parseInline : marked.parse;
        return DOMPurify.sanitize(parse(text, { async: false, breaks: true }), { ADD_ATTR: ['target'] });
    }, [text, inline]);
    const Tag = inline ? 'span' : 'div';
    // Links to the board's own pages, as mentions are, open without loading it all again
    const onClick = (e: MouseEvent) => {
        const href = (e.target as HTMLElement).closest('a')?.getAttribute('href');
        if (!href?.startsWith('/') || href.startsWith('//') || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        void navigate(href);
    };
    return <Tag className={cn('md', className)} onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}
