import * as T from 'three'
import {starMaterial} from './star-quality.js'
import {ease} from './routes.js'

const point=(...coords)=>new T.Vector3(...coords)
const bell=(t,c,w)=>Math.exp(-(((t-c)/w)**2))
const arc=(x,a,b)=>Math.sin(Math.PI*T.MathUtils.clamp((x-a)/(b-a),0,1))
const tau=2*Math.PI

// A single warm glint passes from the open studio, across the parapet,
// then to the palm. All distances are in district meters, all times in frames.
function makeLight(group){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 const c=canvas.getContext('2d')
 const g=c.createRadialGradient(96,96,0,96,96,96)
 for(const [stop,color] of [[0,'white'],[.08,'#fffbe9'],[.19,'#ffdc9ad7'],[.48,'#ff974b46'],[1,'#ff748500']])g.addColorStop(stop,color)
 c.fillStyle=g;c.fillRect(0,0,192,192)
 c.translate(96,96)
 c.fillStyle='white';c.beginPath();c.moveTo(0,-94)
 for(let j=0;j<4;j++){c.quadraticCurveTo(2.7,-2.7,94,0);c.rotate(Math.PI/2)}
 c.fill()
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 function star(){
  const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,blending:T.AdditiveBlending}))
  starMaterial(o.material);o.renderOrder=7;group.add(o)
  return o
 }
 const head=star()
 const trail=Array.from({length:180},(_,i)=>({o:star(),u:(i+1)/180,a:i*2.39996,r:(i*17%43)/43}))
 const burst=Array.from({length:58},(_,i)=>({o:star(),a:i*2.39996,r:.21+.79*((i*61)%67)/67}))
 const path=(...points)=>new T.CatmullRomCurve3(points.map(a=>point(...a)))
 const paths=[
  path([-16.9,2.85,-4.68],[-16,2.65,-3.8],[-14.77,2.5,-2.36],[-13.62,2.24,-1.57],[-13.95,3.1,-.98],[-14.6,6,-.6]),
  path([-16,112,1],[-11.3,105.3,3],[-4,105.7,4],[3.1,102.5,6.4],[12.5,103,8],[23.5,103,9],[35,102.6,9.4],[46,112,10]),
  path([-77,20.1,-163.4],[-74.75,18.4,-163.9],[-73.78,17.12,-163.6],[-73.18,16.11,-163.75],[-72.24,15.49,-164.01])
 ]
 function sample(f){
  const idx=f<51?0:f<96?1:2
  const curve=paths[idx],start=[14,51,96][idx],end=[50,95,120][idx]
  const t=T.MathUtils.clamp((f-start)/(end-start),0,1)
  const fade=ease(f,start,start+3)*(1-ease(f,end-1,end+6))
  const width=[.55,4.3,.93][idx]
  const hit=bell(f,120,3.5)
  curve.getPoint(t,head.position)
  head.visible=fade>.002||hit>.002
  head.material.opacity=Math.max(fade,hit)
  head.scale.setScalar(width*(.9+.16*Math.sin(12*t))+hit*.54)
  for(const {o,u,a,r} of trail){
   const age=u*(idx===1?.32:.51)
   o.visible=fade>.002&&age<t
   if(!o.visible)continue
   curve.getPoint(t-age,o.position)
   const w=width*(.012+.17*r*u)
   o.position.x+=Math.cos(a)*w
   o.position.y+=Math.sin(a)*w
   o.position.z+=Math.cos(a*.89)*w
   o.material.opacity=fade*(1-u)*.92
   o.scale.setScalar(width*(.034+.14*r*r))
  }
  for(const {o,a,r} of burst){
   const age=(f-118-4*r)/34
   o.visible=age>0&&age<1
   if(!o.visible)continue
   const dist=(.55+3.1*r)*(1-(1-age)**2.25)
   const phi=a+.85*age
   o.position.set(-72.24+Math.cos(phi)*dist,15.49+Math.sin(phi)*dist+age*.88,-163.9+.54*Math.cos(a*2.7)*dist)
   o.scale.setScalar((.074+.30*r)*Math.sin(Math.PI*age)**.58)
   o.material.opacity=1-age*.55
  }
 }
 return {sample,dispose(){map.dispose();group.traverse(o=>o.material?.dispose())}}
}

export function makeLandmarks(people,batches,fill){
 const group=new T.Group()
 group.name='Connect · Beacon';group.visible=false;people.add(group)
 const fx=makeLight(group)
 const props=batches.filter(o=>!o.kinds)
 if(props.length!==16)throw Error('Expected six studio, six rooftop and four plaza visitors')
 const m=new T.Matrix4(),p=point(),s=point(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ')
 const tmp=new T.Quaternion()
 const rawColor=fill.color.clone(),rawPos=fill.position.clone(),rawDistance=fill.distance
 const original=new Map()
 const jump=Array.from({length:6},(_,i)=>[58,63,69,75,81,88][i])
 const anchors=[
  [-19.8,2.55,1.62],[-18.71,2.78,-.2],[-17.21,3.25,-2.65],[-16.9,2.85,-4.68]
 ].map(a=>point(...a))
 const loop=new T.CatmullRomCurve3(anchors)
 let active=false
 function apply(seconds){
  const raw=seconds*30,nearest=Math.round(raw)
  const f=Math.abs(raw-nearest)<1e-6?nearest:raw
  active=true;group.visible=true
  fx.sample(f)
  const studio=f<51,roof=!studio&&f<96
  fill.color.setHex(studio?0xffefdc:roof?0xffe4b0:0xffbd72)
  fill.distance=studio?12:roof?46:13
  fill.intensity=studio?20:roof?320:14+29*bell(f,120,5)
  if(studio)fill.position.set(-19,4.4,.29)
  else if(roof)fill.position.set(-17+60*ease(f,51,95),111,12)
  else fill.position.set(-73.38,15.17,-161.46)
  for(const {body,parts,rest,motion,eyes,eyeY} of props){
   const id=motion[0].id,level=Math.floor((id-1000)/10),i=id%10
   if(level!==(studio?0:roof?1:2))continue
   let blink=0
   for(const o of parts){
    if(!original.has(o))original.set(o,{cull:o.frustumCulled,data:o.instanceMatrix.array.slice()})
    o.frustumCulled=false
   }
   m.fromArray(rest).decompose(p,q,s)
   if(studio){
    const u=ease(f,5,27),up=arc(f,9+i*2,35+i*2)
    p.y+=.29*up
    q.setFromEuler(e.set(.08-.27*up,-.81+(.25-i*.08)*Math.sin(f*.15+i),.22*Math.sin(i+f*.21)))
    blink=bell(f,15+i*4,1.35)
    if(i===2){
     loop.getPoint(u,p)
     p.y+=.31*arc(f,5,27)+.13*Math.sin((f-26)*.25)*u
     q.setFromEuler(e.set(-.34+.43*u,-1.06+.51*u+.31*Math.sin((f-5)*.142),.12-.49*arc(f,6,24)))
     s.multiplyScalar(.82+.18*u)
     blink=bell(f,17,1.1)+bell(f,41,1.44)
    }
    if(i===3){
     p.x-=.59*up;p.z-=.51*up
     q.setFromEuler(e.set(.09,-1.59-.35*u,-.26*Math.cos(.28*f)))
    }
   }else if(roof){
    // Preserve each character's parapet contact and cast one traveling wave.
    const u=f-jump[i],hop=arc(u,-4,9),load=bell(u,-5,2.3)+.65*bell(u,10,2.2)
    const sy=1-.18*load+.09*hop
    const base=i<2?104.27:101.45
    p.y=base+(p.y-base)*sy+hop*(2.5+.44*(i%3))
    s.y*=sy;s.x/=Math.sqrt(sy);s.z/=Math.sqrt(sy)
    q.setFromEuler(e.set(.18+.21*load-.32*hop,-.45-.065*i+.14*Math.sin(i+f*.13),.09*Math.sin(u*.22)+.27*hop*(i%2?-1:1)))
    blink=bell(u,-4.6,1.04)+bell(u,10.17,1.22)
   }else{
    const contact=bell(f,120,5.7),follow=ease(f,121,143)
    p.y+=.11*Math.sin(.21*f+i)
    if(i===0){
     p.y+=.53*(1-ease(f,96,119))-.31*contact+.49*arc(f,120,138)
     q.setFromEuler(e.set(.16+.21*contact,-.95+.91*follow,.09+.24*arc(f,119,136)))
     blink=bell(f,120,1.74)+bell(f,145,1.18)
    }else{
     const hop=arc(f,118+2.3*i,137+2.3*i)
     p.y+=.51*hop
     q.multiply(tmp.setFromEuler(e.set(-.17*hop,(i===3?.36:-.48)*follow,.24*Math.sin(.21*f+i))))
     blink=bell(f,108+i*4,1.7)
    }
   }
   m.compose(p,q,s)
   for(const o of parts)if(o!==eyes){o.setMatrixAt(0,m);o.instanceMatrix.needsUpdate=true}
   const h=1-.95*Math.min(1,blink),a=m.elements
   for(let k=0;k<3;k++){a[12+k]+=a[4+k]*eyeY*(1-h);a[4+k]*=h}
   eyes.setMatrixAt(0,m);eyes.instanceMatrix.needsUpdate=true
  }
 }
 function restore(){
  if(!active)return
  active=false;group.visible=false
  for(const [o,old] of original){
   o.frustumCulled=old.cull;o.instanceMatrix.array.set(old.data);o.instanceMatrix.needsUpdate=true
  }
  original.clear()
  fill.color.copy(rawColor);fill.position.copy(rawPos);fill.distance=rawDistance
 }
 return {apply,restore,dispose(){restore();fx.dispose();group.removeFromParent()}}
}
