"""Prepare the 200 m site with a full-building edge policy. OSM derivative, ODbL 1.0."""
from runpy import run_path
from pathlib import Path
globals().update({k:v for k,v in run_path(str(Path(__file__).parent/'site.py')).items() if not k.startswith('__')})
import random
from shapely.geometry import LinearRing,MultiPolygon
from shapely.geometry.polygon import orient
from shapely import make_valid, get_parts
from shapely.ops import substring
from PIL import Image,ImageDraw,ImageFont
random.seed(452)
origin=Point(0,0)
R=200
def as_polys(sh,minArea=.025):
 if sh.geom_type=='Polygon':
  if sh.area>minArea:yield orient(sh,sign=-1)
 elif sh.geom_type in ('MultiPolygon','GeometryCollection'):
  for part in sh.geoms:yield from as_polys(part,minArea)
def as_lines(sh,length=.025):
 if sh.geom_type in ('LineString','LinearRing'):
  if sh.length>length:yield sh
 elif sh.geom_type in ('MultiLineString','GeometryCollection'):
  for part in sh.geoms:yield from as_lines(part,length)
def outline(poly):return p2(list(poly.exterior.coords)[:-1],3)
def dump_poly(polys,eps=.011):
 return [[outline(p),*[p2(list(i.coords)[:-1],3) for i in p.interiors if Polygon(i).area>.02]] for p in as_polys(polys.simplify(eps))]
def dump_lines(sh,eps=.011):return [p2(l.simplify(eps).coords,3) for l in as_lines(sh,.08)]
def shift(sh,dx,dz):return affinity.translate(sh,xoff=dx,yoff=dz)
def rotated(sh,deg):return affinity.rotate(sh,deg,origin=(0,0))
def channel(sh):return shift(rotated(sh,degrees(.058)),66.68,34.52)
def oriented(x,z,w,h,theta=0):return shift(rotated(box(-w/2,-h/2,w/2,h/2),theta),x,z)
def roadpoly(pts,r):return LineString(pts).buffer(r,cap_style=2,join_style=1)
def areas(lst):
 return union_all([p.buffer(0)for p in lst])
def expand(poly,a,b=0):return poly.buffer(a,quad_segs=6).buffer(-a+b,quad_segs=6)
def clip_dist(d):return origin.buffer(d,quad_segs=144)
def traffic(t):
 return t.get('highway') in ['primary','secondary','tertiary','primary_link','secondary_link','residential','busway','service']
features={i:(t,c,shapes(c)) for i,t,c in ways()}
def shape(i):return features[i][2]
primary={223166193,141779172}
# 1126008672 is the roof perimeter of the same heritage pavilion as 1203377868.
# The tiny roof over metro exit 4 belongs to the dedicated entrance model.
skip={1126008672,1126008677}
extras={1222776680,1222776681,1222775674,1222775675}
types={
141957147:'post',141957172:'kyobo',141957173:'sk',141957150:'insurance',332565589:'cheonggye11',
142096705:'gwanghwamun',332565592:'sfc',332565595:'premier',332565598:'arch',233593617:'press',
377289798:'koreana',506252766:'dtower',1203377868:'pavilion',233593643:'apart',223418692:'council',
142096702:'hyundai',487584793:'stone',551917142:'sekwang',263587835:'pressWest',
1215689851:'info',1215689854:'police',1002205229:'narrow'
}
heightfix={1215689859:11.6,1215689858:8.2,1215689851:4.1,1215689854:6.9,263587835:38,233593617:86.4,
 223418692:20.5,487584793:12.7,1216346304:22.8,1415324506:43.5,518561408:18.9,518561409:29,518561406:13.5,
 1216351375:18.6,518561405:34,1350660485:3.3,1551642466:3.1,1216346303:17.8}
levelsfix={223418692:4,263587835:10,487584793:3,1215689859:3,1215689858:2,1215689851:1,1215689854:2}
builds=[];built=[];ids200=set()
for i,(t,c,s) in features.items():
 if 'building' not in t or s.geom_type!='Polygon' or s.distance(origin)>R:continue
 ids200.add(i)
 if i in skip|primary:continue
 if i==141957147:s=box(-7.09,-56.99,40.34,-17.51)
 if i==1203377868:s=shape(1126008672).convex_hull
 if i==1215689859:s=s.buffer(-.08)
 if not s.is_valid:s=s.buffer(0)
 p=orient(s.simplify(.112),sign=-1)
 built.append(p)
 nm=t.get('name:ko',t.get('name','')).replace('보혐','보험')
 h=minf(t,'height');levels=minf(t,'building:levels')
 tag='osm' if h else 'levels' if levels else 'estimated'
 if not h:h=heightfix.get(i,(levels*3.72+2.8 if levels else random.choice([7.5,10.3,12.8,14.6,17.2]) if s.area<140 else random.choice([16.3,17.9,20.4,26.6])))
 if not levels:levels=levelsfix.get(i,max(1,round(h/3.91)))
 b={'id':i,'name':nm,'outline':outline(p),'h':h,'floors':int(levels),'source':tag,'kind':types.get(i,'infill'),'range':round(s.distance(origin),2)}
 if i==506252766:b['parts']=[dict(id=j,outline=outline(orient(shape(j),-1)),h=minf(features[j][0],'height'),floors=int(minf(features[j][0],'building:levels')))for j in sorted(extras)]
 builds.append(b)
builds.sort(key=lambda b:b['range'])
hero1=shift(rotated(areas([Point(0,0).buffer(8.39),Polygon([(0,8.21),(48,8.15),(48,-4.16),(43.8,-4.16),(43.8,-10.41),(35.86,-11.75),(0,-7.7)])]),degrees(.0875)),-7.19,-5.62)
hero2=areas([box(-27.24,-58.96,-8.45,-21.32),Polygon([(-24.6,-21.47),(-21.4,-18.9),(-14.35,-15.47),(-8.9,-15.47),(-8.9,-21.4)])])
built.extend([hero1,hero2])
buildArea=areas(built)
# Smooth perimeter extended only for complete parcels. The inspection ring remains exactly 200 m.
base=expand(areas([clip_dist(204)]+[b.buffer(4.8,quad_segs=5)for b in built]),10.3).simplify(.08)
# Deck, two-level channel, southern ramp and subway wells are actual cuts in the terrain.
water=channel(areas([box(0,-9.75,180,9.75),box(-49.3,6.56,1,9.75)]))
bridge=channel(box(52.05,-9.95,79.55,9.95))
subway=[[-34.09,-35.8,-.4,5],[-30.35,-140.54,0,4],[-105.12,-36.06,1,6],[-113.64,-111.11,89,7]]
shafts=areas([oriented(x,z,4.11,9.49,degrees) for x,z,degrees,_ in subway])
site=base.difference(areas([water,shafts]))
# Continuous carriageways respect mapped lane centrelines. At major junctions the
# centre lines alone leave gaps between carriageways, so bridge them with medians.
mainNorth=[(-51.3,-256),(-53.42,-191.4),(-55.17,-146.21),(-55.26,-111.36),(-57.12,-89.02),(-58.21,-73.39)]
mainSouth=[(-58.21,-73.41),(-58.97,-56.1),(-59.74,-17.28),(-59.25,47.28),(-58.35,118.96),(-57.18,171.1),(-55.91,225),(-55.1,280)]
# Manually reconstructed kerb lines. The southbound lanes flare at the bypass
# and the hotel side has separate lay-bys. The NE corner has no separate island.
westEdge=[(-64,-258),(-66.28,-191.4),(-67.88,-146.21),(-68.13,-118.2),
 (-69.61,-113.18),(-70.02,-107.81),(-70.52,-104.53),(-72.18,-101.91),
 (-75.17,-99.27),(-79.92,-96.7),(-85.41,-94.89),(-84,-86.24),
 (-72.87,-67.1),(-72.69,-53.75),(-74.26,-50.16),(-77.8,-44.3),
 (-79.66,-39.74),(-79.81,-19),(-78.3,16),(-77.44,47),(-76.31,90.1),
 (-78.73,96.4),(-79.2,100.4),(-78.73,109.23),(-77.15,112.16),(-74.61,114.8),
 (-73.85,120.15),(-73.7,124.01),(-75.3,127.1),(-77.27,130.41),(-76.96,140.2),
 (-75.21,143.44),(-73.05,146.62),(-72.92,154),(-73.68,158),(-76.29,160.88),
 (-75.77,173),(-72.91,178.16),(-71.62,218),(-70.91,276)]
eastEdge=[(-38.65,-258),(-40.63,-190),(-42.05,-146),(-42.48,-111),(-42.08,-105.8),
 (-40.67,-102),(-38.15,-99),(-34.87,-96.91),(-28.1,-94.31),(-27.06,-72.4),
 (-43.36,-65.49),(-43,-39),(-43.85,-17.03),(-43.14,47.3),(-42.3,117.4),(-41.48,174.96),(-40.04,276)]
sejong=Polygon(westEdge+eastEdge[::-1]).buffer(0)
eastwest=[(-270,-75.03),(-200,-79.32),(-110,-80.31),(-65,-81.08),(-19,-81.27),(54,-80.93),(133,-80.4),(190,-80.24),(250,-80.02)]
jongno=roadpoly(eastwest,14.03)
northCreek=[(-51.4,-15),(-40.9,1.1),(-34.7,6.9),(-28.7,9.7),(-17.9,10.6),(7.6,12.7),(54.3,16.2),(59.1,16.7),(121.3,20.3),(133.1,20.3),(145.1,21.3),(186.1,23.9),(259,29.87)]
southCreek=[(-50.9,65.9),(-48.4,56.6),(-46.6,54.3),(-29.5,41.7),(-19.3,43.),(7.9,45.1),(118.8,54.7),(131.2,55.9),(142,57.3),(178.1,60.5),(220,63.96)]
mugyo=[(136.25,-81.2),(134.38,-28.5),(133.1,20.3),(131.2,55.9),(129.6,93.9),(128.7,150.5),(125,217)]
roads=[sejong,jongno,roadpoly(northCreek,3.72),roadpoly(southCreek,3.64),roadpoly(mugyo,3.95)]
extra=[];sideStreets=[]
for i,(t,c,s) in features.items():
 if not traffic(t) or s.distance(base)>1 or s.geom_type!='LineString':continue
 typ=t['highway']
 if typ in ('primary','secondary','busway') or i in (620634302,536153617,536153619):continue
 if typ=='primary_link':
  if i==184083127:
   s=LineString([(-201.9,-70.3),(-178,-62.67),(-149,-60.99),(-130,-58.79),(-112,-56.92),(-100.7,-55.82),(-94.87,-55.21),(-89.13,-54.31),(-84.62,-52.78),(-81.21,-50.27),(-78.56,-47.41),(-76.22,-43.64),(-74.31,-38.71),(-71.5,-26.55)])
   w=3.987
  else:
   s=LineString([(-48.24,-35.73),(-44.46,-42.77),(-39.12,-52.39),(-34.52,-58.46),(-30.16,-63.8),(-21.4,-73.98)])
   w=2.716
 elif typ=='secondary_link':w=2.44
 elif typ=='service':w=2.05
 elif typ=='residential':w=3.35 if minf(t,'lanes')==2 or t.get('oneway')!='yes' else 2.82
 else:w=3.68
 extra.append(s.buffer(w))
 sideStreets.append((i,t,s,w))
# Place short service access roads towards inner-block parking bays.
roads+=extra
roadAll=expand(areas(roads),2.64).difference(buildArea.buffer(.6))
median=areas([oriented(-115.97,-80.6,63.36,3.04,-.73),oriented(48.06,-80.92,162.32,2.826,.247),oriented(169.18,-80.23,45.6,2.61,.093)]).buffer(-.42).buffer(.42)
roadAll=roadAll.difference(median)
road=roadAll.intersection(site.union(bridge))
sidewalk=site.difference(road)
curb=sidewalk.boundary.intersection(road.boundary.buffer(.038)).difference(water.buffer(.15))
curbline=roadAll.boundary.intersection(base.buffer(-.04)).difference(water.buffer(.12))
plaza=shape(258898493).buffer(0).intersection(sidewalk)
mainPath=areas([oriented(-80.5,-161,17,118,-3.4),oriented(-90,-164,14,118,-3.4)]).intersection(sidewalk)
shopping=[s for i,(t,c,s) in features.items()if t.get('highway')=='pedestrian' and t.get('area')=='yes' and s.geom_type=='Polygon' and s.intersects(base)]
walk=areas(shopping+[mainPath]).intersection(sidewalk)

# Road paint geometry, clipped at intersections and crosswalks.
white=[];yellow=[];blue=[];rose=[];xings=[];stops=[];arrows=[]
def stripe(sh,out,width,start=0,interval=0,length=0):
 for l in as_lines(sh):
  if not interval:out.append(l.buffer(width/2,cap_style=2))
  else:
   t=start
   while t<l.length:
    if l.length>t+.18:
     s=substring(l,t,min(l.length,t+length))
     out.append(s.buffer(width/2,cap_style=2))
    t+=interval
def lane(path,offset):return LineString(path).offset_curve(offset,join_style=1)
def lineset(path,n,w,two=True,cycle=False):
 # n is the count on each side or over the full width of a one-way street.
 length=n*w
 if two:
  for d in [.153,-.153]:stripe(lane(path,d),yellow,.125)
  offsets=[w*i for i in range(-n+1,n) if i!=0]
 else:offsets=[w*i-n*w/2 for i in range(1,n)]
 for d in offsets:stripe(lane(path,d),white,.133,1.73,7.05,3.37)
 for d in [-1,1]:stripe(lane(path,d*((length if two else length/2)-.17)),yellow if two else white,.118)
 if cycle:
  for d in [-1,1]:stripe(lane(path,d*(length-w+.09)),blue,.131)
lineset(mainSouth,5,3.127,True,True)
lineset(mainNorth,4,3.143,True,True)
for s in [1,-1]:
 for pos in [4.554,7.674,10.794]:
  stripe(lane(eastwest,s*pos),white,.118,1.46,7.04,3.432)
 stripe(lane(eastwest,s*4.81),blue,.141)
 stripe(lane(eastwest,s*1.559),yellow,.133)
 stripe(lane(eastwest,s*13.73),yellow,.142)
lineset(northCreek,2,3.57,False);lineset(southCreek,2,3.48,False)
lineset(mugyo,2,3.812,False)
for i,t,s,w in sideStreets:
 if w>=3.2 and t.get('oneway')!='yes':stripe(s,yellow,.119)
 if t.get('highway')in ('primary_link','secondary_link'):
  if i==184083127:stripe(s,white,.118,0,6.25,2.84)
  for d in [-1,1]:stripe(s.offset_curve(d*(w-.28)),white,.12)
stripe(lane(mainSouth,-7.87),rose,.44,.02,13.47,7.17)
stripe(lane(mainNorth,-7.95),rose,.41,.23,13.55,7.13)
masks=areas([box(-76.12,-99.6,-41.3,-65.1),box(130.8,-94,140,-65),box(-46.4,-8,-28.8,56.7),box(128.6,15.66,137.21,24.8),box(125.6,51.64,137.61,61.06),box(51.1,11.4,57.6,19.5),box(-62,150,-40.26,164.08)])
for i,(t,c,s) in features.items():
 if t.get('footway')=='crossing' and s.distance(origin)<201:
  width=6.35 if i in {1208512903,1208512905,1053334032,1084408275} else 3.61 if s.length<14 else 4.51
  if i==1208512905:s=LineString([(-38.84,-98),(-39.1,-63.8)])
  if i==1053334032:s=LineString([(-79.1,-101),(-79.17,-64.93)])
  if i==378453710:s=LineString([(-39.8,-62.64),(-29.81,-54.88)]);width=4.46
  if i==1217116837:s=LineString([(-81.94,-57.15),(-89.051,-47.51)]);width=6.312
  if i==1084408275:s=LineString([(-74.03,-103.7),(-39,-103.81)])
  xings.append((s,width))
xings.append((LineString([(-122.84,-93.44),(-116.04,-99.01)]),3.56))
for a,b in [((54.06,10.46),(54.68,22.03)),((121.69,15.32),(121.15,26.02)),((145.27,16.58),(144.51,26.51)),((-38,156.3),(-35.25,164.91))]:
 xings.append((LineString([a,b]),3.77))
for s,width in xings:
 originpad=s.buffer(width*.5+.82,cap_style=2)
 masks=masks.union(originpad)
 for line in as_lines(s.intersection(road.buffer(-.091))):
  count=max(1,round(line.length/.93))
  for i in range(count):
   a=substring(line,(i+.17)/count,(i+.712)/count,normalized=True)
   shapeBar=a.buffer(width/2,cap_style=2)
   if width>5.65:shapeBar=shapeBar.difference(line.buffer(.249))
   stops.append(shapeBar)
for a,b in [
 ((-71,-109),(-54.97,-108.89)),((-59.92,-57.68),(-43.77,-57.68)),
 ((-33.93,-95.25),(-33.93,-81.2)),((-84.64,-81),(-84.6,-66.78)),
 ((-13.36,7.37),(-13.84,14.6)),((-24.02,38.61),(-24.69,45.95)),
 ((125.1,17.09),(124.6,23.7)),((115.49,50.9),(114.81,57.86)),((126.48,71.51),(134.14,71.64)),
 ((146.44,53.76),(145.63,60.97)),((149.08,17.43),(148.75,25.13))
]:stops.append(LineString([a,b]).buffer(.233,cap_style=2))
def paint(lista,exclude=True):
 v=union_all(lista)
 if exclude:v=v.difference(masks)
 return v.intersection(road.buffer(-.023))
guides=[];pinkGuides=[];blueGuides=[]
for x1,x2 in [(-71.13,-63.37),(-67.87,-60.07),(-64.53,-56.81),(-61.21,-53.7)]:
 stripe(LineString([(x1,-64.18),(x2,-101.91)]),guides,.134,0,3.51,1.41)
for x in [-55.44,-52.27,-49.13,-46.03]:
 stripe(LineString([(x,-65.54),(x+1.79,-100.75)]),guides,.134,0,3.51,1.41)
for z in [-91.51,-88.29,-85.21,-76.74,-73.61,-70.203]:
 stripe(LineString([(-75.36,z),(-42.8,z+.28)]),guides,.106,.35,3.2,1.23)
for i in range(3):
 stripe(LineString([(-67.221+i*3.31,-64.12),(-60.43+i*3.46,-102.6)]),blueGuides,.262)
for i in range(2):stripe(LineString([(-51.174+i*3.363,-65.15),(-49.335+i*3.424,-101.9)]),pinkGuides,.284)
for j in range(14):
 x=-145.93+j*1.541
 stripe(LineString([(x,-65.19),(x-3.38,-60.611),(x,-57.375)]),guides,.151)
stripe(LineString([(-147,-65.54),(-119,-65.27),(-112.42,-63.798),(-111.97,-59.014),(-117.84,-56.752),(-147,-56.978)]),guides,.161)
painted={'white':dump_poly(paint(white).union(paint(guides,False))),'yellow':dump_poly(paint(yellow)),'pink':dump_poly(paint(rose).union(paint(pinkGuides,False))),'blue':dump_poly(paint(blue).union(paint(blueGuides,False))),'crossing':dump_poly(paint(stops,False))}
def arrow(x,z,deg,mode=0):
 if road.contains(Point(x,z)) and hypot(x,z)<200:arrows.append([x,z,deg,mode])
for z,x in [(139,-58.3),(86,-58.88),(12,-59.64),(-48,-59.25)]:
 for i in range(5):arrow(round(x+(i+.5)*3.13,2),z,-90,i==0 and -1 if z==-48 else 0)
for z,x in [(-119,-55),(-34.4,-59.37),(31,-59.19),(99,-58.5),(145,-57.74)]:
 for i in range(4 if z< -105 else 5):arrow(round(x-(i+.5)*3.126,2),z,90,-1 if i==0 and z<-105 else 0)
for x in [-154,-96.7,19,87,116,169]:
 for k in range(1,4):arrow(x,-81.12+3.4*(k+.5),0,1 if k==3 and x==-96.7 else 0)
for x in [-102,-22,31,108,161]:
 for k in range(1,4):arrow(x,-80.8-3.4*(k+.5),180,1 if k==3 and x==-22 else 0)
for x in [0,34,98,165]:
 for k in [-1.73,1.73]:
  arrow(x,12.095+x*.065+k,184)
  arrow(x,44.3+x*.091+k,5)
for z in [98,13,-36,-57]:arrow(132+.0-z*.045,z,-88)
# Gardens, verges, courtyards, Seoul street trees. Supplement point-poor OSM data
# with authored rows. Always keep trunk centres out of mapped structures/roads.
parcels=[s for i,(t,c,s) in features.items()if (t.get('landuse')=='grass' or t.get('leisure')in ['garden','park']) and s.geom_type=='Polygon' and s.intersects(base)]
for x,z,w,h,a in [
 (-30.4,78,10,43,0),(-32.81,108,10.46,18,0),(-20.1,62.39,17.58,12.54,4),(-12.27,71.64,13.68,9.56,0),(-98,4.47,5.73,64,0),(-113.58,5.23,10.54,59,-1),
 (-100.3,61.67,17.22,8.42,1),(-106.6,74.67,12,11,5),(-91.2,84.83,11.66,10,-1),
 (-29.16,9.39,9.67,1.47,25),(10,55.43,11.15,3.5,2),(38.51,57.54,33.11,2,4),
 (-121,-48,15.44,6.5,0),(-152,-46,29.166,7.58,0),(-112.3,-118.8,12.6,6,0),(36.82,-119.25,8.6,16.71,2),
 (77,-168.1,4.56,74,0),(17.51,-5.6,6.1,2.1,0),(-21.44,-3.28,6.7,3.465,-6),
 (28.16,29.741,7.7,2,1),(9.875,35.355,9.485,1.72,4),(-28.33,178.4,9,5.1,0),
 (161,23,37,2.2,2),(165,-58,29.44,2,0),(108.1,-59.57,24,1.56,1),
 (158,-46,7.1,15.2,2),(71,59.25,16.04,2.62,5),(107,108.4,9.5,5.6,0)
]:
 parcels.append(oriented(x,z,w,h,a).buffer(.557,quad_segs=4))
for z in [-145,-178]:
 parcels.append(oriented(-111.5,z,16.11,30.44,-3).buffer(1.2))
parcels+=[oriented(-81.17,118.82,7.78,10.86,-1.93).buffer(1.18),oriented(-81.17,149.24,7.88,10.37,-1.93).buffer(.94),oriented(-102,-62.03,13.18,3.212,1.7).buffer(.62)]
gardens=expand(areas(parcels),.24).intersection(sidewalk.buffer(-.285)).difference(buildArea.buffer(1.68)).difference(water.buffer(1.52)).buffer(-.2).buffer(.2)
parking=areas([s for i,(t,c,s) in features.items()if t.get('amenity')=='parking' and s.geom_type=='Polygon']).intersection(sidewalk).difference(gardens).difference(buildArea)
track=areas([s.buffer(.866,cap_style=2) for i,(t,c,s) in features.items() if t.get('highway')=='cycleway' and s.intersects(base)]).intersection(sidewalk.buffer(-.116)).difference(gardens.union(buildArea.buffer(.61)))
track=track.difference(box(-107,90,-63,186))
tourLine=LineString([(-83.45,89.92),(-84.37,101.56),(-84.21,112.4),(-85.94,115.7),(-86.09,124.35),(-84.22,128.41),(-84.001,140.12),(-86.4,146.23),(-86.4,153.6),(-83.69,158.54),(-81.5,172.79),(-80.76,186.1)])
track=track.union(tourLine.buffer(.807).intersection(sidewalk).difference(gardens))
track=track.difference(median)
places=areas([oriented(-78.98,-133.71,6.56,23.7,.56),oriented(-77.15,-116.26,3.77,11.83,.48)])
gardens=gardens.difference(places.buffer(.47))
from shapely import segmentize,constrained_delaunay_triangles
crossCuts=[]
for s,w in xings:
 footprint=s.buffer(w*.5+.25,cap_style=3).intersection(road.buffer(1.868)).intersection(sidewalk)
 crossCuts+=list(as_polys(footprint,.29))
ramps=areas(crossCuts).difference(shafts.buffer(.29))
def tessellate(geom):
 tris=[]
 for p in as_polys(geom,.008):
  for tri in get_parts(constrained_delaunay_triangles(segmentize(p,.464))):
   tris.append([[round(x,4),round(.016+.143*min(1,road.distance(Point(x,z))/1.58),5),round(z,4)]for x,z in list(tri.exterior.coords)[:3]])
 return tris
rampTris=tessellate(ramps)
strips=road.buffer(1.41).boundary.intersection(ramps.buffer(-.07))
curbline=curbline.difference(ramps.buffer(.077))
gardens=gardens.difference(ramps.buffer(.083))
track=track.difference(ramps)
plaza=plaza.difference(ramps)
walk=walk.difference(ramps)
sidewalkSurface=sidewalk.difference(ramps)
detailArea=areas([box(-118.84,-161.05,-66.82,-94.76),box(-91.41,98.01,-72.43,173.29),box(-96.5,-68,-71.89,-47.15)])
tileMask=detailArea.intersection(sidewalkSurface.buffer(-.12)).difference(areas([buildArea.buffer(.11),gardens.buffer(.123),track.buffer(.024),shafts.buffer(.12),places]))
tileRegions=dump_poly(tileMask,.064)
trees=[];rng=random.Random(8720)
available=sidewalk.buffer(-.797).difference(buildArea.buffer(2.209)).difference(water.buffer(.76)).difference(shafts.buffer(1.18)).difference(bridge).intersection(base.buffer(-1.13)).difference(median.buffer(1)).difference(places.buffer(1.42)).difference(ramps.buffer(.613))
def tree(x,z,height=10,kind=None,width=1,dmin=4.44,src='authored'):
 if not available.contains(Point(x,z)) or hypot(x+1.88,z-29)<6.98 or any(hypot(t[0]-x,t[1]-z)<dmin for t in trees):return
 if -29<x< -20 and -56<z< -22:return
 if -96<x< -68 and -177<z< -153:return
 if not kind:kind=rng.choice(['zelkova','ginkgo','plane','plane'])
 trees.append([round(x,2),round(z,2),kind,round(height,2),round(width,2),src])
def row(a,b,step=9.5,h=10,kind=None,dx=.43):
 L=hypot(b[0]-a[0],b[1]-a[1])
 n=max(1,round(L/step))
 for j in range(n+1):
  u=j/n
  x=a[0]*(1-u)+b[0]*u+rng.uniform(-dx,dx)
  z=a[1]*(1-u)+b[1]*u+rng.uniform(-dx,dx)
  tree(x,z,h*rng.uniform(.866,1.131),kind,rng.uniform(.84,1.11))
for i,t in nodeTags.items():
 if t.get('natural')=='tree':tree(*nodes[i],9.05,None,1,3.35,'osm')
for x,z,h,kind in [(-21.05,-3,10,'pine'),(-17.33,.58,8.31,'pine'),(-27.85,-12.63,8.11,'pine'),(-20.04,-8.28,9.8,'pine'),(-30.67,-28.18,6.32,'zelkova'),(-30.31,-49.91,5.64,'zelkova'),(-35.03,-23.06,10,'plane'),(-21.46,31.8,8.27,'plane'),(-25.467,22.036,7.05,'ginkgo')]:
 tree(x,z,h,kind,1.03,3.95)
for a,b,step,h,k in [
 ((-39.578,-41.1),(-40.663,-1.8),8.5,9.2,'ginkgo'),((-41,63),(-40.64,184),9.3,10.53,None),
 ((-83,-43),(-83,37),10.5,11.52,None),((-82.3,52),(-75,198),9.5,10.8,'plane'),
 ((-97,-118),(-103,-184),7.6,10.1,None),((-99.3,-114),(-105.1,-162),9.1,8.2,'zelkova'),
 ((-34.8,-118),(-32.7,-188),9.35,10.81,None),((-20,-106),(-15.4,-191),9.75,9.34,'pine'),
 ((-13.5,-63.57),(176,-63.06),8.77,9.84,'ginkgo'),((-30.47,-98.89),(175,-98.76),9.6,10.88,None),
 ((-95.1,-61.28),(-182.6,-55.31),9.3,11.21,None),((-93.54,-102),(-180.71,-99.88),8.32,9.86,'plane'),
 ((-10.4,6.9),(121,14.72),9.7,7.5,'pine'),((0,50.87),(118,61.37),9.48,10.1,'plane'),
 ((72.4,23.35),(114,25.87),8.88,8.05,'zelkova'),((79.37,46.36),(113.55,48.68),8.88,8.97,'zelkova'),
 ((150.7,28.29),(199,30.77),7.34,9.05,'ginkgo'),((148.49,51.37),(198.2,55.48),8.44,9.91,'plane'),
 ((146.5,63.2),(192.36,67.87),8.6,10.4,None),((126.83,3),(128.32,-56),9.85,9.74,'ginkgo'),
 ((124.35,69.73),(120.32,149.39),9.81,9.03,None),((137.7,71.9),(135.32,143.71),10.94,8.65,None),
 ((-115.34,-37),(-115.54,38),8.55,11.3,None),((-96.4,-29),(-96.71,36),8.65,10,None),
 ((-140,43),(-97.22,42.2),7.5,7.53,None),((-135,52.61),(-91,92.21),8.1,8.36,None),
 ((14.27,85.65),(116.74,89.74),10.5,7.891,'zelkova'),((20,99.322),(111.21,102.13),11.7,8.37,None),
 ((-19,149),(121,146.38),11.52,8.49,None),((-124.25,110),(-118.53,172),8.86,11.9,'plane')
]:row(a,b,step,h,k)
for p in as_polys(gardens,35):
 minx,minz,maxx,maxz=p.bounds
 for i in range(round(p.area/19)):
  x=rng.uniform(minx,maxx);z=rng.uniform(minz,maxz)
  if p.contains(Point(x,z)):tree(x,z,rng.uniform(5.55,10.6),None,rng.uniform(.71,1.07),4.93)

# Keep tree grilles clear of the cycleway, tactile strip and platform canopies.
stopsLayout=[[-81.823,-2.071,-90],[-79.726,68.57,-90],[-79.914,82.778,-90],[-39.931,117.51,90],[-166.64,-56.2,180]]
stationSpace=areas([oriented(x,z,10.1,3.96,a) for x,z,a in stopsLayout])
keepClear=areas([stationSpace,track.buffer(.775),oriented(12,-61.1,85,1.66),oriented(89.7,-61.1,56,1.66)])
from shapely.prepared import prep
room=prep(available.buffer(-.065).difference(keepClear))
for j,t in enumerate(trees):
 x,z=t[:2]
 if not keepClear.contains(Point(x,z)):continue
 options=[]
 if -65<z< -62:options.append((x,-65.779+.00456*x))
 for radius in [.48,.85,1.19,1.52,1.89,2.14,2.56,2.85,3.44,3.97,4.51,5.6]:
  for pos in range(16):
   a=pos*pi/8
   options.append((x+radius*cos(a),z+radius*sin(a)))
 for xx,zz in options:
  pt=Point(xx,zz)
  if room.contains(pt) and not any(hypot(other[0]-xx,other[1]-zz)<3.86 for q,other in enumerate(trees)if j!=q):
   t[0],t[1]=round(xx,3),round(zz,3);break
print('Remaining cycle / shelter conflicts',sum(1 for t in trees if keepClear.contains(Point(*t[:2]))))
# WGS84-derived metric coordinates. No OSM edit usernames, external IDs other
# than the feature identifiers, or source photographs in the web payload.
used={'attribution':'© OpenStreetMap contributors','license':'ODbL 1.0','source':'https://www.openstreetmap.org/copyright',
 'origin':{'latitude':lat,'longitude':lon,'projection':'WGS84 local AEQD','axes':['east','south'],'units':'m','radius':R},
 'buildings':builds,'primary':list(primary),'pavilionSubparts':list(skip),'footprintsInRange':sorted(ids200),
 'base':dump_poly(base),'ground':dump_poly(site),'road':dump_poly(road),'curb':dump_lines(curbline),
 'sidewalk':dump_poly(sidewalk),'raisedSidewalk':dump_poly(sidewalkSurface),'ramps':rampTris,'rampTactile':dump_lines(strips),'median':dump_poly(median),'tileRegions':tileRegions,'plaza':dump_poly(plaza),'pedestrian':dump_poly(walk),
 'soil':dump_poly(gardens),'parking':dump_poly(parking),'cycle':dump_poly(track),
 'paint':painted,'arrows':arrows,'trees':trees,'subway':subway,
 'streetShelters':stopsLayout,
 'crosswalks':[[p2(s.coords,3),w] for s,w in xings],
 'bus':[[*p2([nodes[i]],2)[0],t.get('name','')] for i,t in nodeTags.items() if t.get('highway')=='bus_stop' and origin.distance(Point(nodes[i]))<=R],
 'landmarks':[[*p2([nodes[i]],3)[0],t.get('name','')]for i,t in nodeTags.items()if (t.get('tourism')=='artwork' or t.get('historic')) and origin.distance(Point(nodes[i]))<R],
 'roads':{'Sejong-daero':mainNorth+mainSouth,'Jong-ro':eastwest,'Cheonggyecheon-ro N':northCreek,'Cheonggyecheon-ro S':southCreek,'Mugyo-ro':mugyo},
 'water':{'axis':[66.68,34.52,.058],'bridgeCentre':65.8,'bridgeWidth':27.5,'span':19.5,'walkway':-3.52,'river':-3.85}
}
assert not ids200-set(b['id'] for b in builds)-primary-skip
assert not clip_dist(200).difference(base).area>.01
print('Buildings in circle',len(ids200),len(builds),'plus 2 principal buildings and 2 nested outlines')
print('Heights',Counter(b['source']for b in builds))
print('Terrain',round(base.area),round(road.area),round(sidewalk.area),'trees',len(trees),'crossings',len(xings))
print('Base outer limits',base.bounds,'holes',len(base.interiors))
print('Water',channel(box(0,-9.75,175,9.75)).intersection(base).bounds)
print('Overlap',[(b['id'],round(Polygon(b['outline']).intersection(hero1.union(hero2)).area,2))for b in builds if Polygon(b['outline']).intersects(hero1.union(hero2))])
print('Nearby overlaps',[(a['id'],b['id'],round(Polygon(a['outline']).intersection(Polygon(b['outline'])).area,2)) for a in builds for b in builds if a['id']<b['id'] and Polygon(a['outline']).intersection(Polygon(b['outline'])).area>.1][:10])
Path('data/district.json').write_text(json.dumps(used,ensure_ascii=False,separators=(',',':')),'utf8')
def plan():
 size=1540
 im=Image.new('RGB',(size,1680),'#fbfaf6')
 d=ImageDraw.Draw(im)
 f=ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf',13)
 def pix(x,z):return (round((x+226)*3.1),round((z+245)*3.1))
 def shape2(s,fill,edge=None):
  for p in as_polys(s):
   d.polygon([pix(*q)for q in p.exterior.coords],fill,outline=edge)
   for q in p.interiors:d.polygon([pix(*q)for q in q.coords],'#f6f1e8')
 shape2(base,'#e4e2da')
 shape2(road,'#5f6970')
 shape2(plaza,'#ece9e7')
 shape2(water.intersection(base),'#5d9ba8')
 shape2(bridge,'#aaa69f')
 shape2(road.intersection(bridge),'#5f6970')
 shape2(shafts,'#77588c')
 shape2(gardens,'#a3ac82')
 shape2(track,'#b99589')
 shape2(parking,'#b5b2a7')
 for key,polys in painted.items():
  for p in polys:d.polygon([pix(*q)for q in p[0]],{'yellow':'#efac2a','blue':'#6ca5c3','pink':'#ed95a4'}.get(key,'#f3f3ed'))
 for b in builds:
  p=Polygon(b['outline'])
  shape2(p,'#b8b9b5','#969992')
  x,z=p.centroid.coords[0]
  d.text(pix(x,z),(b['name'] or '')[:7]+' '+str(round(b['h'])),fill='#343a3a',font=f,anchor='mm')
 shape2(hero1,'#ad6e44');shape2(hero2,'#dc976b')
 for x,z,k,h,w,src in trees:
  r=h*.315*w;d.ellipse([pix(x-r,z-r),pix(x+r,z+r)],'#6d8345','#526839')
 for x,z,*_ in used['bus']:d.ellipse([pix(x-.77,z-.77),pix(x+.77,z+.77)],'#3c51dc')
 d.ellipse([pix(-R,-R),pix(R,R)],outline='#a25e45',width=2)
 for j in range(-200,226,20):
  d.text(pix(j,-233),str(j),anchor='mm',font=f,fill='black')
  d.text(pix(-220,j),str(j),anchor='mm',font=f,fill='black')
 d.text((44,1633),'© OpenStreetMap contributors     •     ODbL 1.0     •     200 m',font=f,fill='#565460')
 im.save('checks/plan.png')
plan()


