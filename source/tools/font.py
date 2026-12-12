"""Subset the redistributable Noto Sans KR typeface for the studio controls."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools import subset
font=TTFont('input/NotoSansKR.ttf',recalcTimestamp=False)
chars="".join(chr(i)for i in range(32,127))+'×·•…↗↑↓·—–©←→⟶＋−'
for f in [Path('index.html'),*Path('src').glob('*')]:
 if f.is_file() and f.suffix in ('.html','.js','.css','.json'):chars+=f.read_text('utf-8')
opts=subset.Options()
opts.layout_features=['kern','liga','locl']
sub=subset.Subsetter(options=opts)
sub.populate(text=''.join(sorted(set(chars))))
sub.subset(font)
font.flavor='woff2'
Path('public/art').mkdir(exist_ok=True,parents=True)
font.save('public/art/Seoul.woff2')
print('Web font',Path('public/art/Seoul.woff2').stat().st_size)

