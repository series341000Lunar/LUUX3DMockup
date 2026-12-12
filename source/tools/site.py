"""Prepare site coordinates in metres, +X east / +Z south. See docs for OSM attribution."""
from pathlib import Path
import xml.etree.ElementTree as etree
from math import *
from collections import Counter
from shapely.geometry import Polygon,LineString,Point,box,MultiLineString
from shapely import affinity,union_all
from pyproj import Transformer
import json,os
ROOT=Path(__file__).resolve().parent.parent
os.chdir(ROOT)
lat=37.569477583193
lon=126.97779641524
transformer=Transformer.from_crs("EPSG:4326",f"+proj=aeqd +lat_0={lat} +lon_0={lon} +datum=WGS84 +units=m",always_xy=True)
def project(o):
 x,y=transformer.transform(float(o.get('lon')),float(o.get('lat')))
 return (x,-y)
def tags(o):
 return {t.get('k'):t.get('v') for t in o.findall('tag')}
root=etree.parse('research/map.osm')
nodes0={int(o.get("id")):project(o) for o in root.findall('node')}
nodeTags={int(o.get("id")):tags(o) for o in root.findall('node') if o.find('tag') is not None}
def ways(tagskey=None):
 for o in root.findall('way'):
  t=tags(o)
  if tagskey and tagskey not in t:continue
  c=[nodes[int(n.get("ref"))] for n in o.findall('nd')]
  yield (int(o.get("id")),t,c)
nodes=nodes0
def p2(c,nd=1):return [[round(x,nd),round(y,nd)] for x,y in c]
def minf(t,k,default=0):
 try:return float(t.get(k,default))
 except:return default
def shapes(c):return Polygon(c) if len(c)>2 and c[0]==c[-1] else LineString(c)
def inspect():
 allb=[]
 allr=[]
 allp=[]
 for i,t,c in ways():
  g=shapes(c)
  if g.distance(Point(0,0))>235:continue
  info=[i,t.get('name:ko',t.get('name','_')),t.get('height','_'),t.get('building:levels','_'),round(g.area),p2([g.centroid.coords[0]])[0]]
  if 'building' in t or 'building:part' in t:
   if 'building:part' in t:info+=['part',t.get('min_height',0)]
   allb.append((g.distance(Point(0,0)),[round(g.distance(Point(0,0)))]+info+[p2(c)]))
  elif 'highway' in t:
   allr.append((t['highway'],[i,t['highway'],{k:v for k,v in t.items() if k in ['name','lanes','oneway','width','footway','bridge','area','tunnel','layer','surface']},p2(c)]))
  else:
   allp.append([i,{k:v for k,v in t.items() if ':' not in k and k not in ['source']},p2(c) if len(c)<26 else [p2(c[:3]),p2(c[-3:])]])
 def write(name,entries):
  Path('research/'+name+'.txt').write_text('\n'.join(' '.join(map(str,e))for e in entries),'utf8')
 write('buildings',[e for _,e in sorted(allb)])
 write('roads',[e for _,e in sorted(allr,key=lambda p:p[0])])
 write('misc',allp)
 pts=[[i,p2([nodes[i]])[0],{k:v for k,v in t.items()if ':' not in k and k not in ['source','addr','website']}]for i,t in nodeTags.items()if hypot(*nodes[i])<220 and any(k in t for k in ('natural','man_made','tourism','public_transport','barrier','highway','railway','historic','waterway','entrance','ele'))]
 write('point',pts)
 print('buildings',len(allb),'roads',len(allr),'misc',len(allp),'pts',len(pts))
 for _,e in sorted(allb)[:18]:print(*e)
 print('road nodes',Counter(t.get('highway') for t in nodeTags.values()),'trees',Counter(t.get('natural') for t in nodeTags.values()))
if __name__=='__main__':inspect()
