// Run with node architecture/tools/yi-statue.mjs <StatuePose folder> <output folder>.
// Creates two baked Streets layers from the current layer. Keeps all street geometry
// except the old placeholder body. Only the event edition uses the posed rig.
import fs from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {gzipSync,gunzipSync} from 'node:zlib'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {NodeIO} from '@gltf-transform/core'
import {EXTMeshoptCompression,KHRMaterialsSpecular} from '@gltf-transform/extensions'
import {copyToDocument,unpartition,prune} from '@gltf-transform/functions'
import {MeshoptDecoder,MeshoptEncoder} from 'meshoptimizer'
import sharp from 'sharp'
const [folder,dst,input]=process.argv.slice(2)
assert.ok(folder&&dst,'Specify StatuePose and a fresh output directory')
const root=fileURLToPath(new URL('../../',import.meta.url))
const street=gunzipSync(fs.readFileSync(input||join(root,'source/public/3d/models/Streets.glb.gz')))
const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),rad=Math.PI/180
const sha=b=>createHash('sha256').update(b).digest('hex')
const rig=fs.readFileSync(join(folder,'Yi_Statue_Rig.glb')),fixed=fs.readFileSync(join(folder,'Yi_Statue.glb'))
const base=[-74.69,10.673500061035156,-165.41],height=6.5065,scale=height/.9786875247955322
// Geometry only in the skinning pass. The actual six embedded textures below
// are decoded and resized from the fixed version, without changing UVs.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
const {scene}=await new GLTFLoader().parseAsync(new Uint8Array(rig).buffer,'')
scene.updateMatrixWorld(true)
let skin
scene.traverse(o=>{if(o.isSkinnedMesh)skin=o})
const joint=n=>scene.getObjectByName('mixamorig'+n)
const point=n=>joint(n).getWorldPosition(V())
const direction=(a,b)=>point(b).sub(point(a)).normalize()
function turn(name,delta){
 const o=joint(name)
 const p=o.parent.getWorldQuaternion(Q())
 o.quaternion.premultiply(p.clone().invert().multiply(delta).multiply(p)).normalize()
 o.updateMatrixWorld(true)
}
function orient(n,end,toward){turn(n,Q().setFromUnitVectors(direction(n,end),toward.normalize()))}
function basis(x,y){
 const z=V().crossVectors(x,y).normalize()
 return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(z,x),z))
}
const arm='LeftArm',fore='LeftForeArm',hand='LeftHand'
const posedHand=basis(direction(hand,hand+'Middle1'),direction(hand+'Pinky1',hand+'Index1'))
const palmDir=V(.81,.18,.55).normalize()
const delta=basis(palmDir,V(.55,0,-.81)).multiply(posedHand.invert())
const foreOriginal=joint(fore).getWorldQuaternion(Q()),handOriginal=joint(hand).getWorldQuaternion(Q())
orient(arm,fore,V(.84,-.47,.29))
// Split forearm roll between elbow and wrist while retaining the fitted fingers.
const forward=V(.612,.34,.715).normalize()
const align=Q().setFromUnitVectors(direction(fore,hand),forward).multiply(joint(fore).getWorldQuaternion(Q()))
const rolled=delta.clone().multiply(foreOriginal)
const axis=direction(fore,hand).applyQuaternion(joint(fore).getWorldQuaternion(Q()).invert()).applyQuaternion(rolled)
rolled.premultiply(Q().setFromUnitVectors(axis,forward))
turn(fore,align.slerp(rolled,.63).multiply(joint(fore).getWorldQuaternion(Q()).invert()))
turn(hand,delta.multiply(handOriginal).multiply(joint(hand).getWorldQuaternion(Q()).invert()))
const pivot=point('Neck').lerp(point('Head'),.43)
const look=Q().setFromEuler(new T.Euler(-13*rad,56*rad,-2*rad,'YXZ'))
for(const j of ['Head',hand,hand+'Middle1',hand+'Middle4',fore,'RightHand'])
 console.log(j,point(j).multiplyScalar(scale).toArray().map(v=>+v.toFixed(3)))
const {position,normal,skinIndex,skinWeight}=skin.geometry.attributes
const pos=new Float32Array(position.count*3),norm=new Float32Array(pos.length)
const matrices=skin.skeleton.bones.map((b,i)=>new T.Matrix4().multiplyMatrices(b.matrixWorld,skin.skeleton.boneInverses[i]))
const v=V(),n=V(),temp=V()
for(let i=0;i<position.count;i++){
 v.setScalar(0);n.setScalar(0)
 for(let j=0;j<4;j++){
  const w=skinWeight.getComponent(i,j)
  if(!w)continue
  const m=matrices[skinIndex.getComponent(i,j)]
  v.addScaledVector(temp.fromBufferAttribute(position,i).applyMatrix4(m),w)
  n.addScaledVector(temp.fromBufferAttribute(normal,i).transformDirection(m),w)
 }
 v.toArray(pos,3*i);n.normalize().toArray(norm,3*i)
}
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMaterialsSpecular])
 .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const model=await io.readBinary(fixed)
const [person,blade]=model.getRoot().listNodes()
const materials=['Yi_Patina','Yi_Scabbard','Yi_ChasedHilt']
for(const [i,m] of model.getRoot().listMaterials().entries())m.setName(materials[i])
for(const [i,t] of model.getRoot().listTextures().entries()){
 const side=[2048,2048,1024,1024,512,1024][i]
 const data=await sharp(t.getImage()).resize(side,side,{fit:'inside',withoutEnlargement:true}).removeAlpha()
  .jpeg({quality:[92,93,91,92,90,90][i],chromaSubsampling:'4:4:4'}).toBuffer()
 t.setImage(data).setMimeType('image/jpeg').setName(['Armor normal','Armor color','Armor MR','Sword color','Sword MR','Sword normal'][i])
}
const mesh=person.getMesh()
mesh.setName('Admiral_Yi')
const body=mesh.listPrimitives()[0]
const original=body.getAttribute('POSITION').getArray()
const originalNormals=body.getAttribute('NORMAL').getArray()
assert.equal(original.length,pos.length)
// The original skin fades across the cheeks and crest. Treat the entire
// helmet, face and beard as one rigid region, feathering only at the collar.
const smooth=T.MathUtils.smoothstep
for(let i=0;i<pos.length;i+=3){
 v.fromArray(original,i)
 const beard=smooth(v.z,.082,.104)*(1-smooth(Math.abs(v.x),.025,.062))
 const t=smooth(v.y,.707-.018*beard,.777-.047*beard)*(1-smooth(Math.abs(v.x),.083,.154))
 if(!t){
  if(v.x<=0||v.y<.4){v.toArray(pos,i);n.fromArray(originalNormals,i).toArray(norm,i)}
  continue
 }
 const rot=Q().slerp(look,t)
 v.sub(pivot).applyQuaternion(rot).add(pivot).toArray(pos,i)
 n.fromArray(originalNormals,i).applyQuaternion(rot).normalize().toArray(norm,i)
}
for(let i=0;i<pos.length;i+=3)if(original[i+1]<.4)assert(Math.abs(pos[i+1]-original[i+1])<.00001)
const result={source:{fixed:sha(fixed),rig:sha(rig)},base,scale,height}
for(const event of [false,true]){
 const doc=await io.readBinary(street)
 const world=doc.getRoot().getDefaultScene()
 const gwang=doc.getRoot().listMeshes().find(m=>m.getName()==='S05_Gwanghwamun')
 const remove=doc.getRoot().listNodes().find(n=>n.getName()==='Yi_Monument')
 if(remove)remove.dispose()
 const byMat=k=>gwang.listPrimitives().find(p=>p.getMaterial().getName()===k)
 const bronze=byMat('statueBronze'),trim=byMat('statueTrim')
 if(bronze){
  assert.equal(bronze.getIndices().getCount(),3376*3)
  assert.equal(trim.getIndices().getCount(),4600*3)
  const indices=trim.getIndices().getArray()
  assert(indices.slice(0,36).every(i=>i<24)&&indices.slice(36).every(i=>i>=24))
  bronze.dispose()
  trim.getIndices().setArray(indices.slice(0,36))
  for(const a of trim.listAttributes())a.setArray(a.getArray().slice(0,24*a.getElementSize()))
 }
 assert.equal(trim.getIndices().getCount(),36)
 if(event){
  body.getAttribute('POSITION').setArray(pos)
  body.getAttribute('NORMAL').setArray(norm)
 }
 const copied=copyToDocument(doc,model,[person,blade])
 const assembly=doc.createNode('Yi_Monument').setTranslation(base).setRotation(Q().setFromAxisAngle(V(0,1,0),-.036).toArray())
  .setScale([scale,scale,scale]).setExtras({pose:event?'welcome':'standing'})
 assembly.addChild(copied.get(person)).addChild(copied.get(blade))
 world.addChild(assembly)
 await doc.transform(prune({keepAttributes:true,keepExtras:true}),unpartition())
 let triangles=0,vertices=0
 for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){
  triangles+=p.getIndices().getCount()/3;vertices+=p.getAttribute('POSITION').getCount()
 }
 const info={triangles,drawnTriangles:triangles}
 assert.equal(triangles,356851-7964+52557)
 world.setExtras({...world.getExtras(),...info,vertices,materials:doc.getRoot().listMaterials().length,groups:doc.getRoot().listMeshes().length})
 doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
 const raw=await io.writeBinary(doc),compressed=gzipSync(raw,{level:8})
 const key=event?'event':'regular'
 fs.mkdirSync(join(dst,key),{recursive:true})
 fs.writeFileSync(join(dst,key,'Streets.glb.gz'),compressed)
 result[key]={...info,bytes:raw.length,compressed:compressed.length,sha256:sha(compressed)}
}
console.log(result)
fs.writeFileSync(join(dst,'yi-stats.json'),JSON.stringify(result,null,2)+'\n')
