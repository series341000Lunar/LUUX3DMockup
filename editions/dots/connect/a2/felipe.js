import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import source from './felipe-fix.json' with {type:'json'}

// Felipe_fix.max, evaluated in Max 2027. The file contains a gzip stream
// of the GLB's BIN chunk: XYZ metres, unit normals, uint16 triangle indices.
// Five closed, smooth parts use solid V-Ray colours, no bitmap or UV channels.
// Decode once on first use, synchronously so direct seeks never show a proxy.
function geometry(){
 const text=atob(source.gzip)
 const data=new Uint8Array(text.length)
 for(let j=0;j<text.length;j++)data[j]=text.charCodeAt(j)
 const raw=gunzipSync(data)
 let offset=0
 function read(Type,count){
  const a=new Type(raw.buffer,raw.byteOffset+offset,count)
  offset=(offset+a.byteLength+3)&~3
  return a
 }
 const parts=source.parts.map(({n,t,eyes,rgb})=>({n,t,eyes,rgb,
  vertices:read(Float32Array,3*n),normals:read(Float32Array,3*n),faces:read(Uint16Array,3*t)
 }))
 if(offset!==raw.byteLength)throw Error('Invalid Felipe geometry length')
 return [false,true].map(eyes=>{
  const set=parts.filter(p=>p.eyes===eyes)
  const n=set.reduce((a,b)=>a+b.n,0),t=set.reduce((a,b)=>a+b.t,0)
  const pos=new Float32Array(3*n),normal=new Float32Array(3*n),color=new Float32Array(4*n),index=new Uint16Array(3*t)
  let at=0,face=0
  for(const part of set){
   pos.set(part.vertices,3*at)
   normal.set(part.normals,3*at)
   for(let j=0;j<part.n;j++)color.set(part.rgb,(at+j)*4)
   for(const i of part.faces)index[face++]=i+at
   at+=part.n
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(pos,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('color',new T.BufferAttribute(color,4))
  g.computeBoundingBox();g.computeBoundingSphere()
  return g
 })
}

export function makeFelipe12({lead}){
 const {batch,index}=lead
 const meshes=geometry().map((g,i)=>{
  const original=i?batch.eyes:batch.body
  const mesh=new T.Mesh(g,original.material)
  mesh.name=i?'Ilmin · Felipe fix eyes':'Ilmin · Felipe close-up'
  mesh.userData.felipeFix=true
  mesh.matrixAutoUpdate=false
  mesh.frustumCulled=false
  mesh.castShadow=original.castShadow
  mesh.receiveShadow=original.receiveShadow
  mesh.layers.mask=original.layers.mask
  mesh.renderOrder=original.renderOrder
  return {mesh,original}
 })
 const park=new T.Matrix4().makeScale(0,0,0)
 function restore(){
  for(const {mesh,original} of meshes){
   if(!mesh.parent)continue
   original.setMatrixAt(index,mesh.matrix)
   original.instanceMatrix.needsUpdate=true
   mesh.removeFromParent()
  }
 }
 function apply(n){
  if(n<285||n>=635)return restore()
  // The existing prologue owns the squash, turn, throw and both blinks.
  // Use its evaluated matrices unchanged, including the closed-eye pose.
  for(const {mesh,original} of meshes){
   if(mesh.parent)continue
   original.getMatrixAt(index,mesh.matrix)
   mesh.matrixWorldNeedsUpdate=true
   original.add(mesh)
   original.setMatrixAt(index,park.copyPosition(mesh.matrix))
   original.instanceMatrix.needsUpdate=true
  }
 }
 function dispose(){restore();for(const {mesh} of meshes)mesh.geometry.dispose()}
 return {apply,restore,dispose}
}