import * as T from 'three'
import {makeChamber} from './chamber.js'
import {makeIris} from './iris.js'
import {ease,HERO} from './routes.js'

const TAU=Math.PI*2
const origin=new T.Vector3(-4.54,54,1.03)
const yaw=-.68
const basis=new T.Matrix4().makeRotationY(yaw).setPosition(origin)
const inv=basis.clone().invert()
const v=()=>new T.Vector3()
const rand=(i,j)=>{const x=Math.sin(123.347*i+41.79*j+72)*40967.291;return x-Math.floor(x)}

// Optical window. Project the real 3D chamber through the curved LUUX mesh.
// The inner camera copies the shot matrix including the portrait gate shift.
function lens(){
 const target=new T.WebGLRenderTarget(8,8,{samples:4})
 const uniforms={inside:{value:target.texture},portal:{value:null},time:{value:0},gain:{value:new T.Color()}}
 const material=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2,
  vertexShader:`
   varying vec4 gate;
   varying vec2 screenUV;
   void main(){
    screenUV=uv;
    gate=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position=gate;
   }`,
  fragmentShader:`
   uniform sampler2D inside,portal;
   uniform vec3 gain;
   uniform float time;
   varying vec4 gate;
   varying vec2 screenUV;
   void main(){
    vec2 ray=gate.xy/gate.w*.5+.5;
    vec2 px=1./vec2(textureSize(inside,0));
    vec3 light=texture2D(inside,ray).rgb;
    vec3 bloom=vec3(0.);
    for(int i=0;i<8;i++){
     float a=float(i)*.78539816;
     vec2 arm=vec2(cos(a),sin(a))*px.y/px.x*px;
     bloom+=max(texture2D(inside,ray+arm*2.).rgb-.57,0.)+max(texture2D(inside,ray+arm*6.).rgb-.57,0.);
    }
    light+=bloom*.043;
    vec2 p=screenUV-vec2(.5);
    float open=smoothstep(.06,1.21,time);
    float d=abs(p.y)-.462*open;
    float seam=abs(d);
    float phase=abs(d)*64.;
    float stripe=fract(phase);
    float brushed=.024*sin(phase*6.283)+.05*smoothstep(.89,1.,stripe);
    float sheen=pow(.5+.5*cos(p.x*15.+d*1.7+1.2),8.);
    vec3 shell=mix(vec3(.009,.019,.056),vec3(.11,.17,.29),sheen)+brushed*vec3(.24,.35,.46);
    shell+=vec3(.86,.62,.31)*(.08+.58*sheen)*step(seam,.013);
    shell+=vec3(.075,.77,1.)*exp(-seam*115.)*1.4;
    shell+=vec3(.2,.55,1.)*exp(-seam*17.)*.23;
    light*=.69+.31*smoothstep(.0,.04,min(screenUV.x,1.-screenUV.x));
    light+=.34*vec3(.86,.64,.43)*exp(-190.*min(screenUV.x,1.-screenUV.x));
    light=mix(light,shell,smoothstep(-.003,.001,d));
    light+=vec3(.42,.83,1.)*exp(-pow(abs(d)*195.,2.));
    vec3 prev=texture2D(portal,screenUV).rgb*gain;
    float transition=smoothstep(8.18,8.94,time);
    vec3 col=mix(light,prev,transition);
    float pulse=exp(-pow(abs(time-8.49)*5.6,2.));
    col+=pulse*vec3(.36,.75,1.)*exp(-length(ray-.5)*3.55);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 })
 return {target,material,uniforms}
}

function currents(scene){
 const num=1180,geo=new T.BufferGeometry()
 const arr=new T.BufferAttribute(new Float32Array(num*3),3)
 const colors=new T.BufferAttribute(new Float32Array(num*3),3)
 geo.setAttribute('position',arr);geo.setAttribute('color',colors)
 const params=Array.from({length:num},(_,i)=>{
  const color=new T.Color([0x64f6ff,0xffa256,0xee7cff,0xd1eaff][i%4])
  color.multiplyScalar(.39+rand(i,2)*1.6)
  colors.setXYZ(i,color.r,color.g,color.b)
  return [rand(i,3)*TAU,rand(i,5),rand(i,6),rand(i,7)]
 })
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,
  uniforms:{power:{value:1},height:{value:1}},
  vertexShader:`uniform float height;varying vec3 col;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(height*.068/max(.1,-p.z),1.5,15.);col=color;}`,
  fragmentShader:`uniform float power; varying vec3 col;
   void main(){vec2 p=gl_PointCoord-.5;gl_FragColor=vec4(col,exp(-dot(p,p)*24.)*power);}`
 })
 const stars=new T.Points(geo,mat);stars.frustumCulled=false;scene.add(stars)
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256
 const c=canvas.getContext('2d'),fill=c.createRadialGradient(128,128,0,128,128,128)
 for(const [s,col] of [[0,'#fff'],[.105,'#fff'],[.23,'#7be5ffbb'],[.52,'#447fff45'],[1,'#7442ff00']])fill.addColorStop(s,col)
 c.fillStyle=fill;c.fillRect(0,0,256,256)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const flash=new T.Sprite(new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 scene.add(flash)
 function apply(t,height){
  const draw=ease(t,1.46,2.62),emit=ease(t,2.52,3.39),end=ease(t,7.1,8.46)
  mat.uniforms.height.value=height
  mat.uniforms.power.value=ease(t,.1,1.45)*(1-.63*emit+end)
  for(let i=0;i<num;i++){
   const [az,r,b,s]=params[i],u=(r+t*.14)%1
   const a=az+(.4+s*.6)*t+u*1.1+draw*1.34+end*3.3
   const R=(.45+9*u)*(1-.95*draw+.94*emit)*(1-.96*end)+(emit-end)*3.5
   arr.setXYZ(i,Math.cos(a)*R,Math.sin(a)*R,(b-.73)*(10-9*draw+13*emit-13*end))
  }
  arr.needsUpdate=true
  const pop=Math.exp(-(((t-2.52)*5)**2)),pulse=Math.exp(-(((t-8.44)*5)**2))
  flash.position.set(0,0,1.2)
  flash.scale.setScalar(3+4*draw+5*pop+13*pulse)
  flash.material.opacity=ease(t,.75,1.55)*(1-ease(t,2.58,2.95))+.95*pop+1.32*pulse
 }
 return {apply,dispose(){geo.dispose();mat.dispose();map.dispose();flash.material.dispose()}}
}

// Concentric helical rows give each individual a slot. The six leads emerge
// first. IDs stay identical to the street cast and the USD export.
function arrange(actors){
 const lead=actors.find(a=>a.path.id===HERO)
 const seen=new Set([lead.color]),first=[lead],extra=[]
 for(const a of actors){
  if(a===lead)continue
  if(!seen.has(a.color)){seen.add(a.color);first.push(a)}
  else extra.push(a)
 }
 extra.sort((a,b)=>rand(a.path.id,19)-rand(b.path.id,19))
 const rows=[[1,0,0,5.8],[5,5.38,-.7,2.92],[12,8.1,-3.2,2.24],[18,6.88,-6.45,1.74],[22,8.8,-7.2,1.54],[27,5.4,-9.5,1.05],[32,4.82,-13,.79],[36,4.02,-18,.59],[39,3.26,-22,.41]]
 const ordered=first.concat(extra)
 let n=0
 rows.forEach(([count,radius,z,size],row)=>{
  for(let i=0;i<count;i++){
   const a=ordered[n++],id=a.path.id
   a.birth={row,angle:i*TAU/count+.4*row,radius,z,size,
    birth:row===0?2.43:row===1?3.32+i*.136:3.89+.2*row+i/count*.99,
    phase:TAU*rand(id,4),bias:rand(id,7)}
  }
 })
 if(n!==actors.length)throw Error('Chamber slots do not match the crowd')
}

export function makeBirth(actors,screens){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera()
 const chamber=makeChamber(scene),iris=makeIris(scene),fx=currents(scene)
 const {target,material,uniforms}=lens()
 const mirrors=new Map(),oldVisibility=new Map()
 arrange(actors)
 for(const {batch} of actors)for(const part of batch.parts){
  if(mirrors.has(part))continue
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.085,
   transparent:part.material.transparent,opacity:part.material.opacity,side:part.material.side})
  mat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=rim*vec3(.14,.39,.64)+.06*diffuseColor.rgb;
    #include <opaque_fragment>`)
  }
  const copy=new T.InstancedMesh(part.geometry,mat,part.count)
  copy.frustumCulled=false;mirrors.set(part,copy);scene.add(copy)
 }
 const m=new T.Matrix4(),delta=new T.Matrix4(),tmp=new T.Matrix4(),p=v(),q=new T.Quaternion(),s=v()
 const e=new T.Euler(0,0,0,'YXZ'),size=new T.Vector2()
 function animate(t){
  const wind=ease(t,6.84,8.46)
  for(const {batch,index,birth:b,path} of actors){
   const {row,birth,angle,phase,bias,z,radius}=b
   const age=t-birth,growth=ease(age,0,row<2?.59:.37)
   const collapse=ease(t,7.08+.074*row+bias*.23,8.48+.19*bias)
   const theta=angle+t*(row%2?.46:-.38)+wind*3.5+.25*(1-growth)
   const rad=radius*(.52+.48*growth)*(1-collapse)
   p.set(rad*Math.cos(theta),rad*Math.sin(theta)+.16*Math.sin(2.74*t+phase),z-.72*(1-growth)+.35*Math.sin(phase+1.4*t))
   if(row===0)p.z+=1.05*ease(t,3.48,4.2)
   p.z+=(.6-p.z)*collapse
   q.setFromEuler(e.set(.15*Math.cos(t*2+phase),-.28*Math.cos(theta)+.38*Math.sin(t*1.87+phase)+2.45*(1-growth)+wind*TAU,
    .21*Math.sin(t*2.6+phase)+.47*(1-growth)))
   if(row===0)q.setFromEuler(e.set(.13*Math.cos(t*3),.29*Math.sin((t-3.21)*2.27)-.16+TAU*(1-growth)+wind*TAU,
    .195*Math.sin(t*3.28)))
   batch.body.getMatrixAt(index,m)
   s.setFromMatrixScale(m)
   const puff=1+.14*Math.exp(-(((age-.54)*6)**2))
   const scale=Math.max(.0001,b.size*growth*(1-collapse)*puff/(path.kind===1?.135:.5))
   s.multiplyScalar(scale)
   s.y*=1-.19*Math.sin(Math.PI*growth)
   delta.compose(p,q,s).multiply(m.invert())
   for(const part of batch.parts){
    part.getMatrixAt(index,tmp)
    tmp.premultiply(delta)
    mirrors.get(part).setMatrixAt(index,tmp)
    part.setMatrixAt(index,tmp.premultiply(basis))
    part.instanceMatrix.needsUpdate=true
   }
  }
  for(const obj of mirrors.values())obj.instanceMatrix.needsUpdate=true
 }
 function apply(t,renderer,camera){
  const screen=screens.Donga
  const previous=renderer.getRenderTarget()
  for(const part of mirrors.keys()){oldVisibility.set(part,part.visible);part.visible=false}
  animate(t)
  renderer.getDrawingBufferSize(size)
  const k=Math.min(1,3840/Math.max(size.x,size.y))
  target.setSize(Math.max(1,Math.round(k*size.x)),Math.max(1,Math.round(k*size.y)))
  camera.updateMatrixWorld(true)
  cam.copy(camera,false)
  tmp.multiplyMatrices(inv,camera.matrixWorld).decompose(cam.position,cam.quaternion,cam.scale)
  cam.updateMatrixWorld(true)
  chamber.apply(t);iris.apply(t);fx.apply(t,target.height)
  try{renderer.setRenderTarget(target);renderer.render(scene,cam)}
  finally{renderer.setRenderTarget(previous)}
  uniforms.time.value=t
  uniforms.gain.value.copy(screen.material.color)
  uniforms.portal.value=screen.material.map
  screen.mesh.material=material
 }
 function restore(){
  screens.Donga.mesh.material=screens.Donga.material
  for(const [o,visible] of oldVisibility)o.visible=visible
  oldVisibility.clear()
 }
 return {apply,restore,dispose(){
  restore();iris.dispose();fx.dispose();chamber.dispose();material.dispose();target.dispose()
  for(const obj of mirrors.values()){obj.material.dispose();obj.dispose()}
 }}
}
