import * as T from 'three'
import {ease} from '../routes.js'
import {headers,poseHeader} from '../r9/heading.js'
import {makeLetters} from '../r5/roof.js'

export const hits=[1417,1432,1447,1462,1477,1492]
const counts=[6,7,6,5,8,7],colors=['#82deff','#92ed7e','#ff6597','#ffcc41','#d6a1ff','#ff9e39']
const V=(...p)=>new T.Vector3(...p)
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2))
const pi=Math.PI
// Draw every reaction as a distinct silhouette. These textures have no
// font, vendor emoji, or network dependencies.
function icon(i){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=160
 const c=canvas.getContext('2d');c.translate(80,80)
 const outline=new Path2D()
 if(i===0||i===5){
  const k=i===0?10:20
  for(let j=0;j<k;j++){
   const a=2*pi*j/k-pi*.5,r=j%2?(i===0?32:42):65
   outline.lineTo(r*Math.cos(a),r*Math.sin(a))
  }
 }else if(i===1){
  for(let j=0;j<4;j++){
   const a=pi*j/2,ca=Math.cos(a),sa=Math.sin(a)
   const f=(x,y)=>[x*ca-y*sa,x*sa+y*ca]
   outline.moveTo(0,0)
   outline.bezierCurveTo(...f(-64,-48),...f(-12,-77),...f(0,-55))
   outline.bezierCurveTo(...f(12,-77),...f(64,-48),0,0)
   outline.closePath()
  }
 }else if(i===2){
  outline.moveTo(0,58);outline.bezierCurveTo(-113,-22,-40,-85,0,-41)
  outline.bezierCurveTo(40,-85,113,-22,0,58)
 }else if(i===3){
  for(const [x,y] of [[4,-65],[-46,9],[-8,9],[-26,65],[48,-12],[8,-12],[36,-65]])outline.lineTo(x,y)
 }else{
  outline.moveTo(-12,22);outline.lineTo(-12,-49);outline.lineTo(45,-65)
  outline.lineTo(45,-35);outline.lineTo(9,-24);outline.lineTo(9,35)
  outline.bezierCurveTo(7,66,-49,76,-49,45);outline.bezierCurveTo(-49,27,-30,18,-12,22)
 }
 outline.closePath()
 c.lineJoin='round'
 c.strokeStyle='#341b5066';c.lineWidth=13;c.stroke(outline)
 c.strokeStyle='#fff9ed';c.lineWidth=8;c.stroke(outline)
 const fill=c.createLinearGradient(-25,-55,28,60)
 fill.addColorStop(0,'#fffde6');fill.addColorStop(.39,colors[i]);fill.addColorStop(1,['#48a1fa','#31b676','#e51c63','#f98506','#9253ff','#f96e28'][i])
 c.fillStyle=fill;c.fill(outline)
 if(i===0||i===5){
  c.fillStyle=c.strokeStyle='#253657';c.lineWidth=4.7
  for(const x of [-12,12]){c.beginPath();c.ellipse(x,-6,3.4,6,0,0,2*pi);c.fill()}
  c.beginPath();c.arc(0,5,10,.18,pi-.18);c.stroke()
 }
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace
 return tex
}
export function makeRooftop(people,batches,fill,bounce=false){
 const beacon=people.getObjectByName('Connect · Beacon')
 const group=new T.Group();group.name='R7 · Rooftop reactions';people.add(group)
 const letters=makeLetters(people)
 const actors=hits.map((hit,i)=>{
  const b=batches.find(o=>o.motion[0].id===1010+i)
  const pos=V(),scale=V(),q=new T.Quaternion()
  new T.Matrix4().fromArray(b.rest).decompose(pos,q,scale)
  const map=icon(i),base=i<2?104.27:101.45
  const sprites=Array.from({length:counts[i]},(_,j)=>{
   const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
   o.renderOrder=9;o.visible=false;group.add(o)
   return {o,a:(j/(counts[i]-1)-.5)*2.64,j}
  })
  return {b,pos,base,hit,scale,map,sprites}
 })
 const heading=bounce?headers(actors):null
 if(heading)group.userData.crowns=heading.crests.map(v=>v.toArray())
 const points=[[-14,67,4],[-13.85,89.3,3.9],[-13.6,100.2,3.6],[-12.2,107.15,2.8],
 [-5.4,107.6,3.9],[1.65,105.45,6.35],[10.4,105.95,8.1],[21.85,105.85,9.35],[33.1,106.1,10.15],[46,112,10]]
 const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 const beats=[1399,1407,1411,...hits,1505]
 function flight(n,p){
  if(heading)return heading.sample(n,p)
  const i=Math.max(0,Math.min(beats.length-2,beats.findLastIndex(f=>n>=f)))
  let u=T.MathUtils.clamp((n-beats[i])/(beats[i+1]-beats[i]),0,1)
  if(i>=3)u=.5*u+.5*ease(u,0,1)
  curve.getPoint((i+u)/(beats.length-1),p)
  if(i>=3&&i<9)p.y+=1.66*Math.sin(pi*u)**2
 }
 const stars=beacon.children.slice(0,181),p=V(),q=new T.Quaternion(),s=V(),m=new T.Matrix4(),blink=m.clone()
 const e=new T.Euler(0,0,0,'YXZ'),ray=V(),anchor=V()
 let active=false
 function apply(n,camera){
  active=true;group.visible=true
  camera.updateMatrixWorld(true)
  let action=-1
  for(const [i,{b,pos,base,hit,scale,sprites}] of actors.entries()){
   const d=n-hit,u=T.MathUtils.clamp(d/10,0,1),jump=Math.sin(u*pi)**1.42
   if(d>=0&&d<10)action=i
   const load=bump(d,-1.4,1.4)+.67*bump(d,10.7,1.5)
   const sy=1-.17*load+.094*jump
   const face=ease(d,-6,-2)-ease(d,5,12)
   q.setFromEuler(e.set(.17+.20*load-.25*jump,-.44-.068*i+face*.15,.035*Math.sin(.21*n+i)+(i%2?-1:1)*.23*jump))
   p.copy(pos);p.y=base+(p.y-base)*sy+jump*(2.28+.34*(i%3))
   s.copy(scale);s.y*=sy;s.x/=Math.sqrt(sy);s.z/=Math.sqrt(sy)
   m.compose(p,q,s)
   const closed=bounce?poseHeader(m,actors[i],i,n):0
   for(const part of b.parts){
    if(part===b.eyes){
     const squint=bounce?closed:.95*(bump(d,-1.4,.82)+bump(d,10.8,.94))
     const v=blink.copy(m).elements
     for(let k=0;k<3;k++){v[k+12]+=v[k+4]*b.eyeY*squint;v[k+4]*=1-squint}
     part.setMatrixAt(0,blink)
    }else part.setMatrixAt(0,m)
    part.instanceMatrix.needsUpdate=true
   }
   // A fan in the plane facing the camera. Make room for the taller
   // silhouettes and keep each reaction out of the next visitor's eyes.
   anchor.copy(pos);anchor.y=base+[6.85,6.9,7,7.4,8.45,8.4][i]
   ray.subVectors(camera.position,anchor)
   const distance=ray.length()
   anchor.addScaledVector(ray,3.82/distance).applyMatrix4(camera.matrixWorldInverse)
   const h=-2*anchor.z/camera.projectionMatrix.elements[5]
   for(const {o,a,j} of sprites){
    const x=(d-.28*(j%3))/13.4
    o.visible=x>0&&x<1
    if(!o.visible)continue
    const travel=1-(1-x)**2.65
    const rise=.11+.025*Math.sin(j*3.4+i)
    p.copy(anchor)
    p.x+=h*(.37*Math.sin(a)+.63*a/1.32)*(.019+.135*travel)
    p.y+=h*(.046+(.062+rise*Math.cos(a))*travel-.073*x*x)
    if(bounce){
     p.x-=h*.043*travel
     p.y+=h*.023*travel
    }
    p.y=Math.min(p.y,h*.451)
    o.position.copy(p.applyMatrix4(camera.matrixWorld))
    o.scale.setScalar(h*(.053+.012*Math.sin(j*5+i))*ease(x,0,.21)*(1-.39*ease(x,.65,1)))
    o.material.rotation=.38*Math.sin(2.7*x+2.5*j)+a*.16
    o.material.opacity=1-ease(x,.57,1)
   }
  }
  group.userData.action=action
  const pulse=Math.max(...hits.map(hit=>bump(n,hit,1.9)))
  for(const [i,o]of stars.entries()){
   const u=i/180,r=(i*17%43)/43,a=i*2.39996
   flight(n-u*(bounce?5.3:8),o.position)
   o.visible=true
   if(i){
    const w=.035+.56*r*u
    o.position.x+=w*Math.cos(a);o.position.y+=w*Math.sin(a);o.position.z+=w*Math.cos(.89*a)
   }
   o.material.opacity=ease(n,1406,1408)*(1-u)
   o.scale.setScalar(i?.15+.58*r*r:bounce?3.42+1.74*pulse:3.18+1.28*pulse)
  }
  fill.position.copy(stars[0].position).add(p.set(0,3.2,8))
  fill.intensity=285+185*pulse
  letters.apply(1407+(n-1407)*38/98)
 }
 function restore(){if(active){active=false;group.visible=false;letters.restore()}}
 return {apply,restore,dispose(){
  restore();letters.dispose();group.removeFromParent()
  for(const {map,sprites} of actors){map.dispose();for(const {o} of sprites)o.material.dispose()}
 }}
}
