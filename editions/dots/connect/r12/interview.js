import {pivot,yaw} from './program.js'
import {makeGlass} from './glass.js'

function cues(f){
 const ramp=(a,b)=>{const u=Math.max(0,Math.min(1,(f-a)/(b-a)));return u*u*(3-2*u)}
 const pulse=(c,w)=>Math.exp(-(((f-c)/w)**2))
 const glance=ramp(21,34)-ramp(44,59)
 const talk=1-ramp(35,47)
 return {
  photo:glance,eyeCue:ramp(15,30)-ramp(39,53),ask:talk,listen:ramp(43,61)-.30*ramp(120,143),
  nod:.62*pulse(83,5)+pulse(103,6)+.5*pulse(129,7),
  smile:.32+.18*glance+.42*ramp(69,112),
  blink:Math.max(pulse(40,1.5),pulse(101,1.6),pulse(133,1.48)),
  speaking:ramp(46,56)-ramp(110,127),
  emphasis:.6*pulse(38,6)+pulse(58,6)+.7*pulse(82,5)+.64*pulse(111,6),
  alfredBlink:Math.max(pulse(22,1.5),pulse(73,1.65),pulse(123,1.45)),
  flashFrame:f<120?f:f+300
 }
}
export const field={pivot,yaw,cues,makeGlass}
