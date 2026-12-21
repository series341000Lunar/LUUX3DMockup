import {cuts,output} from './timing.js'
import camera from './Flight.json' with {type:'json'}
import welcome from './Welcome.json' with {type:'json'}

function recut(take,frames,index){
 const ratio=(frames-1)/(take.frames-1)
 const keys=new Map()
 for(const k of take.keys){
  const frame=Math.round(k.frame*ratio)
  let key={...k,frame,eye:[...k.eye],lookAt:[...k.lookAt]}
  if(index===13){
   // Keep the statue and the first light legible in the reverse shot.
   const u=Math.min(1,frame/27),fade=1-u*u*(3-2*u)
   key.eye[2]+=6.2*fade;key.eye[1]-=1.55*fade
   key.lookAt[2]-=15*fade;key.lookAt[1]+=1.5*fade
   key.fov-=3.5*fade
  }
  if(index===17){
   // Land exactly on the final composition at R1479. Neither the printed
   // period nor the rooftop shifts while the six characters keep breathing.
   if(frame>=118)key.frame=frame===129?129:109
   else if(frame>40)key.frame=frame-Math.round(9*((frame-40)/78)**2)
  }
  keys.set(key.frame,key)
 }
 return {...take,frames,keys:[...keys.values()]}
}
export function revisionProgram(original){
 const masters=[...camera.takes,...welcome.takes,...original.takes.slice(13)]
 if(masters.length!==cuts.length)throw Error('Review R2 take map')
 const takes=masters.map((take,i)=>{
  const [a,b]=cuts[i],frames=b-a+1
  if(i<4&&take.frames!==frames)throw Error('R2 timing mismatch at '+a)
  return {...(i<4?take:recut(take,frames,i)),cue:'revision',connectOffset:(a-630)/30}
 })
 return {...original,takes,sun:original.sun.map(k=>({...k,frame:output(k.frame)}))}
}
export function excerpt(project,lo,hi){
 const takeList=project.takes.slice(lo,hi),first=cuts[lo][0],last=cuts[hi-1][1]
 const sun=project.sun.filter(k=>k.frame>=first&&k.frame<=last).map(k=>({...k,frame:k.frame-first}))
 if(sun[0]?.frame!==0)sun.unshift({...project.sun.findLast(k=>k.frame<=first),frame:0})
 return {...project,takes:takeList,sun,trafficOrigin:first/30}
}
