import * as T from 'three'
import greetings from '../greetings-rigs.json' with {type:'json'}

const V=(...p)=>new T.Vector3(...p), M=()=>new T.Matrix4()
const name='Disaster_Man01__palm'

// A stand-up gingerbread portrait. The +Z side of the biscuit faces the lens.
// Work in millimetres here, then place the biscuit on the actual hand.
function dessert(){
 const cookie=new T.Group(),materials=new Map()
 cookie.name='R12 · cookie'
 cookie.scale.setScalar(.001)
 const crust=0xbb5823,honey=0xf4a144,cream=0xffeed1,sugar=0xfffaf0
 const berry=0xf1438a,pink=0xff78b7,dark=0x33132a,coral=0xe33757
 const gold=0xf6b345
 function put(shape,color,x=0,y=0,z=0){
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({
   color,roughness:color===gold ? .36 : (color===crust||color===honey) ? .82 : .5,
   metalness:color===gold ? .32 : 0
  }))
  const mesh=new T.Mesh(shape,materials.get(color))
  mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true
  cookie.add(mesh)
  return mesh
 }
 function bead(x,y,z,rx,ry,rz,color){
  const b=put(new T.SphereGeometry(1,16,12),color,x,y,z)
  b.scale.set(rx,ry,rz)
  return b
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
 // Round off the bottom point so the cookie can stand in the cupped palm.
 for(const o of cookie.children){
  o.position.y-=17
  const p=o.geometry.attributes.position
  if(o.geometry.type==='ExtrudeGeometry'){
   for(let i=0;i<p.count;i++)p.setY(i,Math.max(p.getY(i),-o.position.y))
   o.geometry.computeVertexNormals()
  }
 }
 return {cookie,dispose(){
  cookie.removeFromParent()
  for(const o of cookie.children)o.geometry.dispose()
  for(const mat of materials.values())mat.dispose()
 }}
}

function baker(src){
 const rig=greetings[name],mask=atob(rig.mask),pivot=V(...rig.head)
 const g=src.geometry.clone()
 g.morphAttributes={}
 const mesh=new T.Mesh(g,src.material)
 mesh.name='R12 · Baker 143';mesh.matrixAutoUpdate=false;mesh.frustumCulled=false
 mesh.visible=false;mesh.castShadow=src.castShadow;mesh.receiveShadow=src.receiveShadow
 const turn=new T.Quaternion(),undo=new T.Quaternion().setFromAxisAngle(V(0,1,0),-rig.yaw)
 const p=V(),q=V()
 function sample(n){
  src.getMatrixAt(0,mesh.matrix)
  mesh.matrixWorldNeedsUpdate=true
  const notice=E(n,1450,1462),follow=E(n,1466,1479),nod=pulse(n,1482,1488,1496)
  turn.setFromEuler(new T.Euler(.14+.13*notice-.34*follow+.114*nod,
   -.325+.13*notice-.06*follow,-.045-.092*follow+.055*nod,'YXZ')).multiply(undo)
  for(const key of ['position','normal']){
   const attr=g.attributes[key],rest=src.geometry.attributes[key]
   for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(rest,i)
    // Leave the palm at its bind pose, independent of the montage arm channels.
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
 }
 return {mesh,sample}
}

const E=T.MathUtils.smoothstep
const pulse=(n,a,b,c)=>E(n,a,b)-E(n,b,c)

// Find the upper surface of the still hand under the lower bevel, in People space.
// The lowest signed gap determines the position, with no platform or hidden stand.
function seat(cookie,src){
 const matrix=M();src.getMatrixAt(0,matrix)
 const pos=src.geometry.attributes.position,index=src.geometry.index.array
 const vertices=Array.from({length:pos.count},(_,i)=>V().fromBufferAttribute(pos,i).applyMatrix4(matrix))
 const pivot=vertices[1503].clone().lerp(vertices[1485],.48)
 pivot.x+=.012;pivot.y=0
 cookie.rotation.y=-2.7
 cookie.position.copy(pivot);cookie.updateMatrix()
 const low=[]
 for(const o of cookie.children.slice(0,2)){
  o.updateMatrix()
  const m=cookie.matrix.clone().multiply(o.matrix),p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++){
   const v=V().fromBufferAttribute(p,i).applyMatrix4(m)
   if(v.y<.035)low.push(v)
  }
 }
 let height=-Infinity
 const ray=new T.Ray(V(),V(0,-1,0)),hit=V()
 for(let i=0;i<index.length;i+=3){
  const a=vertices[index[i]],b=vertices[index[i+1]],c=vertices[index[i+2]]
  if(Math.abs(a.x-pivot.x)>.17||Math.abs(a.z-pivot.z)>.13)continue
  for(const p of low){
   ray.origin.set(p.x,2,p.z)
   if(ray.intersectTriangle(a,b,c,false,hit))height=Math.max(height,hit.y-p.y)
  }
 }
 cookie.position.y=Number.isFinite(height)?height:vertices[1503].y
 cookie.updateMatrix()
}

function reaction(n,hand){
 const lean=E(n,1449,1464),lift=E(n,1466,1476),drop=E(n,1476,1486)
 const jump=lift-drop,land=pulse(n,1482,1486,1492),turn=E(n,1466,1481)
 const bow=pulse(n,1450,1465,1477),squeeze=pulse(n,1460,1466,1471)
 const p=hand.clone().add(V(-.31+.036*lean-.037*jump,.406-.067*lean+.189*jump-.014*land,.334+.02*bow))
 const gaze=hand.clone().add(V(0,.12,0)).sub(p)
 const pitch=-Math.atan2(gaze.y,Math.hypot(gaze.x,gaze.z))
 const yaw=Math.atan2(gaze.x,gaze.z)
 const q=new T.Quaternion().setFromEuler(new T.Euler(
  T.MathUtils.lerp(.08,pitch,lean)-.68*turn+.11*land,
  T.MathUtils.lerp(3.03,yaw,lean)+.94*turn,
  -.05+.255*bow-.27*jump+.13*land+.075*turn,'YXZ'))
 const stretch=.108*pulse(n,1466,1471,1478)-.115*squeeze-.123*land
 const scale=.144
 return M().compose(p,q,V(1-.44*stretch,1+stretch,1-.44*stretch).multiplyScalar(scale))
}

export function makeCookie({people,actors}){
 const {batch,index}=actors.find(o=>o.path.id===143)
 const src=people.getObjectByName(name)
 const {mesh,sample}=baker(src),{cookie,dispose:removeCookie}=dessert()
 seat(cookie,src)
 cookie.visible=false;people.add(mesh,cookie)
 const fx=celebrate(people,cookie.position)
 const saved=batch.parts.map(M)
 let active=false,visible
 function restore(){
  if(!active)return
  src.visible=visible;cookie.visible=mesh.visible=false;fx.hide()
  batch.parts.forEach((o,j)=>{o.setMatrixAt(index,saved[j]);o.instanceMatrix.needsUpdate=true})
  active=false
 }
 function apply(n,camera,renderer){
  if(n<1449||n>=1502){restore();return null}
  if(!active){
   visible=src.visible
   batch.parts.forEach((o,j)=>o.getMatrixAt(index,saved[j]))
   active=true
  }
  sample(n)
  src.visible=false;cookie.visible=true
  const pose=reaction(n,cookie.position)
  const smile=E(n,1466,1471)-E(n,1485,1490)
  const look=pulse(n,1449,1463,1473),open=1-.997*smile
  const pupils=pose.clone().multiply(M().makeTranslation(-.105*look,.12*(1-open)-.095*look,.116))
   .multiply(M().makeScale(1,open,1))
  for(const o of batch.parts){
   o.setMatrixAt(index,o===batch.eyes?pupils:pose)
   o.instanceMatrix.needsUpdate=true
  }
  fx.apply(n,pose,smile,camera)
  return mesh
 }
 function dispose(){
  restore();mesh.removeFromParent();mesh.geometry.dispose();removeCookie();fx.dispose()
 }
 return {apply,restore,dispose}
}

// A pair of curved eyelids over the lenses, seven piped hearts and one soft
// glint travelling from the icing to the interview cut. All times are absolute.
function celebrate(people,hand){
 const group=new T.Group(),lids=new T.Group()
 group.name='R12 · cookie joy';group.visible=false
 group.add(lids);people.add(group)
 lids.matrixAutoUpdate=false
 const ink=new T.MeshBasicMaterial({color:0x241027,transparent:true,depthWrite:false})
 for(const side of [-1,1]){
  const path=new T.CatmullRomCurve3([-1,-.5,0,.5,1].map(t=>V(side*.59+t*.172,.173-.123*t*t,1.199)))
  const lid=new T.Mesh(new T.TubeGeometry(path,20,.039,8,false),ink)
  lid.renderOrder=2;lids.add(lid)
 }
 const heart=new T.Shape()
 heart.moveTo(0,.24)
 heart.bezierCurveTo(.26,.66,.66,.26,.37,-.1)
 heart.quadraticCurveTo(.195,-.32,0,-.46)
 heart.quadraticCurveTo(-.195,-.32,-.37,-.1)
 heart.bezierCurveTo(-.66,.26,-.26,.66,0,.24)
 const shape=new T.ExtrudeGeometry(heart,{depth:.072,bevelThickness:.055,bevelSize:.045,bevelSegments:4,curveSegments:10})
 const sparks=Array.from({length:7},(_,i)=>{
  const material=new T.MeshStandardMaterial({
   color:[0xff407d,0xffb6ce,0xff675a][i%3],roughness:.27,emissive:0xff326b,emissiveIntensity:.25,
   transparent:true,depthWrite:false
  })
  const o=new T.Mesh(shape,material)
  group.add(o);return o
 })
 const data=new Uint8Array(128*128*4)
 for(let i=0;i<128*128;i++){
  const x=Math.abs((i%128-63.5)/64),y=Math.abs((Math.floor(i/128)-63.5)/64)
  const r=Math.hypot(x,y),glow=Math.exp(-6.4*r*r)
  const core=1-E(Math.sqrt(x)+Math.sqrt(y),.75,.87)
  data.set([255,Math.round(199+56*core),Math.round(108+147*core),Math.round(255*Math.min(1,core+.64*glow))],i*4)
 }
 const texture=new T.DataTexture(data,128,128)
 texture.magFilter=texture.minFilter=T.LinearFilter;texture.needsUpdate=true
 const light=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthWrite:false,toneMapped:false}))
 group.add(light)
 const offsets=[[-.88,.48],[.48,.88],[-.44,.9],[1,.12],[-1,.035],[.77,-.64],[0,1]]

 const origin=hand.clone().add(V(-.035,.168,-.056))
 function apply(n,pose,smile,camera){
  group.visible=true
  lids.matrix.copy(pose);lids.matrixWorldNeedsUpdate=true
  ink.opacity=smile;lids.visible=smile>0
  sparks.forEach((o,i)=>{
   const u=T.MathUtils.clamp((n-1467-i*.83)/24,0,1)
   const t=1-(1-u)**2,[dx,dy]=offsets[i]
   o.visible=u>0&&u<1
   // Launch from the silhouette. The centre stays clear of the spectacles.
   const radius=.19+.146*t+(i===4 ? .065*(1-t) : 0)
   o.position.set(dx*radius,dy*radius-.068*u*u,.048+.042*t)
    .applyQuaternion(camera.quaternion).add(V().setFromMatrixPosition(pose))
   o.quaternion.copy(camera.quaternion)
   o.rotateZ((i%2?1:-1)*(.18+.32*u));o.rotateY(.42*Math.sin(i*4+u*4))
   o.material.opacity=E(u,.02,.17)-E(u,.62,1)
   o.scale.setScalar((.057+.014*(i%3))*(.54+.46*Math.sin(Math.PI*u)))
  })
  const fly=E(n,1485,1505),pop=pulse(n,1456,1463,1471)
  light.position.copy(origin).add(V(.116*fly,.411*fly+.042*Math.sin(fly*Math.PI),-.425*fly))
  light.material.opacity=.16+.83*pop+.83*E(n,1483,1492)
  light.scale.setScalar(.068+.068*pop+.095*fly)
 }
 return {apply,hide(){group.visible=false},dispose(){
  group.removeFromParent()
  for(const o of lids.children)o.geometry.dispose()
  for(const o of sparks)o.material.dispose()
  shape.dispose();ink.dispose();texture.dispose();light.material.dispose()
 }}
}
