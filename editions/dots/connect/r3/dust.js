import * as T from 'three'
import {starMaterial} from '../star-quality.js'
import blossom from '../blossom.json' with {type:'json'}
import sites from '../revision/dust-sites.json' with {type:'json'}
import rise from './Rise.json' with {type:'json'}
import {northPoint} from './north.js'
import {ease} from '../routes.js'

const V=(...p)=>new T.Vector3(...p)
const cycle=Math.PI*2
const noise=(i,k)=>{const v=Math.sin(i*143.7+43.8*k+18)*34773.21;return v-Math.floor(v)}
const pulse=(u,w)=>Math.exp(-((u/w)**2))
// Author all the converging layers in one plane, perpendicular to the
// R1325–1369 camera. The last target is the hub on the LUUX sightline.
const end=rise.takes[0].keys.at(-1)
const hub=V(...end.lookAt),endEye=V(...end.eye)
const normal=endEye.clone().sub(hub).normalize()
const east=V(0,1,0).cross(normal).normalize()
const up=normal.clone().cross(east)
const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(east,up,normal))
const diameter=89,side=360
const home=northPoint(V(-72.24,15.49,-164.01))
// R2 used a small lens change in the afterglow. Here the camera stays
// locked and the artwork itself expands to the exact LED angle at R1370
// (6.32 m at 12 m, 39.5° vertical FOV, as in finale.js).
const match=6.32*endEye.distanceTo(hub)*Math.tan(end.fov*Math.PI/360)/
 (12*diameter*Math.tan(39.5*Math.PI/360))
const magnification=t=>1+(match-1)*ease(t,6,6+19/30)
const toWorld=([x,y])=>hub.clone().addScaledVector(east,(x-358)*diameter/side).addScaledVector(up,(358-y)*diameter/side)
// The last trace of colour under the white vector matches the original fade.
const tones=[0x57faff,0xffb04c,0xff75ac,0x679dff,0xa38bff,0xffe195].map(c=>new T.Color(c))

const palette=[0xf0f7ff,0xffc160,0x6cb6ff,0xfff7e3,0xaddbff].map(c=>new T.Color(c))
const tintFor=id=>palette[Math.floor(noise(id,77)*palette.length)]

// Only rest poses need the north correction for sorting. At render time
// north.apply has already positioned the four living instances.
// Auxiliary sparks never enter the actor array or the USD light samples.
function build(batches){
 const nodes=[]
 for(const b of batches)b.motion.forEach(({id},index)=>{
  const init=V().fromArray(b.rest,index*16+12)
  if(id>=1020&&id<=1023)northPoint(init)
  const h=init.distanceTo(home)
  const time=id>=1020?.015+.095*(id-1020):.64+Math.min(1.1,h/310)+.24*noise(id,1)
  const start=2.85+.39*noise(id,3)
  const finish=4.12+.48*noise(id,2)
  const seed=noise(id,5)
  nodes.push({b,id,index,init,time,start,finish,seed,phase:id,source:V(),pos:V(),
   rise:id>=1010&&id<1020?9:11+17*seed,lift:id>=1020?1.05:2.25,
   color:tintFor(id),tint:new T.Color(),glint:noise(id,83)})
 })
 if(nodes.length!==208||new Set(nodes.map(n=>n.id)).size!==208)throw Error('Unexpected constellation cast')
 const slots=blossom.seeds.map(toWorld)
 if(slots.length!==nodes.length)throw Error('Each Dot requires one Blossom sample')
 // Minimise crossing by swapping assignments that shorten the combined flight.
 const cost=(i,j)=>nodes[i].init.distanceToSquared(slots[j])
 for(let step=0;step<12;step++){
  let swaps=0
  for(let i=0;i<nodes.length;i++)for(let j=0;j<i;j++){
   if(cost(i,j)+cost(j,i)<cost(i,i)+cost(j,j)){
    const s=slots[i];slots[i]=slots[j];slots[j]=s;swaps++
   }
  }
  if(!swaps)break
 }
 nodes.forEach((a,i)=>a.goal=slots[i])
 return nodes
}

// Baked downward hits on the event GLBs, sampled inside perimeter.json.
// Each entry is [world X, top surface Y, world Z, ground=0 / roof=1 / water=2].
// Attach each to one of its nearest four Dots to keep districts flowing together.
function makeSites(nodes){
 return sites.map(([x,y,z,kind],i)=>{
  const source=V(x,y+(kind===2?.24:.48)+.62*noise(i,51),z)
  const near=[]
  for(const n of nodes){
   const d=n.init.distanceToSquared(source)
   if(near.length===4&&near[3].d<=d)continue
   let k=near.length
   while(k>0&&near[k-1].d>d)k--
   near.splice(k,0,{d,n});if(near.length>4)near.pop()
  }
  const parent=near[Math.floor(noise(i,53)*4)].n
  const angle=noise(i,55)*cycle,r=2.1*Math.sqrt(noise(i,56))
  const goal=parent.goal.clone().addScaledVector(east,r*Math.cos(angle)).addScaledVector(up,r*Math.sin(angle))
  // A few distant reflections precede the main wave as the camera leaves the plaza.
  const early=kind===2||noise(i,66)<.055
  const time=early?.77+.57*noise(i,50):.73+.78*Math.min(1,source.distanceTo(home)/340)+.46*noise(i,50)
  return {source,goal,time,lift:0,start:parent.start+.22*noise(i,60),finish:parent.finish+.15*noise(i,61),
   seed:noise(i,57),phase:noise(i,59)*cycle,rate:4+5*noise(i,62),tint:kind===2?palette[2]:tintFor(i+5000),
   radius:1.17+2.65*noise(i,58)**2.3,power:.78+.92*noise(i,63),rise:(kind===1?5:9)+14*noise(i,64)}
 })
}

function lights(count){
 const geo=new T.BufferGeometry()
 const add=(name,size)=>{
  const a=new T.BufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a);return a
 }
 const pos=add('position',3),flux=add('flux',3),scale=add('size',2)
 const mat=new T.ShaderMaterial({
  uniforms:{height:{value:1080}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 flux;attribute vec2 size;uniform float height;
   varying vec3 rgb;varying float spike;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(height*projectionMatrix[1][1]*size.x/max(.1,-p.z),1.,256.);
    rgb=flux;spike=size.y;
   }`,
  fragmentShader:`
   varying vec3 rgb;varying float spike;
   void main(){
    vec2 q=abs(gl_PointCoord-.5)*2.;
    float d=dot(q,q);
    float glow=1.4*exp(-d*112.)+.36*exp(-d*21.)+.081*exp(-d*3.9);
    float rays=exp(-min(q.x,q.y)*47.)*pow(max(0.,1.-length(q)),3.);
    #ifdef LUUX_STAR
     float z=d/(starTune.w*starTune.w);
     glow=starTune.x*1.4*exp(-d*112.)+starTune.y*(.36*exp(-z*21.)+.081*exp(-z*3.9));
     rays*=starTune.z;
    #endif
    gl_FragColor=vec4(rgb*(glow+spike*rays),1.);
   }`
 })
 const mesh=new T.Points(geo,starMaterial(mat))
 mesh.frustumCulled=false;mesh.renderOrder=324
 let i=0
 function put(point,c,radius,intensity,spike=0){
  if(intensity<=.004)return
  pos.setXYZ(i,point.x,point.y,point.z);flux.setXYZ(i,c.r*intensity,c.g*intensity,c.b*intensity)
  scale.setXY(i,radius,spike);i++
 }
 function commit(height){
  mat.uniforms.height.value=height;geo.setDrawRange(0,i);i=0
  for(const a of Object.values(geo.attributes))a.needsUpdate=true
 }
 return {mesh,put,commit}
}

// Retain the exact boundaries, counterforms and winding of the supplied vector.
// A luminous field of fine grains resolves into a clean white face.
function symbol(){
 const surface=document.createElement('canvas')
 surface.width=surface.height=2048
 const c=surface.getContext('2d')
 c.scale(2048/side,2048/side);c.translate(-178,-178)
 c.fillStyle='#fff';c.fill(new Path2D(blossom.path))
 const tex=new T.CanvasTexture(surface)
 const uniforms={image:{value:tex},time:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   uniform sampler2D image;uniform float time;varying vec2 v;
   float hash(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   void main(){
    float d=length(v-.5);
    float progress=smoothstep(4.51,5.26,time);
    float mask=texture2D(image,v).a;
    float a=hash(floor(v*410.));
    float flow=smoothstep(.0,.23,time-4.12-.65*d-.26*a);
    float sparkle=.48+.52*sin(a*23.+time*6.);
    float glitter=flow*step(.64,a)*sparkle;
    float energy=exp(-pow(abs(time-5.04)*4.2,2.));
    float rim=textureLod(image,v,5.).a*.35+textureLod(image,v,6.5).a*.65;
    vec3 rgb=mix(vec3(.57,.89,1.),vec3(1.),progress);
    float alpha=mask*min(1.,glitter*(1.-progress)+progress*(1.+energy*.65));
    float aura=rim*(1.-mask)*progress*(.23+.52*energy);
    gl_FragColor=vec4(mix(vec3(.35,.73,1.),rgb,mask),alpha+aura);
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(new T.PlaneGeometry(diameter,diameter),mat)
 mesh.quaternion.copy(orientation);mesh.position.copy(hub);mesh.renderOrder=325
 return {mesh,apply(t,scale){mesh.visible=t>4;mesh.scale.setScalar(scale);uniforms.time.value=t}}
}

function twilight(){
 const mat=new T.ShaderMaterial({
  uniforms:{fade:{value:0},night:{value:0}},depthTest:false,depthWrite:false,transparent:true,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 v;uniform float fade,night;
   void main(){
    float d=length((v-.5)*vec2(1.5,1.));
    gl_FragColor=vec4(.009,.027,.086,mix(fade*(.61+.19*smoothstep(0.,.9,d)),1.,night));
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);mesh.frustumCulled=false;mesh.renderOrder=322
 return {mesh,apply(t){mat.uniforms.night.value=ease(t,6.02,6.57);mat.uniforms.fade.value=.42*ease(t,1.05,2.64)+.58*ease(t,3.18,5.1)}}
}

// Closed form in authored seconds. The ascent leads the horizontal turn so
// that lights leave the street before sweeping over the surrounding roofs.
function flight(n,t,out){
 const u=ease(t,n.start,n.finish),wind=Math.sin(u*Math.PI)
 out.copy(n.source)
 out.y+=ease(t,n.time,n.time+.6)*n.lift
 out.y+=ease(t,n.time,n.start+.65)*n.rise
 out.lerp(n.goal,u)
 const dx=n.goal.x-n.source.x,dz=n.goal.z-n.source.z
 out.x+=wind*(.24*dz+9*Math.sin(t*2+n.phase))
 out.x+=wind*wind*(n.seed-.5)*76
 out.z+=wind*(-.24*dx+8*Math.cos(t*2+n.phase))
 out.y+=wind*(32+23*n.seed)
 return out
}

export function makeDust(people,batches,prepare){
 const nodes=build(batches),city=makeSites(nodes)
 const turn=prepare?.(nodes,city,{hub,east,up,normal})
 const group=new T.Group()
 group.name='Connect · Constellation';group.visible=false
 const light=lights(nodes.length*31+420+161),field=lights(turn?city.length*5+3:city.length)
 field.mesh.name='Connect · District dust'
 const mark=symbol(),veil=twilight()
 group.add(veil.mesh,mark.mesh,light.mesh,field.mesh);people.add(group)
 const size=new T.Vector2(),tmp=V(),m=new T.Matrix4()
 const white=new T.Color(0xfffaff),ice=new T.Color(0x93daff),amber=new T.Color(0xffd88a)
 const samples=nodes.map(()=>Array(7).fill(0))
 group.userData.lights=samples
 const dust=Array.from({length:420},(_,i)=>({
  p:hub.clone().addScaledVector(east,330*(noise(i,45)-.5)).addScaledVector(up,215*(noise(i,46)-.5)).addScaledVector(normal,35*noise(i,47)-17),
  r:.29+2.4*noise(i,48)**4,phase:cycle*noise(i,41),c:noise(i,49)>.34?ice:amber
 }))

 // A short spray from the same point on the hand as the landmark shot.
 const spray=Array.from({length:160},(_,i)=>{
  const a=cycle*noise(i,21),dy=1.7*noise(i,22)-.55,r=Math.sqrt(Math.max(0,1-dy*dy))
  return {dir:V(-r*Math.cos(a),dy,-r*Math.sin(a)).multiplyScalar(1+6*noise(i,23)),
   time:.21*noise(i,24),radius:.04+.14*noise(i,25)**2,tint:tintFor(i)}
 })
 const settle=new T.Color()
 function apply(t,renderer,frame){
  group.renderOrder=t>6.01?2000:0
  const scale=magnification(t)
  group.visible=true;mark.apply(turn?turn.apply(frame,t):t,scale);veil.apply(t)
  const exposure=ease(t,0,.24)*(1-ease(t,6.02,6.59))
  const quiet=ease(t,4.68,5.48),lively=1-ease(t,4.07,5.32)
  const ascent=ease(t,1.28,3.1)
  // R1194 is the first frame of the spark, even when seeking directly to it.
  if(t<.42)light.put(home,amber,.61,.94*(1-ease(t,.02,.42)),.82)
  if(t<1.5)for(const d of spray){
   const age=t-d.time,k=ease(age,0,1.3)
   tmp.copy(home).addScaledVector(d.dir,1-(1-k)**2)
   tmp.y+=k*2.7
   light.put(tmp,d.tint,d.radius*(1+k),ease(age,0,.15)*(1-ease(age,.5,1.25)))
  }
  for(const [index,n] of nodes.entries()){
   n.b.body.getMatrixAt(n.index,m)
   n.source.setFromMatrixPosition(m)
   flight(n,t,n.pos)
   if(scale!==1)n.pos.sub(hub).multiplyScalar(scale).add(hub)
   const age=t-n.time,travel=ease(t,n.start,n.finish)
   const power=ease(age,-.03,.14)*exposure
   const flash=pulse(age-.12,.095),capture=pulse(t-n.finish,.138)
   const glow=.78+.22*Math.sin(t*5+n.id)
   settle.copy(tones[n.id%6]).lerp(white,.98)
   n.tint.copy(n.color).lerp(white,.06+.8*travel).lerp(settle,quiet)
   const r=(.18+.93*ease(t,.35,2.3)+.36*ascent)*(1-.63*quiet)*(.86+.21*n.seed)
   const grain=turn?turn.weight(n.glint):1
   const width=r*(1+flash*.86+.48*capture)*(1-lively*ascent*(.38-.49*n.glint))*grain
   light.put(n.pos,n.tint,width*3.2,power*(1.4+.52*glow+flash+capture)*(.4+.6*grain),.77+lively*ascent*(n.glint-.5))
   const rec=samples[index]
   n.pos.toArray(rec);n.tint.toArray(rec,3);rec[6]=width*power*.30
   // Broken sparks, sampled 3–6 source frames back at most.
   if(power>.001&&ascent>0){
    for(let j=0;j<30;j++){
     const a=t*(1+n.seed)+j*2.399+n.id
     const k=(j+1)/30
     const scatter=(1.4+4.2*n.seed)*(1-.58*travel)*Math.sqrt(k)
     flight(n,t-k*(.1+.1*n.seed),tmp)
     tmp.x+=Math.sin(a)*scatter*ascent
     tmp.y+=Math.cos(a)*scatter*ascent
     tmp.z+=Math.sin(j+2*n.id)*scatter*ascent
     light.put(tmp,j%4===0?amber:n.tint,(.14+n.seed*.37)*(1+travel),power*ascent*(.46+.42*glow)*(1-.87*quiet))
    }
   }
  }
  if(t<5.26)for(const d of city){
   const age=t-d.time
   if(age<=0)continue
   flight(d,t,tmp)
   const u=ease(t,d.start,d.finish),s=Math.sin(d.phase+t*d.rate)
   const glint=((s+1)*.5)**5
   const envelope=ease(age,0,.18)*(1-ease(t,Math.max(d.finish,4.58),5.26))
   const twinkle=.63+.16*s+.74*glint+.52*pulse(age-.16,.13)
   const radius=d.radius*(.21+.79*ease(t,.77,2.3))*(1-.73*u)
   field.put(tmp,d.tint,radius*(1+.26*glint),envelope*d.power*twinkle*(1-.33*u),(.21+glint)*.96)
  }
  for(const d of dust){
   tmp.copy(d.p);tmp.y+=9*(t-4.1)
   light.put(tmp,d.c,d.r,exposure*ease(t,3.42,4.98)*(.65+.51*Math.sin(d.phase+4*t)),.31)
  }
  const height=renderer.getDrawingBufferSize(size).y
  turn?.scatter(field)
  field.commit(height);light.commit(height)
 }
 return {apply,restore(){group.visible=false},dispose(){
  group.removeFromParent()
  for(const o of group.children){o.material.uniforms?.image?.value.dispose();o.geometry.dispose();o.material.dispose()}
 }}
}
