// What's pasted into the rich text editor from elsewhere, put in order before the editor reads it
// (it keeps what markdown can say and drops the rest: colours, sizes, pictures). Google Docs wraps
// everything in a <b> that isn't bold, Word's lists are paragraphs that only look like lists, and
// neither marks the first row of a table as its heading, which markdown's tables have to have.

const unwrap = (el: Element) => el.replaceWith(...el.childNodes);
const rename = (el: Element, tag: string) => {
    const next = el.ownerDocument.createElement(tag);
    next.append(...el.childNodes);
    el.replaceWith(next);
    return next;
};
const blank = (el: Element) => !el.textContent?.replace(/\u00a0/g, ' ').trim();
const styleOf = (el: Element) => el.getAttribute('style') ?? '';

/** Word's list items: paragraphs in a row, each with its level in its style and its bullet or number typed in front */
function wordLists(doc: Document) {
    const level = (el: Element | null) => (el?.tagName === 'P' ? Number(/mso-list:[^;]*\blevel(\d)/i.exec(styleOf(el))?.[1] ?? 0) : 0);
    for (const first of [...doc.querySelectorAll('p')]) {
        if (!first.isConnected || !level(first)) continue;
        /** The lists being added to, the outermost first */
        const open: { level: number; list: Element }[] = [];
        const place = doc.createComment('');
        first.before(place);
        for (let p: Element | null = first; level(p); ) {
            const item: Element = p!;
            const at = level(item);
            const next: Element | null = item.nextElementSibling;
            const mark = [...item.querySelectorAll('span')].find((s) => /mso-list:\s*ignore/i.test(styleOf(s)));
            const numbered = /^\W?[a-z\d]{1,4}[.)]/i.test(mark?.textContent?.trim() ?? '');
            mark?.remove();
            while (open.length && open.at(-1)!.level > at) open.pop();
            if (!open.length || open.at(-1)!.level < at) {
                const list = doc.createElement(numbered ? 'ol' : 'ul');
                const under = open.at(-1)?.list.lastElementChild;
                if (under) under.append(list);
                else place.before(list);
                open.push({ level: at, list });
            }
            const li = doc.createElement('li');
            li.append(rename(item, 'p'));
            open.at(-1)!.list.append(li);
            p = next;
        }
        place.remove();
    }
}

/** Tables as markdown has them: a heading row, the same number of cells in every row, and a line of text in each. */
function tables(doc: Document) {
    for (const table of [...doc.querySelectorAll('table')]) {
        const rows = [...table.rows];
        // One inside another, or one that's only there to lay a page out: what's in it, without it
        if (table.parentElement?.closest('table') || table.querySelector('table') || !rows.some((r) => r.cells.length > 1)) {
            table.replaceWith(...rows.flatMap((r) => [...r.cells].map((c) => rename(c, 'div'))));
            continue;
        }
        table.querySelectorAll('caption, colgroup').forEach((el) => el.remove());
        rows.forEach((row, y) => {
            // A cell over several columns or rows is in the first of them, and the others are empty
            for (const cell of [...row.cells]) {
                for (let i = 1; i < Math.min(cell.colSpan, 50); i++) cell.after(doc.createElement('td'));
                for (let i = 1; i < cell.rowSpan && rows[y + i]; i++) rows[y + i].insertBefore(doc.createElement('td'), rows[y + i].cells[cell.cellIndex] ?? null);
                cell.removeAttribute('colspan');
                cell.removeAttribute('rowspan');
            }
        });
        const width = Math.max(...rows.map((r) => r.cells.length));
        rows.forEach((row, y) => {
            while (row.cells.length < width) row.append(doc.createElement('td'));
            for (const cell of [...row.cells]) {
                // Paragraphs and list items in a cell are lines of it
                for (const block of [...cell.querySelectorAll('p, div, li, h1, h2, h3, h4, h5, h6')]) if (!blank(block) && block.nextElementSibling) block.append(doc.createElement('br'));
                for (const block of [...cell.querySelectorAll('p, div, ul, ol, li, h1, h2, h3, h4, h5, h6, blockquote, pre')].reverse()) unwrap(block);
                while (cell.lastElementChild?.tagName === 'BR' && !cell.lastElementChild.nextSibling?.textContent?.trim()) cell.lastElementChild.remove();
                if ((cell.tagName === 'TH') !== (y === 0)) rename(cell, y === 0 ? 'th' : 'td');
            }
        });
        const body = doc.createElement('tbody');
        body.append(...rows);
        table.replaceChildren(body);
    }
}

/** For an editor without tables: a line for each row, its cells apart from each other */
function rowsAsLines(doc: Document) {
    for (const table of [...doc.querySelectorAll('table')])
        table.replaceWith(
            ...[...table.rows].map((row) => {
                const line = doc.createElement('p');
                [...row.cells].forEach((cell, i) => line.append(...(i ? [' | '] : []), ...cell.childNodes));
                return line;
            }),
        );
}

/** Pasted HTML, ready for the editor (`rich`: one with tables). Something copied out of an editor here is left as it is. */
export function tidyPasted(html: string, rich: boolean): string {
    if (html.includes('data-pm-slice')) return html;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('style, script, title, meta, link, img, svg, button, input, select, textarea').forEach((el) => el.remove());

    // Google Docs' wrapper
    for (const b of [...doc.querySelectorAll('b, strong')]) if (/font-weight:\s*(normal|[1-4]00)\b/i.test(styleOf(b))) unwrap(b);

    wordLists(doc);

    // Titles that are only big paragraphs: Word's and Google Docs' own
    for (const p of [...doc.querySelectorAll('p')]) {
        if (blank(p)) continue;
        const name = /^Mso(Title|Subtitle)/.exec(p.className)?.[1];
        const spans = [...p.querySelectorAll('span')].filter((s) => !blank(s));
        const big = spans.length > 0 && !p.closest('li, td, th') && spans.every((s) => parseFloat(/font-size:\s*([\d.]+)pt/i.exec(styleOf(s))?.[1] ?? '0') >= 24);
        if (name === 'Subtitle') rename(p, 'h2');
        else if (name || big) rename(p, 'h1');
    }
    tables(doc);
    if (!rich) rowsAsLines(doc);

    // A heading is bold already, and so is a table's
    for (const el of [...doc.querySelectorAll(':is(h1, h2, h3, h4, h5, h6, th) *')]) {
        if (el.matches('b, strong')) unwrap(el);
        else if (el instanceof HTMLElement || 'style' in el) (el as HTMLElement).style.removeProperty('font-weight');
    }

    for (const a of [...doc.querySelectorAll('a')]) {
        const href = a.getAttribute('href') ?? '';
        // The board's own pages, mentions among them, are kept without its address
        const url = URL.canParse(href) ? new URL(href) : null;
        if (url?.origin === window.location.origin) a.setAttribute('href', url.pathname + url.search + url.hash);
        else if (!url || !/^(https?|mailto):$/.test(url.protocol) || blank(a)) unwrap(a);
    }

    // Blank lines between paragraphs: they have space between them anyway
    for (const el of [...doc.querySelectorAll('p, h1, h2, h3, h4, h5, h6, body > br, b > br')]) if (blank(el)) el.remove();
    const walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) walk.currentNode.nodeValue = walk.currentNode.nodeValue!.replace(/\u00a0/g, ' ');
    return doc.body.innerHTML;
}

/** Markdown the editor would lose some of, so that it doesn't: pictures become links to them, and ticked lists keep their boxes as text. Code is left alone. */
export const keepAll = (markdown: string) =>
    markdown
        .split(/(^ {0,3}```[\s\S]*?(?:^ {0,3}```[^\n]*$|$(?![\s\S])))/m)
        .map((part, i) => (i % 2 ? part : part.replace(/!\[([^\]\n]*)\]\(([^)\s]+)[^)\n]*\)/g, (_, alt: string, url: string) => `[${alt || url}](${url})`).replace(/^(\s*(?:[-*+]|\d+[.)])\s+)\[([ xX])\](?=\s)/gm, '$1\\[$2\\]')))
        .join('');
