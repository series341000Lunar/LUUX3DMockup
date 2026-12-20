import * as T from 'three'
import {surface,displays,layoutDisplay,drawFlight,drawWall} from './memo-paint.js'

function sheet(canvas,front=false){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.flipY=front;map.anisotropy=4
 return map
}
export function memoProjector(env,onChange){
 const {groups,screens,settings,mapping,hotel,patterns,show,refreshFacades,requestDraw,notify}=env
 const site=groups.People.getObjectByName('Dotsaeng Plaza')
 const wallContext=surface(1600,656).getContext('2d')
 const wallMap=sheet(wallContext.canvas,true)
 const wallMaterial=new T.MeshStandardMaterial({map:wallMap,roughness:.73,emissive:0xffffff,emissiveMap:wallMap})
 wallMaterial.onBeforeRender=()=>{wallMaterial.emissiveIntensity=.18+.42*env.night.value}
 const wall=new T.Mesh(new T.PlaneGeometry(4.166,1.707),wallMaterial)
 wall.name='Plaza_MemoWall';wall.visible=false
 wall.position.set(39.64,1.74,-4.337)
 site.add(wall)
 let air=null
 function updateWall(notes){
  wall.visible=!!notes.length
  if(wall.visible){
   drawWall(wallContext,notes);wallMap.needsUpdate=true
  }
  requestDraw()
 }
 // Live preview and exported frames both sample this absolute timeline.
 // Only two reusable surfaces are touched during motion. The settled pages
 // stay immutable so that seeking or looping cannot overwrite their pixels.
 function sample(ms,force=false){
  const a=air
  const step=a.pages===1?0:Math.floor(ms/a.hold)
  const number=(a.origin+step)%a.pages
  const local=ms-step*a.hold
  const changed=force||a.page!==number
  if(changed){
   a.page=number
   a.layout=layoutDisplay(a.background,a.id,a.notes.slice(number*a.per,(number+1)*a.per),number,a.pages)
   a.last=-1
  }
  const t=Math.min(local,a.layout.end)
  if(t===a.last)return false
  a.last=t
  const done=t===a.layout.end
  let frame=done&&a.cache.get(number)
  if(!frame){
   const ctx=done?surface(...displays[a.id].size).getContext('2d',{willReadFrequently:true}):a.work
   drawFlight(ctx,a.layout,t)
   frame=ctx.canvas
   if(done){
    if(a.cache.size>=2)a.cache.delete([...a.cache.keys()].find(k=>k!==0))
    a.cache.set(number,frame)
   }
  }
  a.texture.image=frame
  a.texture.needsUpdate=true
  if(changed)onChange(a)
  return true
 }
 function restart(page){
  const a=air
  a.origin=page
  a.elapsed=a.play?0:a.hold-1
  a.since=performance.now()-a.elapsed
  a.stamp=-Infinity
  sample(a.elapsed,true)
  requestDraw()
 }
 function setList(notes,focusId){
  if(!air)return
  if(!notes.length){restore();return}
  air.notes=notes.slice()
  air.pages=Math.ceil(air.notes.length/air.per)
  air.cache.clear()
  const page=focusId?Math.max(0,Math.floor(notes.findIndex(n=>n.id===focusId)/air.per)):Math.min(air.page,air.pages-1)
  restart(page)
 }
 function move(step){
  if(!air)return
  restart((air.page+air.pages+step)%air.pages)
 }
 function pause(){
  if(!air)return
  air.play=!air.play
  air.since=performance.now()-air.elapsed
  onChange(air);requestDraw()
 }
 function running(){
  return !!air?.play&&(air.pages>1||air.last<air.layout.end)
 }
 function live(now){
  if(!running()||now-air.stamp<31)return false
  air.stamp=now
  air.elapsed=Math.max(0,now-air.since)
  return sample(air.elapsed)
 }
 function begin(){
  if(!air)return
  air.resume=air.elapsed
 }
 function movie(seconds){
  // Frame zero always starts on the page selected by Send or the arrows.
  // Paused signage remains a still, including during an export.
  if(air?.play)sample(Math.max(0,seconds*1000))
 }
 function end(){
  if(air&&air.resume!=null){
   sample(air.resume)
   air.elapsed=air.resume;air.resume=null
   air.since=performance.now()-air.elapsed
  }
 }
 // Legacy requests the same pixels as the live LED texture. A hidden frame
 // may have no RAF, so preview time is sampled here, on demand.
 async function legacy(op,time){
  if(!air||!['Donga','Ilmin'].includes(air.id))return null
  if(op==='restore'){restore();return null}
  if(op==='begin'){begin();return null}
  if(op==='end'){end();return null}
  if(op==='frame')movie(time)
  else if(op==='back'||op==='next')move(op==='back'?-1:1)
  else if(op==='pause'){
   if(air.pages===1&&air.last===air.layout.end){air.play=true;restart(0)}
   else pause()
  }else if(!live(performance.now())&&op==='tick')return null
  const {id,page,pages,texture}=air
  return {id,page,pages,running:running(),bitmap:await createImageBitmap(texture.image)}
 }
 function restore(only){
  if(!air||only&&only!==air.id)return
  const a=air;air=null
  const m=screens[a.id].material
  if(a.id==='Donga'){
   mapping.content(a.original);mapping.set(a.fmt)
   if(a.test)mapping.grid(true)
   settings.format=a.fmt;settings.guide=a.test
  }else{
   m.map=a.original
   if(a.id==='Koreana')hotel.mode(!patterns.has('Koreana')&&settings.kMedia,settings.time)
  }
  m.needsUpdate=true
  a.texture.dispose()
  onChange(null);requestDraw();notify()
 }
 function send(id,notes,mode,hold,focusId){
  if(!notes.length||!screens[id]||!displays[id])return
  restore()
  const texture=sheet(surface(1))
  const screen=screens[id],m=screen.material
  const per=mode==='all'?(id==='Ilmin'?3:id==='Koreana'?2:4):1
  const layer=()=>surface(...displays[id].size).getContext('2d',{willReadFrequently:true})
  air={id,notes,cache:new Map(),background:layer(),work:layer(),texture,per,mode,hold,play:true,page:0,original:id==='Donga'?mapping.source:m.map,fmt:mapping.mode,test:mapping.test}
  setList(notes,mode==='all'?notes[0].id:focusId)
  if(id==='Donga'){
   mapping.content(texture);mapping.set('flat')
   settings.format='flat';settings.guide=false
  }else{
   if(id==='Koreana')hotel.mode(false,settings.time)
   m.map=texture
  }
  m.needsUpdate=true
  if(settings.white||settings.shell||!settings.boards||!settings.panel){
   settings.white=false;settings.shell=false;settings.boards=true;settings.panel=true;refreshFacades()
  }
  if(!settings.visible[screen.layer])show(screen.layer,true)
  env.view(displays[id].view,false)
  if(id==='Donga'){
   env.manual()
   const {camera,controls}=env
   camera.position.set(-94,53,92);controls.target.set(-4,54,1)
   camera.fov=360/Math.PI*Math.atan(51/camera.position.distanceTo(controls.target)*Math.max(1,.705/camera.aspect))
   camera.lookAt(controls.target);camera.updateProjectionMatrix();controls.update()
  }
  if(innerWidth<740&&!document.getElementById('timeline')?.classList.contains('mini'))document.getElementById('minimize')?.click()
  notify();requestDraw()
 }
 function dispose(){restore();wallMap.dispose();wall.geometry.dispose();wallMaterial.dispose();site.remove(wall)}
 return {get active(){return air},get running(){return running()},legacy,updateWall,send,restore,move,pause,setList,live,begin,movie,end,dispose}
}
