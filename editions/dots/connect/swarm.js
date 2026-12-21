import * as T from 'three'
import {route,ease,sidewalkShift} from './routes.js'
import {flightTime} from './revision/timing.js'
import {makeDust} from './revision/dust.js'
import {makeWelcome} from './revision/welcome.js'
import {makeExtension} from './revision/extension.js'
import {makeRelay} from './revision/relay.js'
import {makePanels} from './panels.js'
import {makeRooftop} from './r7/roof.js'
import {bronze} from './r7/bronze.js'
import {makePalm} from './r6/palm.js'
import {roofEntry} from './r6/timing.js'
import {ascent} from './r6/program.js'
import {makeStardust} from './r6/stardust.js'
import {makeEncounters} from './r10/encounters.js'
import {makeGesture} from './r6/gesture.js'
import {makeRoof} from './r5/roof.js'
import {makeSelfie} from './r5/selfie.js'
import {makeRise5} from './r5/dust.js'
import {throwTime,titleYaw} from './r5/program.js'
import {makeBurst} from './r4/burst.js'
import {makeAstral} from './r4/astral.js'
import {burst,cut,resume} from './r4/timing.js'
import {makeWaves} from './r3/waves.js'
import {makeStars as makeAstra} from './r3/stars.js'
import {makeWelcome as makeCaress} from './r3/welcome.js'
import {makeToss} from './r3/toss.js'
import {makeNorth} from './r3/north.js'
import {makeDust as makeRise} from './r3/dust.js'
import {firstToss,firstRoof} from './r3/timing.js'
import {makeStars} from './stars.js'
import {makePrologue} from './prologue.js'
import {makeFinale,MATCH} from './finale.js'
import {makeConstellation} from './constellation.js'
import {makeLandmarks} from './landmarks.js'
import {makeMontage} from './montage.js'
import {makeGreetings} from './greetings.js'
import variants from './variants.json' with {type:'json'}

const colors={Felipe:0x62cfff,Todd:0xbfff58,Alfred:0xffda53,Iggy:0xff6ddd,Headphones:0xff76b7,Shades:0x71faff}
const vec=()=>new T.Vector3()
const SEG=19
// One short, warm reflection where the visitor meets the raised palm.
function contact(people){
 const image=document.createElement('canvas')
 image.width=image.height=128
 const c=image.getContext('2d')
 const glow=c.createRadialGradient(64,64,0,64,64,64)
 glow.addColorStop(0,'#fff');glow.addColorStop(.12,'#fffdd3');glow.addColorStop(.36,'#ffb93a88');glow.addColorStop(1,'#ff912000')
 c.fillStyle=glow;c.fillRect(0,0,128,128)
 c.fillStyle='#fffde3';c.translate(64,64)
 c.beginPath();c.moveTo(0,-61)
 for(let i=0;i<4;i++){
  c.quadraticCurveTo(3,-3,61,0)
  c.rotate(Math.PI/2)
 }
 c.fill()
 const tex=new T.CanvasTexture(image)
 const motes=Array.from({length:9},()=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,blending:T.AdditiveBlending}))
  o.visible=false;people.add(o);return o
 })
 function sample(t){
  for(const [i,s] of motes.entries()){
   const u=(t-3.965-.011*i)/.57
   s.visible=u>=0&&u<1
   if(!s.visible)continue
   const a=i*2.4,r=i===0?0:(.25+.24*(i%3)/2)*(1-(1-u)**3)
   s.position.set(-84.21+.53*r*Math.cos(a),1.575+r*Math.sin(a)+u*.08,-125.102+.84*r*Math.cos(a))
   s.scale.setScalar((i===0?.31:.083)*Math.min(1,u*12)*(1-u))
   s.material.rotation=i+.9*u
   s.material.opacity=1-u*u
  }
 }
 return {sample,dispose(){tex.dispose();for(const s of motes){s.material.dispose();s.removeFromParent()}}}
}
// Camera-facing tapered strips. The GPU widens the faint halo independently
// of resolution. Depth test is left enabled so roofs and bodies occlude them.
// The two crossing flyers skim Felipe's cheeks in T04. Route them
// around his silhouette, with the same clearance for the luminous wake.
function clearFace(p,id,n){
 if(n>906&&n<947&&(id===47||id===12)){
  const w=ease(n,906,922)*(1-ease(n,931,947))
  if(id===47)p.x-=4*w
  else p.y+=2.6*w
 }
}
function trails(flights){
 const geo=new T.BufferGeometry(),indices=[],n=flights.length*(SEG+1)*2
 function attribute(key,size){
  const a=new T.BufferAttribute(new Float32Array(n*size),size)
  geo.setAttribute(key,a)
  return a
 }
 const pos=attribute('position',3),delta=attribute('tangentPath',3),tint=attribute('trailColor',3)
 const param=attribute('section',3)
 for(const a of [pos,delta,param])a.setUsage(T.DynamicDrawUsage)
 let v=0
 for(const actor of flights){
  const rgb=new T.Color(colors[actor.color])
  for(let j=0;j<=SEG;j++){
   for(let k=0;k<2;k++)tint.setXYZ(v+k,rgb.r,rgb.g,rgb.b)
   if(j<SEG)indices.push(v,v+1,v+2,v+1,v+3,v+2)
   v+=2
  }
 }
 geo.setIndex(indices)
 const guard=new T.Vector4()
 const material=new T.ShaderMaterial({
  uniforms:{guard:{value:guard}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`
   attribute vec3 tangentPath, trailColor, section;
   uniform vec4 guard;
   varying vec3 clip;
   varying vec3 col; varying vec2 uv2d;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 d=mat3(modelViewMatrix)*tangentPath;
    vec2 along=p.xy*d.z-d.xy*p.z;
    p.xy+=vec2(-along.y,along.x)/max(.0001,length(along))*section.x*section.y;
    gl_Position=projectionMatrix*p;
    clip=gl_Position.xyw;
    col=trailColor;uv2d=section.xz;
   }`,
  fragmentShader:`
   uniform vec4 guard;
   varying vec3 clip;
   varying vec3 col; varying vec2 uv2d;
   void main(){
    float u=abs(uv2d.x);
    float line=exp(-200.*u*u);
    float glow=exp(-6.*u*u);
    float gain=1.;
    if(guard.w>0.){
     float r=length((clip.xy/clip.z-guard.xy)*vec2(guard.z,1.));
     gain=mix(.025,1.,smoothstep(.86*guard.w,1.66*guard.w,r));
    }
    gl_FragColor=vec4(mix(col,vec3(1.),.36*line),(.65*line+.36*glow)*uv2d.y*gain);
   }`
 })
 material.forceSinglePass=true
 const mesh=new T.Mesh(geo,material)
 mesh.name='Connect · light trails';mesh.frustumCulled=false;mesh.visible=false
 const a=vec(),b=vec(),d=vec()
 function sample(time,frame,camera,n){
  guard.set(0,0,0,0)
  if(frame>=648&&frame<736){
   camera.updateMatrixWorld(true)
   const hero=flights.find(o=>o.path.hero).path
   hero.point(time,a).applyMatrix4(camera.matrixWorldInverse)
   const dist=-a.z
   a.applyMatrix4(camera.projectionMatrix)
   const k=camera.projectionMatrix.elements
   guard.set(a.x,a.y,k[5]/k[0],k[5]*hero.scale(time)*.32/dist)
  }
  let i=0
  for(const {path} of flights){
   const t=flightTime(path,time,frame)
   const fade=ease(t,path.start,path.start+.13)*(1-ease(t,path.arrival-.71,path.arrival-.05))
   const span=path.hero?.36:.255
   path.point(t,a);clearFace(a,path.id,n)
   for(let j=0;j<=SEG;j++){
    const u=j/SEG
    const delay=span*(u+1/SEG)
    path.point(t-delay,b);clearFace(b,path.id,n-30*delay)
    d.subVectors(a,b)
    const w=fade*(path.hero?2.6:1.25)*(.9-.67*u)
    for(const side of [-1,1]){
     pos.setXYZ(i,a.x,a.y,a.z);delta.setXYZ(i,d.x,d.y,d.z)
     param.setXYZ(i,side,w,fade*(1-u)**1.4*(path.hero?1:frame==null?.83:.60))
     i++
    }
    a.copy(b)
   }
  }
  for(const a of [pos,delta,param])a.needsUpdate=true
  mesh.visible=true
 }
 return {mesh,sample,dispose(){mesh.removeFromParent();geo.dispose();material.dispose()}}
}

export function connect(batches,people,screens){
 const actors=[],times=new Map(),parts=new Map(),panels=makePanels(screens)
 const greet=makeGreetings(people)
 const moves=[[78,'Disaster_Woman01__palm',1],[79,'Disaster_Man01__cradle',0]].map(([id,name,i])=>{
  const actor=people.getObjectByName(name),k=i*16+12
  return {actor,k,origin:actor.instanceMatrix.array[k],shift:sidewalkShift(id)}
 })
 function shiftPeople(enabled){
  for(const {actor,k,origin,shift} of moves){
   actor.instanceMatrix.array[k]=origin+(enabled?shift:0)
   actor.instanceMatrix.needsUpdate=true
  }
 }
 const m=new T.Matrix4(),p=vec(),q=new T.Quaternion(),s=vec()
 for(const batch of batches){
  if(!batch.body.name.startsWith('Dot_'))continue
  for(const part of batch.parts)parts.set(part,part.frustumCulled)
  batch.motion.forEach(({id},index)=>{
   m.fromArray(batch.rest,index*16).decompose(p,q,s)
   const path=route(id,batch.kinds[index][1],p.clone(),variants[id])
   times.set(id,path.arrival)
   actors.push({batch,index,path,color:batch.body.name.slice(4)})
  })
 }
 if(actors.length!==192||times.size!==192)throw Error('Unexpected Connect cast')
 const fx=trails(actors)
 const sparkle=contact(people)
 people.add(fx.mesh)
 const bq=new T.Quaternion(),tmp=new T.Matrix4(),tweak=new T.Matrix4(),e=new T.Euler(0,0,0,'YXZ')
 const key=new T.DirectionalLight(0xfff3dd,1.12)
 key.position.set(-30,45,27);key.visible=false;people.add(key)
 const fill=new T.PointLight(0xffecd1,0,2.55,2)
 fill.position.set(-83.83,1.89,-125.38);fill.visible=false;people.add(fill)
 const arrival=id=>times.get(id)
 const stars=makeStars(screens.Donga)
 const lead=actors.find(a=>a.path.hero)
 let encounters
 let prologue,montage,landmarks,constellation,finale
 let dust,extension,welcome,relay,signature
 let waves,astra,caress,toss,north,rise
 let fan,skyTurn,rising,roof,grip,signature5
 let stardust,gesture,palm,roof6,signature6,rising6
 let fan7,cloud7,roof7,cast7,signature7,rising7,signature8,signature9,roof9
 const roofParts=batches.filter(b=>b.motion[0].id>=1010&&b.motion[0].id<1016).flatMap(b=>b.parts)
 const masked=new Map()
 const arrivalFacing=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(-11,1.2,-10),new T.Vector3(),new T.Vector3(0,1,0)))
 function apply(t,renderer,camera,frame,master,output,fifth=false,n,seven,eight,nine,ten,eleven,twelve,a2){
  const frog=ten>=1164&&ten<1272,selfie=ten>=1317&&ten<1449
  const seventh=seven!=null
  const sixth=n!=null,drifting=sixth&&n>=886&&n<1110
  const fourth=output!=null,firing=fourth&&output>=burst&&output<cut
  const third=master!=null,opening=third&&master<120,passing=third&&master>=firstToss&&master<firstRoof
  const revised=frame!=null,landing=revised&&frame>=736&&frame<870
  if(revised){
   extension??=makeExtension(people)
   extension.apply(Math.max(0,frame))
  }
  // Bring up the exterior fill before the cut, including both light types
  // in the earlier pass so there is no new city shader at the burst.
  key.visible=true;key.intensity=1.12*ease(t,-1.7,-.22)
  fill.visible=true;fill.intensity=0
  const endCard=t>=24+MATCH-1e-7
  if(opening){
   waves??=makeWaves(people,screens)
   waves.apply(master,camera,fourth&&master<55,sixth)
  }else if(!endCard){
   panels.apply(Math.min(5,Math.max(-9,t)))
   if(third){
    astra??=makeAstra(screens.Donga)
    astra.apply(t,renderer,camera,fifth,sixth?screens.Ilmin:null,ten>=635&&ten<775?ten-635:undefined)
   }else stars.apply(t,renderer,camera,revised)
  }
  if(!landing)greet.apply(t>=13&&t<13+5/30?13:t,arrival)
  shiftPeople(true)
  if(!firing&&!drifting)fx.sample(t,frame,camera,fifth?output:null)
  sparkle.sample(revised?-1:t)
  fill.intensity=(revised&&t<5?0:ease(t,3.6,4))*(.63+1.3*Math.exp(-((t-4.09)**2)/.009))
  for(const o of parts.keys())o.frustumCulled=false
  const clock=t
  for(const {batch,index,path} of actors){
   const t=flightTime(path,clock,frame)
   const {id,start,arrival:end,phase,hero}=path
   batch.body.getMatrixAt(index,m)
   m.decompose(p,q,s)
   const fly=1-ease(t,end-.51,end)
   const face=1-ease(t,end-.67,end-.03)
   const u=t-start
   const pulse=Math.sin(phase+u*6)
   e.set(-.08+Math.sin(u*4+phase)*.145,hero?-.78-1.63*ease(t,1.28,2.02):-.69+.57*pulse,
     Math.sin(u*5+phase)*.26)
   bq.setFromEuler(e)
   q.slerp(bq,face)
   if(hero&&fourth&&output>=cut&&output<resume)q.slerp(arrivalFacing,1-ease(output,cut+6,resume-4))
   // Use one rigid delta for body, accessories and the already blinking eyes.
   const nod=ease(t,end-.03,end+.14)*(1-ease(t,end+.14,end+.39))
   bq.setFromEuler(e.set(.22*nod,0,nod*(id%2?.16:-.16)))
   q.multiply(bq)
   path.point(t,p).lerp(vec().setFromMatrixPosition(m),1-fly)
   if(fifth)clearFace(p,id,output)
   p.x+=sidewalkShift(id)*(1-fly)
   p.y-=nod*.039
   if(hero){
    const greet=ease(t,3.54,4.01)
    q.multiply(bq.setFromEuler(e.set(.085*greet,.83*greet+.10*ease(t,4.22,4.83),-.13*greet)))
   }
   s.multiplyScalar(path.scale(t)*(revised&&hero?1+.20*ease(frame,718,735):1))
   tweak.compose(p,q,s).multiply(m.invert())
   for(const part of batch.parts){
    part.getMatrixAt(index,tmp)
    part.setMatrixAt(index,tmp.premultiply(tweak))
    part.instanceMatrix.needsUpdate=true
   }
  }
  if(firing||(fourth&&output>=cut-14&&output<cut+16)){
   const burstRig=seventh?(fan7??=makeBurst(people,batches,true)):(fan??=makeBurst(people,batches))
   if(firing)burstRig.apply(output,renderer,fifth,sixth)
   burstRig.grade(output,fifth)
  }
  let point
  if(passing){
   if(!fifth){
    toss??=makeToss(people,batches,fill)
    toss.apply(master-firstToss,camera)
   }
  }else if(landing&&third){
   caress??=makeCaress(people,lead,fill)
   point=caress.apply(frame,ten!=null)
  }else if(landing){
   welcome??=makeWelcome(people,lead,fill)
   point=welcome.apply(frame)
  }else if(t>=13+5/30-1e-7){
   landmarks??=makeLandmarks(people,batches,fill)
   landmarks.apply(t-13)
   if(sixth&&n>=1454&&n<=1501){
    palm??=makePalm(people,batches,fill)
    palm.apply(n)
   }
   if(endCard&&nine!=null){
    signature9??=makeFinale(screens,batches,true,titleYaw,true,people,true,true,true)
    signature9.apply(t-24,renderer,camera,eight)
   }else if(endCard&&eight!=null){
    signature8??=makeFinale(screens,batches,true,titleYaw,true,people,true,true)
    signature8.apply(t-24,renderer,camera,eight)
   }else if(endCard&&seventh){
    signature7??=makeFinale(screens,batches,true,titleYaw,true,people,true)
    signature7.apply(t-24,renderer,camera)
   }else if(endCard&&sixth){
    signature6??=makeFinale(screens,batches,true,titleYaw,true,people)
    signature6.apply(t-24,renderer,camera)
   }else if(endCard&&fifth){
    signature5??=makeFinale(screens,batches,true,titleYaw)
    signature5.apply(t-24,renderer,camera)
   }else if(endCard&&revised){
    signature??=makeFinale(screens,batches,true)
    signature.apply(t-24,renderer,camera)
   }else if(endCard){
    finale??=makeFinale(screens,batches)
    finale.apply(t-24,renderer,camera)
   }else if(t>=18&&revised&&!third){
    dust??=makeDust(people,batches)
    dust.apply(t-18,renderer)
   }else if(t>=18&&!third){
    constellation??=makeConstellation(people,batches)
    constellation.apply(t-18,renderer)
   }
  }else if(t>=5){
   montage??=makeMontage(people,actors,fill)
   montage.apply(t-5)
   if(selfie){
    // The R10 reaction has its own exposure and handset.
    people.getObjectByName('Connect · responses').children[0].visible=false
    fill.intensity=.89
   }else if(fifth&&output>=1200&&output<1254){
    grip??=makeSelfie(people)
    grip.apply(output)
   }
  }
  if(third){
   north??=makeNorth(people,batches,fill)
   if(seventh&&seven>=1506&&seven<=1554){
    cast7??=bronze(people)
    cast7.apply(seven)
   }
   north.apply(frame)
   if(t>=18&&!endCard){
    if(seventh){
     rising7??=makeRise5(people,batches,ascent,true)
     rising7.apply(t-18,renderer,output)
    }else if(sixth){
     rising6??=makeRise5(people,batches,ascent)
     rising6.apply(t-18,renderer,output)
    }else if(fifth){
     rising??=makeRise5(people,batches)
     rising.apply(t-18,renderer,output)
    }else if(fourth){
     skyTurn??=makeRise(people,batches,makeAstral)
     skyTurn.apply(t-18,renderer,output)
    }else{
     rise??=makeRise(people,batches)
     rise.apply(t-18,renderer)
    }
   }
  }
  if(t< -9&&!opening){
   prologue??=makePrologue(people,screens.Ilmin,actors.find(a=>a.path.hero))
   prologue.apply(fifth?(throwTime(output)-195)/30:t+21,renderer,revised,fifth,sixth)
  }
  if(!frog&&!selfie&&!drifting&&revised&&frame>=632&&frame<(third?1067:1086)&&(!fourth||output>=cut+12)){
   relay??=makeRelay(people,lead)
   relay.apply(frame,camera,point,third)
  }
  if(sixth){
   if(n<roofEntry)for(const part of roofParts){
    masked.set(part,part.visible)
    part.visible=false
   }
   if(seventh&&seven>=1407&&seven<=1505){
    const wave=nine!=null?(roof9??=makeRooftop(people,batches,fill,true)):(roof7??=makeRooftop(people,batches,fill))
    wave.apply(seven,camera)
   }else{
    roof6??=makeRoof(people,batches,fill,true)
    roof6.apply(output,camera)
   }
   if(drifting){
    const cloud=seventh?(cloud7??=makeStardust(people,actors,true)):(stardust??=makeStardust(people,actors))
    cloud.apply(n,t,frame,camera,renderer,point)
   }
   if(n>=1155&&n<1200){
    gesture??=makeGesture(people,batches,fill)
    gesture.apply(n,camera)
   }
  }else if(fifth){
   roof??=makeRoof(people,batches,fill)
   roof.apply(output,camera)
  }
  if(ten!=null){
   encounters??=makeEncounters({people,batches,actors,lead,fill})
   encounters.apply(ten,camera,renderer,eleven!=null,twelve!=null,a2)
  }
 }
 function restore(){
  encounters?.restore()
  signature9?.restore();roof9?.restore();signature8?.restore();fan7?.restore();cloud7?.restore();roof7?.restore();cast7?.restore();signature7?.restore();rising7?.restore()
  gesture?.restore();stardust?.restore();roof6?.restore()
  for(const [part,was] of masked)part.visible=was
  masked.clear()
  palm?.restore();signature6?.restore();rising6?.restore()
  roof?.restore();grip?.restore();signature5?.restore();rising?.restore()
  fan?.restore();skyTurn?.restore();rise?.restore();north?.restore();toss?.restore();caress?.restore()
  relay?.restore();welcome?.restore();signature?.restore();dust?.restore();extension?.restore()
  finale?.restore()
  constellation?.restore()
  landmarks?.restore()
  montage?.restore()
  prologue?.restore()
  stars.restore();astra?.restore();waves?.restore()
  panels.restore();greet.restore();shiftPeople(false);fx.mesh.visible=false;key.visible=false
  sparkle.sample(-1);fill.visible=false
  for(const [part,was] of parts)part.frustumCulled=was
 }
 return {apply,restore,outro:(renderer,nine)=>(nine!=null?signature9:signature8)?.outro(renderer),dispose(){restore();encounters?.dispose();signature9?.dispose();roof9?.dispose();signature8?.dispose();fan7?.dispose();cloud7?.dispose();roof7?.dispose();cast7?.dispose();signature7?.dispose();rising7?.dispose();gesture?.dispose();stardust?.dispose();roof6?.dispose();palm?.dispose();signature6?.dispose();rising6?.dispose();roof?.dispose();grip?.dispose();signature5?.dispose();rising?.dispose();fan?.dispose();skyTurn?.dispose();rise?.dispose();north?.dispose();toss?.dispose();caress?.dispose();waves?.dispose();astra?.dispose();relay?.dispose();welcome?.dispose();signature?.dispose();dust?.dispose();extension?.dispose();finale?.dispose();constellation?.dispose();landmarks?.dispose();montage?.dispose();prologue?.dispose();stars.dispose();panels.dispose();fx.dispose();sparkle.dispose();key.removeFromParent();fill.removeFromParent()}}
}
