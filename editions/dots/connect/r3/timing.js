import {snap,reference} from '../revision/timing.js'

// M is the R3 master. R is the R2 editorial frame. The original effect
// clock remains on its own time base, even across the longer studio scene.
export const firstToss=1187,firstRoof=1287,last=1679,launch=750
export const hours=[0,990,1035,1080,1134,1187,1287,1326].map((frame,i)=>({frame,hour:14.5+i}))
export function masterClock(seconds){
 const m=Math.min(last,Math.max(0,snap(launch+seconds*30)))
 const r=m<firstToss?m-120:m<firstRoof?1067+39*Math.min(1,(m-firstToss)/99):m-180
 return {master:m,revision:r,local:((r<0?r:reference(r))-630)/30}
}
