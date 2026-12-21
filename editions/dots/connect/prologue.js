import * as T from 'three'
import {STAR_ORIGIN,ease} from './routes.js'

const V=(...p)=>new T.Vector3(...p)
const TAU=2*Math.PI,release=7.68,contact=10.92
const pulse=(x,center,width)=>Math.exp(-(((x-center)/width)**2))
const rand=(i,k)=>{const p=Math.sin(i*68.517+k*103.29)*15173.1;return p-Math.floor(p)}
const origin=V(...STAR_ORIGIN)
const hand=V(-26.4,34.25,-40.5)
const flight=new T.CubicBezierCurve3(hand,V(-47,76,-38),V(-38,83,14),origin)

// This curve is sampled from absolute frame time by the ball, its wake and USD.
// The first point grows into Felipe. A second spark orbits his beret before the toss.
export function lightPosition(t,p=V()){
 if(t>=contact)return p.copy(origin)
 if(t>=release)return flight.getPoint((t-release)/(contact-release),p)
 const enter=ease(t,4.0,5.36),circle=ease(t,5.28,7.03)
 const a=.32+circle*TAU,rock=ease(t,6.65,7.27)
 const front=Math.max(0,Math.sin(a)),high=Math.max(0,-Math.sin(a))
 p.set(-25.88-3.95*front,31.8+1.02*Math.sin(t*2.8)+1.11*circle+high*3.72,
  -44.47+4.12*Math.cos(a))
 p.y-=rock*1.4
 p.z-=rock*3.33
 p.lerp(V(-23.6,34.36,-33),1-enter)
 return p.lerp(hand,ease(t,7.27,release))
}

function ilminGlass(){
 // Tangent distance on the long west face, continued around the short return.
 const material=new T.ShaderMaterial({
  side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2,
  uniforms:{t:{value:0},after:{value:null},center:{value:0}},
  vertexShader:`
   varying vec3 world;varying vec2 tex;
   void main(){
    world=(modelMatrix*vec4(position,1.)).xyz;tex=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec3 world;varying vec2 tex;
   uniform float t,center;uniform sampler2D after;
   float hash(vec2 p){
    vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
   }
   float stars(vec2 uv,float s,float phase){
    vec2 q=uv*s;
    vec2 i=floor(q);
    vec2 r=vec2(hash(i),hash(i+7.05));
    float d=length(fract(q)-.5-(r-.5)*.76);
    float flux=pow(hash(i+4.1),6.);
    float w=max(.044,2.*fwidth(q.x));
    return exp(-(d*d)/(w*w)) * flux * (.64+.36*sin(phase+22.*r.x+t*(1.+2.*r.y)))*min(1.,.084/w);
   }
   void main(){
    vec2 xy=vec2(world.z+42.91-(world.x+22.43),world.y-31.89);
    vec2 p=xy/9.94;
    float birth=smoothstep(.05,2.64,t), glow=smoothstep(1.7,2.99,t);
    vec3 col=vec3(.0004,.0008,.003)+vec3(.001,.004,.012)*birth;
    float dist=length(p-vec2(center,0.));
    col+=vec3(.06,.23,.67)*exp(-4.8*dist)*glow;
    float sweep=.21*sin(3.3*p.x-.58*t)-.04+.053*sin(5.7*p.x+.79*t);
    float w=p.y-sweep;
    col+=exp(-abs(w)*8.)*mix(vec3(.026,.05,.22),vec3(.005,.16,.39),.5+.5*sin(p.x*3.4+t*.7))*birth;
    for(int i=0;i<9;i++){
     float fi=float(i);
     float arc=w+.045*cos(4.4*p.x+t+fi*.33)+.008*fi+.03;
     col+=exp(-abs(arc)*210.)*vec3(.016,.033,.07)*birth;
    }
    float light=stars(p+vec2(.035*t,0.),17.,0.)+.58*stars(p+vec2(.015*t,0.),31.,3.);
    col+=birth*light*mix(vec3(.42,.87,1.84),vec3(1.83,1.14,.6),.5+.5*sin(p.x*7.1+p.y*11.));
    float ripple=t-2.28;
    float ring=abs(dist-.63*ripple);
    if(ripple>0.)col+=vec3(.19,.7,1.2)*exp(-ring*79.-2.4*ripple);
    float kick=t-7.63;
    if(kick>0.)col+=vec3(1.,.68,.19)*exp(-abs(length(p-vec2(.24,.2))-kick*1.96)*43.-3.1*kick);
    col+=vec3(.1,.26,.56)*exp(-abs(.49-abs(p.y))*85.)*birth;
    col=mix(col,texture2D(after,tex).rgb,smoothstep(9.3,11.93,t));
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 return material
}

function glowMap(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const ctx=canvas.getContext('2d')
 const ring=ctx.createRadialGradient(256,256,0,256,256,256)
 for(const [r,c] of [[0,'#fff'],[.081,'#fff'],[.12,'#fffce0ef'],[.21,'#ffe6a277'],[.44,'#69cfff29'],[1,'#318fff00']])ring.addColorStop(r,c)
 ctx.fillStyle=ring;ctx.fillRect(0,0,512,512)
 ctx.translate(256,256)
 for(let i=0;i<4;i++){
  const line=ctx.createLinearGradient(0,0,0,-249)
  line.addColorStop(0,'#ffffff');line.addColorStop(.31,'#fffdeebf');line.addColorStop(1,'#fffde900')
  ctx.fillStyle=line;ctx.beginPath();ctx.moveTo(-19,0)
  ctx.quadraticCurveTo(-4,-31,0,-252);ctx.quadraticCurveTo(4,-31,19,0)
  ctx.fill();ctx.rotate(Math.PI/2)
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}

function trail(){
 const count=1950,geometry=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const info=new T.BufferAttribute(new Float32Array(count*4),4)
 geometry.setAttribute('position',pos);geometry.setAttribute('spec',info)
 const seeds=Array.from({length:count},(_,i)=>{
  const core=i<190
  const age=core?i/190:rand(i,6)**1.45
  info.setXYZW(i,age,rand(i,7),core?1:0,rand(i,8))
  return {age,core,x:rand(i,1)-.5,y:rand(i,2)-.5,z:rand(i,3)-.5}
 })
 const material=new T.ShaderMaterial({
  uniforms:{intensity:{value:1},height:{value:1}},depthWrite:false,transparent:true,blending:T.AdditiveBlending,
  vertexShader:`
    attribute vec4 spec;varying vec3 rgb;uniform float height,intensity;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
     float size=mix(.045+.29*pow(spec.y,4.),1.12*(1.-spec.x*.74),spec.z);
     gl_PointSize=clamp(height*size/max(-p.z,.02),1.,68.);
     vec3 col=mix(vec3(.24,.71,1.),vec3(1.,.71,.21),step(.52,spec.w));
     if(spec.z>.5)col=mix(vec3(.4,.67,1.),vec3(1.,.82,.33),1.-spec.x);
     rgb=col*intensity*(1.-spec.x)*mix(.98,.68,spec.z);
    }`,
  fragmentShader:`
   varying vec3 rgb;
   void main(){vec2 q=gl_PointCoord-.5;gl_FragColor=vec4(rgb,exp(-dot(q,q)*18.));}`
 })
 const mesh=new T.Points(geometry,material)
 mesh.frustumCulled=false;mesh.renderOrder=8
 const p=V()
 function sample(t,h){
  const flying=ease(t,release,release+.29)
  const end=1-ease(t,contact+.08,contact+.72)
  const power=ease(t,4.28,5.36)*end
  mesh.visible=power>0
  if(!mesh.visible)return
  material.uniforms.height.value=h
  material.uniforms.intensity.value=(.31+.69*flying)*power
  for(let i=0;i<count;i++){
   const {age,core,x,y,z}=seeds[i]
   const offset=age*(core?.86:1.05)*(.4+flying*.60)
   lightPosition(t-offset,p)
   const width=core?0:(.28+age*5.8)*(.56+.44*flying)
   const phase=age*TAU*2.4-t*4
   pos.setXYZ(i,p.x+width*x,p.y+width*(y+.24*Math.sin(phase)),p.z+width*(z+.2*Math.cos(phase)))
  }
  pos.needsUpdate=true
 }
 return {mesh,sample,dispose(){geometry.dispose();material.dispose()}}
}

export function makePrologue(people,screen,lead){
 const glass=ilminGlass(),map=glowMap(),stream=trail()
 const root=new T.Group();root.name='Ilmin · First light';root.visible=false;people.add(root)
 // The diffraction glow belongs to the lens. The opaque seed still tests
 // scene depth, while its rays can cross the curved face at impact.
 const flare=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true}))
 flare.renderOrder=20
 const seed=new T.Mesh(new T.SphereGeometry(1,32,18),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}))
 seed.name='Ilmin · Signal'
 const light=new T.PointLight(0xffdda4,0,14,2)
 const key=new T.PointLight(0xbee7ff,0,20,2)
 key.position.set(-29,36,-46)
 root.add(flare,seed,light,key,stream.mesh)
 const dim=new T.Vector2(),bodyMatrix=new T.Matrix4(),eyeMatrix=new T.Matrix4()
 const q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=V(),scale=V()
 function apply(t,renderer,revision=false,fifth=false,sixth=false){
  root.visible=true
  const shared=sixth&&t*30>=350-1e-6
  // Keep a single traveling seed until the screen ignites at R348.
  if(revision&&t>9.9){
   const tail=Math.min(1,(t-9.9)/1.7)
   t-=.68*tail*tail
  }
  const {batch,index}=lead
  // Width is calibrated against the existing 50 cm hero mesh.
  const pop=ease(t,2.02,2.8),sleep=1-ease(t,9.02,10.26)
  const look=ease(t,3.92,5.2),turn=ease(t,5.28,6.85)
  const wind=ease(t,6.44,7.29),toss=ease(t,7.27,7.74),settle=ease(t,7.74,8.48)
  const bow=pulse(t,7.3,.19),bounce=pulse(t,7.77,.19)
  const load=fifth?pulse(t,7.29,.27):0
  const kick=fifth?pulse(t,release,.146):0
  const z=-44.55+.56*Math.sin(2.37*t)*pop+1.18*look-.72*turn-2.4*wind+3.96*toss-1.43*settle
  const y=31.61+.21*Math.sin(t*3.82)*pop+.63*pulse(t,2.71,.27)-.94*bow+1.05*bounce
  const x=-22.64-2.95*pop-1.08*bounce
  p.set(x,y-.21*load,z-.38*load)
  const tilt=.21*Math.sin(t*3.14)+.29*wind-.81*toss+.49*settle
  q.setFromEuler(e.set(.34*(1-pop)-.13*look+.18*bow-.35*toss+.25*settle,
    -Math.PI/2+.09*Math.sin(t*3)+.67*look-.42*turn+.47*toss-.12*settle,tilt))
  if(revision){
   const f=t*30
   const gaze=-10*ease(f,161,169)-17*ease(f,169,180)+9*ease(f,180,187)+18*ease(f,187,195)+9*ease(f,195,202)-9*ease(f,202,215)
   e.y+=gaze*Math.PI/180
   e.z+=.15*load-.08*kick
   e.x-=.22*ease(f,178,187)*(1-ease(f,195,207))
   q.setFromEuler(e)
  }
  const s=Math.max(.0001,4.87*pop*sleep*(1+.18*pulse(t,2.77,.18)))
  const sy=1-.22*bow+.18*bounce-.083*load+.046*kick
  scale.setFromMatrixScale(bodyMatrix.fromArray(batch.rest,index*16)).multiplyScalar(s/.5)
  scale.y*=sy;scale.z/=Math.sqrt(sy)
  bodyMatrix.compose(p,q,scale)
  batch.body.setMatrixAt(index,bodyMatrix)
  batch.tint?.setMatrixAt(index,bodyMatrix)
  const open=ease(t,2.63,2.85)*(1-.96*pulse(t,3.36,.061))*(1-.98*pulse(t,6.97,.076))
  eyeMatrix.copy(bodyMatrix)
  const mat=eyeMatrix.elements
  for(let k=0;k<3;k++){mat[12+k]+=mat[4+k]*batch.eyeY*(1-open);mat[4+k]*=open}
  batch.eyes.setMatrixAt(index,eyeMatrix)
  for(const mesh of batch.parts)mesh.instanceMatrix.needsUpdate=true
  const first=t<3.7
  if(first)p.set(-23.2-4*ease(t,2.01,2.47),31.61,-44.55)
  else lightPosition(t,p)
  const birth=ease(t,.19,1.64)*(1-ease(t,2.09,2.56))
  const throwPower=ease(t,4.03,5.18)*(1-ease(t,contact,11.25))
  const burst=revision?.12*pulse(t,contact,.09):pulse(t,contact,.145)
  const energy=birth+throwPower*(revision?1-.56*ease(t,10.78,10.99):1)
  const size=energy*(1-.36*load+.78*kick)*(.39+.08*Math.sin(7.2*t)+.26*ease(t,release,8.46))
  seed.position.copy(p);seed.scale.setScalar(Math.max(.0001,size))
  seed.visible=size>.0009
  flare.position.copy(p)
  flare.scale.setScalar(energy*(6.82+5.1*ease(t,release,8.31))+12*pulse(t,2.18,.19)+6*bounce+32*burst)
  if(revision)flare.scale.multiplyScalar(1-.57*ease(t,3.88,4.74)*(1-ease(t,7.62,7.95)))
  if(fifth)flare.scale.multiplyScalar(1+.35*load+2.25*kick)
  flare.material.rotation=.12*Math.sin(t*2.8)
  flare.material.opacity=Math.min(1,energy+burst+pulse(t,2.18,.23))
  light.position.copy(p);light.position.x-=1.2
  light.intensity=energy*9+burst*97+12*load+82*kick
  key.intensity=45*pop*sleep
  stream.sample(t,renderer.getDrawingBufferSize(dim).y)
  glass.uniforms.t.value=t
  glass.uniforms.after.value=screen.material.map
  glass.uniforms.center.value=(z+42.91)/9.94
  // During the last ten frames of the R6 tail, only the 3D trail and
  // lights remain here. Both panels already sample the same star field.
  if(!shared)screen.mesh.material=glass
 }
 function restore(){
  root.visible=false
  if(screen.mesh.material===glass)screen.mesh.material=screen.material
 }
 return {apply,restore,dispose(){
  restore();root.removeFromParent();glass.dispose();map.dispose();stream.dispose()
  flare.material.dispose();seed.geometry.dispose();seed.material.dispose()
 }}
}
