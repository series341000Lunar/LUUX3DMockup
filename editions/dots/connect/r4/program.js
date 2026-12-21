import * as T from 'three'
import {origin,shifted,source,burst,cut,resume,hold,blossom,last} from './timing.js'
import {STAR_ORIGIN,route,ease} from '../routes.js'

const V=(...v)=>new T.Vector3(...v)
const gate=V(...STAR_ORIGIN)
const mix=T.MathUtils.lerp
const triplet=(a,b,f)=>a.map((x,i)=>mix(x,b[i],f))
const point=(frame,eye,lookAt,fov,near)=>({frame,eye:eye.toArray(),lookAt:lookAt.toArray(),fov,near,offset:[0,0],ease:'linear'})
function at(keys,f){
 const i=Math.floor(f),a=keys[i],b=keys[i+1]||a,u=f-i
 if(u===0)return a
 return {...a,eye:triplet(a.eye,b.eye,u),lookAt:triplet(a.lookAt,b.lookAt,u),
  fov:mix(a.fov,b.fov,u),near:mix(a.near,b.near,u)}
}
export const distance=age=>{
 const t=T.MathUtils.clamp(age/(cut-burst-1),0,1)
 return 27+32*t*t*(1.55-.55*t)
}
export function axis(shot){
 const back=V(...shot.eye).sub(V(...shot.lookAt)).normalize()
 const right=V(0,1,0).cross(back).normalize()
 const up=back.clone().cross(right)
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right,up,back))
 return {right,up,back,q}
}
function entry(keys,n){
 // Allow the viewer to notice the first response before turning their head.
 // From the second pulse on, reproduce the existing camera exactly.
 const f=n<=74?0:n<102?16+(n-74)*26/28:n<121?42+(n-102)*4/19:n-75
 return {...at(keys,f),frame:n}
}
function orbit(start,finish,i){
 // Uniform polar travel, including the first and last frame. Using the
 // same pivot for the focal point preserves the LED's vertical placement.
 const u=i/199
 const delta=p=>V(...p).sub(gate)
 const polar=p=>Math.atan2(p.x,p.z)
 const a=delta(start.eye),b=delta(finish.eye)
 const angle=polar(b)-polar(a)
 const yaw=V(0,1,0)
 const spin=(x,y)=>{
  const p=delta(x),q=delta(y).applyAxisAngle(yaw,-angle)
  return p.lerp(q,u).applyAxisAngle(yaw,angle*u).add(gate)
 }
 if(i===0||i===199)return {...(i===0?start:finish),frame:i}
 return point(i,spin(start.eye,finish.eye),spin(start.lookAt,finish.lookAt),start.fov,start.near)
}
function launchShot(ref,n){
 const {back,up}=axis(ref)
 const t=ease(n,770,burst)
 const aim=gate.clone().addScaledVector(up,1.86*(1-t))
 const d=n<burst?33.2-6.2*t:distance(n-burst)
 return point(n-745,aim.clone().addScaledVector(back,d),aim,ref.fov,.12)
}
// The real flyer bends around the block under cover of the close-up.
// Follow the carrier, changing only its on-axis distance until the join.
function chase(keys){
 const target=keys[4],dir=V(...target.eye).sub(V(...target.lookAt)),dist=dir.length()
 dir.normalize()
 const lead=route(45,1,V(-84.46,1.6,-125.17))
 const out=[]
 for(let n=cut;n<resume;n++){
  const u=(n-cut)/(resume-cut),p=lead.point((source(n)-750)/30,V())
  const d=mix(2.375,dist,1-(1-u*u)**2.4)
  out.push(point(n-cut,p.clone().addScaledVector(dir,d),p,target.fov,mix(.035,target.near,ease(u,.08,.52))))
 }
 return out.concat(keys.slice(4).map(k=>({...k,frame:k.frame-4+resume-cut})))
}
export function fourthProgram(r3){
 const prev=r3.takes,front=prev[1].keys,ref=front[114]
 const first=prev[0].keys
 const sky=prev[14].keys
 const extend=blossom-hold,freeze=1505-1326
 const high=sky.map(k=>k.frame<=freeze?k:{...k,frame:k.frame+extend})
 high.splice(freeze+1,0,{...sky[freeze],frame:freeze+extend})
 const shot=(name,keys)=>({name,mode:'fly',frames:keys.at(-1).frame+1,targeted:true,safeWidth:1.12,keys})
 const track=[
  shot('Two pulses',Array.from({length:545},(_,i)=>entry(first,i))),
  shot('Sweet Spot · orbit',Array.from({length:200},(_,i)=>orbit(front[40],ref,i))),
  shot('Astra · breakout',Array.from({length:cut-745},(_,i)=>launchShot(ref,745+i))),
  shot('Felipe · reveal',chase(prev[4].keys)),
  ...prev.slice(5,14),shot('Astra to Blossom',high),prev[15]
 ]
 let frame=0
 const takes=track.map((take,i)=>{
  const connectOffset=(frame-origin)/30
  frame+=take.frames
  const name=String(i+1).padStart(2,'0')+' · '+take.name.replace(/^\d+\s*·\s*/,'')
  return {...take,name,cue:'r4',connectOffset}
 })
 if(frame!==last+1)throw Error('R4 take lengths')
 // The extra four seconds precede the original tracking section. Align
 // all cars and pedestrians with the previous film from M814 onwards.
 const sun=r3.sun.map(k=>({...k,frame:k.frame?shifted(k.frame):0}))
 return {...r3,takes,sun,trafficOrigin:r3.trafficOrigin-4}
}
