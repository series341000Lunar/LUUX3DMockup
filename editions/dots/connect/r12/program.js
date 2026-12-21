import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'
import {eleventhClock,insert,interview as oldSpan,duration as oldLength} from '../r11/program.js'

export const interview=150,cut=insert+interview,trim=oldSpan-interview
export const duration=oldLength-trim,pivot=[-4.30,.16,50.70],yaw=-.086
export function twelfthClock(local){
 const n=Math.min(duration-1,Math.max(0,snap(origin+30*local)))
 // Keep the first 150 ambient frames at real speed. The following Open
 // Studio pick-up still refers to its original, uncompressed master frame.
 const src=n<cut?n:n+trim
 return {...eleventhClock((src-origin)/30),r12Frame:n}
}
const mix=(a,b,t)=>a+(b-a)*t
const smooth=t=>t*t*(3-2*t)
export function interviewKey(frame){
 const t=smooth(frame/(interview-1))
 const angle=mix(.361,.294,t),distance=mix(4.17,3.78,t)
 const lookAt=[pivot[0]+.23,1.16,pivot[2]+.06]
 const eye=[lookAt[0]+distance*Math.sin(angle),mix(1.26,1.39,t),lookAt[2]+distance*Math.cos(angle)]
 return {frame,eye,lookAt,fov:37.5,near:.065,ease:'linear',offset:[0,0]}
}
function cookieKeys(start,count){
 // One camera move across the two contiguous palm takes. Preserve the
 // landing without lifting the camera to follow the former hand wave.
 return Array.from({length:count},(_,frame)=>{
  const u=smooth((start+frame-1449)/52)
  const lookAt=[19.10,mix(1.753,1.80,u),21.14]
  const dx=mix(-.53,-.66,u),dz=mix(-1.69,-1.55,u)
  const a=mix(.226,.192,u)
  const eye=[lookAt[0]+dx*Math.cos(a)+dz*Math.sin(a),mix(1.59,1.69,u),lookAt[2]+dz*Math.cos(a)-dx*Math.sin(a)]
  return {frame,eye,lookAt,fov:mix(34.4,33.1,u),near:.065,ease:'linear',offset:[0,0]}
 })
}
export function twelfthProgram(r11){
 let start=0
 const takes=r11.takes.map((source,j)=>{
  const t={...source,cue:'r12',connectOffset:(start-origin)/30}
  if(j===9||j===10)t.keys=cookieKeys(start,t.frames)
  if(j===11){
   if(start!==insert||t.frames!==oldSpan)throw Error('Need the R11 field report')
   t.frames=interview
   t.keys=Array.from({length:interview},(_,i)=>interviewKey(i))
  }
  start+=t.frames
  return t
 })
 const move=k=>({...k,frame:k.frame>insert?Math.max(insert,k.frame-trim):k.frame})
 if(start!==duration||takes.length!==16)throw Error('Invalid R12 duration')
 return {...r11,takes,sun:r11.sun.map(move),traffic:r11.traffic.map(move)}
}
