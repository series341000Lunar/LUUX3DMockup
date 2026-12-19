import {DynamicDrawUsage,Matrix4} from 'three'
import population from './hover-population.json' with {type:'json'}

// Stateless samples let the movie renderer seek to arbitrary frames.
const TAU=2*Math.PI
function sample(id,channel){
 let h=Math.imul(id+1,0x9e3779b1)^Math.imul(channel+1,0x85ebca6b)^15201219
 h=Math.imul(h^(h>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
function profile([id,kind]){
 const rand=k=>sample(id,k)
 const amplitude=kind===1?.010+rand(0)*.005:.020+rand(0)*.015
 return {id,amplitude,bias:kind===2?amplitude:0,phase:TAU*rand(1),omega:TAU/(2.35+2.2*rand(2)),
  roll:(3+3*rand(3))*Math.PI/180,rollPhase:TAU*rand(4),rollSpeed:TAU/(3.2+3.6*rand(5)),
  blinkPeriod:4.4+2.2*rand(6),offset:rand(7),duration:.18+.055*rand(8)}
}
function eyelids(m,time){
 const u=time/m.blinkPeriod+m.offset,slot=Math.floor(u)
 const start=.22+.56*sample(m.id,100+slot)
 const t=(u-slot-start)*m.blinkPeriod/m.duration
 if(t<=0||t>=1)return 1
 const x=Math.min(1,t/.39,(1-t)/.51)
 return 1-.93*x*x*(3-2*x)
}
export function makeHover(people){
 const batches=[]
 let enabled=true,epoch=null,elapsed=0
 for(const [name,kinds] of Object.entries(population)){
  const body=people?.getObjectByName(name)
  if(!body)continue
  const eyes=people.getObjectByName(name+'_eyes'),tint=people.getObjectByName(name+'_tint')
  if(!eyes)throw Error('Missing eyes '+name)
  const parts=[body,eyes,tint].filter(Boolean)
  for(const o of parts){
   if(!o.isInstancedMesh||o.count!==kinds.length)throw Error('Unexpected Dot count '+o.name)
   o.instanceMatrix.setUsage(DynamicDrawUsage)
   o.computeBoundingSphere()
   o.boundingSphere.radius+=.15
  }
  eyes.geometry.computeBoundingBox()
  const bounds=eyes.geometry.boundingBox
  batches.push({body,eyes,tint,parts,eyeY:(bounds.min.y+bounds.max.y)/2,
    rest:body.instanceMatrix.array.slice(),motion:kinds.map(profile)})
 }
 const current=new Matrix4(),roll=new Matrix4()
 function apply(time){
  for(const {motion,parts,rest,body,eyes,tint,eyeY} of batches){
   for(let i=0;i<motion.length;i++){
    const m=motion[i],dy=m.bias+m.amplitude*Math.sin(m.phase+time*m.omega)
    const a=m.rollPhase+time*m.rollSpeed
    const angle=m.roll*(.84*Math.sin(a)+.16*Math.sin(.61*a+m.phase))
    // The local Z axis points out of the face regardless of the crowd's yaw.
    current.fromArray(rest,16*i).multiply(roll.makeRotationZ(angle))
    current.elements[13]+=dy
    body.setMatrixAt(i,current)
    if(tint)tint.setMatrixAt(i,current)
    const scale=eyelids(m,time)
    if(scale!==1){
     const e=current.elements
     for(let j=0;j<3;j++){
      e[12+j]+=e[4+j]*eyeY*(1-scale)
      e[4+j]*=scale
     }
    }
    eyes.setMatrixAt(i,current)
   }
   for(const o of parts)o.instanceMatrix.needsUpdate=true
  }
 }
 return {
  get active(){return enabled&&batches.length>0&&people.visible},
  setActive(on){enabled=on},
  live(now){epoch??=now;elapsed=(now-epoch)/1000;apply(elapsed)},
  movie(time){apply(time)},
  restore(){epoch=performance.now()-1000*elapsed;apply(elapsed)}
 }
}
