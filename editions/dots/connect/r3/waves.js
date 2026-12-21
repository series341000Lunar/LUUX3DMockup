import * as T from 'three'
import {ease} from '../routes.js'

// Three LED surfaces and one wave front. A fixed emitter on the Ilmin
// facade launches both pulses. The eye can move freely during the second.
const v=(...xyz)=>new T.Vector3(...xyz)
const gates=[
 ['Ilmin',v(-22.48,31.89,-42.91),16,59,10],
 ['Donga',v(-13.7,54,-10.52),27,67,33],
 ['Koreana',v(-101.29,64.8,106.39),42,78,29]
]
// Radii are metres on the Ilmin plane. Ease out of the gap in depth
// before the second crest crosses the narrow visible edge of K-Vision.
function ledRadius(age,second){
 const u=Math.max(0,age)
 if(!second)return u*(.5+u*(.09+.00066*u))
 if(u<=8)return u*(.65+u*(.09+.016*u))
 if(u>=15)return 90+2.3*(u-15)
 const t=(u-8)/7
 return T.MathUtils.lerp(19.152,90,ease(t,0,1))+7*t*(1-t)*((1-t)*5.162-t*2.3)
}
const sheetVertex=`
 varying vec3 world;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  world=w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
 }`
const sheetFragment=`
 varying vec3 world;
 uniform float frame,slot,span;
 uniform vec3 origin;
 uniform vec2 beats;
 uniform vec3 emitter;
 uniform float sharedRadius;
 float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
  v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);
 }
 float field(vec2 p,float k){
  vec2 g=p*k,i=floor(g),u=fract(g)-.5;
  float n=hash(i);
  float r=length(u+.7*(vec2(n,hash(i+8.3))-.5));
  float size=max(.05,fwidth(g.x)*.65);
  return exp(-r*r/(size*size))*pow(hash(i+13.4),4.)*min(1.,.11/size)*(.63+.37*sin(frame*.14+43.*n));
 }
 vec3 beat(float t,float r,vec2 p){
  float energy=exp(-abs(t-1.8)*.136)*smoothstep(-1.9,1.4,t);
  float u=max(t,0.)*.087;
  float f=abs(r-u);
  float glow=exp(-f*10.)+.85*exp(-f*39.);
  float filament=exp(-abs(r-u*.88+.016*sin(24.*p.x-frame*.38))*100.);
  vec2 d=abs(p);
  float star=exp(-r*12.)+exp(-min(d.x,d.y)*220.-r*4.);
  return energy*(vec3(.12,.47,1.)*(glow+.35*filament)+vec3(3.,1.94,.87)*star*2.);
 }
 void main(){
  vec3 q=(world-origin)/span;
  vec2 p=vec2(slot<.5?q.z-q.x:slot<1.5?q.z+.36*q.x:q.x,q.y);
  float r=length(q);
  float wind=.035*frame+slot*1.65;
  float b=p.y-.21*sin(2.86*p.x+wind)-.14*p.x;
  vec3 sky=vec3(.0006,.0028,.011)+vec3(.005,.057,.167)*exp(-abs(b)*4.);
  sky+=vec3(.078,.14,.21)*(field(p,15.)+.68*field(p,32.));
  for(int i=0;i<5;i++){
   float fi=float(i);
   float g=b+.073*sin(3.71*p.x+.61*wind+fi*.26)+fi*.013;
   sky+=vec3(.023,.076,.143)*exp(-abs(g)*165.);
  }
  vec3 c;
  if(sharedRadius<0.){
   c=sky+beat(frame-beats.x,r,p)+beat(frame-beats.y,r,p);
  }else{
   // Intersect every sightline with the same plane through Ilmin. This
   // keeps the circle unbroken across the returns and the gaps in depth.
   vec3 eye=(viewMatrix*vec4(world,1.)).xyz;
   vec2 xy=eye.xy*(emitter.z/eye.z)-emitter.xy;
   float radius=length(xy);
   float d=radius-sharedRadius;
   float width=.72+.056*sharedRadius;
   float crest=exp(-abs(d)/width)+.85*exp(-abs(d)*4./width);
   float echo=exp(-abs(d/width+1.7+.2*sin(.76*xy.x-.38*frame))*4.);
   float flash=exp(-radius*1.2)+exp(-min(abs(xy.x),abs(xy.y))*22.-radius*.4);
   float age=frame-(frame<55.?16.:59.);
   c=sky+smoothstep(-1.9,1.4,age)*(
     vec3(.12,.47,1.)*(crest+.35*echo)*(.58+.42*exp(-.049*age))+
     vec3(6.,3.88,1.74)*flash*exp(-abs(age-1.8)*.136));
  }
  float settle=smoothstep(87.,118.,frame);
  vec3 rest=slot<.5?vec3(.0004,.0008,.003):vec3(.0009,.0029,.008);
  gl_FragColor=vec4(mix(c,rest,settle),1.);
  #include <colorspace_fragment>
 }`

function wavefront(times){
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  uniforms:{...times,age:{value:0},fade:{value:0}},
  vertexShader:`
   varying vec2 xy;
   void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
   varying vec2 xy;
   uniform float age,fade,frame;
   float band(float d,float w){return exp(-abs(d)/max(w,.6*fwidth(d)))*min(1.,w/max(.00001,.49*fwidth(d)));}
   void main(){
    float a=atan(xy.y,xy.x);
    float r=length(xy);
    float d=r-1.+.012*sin(4.*a+.084*frame)+.009*cos(a*7.-age*.14);
    float k=max(.8,age*.085);
    float crest=band(d,.006/k);
    float veil=.235*band(d,.042/k)+.073*band(d,.16/k);
    float trail=0.;
    for(int j=0;j<5;j++){
     float i=float(j);
     float err=.029*sin(a*4.+.05*frame+i*.649);
     trail+=band(d+.032+i*.027+err,.0037/k)*(.43-.056*i);
    }
    float lobe=pow(.5+.5*cos(3.*a-.15*age),3.);
    float beam=pow(max(cos(a-.12),0.),9.);
    float grain=.74+.18*sin(a*23.+age*.02)+.08*sin(57.*a+cos(a*38.));
    float glitter=pow(.5+.5*sin(257.*a+9.*sin(a*31.)+.085*frame),16.)*band(d+.064+.043*sin(79.*a),.011);
    vec3 c=vec3(1.,.90,.75)*crest+vec3(.21,.66,1.)*(veil+trail)+vec3(1.,.8,.46)*glitter;
    gl_FragColor=vec4(c,fade*(.51+.29*lobe+.27*beam)*grain);
    #include <colorspace_fragment>
   }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(new T.PlaneGeometry(3.2,3.2),mat)
 mesh.name='Connect R3 · echo';mesh.frustumCulled=false;mesh.renderOrder=5
 return mesh
}
function glint(){
 const size=192,c=document.createElement('canvas')
 c.width=c.height=size
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(96,96,0,96,96,96)
 for(const [k,v] of [[0,'#fff'],[.08,'#fffbdc'],[.19,'#ffeab2af'],[.34,'#a8e2ff69'],[1,'#4695ff00']])g.addColorStop(k,v)
 ctx.fillStyle=g;ctx.fillRect(0,0,size,size)
 ctx.translate(96,96);ctx.beginPath();ctx.moveTo(0,-94)
 for(let i=0;i<4;i++){ctx.quadraticCurveTo(2.4,-2.4,94,0);ctx.rotate(Math.PI/2)}
 ctx.fillStyle='#fff';ctx.fill()
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
export function makeWaves(people,screens){
 const times={frame:{value:0},emitter:{value:v()},sharedRadius:{value:-1}}
 const group=new T.Group(),front=wavefront(times),map=glint()
 group.name='Connect R3 · crossing';group.visible=false;group.add(front);people.add(group)
 const faces=gates.map(([id,point,first,second,width],slot)=>{
  const material=new T.ShaderMaterial({
   side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1.2,polygonOffsetUnits:-3,
   uniforms:{...times,slot:{value:slot},origin:{value:point},beats:{value:new T.Vector2(first,second)},span:{value:width}},
   vertexShader:sheetVertex,fragmentShader:sheetFragment
  })
  const star=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}))
  star.position.copy(point);star.renderOrder=6;group.add(star)
  return {screen:screens[id],material,star,first,second}
 })
 const a=v(),b=v(),z=v()
 function apply(frame,camera,screensOnly=false,sixth=false){
  group.visible=true;times.frame.value=frame
  camera.updateMatrixWorld(true)
  // The opening uses the retimed master clock. Accelerate across the
  // intersection as K-Vision approaches the edge of the camera frustum.
  const second=frame>=55,age=frame-(second?59:16)
  times.emitter.value.copy(gates[0][1]).applyMatrix4(camera.matrixWorldInverse)
  times.sharedRadius.value=sixth?ledRadius(age,second):-1
  for(const face of faces){
   const {screen,material,star,first,second}=face
   if(screen.mesh.material!==material)face.previous=screen.mesh.material
   screen.mesh.material=material
   const age=frame-(frame<55?first:second)
   const power=ease(age,-2,1.2)*(1-ease(age,1,12))
   star.visible=!screensOnly&&power>0
   star.material.opacity=power
   star.scale.setScalar((screen===screens.Koreana?26:screen===screens.Donga?15:13)*(.36+.64*power))
  }
  front.visible=!screensOnly&&age>0&&age<36
  if(!front.visible)return
  // Angular distances from three measured points make the ring hit the
  // facades at the intended time even as the observer turns to the right.
  a.copy(gates[0][1]).project(camera)
  const sx=camera.projectionMatrix.elements[0],sy=camera.projectionMatrix.elements[5]
  const span=i=>{
   b.copy(gates[i][1]).project(camera)
   return Math.hypot((a.x-b.x)/sx,(a.y-b.y)/sy/.74)
  }
  const stop=second?8:11,far=second?19:26
  const one=span(1),two=span(2)
  const exponent=T.MathUtils.clamp(Math.log(two/one)/Math.log(far/stop),1.1,2.65)
  const angle=one*Math.pow(age/stop,exponent)
  const depth=Math.max(21,-z.copy(gates[0][1]).applyMatrix4(camera.matrixWorldInverse).z*(second?.98-.66*ease(age,0,21):.89))
  front.position.set(a.x*depth/sx,a.y*depth/sy,-depth).applyMatrix4(camera.matrixWorld)
  front.quaternion.copy(camera.quaternion)
  front.scale.set(depth*angle,depth*angle*.74,1)
  front.material.uniforms.age.value=age
  front.material.uniforms.fade.value=ease(age,0,3)*(1-ease(age,far-1,far+9))
 }
 function restore(){
  if(!group.visible)return
  group.visible=false
  for(const face of faces)face.screen.mesh.material=face.previous
 }
 return {apply,restore,dispose(){
  restore();group.removeFromParent();front.geometry.dispose();front.material.dispose();map.dispose()
  for(const {star,material} of faces){star.material.dispose();material.dispose()}
 }}
}
