// Assemble the two new buildings without the surrounding city, then export
// just their signage in local, metre-based frames. These are static glTF files.
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {Document} from '@gltf-transform/core'
import {mergeDocuments,unpartition,prune} from '@gltf-transform/functions'
import {io} from './model/write.mjs'
import * as T from 'three'
const specs=JSON.parse(readFileSync('data/public-sites.json'))
const views=JSON.parse(readFileSync('src/boulevard-views.json'))
const report={}
function cams(doc,scene,id,center){
 const group=doc.createNode((id||'Sejong')+'_Cameras')
 scene.addChild(group)
 for(const [k,v]of Object.entries(views)){
  if(id&&v.site!==id)continue
  const eye=new T.Vector3(...v.eye),look=new T.Vector3(...v.target)
  const quat=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(eye,look,new T.Vector3(0,1,0)))
  const c=doc.createCamera(v.label).setType('perspective').setAspectRatio(1.6).setYFov(v.fov*Math.PI/180).setZNear(.055).setZFar(1500)
  group.addChild(doc.createNode('CAM_'+k).setTranslation(eye.sub(center).toArray()).setRotation(quat.toArray()).setCamera(c))
 }
}
async function save(doc,id){
 const name='models/'+id+'.glb'
 await io.write(name,doc)
 const root=doc.getRoot(),p=root.listMeshes().flatMap(m=>m.listPrimitives())
 report[id]={bytes:statSync(name).size,faces:p.reduce((n,q)=>n+q.getIndices().getCount()/3,0),cameras:root.listCameras().length,parts:root.listMeshes().map(m=>m.getName()),screens:root.listMaterials().filter(m=>m.getExtras().screen).map(m=>m.getName())}
}
const pair=new Document(),pairScene=pair.createScene('Sejong-daero · 159 + 135').setExtras(specs)
pair.getRoot().setDefaultScene(pairScene)
for(const key of ['Lumi','Koreana']){
 const doc=await io.read('models/'+key+'.glb')
 const scene=doc.getRoot().getDefaultScene()
 const copied=mergeDocuments(pair,doc),old=copied.get(scene)
 const node=pair.createNode(key).setExtras(scene.getExtras())
 for(const n of old.listChildren())node.addChild(n)
 pairScene.addChild(node);old.dispose()
 const bounds=new T.Box3()
 for(const n of scene.listChildren()){
  if(!/^(L|KS?)5[0-9]_/.test(n.getName())){scene.removeChild(n);continue}
  for(const prim of n.getMesh().listPrimitives()){
   const pos=prim.getAttribute('POSITION')
   bounds.expandByPoint(new T.Vector3(...pos.getMin([])))
   bounds.expandByPoint(new T.Vector3(...pos.getMax([])))
  }
 }
 await doc.transform(prune({keepAttributes:true}))
 const shift=bounds.getCenter(new T.Vector3())
 const sh=shift.clone().negate().toArray()
 const carrier=doc.createNode(key+'_LED').setTranslation(sh)
 for(const c of scene.listChildren())carrier.addChild(c)
 scene.addChild(carrier)
 scene.setExtras({units:'m',worldOffset:shift.toArray(),display:scene.getExtras().display,source:specs[key],attribution:specs.attribution})
 cams(doc,scene,key,shift)
 await save(doc,key==='Lumi'?'Lumi_LED':'KVision_LED')
}
await pair.transform(unpartition())
cams(pair,pairScene,null,new T.Vector3())
await save(pair,'Sejong_159_135')
writeFileSync('checks/avenue.json',JSON.stringify(report,null,2))
console.log('Avenue',Object.entries(report).map(([k,v])=>[k,v.faces,v.screens]))
