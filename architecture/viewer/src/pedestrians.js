import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import packed from './walk-skins.json'
import {crossings} from './crosswalk-motion.js'

const V=(...args)=>new T.Vector3(...args)
const {PI,sin,cos}=Math
const {clamp}=T.MathUtils
const yawPitch=(x,y,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const direction=(a,b)=>b.clone().sub(a).normalize()
const aim=(a,b)=>new T.Quaternion().setFromUnitVectors(a,b)

// Ten reduced 15-joint skins derived from the same city actors. Hands and
// toes share their parent's weights. Reuse the loaded clothes and face maps.
function skin([bind,vertices,indices]){
 const pos=[],uv=[],color=[],weights=[],joints=[]
 for(const row of vertices){
  const [x,y,z,u,v]=row
  pos.push(x*.0001,y*.0001,z*.0001);uv.push(u/65535,v/65535)
  const shade=.831+.163*Math.min(1,y/16000)
  color.push(shade,shade,shade,1)
  joints.push(...row.slice(5,9));weights.push(...row.slice(9))
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geometry.setAttribute('color',new T.Float32BufferAttribute(color,4))
 geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 geometry.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true))
 geometry.setIndex(indices)
 geometry.computeVertexNormals()
 return {bind:bind.map(p=>V(...p)),geometry}
}

// Solve a two-link limb in the actor's local frame using the source lengths.
function limb(b,first,bones,pole){
 const a=b[first],k=b[first+1],e=b[first+2],upper=a.distanceTo(k),lower=k.distanceTo(e)
 const axisA=direction(a,k),axisB=direction(k,e)
 return (start,target,foot)=>{
  const ray=direction(start,target)
  const d=clamp(start.distanceTo(target),Math.abs(upper-lower)+.001,upper+lower-.0001)
  const along=(upper*upper-lower*lower+d*d)/(2*d)
  const bend=pole.clone().projectOnPlane(ray).normalize()
  const joint=start.clone().addScaledVector(ray,along).addScaledVector(bend,Math.sqrt(Math.max(0,upper**2-along**2)))
  const end=start.clone().addScaledVector(ray,d)
  const q=aim(axisB,direction(joint,end))
  for(const [i,p,r] of [[first,start,aim(axisA,direction(start,joint))],[first+1,joint,q],[first+2,end,foot||q]]){
   bones[i].position.copy(p);bones[i].quaternion.copy(r)
  }
 }
}
function walker(route,source,scale,{bind:b,geometry}){
 const mesh=new T.SkinnedMesh(geometry,source.material)
 mesh.name='Crossing_'+route.id
 mesh.castShadow=source.castShadow;mesh.receiveShadow=source.receiveShadow
 mesh.boundingSphere=new T.Sphere(V(0,.9,0),1.22)
 const bones=b.map(p=>{const bone=new T.Bone();bone.position.copy(p);mesh.add(bone);return bone})
 mesh.bind(new T.Skeleton(bones))
 mesh.scale.setScalar(scale)
 const sides=[1,-1].map((side,i)=>{
  const j=3+i*6
  return {side,j,leg:limb(b,j,bones,V(.065*side,0,1)),arm:limb(b,j+3,bones,V(.26*side,0,-1))}
 })
 const seed=route.id*2.39996
 const stride=1.39*scale*(1+.048*sin(seed))
 function pose(time){
  const state=route.at(time)
  const {x,z,y,yaw,distance,travel,grade,turn}=state
  mesh.position.set(x,y+.007,z)
  mesh.rotation.y=yaw
  const phase=distance/stride+(route.id%2)*.5,angle=phase*2*PI
  const wave=cos(angle),swing=travel*wave
  const idle=sin(time*1.87+seed)
  const shift=V(.022*travel*sin(angle)+.012*(1-travel)*idle,
   -.013-travel*(.012+.062*wave*wave)-turn*.023,0)
  const pivot=b[0].clone().add(shift)
  bones[0].position.copy(pivot)
  bones[0].quaternion.copy(yawPitch(0,-.085*swing))
  const trunk=yawPitch(.036*travel+.008*idle,.115*swing+.055*idle*(1-travel),-.022*travel*sin(angle))
  const body=p=>p.clone().sub(b[0]).applyQuaternion(trunk).add(pivot)
  bones[1].position.copy(body(b[1]));bones[1].quaternion.copy(trunk)
  bones[2].position.copy(body(b[2]))
  bones[2].quaternion.copy(yawPitch(.025+.023*idle,.035*swing+turn*.35+.21*(1-travel)*sin(.94*time+seed)))
  for(const {side,j,leg,arm} of sides){
   const u=(phase+(side<0?.5:0))%1
   const t=Math.max(0,2*u-1)
   // In stance, foot position cancels root travel. Swing follows an arc.
   const reach=(.25-u+t*t*(3-2*t))*stride/scale*travel
   const lift=.115*sin(PI*t)**2*travel+.073*turn*Math.max(0,side*sin(turn*5))
   const ankle=V(side*.102,b[j+2].y+lift+grade*reach/.52,b[j+2].z+reach)
   leg(b[j].clone().add(shift),ankle,yawPitch(.27*sin(2*PI*t)*travel,-side*.065))
   const shoulder=body(b[j+3])
   const hand=shoulder.clone().add(V(side*(.105+.02*travel),-.434+.05*swing*swing,.073-.203*swing*side))
   arm(shoulder,hand)
  }
  return state
 }
 return {mesh,pose,route}
}

export function makePedestrians(people){
 if(!people)return {actors:[],sample(){},dispose(){}}
 const assets=JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob(packed),c=>c.charCodeAt(0)))))
 const skins=new Map(),actors=[],m=new T.Matrix4()
 const group=new T.Group();group.name='Signal crossing pedestrians'
 for(const route of crossings){
  const batch=people.getObjectByName(route.batch)
  const model=route.batch.slice(0,-2)
  if(!batch?.isInstancedMesh||batch.material.name!==model)throw Error('보행자 배치 확인 '+route.batch)
  // The event and regular GLBs have different instance indices. Match both
  // batch and original ground position, never a phone or a Dot pose.
  let index=0
  for(;index<batch.count;index++){
   batch.getMatrixAt(index,m)
   if(Math.hypot(m.elements[12]-route.home[0],m.elements[14]-route.home[1])<.002)break
  }
  if(index===batch.count)throw Error('보행자 원본 위치 확인 '+route.id)
  if(!skins.has(model))skins.set(model,skin(assets[model]))
  const actor=walker(route,batch,m.getMaxScaleOnAxis(),skins.get(model))
  actor.index=index;actors.push(actor);group.add(actor.mesh)
  batch.setMatrixAt(index,m.makeTranslation(0,-5000,0))
  batch.instanceMatrix.needsUpdate=true
 }
 people.add(group)
 return {actors,sample(time){for(const actor of actors)actor.state=actor.pose(time)},
  dispose(){for(const a of actors)a.mesh.skeleton.dispose();for(const s of skins.values())s.geometry.dispose()}}
}
