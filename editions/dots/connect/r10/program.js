import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'
import {ninthBClock,timeB} from '../r9/retime.js'
import {rate,slowIn,slowOut,lead} from '../r9/program.js'

// All edit addresses are zero-based 30 fps frames. The time for actors is
// separate from the sample of the orbit, the traffic and the camera lens.
export const duration=2325
const blend=(x,a,b)=>{
 const u=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return u*u*(3-2*u)
}
const mix=(x,y,t)=>x+(y-x)*t
export function previous(n){
 if(n<635)return n
 if(n<775)return n+60*blend(n,645,695)
 if(n<1164)return n+60
 if(n<1272)return 1224+Math.min(n-1164,107)*44/107
 if(n<1317)return n-3
 if(n<1449)return 1314+Math.min(53,n-1317)
 return n-81
}
export function tenthClock(local){
 const n=Math.min(duration-1,Math.max(0,snap(origin+30*local)))
 return {...ninthBClock((previous(n)-origin)/30),r10Frame:n}
}
// Keep time-of-day cuts and traffic keys editable in the new time domain.
// Only the launch ramp changes simulation speed. Reaction shots run at 1x.
export function traffic10(at,hz){
 const k=hz/30,b=(slowIn-60)*k,c=(slowOut-60)*k
 const start=at(lead*k).seconds,on=at(b).seconds,off=at(c).seconds
 return f=>{
  const n=f/k
  if(n<=lead)return {...at(f),seconds:0}
  const u=n>=840&&n<939?(timeB(n+60)-60)*k:f
  const a=at(u)
  const excess=u<=b?0:((u<c?a.seconds:off)-on)*(1-rate)
  return {...a,seconds:a.seconds-start-excess}
 }
}
function keyAt(keys,f){
 const i=Math.max(0,keys.findLastIndex(k=>k.frame<=f))
 const a=keys[i],b=keys[i+1]
 if(!b||f===a.frame)return {...a,eye:a.eye.slice(),lookAt:a.lookAt.slice()}
 const u=(f-a.frame)/(b.frame-a.frame)
 const key={...a,fov:mix(a.fov,b.fov,u),near:mix(a.near??.1,b.near??.1,u)}
 for(const k of ['eye','lookAt','offset'])key[k]=(a[k]??[0,0]).map((v,i)=>mix(v,b[k]?.[i]??0,u))
 return key
}
function orbit(k,yaw){
 const p=k.lookAt,dx=k.eye[0]-p[0],dz=k.eye[2]-p[2]
 const c=Math.cos(yaw),s=Math.sin(yaw)
 k.eye[0]=p[0]+c*dx+s*dz;k.eye[2]=p[2]-s*dx+c*dz
}
function camera(t,j,i,count){
 const u=i/(count-1)
 const f=j===1?199*u:j===6?44*(.04+.60*blend(i,-5,47)+.36*blend(i,52,117)):j===8?Math.min(53,i):i
 const k=keyAt(t.keys,f)
 if(j===4||j===5){
  const w=blend(j===4?i:116+i,0,119)
  orbit(k,.084*w)
  k.eye[1]+=.072*w
  k.fov-=1.55*w
 }
 if(j===6){
  orbit(k,-.145-.05*blend(i,57,112))
  k.lookAt[1]-=.045*(1-blend(i,55,103))
 }
 // Preserve the same sight line through the cut on the palm.
 if(j===9||j===10){
  orbit(k,.219)
  k.eye[1]+=.046
 }
 if(j===8){
  // Keep both eyes above the sleeve, then follow the phone down. A single
  // uninterrupted arc exposes the display between the two sight lines.
  const join=blend(i,0,45),post=blend(i,62,113),lean=blend(i,77,130)
  orbit(k,.24*join-1.077*post)
  const radius=1-.125*join-.17*lean
  k.eye=k.eye.map((v,j)=>mix(k.lookAt[j],v,radius))
  k.lookAt[1]-=.112*post
  k.eye[1]+=.157*join+.05*post
  k.fov+=2.4*post
 }
 return {...k,frame:i,ease:'linear'}
}
export function tenthProgram(base){
 let cursor=0,src=0
 const starts=new Map()
 const takes=base.takes.map((t,j)=>{
  const frames=({1:140,6:108,8:132})[j]??t.frames
  const connectOffset=(cursor-origin)/30
  starts.set(src,cursor);src+=t.frames;cursor+=frames
  const keys=[1,4,5,6,8,9,10].includes(j)?Array.from({length:frames},(_,i)=>camera(t,j,i,frames)):t.keys.map(k=>({...k}))
  const name=({6:'07 · Bow tie bounce',8:'09 · A photo for two'})[j]??t.name
  return {...t,name,cue:'r10',connectOffset,frames,keys}
 })
 if(cursor!==duration||src!==2244)throw Error('R10 requires the complete R9B timeline')
 const move=k=>{
  if(!starts.has(k.frame))throw Error('Unexpected R9B key outside cut')
  return {...k,frame:starts.get(k.frame)}
 }
 return {...base,takes,sun:base.sun.map(move),traffic:base.traffic.map(move)}
}
