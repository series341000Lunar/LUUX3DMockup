import * as T from 'three'
import greetings from '../greetings-rigs.json' with {type:'json'}

const V=(...p)=>new T.Vector3(...p), M=()=>new T.Matrix4()
const name='Disaster_Man01__palm'

// A stand-up gingerbread portrait. The +Z side of the biscuit faces the lens.
// Work in millimetres here, then place the assembled plate on the actual hand.
function dessert(){
 const plate=new T.Group(),materials=new Map()
 plate.name='R11 · Iggy biscuit'
 plate.scale.setScalar(.001)
 const crust=0xbb5823,honey=0xf4a144,cream=0xffeed1,sugar=0xfffaf0
 const berry=0xf1438a,pink=0xff78b7,dark=0x33132a,coral=0xe33757
 const teal=0x146675,gold=0xf6b345
 function put(shape,color,x=0,y=0,z=0){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
   color,roughness:color===gold ? .36 : (color===crust||color===honey) ? .82 : .5,
   metalness:color===gold ? .32 : 0
  }))
  const mesh=new T.Mesh(shape,materials.get(color))
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true
  plate.add(mesh)
  return mesh
 }
 function bead(x,y,z,rx,ry,rz,color){
  const b=put(new T.SphereGeometry(1,16,12),color,x,y,z)
  b.scale.set(rx,ry,rz)
  return b
 }
 function ring(r,w,y,color){
  put(new T.TorusGeometry(r,w,10,72),color,0,y).rotation.x=Math.PI/2
 }
 function drizzle(path,r,color,closed=false){
  const curve=new T.CatmullRomCurve3(path,closed)
  put(new T.TubeGeometry(curve,Math.max(20,path.length*2),r,8,closed),color)
 }
 function heart(size){
  const s=new T.Shape()
  s.moveTo(0,61*size)
  s.bezierCurveTo(39*size,118*size,111*size,92*size,106*size,25*size)
  s.bezierCurveTo(102*size,-25*size,52*size,-76*size,5*size,-100*size)
  s.quadraticCurveTo(0,-103*size,-5*size,-100*size)
  s.bezierCurveTo(-52*size,-76*size,-102*size,-25*size,-106*size,25*size)
  s.bezierCurveTo(-111*size,92*size,-39*size,118*size,0,61*size)
  return s
 }
 function layer(size,z,depth,round,color){
  put(new T.ExtrudeGeometry(heart(size),{depth,bevelThickness:round,bevelSize:round,
   curveSegments:18,bevelSegments:5}),color,0,125,z)
 }
 // Glazed saucer, rolled brass lip, cream liner and a short rear support.
 put(new T.CylinderGeometry(137,103,10,72),teal,0,5)
 put(new T.CylinderGeometry(138,136,5,72),teal,0,12)
 ring(138,2.5,14,gold);ring(111,1.6,3,gold)
 put(new T.CylinderGeometry(129,129,2,72),cream,0,15)
 put(new T.BoxGeometry(46,56,18),honey,0,44,-25)
 bead(0,19,0,49,7,26,crust)
 layer(1.02,-10,13,6,crust)
 layer(1.01,1,8,7,honey)
 layer(.91,15,2,5,cream)
 layer(.845,20,2,4,berry)
 layer(.81,23,2,4,pink)
 drizzle(heart(.868).getSpacedPoints(80).slice(0,-1).map(p=>V(p.x,p.y+125,24)),2.9,sugar,true)
 // Cocoa piping, candy eyes, catchlights, blush and a smile.
 for(const side of [-1,1]){
  const x=side*37
  put(new T.TorusGeometry(26,4.4,12,48),dark,x,137,32)
  bead(x,137,32,8.5,14,6,dark)
  bead(x-2,142,38,3.2,4,2,sugar)
  bead(side*49,102,30,10,5.7,3,coral)
  bead(side*52,104,33,3,1.5,1,cream)
  bead(side*64,136,32,6,4,4,dark)
  for(const [i,[a,b]] of [[27,181],[45,185],[63,176],[33,79],[18,65]].entries()){
   const sprinkle=bead(side*a,b,30,2.8,6,2.7,[cream,coral,0x84efe0,sugar,gold][i])
   sprinkle.rotation.z=side*(i%2?-.57:.83)
  }
 }
 drizzle([V(-12,138,32),V(0,142,33),V(12,138,32)],3.6,dark)
 drizzle([V(-14,102,30),V(-7,95,31),V(0,93,31),V(7,95,31),V(14,102,30)],3.2,dark)
 bead(0,68,30,5,5,3,sugar)
 // Three sugar pearls on each side of the biscuit's foot.
 for(const side of [-1,1])for(let i=0;i<3;i++)
  bead(side*(67+13*i),20,12+13*Math.sin(i*2),5,5,5,[pink,gold,cream][i])
 return {plate,dispose(){
  plate.removeFromParent()
  for(const o of plate.children)o.geometry.dispose()
  for(const mat of materials.values())mat.dispose()
 }}
}

function baker(src){
 const rig=greetings[name],mask=atob(rig.mask),pivot=V(...rig.head)
 const g=src.geometry.clone()
 g.morphAttributes={}
 const mesh=new T.Mesh(g,src.material)
 mesh.name='R11 · Baker 143';mesh.matrixAutoUpdate=false;mesh.frustumCulled=false
 mesh.visible=false;mesh.castShadow=src.castShadow;mesh.receiveShadow=src.receiveShadow
 const turn=new T.Quaternion().setFromEuler(new T.Euler(.115,-.29,-.055,'YXZ'))
  .multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),-rig.yaw))
 const p=V(),q=V()
 const weights=new Float32Array(src.geometry.morphAttributes.position?.length||0)
 function sample(){
  src.getMatrixAt(0,mesh.matrix)
  mesh.matrixWorldNeedsUpdate=true
  if(src.morphTexture&&weights.length)src.getMorphAt(0,{morphTargetInfluences:weights})
  for(const key of ['position','normal']){
   const attr=g.attributes[key],rest=src.geometry.attributes[key],morph=src.geometry.morphAttributes[key]
   for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(rest,i)
    // Preserve the evaluated arm. Replace only the greeting head channels.
    for(let j=2;j<weights.length;j++)if(morph?.[j])p.addScaledVector(q.fromBufferAttribute(morph[j],i),weights[j])
    const k=mask.charCodeAt(i)/255
    if(k){
     if(key==='position')p.sub(pivot)
     p.lerp(q.copy(p).applyQuaternion(turn),k)
     if(key==='position')p.add(pivot)
     else p.normalize()
    }
    attr.setXYZ(i,p.x,p.y,p.z)
   }
   attr.needsUpdate=true
  }
  mesh.visible=true
  const hand=V(),up=g.attributes.position
  let high=-Infinity
  for(const i of [534,1503,1511,1483,1485]){
   p.fromBufferAttribute(up,i).applyMatrix4(mesh.matrix)
   high=Math.max(high,p.y);hand.add(p)
  }
  hand.multiplyScalar(.2);hand.y=high-.001
  return hand
 }
 return {mesh,sample}
}

export function makeBaker({people,actors}){
 const {batch,index}=actors.find(o=>o.path.id===143)
 const src=people.getObjectByName(name)
 const {mesh,sample}=baker(src),{plate,dispose:removePlate}=dessert()
 plate.visible=false;people.add(mesh,plate)
 const saved=batch.parts.map(M),pose=M()
 let active=false,visible
 function restore(){
  if(!active)return
  src.visible=visible;plate.visible=mesh.visible=false
  batch.parts.forEach((o,j)=>{o.setMatrixAt(index,saved[j]);o.instanceMatrix.needsUpdate=true})
  active=false
 }
 function apply(n,camera,renderer,photo=false){
  if(!photo||n<1449||n>=1502){restore();return null}
  if(!active){
   visible=src.visible
   batch.parts.forEach((o,j)=>o.getMatrixAt(index,saved[j]))
   active=true
  }
  const hand=sample()
  src.visible=false;plate.visible=true
  plate.position.copy(hand);plate.rotation.y=-2.82
  // Incline the glasses and both pupils toward the iced likeness.
  const center=hand.clone().add(V(-.254,.366,.354))
  const gaze=hand.clone().add(V(0,.143,0)).sub(center)
  const q=new T.Quaternion().setFromEuler(new T.Euler(
   -Math.atan2(gaze.y,Math.hypot(gaze.x,gaze.z)),Math.atan2(gaze.x,gaze.z),.19,'YXZ'))
  pose.compose(center,q,V(.143,.143,.143))
  // Keep the pupils inside the rims at the oblique photo angle.
  const pupils=pose.clone().multiply(M().makeTranslation(-.118,-.098,.115))
  for(const o of batch.parts){o.setMatrixAt(index,o===batch.eyes?pupils:pose);o.instanceMatrix.needsUpdate=true}
  return mesh
 }
 function dispose(){
  restore();mesh.removeFromParent();mesh.geometry.dispose();removePlate()
 }
 return {apply,restore,dispose}
}
