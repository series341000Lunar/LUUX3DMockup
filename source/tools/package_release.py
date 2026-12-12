"""Write reproducible, allowlisted delivery archives. No prior scene, photo or binary tools."""
from pathlib import Path
from xml.etree import ElementTree as ET
from hashlib import sha256
import zipfile,json
root=Path(__file__).resolve().parent.parent
def compact_map():
 p=root/'research/map.osm'
 if not p.exists():return None
 doc=ET.parse(p).getroot()
 keep={'height','building','building:part','min_height','name','name:ko','natural','tourism','historic','footway','building:levels','highway','amenity','area','landuse','leisure','lanes','oneway'}
 for e in list(doc):
  if e.tag=='bounds':continue
  if e.tag not in ('node','way'):
   doc.remove(e); continue
  for k in list(e.attrib):
   if k not in ['id','lon','lat']: del e.attrib[k]
  for item in list(e):
   if item.tag=='tag' and item.get('k') not in keep:e.remove(item)
 return ET.tostring(doc,encoding='utf-8',xml_declaration=True)
def pack(dest,files,prefix=''):
 tgt=root/dest
 with zipfile.ZipFile(tgt,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as f:
  for name,data in sorted(files.items()):
   if name.startswith('/') or '..' in name.split('/'):raise ValueError(name)
   path=prefix+name
   meta=zipfile.ZipInfo(path,date_time=(2026,12,12,12,0,0))
   meta.compress_type=zipfile.ZIP_STORED if name.endswith(('.gz','.jpg','.woff2','.webp')) else zipfile.ZIP_DEFLATED
   meta.external_attr=0o100644<<16
   f.writestr(meta,data if isinstance(data,bytes) else data.read_bytes())
 with zipfile.ZipFile(tgt) as f:assert f.testzip() is None
 print(dest,len(files),tgt.stat().st_size)
def files(directory):
 d=root/directory
 return {p.relative_to(d).as_posix():p for p in d.rglob('*') if p.is_file() and '__pycache__' not in str(p)}
def named(names):return {n:root/n for n in names}
def scene_source():
 result=named(['index.html','inspect.html','README.md','package.json','package-lock.json','vite.config.js'])
 for name in ('src','tools','public','data','research/fonts'):
  result.update({name+'/'+n:p for n,p in files(name).items()if p.suffix.lower() not in ['.exe','.obj','.pyc','.log']})
 for x in ['panel-test.mp4','panel-test.webm','summary.json','validation.json','placement.json','blender-import.json',
           'test-web-full.json','test-module.json','test-offline-mobile.json','test-web-embed-gzip.json',
           'Donga.json','Ilmin.json','City.json','Stream.json','Planting.json','Traffic.json','Streets.json','Ground.json','People.json',
           'blender-rig.json','rig.json','masks.json','test-workflow.json','rebuild.json','test-archive-embed-gzip.json','test-archive.json',
           'web-all/report.json','offline-mobile-all/report.json','uv-web/report.json','uv-offline/report.json',
           'people-xy.json','public-xy.json','street-xy.json']:
  if (root/'checks'/x).is_file():result['checks/'+x]=root/'checks'/x
 result['LUUX_Templates/README.md']=root/'LUUX_Templates/README.md'
 geo=compact_map()
 if geo is not None:result['research/map.osm']=geo
 return result
if __name__=='__main__':
 pack('Seoul200_Web.zip',files('dist'))
 pack('Seoul200_Source.zip',scene_source(),'Seoul200_v2/')
 guides={n:f for n,f in files('public/assets/guides').items() if n.endswith('.png')}
 guides.update({'README.md':root/'LUUX_Templates/README.md','rigs.json':root/'src/rigs.json','LUUX_Rig.glb':root/'models/LUUX_Rig.glb'})
 pack('LUUX_Templates.zip',guides,'LUUX/')
 if (root/'previews').exists():
  pics={n:p for n,p in files('previews').items() if n.endswith('.jpg') and '_web' not in n}
  pack('Seoul200_Previews.zip',pics,'Previews/')
 artifacts=list(sorted(['Seoul200_Source.zip','Seoul200_Web.zip','Cheonggye_200m.html','Seoul200_Previews.zip','README.md','LUUX_Templates.zip','previews/Seoul_July15.mp4','previews/DayNight_web.jpg']+['models/'+n for n in files('models')]))
 (root/'SHA256SUMS.txt').write_text(''.join(sha256((root/n).read_bytes()).hexdigest()+'  '+n+'\n'for n in artifacts if(root/n).exists()),encoding='ascii')

