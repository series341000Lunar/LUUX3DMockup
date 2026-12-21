import handRigs from './hand-rigs.json' with {type:'json'}
import * as T from 'three'
import {ease} from './routes.js'

// Time in seconds since the beginning of the reactions, independent of playback order.
const beat=(t,x,w)=>Math.exp(-(((t-x)/w)**2))
const tau=2*Math.PI
const cycles=(t,period)=>Math.sin(t*tau/period)
const shots=[
 {id:45,from:0,end:.6,light:[-83.83,1.89,-125.38],tint:0xffecd1},
 {id:287,from:.6,end:2.4,light:[97.32,-1.68,43.98],tint:0xffefcc},
 {id:173,from:2.4,end:4.2,light:[50.95,2.15,36.45],tint:0xffc4f5},
 {id:215,from:4.2,end:6.1,light:[-84.1,2.22,-36.55],tint:0xffeddd},
 {id:143,from:6.1,end:8,light:[19.04,2.21,20.48],tint:0xffcebe}
]
const active=t=>shots.find(k=>t<k.end-1e-7)||shots.at(-1)

// Head pitch and forearm wave are applied to the existing artist-weighted meshes.
export function response(id,t){
 const shot=active(t)
 if(shot.id!==id)return null
 const u=t-shot.from
 switch(id){
 case 45:return [.14*beat(u,.21,.105)-.081*beat(u,.44,.12),.088*cycles(u,.53)*Math.sin(Math.PI*u/.6)]
 case 287:return [-.13*beat(u,.35,.24)+.225*beat(u,.97,.17)-.1*beat(u,1.32,.18),.39*cycles(u,.52)*ease(u,0,.15)*(1-ease(u,1.05,1.61))]
 case 173:return [.158*cycles(u,.45)+.035,.29*cycles(u+.12,.45)]
 case 215:return [-.17*ease(u,.1,.78)+.08*beat(u,1.34,.09),.15-.34*ease(u,0,.87)+.1*ease(u,1.55,1.88)]
 case 143:return [.22*beat(u,.49,.23)-.25*ease(u,.89,1.44),.15*beat(u,.48,.22)-.52*beat(u,.96,.26)-.13*ease(u,1,1.65)]
 }
}

function motif(mode){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=128
 const c=canvas.getContext('2d')
 c.translate(64,64)
 if(mode==='flash'){
  const r=c.createRadialGradient(0,0,0,0,0,64)
  for(const [k,c1] of [[0,'white'],[.08,'white'],[.19,'#fff5adcd'],[.35,'#72d7ff69'],[1,'#669fff00']])r.addColorStop(k,c1)
  c.fillStyle=r;c.fillRect(-64,-64,128,128)
  c.fillStyle='white';c.beginPath();c.moveTo(0,-64)
  for(let i=0;i<4;i++){c.quadraticCurveTo(3,-3,64,0);c.rotate(Math.PI/2)}
  c.fill()
 }else{
  const g=c.createLinearGradient(0,-45,0,45)
  g.addColorStop(0,'#fffceb');g.addColorStop(1,mode==='heart'?'#ff618b':'#75fffd')
  c.fillStyle=g;c.shadowColor=mode==='heart'?'#ff5277':'#76b9ff';c.shadowBlur=9
  if(mode==='heart'){
   c.beginPath();c.moveTo(0,46)
   c.bezierCurveTo(-106,-30,-26,-72,0,-26)
   c.bezierCurveTo(26,-72,106,-30,0,46);c.fill()
  }else{
   c.beginPath();c.moveTo(-25,-31);c.lineTo(36,-47);c.lineTo(36,22)
   c.lineTo(27,22);c.lineTo(27,-26);c.lineTo(-16,-14);c.lineTo(-16,34)
   c.lineTo(-25,34);c.closePath();c.fill()
   for(const [x,y] of [[-32,33],[20,20]]){
    c.beginPath();c.ellipse(x,y,17,12,-.45,0,2*Math.PI);c.fill()
   }
  }
 }
 const tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 return tex
}

export function makeMontage(people,actors,fill){
 const targets=new Map(actors.map(o=>[o.path.id,o]))
 const root=new T.Group();root.name='Connect · responses';root.visible=false;people.add(root)
 const maps={flash:motif('flash'),note:motif('note'),heart:motif('heart')}
 function sprite(mode){
  const s=new T.Sprite(new T.SpriteMaterial({map:maps[mode],transparent:true,depthWrite:false,
    blending:mode==='flash'?T.AdditiveBlending:T.NormalBlending}))
  root.add(s);return s
 }
 const flash=sprite('flash'),notes=Array.from({length:4},()=>sprite('note')),hearts=Array.from({length:7},()=>sprite('heart'))
 const m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3(),r=new T.Quaternion(),rot=new T.Euler(0,0,0,'YXZ')
 const lightColor=fill.color.clone(),lightPos=fill.position.clone()
 const phone=people.getObjectByName('Disaster_Man04__selfie')
 const phoneParts=['shell','display','lens'].map(part=>{
  const obj=people.getObjectByName('Phone_Violet_'+part)
  const rest=new T.Matrix4()
  obj.getMatrixAt(10,rest)
  if(Math.abs(rest.elements[12]+84.419)>.015)throw Error('Check the selfie phone placement')
  return {obj,rest}
 })
 const lens=phoneParts[2].obj
 lens.geometry.computeBoundingBox()
 const center=lens.geometry.boundingBox.getCenter(new T.Vector3())
 const elbow=new T.Vector3(...handRigs[phone.name].elbow)
 const pivot=new T.Matrix4().makeTranslation(elbow)
 const undoPivot=pivot.clone().invert(),local=new T.Matrix4(),delta=new T.Matrix4(),axis=new T.Matrix4()
 let posed=false
 function liftPhone(angle){
  phone.getMatrixAt(1,local)
  delta.copy(local).multiply(pivot).multiply(axis.makeRotationX(angle)).multiply(undoPivot).multiply(local.invert())
  for(const {obj,rest} of phoneParts){
   obj.setMatrixAt(10,axis.multiplyMatrices(delta,rest))
   obj.instanceMatrix.needsUpdate=true
  }
  flash.position.copy(center).applyMatrix4(axis)
  posed=true
 }
 function apply(t){
  root.visible=true
  for(const child of root.children)child.visible=false
  const shot=active(t),id=shot.id,u=t-shot.from
  const {batch,index}=targets.get(id)
  batch.body.getMatrixAt(index,m);m.decompose(p,q,s)
  fill.position.fromArray(shot.light)
  fill.color.setHex(shot.tint)
  fill.intensity=id===45?.63:.82
  let pitch=0,turn=0,roll=0,blink=0
  if(id===45){
   // Start from the exact previous high five, including the restored hover.
   const pop=beat(u,.26,.14)*ease(u,0,.12)
   p.y+=.077*pop;p.x-=.051*pop
   pitch=.21*beat(u,.38,.12);roll=.24*pop
   blink=beat(u,.33,.068)
  }else if(id===287){
   const hop=beat(u,.48,.26)+.58*beat(u,1.16,.19)
   p.x-=.075*hop;p.y+=.156*hop-.079*beat(u,.91,.15)
   turn=-.44-.23*cycles(u,.95);roll=.36*cycles(u-.09,.74)
   pitch=.26*beat(u,.91,.2)-.14*hop
   blink=beat(u,.93,.072)
  }else if(id===173){
   const bob=cycles(u-.09,.45),swing=cycles(u,.9)
   p.y+=.118*bob+.085;p.z+=.065*swing
   turn=.69+.28*swing;roll=.39*swing;pitch=-.19*bob
   s.y*=1+.078*bob
   blink=Math.max(beat(u,.48,.065),beat(u,1.38,.07))
   for(const [i,o] of notes.entries()){
    const age=(u+.12-i*.4)/.75
    if(age<=0||age>=1)continue
    o.visible=true;o.position.copy(p)
    const sign=i%2===0?1:-1
    o.position.z+=sign*(.35+.18*age)
    o.position.y+=.05+.24*age
    o.scale.setScalar(.19*Math.sin(Math.PI*age)**.48)
    o.material.rotation=-.28*sign+.24*age
   }
  }else if(id===215){
   // The miniature jumps from the handset into the portrait beside its owner.
   const hop=ease(u,.02,.77),lift=Math.sin(hop*Math.PI)
   p.x+=.43*hop;p.y+=.163*lift-.09*hop;p.z+=.285*hop
   q.setFromEuler(rot.set(.05,.2+3.13*hop,.08-.22*hop+.24*lift))
   s.multiplyScalar(1+1.55*hop-.12*lift)
   roll=-.26*ease(u,.72,1.16)+.21*ease(u,1.5,1.89)
   const burst=beat(u,1.32,.06)
   liftPhone(response(id,t)[1])
   flash.visible=burst>.001;flash.position.z-=.018
   flash.scale.setScalar(.45*burst);flash.material.opacity=burst
   fill.intensity=.89+2.25*burst
   pitch=.16*beat(u,1.53,.13)
  }else{
   const land=beat(u,.51,.19),rise=ease(u,.65,1.44)
   p.y+=.07-.125*land+.154*rise+.105*beat(u,1,.22)
   p.x+=.037*rise
   pitch=.22*land-.14*rise;turn=.35+.48*rise
   roll=.16*cycles(u,1.12)+.26*rise
   s.multiplyScalar(1-.12*land+.13*beat(u,1.27,.14))
   s.y*=1-.14*land
   blink=Math.max(beat(u,.52,.09),beat(u,1.52,.075))
   for(const [i,o] of hearts.entries()){
    const age=(u-.93-.067*i)/1.04
    if(age<0||age>1)continue
    const a=i*2.39996,r=.24+.38*age
    o.position.copy(p)
    o.position.x+=Math.cos(a)*r
    o.position.z-=.09+.08*Math.cos(a+.4)
    o.position.y+=Math.sin(a)*r*.72+.25*age
    o.material.rotation=.23*Math.cos(a)+.27*age
    o.visible=true;o.scale.setScalar((.074+.05*(i%3)*.5)*Math.sin(Math.PI*age)**.57)
   }
  }
  q.multiply(r.setFromEuler(rot.set(pitch,turn,roll)))
  m.compose(p,q,s)
  batch.body.setMatrixAt(index,m);batch.tint?.setMatrixAt(index,m)
  const h=1-.955*blink
  const e=m.elements
  for(let j=0;j<3;j++){e[12+j]+=e[4+j]*batch.eyeY*(1-h);e[4+j]*=h}
  batch.eyes.setMatrixAt(index,m)
  for(const mesh of batch.parts)mesh.instanceMatrix.needsUpdate=true
 }
 function restore(){
  if(posed){
   for(const {obj,rest} of phoneParts){obj.setMatrixAt(10,rest);obj.instanceMatrix.needsUpdate=true}
   posed=false
  }
  root.visible=false;fill.position.copy(lightPos);fill.color.copy(lightColor)
 }
 return {apply,restore,dispose(){
  root.removeFromParent()
  for(const m of Object.values(maps))m.dispose()
  for(const o of root.children)o.material.dispose()
 }}
}
