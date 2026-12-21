import * as T from 'three'
import toss from './Toss.json' with {type:'json'}

const V=(...a)=>new T.Vector3(...a)
const {smoothstep:ease,lerp,clamp}=T.MathUtils
const bell=(t,c,w)=>Math.exp(-(((t-c)/w)**2))

// Rows correspond to hover.js 1000–1003. Positions are in district metres.
// The last triple is a surface sample in each unscaled Dot mesh: between
// Todd's eyes, the beret, the heart cleft and the front of the headband.
const marks=[
 {hit:19,at:[-20.65,2.62,-6.10],yaw:-.20,size:1.26,top:[0,1.126,.38]},
 {hit:39,at:[-19.26,3.75,-3.84],yaw:-.43,size:1.16,top:[-.12,1.766,.25]},
 {hit:59,at:[-18.25,2.64,-1.38],yaw:-.73,size:1.24,top:[0,.985,.35]},
 {hit:81,at:[-15.42,2.63,.47],yaw:-1.15,size:1.36,top:[0,1.481,.38]}
]
const hold=5
// R1066 Iggy (143) projected into frame zero's 45-degree gate.
const entry=V(-19.775,2.4731,1.6426)
const arcHeight=[1.25,1.15,1.46]

function player(batch,i){
 const {hit,at,yaw,size,top}=marks[i]
 const rest=V().setFromMatrixScale(new T.Matrix4().fromArray(batch.rest))
 const centre=V(...at),cap=V(...top)
 const m=new T.Matrix4(),p=V(),q=new T.Quaternion(),s=V(),e=new T.Euler(0,0,0,'YXZ')
 function pose(f){
  const u=f-hit,turn=ease(u,-1,6)
  const ready=ease(u,-4,-1)-ease(u,-1,1)
  const load=ease(u,0,2)-ease(u,2,5),spring=ease(u,2,5.8)-ease(u,5.8,13)
  const watch=ease(f,84,94)
  const follow=ease(u,5,10)-ease(u,11,19)
  const face=i===0?.1:i===3?-.38:-.35
  const pass=i===3?-.05:.43
  let heading=yaw+lerp(face,pass,turn)+.04*Math.sin(.11*f+i)
  const lookUp=ease(f,4+i*1.5,11+i*1.5)-ease(f,13,19)
  const expect=ease(u,-19,-12)-ease(u,-9,-3)
  let pitch=-.07-.24*ready+.19*load-.16*spring-.16*follow-.29*watch-.16*lookUp-.13*expect
  let roll=.05*Math.sin(f*.127+i*1.3)+.12*ready+.17*load-.19*spring
  let scale=size
  p.copy(centre)
  p.y+=.043*Math.sin(f*.11+2*i)+.057*ready-.116*load+.127*spring
  p.x+=.049*spring-.026*load;p.z+=.047*spring
  if(i===0)p.x-=.65*(1-ease(f,0,8))
  if(i===2){
   // Match the outgoing heart, then let it float back into the line.
   const a=ease(f,0,23)
   p.lerp(entry,1-a)
   p.y+=.28*Math.sin(Math.PI*a)
   heading=lerp(-1.15855,heading,a)
   pitch=lerp(-.41627,pitch,a)
   roll=lerp(.26413,roll,a)-.135*Math.sin(Math.PI*a)
   scale=lerp(.8011,scale,a)
  }
  const sy=1-.157*load+.063*spring,r=1/Math.sqrt(sy)
  s.set(r,sy,r).multiply(rest).multiplyScalar(scale)
  return m.compose(p,q.setFromEuler(e.set(pitch,heading,roll)),s)
 }
 const contact=f=>cap.clone().applyMatrix4(pose(f))
 // Each end of a free flight uses the pose at that exact frame, even
 // when movie export asks for a frame in the middle of the arc first.
 return {hit,pose,contact,catchAt:contact(hit),release:contact(hit+hold)}
}

function trajectory(players){
 return f=>{
  const first=players[0]
  if(f<first.hit){
   const d=first.hit-f
   return first.catchAt.clone().add(V(.102*d,.20*d+.018*d*d,.07*d))
  }
  const i=players.findLastIndex(p=>p.hit<=f),a=players[i],b=players[i+1]
  const d=f-a.hit-hold
  if(d<=0)return a.contact(f)
  if(!b)return a.release.clone().add(V(-.06*d,.405*d-.004*d*d,-.198*d))
  const t=d/(b.hit-a.hit-hold),p=a.release.clone().lerp(b.catchAt,t)
  p.y+=4*arcHeight[i]*t*(1-t)
  return p
 }
}

function writePose(batch,m,blink){
 const {eyes,eyeY,parts}=batch
 for(const o of parts){
  const pose=o===eyes?m.clone():m
  if(o===eyes){
   const e=pose.elements
   for(let j=0;j<3;j++){
    e[12+j]+=e[4+j]*eyeY*blink
    e[4+j]*=1-blink
   }
  }
  o.setMatrixAt(0,pose)
  o.instanceMatrix.needsUpdate=true
 }
}

function sparkle(){
 const n=128,data=new Uint8Array(4*n*n)
 for(let i=0;i<n*n;i++){
  const x=Math.abs((i%n+.5)*2/n-1),y=Math.abs((Math.floor(i/n)+.5)*2/n-1)
  const d=Math.hypot(x,y),spoke=Math.exp(-175*x*y-1.6*d)
  const a=Math.min(1,Math.exp(-60*d*d)+.35*Math.exp(-5*d*d)+1.65*spoke)*(1-ease(d,.82,1))
  const warm=1-ease(d,.09,.33),core=Math.max(1-ease(d,.065,.135),ease(spoke,.29,.72))
  data.set([115+140*warm,203+21*warm+31*core,255-116*warm*(1-core),255*a],4*i)
 }
 const map=new T.DataTexture(data,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 return map
}

// N1396 is key 89 of the moving studio camera, pose 86 of the players.
// Store the horizontal projection at release, independent of playback order.
function verticalExit(release){
 const k=toss.takes[0].keys[89],gate=new T.PerspectiveCamera(k.fov,1,k.near)
 gate.position.fromArray(k.eye);gate.lookAt(...k.lookAt);gate.updateMatrixWorld()
 const x=release.clone().project(gate).x
 return (p,camera)=>{
  p.applyMatrix4(camera.matrixWorldInverse)
  p.x=-p.z*x/camera.projectionMatrix.elements[5]
  return p.applyMatrix4(camera.matrixWorld)
 }
}

export function makeToss(people,batches,fill,sixth=false){
 const cast=batches.filter(b=>!b.kinds&&b.motion[0].id>=1000&&b.motion[0].id<1006)
  .sort((a,b)=>a.motion[0].id-b.motion[0].id)
 if(cast.length<4||marks.some((_,i)=>cast[i].motion[0].id!==1000+i))throw Error('Missing open studio players')
 const players=cast.slice(0,4).map(player),path=trajectory(players)
 const exit=sixth?verticalExit(players[3].release):null
 const headBone=people.parent?.getObjectByName('Studio_0_Head')
 const headRest=new T.Quaternion(),target=V()
 const resting=cast.map(b=>new T.Matrix4().fromArray(b.rest))
 const map=sparkle()
 function sprite(lead){
  const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,toneMapped:false,
   depthWrite:false,depthTest:!lead,blending:lead?T.NormalBlending:T.AdditiveBlending}))
  o.renderOrder=lead?9:8;o.visible=false
  people.add(o)
  return o
 }
 const head=sprite(true)
 head.name='Connect R3 · Toss'
 const tail=Array.from({length:42},(_,i)=>({o:sprite(false),u:(i+1)/42,r:(i*31%41)/41,phase:i*2.4}))
 const saved=cast.flatMap(b=>b.parts).map(o=>({o,m:new T.Matrix4()}))
 const color=new T.Color(),position=V(),inverse=new T.Matrix4()
 let active=false,visible,intensity,distance
 function apply(localFrame,camera){
  const f=clamp(localFrame,0,99)
  if(!active){
   visible=fill.visible;intensity=fill.intensity;distance=fill.distance
   position.copy(fill.position);color.copy(fill.color)
   for(const a of saved){
    a.o.getMatrixAt(0,a.m);a.cull=a.o.frustumCulled;a.o.frustumCulled=false
   }
   if(headBone)headRest.copy(headBone.quaternion)
   active=true
  }
  const star=path(f)
  let flash=0
  for(const [i,p] of players.entries()){
   const u=f-p.hit
   const blink=Math.max(bell(u,1.45,1.24),bell(f,[67,75,29,47][i],1.47))
   writePose(cast[i],p.pose(f),.94*blink)
   if(u>=0)flash=Math.max(flash,bell(u,.85,1.97))
  }
  // The other two guests stay at their marks. Turn their faces only.
  for(let i=4;i<cast.length;i++){
   const at=V().setFromMatrixPosition(resting[i]),s=V().setFromMatrixScale(resting[i])
   const dir=star.clone().sub(at)
   const pitch=-clamp(Math.atan2(dir.y,Math.hypot(dir.x,dir.z)),0,.55)
   const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,Math.atan2(dir.x,dir.z),0,'YXZ'))
   writePose(cast[i],new T.Matrix4().compose(at,q,s),.94*bell(f,i===4?37:71,1.6))
  }
  // on-air.js animates the wave independently. Only steer the head in
  // the rig's local frame, keeping the face and glasses on their parent.
  if(headBone){
   headBone.parent.updateWorldMatrix(true,false)
   inverse.copy(headBone.parent.matrixWorld).invert()
   target.copy(star).applyMatrix4(people.matrixWorld).applyMatrix4(inverse).sub(headBone.position)
   const yaw=clamp(Math.atan2(target.x,target.z),-.74,.74)
   const pitch=-clamp(Math.atan2(target.y,Math.hypot(target.x,target.z)),0,.47)
   headBone.quaternion.setFromEuler(new T.Euler(pitch,yaw,.022*Math.sin(f*.13),'YXZ'))
  }
  // Preserve all gaze and body poses. Only the light moves in the new pass.
  if(exit&&f>86){
   camera.updateMatrixWorld(true)
   exit(star,camera)
  }
  head.position.copy(star)
  head.visible=f>=8
  head.scale.setScalar(.72+.29*flash+.035*Math.sin(.31*f))
  head.material.rotation=.12*Math.sin(.16*f)
  for(const {o,u,r,phase} of tail){
   const t=f-4.4*u
   o.visible=t>=8
   const spread=.085*u*r
   o.position.copy(path(t))
   if(exit&&f>86){
    // Blend away the compression history as the first sparks leave the cap.
    if(t>=86)exit(o.position,camera)
    else o.position.lerp(exit(o.position.clone(),camera),ease(f,86,89))
   }
   o.position.add(V(Math.cos(phase),Math.sin(phase),Math.sin(phase*.91)).multiplyScalar(spread))
   o.scale.setScalar(.042+.085*r*r)
   o.material.opacity=(1-u)*.81
  }
  fill.visible=true;fill.distance=12;fill.color.setHex(0xffebcb)
  fill.intensity=(11+flash*3)*(1-.91*ease(f,86,94))
  fill.position.copy(star).add(V(-1.28,1.49,1.56))
 }
 function restore(){
  if(!active)return
  active=false;head.visible=false
  for(const {o} of tail)o.visible=false
  for(const {o,m,cull} of saved){
   o.setMatrixAt(0,m);o.instanceMatrix.needsUpdate=true;o.frustumCulled=cull
  }
  if(headBone)headBone.quaternion.copy(headRest)
  fill.visible=visible;fill.intensity=intensity;fill.distance=distance
  fill.color.copy(color);fill.position.copy(position)
 }
 function dispose(){
  restore()
  for(const o of [head,...tail.map(t=>t.o)]){o.removeFromParent();o.material.dispose()}
  map.dispose()
 }
 return {apply,restore,dispose}
}
