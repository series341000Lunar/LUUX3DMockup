import {outputClock,origin} from '../r4/timing.js'
import {snap} from '../revision/timing.js'

// N is always the 64 s output. The cues inherited from R5 continue to
// sample that edition's clock, including the aerial 45-frame symbol hold.
export const last=1919,delay=30,roofEntry=1407
export const clamp=x=>Math.min(1,Math.max(0,x))
export const smooth=u=>u*u*(3-2*u)
export const ease=(x,a,b)=>smooth(clamp((x-a)/(b-a)))
// Integral of smoothstep; constant velocity outside the transition.
export function ramp(x,a,b){
 const t=clamp((x-a)/(b-a))
 return (b-a)*t*t*t*(1-.5*t)+Math.max(0,x-b)
}
function linger(n,a,b,c,d){
 if(n<=a)return n
 if(n>=d)return n-delay
 return n-delay*(ramp(n,a,b)-ramp(n,c,d))/((c+d-a-b)*.5)
}
export const lightFrame=n=>linger(n,1454,1462,1485,1493)
export const cameraFrame=n=>linger(n,1447,1459,1483,1497)
export function sixthClock(local){
 const n=Math.min(last,Math.max(0,snap(origin+30*local)))
 const show=outputClock((lightFrame(n)-origin)/30)
 return {...show,r6Frame:n}
}
