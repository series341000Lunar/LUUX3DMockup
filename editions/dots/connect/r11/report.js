import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {makeReporter} from './reporter.js'
import {makeTranscript,makeTitle} from './transcript.js'
import {yaw,pivot} from './program.js'
export {makeTitle}
const {sin,cos,PI}=Math
const ease=T.MathUtils.smoothstep
const bell=(n,c,w)=>Math.exp(-(((n-c)/w)**2))
const V=(...p)=>new T.Vector3(...p)

function bench(){
 const group=new T.Group(),geometries=new Set(),materials=new Set()
 group.name='Cheonggye · south walk'
 const timber=[0xb86d42,0xc68152,0xaf6138,0xc0774b].map(color=>new T.MeshStandardMaterial({color,roughness:.69}))
 const iron=new T.MeshStandardMaterial({color:0x25323c,roughness:.48,metalness:.46})
 const screw=new T.MeshStandardMaterial({color:0x929997,roughness:.33,metalness:.76})
 const wood=new RoundedBoxGeometry(2.34,.067,.106,3,.013)
 const head=new T.CylinderGeometry(.009,.009,.004,12)
 function add(geo,m,x,y,z,a=0){
  geometries.add(geo);materials.add(m)
  const o=new T.Mesh(geo,m);group.add(o);o.position.set(x,y,z)
  o.rotation.x=a;o.castShadow=o.receiveShadow=true;return o
 }
 function bar(x,y,z,w,h,d,angle=0){
  return add(new RoundedBoxGeometry(w,h,d,2,.007),iron,x,y,z,angle)
 }
 for(let i=0;i<4;i++){
  const z=.235-.121*i
  add(wood,timber[i],0,.426,z)
  for(const x of [-.925,.925])add(head,screw,x,.4605,z)
  const y=.56+.12*i,back=-.248-.017*i
  add(wood,timber[3-i],0,y,back,PI/2-.143)
  for(const x of [-.925,.925])add(head,screw,x,y+.003,back+.034,PI/2-.143)
 }
 for(const x of [-.925,.925]){
  bar(x,.367,0,.065,.052,.59)
  bar(x,.615,-.298,.065,.734,.048,-.143)
  bar(x,.208,-.17,.068,.385,.072,.225)
  bar(x,.208,.18,.068,.385,.072,-.225)
  bar(x,.021,0,.116,.034,.62)
  for(const z of [-.27,.27])add(head,screw,x,.039,z).scale.setScalar(1.5)
 }
 bar(0,.332,-.107,1.92,.063,.052)
 // Short contact falloff under the slats and feet, independent of sun angle.
 const surface=new T.PlaneGeometry(2,2)
 function shadow(x,y,z,a,b,opacity){
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,
   uniforms:{amount:{value:opacity}},vertexShader:'varying vec2 st; void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 st; uniform float amount; void main(){gl_FragColor=vec4(.018,.026,.052,amount*pow(max(0.,1.-dot(st,st)),2.));}'})
  const o=add(surface,m,x,y,z,-PI/2)
  o.scale.set(a,b,1);o.castShadow=o.receiveShadow=false
 }
 shadow(0,.008,.05,1.58,.68,.38)
 for(const x of [-.925,.925])shadow(x,.01,0,.2,.54,.54)
 shadow(-.22,.462,0,.41,.265,.65)
 shadow(-.17,.012,.49,.4,.26,.44)
 shadow(.8,.463,.083,.39,.17,.23)
 group.position.x=.02
 return {group,dispose(){for(const g of geometries)g.dispose();for(const m of materials)m.dispose()}}
}

function correspondent(people,parent){
 const dot=new T.Group();parent.add(dot);dot.name='R11 · Alfred'
 function piece(name){
  const src=people.getObjectByName(name)
  const m=new T.Mesh(src.geometry,src.material)
  m.name='Press · '+name;m.castShadow=m.receiveShadow=true
  dot.add(m);return m
 }
 piece('Dot_Alfred')
 const eyes=piece('Dot_Alfred_eyes')
 eyes.geometry.computeBoundingBox()
 const line=eyes.geometry.boundingBox.getCenter(V()).y
 return (f,cues)=>{
  const first=ease(f,78,85)-ease(f,123,134)
  const answer=ease(f,360,372)-ease(f,432,449)
  const speaking=cues?.speaking??(first+answer)
  const photos=cues?.photo??(ease(f,120,145)-ease(f,304,323))
  const beat=cues?.emphasis??(bell(f,82,5)+bell(f,366,5)+.71*bell(f,398,6))
  const pulse=sin(f*.49)*.48+sin(f*.17)*.52
  dot.position.set(.78+.037*sin(.061*f)-.064*speaking,1.375+.043*sin(.116*f)+.047*beat+.012*speaking*pulse,.098+.055*cos(f*.051))
  dot.rotation.set(.18-.43*photos+.12*beat-.11*pulse*speaking,
   (cues?-.52:-.743)+.205*speaking-.06*photos+.094*sin(.031*f),-.085+.082*sin(.103*f)+.105*speaking*pulse,'YXZ')
  const sy=1+.041*speaking*pulse
  const s=.221/Math.sqrt(sy)
  dot.scale.set(s,.221*sy,s)
  const blink=cues?.alfredBlink??Math.max(...[25,72,126,188,259,327,355,411,445].map(k=>bell(f,k,1.46)))
  eyes.scale.y=1-.955*blink;eyes.position.y=line*(1-eyes.scale.y)
 }
}

// Carry the travelling light across the interview. The flash catches
// Alfred's glasses, then lifts off again towards the Open Studio.
function glint(stage){
 const dot=stage.getObjectByName('R11 · Alfred')
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const g=canvas.getContext('2d'),h=g.createRadialGradient(64,64,0,64,64,64)
 for(const [p,c] of [[0,'#fff'],[.115,'#fffbe5'],[.195,'#ffdf9a93'],[.5,'#ffbe612a'],[1,'#ffb34f00']])h.addColorStop(p,c)
 g.fillStyle=h;g.fillRect(0,0,128,128)
 g.translate(64,64);g.beginPath();g.moveTo(0,-64)
 for(let i=0;i<4;i++){g.quadraticCurveTo(3,-3,64,0);g.rotate(.5*PI)}
 g.fillStyle='white';g.fill()
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const all=Array.from({length:27},(_,i)=>{
  const m=new T.SpriteMaterial({map,transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,toneMapped:false})
  const sprite=new T.Sprite(m)
  sprite.renderOrder=10;sprite.name=i?'Press · tail':'Press · spark';stage.add(sprite)
  return sprite
 })
 function apply(f){
  dot.updateMatrix()
  for(const [i,o] of all.entries()){
   const r=i/all.length,t=f-4.5*r
   const level=(1-ease(t,18,27))+ease(t,426,432)
   o.visible=t>=0&&level>0
   if(!o.visible)continue
   const arrival=t<100,u=arrival?1-ease(t,0,19):ease(t,431,449)
   o.position.set(-.67,.69,1.22).applyMatrix4(dot.matrix)
   o.position.x-=u*(arrival?.96:1.37)-Math.sin(PI*u)*.44
   o.position.y+=1.58*u+.009*Math.sin(2.4*i)
   o.position.z+=.19*u
   o.scale.setScalar(i?.035*(1-r):.224+.12*bell(t,19,3)+.11*bell(t,432,3))
   o.material.opacity=level*(1-r)**1.7
  }
 }
 return {apply,dispose(){map.dispose();for(const o of all)o.material.dispose()}}
}

export function makeFieldReport(people,spatial){
 const stage=new T.Group();stage.name=spatial?'R12 · Cheonggye interview':'R11 · Cheonggye interview';stage.visible=false
 stage.position.fromArray(spatial?.pivot??pivot);stage.rotation.y=spatial?.yaw??yaw
 const chair=bench(),reporter=makeReporter({people}),animate=correspondent(people,stage)
 reporter.root.position.x=-.22
 stage.add(chair.group,reporter.root)
 people.add(stage)
 const text=spatial?spatial.makeGlass():makeTranscript()
 // Match the number and type of the two lights active in the adjoining
 // crowd shots to avoid first-use compilation of the whole street.
 const key=new T.PointLight(0xfff3e2,3.18,4,2)
 const bounce=new T.DirectionalLight(0xfff5df,.91)
 bounce.position.set(-2,4,3);bounce.target=stage
 key.position.set(.23,2.6,1.58);stage.add(key,bounce)
 const relay=glint(stage)
 const roof=[]
 people.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('Rooftop_'))roof.push(o)})
 function render(renderer,camera,f,draw){
  const previous=roof.map(o=>o.visible)
  for(const part of roof)part.visible=false
  stage.visible=true
  try{
   const cues=spatial?.cues(f)
   reporter.apply(f,cues);animate(f,cues);relay.apply(cues?.flashFrame??f)
   const result=draw()
   if(spatial){
    const flash=stage.getObjectByName('Press · spark')
    const focus=flash.visible?flash.getWorldPosition(V()):stage.getObjectByName('R11 · Alfred').localToWorld(V(-.67,.69,1.22))
    text.draw(renderer,f,camera,focus)
   }else text.draw(renderer,f)
   return result
  }finally{
   reporter.restore()
   stage.visible=false
   roof.forEach((o,i)=>{o.visible=previous[i]})
  }
 }
 return {render,dispose(){stage.removeFromParent();reporter.dispose();chair.dispose();text.dispose();key.dispose();bounce.dispose();relay.dispose()}}
}
