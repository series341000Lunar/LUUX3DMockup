import * as T from 'three'
import {decode} from './selfie-jpeg.js'
const V=(...a)=>new T.Vector3(...a),ease=T.MathUtils.smoothstep

export function makeDisplay(display,photo){
 const geometry=display.geometry.clone(),pos=geometry.attributes.position
 const uv=new T.BufferAttribute(new Float32Array(2*pos.count),2)
 const box=new T.Box3().setFromBufferAttribute(pos)
 const d=box.getSize(V()),map=photo?decode(photo):null
 // Display side looks down +Z: the viewer's right is the phone's -X.
 // JPEG rows start at the top. Centre crop to fill the rounded glass.
 const aspect=map?map.image.width/map.image.height:1
 const crop=d.x/d.y/aspect
 for(let i=0;i<pos.count;i++){
  uv.setXY(i,.5+((box.max.x-pos.getX(i))/d.x-.5)*Math.min(1,crop),
             .5+((box.max.y-pos.getY(i))/d.y-.5)*Math.min(1,1/crop))
  pos.setZ(i,pos.getZ(i)-.000075)
 }
 geometry.setAttribute('uv',uv)
 const mat=new T.MeshBasicMaterial({map,toneMapped:false})
 const mesh=new T.Mesh(geometry,mat)
 mesh.name='R10 · wink photo';mesh.matrixAutoUpdate=false
 function apply(n,m){
  mesh.visible=!!map&&n>=1380
  mesh.matrix.copy(m);mesh.matrixWorldNeedsUpdate=true
 }
 return {apply,mesh,dispose(){map?.dispose();geometry.dispose();mat.dispose()}}
}

function motif(wink){
 const c=document.createElement('canvas');c.width=c.height=128
 const g=c.getContext('2d');g.translate(64,64)
 const halo=g.createRadialGradient(0,0,0,0,0,64)
 if(wink){
  halo.addColorStop(0,'#fffadd');halo.addColorStop(.67,'#ffcf48');halo.addColorStop(1,'#f69731')
  g.beginPath();g.arc(0,0,51,0,Math.PI*2);g.fillStyle=halo;g.fill()
  g.lineWidth=5;g.strokeStyle='#fffee1';g.stroke()
  g.lineWidth=8;g.lineCap='round';g.strokeStyle=g.fillStyle='#452839'
  g.beginPath();g.ellipse(-17,-10,5.6,10,0,0,2*Math.PI);g.fill()
  g.beginPath();g.moveTo(9,-8);g.quadraticCurveTo(18,-20,28,-10);g.stroke()
  g.beginPath();g.moveTo(-18,14);g.quadraticCurveTo(2,34,21,11);g.stroke()
 }else{
  for(const [k,color] of [[0,'white'],[.09,'#fffce1'],[.25,'#ffde9577'],[.52,'#74dfff33'],[1,'#669fff00']])halo.addColorStop(k,color)
  g.fillStyle=halo;g.fillRect(-64,-64,128,128)
  g.fillStyle='white';g.beginPath();g.moveTo(0,-64)
  for(let i=0;i<4;i++){g.quadraticCurveTo(3,-3,64,0);g.rotate(Math.PI/2)}
  g.fill()
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
export function makeEffects(root){
 const wink=motif(true),star=motif(false),sprites=[]
 function sprite(map,trail=false){
  const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:!trail,transparent:true,toneMapped:false,
   blending:map===star?T.AdditiveBlending:T.NormalBlending}))
  o.renderOrder=trail?9:4;root.add(o);sprites.push(o)
  return o
 }
 const flash=sprite(star),marks=[sprite(wink),sprite(wink)]
 const tail=Array.from({length:36},()=>sprite(star,true))
 function apply(n,phone,head,dot,camera,people){
  const burst=ease(n,1376.8,1378)-ease(n,1378,1381.5)
  flash.visible=burst>0;flash.position.set(-.022,.0605,.012).applyMatrix4(phone)
  flash.scale.setScalar(.195*burst);flash.material.opacity=burst
  for(const [i,o] of marks.entries()){
   const age=n-1364-i*3,sign=i?-1:1
   const gain=ease(age,0,5)-ease(age,13,20)
   o.visible=gain>0
   o.position.copy(i?head:dot)
   o.position.x+=sign*(i?.11:.177)+sign*.002*age
   o.position.y+=(i?.222:.145)+.004*age
   o.scale.setScalar((i?.085:.072)*gain)
   o.material.rotation=sign*(.4-.021*age)
  }
  for(const o of tail)o.visible=false
  if(n>1432&&camera){
   camera.updateWorldMatrix(true,false)
   const inv=people.matrixWorld.clone().invert()
   const start=V(-.038,.008,.007).applyMatrix4(phone).applyMatrix4(people.matrixWorld).project(camera)
   // Match the incoming R2 relay position at frame 1014 in the next shot.
   for(const [i,o] of tail.entries()){
    const lag=i/tail.length,t=n-5.2*lag
    if(t<=1432)continue
    const u=ease(t,1432,1449),r=(i*31%53)/53
    o.visible=true
    o.position.copy(start).lerp(V(.24,-.238,start.z),u)
    o.position.x+=.1*Math.sin(u*Math.PI)+.012*lag*r*Math.cos(i*2.4)
    o.position.y+=.19*Math.sin(u*Math.PI*1.25)+.02*lag*r*Math.sin(i*2.4)+.13435*u
    o.position.unproject(camera).applyMatrix4(inv)
    o.scale.setScalar(i===0?.072:.004+.014*r*r)
    o.material.opacity=ease(t,1432,1436)*(1-lag)**1.4
   }
  }
  return burst
 }
 return {apply,dispose(){for(const o of sprites)o.material.dispose();wink.dispose();star.dispose()}}
}
