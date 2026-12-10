"""
Pictures for the compendium from the official books and DLC (Corgo's 77 has its own script):
each picture beside, above or below the name of one of that book's entries, cropped to what
the book shows, as assets/compendium-art/<kind>/<id>.webp (<id>~2.webp and on when there are
more, from this book or another). Then `node scripts/compendium-art/list.mjs`.

    npm run build:server
    python scripts/compendium-art/books.py "E:/path/to/the/library" [review-folder] [book ...]

The library is the folder of PDFs (BOOKS below gives each book's files under it). With a review
folder, a contact sheet per book is written there to check the matches by eye.

How a picture finds its entry: the text nearest it that is (nearly all) the name of an entry the
book prints, such as a heading, a caption or an NPC's name, within a short distance. Books cite
printed page numbers; each PDF's offset from them is worked out from where the names turn up,
and a match has to be within two pages of where its entry says it is. Pictures repeated on
many pages (borders, logos) and whole-page art are left out.
"""
import io, json, math, os, re, subprocess, sys
from collections import Counter

import pymupdf
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets', 'compendium-art')
MAX = 900
# Pictures matched to an entry that aren't of it (a maker's logo where the book has no picture of
# the item, a scene), found by eye on the review sheets: book/PDF page/image xref, or a whole book
# (Magic Returns prints its stat blocks as pictures)
SKIP = set(json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skip.json'), encoding='utf-8')))

R, P, A, N, T, S = '1 Core Rules', '2 Player - Rules & Gear', '3 GM - Adventures & Hooks', '4 GM - NPCs, Setting & Lore', '5 GM - Tools, Maps & Handouts', '7 Starter Sets'
MK = f'{S}/Edgerunners Mission Kit'
JS = f'{S}/Jumpstart Kit'
BOOKS = {
    'core': [f'{R}/Core Rulebook v1.25.pdf'],
    'mk': [f'{MK}/Edgerunners Handbook.pdf', f'{MK}/Rule Book.pdf', f'{MK}/The Jacket (mission).pdf'],
    'mk-enhancements': [f'{S}/Edgerunners Mission Kit/DLC 2024-08 Cyberware Enhancements.pdf'],
    'karaoke-night': [f'{MK}/DLC 2024-07 Karaoke Night (mission).pdf'],
    'bc': [f'{P}/Black Chrome (2023).pdf'],
    'bc-plus': [f'{P}/DLC 2023-02 Black Chrome+.pdf'],
    'micro-chrome': [f'{P}/Micro Chrome (2021).pdf'],
    'ir1': [f'{P}/Interface RED Vol 1 (2021).pdf'],
    'ir2': [f'{P}/Interface RED Vol 2 (2023).pdf'],
    'ir3': [f'{P}/Interface RED Vol 3 (2024).pdf'],
    'ir4': [f'{P}/Interface RED Vol 4 (2025).pdf'],
    'ir5': [f'{P}/Interface RED Vol 5 - Solo of Fortune 2045 (2026).pdf'],
    'sof': [f'{P}/Interface RED Vol 5 - Solo of Fortune 2045 (2026).pdf'],
    'old-guns': [f'{P}/DLC 2020-11 Old Guns Never Die.pdf'],
    'cyberchairs': [f'{P}/DLC 2021-01 Cyberchairs.pdf'],
    'elflines': [f'{P}/DLC 2021-04 Elflines Online.pdf'],
    'elflines-ep1': [f'{P}/DLC 2021-04 Elflines Online Expansion Pack 1.pdf'],
    'magic-returns': [f'{P}/DLC 2025-05 Elflines Online - Magic Returns.pdf'],
    'nmi': [f'{P}/DLC 2023-11 Night Market Index v1.24.pdf'],
    'sawtooth': [f'{P}/DLC 2023-12 The Sawtooth.pdf'],
    'mixing-drinks': [f'{P}/DLC 2024-04 Mixing Drinks, Changing Lives.pdf'],
    'hot-pursuit': [f'{P}/DLC 2024-05 Hot Pursuit.pdf'],
    'nplh': [f'{P}/DLC 2024-08 No Place Like Home.pdf'],
    'cutiemas': [f'{P}/DLC 2025-04 The 12 Days of Cutiemas.pdf'],
    'going-quiet': [f'{P}/DLC 2025-07 Going Quiet.pdf'],
    'vehiclemas': [f'{P}/DLC 2025-12 The 12 Days of Vehiclemas.pdf'],
    'invented-tech': [f'{P}/DLC 2026-03 Invented Tech Upgrades.pdf'],
    'everyday-items': [f'{P}/DLC 2026-11 Everyday Items.pdf'],
    'street-stories': [f'{A}/Tales of the RED - Street Stories (2022).pdf'],
    'totr-plus': [f'{A}/DLC 2022-08 Tales of the RED+.pdf'],
    'hope-reborn': [f'{A}/Tales of the RED - Hope Reborn (2024).pdf'],
    'hope-reborn-plus': [f'{A}/DLC 2024-11 Hope Reborn+.pdf'],
    'data-pack': [f'{A}/Data Pack Booklet (2021).pdf'],
    'red-chrome-cargo': [f'{A}/DLC 2020-12 Red Chrome Cargo.pdf'],
    'gen-con': [f'{A}/DLC 2025-08 So You Missed Gen Con.pdf'],
    'seeing-double': [f'{A}/DLC 2026-02 Seeing Double.pdf'],
    'hook-book': [f'{A}/DLC 2026-05 Night City Hook Book.pdf'],
    'con-jobs': [f'{A}/DLC 2026-08 Con Jobs Part 1.pdf', f'{A}/DLC 2026-09 Con Jobs Part 2.pdf'],
    'nightmares': [f'{A}/DLC 2026-10 Night City Nightmares.pdf'],
    'nc2045': [f'{N}/Night City 2045 (2026).pdf'],
    'dgd': [f'{N}/Danger Gal Dossier (2023).pdf'],
    'dgd-plus': [f'{N}/DLC 2023-07 Danger Gal Dossier+.pdf'],
    'hardened-mooks': [f'{N}/DLC 2021-05 Hardened Mooks.pdf'],
    'hardened-lieutenants': [f'{N}/DLC 2021-06 Hardened Lieutenants.pdf'],
    'atlas': [f'{N}/DLC 2025-01 Night City Atlas.pdf'],
    'rockerboy-index': [f'{N}/DLC 2025-06 Rockerboy Index.pdf'],
    'segotari': [f'{N}/DLC 2025-10 Segotari Power.pdf'],
    'everyday-people': [f'{N}/DLC 2026-01 Everyday People.pdf'],
    'gang-guide': [f'{N}/DLC 2026-06 Night City Gang Guide.pdf'],
    'weather': [f'{T}/DLC 2021-07 Night City Weather.pdf'],
    'listen-up': [f'{T}/DLC 2023-03 Listen Up to JonJontheWise.pdf', f'{T}/DLC 2023-09 Listen Up to Rob Mulligan.pdf'],
    'spm': [f'{T}/Single Player Mode (2025).pdf'],
    'spm-plus': [f'{T}/DLC 2025-09 Single Player Mode+.pdf'],
    'single-shot': ['6 Character Sheets & Pregens/DLC 2021-02 Single Shot Pack (Pregens & NET Architectures).pdf'],
    'fast-furriest': ['6 Character Sheets & Pregens/Pregens - Fast and Furriest (crossover).pdf'],
    'dfd-pregens': ['6 Character Sheets & Pregens/Pregens - DFD Characters (Jumpstart rules).pdf'],
    'hsg-pregens': ['6 Character Sheets & Pregens/Pregens - HSG Characters (Jumpstart rules).pdf'],
    'jumpstart': [f'{JS}/Jumpstart Rulebook.pdf', f'{JS}/Jumpstart Worldbook.pdf', f'{JS}/Jumpstart Pregens.pdf'],
    'easy-mode': [f'{S}/Easy Mode (free quickstart).pdf'],
}


def entries():
    code = "const c=require('./dist/shared/compendium/index.js');process.stdout.write(JSON.stringify(c.ALL_ENTRIES.map(e=>({kind:e.kind,id:e.id,name:e.name,aka:e.aka||[],sources:e.sources}))))"
    return json.loads(subprocess.check_output(['node', '-e', code], cwd=ROOT))


def tokens(text):
    text = text.lower().replace('’', "'").replace('‘', "'").replace("'", '').replace('&', ' and ')
    return re.findall(r'[a-z0-9]+', text)


def find(name, line):
    """Where the name's words run on in the line's, or -1"""
    n = len(name)
    for i in range(len(line) - n + 1):
        if line[i:i + n] == name:
            return i
    return -1


def pages_of(cited):
    nums = [int(x) for x in re.findall(r'\d+', str(cited or ''))]
    return (nums[0], nums[-1]) if nums else None


def lines_of(page):
    """Text lines, plus each pair of lines in a block read together (two-line captions and headings)"""
    out = []
    for block in page.get_text('dict')['blocks']:
        rows = []
        for line in block.get('lines', []):
            text = ''.join(s['text'] for s in line['spans']).strip()
            if text:
                rows.append((pymupdf.Rect(line['bbox']), tokens(text)))
        out += [r for r in rows if r[1]]
        for a, b in zip(rows, rows[1:]):
            if a[1] and b[1] and len(a[1]) + len(b[1]) <= 12:
                out.append((a[0] | b[0], a[1] + b[1]))
    return out


def clips_of(page):
    return [d['scissor'] for d in page.get_drawings(extended=True) if d['type'] == 'clip' and d.get('scissor') and 20 < d['scissor'].width < 700 and 20 < d['scissor'].height < 900]


def pictures(page, common):
    clips, used = clips_of(page), set()
    area = page.rect.get_area()
    for info in page.get_image_info(xrefs=True):
        raw = pymupdf.Rect(info['bbox'])
        shows = raw & page.rect
        for i, clip in enumerate(clips):
            if i not in used and clip.get_area() and (clip & raw).get_area() / clip.get_area() > 0.95 and clip.get_area() < raw.get_area() * 0.98:
                used.add(i)
                shows = clip & page.rect
                break
        w, h = info['width'], info['height']
        if info['xref'] in common or w < 80 or h < 60 or shows.width < 40 or shows.height < 30:
            continue
        if shows.get_area() > area * 0.55 or max(w / h, h / w) > 12:
            continue
        yield info, raw, shows


def distance(a, b):
    dx = max(0, b.x0 - a.x1, a.x0 - b.x1)
    dy = max(0, b.y0 - a.y1, a.y0 - b.y1)
    return math.hypot(dx, dy)


class Names:
    """Every name (and other name) of the entries a PDF's books print, looked up by first word"""

    def __init__(self, books, all_entries):
        self.first = {}
        for e in all_entries:
            for s in e['sources']:
                if s['book'] in books:
                    printed = pages_of(s.get('page'))
                    for n in [e['name']] + e['aka']:
                        t = tokens(n)
                        if t:
                            self.first.setdefault(t[0], []).append((s['book'], e, t, printed))
                    break

    def __bool__(self):
        return bool(self.first)

    def hits(self, line):
        for i, word in enumerate(line):
            for name in self.first.get(word, ()):
                if line[i:i + len(name[2])] == name[2]:
                    yield name


def offset_of(doc, names):
    """PDF page minus printed page, from the pages names stand alone on"""
    diffs = Counter()
    for page in doc:
        for _, line in lines_of(page):
            for book, e, toks, printed in names.hits(line):
                if printed and len(toks) >= 2 and len(toks) / len(line) >= 0.7:
                    diffs[page.number + 1 - printed[0]] += 1
    top = diffs.most_common(1)
    return top[0][0] if top and top[0][1] >= 3 else None


def match_file(f, books, library, all_entries):
    names = Names(books, all_entries)
    if not names:
        return [], 'no entries'
    doc = pymupdf.open(os.path.join(library, f))
    seen = Counter()
    for page in doc:
        for info in page.get_image_info(xrefs=True):
            seen[info['xref']] += 1
    common = {x for x, c in seen.items() if c > 3}
    offset = offset_of(doc, names)
    found = []
    for page in doc:
        n = page.number + 1
        lines = lines_of(page)
        for info, raw, shows in pictures(page, common):
            best = None
            # A caption right under the picture (an entry's name or not) says whose it is: a name beside it is a neighbour's
            captioned = any(len(line) <= 6 and shows.y1 - 5 <= box.y0 <= shows.y1 + 12 and min(box.x1, shows.x1) - max(box.x0, shows.x0) >= 0.5 * box.width for box, line in lines)
            for box, line in lines:
                dist = distance(shows, box)
                if dist > 110 or (captioned and not shows.x0 <= (box.x0 + box.x1) / 2 <= shows.x1):
                    continue
                for book, e, toks, printed in names.hits(line):
                    cover = len(toks) / len(line)
                    if cover < 0.4 or (len(toks) == 1 and cover < 0.75):
                        continue
                    # Near where the entry says it is, unless the line is the whole name (a caption, say, in a gallery at the back)
                    exact = len(toks) >= 2 and cover >= 0.9
                    if printed and not exact:
                        if offset is None and cover < 0.7:
                            continue
                        if offset is not None and not (printed[0] + offset - 2 <= n <= printed[1] + offset + 2):
                            continue
                    score = dist + 60 * (1 - cover) - 2 * len(toks)
                    if best is None or score < best[0]:
                        best = (score, book, e)
            if best and best[1] not in SKIP and f"{best[1]}/{n}/{info['xref']}" not in SKIP:
                found.append({'book': best[1], 'file': f, 'page': n, 'xref': info['xref'], 'shows': shows, 'raw': raw, 'w': info['width'], 'entry': best[2], 'score': best[0]})
    # One picture made of overlapping images is one picture
    merged = []
    for m in sorted(found, key=lambda m: (m['page'], m['entry']['kind'], m['entry']['id'])):
        last = merged[-1] if merged else None
        if last and last['page'] == m['page'] and last['entry'] is m['entry'] and (last['shows'] & m['shows']).get_area() > 0.3 * min(last['shows'].get_area(), m['shows'].get_area()):
            if m['shows'].get_area() > last['shows'].get_area():
                last.update(shows=m['shows'], raw=m['raw'], w=m['w'], xref=m['xref'])
            continue
        merged.append(m)
    # An item's picture is the big one: a much smaller one by it on the same page is its maker's logo
    biggest = {}
    key = lambda m: (m['page'], m['entry']['kind'], m['entry']['id'])
    for m in merged:
        biggest[key(m)] = max(biggest.get(key(m), 0), m['shows'].get_area())
    merged = [m for m in merged if m['shows'].get_area() >= 0.5 * biggest[key(m)]]
    return merged, f'offset {offset}'


def render(library, m, docs):
    doc = docs.setdefault(m['file'], pymupdf.open(os.path.join(library, m['file'])))
    shows, raw = m['shows'], m['raw']
    clip = pymupdf.Rect(shows.x0 + 1, shows.y0 + 1, shows.x1 - 1, shows.y1 - 1)
    scale = min(max(m['w'] / max(raw.width, 1), 1.5), 4, MAX / max(clip.width, clip.height))
    pix = doc[m['page'] - 1].get_pixmap(clip=clip, matrix=pymupdf.Matrix(scale, scale), alpha=False)
    return Image.open(io.BytesIO(pix.tobytes('png')))


def sheet(path, items):
    """A contact sheet: each picture with its entry, to check by eye"""
    tile, cols = 150, 8
    rows = math.ceil(len(items) / cols)
    img = Image.new('RGB', (cols * tile, rows * (tile + 24)), 'black')
    draw = ImageDraw.Draw(img)
    for i, (label, pic) in enumerate(items):
        x, y = (i % cols) * tile, (i // cols) * (tile + 24)
        thumb = pic.copy()
        thumb.thumbnail((tile - 6, tile - 6))
        img.paste(thumb, (x + 3, y + 3))
        draw.text((x + 3, y + tile), label[:24], fill='yellow')
        draw.text((x + 3, y + tile + 11), label[24:48], fill='yellow')
    img.save(path)


def main(library, review=None, only=()):
    all_entries = entries()
    docs, counts, size, total = {}, Counter(), 0, 0
    # Corgo's 77 pictures are already there: count them so another book's add on after
    for kind in os.listdir(OUT):
        for file in os.listdir(os.path.join(OUT, kind)):
            if file.endswith('-c77.webp'):
                counts[f'{kind}/{file[:-5]}'] += 1
    files = {}
    for book, paths in BOOKS.items():
        for f in paths:
            files.setdefault(f, []).append(book)
    shown = {}
    for f, books in files.items():
        if only and not set(books) & set(only):
            continue
        matched, note = match_file(f, set(books), library, all_entries)
        kept = 0
        for m in matched:
            e = m['entry']
            key = f"{e['kind']}/{e['id']}"
            if counts[key] >= 4:
                continue
            counts[key] += 1
            pic = render(library, m, docs)
            path = os.path.join(OUT, e['kind'], e['id'] + ('' if counts[key] == 1 else f'~{counts[key]}') + '.webp')
            os.makedirs(os.path.dirname(path), exist_ok=True)
            pic.save(path, 'WEBP', quality=78, method=6)
            size += os.path.getsize(path)
            total += 1
            kept += 1
            shown.setdefault(m['book'], []).append((f"{m['page']}/{m['xref']} {e['name']}", pic))
        print(f'{os.path.basename(f)} ({", ".join(books)}): {kept} pictures, {note}', flush=True)
    if review:
        os.makedirs(review, exist_ok=True)
        for book, items in shown.items():
            sheet(os.path.join(review, f'{book}.png'), items)
    print(f'{total} pictures, {size / 1e6:.1f} MB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, sys.argv[3:])
