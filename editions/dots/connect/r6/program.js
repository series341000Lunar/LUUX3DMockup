import {STAR_ORIGIN} from '../routes.js'
import base from '../r5/Rise.json' with {type:'json'}
import {cameraFrame,delay,last,ramp,ease,clamp} from './timing.js'
import {origin} from '../r4/timing.js'

const mix=(a,b,t)=>a+(b-a)*t
const vector=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const takeKeys=(frames,fn)=>Array.from({length:frames},(_,i)=>({...fn(i),frame:i,ease:'linear'}))
function sample(track,n){
 const i=Math.floor(n),a=track[i],b=track[i+1]
 if(!b||n===i)return a
 const t=n-i
 return {eye:vector(a.eye,b.eye,t),lookAt:vector(a.lookAt,b.lookAt,t),
   offset:vector(a.offset||[0,0],b.offset||[0,0],t),fov:mix(a.fov,b.fov,t),near:mix(a.near,b.near,t)}
}

// Treat the launch as a distance along R5's path. Separate the early
// pan from camera translation so the second signal can still be followed.
function lift(keys){
 const distance=[0]
 for(let i=140;i<=251;i++){
  const v=keys[i].eye.map((x,j)=>x-keys[i-1].eye[j])
  distance.push(distance.at(-1)+Math.hypot(...v))
 }
 const exit=distance.at(-1)-distance.at(-2)
 const drift=.78,initial=drift*2/41
 const peak=(distance.at(-1)-drift-13*initial-16*exit)/42
 function getTime(n){
  const d=n<=180?drift*((n-139)/41)**2:
   drift+(n-180)*initial+(peak-initial)*ramp(n,180,206)+(exit-peak)*ramp(n,219,251)
  const i=distance.findIndex(v=>v>=d)
  if(i<=0)return i===0?139:251
  return 138+i+clamp((d-distance[i-1])/(distance[i]-distance[i-1]))
 }
 return takeKeys(keys.length,n=>{
  if(n<=139||n>=251)return keys[n]
  const f=getTime(n),k=sample(keys,f)
  // Complete the observer's turn while both signs are still in view.
  const sight=n-.71*ramp(n,139,151)
  const heading=sample(keys,mix(sight,f,ease(n,155,193)))
  return {...k,lookAt:heading.lookAt,fov:heading.fov}
 })
}

// Rotate the actual orbit about the emitter. Carry the same camera into
// the star projection so the spiral still sits on the brightness peak.
const [x,,z]=STAR_ORIGIN
export const ascent=base.takes[0].keys.map(k=>{
 const u=clamp((k.frame+1446-1517)/(1625-1517))
 if(u===0)return k
 const a=Math.PI/10*u**3*(10-15*u+6*u*u)
 const dx=k.eye[0]-x,dz=k.eye[2]-z,c=Math.cos(a),s=Math.sin(a)
 return {...k,eye:[x+dx*c+dz*s,k.eye[1],z+dz*c-dx*s]}
})
export function sixthProgram(r5){
 let start=0
 const takes=r5.takes.map((t,i)=>{
  let keys=t.keys
  if(i===0)keys=lift(keys)
  if(i===13)keys=takeKeys(ascent.length+delay,f=>sample(ascent,cameraFrame(f+1446)-1446))
  // An off-axis film shift keeps the Sweet Spot and the aerial match.
  if(i===14)keys=keys.map(k=>({...k,offset:[-34/960*ease(k.frame,24,73),0]}))
  const frames=t.frames+(i===13?delay:0)
  const take={...t,keys,frames,cue:'r6',connectOffset:(start-origin)/30}
  start+=frames
  return take
 })
 if(start!==last+1)throw Error('R6 duration')
 return {...r5,takes}
}
