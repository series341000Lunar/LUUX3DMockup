import * as T from 'three'
import {ease} from '../routes.js'

const V=(...p)=>new T.Vector3(...p)
const bell=(d,c,w)=>Math.exp(-(((d-c)/w)**2))
const up=V(0,1,0)
const e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),p=V(),s=V()

// Anticipate the collision and extend upwards through it. The star has
// a new velocity immediately at contact, before the body reaches its apex.
export function poseHeader(m,actor,i,n){
 const {pos,scale,base,hit}=actor
 const d=n-hit,u=T.MathUtils.clamp((d+3)/12,0,1)
 const jump=Math.sin(Math.PI*u)**1.52
 const load=bell(d,-3.3,1.24)+.6*bell(d,9.5,1.18)
 const sy=1-.134*load+.044*jump
 const face=ease(d,-6,-1)-ease(d,4,10)
 q.setFromEuler(e.set(.15+.17*load-.31*face+.035*jump,
  -.44-.068*i+face*.14,.034*Math.sin(.21*n+i)+(i%2?-1:1)*.12*jump))
 p.copy(pos)
 p.y=base+(p.y-base)*sy+jump*(1.94+.17*(i%3))
 s.copy(scale);s.y*=sy;s.x/=Math.sqrt(sy);s.z/=Math.sqrt(sy)
 m.compose(p,q,s)
 return .94*(bell(d,-.3,.85)+bell(d,9.55,.93))
}

// Sample the actual upper surface at each hit, including the beret,
// headphone band and pom-pom, in the same transformed space as the cast.
function crown(actor,i){
 const m=new T.Matrix4(),v=V(),top=V(),centre=V()
 poseHeader(m,actor,i,actor.hit)
 const a=actor.b.body.geometry.attributes.position
 centre.setFromMatrixPosition(m)
 let best=-Infinity
 for(let j=0;j<a.count;j++){
  v.fromBufferAttribute(a,j).applyMatrix4(m)
  const d=Math.hypot(v.x-centre.x,v.z-centre.z)
  const score=v.y-(i===1||i===2?.64:.19)*d
  if(score>best){best=score;top.copy(v)}
 }
 return top
}

export function headers(actors){
 const crests=actors.map(crown),radius=.245
 const hits=actors.map(a=>a.hit)
 const contact=crests.map(v=>v.clone().addScaledVector(up,radius))
 const a=contact[0]
 // Rise beside Felipe, clear the beret, then land on it from above.
 const from=a.clone().add(V(-9.4,-25,2.2))
 const end=contact[5].clone().add(V(15,5.7,-.8))
 function sample(n,out){
  const i=hits.findLastIndex(f=>n>=f)
  if(i<0){
   const t=T.MathUtils.clamp((n-1407)/10,0,1)
   out.lerpVectors(from,a,t)
   out.y+=4*13.0*t*(1-t)
   return
  }
  const last=i===5
  const u=T.MathUtils.clamp((n-hits[i])/(last?13:15),0,1)
  // Constant horizontal velocity and constant vertical acceleration per
  // free flight. Never interpolate velocities through a bounce.
  out.lerpVectors(contact[i],last?end:contact[i+1],u)
  out.y+=4*(last?3.4:4.06)*u*(1-u)
 }
 return {sample,crests,radius}
}
