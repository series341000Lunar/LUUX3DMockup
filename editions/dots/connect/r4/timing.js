import {masterClock,launch as oldOrigin} from '../r3/timing.js'
import {snap} from '../revision/timing.js'

// N is the new master, M is the existing 56 second show. All addresses
// are absolute. The same cue can be evaluated with no preceding frame.
export const first=44,second=134,burst=831,cut=886,resume=934
export const hold=1625,morph=1670,blossom=1715,last=1889
export const origin=825
function ramp(n,a,b,x,y){return x+(y-x)*(n-a)/(b-a)}
export function pulseTime(n){
 if(n<34)return ramp(n,0,34,0,6)
 if(n<first)return n-28
 if(n<68)return ramp(n,first,68,16,27)
 if(n<104)return ramp(n,68,104,27,42)
 if(n<121)return ramp(n,104,121,42,46)
 return n-75
}
export function source(n){
 if(n<second)return pulseTime(n)
 if(n<burst)return n-75
 if(n<cut)return ramp(n,burst,cut,756,798)
 if(n<resume)return 798+16*((n-cut)/(resume-cut))**3
 if(n<hold)return n-120
 if(n<blossom)return 1505
 return n-210
}
export function outputClock(local){
 const output=Math.min(last,Math.max(0,snap(origin+30*local)))
 return {...masterClock((source(output)-oldOrigin)/30),output}
}
export const shifted=m=>m+(m>=1505?210:m>=814?120:75)
