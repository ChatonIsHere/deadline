import { driveIceDv, floorNumbers, formatDays, levelOf, type NetDesign, type NetReport } from '@shared/net';
import type { NeuroportReport } from '@shared/neuroport';
import { floorDv, itemLabel } from './diagram';

// The layout drawn as a picture to save or paste: the same rows as the page (Floor tile, what's
// there, DV), Password barriers and side branches, with a header of what it costs. Drawn on a
// canvas in the page's own fonts and colours, so nothing else is needed.

const SCALE = 2;
const PAD = 32;
/** A branch's width at least: one on its own fills the picture */
const MIN_COL = 330;
const GAP = 28;
const TILE = 60;
const DV_W = 52;
const INNER = 6;
const LINE = 19;
const ROW_PAD = 10;
const MIN_ROW = 60;
const SPACER = 10;
const BARRIER = 24;
const BRANCH_LABEL = 18;

const DISPLAY = '"Chakra Petch", sans-serif';
const MONO = '"JetBrains Mono Variable", monospace';

const eb = (n: number) => `${n.toLocaleString('en-GB')}eb`;

interface Cell {
    col: number;
    number: string;
    lines: { text: string; color: 'fg' | 'ice' | 'demon' | 'muted' }[];
    dv: number | null;
    zero?: boolean;
    /** Between it and the floor above: "PASSWORD  ·  DV6" */
    barriers?: string[];
    from?: number | null;
}

/** The theme's colours, read off the page. */
function palette() {
    const style = getComputedStyle(document.documentElement);
    const get = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
    return {
        bg: get('--color-background', '#0a0a12'),
        card: get('--color-card', '#11111c'),
        fg: get('--color-foreground', '#e6e6f0'),
        muted: get('--color-muted', '#1a1a29'),
        mutedFg: get('--color-muted-foreground', '#9d9dbb'),
        border: get('--color-border', '#3b3b5c'),
        primary: get('--color-primary', '#f3e600'),
        primaryFg: get('--color-primary-foreground', '#0a0a12'),
        accent: get('--color-accent', '#00e5ff'),
        destructive: get('--color-destructive', '#ff3b30'),
        success: get('--color-success', '#39ff88'),
    };
}

/** A box with its top-right and bottom-left corners cut, like the page's. */
function cutPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, cut: number) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w - cut, y);
    ctx.lineTo(x + w, y + cut);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + cut, y + h);
    ctx.lineTo(x, y + h - cut);
    ctx.closePath();
}

/** Text cut short with an ellipsis to fit. */
function fit(ctx: CanvasRenderingContext2D, text: string, width: number) {
    if (ctx.measureText(text).width <= width) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(`${t}…`).width > width) t = t.slice(0, -1);
    return `${t}…`;
}

/** Words wrapped to fit, at most `max` lines, the last cut short if it still doesn't. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max = 2): string[] {
    const lines: string[] = [];
    let line = '';
    for (const word of text.split(' ')) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width <= width || !line) line = next;
        else {
            lines.push(line);
            line = word;
        }
    }
    if (line) lines.push(line);
    if (lines.length <= max) return lines.map((l) => fit(ctx, l, width));
    return [...lines.slice(0, max - 1), fit(ctx, lines.slice(max - 1).join(' '), width)];
}

/** Parts joined with dots, run onto more lines when they don't fit. */
function flow(ctx: CanvasRenderingContext2D, parts: string[], width: number): string[] {
    const lines: string[] = [];
    let line = '';
    for (const part of parts) {
        const next = line ? `${line}  ·  ${part}` : part;
        if (ctx.measureText(next).width <= width || !line) line = next;
        else {
            lines.push(line);
            line = part;
        }
    }
    return line ? [...lines, line] : lines;
}

const barrierText = (name: string, dv: number) => `${name.toUpperCase()}  ·  DV${dv}`;

function cellsOf(design: NetDesign) {
    const numbers = floorNumbers(design);
    const levels = new Map<number, Cell[]>();
    const add = (level: number, cell: Cell) => levels.set(level, [...(levels.get(level) ?? []), cell]);
    if (design.floor0) {
        add(0, {
            col: 0,
            number: '0',
            zero: true,
            dv: design.floor0.driveIce ? driveIceDv(design.floor0.driveIce) : null,
            lines: [{ text: `Quickhack node${design.floor0.node ? `: ${design.floor0.node}` : ''}`, color: 'fg' }, ...(design.floor0.driveIce ? [{ text: `Drive-ICE ×${design.floor0.driveIce}`, color: 'ice' as const }] : [])],
        });
    }
    design.branches.forEach((b, bi) =>
        b.floors.forEach((f, fi) =>
            add(levelOf(b, fi), {
                col: bi,
                number: String(numbers.get(f.id)),
                dv: floorDv(f),
                barriers: f.barrier ? [barrierText('Password', f.barrier.dv)] : undefined,
                from: bi > 0 && fi === 0 ? b.from : undefined,
                lines: f.items.length ? f.items.map((i) => ({ text: itemLabel(i), color: i.kind === 'ice' ? 'ice' : i.kind === 'demon' ? 'demon' : 'fg' })) : [{ text: 'Empty', color: 'muted' }],
            }),
        ),
    );
    return levels;
}

/** Draws the architecture. `title` heads it; `byline` says whose it is. */
export function drawNet(design: NetDesign, report: NetReport, { title, byline }: { title: string; byline: string }): Promise<HTMLCanvasElement> {
    const ok = !report.issues.length;
    return draw({
        levels: cellsOf(design),
        cols: design.branches.length,
        title,
        facts: [`${report.floors} floors`, `Purchase ${eb(report.purchase)}`, `Materials ${eb(report.materials)}`, `Total ${eb(report.total)}`, ...(report.days ? [`Crafting ${formatDays(report.days)}`] : [])],
        status: { text: ok ? 'PASSES EVERY CHECK' : `FAILS ${report.issues.length} CHECK${report.issues.length === 1 ? '' : 'S'}`, ok },
        byline,
    });
}

/** Draws a runner's Neuroport the same way, Passwalls stacked between its floors. */
export function drawNeuroport(report: NeuroportReport, { title, byline }: { title: string; byline: string }): Promise<HTMLCanvasElement> {
    const levels = new Map<number, Cell[]>();
    let barriers: string[] = [];
    for (const row of report.rows) {
        if (row.type === 'passwall') barriers.push(barrierText('Passwall', row.dv));
        else {
            levels.set(row.number, [{ col: 0, number: String(row.number), dv: row.dv, barriers, lines: row.contents.map(({ text, tone }) => ({ text, color: tone === 'plain' ? 'fg' : tone })) }]);
            barriers = [];
        }
    }
    return draw({ levels, cols: 1, title, facts: [`${report.floors} floor${report.floors === 1 ? '' : 's'}`, report.passwalls ? `${report.passwalls} Passwall${report.passwalls === 1 ? '' : 's'}, DV${report.breachDv} to Breach` : 'No Passwalls'], byline });
}

interface Drawing {
    levels: Map<number, Cell[]>;
    cols: number;
    title: string;
    facts: string[];
    status?: { text: string; ok: boolean };
    byline: string;
}

async function draw({ levels, cols, title, facts: told, status, byline }: Drawing): Promise<HTMLCanvasElement> {
    await Promise.all([document.fonts.load(`700 26px ${DISPLAY}`), document.fonts.load(`500 14px ${DISPLAY}`), document.fonts.load(`13px ${MONO}`)]).catch(() => undefined);
    const c = palette();
    const maxLevel = Math.max(0, ...levels.keys());
    const width = Math.max(560, PAD * 2 + cols * MIN_COL + (cols - 1) * GAP);
    const colW = (width - PAD * 2 - (cols - 1) * GAP) / cols;
    const textWidth = colW - TILE - DV_W - INNER * 2 - 20;

    // Measure first: long names wrap onto a second line, and the costs onto more
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    ctx.font = `13px ${MONO}`;
    for (const cells of levels.values()) for (const cell of cells) cell.lines = cell.lines.flatMap((line) => wrap(ctx, line.text, textWidth).map((text) => ({ ...line, text })));
    const facts = flow(ctx, told, width - PAD * 2);

    const most = (cells: Cell[]) => Math.max(0, ...cells.map((cell) => cell.barriers?.length ?? 0));
    const rowH: number[] = [];
    const aboveH: number[] = [];
    for (let l = 0; l <= maxLevel; l++) {
        const cells = levels.get(l) ?? [];
        rowH[l] = cells.length ? Math.max(MIN_ROW, ...cells.map((cell) => cell.lines.length * LINE + ROW_PAD * 2)) : 0;
        const label = cells.some((cell) => cell.from !== undefined) ? BRANCH_LABEL : 0;
        aboveH[l] = l === 0 ? 0 : label + (most(cells) ? most(cells) * (BARRIER + 4) + 4 : SPACER);
    }

    const HEADER = 100 + facts.length * 20;
    const FOOTER = 36;
    const height = PAD + HEADER + aboveH.reduce((a, b) => a + b, 0) + rowH.reduce((a, b) => a + b, 0) + FOOTER + PAD;

    // Sizing the canvas resets how it draws
    canvas.width = width * SCALE;
    canvas.height = height * SCALE;
    ctx.scale(SCALE, SCALE);
    ctx.textBaseline = 'middle';

    ctx.fillStyle = c.bg;
    ctx.fillRect(0, 0, width, height);
    // The page's frame
    cutPath(ctx, 8, 8, width - 16, height - 16, 18);
    ctx.strokeStyle = c.border;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Header
    let y = PAD + 6;
    ctx.font = `12px ${MONO}`;
    ctx.fillStyle = c.mutedFg;
    ctx.fillText('// NET ARCHITECTURE', PAD, y);
    y += 26;
    ctx.font = `700 26px ${DISPLAY}`;
    ctx.fillStyle = c.primary;
    ctx.fillText(fit(ctx, title.toUpperCase(), width - PAD * 2), PAD, y);
    y += 26;
    ctx.font = `13px ${MONO}`;
    ctx.fillStyle = c.fg;
    for (const line of facts) {
        ctx.fillText(line, PAD, y);
        y += 20;
    }
    y += 2;
    ctx.font = `700 13px ${DISPLAY}`;
    if (status) {
        ctx.fillStyle = status.ok ? c.success : c.destructive;
        ctx.fillText(status.text, PAD, y);
    }
    if (byline) {
        const after = status ? PAD + ctx.measureText(status.text).width + 14 : PAD;
        ctx.font = `12px ${MONO}`;
        ctx.fillStyle = c.mutedFg;
        ctx.fillText(fit(ctx, byline, width - after - PAD), after, y);
    }
    y = PAD + HEADER;

    // The rows
    const colX = (col: number) => PAD + col * (colW + GAP);
    for (let l = 0; l <= maxLevel; l++) {
        const cells = levels.get(l) ?? [];
        const top = y + aboveH[l];
        for (const cell of cells) {
            const x = colX(cell.col);
            let ay = y;
            if (cell.from !== undefined) {
                ctx.font = `12px ${MONO}`;
                ctx.fillStyle = c.mutedFg;
                ctx.fillText(`↳ branches off floor ${cell.from}`, x, ay + BRANCH_LABEL / 2);
                ay += BRANCH_LABEL;
            }
            cell.barriers?.forEach((text, i, all) => {
                const by = top - (all.length - i) * (BARRIER + 4);
                cutPath(ctx, x, by, colW, BARRIER, 5);
                ctx.fillStyle = c.destructive;
                ctx.fill();
                ctx.font = `700 12px ${DISPLAY}`;
                ctx.fillStyle = '#ffffff';
                ctx.textAlign = 'center';
                ctx.fillText(text, x + colW / 2, by + BARRIER / 2);
                ctx.textAlign = 'left';
            });
            const h = rowH[l];
            // Floor tile
            cutPath(ctx, x, top, TILE, h, 7);
            ctx.fillStyle = cell.zero ? c.accent : c.primary;
            ctx.fill();
            ctx.fillStyle = c.primaryFg;
            ctx.textAlign = 'center';
            ctx.font = `700 9px ${DISPLAY}`;
            ctx.fillText('FLOOR', x + TILE / 2, top + h / 2 - 10);
            ctx.font = `700 20px ${DISPLAY}`;
            ctx.fillText(cell.number, x + TILE / 2, top + h / 2 + 8);
            // What's there
            const bx = x + TILE + INNER;
            const bw = colW - TILE - DV_W - INNER * 2;
            cutPath(ctx, bx, top, bw, h, 7);
            ctx.fillStyle = c.card;
            ctx.fill();
            ctx.strokeStyle = c.border;
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.textAlign = 'left';
            ctx.font = `13px ${MONO}`;
            const textTop = top + (h - cell.lines.length * LINE) / 2 + LINE / 2;
            cell.lines.forEach((line, i) => {
                ctx.fillStyle = line.color === 'ice' ? c.destructive : line.color === 'demon' ? c.accent : line.color === 'muted' ? c.mutedFg : c.fg;
                ctx.fillText(line.text, bx + 10, textTop + i * LINE);
            });
            // DV tile
            const dx = bx + bw + INNER;
            cutPath(ctx, dx, top, DV_W, h, 7);
            ctx.fillStyle = c.muted;
            ctx.fill();
            ctx.textAlign = 'center';
            if (cell.dv !== null) {
                ctx.font = `700 9px ${DISPLAY}`;
                ctx.fillStyle = c.mutedFg;
                ctx.fillText('DV', dx + DV_W / 2, top + h / 2 - 10);
                ctx.font = `700 18px ${DISPLAY}`;
                ctx.fillStyle = c.primary;
                ctx.fillText(String(cell.dv), dx + DV_W / 2, top + h / 2 + 8);
            } else {
                ctx.font = `700 16px ${DISPLAY}`;
                ctx.fillStyle = c.mutedFg;
                ctx.fillText('—', dx + DV_W / 2, top + h / 2);
            }
            ctx.textAlign = 'left';
        }
        y = top + rowH[l];
    }

    // Footer
    ctx.font = `700 12px ${DISPLAY}`;
    ctx.fillStyle = c.mutedFg;
    ctx.fillText('DEADLINE', PAD, height - PAD - 4);
    ctx.font = `11px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }), width - PAD, height - PAD - 4);
    ctx.textAlign = 'left';
    return canvas;
}

const toBlob = (canvas: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the picture."))), 'image/png'));

/** Saves the picture as a PNG named after the architecture. */
export async function saveNetImage(canvas: HTMLCanvasElement, title: string) {
    const url = URL.createObjectURL(await toBlob(canvas));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'net-architecture'}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Whether this browser can put a picture on the clipboard. */
export const canCopyImage = () => typeof ClipboardItem !== 'undefined' && !!navigator.clipboard?.write;

/** Puts the picture on the clipboard, to paste into Discord or a chat. */
export async function copyNetImage(canvas: Promise<HTMLCanvasElement>) {
    // Safari wants the item made in the click itself, with the picture to follow
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': canvas.then(toBlob) })]);
}
