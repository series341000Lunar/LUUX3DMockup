import handRigs from './hand-rigs.json' with {type:'json'}
import {BufferAttribute,Vector3,MathUtils} from 'three'
import rigs from './greetings-rigs.json' with {type:'json'}
import {response} from './montage.js'

// Relative Rodrigues terms. The per-instance coefficients sin(a), 1-cos(a)
// rotate both positions and normals without stretching a waving hand.
function rotationPair(g,mask,stride,channel,center,axis){
 const pivot=new Vector3(...center),v=new Vector3(),a=new Vector3(),b=new Vector3()
 for(const key of ['position','normal']){
  const src=g.attributes[key]
  const first=new BufferAttribute(new Float32Array(src.count*3),3)
  const second=new BufferAttribute(new Float32Array(src.count*3),3)
  for(let i=0;i<src.count;i++){
   const w=mask.charCodeAt(i*stride+channel)/255
   if(!w)continue
   v.fromBufferAttribute(src,i)
   if(key==='position')v.sub(pivot)
   a.crossVectors(axis,v).multiplyScalar(w)
   b.crossVectors(axis,a)
   first.setXYZ(i,a.x,a.y,a.z)
   second.setXYZ(i,b.x,b.y,b.z)
  }
  ;(g.morphAttributes[key]??=[]).push(first,second)
 }
}

const ease=MathUtils.smootherstep
export function makeGreetings(people){
 const batches=[]
 for(const [name,base] of Object.entries(rigs)){
  const {ids,head,yaw}=base,{elbow,mask}=handRigs[name]||base
  const obj=people?.getObjectByName(name)
  if(!obj)continue
  const g=obj.geometry,weights=atob(mask),stride=elbow?2:1
  if(!obj.isInstancedMesh||obj.count!==ids.length||weights.length!==stride*g.attributes.position.count)
   throw Error('Greeting pose mismatch '+name)
  if(!g.morphAttributes.position){
   g.morphTargetsRelative=true
   const tilt=Math.sin(ids[0]*13.7)*.32
   const c=Math.cos(yaw),s=Math.sin(yaw)
   rotationPair(g,weights,stride,0,head,new Vector3(c+tilt*s,0,-s+tilt*c).normalize())
   if(elbow)rotationPair(g,weights,stride,1,elbow,handRigs[name]?new Vector3(1,0,0):new Vector3(0,0,1))
  }
  const input={morphTargetInfluences:new Float32Array(stride*2)}
  for(let i=0;i<ids.length;i++)obj.setMorphAt(i,input)
  obj.morphTexture.needsUpdate=true
  obj.material.needsUpdate=true
  const phone=/__(read|browse|type|portrait|landscape|selfie)$/.test(name)
  const amplitude=name.endsWith('__highFive')?.24:.34
  batches.push({obj,input,phone,amplitude:handRigs[name]?0:amplitude,actors:ids.map(id=>{
   const f=.5+.5*Math.sin(id*71.31)
   return {id,lag:.09*f,rate:.9+.2*f,amount:.84+.16*Math.cos(id*38)}
  })})
 }
 let active=false
 function restore(){
  if(!active)return
  for(const {obj,input,actors} of batches){
   input.morphTargetInfluences.fill(0)
   for(let i=0;i<actors.length;i++)obj.setMorphAt(i,input)
   obj.morphTexture.needsUpdate=true
  }
  active=false
 }
 function apply(t,arrival){
  if(!(t>0&&t<=13))return restore()
  active=true
  const end=1-ease(t,4.76,5)
  for(const {obj,input,phone,amplitude,actors} of batches){
   const values=input.morphTargetInfluences
   for(let i=0;i<actors.length;i++){
    const {id,lag,rate,amount}=actors[i]
    const u=(t-arrival(id)-lag)*rate
    // Look up on approach, dip in acknowledgement, then settle.
    const nod=-.16*ease(u,-.79,-.33)+.35*ease(u,-.28,.06)-.23*ease(u,.06,.39)+.04*ease(u,.39,.72)
    const paired=t>=5?response(id,t-5):null
    const angle=paired?paired[0]:Number.isFinite(u)?nod*amount*end*(phone?.62:1):0
    values[0]=Math.sin(angle)
    values[1]=1-Math.cos(angle)
    if(values.length===4){
     const wave=paired?paired[1]:u>-.86&&u<.65?amplitude*end*ease(u,-.86,-.49)*(1-ease(u,.24,.65))*Math.sin(11.6*u+1.2):0
     values[2]=Math.sin(wave)
     values[3]=1-Math.cos(wave)
    }
    obj.setMorphAt(i,input)
   }
   obj.morphTexture.needsUpdate=true
  }
 }
 return {apply,restore}
}
