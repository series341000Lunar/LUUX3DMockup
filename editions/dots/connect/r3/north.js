import * as T from 'three'

// Yi_Monument's pivot at the top of the plinth, in the district XZ frame.
// The sculpture and sword are children of this node. The plaza is separate.
const yaw=new T.Quaternion(0,1,0,0)
const turn=new T.Matrix4().makeRotationFromQuaternion(yaw).setPosition(-74.69*2,0,-165.41*2)
export const northPoint=p=>p.applyMatrix4(turn)

export function makeNorth(people,batches,fill){
 const statue=people.parent.getObjectByName('Yi_Monument')
 const visitors=batches.filter(b=>b.motion[0].id>=1020&&b.motion[0].id<=1023)
 if(!statue||visitors.length!==4)throw Error('Missing R3 monument or plaza guests')
 const original=statue.quaternion.clone()
 const north=original.clone().premultiply(yaw)
 const parts=visitors.flatMap(b=>b.parts.map(mesh=>({mesh,pose:new T.Matrix4(),cull:false})))
 const m=new T.Matrix4(),lamp=new T.Vector3(),start=new T.Vector3(),heading=new T.Quaternion()
 let beacon=null,active=false
 function apply(R){
  if(active)restore()
  active=true
  statue.quaternion.copy(north)
  statue.updateMatrixWorld(true)
  // Transform the evaluated instances, including each individual eyelid pose.
  // Dust and the sample exporter both read the body matrices directly.
  for(const part of parts){
   const {mesh,pose}=part
   part.cull=mesh.frustumCulled;mesh.frustumCulled=false
   mesh.getMatrixAt(0,pose)
   mesh.setMatrixAt(0,m.multiplyMatrices(turn,pose))
   mesh.instanceMatrix.needsUpdate=true
  }
  // This group is shared by the studio, roof and hand. Turn only the last
  // path and its residual burst, leaving the other two shots untouched.
  if(R<1146)return
  const fx=people.getObjectByName('Connect · Beacon')
  if(!fx?.visible)return
  beacon=fx
  start.copy(fx.position);heading.copy(fx.quaternion);lamp.copy(fill.position)
  northPoint(fx.position);fx.quaternion.premultiply(yaw)
  northPoint(fill.position)
  fx.updateMatrixWorld(true);fill.updateMatrixWorld(true)
 }
 function restore(){
  if(!active)return
  active=false
  if(beacon){
   beacon.position.copy(start);beacon.quaternion.copy(heading)
   fill.position.copy(lamp)
   beacon.updateMatrixWorld(true);fill.updateMatrixWorld(true)
   beacon=null
  }
  for(const {mesh,pose,cull} of parts){
   mesh.setMatrixAt(0,pose);mesh.instanceMatrix.needsUpdate=true
   mesh.frustumCulled=cull
  }
  statue.quaternion.copy(original)
  statue.updateMatrixWorld(true)
 }
 return {apply,restore,dispose:restore}
}
