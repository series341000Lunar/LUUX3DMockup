import * as T from 'three'
import {dance12,rollWrist} from '../r12/dance.js'
import rig from './music-rig.json' with {type:'json'}

const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4(),Q=()=>new T.Quaternion()
const {sin,cos,PI}=Math
const rot=(x,y,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const dir=(a,b)=>b.clone().sub(a).normalize()
const pivot=(p,q,d=p)=>M().makeRotationFromQuaternion(q).setPosition(d.clone().sub(p.clone().applyQuaternion(q)))
const joints=Object.fromEntries(Object.entries(rig.joints).map(([key,p])=>[key,V(...p)]))
function basis(facing,normal){
 const z=facing.clone().normalize(),x=normal.clone().cross(z).normalize()
 return Q().setFromRotationMatrix(M().makeBasis(x,z.clone().cross(x),z))
}

// Disaster_Man03. Deform the original unsplit points and scatter them back to
// the exact People.glb vertex order. Never inherit the waving hand morph.
function skin(source){
 const g=new T.BufferGeometry(),count=rig.vertex.length
 g.setIndex(source.geometry.index.clone())
 for(const key of ['color','uv'])g.setAttribute(key,source.geometry.attributes[key].clone())
 for(const key of ['position','normal'])g.setAttribute(key,new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage))
 const {position,normal}=g.attributes,verts=rig.vertex
 const bind=rig.bind.map(p=>V(...p)),points=bind.map(()=>V()),normals=bind.map(()=>V())
 const sums=new Float64Array(bind.length),bones=Object.entries(rig.weights)
 const idx=g.index.array.map(i=>verts[i]),a=V(),b=V()
 for(const [,w] of bones)for(let j=0;j<w.length;j+=2)sums[w[j]]+=w[j+1]
 function pose(tf,base,adjust){
  for(let i=0;i<points.length;i++){points[i].setScalar(0);normals[i].setScalar(0)}
  for(const [name,w] of bones)for(let j=0;j<w.length;j+=2){
   const i=w[j]
   points[i].addScaledVector(a.copy(bind[i]).applyMatrix4(tf[name]),w[j+1]/sums[i])
  }
  for(let i=0;i<points.length;i++){
   if(!sums[i])points[i].copy(bind[i])
   if(base)points[i].applyMatrix4(base)
  }
  adjust?.(tf,points)
  for(let i=0;i<idx.length;i+=3){
   const u=idx[i],v=idx[i+1],w=idx[i+2]
   a.subVectors(points[v],points[u]).cross(b.subVectors(points[w],points[u]))
   normals[u].add(a);normals[v].add(a);normals[w].add(a)
  }
  for(const n of normals)n.normalize()
  for(let j=0;j<count;j++){
   const p=points[verts[j]],n=normals[verts[j]]
   position.setXYZ(j,p.x,p.y,p.z);normal.setXYZ(j,n.x,n.y,n.z)
  }
  position.needsUpdate=normal.needsUpdate=true
 }
 return {g,pose}
}

// Shoulder rotation precedes the wrist. Solve the elbow on the circle
// determined by the actor's own upper and lower arm lengths.
function arm(tf,s,lift,wrist,pole,forward,palm){
 const side=s>0?'Left':'Right',hand=side+'Hand'
 const a=joints[side+'Arm'],b=joints[side+'ForeArm'],c=joints[hand]
 const shoulder=tf[side+'Shoulder']=tf.Spine2.clone().multiply(pivot(joints[side+'Shoulder'],rot(0,0,s*lift)))
 const start=a.clone().applyMatrix4(shoulder),axis=dir(start,wrist)
 const l=a.distanceTo(b),r=b.distanceTo(c),d=T.MathUtils.clamp(start.distanceTo(wrist),Math.abs(l-r)+.003,l+r-.004)
 const along=(l*l-r*r+d*d)/(2*d)
 pole.addScaledVector(axis,-pole.dot(axis)).normalize()
 const elbow=start.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
 const end=start.clone().addScaledVector(axis,d)
 tf[side+'Arm']=pivot(a,Q().setFromUnitVectors(dir(a,b),dir(start,elbow)),start)
 tf[side+'ForeArm']=pivot(b,Q().setFromUnitVectors(dir(b,c),dir(elbow,end)),elbow)
 const rest=basis(dir(c,joints[hand+'Middle1']),V(-s,0,0))
 tf[hand]=pivot(c,basis(forward,palm).multiply(rest.invert()),end)
}

function torso(lean,yaw,roll,headQ){
 const {Head,Hips}=joints
 const tf={root:M()}
 for(const [key,t] of [['Spine',.38],['Spine1',.74],['Spine2',1]])
  tf[key]=pivot(Hips,rot(lean*t,yaw*t,roll*t))
 tf.Head=pivot(Head,headQ,Head.clone().applyMatrix4(tf.Spine2))
 tf.Neck=tf.Spine2.clone()
 for(let i=0;i<16;i++)tf.Neck.elements[i]=T.MathUtils.lerp(tf.Neck.elements[i],tf.Head.elements[i],.42)
 return tf
}
function dance(n,visitor){
 // Three lifts. Keep the original R6 nod and follow the shorter note beats
 // with the collar, staggering the two hands just behind the shoulders.
 const phase=2*PI*(n-1272-1.6)/15.5,beat=2*PI*((n-1272)*53/44/13.5-.2)
 const nod=Math.asin(visitor.morphTargetInfluences?.[0]||0)
 const tf=torso(-.102-.027*sin(beat),-.34+.059*cos(phase),.039*sin(phase-.52),
  rot(-.22+nod,-.54+.048*sin(phase),.055*cos(phase)))
 for(const s of [-1,1]){
  const near=s<0,p=phase+s*.31,h=.5+.5*sin(p),swing=cos(p)
  const wrist=near?V(-.323-.06*swing,1.316+.344*h,-.399+.053*h):V(.312+.047*swing,1.303+.379*h,.293-.031*h)
  const pole=near?V(-1,-.81,-.38):V(.95,-1,-.57)
  const axis=V(s*(.21+.14*swing),1,(near?-.32:.08)+.24*cos(p-.43))
  arm(tf,s,.035+.30*(.5+.5*sin(p+.44)),wrist,pole,axis,V(-.68,0,.75))
 }
 return tf
}

function headset(){
 const group=new T.Group()
 group.name='R11 · pink monitors';group.matrixAutoUpdate=false;group.visible=false
 const shell=new T.MeshStandardMaterial({color:0x231d33,roughness:.37,metalness:.25})
 const foam=new T.MeshStandardMaterial({color:0x10101d,roughness:.94})
 const accent=new T.MeshStandardMaterial({color:0xff529f,roughness:.32,emissive:0x520b26})
 const band=new T.CatmullRomCurve3(Array.from({length:19},(_,i)=>{
  const a=i*PI/18
  return V(.121*cos(a),1.58+.159*sin(a),-.029+.027*sin(a))
 }))
 const add=(g,m)=>{const o=new T.Mesh(g,m);group.add(o);return o}
 add(new T.TubeGeometry(band,40,.011,12,false),shell)
 for(const s of [-1,1]){
  for(const [x,r,w,mat] of [[.101,.060,.024,foam],[.119,.058,.021,shell],[.131,.051,.005,accent],[.136,.046,.008,shell]]){
   const o=add(new T.CylinderGeometry(r,r,w,36),mat)
   o.rotation.z=PI/2;o.position.set(s*x,1.568,-.03)
  }
  for(let i=-1;i<=1;i++){
   const o=add(new T.CapsuleGeometry(.003,i===0?.029:.012,5,8),accent)
   o.position.set(s*.141,1.568,-.03+i*.012)
  }
 }
 function dispose(){
  group.removeFromParent()
  for(const o of group.children)o.geometry.dispose()
  for(const m of [shell,foam,accent])m.dispose()
 }
 return {group,dispose}
}

function portrait(cameraLocal){
 const yaw=Math.atan2(cameraLocal.x,cameraLocal.z)
 const base=M().makeRotationY(yaw)
 const lens=cameraLocal.clone().applyMatrix4(base.clone().invert())
 const face=dir(V(0,1.57,0),lens)
 const tf=torso(-.055,.095,-.054,rot(-Math.asin(face.y)-.128,Math.atan2(face.x,face.z)-.006,-.14))
 // His left elbow passes behind the guest, fingers curling around its side.
 arm(tf,1,.28,V(.598,1.443,.048),V(.1,.33,-1),V(-.153,.05,1),V(-1,0,-.13))
 arm(tf,-1,.31,V(-.375,1.693,.116),V(-1,-.67,-.21),V(-.42,1,.04),V(0,0,1))
 const center=V(.391,1.598,.065),toLens=dir(center,lens)
 const q=rot(.016-Math.asin(toLens.y),Math.atan2(toLens.x,toLens.z),.12)
 const dot=base.clone().multiply(M().compose(center,q,V().setScalar(.157)))
 return {tf,base,dot}
}

export function makeMusic({people,actors}){
 const src=people.getObjectByName('Disaster_Man03__cheer')
 const {batch,index}=actors.find(a=>a.path.id===173)
 const {g,pose}=skin(src),actor=new T.Mesh(g,src.material)
 actor.name='R11 · same beat';actor.matrixAutoUpdate=false
 actor.castShadow=src.castShadow;actor.receiveShadow=src.receiveShadow
 actor.visible=false;actor.frustumCulled=false
 const phones=headset(),saved=batch.parts.map(()=>M())
 people.add(actor,phones.group)
 let visitor,visible,photoActive=false
 function restore(){
  if(!actor.visible)return
  visitor.visible=visible
  if(photoActive)batch.parts.forEach((part,i)=>{
   part.setMatrixAt(index,saved[i]);part.instanceMatrix.needsUpdate=true
  })
  actor.visible=phones.group.visible=photoActive=false
 }
 function apply(n,camera,renderer,photo=false,short=false){
  restore()
  if(n<1272||n>=1317)return null
  visitor=people.getObjectByName('T08 · cheering visitor')
  if(!visitor?.visible)return null
  actor.matrix.copy(visitor.matrix);actor.matrixWorldNeedsUpdate=true
  visible=visitor.visible;visitor.visible=false;actor.visible=true
  if(photo){
   const eye=camera.getWorldPosition(V()).applyMatrix4(people.matrixWorld.clone().invert()).applyMatrix4(actor.matrix.clone().invert())
   const {tf,base,dot}=portrait(eye)
   pose(tf,base)
   phones.group.matrix.copy(actor.matrix).multiply(base).multiply(tf.Head)
   phones.group.visible=phones.group.matrixWorldNeedsUpdate=true
   dot.premultiply(actor.matrix)
   batch.parts.forEach((part,i)=>{
    part.getMatrixAt(index,saved[i]);part.setMatrixAt(index,dot);part.instanceMatrix.needsUpdate=true
   })
   photoActive=true
  }else if(short)pose(dance12(n,visitor,{arm,torso,rot}),null,rollWrist)
  else pose(dance(n,visitor))
  return actor
 }
 function dispose(){
  restore();actor.removeFromParent();g.dispose();phones.dispose()
 }
 return {apply,restore,dispose}
}
