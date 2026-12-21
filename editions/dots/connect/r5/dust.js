import * as T from 'three'
import base from '../r3/Rise.json' with {type:'json'}
import rise from './Rise.json' with {type:'json'}
import {makeDust} from '../r3/dust.js'
import {breathe,makeKnot} from '../r7/sky.js'
import {makeAstral} from '../r4/astral.js'
import {STAR_ORIGIN,ease} from '../routes.js'

const originalKeys=rise.takes[0].keys
const gate=new T.Vector3(...STAR_ORIGIN),vertical=new T.Vector3(0,1,0)
const tangent=fov=>Math.tan(fov*Math.PI/360)

// Keep R3's city sources and flight, and R4's seating, glints and morph.
// Only the destinations follow the sightline. An ascending spark still
// leaves its own visitor, even while the camera is turning overhead.
export function makeRise5(people,batches,keys=originalKeys,seventh=false){
 const eye=new T.Vector3(),back=new T.Vector3(),centre=new T.Vector3()
 const facing=new T.Quaternion(),rotation=new T.Quaternion()
 const matrix=new T.Matrix4(),p=new T.Vector3()
 let pivot
 function prepare(nodes,city,{hub,east,up,normal}){
  pivot=hub
  const inverse=new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(east,up,normal)).invert()
  const end=base.takes[0].keys.at(-1)
  const halfHeight=hub.distanceTo(new T.Vector3(...end.eye))*tangent(end.fov)
  // R4 centred the bounding rectangle. Put the actual spiral tip at
  // the pivot instead. The supplied Blossom seeds stay centred on hub.
  const origin=hub.clone().addScaledVector(east,-.512).addScaledVector(up,9.6256)
  const turn=makeAstral(nodes,city,{hub:origin,east,up,normal})
  const seats=nodes.concat(city).map(n=>({n,local:n.goal,world:new T.Vector3()}))
  const breath=seventh?breathe(hub,east,up,normal):null
  let span=1
  const place=(out,v)=>out.copy(v).sub(hub).multiplyScalar(span).applyQuaternion(rotation).add(centre)
  function apply(n,t){
   const f=T.MathUtils.clamp(n-1446,0,keys.length-1),i=Math.floor(f)
   const a=keys[i],b=keys[i+1]||a,u=f-i
   eye.fromArray(a.eye).lerp(p.fromArray(b.eye),u)
   back.subVectors(eye,gate).normalize()
   facing.setFromRotationMatrix(matrix.lookAt(eye,gate,vertical))
   rotation.multiplyQuaternions(facing,inverse)
   centre.copy(eye).addScaledVector(back,-halfHeight/tangent(T.MathUtils.lerp(a.fov,b.fov,u)))
   // Leave headroom for the upper flecks after recentering the spiral.
   span=.89+.11*ease(n,1669,1714)
   // The original morph includes N1715. Reach that pose on N1714.
   const time=turn.apply(n+T.MathUtils.clamp((n-1669)/45,0,1),t)
   breath?.begin(n)
   for(const [i,seat] of seats.entries()){
    breath?.point(seat.local,i)
    seat.n.goal=place(seat.world,seat.local)
   }
   return time
  }
  function scatter(field){
   // makeDust calls this after recording the 208 world-space USD samples.
   // Scatter the flecks in their native plane, then transform each once.
   for(const {n,local} of seats)n.goal=local
   let j=0
   turn.scatter({put:(v,c,r,flux,spike)=>{
    const size=breath&&r<3?breath.gain(((j++)*129.4%71)/71):1
    field.put(place(p,v),c,r*size,flux,spike)
   }})
  }
  return {apply,scatter,weight:g=>turn.weight(g)*(breath?.gain(g)??1)}
 }
 const dust=makeDust(people,batches,prepare)
 const group=people.children.at(-1)
 const mark=group.children.find(o=>o.material.uniforms.image)
 const knot=seventh?makeKnot(group):null
 function apply(t,renderer,n){
  dust.apply(t,renderer,n)
  // R3 expands around its original hub for the final LED match. Transfer
  // that pivot to this frame's centre in both the scene and USD records.
  group.position.subVectors(centre,pivot).multiplyScalar(1-mark.scale.x)
  mark.position.subVectors(centre,group.position)
  mark.quaternion.copy(facing)
  if(knot){mark.visible=false;knot.apply(n,mark,renderer)}
  if(mark.scale.x!==1)for(const row of group.userData.lights)
   p.fromArray(row).add(group.position).toArray(row)
 }
 return {apply,restore:dust.restore,dispose(){knot?.dispose();dust.dispose()}}
}
