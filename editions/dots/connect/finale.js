import * as T from 'three'
import {starMaterial} from './star-quality.js'
import blossom from './blossom.json' with {type:'json'}
import wordmark from './wordmark.json' with {type:'json'}
import {ease,STAR_ORIGIN} from './routes.js'
import {makeCrowd} from './r8/cast.js'
import {makeIris} from './r8/iris.js'
import {makeKnot} from './r7/sky.js'
import {ilminSky,crossing} from './r6/ending.js'

// The end artwork lives inside the two physical LED meshes. A matched
// cut at local frame 20 replaces the aerial mark with the same vector.
export const MATCH=20/30
const TAU=Math.PI*2
const vec=(...xyz)=>new T.Vector3(...xyz)
const bell=(t,at,w)=>Math.exp(-(((t-at)/w)**2))
const rnd=(i,j)=>{const n=Math.sin(i*171.71+j*73.14)*25492.3;return n-Math.floor(n)}
const ink=0x020716

function artwork(w,h,paint){
 const c=document.createElement('canvas')
 c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}
function plane(map,width,height){
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
 return new T.Mesh(new T.PlaneGeometry(width,height),mat)
}
function title(text,paired=false){
 const map=artwork(1600,400,(ctx,w,h)=>{
  ctx.fillStyle='#ffffff'
  ctx.font='bold 300px Arial,sans-serif';ctx.textAlign='center'
  ctx.letterSpacing='-14px'
  const metrics=ctx.measureText(text)
  ctx.translate(w/2,h/2)
  const scale=paired?1500/Math.max(ctx.measureText('Every dot').width,ctx.measureText('says hello.').width):1510/metrics.width
  ctx.scale(scale,scale)
  ctx.fillText(text,0,(metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2)
 })
 return plane(map,23,5.75)
}
// Preserve the full string's kerning and baseline. Detach the very last
// island of ink once at native resolution, and use its centroid for the spark.
function punctuation(line){
 const source=line.material.map.image,ctx=source.getContext('2d')
 const w=source.width,h=source.height,pixels=ctx.getImageData(0,0,w,h).data
 let left=w,area=0,xSum=0,ySum=0
 for(let x=w-1;x>=0;x--){
  let ink=0
  for(let y=0;y<h;y++){
   const mass=pixels[4*(y*w+x)+3]
   xSum+=mass*(x+.5);ySum+=mass*(y+.5);ink+=mass
  }
  if(!ink&&area)break
  if(ink){area+=ink;left=x}
 }
 if(!area||left<w*.8)throw Error('Check LED punctuation')
 const dot=plane(artwork(w,h,c=>c.drawImage(source,left,0,w-left,h,left,0,w-left,h)),23,5.75)
 ctx.resetTransform()
 ctx.clearRect(left,0,w-left,h)
 line.material.map.needsUpdate=true
 dot.position.set(0,12.2-6.25,0)
 dot.visible=false
 return {dot,end:vec((xSum/area/w-.5)*23,dot.position.y+(.5-ySum/area/h)*5.75,.1)}
}
function secondary(){
 // World distance along the west face of Ilmin protects the lettering
 // from the ninety-degree return and keeps the baseline horizontal.
 const map=artwork(1696,440,(c,w,h)=>{
  c.fillStyle='white'
  c.translate(w/2,h/2);c.scale(1.94,1.94);c.translate(-606,-271.4)
  for(const d of wordmark)c.fill(new Path2D(d),'evenodd')
 })
 return new T.ShaderMaterial({
  uniforms:{image:{value:map},clock:{value:0}},polygonOffset:true,polygonOffsetFactor:-1.2,polygonOffsetUnits:-3,
  vertexShader:`varying vec2 p;
   void main(){vec4 w=modelMatrix*vec4(position,1.);p=vec2(w.z+42.6-(w.x+22.43),w.y-31.89);
    gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec2 p;uniform float clock;uniform sampler2D image;
   void main(){
    vec2 uv=(p-vec2(0.,.64))/vec2(18.65,4.84)+.5;
    float a=texture2D(image,uv).a;
    vec3 base=vec3(.001,.004,.014)+vec3(.002,.032,.056)*exp(-abs(p.y+5.)*.5);
    float show=smoothstep(1.05,1.65,clock);
    gl_FragColor=vec4(mix(base,vec3(1.),a*show),1.);
    #include <colorspace_fragment>
   }`
 })
}

function galaxy(revised){
 const tex=artwork(2048,2048,(c,w,h)=>{
  c.fillStyle='#020716';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='lighter'
  for(const [x,y,r,hex] of [[.32,.54,.32,'#2847be'],[.62,.56,.29,'#086e90'],[.55,.47,.28,'#2e2276'],[.5,.74,.35,'#0e154d']]){
   const g=c.createRadialGradient(x*w,y*h,0,x*w,y*h,r*w)
   g.addColorStop(0,hex);g.addColorStop(1,'#000000')
   c.fillStyle=g;c.fillRect(0,0,w,h)
  }
  if(revised){
   c.globalCompositeOperation='source-over'
   const shade=c.createLinearGradient(0,0,0,h)
   for(const [s,hex] of [[0,'#01041c22'],[.33,'#03091fbe'],[.49,'#02143b9e'],[.68,'#1b175940'],[1,'#080422cc']])shade.addColorStop(s,hex)
   c.fillStyle=shade;c.fillRect(0,0,w,h)
   c.globalCompositeOperation='lighter'
  }
  for(let i=0;i<(revised?2350:8300);i++){
   const x=rnd(i,1),y=rnd(i,2),d=Math.abs(y-.55-.11*Math.cos(x*9))
   const r=(.35+2.48*rnd(i,4)**7)*(1.4-.6*Math.min(1,d*3.5))
   c.globalAlpha=(.15+.8*rnd(i,3))*(.41+.59*Math.exp(-d*10))
   c.fillStyle=['#c4faff','#92b5ff','#fff0bd','#e0e8ff'][i%4]
   c.beginPath();c.arc(x*w,y*h,r,0,TAU);c.fill()
  }
 })
 const sky=plane(tex,100,100)
 sky.position.set(0,-8,-6)
 sky.renderOrder=-20
 return sky
}

function cast(batches,revised){
 const table=[
  ['Iggy',-7.2,-7.8,7.65,.75,-.21,.26],
  ['Todd',.34,-6.8,6.7,.62,.10,.11],
  ['Shades',7.48,-8.2,6.65,.92,.14,-.18],
  ['Alfred',-8.96,-17.76,7.33,.53,.08,.2],
  ['Headphones',7.93,-17.72,7.75,.46,-.16,-.26],
  ['Felipe',-.25,-16.68,10.28,.14,.11,0]
 ]
 return table.map(([id,x,y,width,delay,roll,yaw],i)=>{
  const batch=batches.find(b=>b.body.name==='Dot_'+id)
  const rig=new T.Group()
  rig.name='LED · '+id
  let eyes
  for(const part of batch.parts){
   const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.06,
    transparent:part.material.transparent,opacity:part.material.opacity,side:part.material.side})
   material.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(max(0.,1.-max(0.,dot(normal,normalize(vViewPosition)))),3.);
      outgoingLight+=vec3(.14,.29,.45)*rim+.07*diffuseColor.rgb;
      #include <opaque_fragment>`)
   }
   const inst=new T.Mesh(part.geometry,material)
   if(part===batch.eyes)eyes=inst
   rig.add(inst)
  }
  batch.body.geometry.computeBoundingBox()
  const size=width*(revised?(i===5?.9:.914):1)/batch.body.geometry.boundingBox.getSize(vec()).x
  if(revised)y+=i<3?1.52:.27
  return {rig,sample(t){
   const age=t-1.37-delay
   const u=ease(age,0,.63),land=bell(age,.56,.17),wave=bell(t,3.42+.095*i,.2)
   rig.visible=age>0
   rig.position.set(x*(.83+.17*u),y+1.32-13*(1-u)+.78*land+.48*wave+.17*Math.cos(age*3.15+i),i===5?2:i<3?-1.9:-1.18)
   rig.rotation.set(-.06+.08*Math.sin(i+t*3),yaw+.19*Math.sin(3*age+i)+.42*(1-u),roll+.09*Math.sin(i+3*t)-.18*wave,'YXZ')
   const s=size*(.64+.36*u)
   rig.scale.set(s,s*(1+.1*land-.05*wave),s)
   const blink=bell(t,3.46+.103*i,.066)
   eyes.scale.y=1-.962*blink
   eyes.position.y=(1-eyes.scale.y)*batch.eyeY
  }}
 })
}

// Echo the Ilmin spark. In the last beat it settles on the punctuation.
function signature(stage,period,city,hello){
 const map=artwork(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [k,v] of [[0,'#fff'],[.09,'#fffbe8'],[.19,'#ffdf98ca'],[.43,'#f5bd4b35'],[1,'#ffad4b00']])g.addColorStop(k,v)
  c.fillStyle=g;c.fillRect(0,0,128,128)
  c.translate(64,64);c.beginPath();c.moveTo(0,-64)
  for(let i=0;i<4;i++){c.quadraticCurveTo(2,-2,64,0);c.rotate(Math.PI/2)}
  c.fillStyle='#fff';c.fill()
 })
 const end=period?.end||vec(10.54,4.39,.1)
 if(city)end.z=0 // Same plane as the printed period, including on oblique views.
 const route=hello?new T.CatmullRomCurve3([
  vec(-18,-21,4),vec(-12.4,-24.4,6),vec(-4,-26,10),vec(6.2,-24.9,10),
  vec(12.2,-19,9),vec(13.6,-6.3,7),vec(12.8,2.8,4),end
 ]):new T.CatmullRomCurve3([vec(-18,-17,1),vec(-11,-21,4),vec(-2,-23,6),
  vec(8,-21,5),vec(12,-14,3),vec(12,-4,2),end])
 const group=new T.Group();stage.add(group)
 const sparks=Array.from({length:220},(_,i)=>{
  const material=new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending})
  const o=new T.Sprite(starMaterial(material))
  o.renderOrder=4;group.add(o)
  return {o,k:i/220,seed:rnd(i,39),a:TAU*rnd(i,67)}
 })
 const flight=city&&crossing(city,stage,group,sparks,route)
 return {map,sample(t){
  if(period)period.dot.visible=t>=4-1e-7
  if(flight)return flight.sample(t)
  group.visible=t>2.38&&(!period||t<4+8/30)
  if(!group.visible)return
  for(const {o,k,seed,a} of sparks){
   const age=t-2.38-.58*k
   o.visible=age>0&&(age<1.63||k===0)
   if(!o.visible)continue
   // Keep moving through the final approach. Only the printed period stays.
   const u=period?T.MathUtils.clamp(age/1.62,0,1):0
   route.getPointAt(period?u*u*(1.67-.67*u):ease(age,0,1.63),o.position)
   const radius=k*1.49*seed
   o.position.x+=Math.cos(a)*radius;o.position.y+=Math.sin(a)*radius
   o.scale.setScalar(k===0?3.5+3.75*bell(t,4.01,.12):.26+.57*seed)
   o.material.opacity=period?(k===0?1:(1-k)*.61)*(1-ease(t,4.035,4+8/30)):k===0?1-.77*ease(t,4.1,4.57):(1-k)*.54
  }
 },restore(){flight?.hide()},dispose(){flight?.dispose();map.dispose();for(const {o} of sparks)o.material.dispose()}}
}

export function makeFinale(screens,batches,revised=false,yaw=null,sixth=false,people=null,seventh=false,hello=false,close=false){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera(),resolution=new T.Vector2()
 scene.background=new T.Color(ink)
 const stage=new T.Group();stage.position.set(-5.65,54,2.74);stage.rotation.y=-.806
 if(yaw!=null){stage.position.fromArray(STAR_ORIGIN);stage.rotation.y=yaw}
 scene.add(stage)
 const sky=galaxy(revised)
 const mark=plane(artwork(1280,1280,c=>{
  c.scale(1280/360,1280/360);c.translate(-178,-178);c.fillStyle='#fff';c.fill(new Path2D(blossom.path))
 }),1,1)
 // Keep the airborne grains in the same colour space across the cut.
 let knot,bridge
 if(seventh){
  bridge=new T.Group()
  bridge.position.copy(stage.position);bridge.quaternion.copy(stage.quaternion)
  bridge.renderOrder=2000;bridge.visible=false;people.add(bridge)
  knot=makeKnot(bridge,true)
 }
 const line1=hello?title('Every dot',true):title('Connect')
 const line2=hello?title('says hello.',true):title('the dots.')
 const friends=hello?[]:cast(batches,revised)
 const crowd=hello?makeCrowd(batches,stage,close):null
 const period=revised?punctuation(line2):null
 if(period)stage.add(period.dot)
 const light=signature(stage,period,sixth?(people??screens.Ilmin.mesh.parent):null,hello)
 const iris=hello?makeIris(light.map,close):null
 const dotWorld=vec()
 let finalFrame,face
 stage.add(sky,mark,line1,line2,...friends.map(f=>f.rig))
 const ambient=new T.HemisphereLight(0xcfe6ff,0xc2a4f4,1.26)
 stage.add(ambient)
 for(const [x,y,z,c,power] of [[-18,18,23,0xfff3df,2.22],[19,3,12,0x94eaff,1.5],[2,10,-22,0x9fd8ff,3.5]]){
  const l=new T.DirectionalLight(c,power)
  l.position.set(x,y,z);stage.add(l,l.target)
 }
 const ilmin=sixth?ilminSky(sky.material.map):secondary()
 const target=new T.WebGLRenderTarget(4,4,{samples:4})
 const display=new T.ShaderMaterial({side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2,
  uniforms:{content:{value:target.texture},inkFloor:{value:0}},
  vertexShader:`varying vec4 clip;void main(){
   clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;
  }`,
  fragmentShader:`uniform sampler2D content;uniform float inkFloor;varying vec4 clip;void main(){
   gl_FragColor=texture2D(content,clip.xy/clip.w*.5+.5);
   if(inkFloor>0.)gl_FragColor.rgb=max(gl_FragColor.rgb,vec3(.000607,.002125,.008023)*inkFloor);
   #include <colorspace_fragment>
  }`
 })
 let active=false
 function apply(t,renderer,camera,n){
  active=true
  if(hello){finalFrame=n;t=(n-1830)/30}
  sky.material.opacity=ease(t,MATCH,1.91)
  sky.rotation.z=.033*Math.sin(t*.71)
  if(sixth)ilmin.uniforms.angle.value=sky.rotation.z
  const up=ease(t,1.12,2.41)
  mark.position.y=20.92*up
  mark.scale.setScalar(6.32+.26*up)
  if(knot){
   bridge.visible=t<34/30
   knot.apply(1740+t*30,mark,renderer)
   display.uniforms.inkFloor.value=1-ease(t,MATCH,34/30)
  }
  for(const [i,line] of [line1,line2].entries()){
   const u=ease(t,2.01+.145*i,2.45+.145*i)
   line.visible=u>0
   line.position.y=12.2-i*6.25-2.75*(1-u)
   line.material.opacity=u
  }
  for(const f of friends)f.sample(t)
  light.sample(t)
  camera.updateMatrixWorld(true)
  if(hello){
   stage.updateMatrixWorld(true)
   face=crowd.apply(n,camera)
   dotWorld.copy(period.end).applyMatrix4(stage.matrixWorld)
  }
  eye.copy(camera,false);eye.updateMatrixWorld(true)
  renderer.getDrawingBufferSize(resolution)
  target.setSize(resolution.x,resolution.y)
  const prior=renderer.getRenderTarget()
  try{renderer.setRenderTarget(target);renderer.render(scene,eye)}
  finally{renderer.setRenderTarget(prior)}
  screens.Donga.mesh.material=display
  ilmin.uniforms.clock.value=t;screens.Ilmin.mesh.material=ilmin
 }
 function restore(){
  if(!active)return
  active=false
  if(bridge)bridge.visible=false
  light.restore()
  for(const s of [screens.Donga,screens.Ilmin])s.mesh.material=s.material
 }
 function outro(renderer){
  if(iris&&active)iris.draw(renderer,finalFrame,eye,face,dotWorld)
 }
 return {apply,restore,outro,dispose(){
  iris?.dispose();crowd?.dispose()
  restore();knot?.dispose();bridge?.removeFromParent();light.dispose();period?.dot.geometry.dispose();period?.dot.material.map.dispose();period?.dot.material.dispose();target.dispose();display.dispose()
  if(!sixth)ilmin.uniforms.image.value.dispose()
  ilmin.dispose()
  for(const o of [sky,mark,line1,line2]){o.geometry.dispose();o.material.map.dispose();o.material.dispose()}
  for(const f of friends)for(const part of f.rig.children)part.material.dispose()
 }}
}
