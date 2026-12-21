import {sixthClock,roofEntry} from '../r6/timing.js'
import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'

export const roofEnd=1505,added=60,last=1979
export function previous(n){
 if(n<=roofEntry)return n
 if(n>=roofEnd)return n-added
 return roofEntry+(n-roofEntry)*38/98
}
export function seventhClock(local){
 const n=Math.min(last,Math.max(0,snap(origin+30*local)))
 return {...sixthClock((previous(n)-origin)/30),r7Frame:n}
}
export function seventhProgram(r6){
 let frame=0
 const takes=r6.takes.map((t,i)=>{
  const change=i===12
  const keys=change?t.keys.map(k=>({...k,frame:Math.round(k.frame*98/38)})):t.keys
  const frames=t.frames+(change?added:0)
  const take={...t,frames,keys,cue:'r7',connectOffset:(frame-origin)/30}
  frame+=frames
  return take
 })
 if(frame!==last+1)throw Error('R7 duration')
 const sun=r6.sun.map(k=>k.frame<=roofEntry?k:{...k,frame:k.frame+added})
 return {...r6,takes,sun}
}
