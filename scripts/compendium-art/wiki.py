"""Download the Cyberpunk Wiki pictures listed in wiki.json into assets/compendium-art.

wiki.json maps 'kind/id' to {"page": wiki page title, "image": picture URL}. An entry that
already has a picture from a book keeps it. Usage: python wiki.py <wiki.json> <assets/compendium-art>
"""
import io, json, sys, time, urllib.request
from pathlib import Path
from PIL import Image

picks = json.load(open(sys.argv[1], encoding='utf-8'))
out = Path(sys.argv[2])
for key, p in picks.items():
    kind, id_ = key.split('/', 1)
    dest = out / kind / f'{id_}.webp'
    if dest.exists():
        continue
    req = urllib.request.Request(p['image'], headers={'User-Agent': 'deadline-compendium/1.0', 'Referer': 'https://cyberpunk.fandom.com/'})
    for attempt in range(3):
        try:
            data = urllib.request.urlopen(req, timeout=60).read()
            break
        except Exception as e:
            print('retry', key, e); time.sleep(2)
    else:
        print('FAILED', key); continue
    im = Image.open(io.BytesIO(data))
    im = im.convert('RGBA') if im.mode in ('RGBA', 'LA', 'P') else im.convert('RGB')
    im.thumbnail((900, 900), Image.LANCZOS)
    dest.parent.mkdir(parents=True, exist_ok=True)
    im.save(dest, 'WEBP', quality=78, method=4)
    print('ok', key, im.size)
    time.sleep(0.3)
