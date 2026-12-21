import * as T from 'three'
import {avatar,photograph} from '../r11/transcript.js'
import {stills} from '../r11/snapshots.js'
import {interviewKey} from './program.js'

const W=1920,H=1080
const {sin,cos,PI}=Math
const rad=PI/180
const V=(...v)=>new T.Vector3(...v)
const ramp=(f,a,b)=>T.MathUtils.smoothstep(f,a,b)
const words=['알프레드야, 닷츠 팝업 반응은?','오전에 이미 예약이 꽉 찼어요!']
function flame(c,x,y){
 c.save();c.translate(x,y)
 const g=c.createLinearGradient(0,-29,0,27)
 g.addColorStop(0,'#ff772d');g.addColorStop(1,'#fa3452')
 c.fillStyle=g;c.beginPath();c.moveTo(2,-28)
 c.bezierCurveTo(9,-21,7,-14,12,-8);c.quadraticCurveTo(16,-10,15,-17)
 c.bezierCurveTo(34,9,19,26,0,26);c.bezierCurveTo(-19,26,-28,9,-12,-11)
 c.quadraticCurveTo(-11,-4,-6,-2);c.quadraticCurveTo(-8,-15,2,-28);c.fill()
 c.fillStyle='#ffdf65';c.beginPath();c.moveTo(1,-3)
 c.bezierCurveTo(26,31,-25,31,1,-3);c.fill();c.restore()
}
function photoImage(c,w,h,i){
 const photo=photograph(stills[i]),x=10,y=10,width=w-20,height=h-20
 c.save()
 c.beginPath();c.roundRect(x,y,width,height,27);c.clip()
 const scale=Math.max(width/photo.width,height/photo.height)
 const dy=(height-photo.height*scale)*(i===0?.317:.46)
 c.imageSmoothingQuality='high'
 c.drawImage(photo,x+(width-photo.width*scale)*.5,y+dy,photo.width*scale,photo.height*scale)
 c.restore()
 photo.width=photo.height=0
}
function dialog(c,w,h,i){
 const icon=i===1
 avatar(c,icon,73,h/2,1.29)
 c.fillStyle='#101c30'
 c.font='bold 43px "Malgun Gothic","Apple SD Gothic Neo",sans-serif'
 c.letterSpacing='-1.25px'
 c.textBaseline='middle'
 const x=142,label=words[i]
 const width=Math.min(c.measureText(label).width,w-x-(icon?96:36))
 c.fillText(label,x,h/2+3,width)
 if(icon)flame(c,x+width+44,h*.5)
}
function artwork(spec){
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 c.width=spec.w*2;c.height=spec.h*2;ctx.scale(2,2)
 if(spec.photo)photoImage(ctx,spec.w,spec.h,spec.i)
 else dialog(ctx,spec.w,spec.h,spec.i)
 const map=new T.CanvasTexture(c)
 map.anisotropy=4
 return map
}

// Seven panels occupy distinct depths on a shallow arc around the bench.
// The reference lens is used only for initial placement. During the shot
// the live lens projects the world geometry, including the actual parallax.
const reference=interviewKey(74)
const lens=new T.PerspectiveCamera(reference.fov,W/H,.065,100)
lens.position.fromArray(reference.eye);lens.lookAt(...reference.lookAt);lens.updateMatrixWorld()
const metres=(z)=>2*Math.tan(.5*rad*reference.fov)*z/H
const projected=(x,y,z)=>V((x-W/2)*metres(z),(H/2-y)*metres(z),-z).applyMatrix4(lens.matrixWorld)
const panes=[
 {i:0,x:510,y:151,w:741,h:130,z:3.03,start:2,rx:0,ry:7,rz:1.2},
 {i:1,x:1362,y:145,w:785,h:130,z:2.90,start:49,rx:0,ry:-7,rz:-1.2},
 {photo:true,i:0,x:311,y:453,w:335,h:326,z:3.27,start:13,rx:2,ry:16,rz:5},
 {photo:true,i:1,x:362,y:790,w:417,h:252,z:2.80,start:18,rx:-6,ry:11,rz:-5},
 {photo:true,i:2,x:1578,y:435,w:397,h:243,z:3.17,start:23,rx:4,ry:-13,rz:-4},
 {photo:true,i:3,x:1550,y:784,w:406,h:252,z:2.77,start:28,rx:-5,ry:-11,rz:5},
 {photo:true,i:4,x:1052,y:844,w:415,h:238,z:2.56,start:33,rx:-8,ry:1,rz:-2}
]
const vertex=`
 varying vec2 st;
 void main(){
  st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
// Sample a copy of the finished SDR image. No second render of the city.
// The glass softens the scene locally, while text and stills stay sharp.
const fragment=`
 varying vec2 st;
 uniform sampler2D backdrop,art;
 uniform vec2 extent;
 uniform vec3 tint;
 uniform float rad,opacity,margin,photo,tick;
 float roundBox(vec2 p,vec2 h,float r){
  vec2 q=abs(p)-h+r;
  return min(max(q.x,q.y),0.)+length(max(q,0.))-r;
 }
 void main(){
  vec2 p=(st-.5)*(extent+margin*2.);
  float d=roundBox(p,extent*.5,rad);
  float aa=max(.6,fwidth(d)*.77);
  if(d>margin-2.) discard;
  vec2 uv=p/extent+.5;
  float coverage=1.-smoothstep(-aa,aa,d);
  if(coverage<.002){
   float sd=roundBox(p+vec2(0.,9.),extent*.5,rad);
   gl_FragColor=vec4(.018,.045,.105,.32*opacity*exp(-.0038*pow(max(0.,sd),2.)));
   return;
  }
  vec4 c=texture2D(art,clamp(uv,0.,1.));
  if(c.a>.998&&photo>.5){gl_FragColor=vec4(c.rgb,opacity);return;}
  vec2 dim=vec2(textureSize(backdrop,0)),at=gl_FragCoord.xy/dim;
  vec2 refractDir=normalize(p+vec2(.0001))*exp(min(0.,d)*.08);
  vec2 coord=at+refractDir*.006;
  vec3 blurred=texture2D(backdrop,coord).rgb;
  for(int j=0;j<16;j++){
   float angle=float(j)*2.39996;
   vec2 q=vec2(cos(angle),sin(angle))*sqrt(float(j)+.5)*.0055;
   blurred+=texture2D(backdrop,coord+q*vec2(dim.y/dim.x,1.)).rgb;
  }
  blurred/=17.;
  float rim=exp(-abs(d+1.5)*.75);
  float bevel=exp(-abs(d+4.)*.22);
  float band=pow(max(0.,.5+.5*cos(5.*uv.x+4.*uv.y+tick)),5.);
  vec3 base=mix(blurred,tint,mix(.72,.51,photo)+.105*uv.y);
  base+=vec3(.1,.15,.24)*bevel+vec3(.11)*band+vec3(.42)*rim;
  base=mix(base,c.rgb,c.a);
  gl_FragColor=vec4(base,opacity*coverage);
 }`
function pane(spec,background){
 const {x,y,w,h,z,rx,ry,rz,start,i,photo}=spec,pad=37
 const map=artwork(spec),unit=metres(z)
 const uniforms={
  backdrop:background,art:{value:map},opacity:{value:0},extent:{value:new T.Vector2(w,h)},
  margin:{value:pad},rad:{value:photo?36:h*.46},photo:{value:photo?1:0},tick:{value:0},
  tint:{value:new T.Vector3(...(!photo&&i?[1.,.934,.73]:[.925,.961,1.]))}
 }
 const m=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false})
 const mesh=new T.Mesh(new T.PlaneGeometry((w+2*pad)*unit,(h+2*pad)*unit),m)
 mesh.name='R12 · '+(photo?'post ':'line ')+i
 mesh.renderOrder=Math.round(1000-z*200)
 const rest=projected(x,y,z),delta=V(),step=V(),turn=new T.Euler(0,0,0,'YXZ')
 function apply(f,focus){
  const t=ramp(f,start,start+(photo?12:9)),age=f-start
  const out=ramp(f,photo?119+i*1.2:132+i,photo?134+i:146+i)
  mesh.visible=t>0&&out<1
  if(!mesh.visible)return
  const remain=1-t,cycle=f*.052+i*1.73
  const scale=photo?1-.8*remain+.048*Math.sin(PI*ramp(age,8,17)):1-.085*remain
  mesh.scale.setScalar(scale*(1-.93*out))
  const lift=photo?10:3
  delta.set((photo?13:4)*sin(cycle)+(!photo&&!i?281*(1-ramp(f,29,53)):0),
   lift*cos(cycle)-remain*(photo?85:36),0).multiplyScalar(unit).applyQuaternion(lens.quaternion)
  mesh.position.copy(rest).add(delta)
  const pull=photo?.21*out*out:out*.32
  step.copy(focus).sub(rest)
  mesh.position.addScaledVector(step,pull)
  mesh.position.y+=(photo&&i!==1?.11:.035)*Math.sin(PI*out)
  mesh.quaternion.copy(lens.quaternion).multiply(new T.Quaternion().setFromEuler(
   turn.set(rad*(rx+(photo?3*cos(cycle):0)),rad*(ry+(photo?4*sin(cycle):0)+remain*ry),
    rad*(rz+(photo?1.8*sin(cycle):0)-remain*rz*3+16*out))))
  uniforms.opacity.value=t*(1-ramp(out,.04,photo?.84:.48))
  uniforms.tick.value=cycle*.43
 }
 function dispose(){map.image.width=0;map.dispose();mesh.geometry.dispose();m.dispose()}
 return {mesh,apply,dispose,rest}
}
function trails(scene,deck){
 const count=deck.length*24
 const g=new T.BufferGeometry()
 const pos=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 const light=new T.Float32BufferAttribute(new Float32Array(count),1)
 const tint=new T.Float32BufferAttribute(new Float32Array(count*3),3)
 g.setAttribute('position',pos);g.setAttribute('power',light);g.setAttribute('tint',tint)
 const m=new T.ShaderMaterial({
  uniforms:{height:{value:1080}},transparent:true,blending:T.AdditiveBlending,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`
   attribute float power; attribute vec3 tint; uniform float height;
   varying float energy; varying vec3 shade;
   void main(){
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
    gl_PointSize=max(1.,height*.066*power);
    energy=power;shade=tint;
   }`,
  fragmentShader:`
   varying float energy; varying vec3 shade;
   void main(){
    vec2 p=2.*abs(gl_PointCoord-.5);
    float r=length(p);
    float crossRay=exp(-min(p.x,p.y)*36.)*pow(max(0.,1.-r),2.);
    float glow=exp(-r*r*66.)+.25*exp(-r*r*4.)+.6*crossRay;
    gl_FragColor=vec4(shade,glow*min(1.,energy*2.6));
   }`
 })
 const o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=1100;scene.add(o)
 const tints=[[1,.87,.5],[.7,1,.55],[1,.65,.94],[1,.79,.55],[.52,.81,1]]
 const paths=deck.map(({rest},i)=>{
  const [x1,y1,x2,y2]=[[368,174,759,241],[690,795,926,528],[1430,162,1239,218],[1189,794,1015,481],[1054,689,913,417]][i]
  return new T.CubicBezierCurve3(rest,projected(x1,y1,2.55),projected(x2,y2,2.62),V())
 })
 const size=new T.Vector2(),p=V()
 for(let i=0;i<count;i++)tint.setXYZ(i,...(i%3?tints[Math.floor(i/24)]:[1,1,1]))
 function sample(f,goal,renderer){
  o.visible=f>121&&f<144
  if(!o.visible)return
  m.uniforms.height.value=renderer.getDrawingBufferSize(size).y
  for(const [i,path] of paths.entries()){
   path.v3.copy(goal)
   for(let j=0;j<24;j++){
    const k=i*24+j,seed=(j*37%23)/23
    const t=(f-(121+i)-j*.17)/(14-.43*i)
    const u=ramp(t,0,1),r=.07*seed*sin(PI*u)
    path.getPoint(u,p)
    pos.setXYZ(k,p.x+r*cos(j*2.4),p.y+r*sin(j*2.4),p.z)
    light.setX(k,(j===0?1:.17+.44*seed)*(1-j/32)*ramp(t,0,.2)*(1-ramp(t,.76,1)))
   }
  }
  pos.needsUpdate=light.needsUpdate=true
 }
 return {sample,active:()=>o.visible,dispose(){m.dispose();g.dispose()}}
}
export function makeGlass(){
 const scene=new T.Scene(),screen={value:null},size=new T.Vector2()
 const deck=panes.map(spec=>pane(spec,screen)),focus=V()
 for(const p of deck)scene.add(p.mesh)
 const lights=trails(scene,deck.filter(p=>p.mesh.name.startsWith('R12 · post')))
 function draw(renderer,f,camera,star){
  // Finish on the spark at Alfred's glasses.
  focus.copy(star)
  for(const p of deck)p.apply(f,focus)
  lights.sample(f,focus,renderer)
  if(!lights.active()&&deck.every(p=>!p.mesh.visible))return
  renderer.getDrawingBufferSize(size)
  if(screen.value?.image.width!==size.x||screen.value?.image.height!==size.y){
   screen.value?.dispose()
   screen.value=new T.FramebufferTexture(size.x,size.y)
  }
  renderer.copyFramebufferToTexture(screen.value)
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,camera)}
  finally{renderer.autoClear=clear}
 }
 return {draw,dispose(){lights.dispose();screen.value?.dispose();for(const p of deck)p.dispose()}}
}
