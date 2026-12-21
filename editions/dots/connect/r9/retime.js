import {ninthClock,trafficClock} from './program.js'
import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'

// Approved B preview, in global 30 fps R9 frames. Travel 47, 30 and 22
// original intervals in 29, 60 and 10. Unit slope at both outside joins.
function ramp(t,start,end){
 const x=Math.max(0,Math.min(1,(t-start)/(end-start)))
 return (end-start)*x*x*x*(1-.5*x)+Math.max(0,t-end)
}
export function timeB(n){
 if(n<=900||n>=999)return n
 if(n<929)return n+.75*ramp(n,900,910)
 if(n<=989)return 947+(n-929)*.5
 return 977+(n-989)*2.5-1.5*ramp(n,995,999)
}

export function ninthBClock(local){
 const n=snap(origin+local*30)
 return ninthClock((timeB(n)-origin)/30)
}
export function trafficB(at,hz){
 const value=trafficClock(at,hz)
 return frame=>value(timeB(frame*30/hz)*hz/30)
}

// Sample the same linear R9 keys as the renderer. Bake the changed span
// into the editable T03 track so the director and USD see true output times.
export function ninthBProgram(r9){
 let start=0
 const takes=r9.takes.map(t=>{
  const take={...t,cue:'r9b'}
  if(start<=900&&start+t.frames>999){
   const first=900-start,last=999-start
   const keys=t.keys.filter(k=>k.frame<=first)
   for(let frame=first+1;frame<last;frame++){
    const f=timeB(start+frame)-start
    const j=t.keys.findLastIndex(k=>k.frame<=f)
    const a=t.keys[j],b=t.keys[j+1]
    if(!t.targeted||a.ease!=='linear'||!b)throw Error('R9B needs the linear R9 launch')
    const u=(f-a.frame)/(b.frame-a.frame)
    const mix=(x,y)=>x+(y-x)*u
    const key={frame,ease:'linear',fov:mix(a.fov,b.fov),near:mix(a.near,b.near)}
    for(const k of ['eye','lookAt','offset'])key[k]=a[k].map((v,i)=>mix(v,b[k][i]))
    keys.push(key)
   }
   take.keys=keys.concat(t.keys.filter(k=>k.frame>=last))
  }
  start+=t.frames
  return take
 })
 return {...r9,takes}
}
