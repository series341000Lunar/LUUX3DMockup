import * as T from 'three'
import {leftElbow} from '../r11/arm.js'
import {photo} from './selfie-photo.js'
import {makeDisplay,makeEffects} from './selfie-effects.js'
import rig from '../r5/selfie-rig.json' with {type:'json'}

const {smoothstep:ease,lerp}=T.MathUtils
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
function pose(tf,grasp,device,n,correct=false){
 const {side,s,wrist,bones}=grasp
 const a=joints[side+'Arm'],b=joints[side+'ForeArm'],c=joints[side+'Hand']
 const collar=pivot(joints[side+'Shoulder'],rot(0,-s*.24,s*.10))
 tf[side+'Shoulder']=tf.spine.clone().multiply(collar)
 const from=a.clone().applyMatrix4(tf[side+'Shoulder']),to=wrist.clone()
 // As the phone comes down, roll the far palm about the row of knuckles.
 // Re-solve to the new wrist without changing the handset or fingertip pads.
 let palm
 if(correct&&side==='Left'&&n>1383){
  const knuckle=k=>joints[k].clone().applyMatrix4(bones[k])
  const index=knuckle('LeftHandIndex1'),pinky=knuckle('LeftHandPinky1')
  palm=pivot(index,Q().setFromAxisAngle(unit(pinky,index),-.74*ease(n,1383,1413)))
  to.applyMatrix4(palm)
 }
 to.applyMatrix4(device)
 const ray=unit(from,to),d=from.distanceTo(to),l=a.distanceTo(b),r=b.distanceTo(c)
 const along=(d*d+l*l-r*r)/(2*d)
 const lower=ease(n,1381,1411),pole=V(s*.84,-1,-.25)
 pole.addScaledVector(ray,-ray.dot(pole)).normalize().applyAxisAngle(ray,s>0?-.68-.12*ease(n,1317,1343)-.15*lower:.22-.51*lower)
 if(correct)leftElbow(n,side,pole,ray,from,to,tf.spine)
 const elbow=from.clone().addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
 tf[side+'Arm']=pivot(a,Q().setFromUnitVectors(unit(a,b),unit(from,elbow)),from)
 tf[side+'ForeArm']=pivot(b,Q().setFromUnitVectors(unit(b,c),unit(elbow,to)),elbow)
 // After exposure the thumb pads slide down the glass. Rotate in the
 // screen plane about each CMC joint to maintain the contact depth.
 const joint=side+'HandThumb1'
 const thumb=pivot(joints[joint].clone().applyMatrix4(bones[joint]),rot(0,0,s*.29*ease(n,1379,1405)))
 for(const [key,m] of Object.entries(bones)){
  const local=key.includes('Thumb')?thumb.clone().multiply(m):m
  tf[key]=device.clone().multiply(palm&&key==='LeftHand'?palm.clone().multiply(local):local)
 }
}

// All choreography is in the citizen's bind space. The camera axis of
// the handset is -Z, its portrait up direction is +Y.
const front=V(0,.066,-.0056)
function sample(n,scale){
 const rise=ease(n,1317,1342),join=ease(n,1340,1365),down=ease(n,1381,1412)
 const share=ease(n,1390,1418),nod=ease(n,1413,1424)-ease(n,1424,1439)
 const breath=Math.sin((n-1317)*.119)
 const center=V(.188,1.548,.358).lerp(V(.164,1.597,.322),rise)
 center.lerp(V(.135,1.591,.350),join).lerp(V(.072,1.334,.352),down)
 center.x-=.028*share;center.y+=.003*breath-.009*nod
 const dq=rot(.08-.195*rise+.69*down,.742+.01*rise-.014*join+.391*share,.10-.21*rise+.103*join+.079*share)
 const device=M().compose(center,dq,scale)
 const spine=pivot(joints.Hips,rot(-.048-.023*rise+.083*down,.36-.10*join-.18*down,.095*join-.04*share))
 const head=joints.Head.clone().applyMatrix4(spine)
 const target=V(0,.066*(1-down),-.0056).applyMatrix4(device)
 const look=target.clone().sub(head)
 const yaw=Math.atan2(look.x,look.z)
 const pitch=Math.asin(.078/look.length())-Math.atan2(look.y,Math.hypot(look.x,look.z))
 const tf={root:M(),spine,Head:pivot(joints.Head,rot(pitch+.048*nod,yaw,.126*join-.06*down),head),Neck:spine.clone()}
 for(let i=0;i<16;i++)tf.Neck.elements[i]=lerp(spine.elements[i],tf.Head.elements[i],.42)
 const hop=ease(n,1317.6,1340.1),arc=Math.sin(hop*Math.PI)
 const dot=V(.029,1.687,.371).lerp(V(-.402,1.593,.128),hop)
 dot.y+=.163*arc+.006*breath
 dot.lerp(V(-.381,1.557,.02),join).lerp(V(-.409,1.468,.037),share)
 dot.y+=.004*breath-.017*nod
 const gaze=target.clone().sub(dot)
 const turn=Math.atan2(gaze.x,gaze.z),tilt=-Math.atan2(gaze.y-.045,Math.hypot(gaze.x,gaze.z))
 const q=rot(.05,.323-Math.PI*(1-hop),.08-.22*hop+.24*arc)
 q.slerp(rot(tilt+.052*nod,turn,-.22+.15*share),join)
 const size=(.0567+.078*hop-.0068*arc)*scale.x
 return {tf,head,device,dot,matrix:M().compose(dot,q,V().setScalar(size))}
}

function set(obj,index,matrix){
 obj.setMatrixAt(index,matrix)
 obj.instanceMatrix.needsUpdate=true
}

// Only the near eye folds. Preserve original geometry and vertex colours
// for the far eye. Thin the tinted lenses on this one instance only.
function expression(batch){
 const geometry=batch.eyes.geometry.clone(),pos=geometry.attributes.position
 const eyes=new T.Mesh(geometry,batch.eyes.material)
 const tint=new T.Mesh(batch.tint.geometry,batch.tint.material.clone())
 eyes.name='R10 · wink eyes'
 const original=pos.clone()
 tint.material.depthWrite=false
 for(const obj of [eyes,tint]){obj.matrixAutoUpdate=false;obj.frustumCulled=false}
 function apply(n,matrix){
  const wink=ease(n,1364,1368)-ease(n,1378,1383)
  tint.material.opacity=.69-.47*(ease(n,1353,1366)-ease(n,1383,1396))
  for(let i=0;i<pos.count;i++){
   const x=original.getX(i),y=original.getY(i),z=original.getZ(i)
   if(x>=0)continue
   const dx=x+.421
   pos.setXYZ(i,x+.79*dx*wink,lerp(y,.35+.15*(y-.315)-.82*Math.abs(dx),wink),z+.058*wink)
  }
  pos.needsUpdate=true;geometry.computeVertexNormals()
  for(const obj of [eyes,tint]){obj.matrix.copy(matrix);obj.matrixWorldNeedsUpdate=true}
 }
 return {eyes,tint,apply,dispose(){geometry.dispose();tint.material.dispose()}}
}

export function makeSelfie10({people,actors,fill}){
 const {batch,index}=actors.find(a=>a.path.id===215)
 const src=people.getObjectByName('Disaster_Man04__selfie')
 const phones=['shell','display','lens'].map(k=>people.getObjectByName('Phone_Violet_'+k))
 const {g,pose:deform}=skin(src),mesh=new T.Mesh(g,src.material)
 mesh.name='R10 · selfie grandfather';mesh.frustumCulled=false;mesh.visible=false
 mesh.matrixAutoUpdate=false;mesh.receiveShadow=src.receiveShadow;mesh.castShadow=src.castShadow
 const root=new T.Group();root.visible=false;root.name='R10 · selfie'
 const face=expression(batch),display=makeDisplay(phones[1],photo),fx=makeEffects(root)
 root.add(face.eyes,face.tint,display.mesh);people.add(mesh,root)
 const hands=[grip('Left',1,rig.grip.Left),grip('Right',-1,rig.grip.Right)]
 const saved=[[src,1],...phones.map(p=>[p,10]),...batch.parts.map(p=>[p,index])].map(([obj,i])=>({obj,i,m:M()}))
 const base=saved[0].m,phoneMatrix=M(),phoneWorld=M(),frontWorld=V()
 let active=false,intensity
 function restore(){
  if(!active)return
  for(const {obj,i,m} of saved)set(obj,i,m)
  fill.intensity=intensity
  mesh.visible=root.visible=active=false
 }
 function apply(n,camera,renderer,correct=false){
  if(n<1317||n>=1449)return restore()
  if(!active){
   for(const {obj,i,m} of saved)obj.getMatrixAt(i,m)
   intensity=fill.intensity;active=true
  }
  const scale=V().setScalar(1/V().setFromMatrixScale(base).x)
  const {tf,head,device,dot,matrix}=sample(n,scale)
  for(const hand of hands)pose(tf,hand,device,n,correct)
  deform(tf)
  mesh.matrix.copy(base);mesh.matrixWorldNeedsUpdate=true;mesh.visible=root.visible=true
  const park=M().makeScale(0,0,0)
  set(src,1,park.copyPosition(base))
  matrix.premultiply(base)
  set(batch.body,index,matrix)
  for(const part of [batch.eyes,batch.tint])set(part,index,park.copyPosition(matrix))
  face.apply(n,matrix)
  phoneMatrix.multiplyMatrices(base,device)
  for(const obj of phones)set(obj,10,phoneMatrix)
  people.updateWorldMatrix(true,false)
  phoneWorld.multiplyMatrices(people.matrixWorld,phoneMatrix)
  frontWorld.copy(front).applyMatrix4(phoneWorld)
  display.apply(n,phoneMatrix)
  fill.intensity=.89+1.8*fx.apply(n,phoneMatrix,head.applyMatrix4(base),dot.applyMatrix4(base),camera,people)
  return mesh
 }
 function dispose(){
  restore();mesh.removeFromParent();root.removeFromParent()
  g.dispose();face.dispose();display.dispose();fx.dispose()
 }
 return {apply,restore,dispose,phoneMatrix,phoneWorld,frontWorld}
}
