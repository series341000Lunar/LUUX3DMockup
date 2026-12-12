"""Optional independent import check in a clean, background Blender process."""
import bpy, json, math, time
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parent.parent
bpy.ops.wm.read_factory_settings(use_empty=True)
start=time.monotonic()
filename=ROOT/'models/Cheonggye_200m.glb'
ok=bpy.ops.import_scene.gltf(filepath=str(filename),import_shading='NORMALS',merge_vertices=False)
assert 'FINISHED' in ok
report={'file':filename.name,'blender':bpy.app.version_string,'triangles':0,'objects':len(bpy.context.scene.objects),'meshes':len(bpy.data.meshes),'groups':{},'maps':[]}
for obj in bpy.context.scene.objects:
 if obj.type!='MESH':continue
 node=obj
 while node.parent:node=node.parent
 g=report['groups'].setdefault(node.name,{'triangles':0,'lo':[1e9]*3,'hi':[-1e9]*3,'objects':0})
 g['objects']+=1
 n=len(obj.data.polygons)
 report['triangles']+=n;g['triangles']+=n
 for local in obj.bound_box:
  p=obj.matrix_world @ Vector(local)
  for i in range(3):
   assert math.isfinite(p[i])
   g['lo'][i]=min(g['lo'][i],round(p[i],4))
   g['hi'][i]=max(g['hi'][i],round(p[i],4))
for im in bpy.data.images:
 if im.name in ['Render Result','Viewer Node']:continue
 report['maps'].append([im.name,*im.size,bool(im.packed_file)])
assert all(w>0 and h>0 and b for _,w,h,b in report['maps'])
report['seconds']=round(time.monotonic()-start,2)
report['expected']=json.loads((ROOT/'checks/summary.json').read_text('utf8'))['placedTriangles']
report['pass']=len(report['groups'])==8 and report['expected']==report['triangles']
(ROOT/'checks/blender-import.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),'utf8')
print('IMPORT REPORT',report)
assert report['pass']
