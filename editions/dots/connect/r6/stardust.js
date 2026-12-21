import * as T from 'three'
import {ease} from '../routes.js'
import {travellingStars} from '../r7/sparks.js'
import {flightTime} from '../revision/timing.js'

const colors={Felipe:0x70ceff,Todd:0xc4ff75,Alfred:0xffcd60,Iggy:0xff77b9,Headphones:0xff94d9,Shades:0xffec86}
const random=(i,j)=>{
 const x=Math.sin(i*237.36+j*131.814+31.78)*24471.01
 return x-Math.floor(x)
}

// A white hot centre, a coloured edge that still reads against clouds,
// and four short rays on only the brightest grains. Radius is in the
// same view-space units as the R4 burst, before the drawing buffer scale.
export function starMaterial(){
 return new T.ShaderMaterial({
  uniforms:{height:{value:1080},cutoff:{value:0}},transparent:true,depthWrite:false,
  vertexShader:`
   attribute vec3 tint;
   attribute float radius;
   attribute vec2 glint;
   uniform float height;
   varying vec3 hue;
   varying vec2 light;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    float size=height*radius/max(.1,-p.z);
    gl_PointSize=clamp(size,1.,height*.046);
    light=vec2(glint.x*smoothstep(0.,2.,size),glint.y);
    hue=tint;
   }`,
  fragmentShader:`
   uniform float cutoff;
   varying vec3 hue;
   varying vec2 light;
   void main(){
    vec2 d=abs(gl_PointCoord*2.-1.);
    float r=length(d);
    float rays=light.y*(1.-smoothstep(.74,1.,r+7.*min(d.x,d.y)));
    float core=max(1.-smoothstep(.14,.31,r),rays);
    float rim=1.-smoothstep(.28,.51,r);
    float alpha=max(core,.67*rim+.28*exp(-3.8*r*r))*(1.-smoothstep(.84,1.,r));
    float opacity=alpha*light.x;
    if(opacity<=cutoff)discard;
    gl_FragColor=vec4(mix(hue,vec3(1.,1.,.97),core),opacity);
   }`
 })
}

// Match the two diversions in swarm.clearFace at the emission time.
function wakePoint(path,t,n,delay,p){
 path.point(t-delay,p)
 if(path.id===47||path.id===12){
  const f=n-30*delay,w=ease(f,906,922)*(1-ease(f,931,947))
  if(path.id===47)p.x-=4*w
  else p.y+=2.6*w
 }
}

function heartSprite(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 c.moveTo(96,163)
 c.bezierCurveTo(72,141,19,109,19,66)
 c.bezierCurveTo(19,20,73,11,96,49)
 c.bezierCurveTo(119,11,173,20,173,66)
 c.bezierCurveTo(173,109,120,141,96,163)
 c.closePath()
 const fill=c.createLinearGradient(64,30,100,161)
 fill.addColorStop(0,'#ff95a6');fill.addColorStop(.46,'#ff456b');fill.addColorStop(1,'#ee255d')
 c.fillStyle=fill;c.shadowColor='#ff5886';c.shadowBlur=15;c.fill()
 c.shadowBlur=0;c.lineWidth=6;c.strokeStyle='#fff4de';c.stroke()
 c.beginPath();c.ellipse(47,51,12,6,-.75,0,Math.PI*2);c.fillStyle='#fff6e4';c.fill()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,toneMapped:false}))
 sprite.name='Connect R6 · cheek heart';sprite.visible=false;sprite.renderOrder=10
 return sprite
}

export function makeStardust(people,actors,seventh=false){
 const lead=actors.find(a=>a.path.hero)
 const flights=actors.map(({path,color})=>{
  const tint=new T.Color(colors[color])
  const grains=Array.from({length:seventh?(path.hero?123:46):path.hero?60:28},(_,i)=>{
   const seed=path.id*61+i,r=j=>random(seed,j)
   return {phase:r(1),angle:r(2)*Math.PI*2,spread:.27+.73*r(3),key:r(4)>.81,
    size:.7+.65*r(5),tint:tint.clone().lerp(new T.Color(0xffce64),r(6)>.73?.86:0)}
  })
  return {path,grains}
 })
 const incoming=flights.find(f=>f.path.hero).grains
 const total=flights.reduce((n,f)=>n+f.grains.length,0)
 const geometry=new T.BufferGeometry()
 function attribute(name,stride){
  const a=new T.BufferAttribute(new Float32Array(total*stride),stride).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute(name,a)
  return a
 }
 const positions=attribute('position',3),tints=attribute('tint',3)
 const sizes=attribute('radius',1),glints=attribute('glint',2)
 const dust=new T.Points(geometry,seventh?travellingStars():starMaterial()),heart=heartSprite()
 dust.name='Connect R6 · flight dust';dust.frustumCulled=false;dust.visible=false
 // Portrait supersamples the city and reads its depth to blur distant trees.
 // Only the opaque portion of an arriving grain should carry near depth.
 dust.onBeforeRender=renderer=>{
  const target=renderer.getRenderTarget()
  if(dust.material.depthWrite&&target)dust.material.uniforms.height.value=target.height
 }
 people.add(dust,heart)
 const matrix=new T.Matrix4(),view=matrix.clone(),local=matrix.clone()
 const p=new T.Vector3(),anchor=p.clone(),buffer=new T.Vector2()
 let count=0
 function emit(grain,radius,opacity){
  if(opacity<.005)return
  const {tint,key}=grain
  p.applyMatrix4(local)
  positions.setXYZ(count,p.x,p.y,p.z)
  tints.setXYZ(count,tint.r,tint.g,tint.b)
  sizes.setX(count,radius);glints.setXY(count,opacity,key?1:0)
  count++
 }
 function chase(n,time,frame){
  const reveal=ease(n,893,903)
  if(!reveal)return
  // Project the live body and its beret to the plane of each grain.
  // Depth testing alone cannot screen a passing visitor in the foreground.
  const half=matrix.getMaxScaleOnAxis()*1.75
  for(const {path,grains} of flights){
   const t=flightTime(path,time,frame)
   const gain=reveal*ease(t,path.start,path.start+.13)*(1-ease(t,path.arrival-.71,path.arrival-.05))
   if(!gain)continue
   const span=path.hero?.36:.255
   for(const grain of grains){
    const {phase,angle,spread,key,size}=grain
    const u=(phase+t*.74/span)%1,delay=.021+span*u
    wakePoint(path,t,n,delay,p)
    p.applyMatrix4(view)
    if(p.z>=-.1)continue
    const a=angle+.9*u,r=(path.hero?1.6:1)*spread*(.22+1.48*u)
    p.x+=Math.cos(a)*r;p.y+=Math.sin(a)*r
    const k=anchor.z/p.z
    const distance=Math.hypot(p.x*k-anchor.x,(p.y*k-anchor.y-.16*half)*.84)/half
    const clear=ease(distance,1.06,1.43)
    const pulse=.5+.5*Math.cos(.39*n+angle)
    const fade=ease(u,0,.1)*(1-ease(u,.35,1))
    const radius=(seventh?1.55:1)*(path.hero?.37:.26)*size*(key?2.55:1)*(1-.52*u)*(.74+.26*pulse)
    emit(grain,radius,gain*clear*fade*(key?.81+.19*pulse:.41+.43*pulse))
   }
  }
 }
 function arrival(n,camera){
  // Before the body enters the frame it is still crossing the district.
  // Extrapolate from its first on-screen centre (N983) in the 16:9 gate.
  const projection=camera.projectionMatrix.elements
  if(n<983){
   const z=2.509 // N983 view depth, already on the portrait focal plane
   anchor.z=-z
   anchor.x=z*(.326+.005*(983-n)+projection[8])/projection[0]
   anchor.y=z*(1.19+.023*(983-n)+projection[9])/projection[5]
  }
  const height=-2*anchor.z/projection[5]
  const fade=seventh?1-ease(n,1067,1087):1-ease(n,989,1004)
  for(const grain of incoming){
   const {phase,angle,spread,key,size}=grain
   const u=(n-976)/28,a=angle+.56*u
   const motion=seventh?ease(n,990,1028):0
   const radius=.163+.095*spread+.027*Math.min(1,u)
   const r=radius+motion*(.043*Math.sin(angle*3+n*.091)+.107*phase-.047)
   p.copy(anchor)
   p.x+=height*r*Math.cos(a)
   p.y+=height*(r*Math.sin(a)+u*.071-.042-.046*(1-ease(n,976,988)))
   if(seventh){
    // Slow the grains into an orbit around the landing, leaving the
    // eyes and the approaching fingers clear. Settle into the hand.
    const cradle=ease(n,1034,1080)
    p.y-=height*(Math.max(0,u-1)*.019+cradle*.072)
    p.x+=height*(.035*motion*Math.sin(n*.07+8*phase)+cradle*.051)
   }
   const pulse=.5+.5*Math.cos(.34*n+angle+phase*8)
   const delay=phase*(key?5:10)
   const gain=ease(n,971+delay,975+delay)*fade
   emit(grain,-p.z*size*(key?.032:.014)*(.78+.22*pulse)*(seventh?1.1-.32*motion:1),gain*(key?.90+.10*pulse:.60+.36*pulse))
  }
 }
 function affection(n,point,camera){
  const u=(n-1087)/22,fade=1-ease(n,1100,1109)
  p.copy(point).applyMatrix4(camera.matrixWorldInverse)
  const height=-2*p.z/camera.projectionMatrix.elements[5]
  // Lift away from the descending stroke without crossing the eyes.
  p.x+=height*(.013+.116*u+.02*Math.sin(u*Math.PI))
  p.y+=height*(.028+.369*u)
  heart.position.copy(p.applyMatrix4(local))
  const grow=.41+.69*ease(n,1086,1091)-.1*ease(n,1091,1095)
  heart.scale.setScalar(height*.063*grow*(.68+.32*fade))
  heart.material.rotation=-.14+.21*u
  heart.material.opacity=fade*ease(n,1085,1088)
  heart.visible=true
 }
 function restore(){dust.visible=heart.visible=false}
 function apply(n,t,frame,camera,renderer,point){
  restore()
  if(n<886||n>=1109||(!seventh&&n>=1004&&n<1087))return
  camera.updateMatrixWorld(true)
  view.multiplyMatrices(camera.matrixWorldInverse,people.matrixWorld)
  local.copy(view).invert()
  if(n>=1087){
   if(point)affection(n,point,camera)
   return
  }
  lead.batch.body.getMatrixAt(lead.index,matrix)
  anchor.setFromMatrixPosition(matrix).applyMatrix4(view)
  count=0
  if(n<976)chase(n,t,frame)
  else arrival(n,camera)
  if(!count)return
  for(const a of [positions,tints,sizes,glints])a.needsUpdate=true
  geometry.setDrawRange(0,count)
  dust.material.depthWrite=n>=976
  dust.material.uniforms.cutoff.value=n>=976?.17:0
  dust.material.uniforms.height.value=renderer.getDrawingBufferSize(buffer).y
  dust.visible=true
 }
 function dispose(){
  restore();dust.removeFromParent();heart.removeFromParent()
  geometry.dispose();dust.material.dispose();heart.material.map.dispose();heart.material.dispose()
 }
 return {apply,restore,dispose}
}
