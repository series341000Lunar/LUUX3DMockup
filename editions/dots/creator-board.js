import * as T from 'three'
import art from './creator-board.json' with {type:'json'}
const x=52.47,z=-.236,yaw=1.055,lean=.188
const oak='#d59d62',edge='#edc690',end='#97643b',brass='#cb984d',bolt='#5d4f49'
const depth=y=>.031+(1.126-y)*Math.tan(lean)
const height=.864,width=height*.75,mid=.66

// A 1.20 m hinged timber A-frame. The artwork retains its full 3:4 aspect.
export function boardFrame({at,box,bar,tube,block,shadow}){
 at(x,0,z,yaw,()=>{
  block(0,0,.756,.535,.048);shadow(0,.018,0,1.22,1.035)
  for(const s of [-1,1]){
   at(0,0,0,s===1?0:Math.PI,()=>{
    box(0,mid,depth(mid),width+.015,height+.01,.027,'#2c2a2b','shell',.003,0,-lean)
    for(const m of [-1,1]){
     const i=m*(width*.5+.024)
     box(i,.58,depth(.58),.048,1.155,.049,oak,'wood',.003,0,-lean)
     box(i-.017,.583,depth(.583)+.024,.005,1.134,.003,edge,'wood',0,0,-lean)
     box(i+.013,.583,depth(.583)+.024,.002,1.128,.002,end,'wood',0,0,-lean)
     box(i,.023,depth(.023),.052,.025,.057,bolt,'steel',.004)
     for(const y of [.216,.243,1.104])tube(i,y,depth(y)+.027,.0053,.004,bolt,'steel','z',12)
    }
    for(const v of [-1,1]){
     const h=mid+v*(height/2+.023)*Math.cos(lean)
     box(0,h,depth(h),width,.046,.049,edge,'wood',.003,0,-lean)
     box(0,h-v*.017,depth(h-v*.017)+.025,width,.004,.001,end,'wood',0,0,-lean)
    }
   })
   const i=s*(width/2+.052)
   bar([i,.807,-depth(.807)],[i,.813,.001],.009,brass)
   bar([i,.813,0],[i,.807,depth(.807)],.009,brass)
   for(const t of [-1,0,1])tube(i,.807,depth(.807)*t,.012,.009,bolt,'steel','x',14)
   tube(s*.346,1.123,0,.019,.044,brass,'steel','x',14)
   box(s*.159,1.139,0,.077,.009,.087,brass,'steel',.003)
   bar([s*.089,1.125,0],[s*.073,1.19,0],.0115,edge,'wood',14)
  }
  bar([-.074,1.19,0],[.074,1.19,0],.0115,edge,'wood',14)
  box(0,1.124,0,.735,.031,.086,oak,'wood',.005)
 })
}
export async function posters(site,night){
 const support=new T.Group()
 support.position.set(x,0,z);support.rotation.y=yaw
 support.name='Creator / A-frame'
 const maps=await Promise.all([art.front,art.back].map(src=>new T.TextureLoader().loadAsync(src)))
 for(const [i,map]of maps.entries()){
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const s=i?-1:1
  const material=new T.MeshStandardMaterial({map,roughness:.83,metalness:0,emissive:0xffffff,emissiveMap:map})
  material.onBeforeRender=()=>{material.emissiveIntensity=.195+.465*night.value}
  const face=new T.Mesh(new T.PlaneGeometry(width,height),material)
  face.name=i?'Made by LUNARGAGARIN and LUNARBOTMKII / Powered by GPT 6.3 Astra':'Creator and companion'
  face.position.set(0,mid+.016*Math.sin(lean),s*(depth(mid)+.016*Math.cos(lean)))
  face.rotation.set(-lean,i?Math.PI:0,0,'YXZ')
  face.receiveShadow=true
  support.add(face)
 }
 site.add(support);site.updateMatrixWorld(true)
}
