"""Project authored LUUX and ILMIN meshes onto their own photographic plates.
An offline preprocessing step only. No reference photographs enter the binary.
"""
from pathlib import Path
import numpy as np
import json, math, struct, gzip, os, hashlib
from scipy.spatial.transform import Rotation
ROOT=Path(__file__).resolve().parent.parent
os.chdir(ROOT)
out=Path('public/maps')
cams=json.loads(Path('input/cameras.json').read_text('utf-8'))
class Surface:
 def __init__(self):
  self.raw=Path('input/Merged_Full_Format_v2.glb').read_bytes()
  index=struct.unpack_from('<I',self.raw,12)[0]
  self.base=28+index
  self.d=json.loads(self.raw[20:20+index])
 def accessor(self,j):
  a=self.d['accessors'][j];v=self.d['bufferViews'][a['bufferView']]
  nch={'VEC3':3,'VEC2':2,'SCALAR':1}[a['type']]
  dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]
  return np.frombuffer(self.raw,dtype,a['count']*nch,self.base+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,nch)
 def project(self,view,board='LUUX'):
  c=cams[view]
  n=next(o for o in self.d['nodes'] if o['name']==board+'_'+c['suffix'])
  m=self.d['meshes'][n['mesh']]['primitives'][0];attrs=m['attributes']
  vert=self.accessor(attrs['POSITION'])*n['scale']+n['translation']
  tex=self.accessor(attrs['TEXCOORD_0'])
  faces=self.accessor(m['indices']).astype('i').reshape(-1,3)
  eye=(vert-c['pos'])@Rotation.from_euler('XYZ',c['rot'],degrees=True).as_matrix()
  depth=-eye[:,2:3]
  assert depth.min()>0 and faces.max()<65535
  xy=.5+eye[:,:2]/depth*(.5/math.tan(math.radians(c['fov'])/2))*[2/3,-1]
  return np.c_[xy,depth,tex],faces
surface=Surface()

from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates
from stations import fit,west,occluders
ref=np.array([3000.,2000.])
def homography(src,dst):
 lhs=[];rhs=[]
 for (u,v),(x,y)in zip(src,dst):
  lhs.extend([[u,v,1,0,0,0,-u*x,-v*x],[0,0,0,u,v,1,-u*y,-v*y]])
  rhs.extend([x,y])
 return np.r_[np.linalg.solve(lhs,rhs),1].reshape(3,3)
def curve(points):
 return PchipInterpolator(*np.transpose(points))
def mounted(view):
 # Transfer the existing curved Sweet Spot surface to the second camera.
 # Pin the crown and sill to photographed contours, retaining the
 # calibrated variation in depth instead of treating the panel as a rectangle.
 a,faces=surface.project('sweet')
 s=fit[view]
 def edge(v):
  ids=np.flatnonzero(np.abs(a[:,4]-v)<.0001)
  return ids[a[ids,3].argsort()]
 t,b=edge(0),edge(1)
 source=a[[t[0],t[-1],b[-1],b[0]],:2]*ref
 H=homography(source,s['corners'])
 projected=np.c_[a[:,:2]*ref,np.ones(len(a))] @ H.T
 x,y=(projected[:,:2]/projected[:,2:]).T
 q=a[:,2]*projected[:,2]
 u,v=a[:,3],a[:,4]
 def pinned(ids,name):
  path=s[name]
  lo,hi=path[0][0],path[-1][0]
  X=np.clip(x[ids],lo,hi)
  measured=curve(path)(X)
  # Match the nearly vertical tangent at the first few stations.
  limit=np.clip((X-lo)/9,0,1)
  diff=(measured-y[ids])*limit
  return np.interp(u,u[ids],diff)
 y+=(1-v)*pinned(t,'top')+v*pinned(b,'bottom')
 def side(ids):
  return np.array(s[ids])
 L=side('left');R=side('right')
 sample=lambda c:curve(c)(np.clip(y,c[0][0],c[-1][0]))
 w=np.clip((u-.14655)/.85345,0,1)
 left=sample(L);right=sample(R)
 xl=L[0,1]+(L[-1,1]-L[0,1])*(y-L[0,0])/(L[-1,0]-L[0,0])
 xr=R[0,1]+(R[-1,1]-R[0,1])*(y-R[0,0])/(R[-1,0]-R[0,0])
 x+=(left-xl)*(1-w)+(right-xr)*w
 a[:,0]=x/ref[0];a[:,1]=y/ref[1];a[:,2]=q
 return a,faces
def ilmin(view):
 # West panel spans pixels 1032..3720. Use a true projective transform.
 st=np.array([[0.,0.],[1,0],[1,1],[0,1]])
 H=homography(st,west[view])
 p=np.c_[st,np.ones(4)] @ H.T
 uv=st.copy();uv[:,0]=(1032+uv[:,0]*2688)/3720
 return np.c_[p[:,:2]/p[:,2:]/ref,p[:,2],uv],np.array([[0,1,2],[0,2,3]])
def direct(a):
 lut=np.fromfile('input/baker.bin','<f4',27020*13,offset=8).reshape(70,386,13)
 idx=[(1-a[:,4])*69,a[:,3]*385]
 return np.c_[a,np.column_stack([map_coordinates(lut[:,:,i],idx,order=1,mode='nearest')for i in [9,10,11,12]])]
def build():
 out.mkdir(exist_ok=True,parents=True)
 meta={}
 for name in ['front','sweet','sweetDusk','sweetNight','back','backNight']:
  meta[name]=dict(occluders=occluders.get(name,{}),panels=[])
  a,af=mounted(name)if name in fit else surface.project(name)
  b,bf=ilmin(name)if name in west else surface.project(name,'ILMIN')
  raw=bytearray()
  for slot,(verts,tri)in enumerate(((direct(a),af),(b,bf))):
   assert np.isfinite(verts).all() and np.min(verts[:,2])>0
   stats=dict(n=len(verts),triangles=len(tri),components=verts.shape[1],
    bbox=[float(k)for k in np.r_[verts[:,:2].min(0),verts[:,:2].max(0)]])
   meta[name]['panels'].append(stats)
   raw+=np.asarray(verts,dtype='<f4').tobytes()
   raw+=np.asarray(tri,dtype='<u2').tobytes()
   while len(raw)%4:raw.append(0)
  target=out/(name+'.bin.gz')
  target.write_bytes(gzip.compress(bytes(raw),compresslevel=8,mtime=0))
  meta[name]['bytes']=len(raw)
  print(name,len(raw),target.stat().st_size, np.round(np.array(meta[name]['panels'][0]['bbox'])*np.tile(ref,2),2))
 Path('src/mesh-data.json').write_text(json.dumps(meta,indent=1),'utf8')
if __name__=='__main__':build()

