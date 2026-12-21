"""Generate the shared event UI font with fonttools[woff]. Run from the repository root."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

here = Path(__file__).resolve().parent
root = here.parents[2]
base = root / 'source'
font = TTFont(base / 'input/NotoSansKR.ttf', recalcTimestamp=False)
# Keep the regular studio and viewer glyphs, plus the event text injected
# after the normal font build (home, translated controls, tooltips and signs).
points = set()
for f in ('art/Seoul.woff2', '3d/assets/site.woff2'):
    with TTFont(base / 'public' / f) as old:
        points.update(old.getBestCmap())

files = [base / 'index.html', root / 'architecture/viewer/index.html', base / 'tools/cache-client.js']
for folder in (base / 'src', root / 'architecture/viewer/src', here.parent):
    files.extend(p for p in folder.rglob('*') if p.suffix in {'.css', '.js', '.json', '.mjs', '.html'})
for p in files:
    points.update(ord(c) for c in set(p.read_text('utf-8')) if '\uac00' <= c <= '\ud7a3' or '\u3131' <= c <= '\u318e')
points.update(range(32, 127))
missing = points.difference(font.getBestCmap())
assert not missing, missing

options = subset.Options()
options.layout_features = ['kern', 'liga', 'locl']
pack = subset.Subsetter(options=options)
pack.populate(unicodes=sorted(points))
pack.subset(font)
font.flavor = 'woff2'
out = here / 'DotsUI.woff2'
font.save(out)
with TTFont(out) as built:
    assert not points.difference(built.getBestCmap())
    assert any(a.axisTag == 'wght' and a.minValue <= 100 and a.maxValue >= 900 for a in built['fvar'].axes)
print(len(points), 'code points,', out.stat().st_size, 'bytes')
