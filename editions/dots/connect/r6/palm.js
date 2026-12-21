import * as T from 'three'
import {ease} from './timing.js'

// The incoming glint is still in landmarks' local space here, before
// makeNorth turns the scene. The sculpture and the palm stay fixed.
export function makePalm(people,batches,fill){
 const beacon=people.getObjectByName('Connect · Beacon')
 if(!beacon)throw Error('R6 hand requires the landmark light')
 const [head,...tail]=beacon.children.slice(0,181)
 const visitors=batches.filter(b=>b.motion[0].id>=1020&&b.motion[0].id<=1023)
 const destination=new T.Vector3(-72.24,15.49,-164.01)
 const drift=new T.Vector3(),p=new T.Vector3(),q=new T.Quaternion(),turn=q.clone()
 const m=new T.Matrix4(),e=new T.Euler(),delta=m.clone(),tmp=m.clone()
 const items=Array.from({length:11},(_,i)=>{
  const star=new T.Sprite(head.material.clone())
  star.name='Hand · prelight';star.visible=false
  star.renderOrder=head.renderOrder
  beacon.add(star)
  return {star,i}
 })
 function apply(n){
  const weight=ease(n,1454,1465)*(1-ease(n,1485,1496))
  // As the light slows down the tail catches up. Leave negative space
  // between the spark and the beret on the right hand side of the frame.
  const phase=(n-1464)*.148,breath=Math.sin(phase)
  drift.set(-.25-.084*Math.cos(phase),.13*breath-.034,.025*breath).multiplyScalar(weight)
  head.position.add(drift)
  head.scale.multiplyScalar(1-weight*(.31+.086*breath))
  for(const [i,o] of tail.entries()){
   if(!o.visible)continue
   const u=(i+1)/tail.length,a=i*2.39996+phase
   o.position.add(drift).lerp(head.position,.88*weight)
   o.position.x+=Math.cos(a)*.16*u*weight
   o.position.y+=Math.sin(a)*.14*u*weight
   o.material.opacity*=1-weight*(.68+.17*u)
  }
  // A few individual sparks fall first. Only the main star causes the
  // flash, the blink and the rebound at N1497.
  for(const {star,i} of items){
   const age=(n-1467-(i*7%17))/(13+i%6)
   star.visible=age>0&&age<1
   if(!star.visible)continue
   const arc=Math.sin(Math.PI*age)
   star.position.copy(head.position).lerp(destination,.91*age*age)
   star.position.x+=arc*(.14*Math.sin(i*4.84)-.014)
   star.position.y+=arc*(.14*Math.cos(i*6.94))
   star.position.z+=arc*.1*Math.sin(4*i)
   star.scale.setScalar((.063+.046*(i%3))*arc)
   star.material.opacity=.79*arc
  }
  fill.intensity+=weight*(3.4+breath)
  for(const b of visitors){
   const i=b.motion[0].id-1020
   const gaze=ease(n,1455+i,1466+i)*(1-ease(n,1482+i,1494+i))
   b.body.getMatrixAt(0,m)
   p.setFromMatrixPosition(m)
   q.setFromRotationMatrix(tmp.extractRotation(m))
   turn.setFromEuler(e.set((i===0?.17:-.065)*gaze,(i===0?-.14:.09)*gaze,.05*gaze*Math.sin(phase+i)))
   turn.premultiply(q).multiply(q.invert())
   delta.makeTranslation(p.x,p.y+.05*weight*Math.sin(phase+i),p.z)
    .multiply(tmp.makeRotationFromQuaternion(turn)).multiply(tmp.makeTranslation(-p.x,-p.y,-p.z))
   for(const part of b.parts){
    part.getMatrixAt(0,m)
    part.setMatrixAt(0,m.premultiply(delta));part.instanceMatrix.needsUpdate=true
   }
  }
 }
 // makeLandmarks owns and restores the visitor matrices and the lamp.
 function restore(){for(const {star} of items)star.visible=false}
 return {apply,restore,dispose(){for(const {star} of items){star.removeFromParent();star.material.dispose()}}}
}
