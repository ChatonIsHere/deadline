"""
Pictures for the compendium from Corgo's 77 Collection V3: each item's illustration, cropped to
what the book shows, as assets/compendium-art/<kind>/<id>.webp. Then run
`node scripts/compendium-art/list.mjs` to update the list of entries that have one.

    npm run build:server   (the entries are read from dist/shared/compendium)
    python scripts/compendium-art/corgo77.py "path/to/Corgos_77_Collection_V3_PDF.pdf"

Needs PyMuPDF and Pillow (pip install pymupdf pillow).

How a picture finds its entry: the book frames each item's picture (a clip rectangle, which is
what shows of a bigger image) beside its heading, a 14pt line, usually to the right. The heading
nearest the picture's top, in the same column, names it, and that name is matched to the
compendium entries cited on that page or the ones either side. Section banners (Ironfakes,
Corpochrome...) match nothing and are left out.
"""
import io, json, os, re, subprocess, sys

import pymupdf
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'compendium-art')
BOOK = 'corgo77'
MAX = 720  # longest side, in pixels; most pictures are smaller in the book itself


def entries():
    code = f"const c=require('./dist/shared/compendium/index.js');process.stdout.write(JSON.stringify(c.ALL_ENTRIES.filter(e=>e.sources[0].book==='{BOOK}').map(e=>({{kind:e.kind,id:e.id,name:e.name,page:e.sources[0].page,aka:e.aka||[]}}))))"
    return json.loads(subprocess.check_output(['node', '-e', code], cwd=ROOT))


def words(text):
    text = text.lower().replace('’', "'").replace('‘', "'").replace("'", '')
    return set(re.findall(r'[a-z0-9]+', text))


def likeness(a, b):
    return len(a & b) / len(a | b) if a and b else 0


def headings(page):
    """The item headings, a wrapped one joined into one line."""
    found = []
    for block in page.get_text('dict')['blocks']:
        for line in block.get('lines', []):
            spans = [s for s in line['spans'] if s['text'].strip()]
            if spans and 13.5 <= spans[0]['size'] < 17:
                text = ''.join(s['text'] for s in spans).strip()
                box = line['bbox']
                if found and abs(found[-1][0][0] - box[0]) < 3 and 0 < box[1] - found[-1][0][3] < 6:
                    last, before = found[-1]
                    found[-1] = ((last[0], last[1], max(last[2], box[2]), box[3]), f'{before} {text}')
                else:
                    found.append((box, text))
    return found


def pictures(page):
    """Each picture with the part of it that shows (its clip rectangle, when it has one)."""
    clips = [d['scissor'] for d in page.get_drawings(extended=True) if d['type'] == 'clip' and d.get('scissor') and 30 < d['scissor'].width < 600 and 30 < d['scissor'].height < 800]
    used = set()
    for info in page.get_image_info(xrefs=True):
        raw = pymupdf.Rect(info['bbox'])
        shows = raw & page.rect
        for i, clip in enumerate(clips):
            if i not in used and clip.get_area() and (clip & raw).get_area() / clip.get_area() > 0.95 and clip.get_area() < raw.get_area() * 0.98:
                used.add(i)
                shows = clip & page.rect
                break
        w, h = info['width'], info['height']
        # The page-edge strips, full-width banners and small icons aren't item pictures
        if not info['xref'] or w < 100 or h < 60 or shows.width > 500 or shows.height < 20 or h / max(w, 1) > 10:
            continue
        yield info, raw, shows


def heading_for(shows, heads):
    best = None
    for box, text in heads:
        dy = box[1] - shows.y0
        right, left = box[0] > shows.x1 - 15, box[2] < shows.x0 + 15
        if not (right or left) or dy < -30 or box[1] > shows.y1:
            continue
        cost = abs(dy) + (0.2 * max(0, box[0] - shows.x1) if right else 100 + 0.2 * max(0, shows.x0 - box[2]))
        if best is None or cost < best[0]:
            best = (cost, text)
    return best and best[1]


def main(pdf):
    doc = pymupdf.open(pdf)
    by_page = {}
    for e in entries():
        page = re.match(r'\d+', str(e['page']))
        if page:
            by_page.setdefault(int(page.group()), []).append(e)
    done, skipped, size = {}, [], 0
    for page in doc:
        n = page.number + 1
        heads = headings(page)
        for info, raw, shows in pictures(page):
            head = heading_for(shows, heads)
            if not head:
                skipped.append((n, 'no heading'))
                continue
            near = by_page.get(n, []) + by_page.get(n - 1, []) + by_page.get(n + 1, [])
            scored = sorted(((max([likeness(words(head), words(e['name']))] + [likeness(words(head), words(a)) for a in e['aka']]), e) for e in near), key=lambda s: -s[0])
            if not scored or scored[0][0] < 0.55:
                skipped.append((n, head))
                continue
            e = scored[0][1]
            key = f"{e['kind']}/{e['id']}"
            count = done.get(key, 0) + 1
            done[key] = count
            # The picture's own resolution, inside the frame's lines
            clip = pymupdf.Rect(shows.x0 + 1.5, shows.y0 + 1.5, shows.x1 - 1.5, shows.y1 - 1.5)
            scale = min(max(info['width'] / raw.width, 1.5), 4, MAX / max(clip.width, clip.height))
            pix = page.get_pixmap(clip=clip, matrix=pymupdf.Matrix(scale, scale), alpha=False)
            path = os.path.join(OUT, e['kind'], e['id'] + ('' if count == 1 else f'~{count}') + '.webp')
            os.makedirs(os.path.dirname(path), exist_ok=True)
            Image.open(io.BytesIO(pix.tobytes('png'))).save(path, 'WEBP', quality=78, method=6)
            size += os.path.getsize(path)
    print(f'{sum(done.values())} pictures for {len(done)} entries, {size / 1e6:.1f} MB')
    for n, why in skipped:
        print(f'  left out, p. {n}: {why}')


if __name__ == '__main__':
    main(sys.argv[1])
