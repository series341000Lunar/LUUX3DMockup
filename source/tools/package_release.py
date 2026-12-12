"""Allowlist assets, compare SHA-1 Git IDs and build local delivery archives."""
from pathlib import Path
import hashlib, os, zipfile,json,struct,gzip,base64,re
from io import BytesIO
ROOT=Path(__file__).resolve().parents[1]
os.chdir(ROOT)
gitids={"Merged_Full_Format_v2.glb":"8ced6656d3dc9dcefae117b0e053658ba3f0115b","bg_back.jpg":"9af19e608c276d793e9dc8344f0ccfddc086ac62","bg_front.jpg":"8b871c641e2b838c55e5413b827dbd68b270ca89","bg_night.jpg":"a8ecc9a22036ee1d1e6a719336b8518dc1d09de7","bg_sweet.jpg":"fe1dc3158886f20a3476d12cd8e99b8e10971894"}
manifest={'repository':'https://github.com/series341000Lunar/luux-mockup','revision':'3c2541d90930d1c0761d783a1767a3cdb0de1b0c','assets':gitids}
path=Path
def sha(p):
 with open(p,'rb')as f:return hashlib.file_digest(f,'sha256').hexdigest()
def listing(d):
 return sorted(p for p in path(d).rglob('*')if p.is_file() and '__pycache__' not in p.parts)
def archive(name,contents):
 out=path(name)
 with zipfile.ZipFile(out,'w')as f:
  for n,p in sorted(contents.items()):
   if any(s in path(n).parts for s in ('.work','node_modules','.git','__pycache__','..','refs')):raise ValueError(n)
   assert path(n).suffix.lower() not in ('.max','.c4d','.exe','.pdf','.psd','.arw','.env','.log')
   meta=zipfile.ZipInfo(n,date_time=(2026,12,12,20,0,0))
   meta.compress_type=zipfile.ZIP_STORED if n.endswith(('.gz','.jpg','.png','.webp','.woff2','.mp4','.webm')) else zipfile.ZIP_DEFLATED
   meta.external_attr=0o100644<<16
   f.writestr(meta,p.read_bytes())
 with zipfile.ZipFile(out)as f:
  assert f.testzip() is None
  assert len(f.namelist())==len(contents)
  for key,p in contents.items():assert f.read(key)==p.read_bytes(),key
 print(out,len(contents),out.stat().st_size)
 return dict(count=len(contents),size=out.stat().st_size,hash=sha(out))
def check():
 for name,id in gitids.items():
  p=path('input/'+name)if name.endswith('.glb')else path('public/full/'+name.replace('bg_','').replace('night','backNight'))
  b=p.read_bytes()
  assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==id,name
 for file in ['checks/coordinates.json','checks/web/test-all.json','checks/offline/test-all.json','checks/night/grade-test.json','checks/production/outputs.json','checks/offline-mobile/test-responsive.json','checks/offline-night/grade-test.json']:
  assert json.loads(path(file).read_text('utf8'))['success'],file
 web=path('dist')
 doc=path('LUUX_Studio.html').read_bytes()
 for directory in ('photos','full','maps','thumb','art'):
  for file in listing(web/directory):
   if file.suffix in ['.svg','.woff2']:continue
   id=file.relative_to(web).as_posix()
   mark=b'id="bundle-'+id.encode()+b'"'
   at=doc.index(b'>',doc.index(mark))+1
   data=doc[at:doc.index(b'</script>',at)]
   assert base64.b64decode(data)==file.read_bytes(),id
 at=doc.index(b'>',doc.index(b'id="bundle-city"'))+1
 city=gzip.decompress(base64.b64decode(doc[at:doc.index(b'</script>',at)]))
 assert len(listing(web/'3d/models'))==11
 for model in listing(web/'3d/models'):
  m=model.name.split('.')[0]
  mark=('id="geo-'+m+'">').encode()
  k=city.index(mark)+len(mark)
  assert base64.b64decode(city[k:city.index(b'</script>',k)])==model.read_bytes()
 assert len(listing(web/'photos'))==len(listing(web/'maps'))==len(listing(web/'full'))==6
 for file in [*listing(web),path('LUUX_Studio.html')]:
  if file.suffix in ['.html','.js','.json','.txt','.css']:
   raw=file.read_bytes()
   assert b'Z:\\_Assets' not in raw and b'C:/_InternalProjects'not in raw and b'C:\\_InternalProjects'not in raw,file
 for f in listing(web/'full'):
  assert b'Exif\0\0' not in f.read_bytes()[:160000],f
 for name,dim in [('sweetNight',(6000,4000)),('sweetDusk',(8256,5504))]:
  with open('previews/original/'+name+'.png','rb')as f:assert struct.unpack('>II',f.read(24)[16:])==dim
 (path('checks')/'reference.json').write_text(json.dumps(manifest,indent=2),'utf8')
check()
web=archive('LUUX_Web.zip',{p.relative_to('dist').as_posix():p for p in listing('dist')})
pics={p.name:p for p in path('previews').glob('0*.png')}
assert len(pics)==6
for p in pics.values():
 with p.open('rb')as f:assert struct.unpack('>II',f.read(24)[16:])==(3000,2000)
imgs=archive('LUUX_Previews.zip',pics)
allowed=[path(f)for f in ['README.md','package.json','package-lock.json','index.html',
 'input/Merged_Full_Format_v2.glb','input/baker.bin','input/cameras.json','input/NotoSansKR.ttf',
 'input/luux.jpg','input/ilmin.jpg','input/city.jpg','checks/panel-test.mp4','checks/panel-test.webm']]
for d in ['tools','src','public']:allowed+=listing(d)
allowed+=[p for p in listing('checks')if p.suffix=='.json']
src=archive('LUUX_Source.zip',{'LUUX_Studio/'+p.as_posix():p for p in allowed})
deliver=[path(p)for p in ['LUUX_Studio.html','LUUX_Source.zip','LUUX_Web.zip','LUUX_Previews.zip','README.md',
 'previews/compare_night.jpg','previews/original/sweetNight.png','previews/original/sweetDusk.png']]
path('SHA256SUMS.txt').write_text(''.join(sha(p)+'  '+p.as_posix()+'\n'for p in deliver),'ascii')
print('Verified web and standalone, all eleven 3D layers, 6 photographs, masks, checksums and archives.')
