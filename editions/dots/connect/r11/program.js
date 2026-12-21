import {origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'
import {tenthClock,duration as baseFrames} from '../r10/program.js'

export const insert=1502,interview=450,end=insert+interview,duration=baseFrames+interview
export const pivot=[2.71,.16,52.23],yaw=-.086
const mix=(a,b,t)=>a+(b-a)*t
function easeIn(t,a,b){const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export function eleventhClock(local){
 const n=Math.min(duration-1,Math.max(0,snap(origin+30*local)))
 const press=n>=insert&&n<end
 const previous=press?insert-1:n<insert?n:n-interview
 return {...tenthClock((previous-origin)/30),r11Frame:n,...(press?{reportFrame:n-insert}:{})}
}
// Bench faces the south pavement. Hold the left side of the gate for the
// transcript. Use one low arc for the dialogue and the photograph sequence.
function interviewKey(frame){
 const t=frame/(interview-1),u=t*t*(3-2*t)
 const a=mix(-.23,-.139,u),r=mix(4.32,3.76,u)
 const lookAt=[pivot[0]-.665,1.127,pivot[2]+.034]
 const eye=[lookAt[0]+r*Math.sin(a),mix(1.046,1.354,u),lookAt[2]+r*Math.cos(a)]
 return {frame,eye,lookAt,fov:36.6,near:.066,ease:'linear',offset:[0,0]}
}
export function eleventhProgram(previous){
 let cursor=0
 const takes=[]
 const add=t=>{
  takes.push({...t,cue:'r11',connectOffset:(cursor-origin)/30})
  cursor+=t.frames
 }
 for(const [j,t] of previous.takes.entries()){
  if(j===11){
   if(cursor!==insert)throw Error('Missing heart to interview transition')
   add({...t,name:'12 · 현장에서 만난 알프레드',safeWidth:1.76,frames:interview,
    keys:Array.from({length:interview},(_,i)=>interviewKey(i))})
  }
  // Give the moving eyes and raised hands headroom in the close-ups.
  if(j===6||j===7){
   const keys=t.keys.map(k=>{
    const a=j===6?.097*easeIn(k.frame,27,60):.056
    return {...k,lookAt:[k.lookAt[0],k.lookAt[1]+a,k.lookAt[2]],fov:k.fov+(j===7?1.55:.7)}
   })
   add({...t,keys})
   continue
  }
  add({...t,name:j<11?t.name:t.name.replace(/^\d+/,String(j+2))})
 }
 const move=k=>k.frame<insert?{...k}:{...k,frame:k.frame+interview}
 if(cursor!==duration||takes.length!==16)throw Error('R11 duration')
 const sun=previous.sun.map(move)
 return {...previous,takes,traffic:previous.traffic.map(move),sun}
}
