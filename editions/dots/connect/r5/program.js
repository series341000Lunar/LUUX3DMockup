import chase from './Chase.json' with {type:'json'}
import rise from './Rise.json' with {type:'json'}
import {STAR_ORIGIN} from '../routes.js'
import flight from '../r3/Flight.json' with {type:'json'}

const mix=(x,y,t)=>x+(y-x)*t
const ramp=(n,a,b)=>Math.max(0,Math.min(1,(n-a)/(b-a)))
const smooth=t=>t*t*(3-2*t)
const smoother=t=>t*t*t*(10+t*(6*t-15))
const ease=(n,a,b)=>smooth(ramp(n,a,b))
const list=(count,at)=>Array.from({length:count},(_,frame)=>({...at(frame),frame,ease:'linear'}))
const channels=['eye','lookAt']
function sample(keys,f){
 const j=Math.max(0,keys.findLastIndex(k=>k.frame<=f))
 const a=keys[j],b=keys[j+1]
 if(!b||f===a.frame)return a
 const t=ramp(f,a.frame,b.frame),u=a.ease==='smooth'?smooth(t):t
 const key={offset:[0,0],fov:mix(a.fov,b.fov,u),near:mix(a.near,b.near,u)}
 for(const kind of channels)key[kind]=a[kind].map((v,i)=>mix(v,b[kind][i],u))
 return key
}
// Each knot stores input frame, sampled frame, derivative. A single Hermite
// mapping per track keeps anticipation separate from the speed of the throw.
function retime(knots,n){
 if(n<=knots[0][0]||n>=knots.at(-1)[0])return n
 const i=knots.findLastIndex(k=>k[0]<=n)
 const [x,a,m]=knots[i],[y,b,r]=knots[i+1]
 const t=(n-x)/(y-x)
 return mix(a,b,smooth(t))+(y-x)*t*(1-t)*((1-t)*m-t*r)
}
const followLight=[[371,371,1],[407,411,.48],[420,414,.18],[443,443,1.13],[463,463,1]]
const release=[[379,379,1],[411,412,.39],[421,414,.2],[426,425.4,2.65],[433,437,1],[465,465,1]]
export const throwTime=n=>retime(release,n)
export function viewerTime(n){
 // A slow lift, then carry the observer through the old N195 pose without
 // a second stop. The two pulses still use the unmodified absolute clock.
 if(n>139&&n<251)return n-16.5*(ease(n,139,179)-ease(n,182,251))
 return retime(followLight,n)
}
function launch(keys,n){
 const key=sample(keys,viewerTime(n))
 // The release peaks at N426. Give the light room to rise without
 // accelerating the dolly a second time or changing the lens.
 if(n>421&&n<453)return {...key,offset:[0,.35*ease(n,421,432)*(1-ease(n,432,453))]}
 return key
}
function music(take){
 return list(take.frames,i=>{
  const k=sample(take.keys,i)
  return {...k,offset:[0,.132*ease(i,26,38)]}
 })
}
function selfie(take){
 const knots=take.keys
 // Land at the portrait pose three frames later with zero tangent.
 // Use the existing air, landing and exposure poses in their original order.
 const times=[0,12,28,53]
 function value(i,get){
  const j=Math.min(2,times.findLastIndex(x=>x<=i))
  const t=ramp(i,times[j],times[j+1]),h=times[j+1]-times[j]
  const derivative=k=>k===0?(get(knots[1])-get(knots[0]))/12:
   k===1?(get(knots[2])-get(knots[0]))/28:0
  return mix(get(knots[j]),get(knots[j+1]),smooth(t))+h*t*(1-t)*((1-t)*derivative(j)-t*derivative(j+1))
 }
 return list(take.frames,i=>{
  const p={offset:[0,0],fov:value(i,k=>k.fov),near:value(i,k=>k.near)}
  for(const name of channels)p[name]=knots[0][name].map((_,j)=>value(i,k=>k[name][j]))
  return p
 })
}
// R4's N545 uses the eye-level calibrated Front Sweet Spot position.
const [x,y,z]=STAR_ORIGIN,eye=flight.takes[1].keys[40].eye
const radius=Math.hypot(eye[0]-x,eye[2]-z)
const heading=Math.atan2(eye[0]-x,eye[2]-z)
const arc=1.5*Math.PI/180
export const titleYaw=heading
function finish(i){
 const u=ramp(i,0,109),t=.36*smooth(u)+.64*smoother(u)
 const d=mix(12,radius,t)
 const az=heading+arc*smoother(ramp(i,16,107))
 const h=mix(y,1.78,smoother(ramp(i,10,103)))
 const lift=6.7*smoother(ramp(i,11,37))*(1-smoother(ramp(i,48,91)))
 return {
  eye:[x+Math.sin(az)*d,h,z+Math.cos(az)*d],
  lookAt:[x,y+lift,z],offset:[0,0],fov:39.5+.5*t,near:.20+10.46*smoother(ramp(i,75,103))
 }
}
export function fifthProgram(r4){
 const old=r4.takes
 const changes=new Map([
  [0,list(545,i=>launch(old[0].keys,i))],
  [3,chase.takes[0].keys],[7,music(old[7])],[8,selfie(old[8])],
  [13,rise.takes[0].keys],[14,list(130,finish)]
 ])
 const takes=old.map((take,i)=>{
  const keys=changes.get(i)||take.keys
  if(changes.has(i)&&(keys[0].frame!==0||keys.at(-1).frame!==take.frames-1))throw Error('R5 camera range '+i)
  return {...take,cue:'r5',keys}
 })
 return {...r4,takes}
}
