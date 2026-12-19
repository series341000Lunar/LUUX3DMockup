// World-space anchors are kept in a small manifest. The rigid delta applies
// to each person, their phone shell, display, lenses and their own companion.
import {Matrix4,Vector3} from 'three'
import {frame} from './popup-craft.js'
import placements from './popup-cast.json' with {type:'json'}
export function stageVisitors(people){
 const changed=new Set(),records=[]
 for(const [id,x,z,deg,raise,parts] of placements){
  const [name,idx]=parts[0],actor=people.getObjectByName(name)
  if(!actor?.isInstancedMesh||idx>=actor.count)throw Error('Missing visitor '+id)
  const old=new Matrix4();actor.getMatrixAt(idx,old)
  const scale=old.getMaxScaleOnAxis()
  const transform=new Matrix4().makeRotationY(deg*Math.PI/180).scale(new Vector3(scale,scale,scale)).setPosition(x,.003+raise,z)
  const delta=frame.clone().multiply(transform).multiply(old.invert())
  const adjusted=[]
  for(const [node,i] of parts){
   const part=people.getObjectByName(node)
   if(!part?.isInstancedMesh||i>=part.count)throw Error('Visitor attachment '+node)
   const matrix=new Matrix4();part.getMatrixAt(i,matrix)
   matrix.premultiply(delta);part.setMatrixAt(i,matrix)
   changed.add(part)
   const v=new Vector3().setFromMatrixPosition(matrix).applyMatrix4(frame.clone().invert())
   adjusted.push([node,i,v.x,v.y,v.z])
  }
  records.push([id,x,z,deg,adjusted])
 }
 for(const part of changed){
  part.instanceMatrix.needsUpdate=true
  part.computeBoundingSphere()
  part.computeBoundingBox()
 }
 return records
}
import {BufferAttribute,BufferGeometry} from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import poses from './popup-poses.json' with {type:'json'}

// Only the actors at the photo mark and counters receive new poses.
// Original geometry, UVs, uniforms and the separate crossing skins survive.
function dress(people){
 const changed=new Map()
 for(const [id,a,b] of poses){
  const record=placements.find(r=>r[0]===id),[name,index]=record[5][0]
  const object=people.getObjectByName(name)
  if(!changed.has(object))changed.set(object,[])
  const group=changed.get(object),g=object.geometry
  const shapes=g.morphAttributes
  if(!shapes.position){shapes.position=[];shapes.normal=[];g.morphTargetsRelative=false}
  const start=shapes.position.length
  for(const encoded of b?[a,b]:[a]){
   const data=gunzipSync(Uint8Array.from(atob(encoded),s=>s.charCodeAt(0)))
   const offsets=new Int16Array(data.buffer,data.byteOffset,data.length/2)
   const pos=g.attributes.position.array.slice()
   if(pos.length!==offsets.length)throw Error('Pose mismatch '+name)
   for(let i=0;i<pos.length;i++)pos[i]+=offsets[i]*.0001
   const temp=new BufferGeometry().setAttribute('position',new BufferAttribute(pos,3)).setIndex(g.index)
   temp.computeVertexNormals()
   const normal=temp.attributes.normal
   for(let i=0;i<pos.length;i+=3)if(!offsets[i]&&!offsets[i+1]&&!offsets[i+2]){
    normal.array.set(g.attributes.normal.array.subarray(i,i+3),i)
   }
   shapes.position.push(temp.attributes.position);shapes.normal.push(normal)
  }
  group.push({id,index,start,both:!!b})
 }
 const active=[]
 for(const [o,records]of changed){
  const weights=new Float32Array(o.geometry.morphAttributes.position.length)
  const input={morphTargetInfluences:weights}
  for(let i=0;i<o.count;i++){
   weights.fill(0)
   const r=records.find(a=>a.index===i)
   if(r)weights[r.start]=1
   o.setMorphAt(i,input)
  }
  o.morphTexture.needsUpdate=true
  o.geometry.computeBoundingSphere();o.computeBoundingSphere()
  if(records.some(r=>r.both))active.push({o,input,steps:records.filter(r=>r.both)})
 }
 return t=>{
  for(const {o,input,steps}of active){
   for(const {id,index,start}of steps){
    const wave=id===250?.5+.485*Math.sin(2.52*t):.5+.46*Math.cos(t*(id===252?5.1:4.22)+id)*(.6+.4*Math.cos(t*1.24+id))
    const w=input.morphTargetInfluences
    w.fill(0);w[start]=1-wave;w[start+1]=wave
    o.setMorphAt(index,input)
   }
   o.morphTexture.needsUpdate=true
  }
 }
}
export {dress}
