"""Independent metric plan check on the actual static instance transforms."""
from pathlib import Path
from shapely.geometry import Polygon,Point,LineString,box
from shapely import union_all
from shapely.affinity import rotate,translate
import json,struct,math,numpy as np
data=json.loads(Path('data/district.json').read_text('utf8'))
def union(polys):
 return union_all([Polygon(p,h).buffer(0) for p,*h in polys])
road=union(data['road'])
sidewalk=union(data['sidewalk'])
crossings=union(data['paint']['crossing'])
build=union_all([Polygon(b['outline']).buffer(.188)for b in data['buildings']])
def read(f):
 b=Path('models/'+f+'.glb').read_bytes()
 length=struct.unpack_from('I',b,12)[0]
 d=json.loads(b[20:20+length])
 def acc(v):
  a=d['accessors'][v];view=d['bufferViews'][a['bufferView']]
  n=4 if a['type']=='VEC4' else 3
  return np.frombuffer(b,'<f4',n*a['count'],offset=length+28+view.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n)
 for nd in d['nodes']:
  if 'mesh'not in nd:continue
  attrs=nd['extensions']['EXT_mesh_gpu_instancing']['attributes']
  for pos,r,s in zip(*(acc(attrs[k]) for k in ['TRANSLATION','ROTATION','SCALE'])):
   yield nd['name'],pos,r,s
def check():
 out=[];hits=[];cnt=0
 stations=[(-104,-80.69,.002),(-4.5,-81.177,math.pi),(146.11,-80.416,.006)]
 shelter=union_all([translate(rotate(box(-5.56,-1.26,5.56,1.26),t,use_radians=True),xoff=x,yoff=z)for x,z,t in stations])
 allcars=[]
 for id,(x,y,z),r,s in read('Traffic'):
  a=-math.atan2(float(r[1]),float(r[3]))*2;
  bus=id.startswith('bus');hw=(5.5 if bus else 2.4)*s[0];hd=(1.224 if bus else .91)*s[2]
  p=translate(rotate(box(-hw,-hd,hw,hd),a,use_radians=True),xoff=x,yoff=z)
  exterior=p.difference(road.buffer(.011)).area
  ext=shelter.intersection(p).area
  if exterior>.02 or ext>.01:out.append([id,round(float(x),3),round(float(z),3),round(exterior,2),round(ext,2)])
  if crossings.intersection(p).area>1.01:hits.append([round(float(x),2),round(float(z),2)])
  allcars.append(p);cnt+=1
 print('Total',cnt,'beyond asphalt / on medians',len(out),out[:35])
 print('Crossing',len(hits),hits[:20])
 print('Overlapping vehicles',sum(1 for j,b in enumerate(allcars)for a in allcars[:j] if a.intersects(b)))
 cycle=union(data['cycle'])
 canopies=union_all([translate(rotate(box(-4.72,-1.26,4.72,1.26),a),xoff=x,yoff=z)for x,z,a in data['streetShelters']])
 forbidden=build.union(cycle.buffer(.66)).union(canopies.buffer(.47))
 tbad=[(x,z) for x,z,*_ in data['trees'] if not sidewalk.contains(Point(x,z)) or forbidden.contains(Point(x,z))]
 print('Trunk conflicts with roads, buildings, cycleways or shelters',len(tbad),tbad)
 footings=sum([json.loads(Path('checks/'+kind+'-xy.json').read_text('utf8')) for kind in ['street','public']],[])
 clear=union(data['raisedSidewalk']).difference(build.union(cycle)).difference(union_all([Point(x,z).buffer(1.26)for x,z,*_ in data['trees']]))
 posts=clear.buffer(-.15)
 postbad=[[tag,x,z]for tag,x,z in footings if not posts.contains(Point(x,z)) or road.contains(Point(x,z))]
 people=json.loads(Path('checks/people-xy.json').read_text('utf8'))
 crowded=[];pbad=[]
 for i,p in enumerate(people):
  pt=Point(p['x'],p['z'])
  if p['kind']!='promenade' and (not clear.contains(pt) or road.contains(pt)):pbad.append(i)
  if any(math.hypot(p['x']-q['x'],p['z']-q['z'])<.82 for q in people[:i]):crowded.append(i)
 car_pairs=sum(1 for j,b in enumerate(allcars)for a in allcars[:j] if a.intersects(b))
 print('Pavement anchors',len(footings),'conflicts',postbad[:12])
 print('Pedestrians',len(people),'conflicts exterior',pbad,'pairs',crowded)
 result={'cars':cnt,'pavement_or_shelter':out,'on_crosswalk_or_stopbar':hits,'treeCollisions':tbad,'vehiclePairs':car_pairs,
         'registeredStreetFootings':len(footings),'misplacedFootings':postbad,'people':len(people),'pedestrianConflicts':pbad,'pedestrianPairs':crowded}
 Path('checks/placement.json').write_text(json.dumps(result,indent=2))
 assert not (out or hits or tbad or car_pairs or postbad or pbad or crowded), 'Placement conflicts in checks/placement.json'
check()
