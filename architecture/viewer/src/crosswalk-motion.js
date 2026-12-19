import {cycle,offsets,greens} from './traffic-flow.js'
import routes from './crossings.json' with {type:'json'}

const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// Curb and ramp elevations in millimetres, sampled on the walkable GLB surface.
function profile(samples){
 return d=>{
  const t=d*10
  let lo=0,hi=samples.length-1
  while(hi-lo>1){const m=(lo+hi)>>1;if(samples[m][0]<=t)lo=m;else hi=m}
  const [i,h]=samples[lo],[j,k]=samples[hi]
  return (h+(k-h)*clamp((t-i)/(j-i)))*.001
 }
}
export const crossings=routes.map(r=>{
 const {origin:[x,z],end:[u,v],speed,delay,signal}=r
 const length=Math.hypot(u-x,v-z),yaw=Math.atan2(u-x,v-z)
 const ramp=.57, duration=length/speed+ramp
 const axis=Math.abs(u-x)>Math.abs(v-z)?'ew':'ns'
 const [start,finish]=greens[axis]
 if(start+delay+duration>=finish-4)throw Error('보행 시간 부족 '+r.id)
 const height=profile(r.ground)
 function at(time){
  const local=time+offsets[signal],period=Math.floor(local/cycle)
  const reverse=!!(period%2)
  const t=local-period*cycle-start-delay
  const turn=smooth((t-duration-.54)/1.58)
  const dt=Math.min(t,duration-t)
  const s=Math.max(0,dt<ramp?Math.max(0,dt)**2/(2*ramp):dt-ramp/2)*speed
  const distance=t<duration/2?s:length-s
  const d=reverse?length-distance:distance,f=d/length
  const grade=height(d+.26)-height(d-.26)
  const y=(height(d-.16)+2*height(d)+height(d+.16))/4
  return {id:r.id,x:x+(u-x)*f,z:z+(v-z)*f,y,grade:reverse?-grade:grade,
   yaw:yaw+Math.PI*((reverse?1:0)+turn),distance,travel:smooth(dt/ramp),
   turn:Math.sin(turn*Math.PI),walking:dt>0,reverse}
 }
 return {...r,axis,at,length,duration}
})
