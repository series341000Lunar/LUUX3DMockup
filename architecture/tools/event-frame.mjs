// Rebuild the event-only D11 frame from the regular model's measured D10 LED.
// Run after npm ci --prefix architecture. The normal web build uses the baked asset.
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const root=fileURLToPath(new URL('../../',import.meta.url))
const require=createRequire(process.argv[2]?resolve(process.argv[2],'package.json'):import.meta.url)
const {NodeIO}=require('@gltf-transform/core')
const {EXTMeshoptCompression,KHRMaterialsUnlit}=require('@gltf-transform/extensions')
const {MeshoptEncoder,MeshoptDecoder}=require('meshoptimizer')
const {Vector3,BoxGeometry,Quaternion}=require('three')
await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready])
const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMaterialsUnlit])
 .registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder})
const source=readFileSync(join(root,'source/public/3d/models/Donga.glb.gz'))
const doc=await io.readBinary(gunzipSync(source))
const scene=doc.getRoot().getDefaultScene(),info=scene.getExtras()
const byName=name=>doc.getRoot().listMeshes().find(m=>m.getName()===name)
const frame=byName('D11_LUUX_Bracing')
const panel=byName('D10_LUUX_4728x5760').listPrimitives()[0]
const pos=panel.getAttribute('POSITION').getArray()
const [cols,rows]=info.luux.native
const {width,bottom}=info.luux
assert.equal(pos.length,cols*rows*3)
const V=(...args)=>new Vector3(...args)
const vertex=(i,j)=>V().fromArray(pos,3*(j*cols+i))
const base=vertex(0,0).y
assert.ok(Math.abs(base-bottom)<.001)
// Keep the underside, curvature and return at the original depth. Use the
// real panel grid in world coordinates so the skin and UVs never have to move.
function skin(u,y){
 const f=Math.min(width,Math.max(0,u))*(cols-1)/width
 const i=Math.min(cols-2,Math.floor(f))
 const at=j=>vertex(i,j).lerp(vertex(i+1,j),f-i)
 let j=1
 while(j<rows-1&&at(j).y<y)j++
 const lo=at(j-1),hi=at(j)
 return lo.lerp(hi,(y-lo.y)/(hi.y-lo.y))
}
function tie(u,y,back){
 const d=skin(u+.08,y).sub(skin(u-.08,y))
 const depth=back?(u<24?1.394-.17*Math.exp(-u*2):u>=47?Math.max(.39,1.035-(u-47)*.281):.791+.011*(u-24)):.233
 return skin(u,y).addScaledVector(V(d.z,0,-d.x).normalize(),depth)
}
// Transfer the original baked shading at attachment points. Missing samples
// use that material's average rather than a fully lit surface behind the LED.
const nearby=p=>p.map(x=>Math.round(x*2)).join(',')
function bakedShade(primitive){
 const xyz=primitive.getAttribute('POSITION').getArray(),rgba=primitive.getAttribute('COLOR_0').getArray()
 const cells=new Map(),mean=[0,0,0,0]
 for(let i=0;i<xyz.length/3;i++){
  const key=nearby([xyz[3*i],xyz[3*i+1],xyz[3*i+2]])
  let sample=cells.get(key)
  if(!sample){sample=[0,0,0,0];cells.set(key,sample)}
  for(let c=0;c<3;c++){mean[c]+=rgba[i*4+c];sample[c]+=rgba[i*4+c]}
  sample[3]++;mean[3]++
 }
 return p=>{
  const [r,g,b,n]=cells.get(nearby(p))||mean
  return [Math.round(r/n),Math.round(g/n),Math.round(b/n),255]
 }
}
const materials=new Map(),parts=new Map()
function discard(p){
 const attributes=[...p.listAttributes(),p.getIndices()]
 p.dispose()
 for(const a of attributes){
  assert.ok(a.listParents().every(parent=>parent===doc.getRoot()))
  a.dispose()
 }
}
let oldTriangles=0,oldVertices=0
for(const p of frame.listPrimitives()){
 const name=p.getMaterial().getName()
 if(name!=='zinc'){
  materials.set(name,p.getMaterial())
  parts.set(name,{points:[],normals:[],indices:[],colors:[],shade:bakedShade(p)})
 }
 oldTriangles+=p.getIndices().getCount()/3
 oldVertices+=p.getAttribute('POSITION').getCount()
 discard(p)
}
// The original generator batches by material. Some batches contain both
// access hardware and equipment. Slice at complete component boundaries.
let removedTriangles=0,removedVertices=0
function keep(mesh,material,expected,first,count){
 const p=mesh.listPrimitives().find(q=>q.getMaterial().getName()===material)
 const ix=p.getIndices(),n=p.getAttribute('POSITION').getCount()
 assert.equal(ix.getCount(),expected*3,'Review D11 source layout: '+material)
 removedTriangles+=expected-count
 if(!count){removedVertices+=n;discard(p);return}
 const indices=ix.getArray().slice(first*3,(first+count)*3)
 assert.equal(indices.length,count*3)
 const lo=indices.reduce((a,b)=>Math.min(a,b)),hi=indices.reduce((a,b)=>Math.max(a,b))
 assert.equal(new Set(indices).size,hi-lo+1)
 for(const a of [...p.listAttributes(),ix]){
  assert.equal(a.listParents().filter(parent=>parent!==doc.getRoot()).length,1)
 }
 for(const a of p.listAttributes()){
  const stride=a.getElementSize()
  a.setArray(a.getArray().slice(lo*stride,(hi+1)*stride))
 }
 ix.setArray(indices.map(i=>i-lo))
 removedVertices+=n-(hi-lo+1)
}
const edge=byName('D11_LUUX_Perimeter'),service=byName('D11_LUUX_Service')
// Keep both horizontal edge bands but remove both directions of end bracing.
keep(edge,'beamGrey',9720,0,9240)
keep(edge,'zinc',480,0,0)
// Omit the stair flights, rails, stringers, ladders and bottom X ribs.
// The shared aluminium, steel and zinc batches retain equipment and fan rings.
keep(service,'zincEdge',4528,0,0)
keep(service,'beamGrey',480,0,0)
keep(service,'alu',11352,11256,96)
keep(service,'steel',10080,3120,6960)
keep(service,'zinc',1056,0,96)
const box=new BoxGeometry(),axis=V(0,0,1)
function beam(material,a,b,w,h=w){
 const part=parts.get(material),start=part.points.length/3
 const u=b.clone().sub(a),len=u.length(),mid=a.clone().lerp(b,.5)
 assert.ok(len>.01)
 const q=new Quaternion().setFromUnitVectors(axis,u.normalize())
 for(let i=0;i<24;i++){
  const p=V().fromBufferAttribute(box.attributes.position,i).multiply(V(w,h,len)).applyQuaternion(q).add(mid)
  const n=V().fromBufferAttribute(box.attributes.normal,i).applyQuaternion(q)
  const xyz=p.toArray()
  part.points.push(...xyz);part.normals.push(...n.toArray());part.colors.push(...part.shade(xyz))
 }
 for(const i of box.index.array)part.indices.push(start+i)
}
// Every second vertical station with double-storey rails and depth ties.
// Retain the corner at 47 m and break the long rear spans at the return.
const stations=[...Array.from({length:17},(_,i)=>i*1.5),
 ...Array.from({length:11},(_,i)=>26+2*i),47,48.5,width]
const levels=Array.from({length:11},(_,i)=>bottom+.215+(i===0?0:i===10?60.04:i*6+.07))
const grid=levels.map(y=>stations.map(u=>[tie(u,y,false),tie(u,y,true)]))
for(const [k,row] of grid.entries()){
 for(const [i,[front,back]] of row.entries()){
  const next=row[i+1],up=grid[k+1]
  beam('steelDark',front,back,.078)
  if(next){
   beam('beamGrey',front,next[0],.078,.106)
   beam('beamGrey',back,next[1],.096,.11)
  }
  if(!up)continue
  beam('beamGrey',front,up[i][0],.10)
  beam('powderBlue',back,up[i][1],.11)
 }
}
const buffer=doc.getRoot().listBuffers()[0]
const acc=(type,data)=>doc.createAccessor().setType(type).setBuffer(buffer).setArray(data)
let vertices=0,triangles=0
for(const [name,{points,normals,indices,colors}] of parts){
 assert.ok(points.length>0&&points.length/3<65535&&points.every(Number.isFinite))
 const p=doc.createPrimitive().setMaterial(materials.get(name))
 p.setAttribute('POSITION',acc('VEC3',new Float32Array(points)))
 p.setAttribute('NORMAL',acc('VEC3',new Float32Array(normals)))
 p.setAttribute('COLOR_0',acc('VEC4',new Uint8Array(colors)).setNormalized(true))
 p.setIndices(acc('SCALAR',new Uint16Array(indices)))
 frame.addPrimitive(p)
 vertices+=points.length/3;triangles+=indices.length/3
}
const delta=triangles-oldTriangles-removedTriangles
const stats={triangles:info.triangles+delta,drawnTriangles:info.drawnTriangles+delta}
scene.setExtras({...info,...stats,vertices:info.vertices+vertices-oldVertices-removedVertices,bracedBays:0,inspectionLadders:0,
 eventFrame:{levels:levels.length,stations:stations.length,triangles,vertices}})
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})
const raw=await io.writeBinary(doc)
const data=gzipSync(raw,{level:8})
const dst=join(root,'editions/dots')
const meta={...stats,bytes:raw.byteLength}
const original=createHash('sha256').update(source).digest('hex')
writeFileSync(join(dst,'Donga.glb.gz'),data)
writeFileSync(join(dst,'donga-stats.json'),JSON.stringify({original,stats:meta,frame:{oldTriangles,triangles,oldVertices,vertices,bays:0,removedTriangles,removedVertices}},null,2)+'\n')
console.log({oldTriangles,triangles,delta,oldVertices,vertices,removedTriangles,oldBytes:source.length,bytes:data.length,meta})
