"""Build type outlines from open-licensed fonts for raised architectural lettering."""
from pathlib import Path
import json,sys,re
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from io import BytesIO
base=Path('research/fonts')
def save_font():
 f=TTFont(base/'NotoSansKR.ttf',recalcTimestamp=False)
 s=allletters()
 opts=subset.Options()
 opts.layout_features=['kern','liga','locl']
 sub=subset.Subsetter(options=opts)
 sub.populate(text=s)
 sub.subset(f)
 f.flavor='woff2'
 f.save('public/assets/site.woff2')
def allletters():
 s=''.join(chr(i) for i in range(32,127))+'©↗×·㎡°–—“”동아일보 동아미디어센터 일민미술관 서울시청 남대문 광화문 우체국 교보생명 신문박물관 프레스센터 호텔코리아나 서울파이낸스센터 종로 청계광장 청계천 모전교 세종대로 고종 즉위 사십년 칭경 기념비전 시청 삼거리 무교동 서린동 새문안로 한국무역보험공사 청계빌딩 광화문역 조선 한국프레스센터 파이낸스 관광안내소 채널 뉴스 오픈스튜디오 대한제국大韓光武高宗東亞日報'
 for name in ['src','tools/model']:
  for path in Path(name).glob('*'):
   if path.suffix in ('.js','.html','.mjs','.css','.ts'):s+=path.read_text('utf8')
 for page in ['index.html','public/example.html']:
  if Path(page).exists():s+=Path(page).read_text('utf8')
 return ''.join(sorted(set(s+'광화문우체국 한국무역보험공사 고종즉위사십년칭경기념비 비전 일민미술관 교보문고 SK서린빌딩 청계천로 세종대로 종로 청계광장 시청 무교로 종각 광화문역 입구 일방통행 정지 버스전용 서울역 숭례문 안국동 독립문 서대문 신촌 방향 다동길 효령빌딩 교보생명 대한제국 신문박물관 프레스센터 한국경제 더케이트윈타워 피난 신호등 문화 정부서울청사 세종문화회관 이순신장군광장 이마 현대해상 서린동 광화문사거리 도로원표 서린동 서울시청 동아일보 서울신문사 서울특별시의회 다산콜센터 서울파이낸스센터 코리아나호텔 서울특별시 중구 종로구 서울역사박물관 광화문빌딩 PRESS CENTER café imA')) )
class P(BasePen):
 def __init__(self,gs,n):
  super().__init__(gs)
  self.cmds=[];self.n=n
 def add(self,op,*args):self.cmds.append([op]+[round(x/self.n,6) for pt in args for x in pt])
 def _moveTo(self,p):self.add('moveTo',p)
 def _lineTo(self,p):self.add('lineTo',p)
 def _curveToOne(self,a,b,c):self.add('bezierCurveTo',a,b,c)
 def _qCurveToOne(self,a,b):self.add('quadraticCurveTo',a,b)
 def _closePath(self):self.add('closePath')
def go():
 out={}
 for font,file in (('sans','NotoSansKR.ttf'),('serif','NanumMyeongjo.ttf')):
  f=TTFont(base/file)
  gs=f.getGlyphSet(location={'wght':730} if font=='sans' else None)
  cm=f.getBestCmap()
  od={}
  for c in allletters():
   if ord(c) not in cm or c.isspace():continue
   gl=gs[cm[ord(c)]]
   pen=P(gs,f['head'].unitsPerEm)
   gl.draw(pen)
   if pen.cmds:od[c]=dict(w=round(gl.width/pen.n,5),cmds=pen.cmds)
  out[font]=od
 Path('data/type.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),'utf8')
 print('Glyphs',len(out['sans']),len(out['serif']))
 save_font()
if __name__=='__main__':go()
