import * as T from 'three'
import rig from './selfie-rig.json' with {type:'json'}

const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4(),Q=()=>new T.Quaternion()
const rot=(x,y,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const unit=(a,b)=>b.clone().sub(a).normalize()
const pivot=(a,q,b=a)=>M().makeRotationFromQuaternion(q).setPosition(b.clone().sub(a.clone().applyQuaternion(q)))
// Disaster_Man04, 1.721 m. Joint origins aligned to the skin's bind space
// (-70 mm in Z). Preserve all 15 digit weights per hand and the UV splits.
const joints=Object.fromEntries(Object.entries(rig.joints).map(([k,p])=>[k,V(...p)]))
function skin(source){
 const g=new T.BufferGeometry(),n=rig.vertex.length
 const pos=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
 const norm=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
 g.setIndex(source.geometry.index.clone())
 g.setAttribute('position',pos);g.setAttribute('normal',norm)
 g.setAttribute('uv',source.geometry.attributes.uv.clone())
 g.setAttribute('color',source.geometry.attributes.color.clone())
 const bind=rig.bind.map(p=>V(...p)),points=bind.map(()=>V()),normals=bind.map(()=>V())
 const sums=new Float64Array(bind.length),bones=Object.entries(rig.weights)
 for(const [,w] of bones)for(let i=0;i<w.length;i+=2)sums[w[i]]+=w[i+1]
 const a=V(),b=V(),idx=g.index.array.map(j=>rig.vertex[j])
 function pose(tf){
  for(let i=0;i<points.length;i++){points[i].setScalar(0);normals[i].setScalar(0)}
  for(const [name,w] of bones)for(let k=0;k<w.length;k+=2){
   const i=w[k]
   points[i].addScaledVector(a.copy(bind[i]).applyMatrix4(tf[name]),w[k+1]/sums[i])
  }
  for(let i=0;i<points.length;i++)if(!sums[i])points[i].copy(bind[i])
  for(let i=0;i<idx.length;i+=3){
   const u=idx[i],v=idx[i+1],w=idx[i+2]
   a.subVectors(points[v],points[u]).cross(b.subVectors(points[w],points[u]))
   normals[u].add(a);normals[v].add(a);normals[w].add(a)
  }
  for(const v of normals)v.normalize()
  for(let j=0;j<n;j++){
   const i=rig.vertex[j],p=points[i],v=normals[i]
   pos.setXYZ(j,p.x,p.y,p.z);norm.setXYZ(j,v.x,v.y,v.z)
  }
  pos.needsUpdate=norm.needsUpdate=true
 }
 return {g,pose}
}


// Work in the Violet handset's coordinate system. +Z is the back,
// -Z the touchscreen. Each joint rotates about its posed parent.
function grip(side,s,fit){
 const name=side+'Hand',c=joints[name],wrist=V(...fit.wrist)
 const z=unit(c,joints[name+'Middle1'])
 const x=unit(joints[name+'Pinky1'],joints[name+'Index1']).cross(z).normalize()
 const basis=M().makeBasis(x,z.clone().cross(x),z)
 const q=rot(fit.pitch,fit.yaw,fit.roll).multiply(Q().setFromRotationMatrix(basis).invert())
 const hand=pivot(c,q,wrist),bones={[name]:hand}
 for(const finger of ['Index','Middle','Ring','Pinky','Thumb']){
  let parent=hand
  for(let i=1;i<=3;i++){
   const key=name+finger+i,p=joints[key].clone().applyMatrix4(parent)
   const a=fit[finger][i-1]
   parent=bones[key]=pivot(p,rot(...a)).multiply(parent)
  }
 }
 return {side,s,wrist,bones}
}

// Two-link IK. The far elbow tucks in as the handset rises.
function pose(tf,grasp,device,n){
 const {side,s,wrist,bones}=grasp
 const a=joints[side+'Arm'],b=joints[side+'ForeArm'],c=joints[side+'Hand']
 const collar=pivot(joints[side+'Shoulder'],rot(0,-s*.24,s*.10))
 tf[side+'Shoulder']=tf.spine.clone().multiply(collar)
 const from=a.clone().applyMatrix4(tf[side+'Shoulder']),to=wrist.clone().applyMatrix4(device)
 const ray=unit(from,to),d=from.distanceTo(to),l=a.distanceTo(b),r=b.distanceTo(c)
 const along=(d*d+l*l-r*r)/(2*d)
 const pole=V(s*.84,-1,-.25)
 pole.addScaledVector(ray,-ray.dot(pole)).normalize().applyAxisAngle(ray,s>0?-.68-.12*T.MathUtils.smoothstep(n,1200,1226):.22)
 const elbow=from.clone().addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
 tf[side+'Arm']=pivot(a,Q().setFromUnitVectors(unit(a,b),unit(from,elbow)),from)
 tf[side+'ForeArm']=pivot(b,Q().setFromUnitVectors(unit(b,c),unit(elbow,to)),elbow)
 for(const [key,m] of Object.entries(bones))tf[key]=device.clone().multiply(m)
}

function body(device,n){
 const {Hips,Head}=joints
 const up=T.MathUtils.smoothstep(n,1200,1225)
 const relax=T.MathUtils.smoothstep(n,1238,1253)
 const spine=pivot(Hips,rot(-.048-.023*up+.026*relax,.36+.025*up,-.012*up))
 const head=Head.clone().applyMatrix4(spine)
 // Aim the eye line at the upper display with the chin below it.
 const target=V(0,.027,-.005).applyMatrix4(device).sub(head)
 const yaw=Math.atan2(target.x,target.z)
 const pitch=Math.asin(.078/target.length())-Math.atan2(target.y,Math.hypot(target.x,target.z))
 const tf={root:M(),spine,Head:pivot(Head,rot(pitch,yaw),head),Neck:spine.clone()}
 for(let i=0;i<16;i++)tf.Neck.elements[i]=T.MathUtils.lerp(spine.elements[i],tf.Head.elements[i],.42)
 return tf
}

export function makeSelfie(people){
 const src=people.getObjectByName('Disaster_Man04__selfie')
 const shell=people.getObjectByName('Phone_Violet_shell')
 const lens=people.getObjectByName('Phone_Violet_lens')
 const flash=people.getObjectByName('Connect · responses')?.children[0]
 const lamp=V(),savedFlash=V(),lensMatrix=M()
 // Bring the billboard 20 mm towards the R5 exposure camera along
 // the lens-to-camera ray, so the case cannot cut through the star.
 const clearance=V(.010092,.000450,-.017261)
 const bounds=new T.Box3().setFromBufferAttribute(lens.geometry.attributes.position)
 bounds.getCenter(lamp)
 lamp.z=bounds.max.z
 const {g,pose:deform}=skin(src),mesh=new T.Mesh(g,src.material)
 mesh.name='Selfie · two hands';mesh.frustumCulled=false;mesh.visible=false
 mesh.matrixAutoUpdate=false;mesh.receiveShadow=src.receiveShadow;mesh.castShadow=src.castShadow
 people.add(mesh)
 const hands=[grip('Left',1,rig.grip.Left),grip('Right',-1,rig.grip.Right)]
 const base=M(),device=M(),park=M().makeScale(0,0,0)
 function restore(){
  if(!mesh.visible)return
  src.setMatrixAt(1,base);src.instanceMatrix.needsUpdate=true
  if(flash)flash.position.copy(savedFlash)
  mesh.visible=false
 }
 function apply(n){
  if(n<1200||n>=1254)return restore()
  if(!mesh.visible){
   src.getMatrixAt(1,base)
   if(flash)savedFlash.copy(flash.position)
  }
  // Keep the original intensity, timing and sprite.
  if(flash?.visible){
   lens.getMatrixAt(10,lensMatrix)
   flash.position.copy(lamp).applyMatrix4(lensMatrix).add(clearance)
  }
  shell.getMatrixAt(10,device)
  device.premultiply(base.clone().invert())
  const tf=body(device,n)
  for(const hand of hands)pose(tf,hand,device,n)
  deform(tf)
  mesh.matrix.copy(base);mesh.matrixWorldNeedsUpdate=true;mesh.visible=true
  // Only citizen 215. The other two instances retain their greeting morphs.
  src.setMatrixAt(1,park.copyPosition(base));src.instanceMatrix.needsUpdate=true
 }
 function dispose(){restore();mesh.removeFromParent();g.dispose()}
 return {apply,restore,dispose}
}
