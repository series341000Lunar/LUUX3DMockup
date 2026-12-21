import * as T from 'three'
import {ease} from '../routes.js'

// One curve in the 16:9 edit gate. The tail samples the same absolute
// coordinates either side of a cut, with no segment across the district.
const keys=[
 [851,.50,.39],[859,.568,.573],[865,.556,.631],[870,.5,.706],
 [877,.43,.779],[883,.34,.728],[892,.273,.47],[900,.352,.219],
 [907,.462,.316],[914,.494,.505],[920,.47,.421],[926,.482,.275],
 [934,.578,.17],[942,.665,.174],[950,.752,.258],[955,.759,.365],
 [961,.657,.48],[967,.628,.514],[976,.635,.47],[986,.645,.418],
 [997,.682,.39],[1003,.694,.42],[1014,.62,.619],[1022,.607,.686],
 [1033,.555,.725],[1041,.549,.695],[1051,.502,.489],[1059,.518,.51],
 [1064,.521,.544],[1068,.51,.553],[1073,.468,.45],[1078,.425,.317],[1086,.513,.367]
]
const route=new T.CatmullRomCurve3(keys.map(([,x,y])=>new T.Vector3(x,y,0)),false,'catmullrom',.43)
// R3 carries the same spark up from Iggy's heart and out of the top
// of the gate. The next shot catches it above Todd rather than duplicating it.
const sky=new T.CatmullRomCurve3([[.502,.489],[.518,.51],[.56,.42],[.589,.181],[.61,-.118]].map(([x,y])=>new T.Vector3(x,y,0)),false,'catmullrom',.48)
const follow=(f,out,third)=>{
 if(third&&f>=1051)return sky.getPoint(T.MathUtils.clamp((f-1051)/15,0,1),out)
 const i=Math.max(0,Math.min(keys.length-2,keys.findLastIndex(([k])=>k<=f)))
 const u=T.MathUtils.clamp((f-keys[i][0])/(keys[i+1][0]-keys[i][0]),0,1)
 return route.getPoint((i+u)/(keys.length-1),out)
}
function spark(){
 const c=document.createElement('canvas')
 c.width=c.height=160
 const g=c.getContext('2d'),a=g.createRadialGradient(80,80,0,80,80,80)
 for(const [s,hex] of [[0,'#ffffff'],[.065,'#fffef2'],[.12,'#ffe1a9eb'],[.22,'#bbebff83'],[.42,'#72bcff38'],[1,'#3777ff00']])a.addColorStop(s,hex)
 g.fillStyle=a;g.fillRect(0,0,160,160)
 g.translate(80,80);g.beginPath();g.moveTo(0,-79)
 for(let i=0;i<4;i++){g.quadraticCurveTo(2.9,-2.9,79,0);g.rotate(Math.PI/2)}
 g.fillStyle='#fffde7';g.fill()
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return map
}
export function makeRelay(people,lead){
 const map=spark(),group=new T.Group(),m=new T.Matrix4(),anchor=new T.Vector3(),p=new T.Vector3(),tmp=p.clone()
 group.visible=false;group.name='Connect R2 · travelling star';people.add(group)
 const pieces=Array.from({length:54},(_,i)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
  o.frustumCulled=false;o.renderOrder=9
  group.add(o)
  return {o,u:i/54,r:(i*31%53)/53,a:i*2.4}
 })
 function apply(f,camera,touch,third=false){
  camera.updateMatrixWorld(true)
  const half=Math.tan(camera.fov*Math.PI/360)
  const fade=third?ease(f,637,644)*(1-ease(f,830,842))+ease(f,851,857):
   ease(f,632,642)*(1-ease(f,816,831))+ease(f,847,856)*(1-ease(f,1073,1078))
  if(fade<=0)return
  const travel=f>=(third?851:847)
  if(!travel){
   lead.batch.body.getMatrixAt(lead.index,m)
   anchor.setFromMatrixPosition(m).applyMatrix4(lead.batch.body.matrixWorld)
   const width=lead.batch.body.geometry.boundingBox?.getSize(tmp).x||3.5
   const scale=width*new T.Vector3().setFromMatrixScale(m).x
   anchor.applyMatrix4(camera.matrixWorldInverse)
   if(anchor.z>=0)return
   anchor.y+=scale*.51;anchor.x-=scale*.27
  }else if(touch)anchor.copy(touch).applyMatrix4(camera.matrixWorldInverse)
  const size=travel?.055+.022*Math.cos(.18*(f-877))**6:.053+.025*Math.cos(f*.14)**4
  const strength=travel?1-.79*(ease(f,990,997)-ease(f,997,1004)):1
  group.visible=true
  for(const {o,u,r,a} of pieces){
   o.visible=travel||u===0
   if(!o.visible)continue
   const t=f-u*5.2
   if(travel){
    follow(t,p,third)
    const z=touch?-anchor.z:2
    p.set((2*p.x-1)*16/9*half*z,(1-2*p.y)*half*z,-z)
    if(touch)p.lerp(anchor,1-ease(t,third?855:851,third?867:861))
    p.x+=half*z*.021*u*r*Math.cos(a)
    p.y+=half*z*.021*u*r*Math.sin(a)
   }else p.copy(anchor)
   o.scale.setScalar(-p.z*2*half*size*(u===0?1:.045+.14*r*r))
   o.material.opacity=fade*strength*(u===0?1:.8*(1-u))
   o.material.rotation=.11*Math.sin(t*.15)
   o.position.copy(p).applyMatrix4(camera.matrixWorld)
  }
 }
 return {apply,restore(){group.visible=false},dispose(){group.removeFromParent();map.dispose();for(const {o} of pieces)o.material.dispose()}}
}
