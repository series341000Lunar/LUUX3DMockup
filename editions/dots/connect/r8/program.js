import {seventhClock,last as end7} from '../r7/program.js'
import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'

export const last=2129
export function eighthClock(local){
 const r8Frame=Math.min(last,Math.max(0,snap(origin+local*30)))
 // The street choreography lands just once. The outro has its own clock.
 return {...seventhClock(local),r8Frame}
}
export function eighthProgram(r7){
 const takes=r7.takes.map((take,i)=>{
  const t={...take,cue:'r8'}
  if(i===r7.takes.length-1){
   t.frames+=last-end7
   t.keys=[...take.keys,{...take.keys.at(-1),frame:t.frames-1}]
  }
  return t
 })
 if(takes.reduce((n,t)=>n+t.frames,0)!==last+1)throw Error('R8 duration')
 return {...r7,takes}
}
