"""Verify final packages, model payloads and offline embedding."""
from pathlib import Path
from hashlib import sha256
from zipfile import ZipFile
from base64 import b64decode
import gzip, json, re
import io
from PIL import Image
root=Path(__file__).resolve().parent.parent
def digest(p):
 h=sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(2**20),b''): h.update(b)
 return h.hexdigest()
report={}
sums=(root/'SHA256SUMS.txt').read_text('ascii').splitlines()
for line in sums:
 checksum,name=line.split('  ',1)
 assert checksum==digest(root/name),name
report['artifacts']=len(sums)
for archive in ('Seoul200_Web.zip','Seoul200_Source.zip','LUUX_Templates.zip','Seoul200_Previews.zip'):
 with ZipFile(root/archive)as z:
  assert not z.testzip()
  names=z.namelist()
  assert len(names)==len(set(names))
  for n in names:
   assert '..' not in n.split('/') and not n.startswith('/')
   assert not set(n.lower().split('/')).intersection({'refs','tmp','node_modules','.work','.git','.pydeps','__pycache__'}),n
   assert not n.lower().endswith(('.c4d','.max','.pdf','.exe','.obj','.pyc','.fbx','.psd','.bak','.env')),n
  report[archive]={'files':len(names),'bytes':(root/archive).stat().st_size}
  if archive=='Seoul200_Web.zip':
   d=root/'dist'
   assert set(names)==set(p.relative_to(d).as_posix()for p in d.rglob('*')if p.is_file())
   for n in names:
    assert z.read(n)==(d/n).read_bytes(),n
   for required in ['index.html','seoul200.js','example.html','credits.txt','district.json']:
    assert required in names
   overlays=[n for n in names if n.startswith('assets/guides/')]
   assert len(overlays)==4
   content=(root/'Cheonggye_200m.html').read_bytes()
   layers=json.loads((root/'src/stats.json').read_text('utf8'))
   assert len(layers)==9
   for layer,item in layers.items():
    full=z.read('models/'+layer+'.glb.gz')
    decoded=gzip.decompress(full)
    assert len(decoded)==item['bytes'] and decoded[:4]==b'glTF'
    assert decoded==(root/'public/models'/(layer+'.glb')).read_bytes()
    off=content.split(('id="geo-'+layer+'">').encode(),1)[1].split(b'</script>',1)[0]
    assert b64decode(off)==full
   report['webAndOfflineIdenticalLayers']=len(layers)
  if archive=='Seoul200_Source.zip':
   for n in ['src/seoul.js','src/rigs.json','tools/model/luux.mjs','data/baker.bin','data/cast/posed.bin','research/map.osm','README.md']:
    assert 'Seoul200_v2/'+n in names,n
   for n in names:
    if '/checks/' not in n or not n.endswith('.json'):continue
    obj=json.loads(z.read(n))
    if not isinstance(obj,dict):continue
    assert obj.get('success',True) and obj.get('pass',True),n
    assert not obj.get('errors') and not obj.get('consoleErrors'),n
  if archive=='Seoul200_Previews.zip':
   assert len(names)==37
   for n in names:
    im=Image.open(io.BytesIO(z.read(n)))
    assert max(im.size)==3840 and min(im.size)>=2100 and im.format=='JPEG',n
    if '23_Front75' in n:assert im.size==(3000,3840)
    if '24_Back' in n:assert im.size==(2100,3840)
    im.verify()
  if archive=='LUUX_Templates.zip':
   assert len(names)==7 and z.read('LUUX/LUUX_Rig.glb')==(root/'models/LUUX_Rig.glb').read_bytes()
   for n in names:
    if not n.endswith('.png'):continue
    im=Image.open(io.BytesIO(z.read(n)))
    assert im.size==((3000 if 'Front' in n else 2100),3840),n
    if 'overlay' in n:assert im.mode=='RGBA'
    im.verify()
report['success']=True
(root/'checks/delivery.json').write_text(json.dumps(report,indent=2),'utf8')
print(json.dumps(report,indent=2))
