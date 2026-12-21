import * as T from 'three'
import {makeToss} from '../r3/toss.js'

const {smoothstep:ease}=T.MathUtils
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2))

// Keep the first three passes and the fourth catch intact. Stretch the
// compression, then spend the remaining ten frames on the full upward arc.
function tossFrame(n){
 if(n<=1390)return n-1307
 if(n<1396){
  const t=(n-1390)/6
  return 83+3*t*t*t
 }
 const t=(n-1396)/10
 return 86+13*t+5*t*(1-t)
}

// The opal fronts share one indexed primitive. The three cuts are in the
// empty gaps between glyphs in D06 local metres, including the detached ㅏ.
export function makeLetters(people){
 const sign=people.parent.getObjectByName('D06_South_DongA')
 const face=sign?.children.find(o=>o.material?.name==='opalCI')
 if(!face)throw Error('Missing D06 south opal faces')
 const source=face.geometry,idx=source.index,x=source.attributes.position
 const glyph=i=>i<.4?0:i<5.35?1:i<9.75?2:3
 const sets=[[],[],[],[]]
 for(let k=0;k<idx.count;k+=3){
  const a=idx.getX(k),b=idx.getX(k+1),c=idx.getX(k+2)
  const i=glyph(x.getX(a))
  if(glyph(x.getX(b))!==i||glyph(x.getX(c))!==i)throw Error('Split D06 triangle')
  sets[i].push(a,b,c)
 }
 if(sets.some(s=>!s.length))throw Error('Expected four D06 glyphs')
 const geometry=source.clone()
 geometry.clearGroups()
 geometry.setIndex(sets.flat())
 let offset=0
 // Fresh PBR materials avoid the shared opalCI streetOn shader, which
 // would otherwise keep the letters lit even at zero emissive intensity.
 const materials=sets.map((s,i)=>{
  geometry.addGroup(offset,s.length,i)
  offset+=s.length
  return new T.MeshStandardMaterial({name:'D06 · '+'동아일보'[i],color:0xffffff,
   roughness:.35,metalness:.08,emissive:0xfff9ee,emissiveIntensity:0,side:face.material.side})
 })
 let original
 function apply(n){
  original??={geometry:face.geometry,material:face.material}
  face.geometry=geometry;face.material=materials
  for(const [i,m] of materials.entries()){
   // T13 projects the star over each letter at N1419.55, 1422.62, 1425.42, 1428.10.
   const age=n-(1418+3*i)
   m.emissiveIntensity=ease(age,0,2)*(2.58+2.9*bell(age,2,2.2))
  }
 }
 function restore(){
  if(original)Object.assign(face,original)
  original=null
 }
 return {apply,restore,dispose(){restore();geometry.dispose();for(const m of materials)m.dispose()}}
}

// Positions in front of the six jumping bodies, in district metres.
// Pre-roll below the bottom edge gives the incoming glint a rising tail
// even when the viewer starts playback directly on the first roof frame.
const beats=[1401,1407,1410,1413,1417.5,1422.5,1428,1433,1439,1445]
const flight=new T.CatmullRomCurve3([
 [-14,67,4],[-13.85,89.3,3.9],[-13.6,100.2,3.6],
 [-12.2,107.15,2.8],[-5.4,107.6,3.9],[1.65,105.45,6.35],
 [10.4,105.95,8.1],[21.85,105.85,9.35],[33.1,106.1,10.15],[46,112,10]
].map(a=>new T.Vector3(...a)))
function sample(n,out){
 const i=Math.min(beats.length-2,Math.max(0,beats.findLastIndex(t=>t<=n)))
 const u=T.MathUtils.clamp((n-beats[i])/(beats[i+1]-beats[i]),0,1)
 flight.getPoint((i+u)/(beats.length-1),out)
 if(i>=3&&i<8)out.y+=.92*Math.sin(Math.PI*u)**2
}

// Reuse the Beacon's head and trail in place. Leave its burst, the
// landmark instance poses and the entire statue shot to landmarks.js.
function makeWave(people,fill){
 const beacon=people.getObjectByName('Connect · Beacon')
 if(!beacon?.visible)throw Error('Apply landmarks before the roof wave')
 const sprites=beacon.children.slice(0,181).map((o,i)=>({
  o,p:new T.Vector3(),s:new T.Vector3(),u:i/180,a:i*2.39996,r:(i*17%43)/43
 }))
 const lamp=new T.Vector3()
 let active=false
 function apply(n){
  if(!active){
   for(const t of sprites){
    t.p.copy(t.o.position);t.s.copy(t.o.scale)
    t.visible=t.o.visible;t.opacity=t.o.material.opacity
   }
   lamp.copy(fill.position);active=true
  }
  const fade=ease(n,1406,1408)
  const pulse=Math.max(...beats.slice(3,9).map(f=>bell(n,f,1.18)))
  for(const {o,u,a,r} of sprites){
   sample(n-6*u,o.position)
   o.visible=true
   if(u===0){
    o.scale.setScalar(3.75+.87*pulse)
    o.material.opacity=fade
    fill.position.set(o.position.x,o.position.y+4.3,o.position.z+9.2)
   }else{
    const w=.05+.62*r*u
    o.position.x+=w*Math.cos(a);o.position.y+=w*Math.sin(a);o.position.z+=w*Math.cos(.89*a)
    o.scale.setScalar(.14+.58*r*r)
    o.material.opacity=fade*(1-u)*.91
   }
  }
 }
 function restore(){
  if(!active)return
  active=false;fill.position.copy(lamp)
  for(const {o,p,s,visible,opacity} of sprites){
   o.position.copy(p);o.scale.copy(s);o.visible=visible;o.material.opacity=opacity
  }
 }
 return {apply,restore}
}

export function makeRoof(people,batches,fill,sixth=false){
 let toss,head,letters,wave
 function apply(n,camera){
  if(n>=1307&&n<1407){
   if(!toss){
    const start=people.children.length
    toss=makeToss(people,batches,fill,sixth)
    head=people.children.slice(start).find(o=>o.name==='Connect R3 · Toss')
   }
   toss.apply(tossFrame(n),camera)
   const charge=ease(n,1390,1396)*(1-ease(n,1396,1399))
   head.scale.multiplyScalar(1+.65*charge)
   fill.intensity+=10*charge
  }else toss?.restore()
  if(n>=1407){
   letters??=makeLetters(people)
   letters.apply(n)
  }else letters?.restore()
  if(n>=1407&&n<1446){
   wave??=makeWave(people,fill)
   wave.apply(n)
  }else wave?.restore()
 }
 function restore(){
  wave?.restore();letters?.restore();toss?.restore()
 }
 return {apply,restore,dispose(){restore();letters?.dispose();toss?.dispose()}}
}
