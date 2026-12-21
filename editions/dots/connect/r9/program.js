import {eighthClock,last as end8} from '../r8/program.js'
import {snap} from '../revision/timing.js'
import {origin} from '../r4/timing.js'

// Native 30 fps addresses. One second of black, two seconds of exposure,
// then the R8 master. Six original intervals are stretched to thirty.
export const lead=90,first=857,finish=863,slowIn=lead+first,slowOut=slowIn+30
export const rate=(finish-first)/(slowOut-slowIn)
export const shift=slowOut-finish,last=end8+shift
export function previous(n){
 if(n<=lead)return 0
 if(n<=slowIn)return n-lead
 if(n<slowOut)return first+(n-slowIn)*rate
 return n-shift
}
export const output=f=>f<=first?f+lead:f<finish?slowIn+(f-first)/rate:f+shift
export function exposure(n){
 const u=Math.min(1,Math.max(0,(n-29)/61))
 return .4*u+.6*u*u*(3-2*u)
}
export function ninthClock(local){
 const r9Frame=Math.max(0,Math.min(last,snap(origin+local*30)))
 const source=previous(r9Frame)
 return {...eighthClock((source-origin)/30),r9Frame}
}
// Integrate only the portions of the traffic curve that advance in the
// master. Edited traffic keys remain at their displayed output frames.
export function trafficClock(at,hz){
 const a=lead*hz/30,b=slowIn*hz/30,c=slowOut*hz/30
 const start=at(a).seconds,on=at(b).seconds,off=at(c).seconds
 return f=>{
  const value=at(f)
  if(f<=a)return {...value,seconds:0}
  const excess=f<=b?0:((f<c?value.seconds:off)-on)*(1-rate)
  return {...value,seconds:value.seconds-start-excess}
 }
}
export function ninthProgram(r8){
 let head=0
 const takes=r8.takes.map((t,i)=>{
  const end=head+t.frames,start=i?output(head):0
  const keys=t.keys.map(k=>({...k,frame:Math.round(output(head+k.frame)-start)}))
  if(i===0)keys.unshift({...keys[0],frame:0,ease:'hold'})
  head=end
  return {...t,cue:'r9',frames:output(end)-start,keys,connectOffset:(start-origin)/30}
 })
 const move=k=>({...k,frame:k.frame?Math.round(output(k.frame)):0})
 if(takes.reduce((n,t)=>n+t.frames,0)!==last+1)throw Error('R9 duration')
 return {...r8,takes,sun:r8.sun.map(move),traffic:r8.traffic.map(move)}
}
