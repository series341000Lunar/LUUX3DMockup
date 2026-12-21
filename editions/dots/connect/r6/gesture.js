import * as T from 'three'
import rigs from '../greetings-rigs.json' with {type:'json'}

// T08. Rotate the bind pose clockwise about +Y as seen from above.
// Keep both raised hands in district space, including the waving forearm's
// original Rodrigues pair. The nod follows the face in its new heading.
function turn(source,rig){
 const g=source.clone(),p=g.attributes.position,mask=atob(rig.mask)
 const neck=new T.Vector3(...rig.head),v=new T.Vector3()
 const angles=new T.Euler(0,0,0,'YXZ'),rotation=new T.Quaternion()
 const body=T.MathUtils.degToRad(-14),face=T.MathUtils.degToRad(-17),lift=T.MathUtils.degToRad(-8)
 const vectors=[g.attributes.normal,...g.morphAttributes.position,...g.morphAttributes.normal]
 const {smoothstep}=T.MathUtils
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i)
  const head=mask.charCodeAt(2*i)/255
  const arm=smoothstep(Math.abs(v.x),.16,.33)*smoothstep(v.y,1.13,1.27)
  rotation.setFromEuler(angles.set(lift*head,body*(1-arm)+face*head,0))
  // Let the near elbow follow the shoulder part way back, tapering to
  // zero at the wrist. Leave a gap between the nose and the far arm.
  const elbow=v.x<0?arm*(1-smoothstep(v.y,1.39,1.60)):0
  v.sub(neck).applyQuaternion(rotation).add(neck)
  v.x+=.014*elbow
  v.z-=.085*(1-arm)+.046*elbow
  p.setXYZ(i,v.x,v.y,v.z)
  for(const attr of vectors){
   v.fromBufferAttribute(attr,i).applyQuaternion(rotation)
   attr.setXYZ(i,v.x,v.y,v.z)
  }
 }
 return g
}

export function makeGesture(people,batches,fill){
 const name='Disaster_Man03__cheer',rig=rigs[name],index=rig.ids.indexOf(173)
 const src=people.getObjectByName(name)
 const actor=new T.Mesh(turn(src.geometry,rig),src.material)
 actor.name='T08 · cheering visitor'
 actor.matrixAutoUpdate=false;actor.frustumCulled=false;actor.visible=false
 actor.castShadow=src.castShadow;actor.receiveShadow=src.receiveShadow
 src.parent.add(actor)
 const park=new T.Matrix4().makeScale(0,0,0)
 function restore(){
  if(!actor.visible)return
  src.setMatrixAt(index,actor.matrix);src.instanceMatrix.needsUpdate=true
  actor.visible=false
 }
 function apply(n,camera){
  if(n<1155||n>=1200)return restore()
  if(!actor.visible){
   src.getMatrixAt(index,actor.matrix);actor.matrixWorldNeedsUpdate=true
   src.setMatrixAt(index,park.copyPosition(actor.matrix));src.instanceMatrix.needsUpdate=true
   actor.visible=true
  }
  src.getMorphAt(index,actor)
 }
 return {apply,restore,dispose(){restore();actor.removeFromParent();actor.geometry.dispose()}}
}
