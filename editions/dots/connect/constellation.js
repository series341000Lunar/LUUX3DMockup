import * as T from 'three'
import blossom from './blossom.json' with {type:'json'}
import {ease} from './routes.js'

const V=(...p)=>new T.Vector3(...p)
const cycle=Math.PI*2
const noise=(i,k)=>{const v=Math.sin(i*143.7+43.8*k+18)*34773.21;return v-Math.floor(v)}
const pulse=(u,w)=>Math.exp(-((u/w)**2))
const hub=V(-36,143,-36),endEye=V(-44,358,-113)
const normal=endEye.clone().sub(hub).normalize()
const east=V(0,1,0).cross(normal).normalize()
const up=normal.clone().cross(east)
const orientation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(east,up,normal))
const diameter=89,side=360
const home=V(-72.24,15.49,-164.01)
const toWorld=([x,y])=>hub.clone().addScaledVector(east,(x-358)*diameter/side).addScaledVector(up,(358-y)*diameter/side)
const tones=[0x57faff,0xffb04c,0xff75ac,0x679dff,0xa38bff,0xffe195].map(c=>new T.Color(c))

// Create a minimal connected network and a sparse second layer of triangles.
// No temporal simulation: the same frame can be sampled in either direction.
function build(batches){
 const nodes=[]
 for(const b of batches)b.motion.forEach(({id},index)=>{
  const init=V().fromArray(b.rest,index*16+12)
  const h=init.distanceTo(home)
  const time=id===1020?.01:id>=1020?.12+.085*(id-1021):.33+Math.min(2.31,h/149)+.12*noise(id,1)
  const start=Math.max(time+.4,2.29+.73*noise(id,3)+.18*Math.min(h/270,1))
  const finish=3.95+.81*noise(id,2)
  nodes.push({b,id,index,init,h,time,start,finish,seed:noise(id,5),source:V(),lift:V(),pos:V(),color:tones[id%6].clone(),tint:new T.Color()})
 })
 if(nodes.length!==208||new Set(nodes.map(n=>n.id)).size!==208)throw Error('Unexpected constellation cast')
 const edges=[],used=new Set([nodes.find(n=>n.id===1020)]),seen=new Set()
 const add=(a,b)=>{
  const key=Math.min(a.id,b.id)*2048+Math.max(a.id,b.id)
  if(seen.has(key))return
  seen.add(key)
  if(a.time>b.time)[a,b]=[b,a]
  const l=a.init.distanceTo(b.init)
  edges.push({a,b,height:.35+.26*l,start:a.time+(l>13?.52:0),span:Math.max(.24,b.time-a.time+.13),l})
 }
 const frontier=nodes.map(b=>({b,w:Infinity,a:null}))
 let last=[...used][0]
 while(used.size<nodes.length){
  let best=null
  for(const f of frontier){
   if(used.has(f.b))continue
   const d=f.b.init.distanceToSquared(last.init)
   if(d<f.w){f.w=d;f.a=last}
   if(!best||f.w<best.w)best=f
  }
  add(best.a,best.b);last=best.b;used.add(last)
 }
 for(const a of nodes){
  const peers=nodes.filter(b=>b!==a).sort((x,y)=>a.init.distanceToSquared(x.init)-a.init.distanceToSquared(y.init))
  for(const b of peers.slice(0,3))add(a,b)
  const far=peers.filter(b=>a.init.distanceTo(b.init)>32&&a.init.distanceTo(b.init)<118)
  if(far.length&&noise(a.id,11)<.69)add(a,far[Math.floor(noise(a.id,29)*far.length)])
 }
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
 return {nodes,edges}
}

// Tapered, depth-tested strips for the routes between buildings and the ascent.
function ribbons(capacity){
 const steps=18,n=capacity*(steps+1)*2
 const geo=new T.BufferGeometry(),indices=[]
 const attr=(name,k)=>{
  const a=new T.BufferAttribute(new Float32Array(n*k),k).setUsage(T.DynamicDrawUsage)
  geo.setAttribute(name,a);return a
 }
 const position=attr('position',3),slope=attr('slope',3),power=attr('power',3),width=attr('width',1)
 for(let i=0;i<capacity;i++)for(let j=0;j<steps;j++){
  const v=(i*(steps+1)+j)*2
  indices.push(v,v+1,v+2,v+1,v+3,v+2)
 }
 geo.setIndex(indices)
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec3 slope,power;attribute float width;
   varying vec3 tint;varying float offset;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 d=mat3(modelViewMatrix)*slope;
    vec2 dir=p.xy*d.z-d.xy*p.z;
    p.xy+=vec2(-dir.y,dir.x)*width/max(.0001,length(dir));
    gl_Position=projectionMatrix*p;
    tint=power;offset=sign(width);
   }`,
  fragmentShader:`
   varying vec3 tint;varying float offset;
   void main(){
    float x=offset*offset;
    gl_FragColor=vec4(tint,.84*exp(-130.*x)+.19*exp(-5.*x));
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;mesh.renderOrder=323
 const p=V(),q=V(),d=V()
 let count=0
 function draw(sample,rgb,r,strength,tail){
  if(strength<.003)return
  let v=count*(steps+1)*2
  sample(0,p)
  for(let j=0;j<=steps;j++){
   const x=j/steps
   sample((j+1)/steps,q);d.subVectors(q,p)
   const intensity=strength*(tail?(1-x)**1.5:.66+.55*x**5)
   for(const side of [-1,1]){
    position.setXYZ(v,p.x,p.y,p.z);slope.setXYZ(v,d.x,d.y,d.z)
    power.setXYZ(v,rgb.r*intensity,rgb.g*intensity,rgb.b*intensity)
    width.setX(v,r*side*(tail?1-.67*x:1));v++
   }
   p.copy(q)
  }
  count++
 }
 function commit(){
  geo.setDrawRange(0,count*steps*6)
  for(const a of Object.values(geo.attributes))a.needsUpdate=true
  count=0
 }
 return {mesh,draw,commit}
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
    gl_FragColor=vec4(rgb*(glow+spike*rays),1.);
   }`
 })
 const mesh=new T.Points(geo,mat)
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
    float progress=smoothstep(4.03,5.26,time);
    float mask=texture2D(image,v).a;
    float a=hash(floor(v*410.));
    float flow=smoothstep(.0,.23,time-3.99-.65*d-.26*a);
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
 return {mesh,apply(t){mesh.visible=t>4;uniforms.time.value=t}}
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

export function makeConstellation(people,batches){
 const {nodes,edges}=build(batches)
 const group=new T.Group()
 group.name='Connect · Constellation';group.visible=false
 const paths=ribbons(edges.length+nodes.length)
 const light=lights(nodes.length*34+edges.length+500)
 const mark=symbol(),veil=twilight()
 group.add(veil.mesh,mark.mesh,light.mesh,paths.mesh);people.add(group)
 const size=new T.Vector2(),tmp=V(),m=new T.Matrix4()
 const white=new T.Color(0xfffaff),ice=new T.Color(0x93daff),amber=new T.Color(0xffd88a)
 const samples=nodes.map(()=>Array(7).fill(0))
 group.userData.lights=samples
 const dust=Array.from({length:420},(_,i)=>({
  p:hub.clone().addScaledVector(east,330*(noise(i,45)-.5)).addScaledVector(up,215*(noise(i,46)-.5)).addScaledVector(normal,35*noise(i,47)-17),
  r:.29+2.4*noise(i,48)**4,phase:cycle*noise(i,41),c:noise(i,49)>.34?ice:amber
 }))
 function compute(n,t,out){
  const rise=ease(t,n.time,n.start+.65)
  const u=ease(t,n.start,n.finish)
  const wind=Math.sin(u*Math.PI)
  out.copy(n.source)
  out.y+=ease(t,n.time,n.time+.6)*(n.id>=1020?1.05:2.25)
  out.y+=rise*(n.id>=1010&&n.id<1020?9:11+17*n.seed)
  out.lerp(n.goal,u)
  const dx=n.goal.x-n.source.x,dz=n.goal.z-n.source.z
  out.x+=wind*(.24*dz+9*Math.sin(t*2+n.id))
  out.x+=wind*wind*(n.seed-.5)*76
  out.z+=wind*(-.24*dx+8*Math.cos(t*2+n.id))
  out.y+=wind*(32+23*n.seed)
  return out
 }
 function apply(t,renderer){
  group.renderOrder=t>6.01?2000:0
  group.visible=true;mark.apply(t);veil.apply(t)
  const ascent=ease(t,1.28,3.1)
  const exposure=ease(t,0,.24)*(1-ease(t,6.02,6.59))
  const quiet=ease(t,4.68,5.48)
  for(const [index,n] of nodes.entries()){
   n.b.body.getMatrixAt(n.index,m)
   n.source.setFromMatrixPosition(m)
   compute(n,t,n.pos)
   n.lift.copy(n.pos)
   const age=t-n.time,travel=ease(t,n.start,n.finish)
   const onset=ease(age,-.03,.14)
   const power=onset*exposure
   const flash=pulse(age-.12,.095),capture=pulse(t-n.finish,.138)
   const glow=.78+.22*Math.sin(t*5+n.id)
   n.tint.copy(n.color).lerp(white,.14+.84*travel)
   const r=(.18+.93*ease(t,.35,2.3)+.36*ascent)*(1-.63*quiet)*(.86+.21*n.seed)
   const width=r*(1+flash*.86+.48*capture)
   light.put(n.pos,n.tint,width*3.2,power*(1.4+.52*glow+flash+capture),.77)
   const rec=samples[index]
   n.pos.toArray(rec);n.tint.toArray(rec,3);rec[6]=width*power*.30
   if(t>n.start&&t<n.finish+.5){
    const wake=ease(t,n.start,n.start+.22)*(1-ease(t,n.finish,n.finish+.5))
    paths.draw((x,p)=>compute(n,t-x*.5,p),n.color,.89+.68*n.seed,.84*wake,true)
   }
   if(power>.001){
    for(let j=0;j<30;j++){
     const a=t*(1+n.seed)+j*2.399+n.id
     const k=(j+1)/30
     const scatter=(1.4+4.2*n.seed)*(1-.58*travel)*Math.sqrt(k)
     compute(n,t-k*.37,tmp)
     tmp.x+=Math.sin(a)*scatter*ascent
     tmp.y+=Math.cos(a)*scatter*ascent
     tmp.z+=Math.sin(j+2*n.id)*scatter*ascent
     light.put(tmp,j%4===0?amber:n.tint,(.14+n.seed*.37)*(1+travel),power*ascent*(.46+.42*glow)*(1-.87*quiet))
    }
   }
  }
  for(const {a,b,height,start,span,l} of edges){
   const u=Math.min(1,Math.max(0,(t-start)/span))
   const alpha=exposure*ease(u,0,.14)*(1-ease(t,2.67+.37*a.seed,3.71+.37*b.seed))
   if(alpha<=.001)continue
   const at=(x,p)=>{
    const f=x*u
    p.lerpVectors(a.lift,b.lift,f)
    p.y+=height*4*f*(1-f)
    return p
   }
   paths.draw(at,a.tint,(.085+.84*ease(t,.18,2.32))*(l<4?.62:1),alpha*(l<4?.74:1.18),false)
   if(u<1)light.put(at(1,tmp),white,.12+1.72*ease(t,.27,2),alpha*1.4,.66)
  }
  for(const d of dust){
   tmp.copy(d.p);tmp.y+=9*(t-4.1)
   light.put(tmp,d.c,d.r,exposure*ease(t,3.42,4.98)*(.65+.51*Math.sin(d.phase+4*t)),.31)
  }
  paths.commit();light.commit(renderer.getDrawingBufferSize(size).y)
 }
 return {apply,restore(){group.visible=false},dispose(){
  group.removeFromParent()
  for(const o of group.children){o.material.uniforms?.image?.value.dispose();o.geometry.dispose();o.material.dispose()}
 }}
}
