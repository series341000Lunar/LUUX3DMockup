import * as T from 'three'
import {surface,displays,drawDisplay,drawWall} from './memo-paint.js'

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
 function paint(page,force=false){
  if(!air)return
  const a=air
  const number=((page%a.pages)+a.pages)%a.pages
  if(!force&&number===a.page)return
  a.page=number
  // Reuse a small fixed set of rendered sheets. Keep the first sheet
  // for the loop boundary, and redraw other pages only on a miss.
  if(force)a.cache.clear()
  let sheetCanvas=a.cache.get(number)
  if(!sheetCanvas){
   sheetCanvas=surface(...displays[a.id].size)
   const ctx=sheetCanvas.getContext('2d',{willReadFrequently:true})
   drawDisplay(ctx,a.id,a.notes.slice(number*a.per,(number+1)*a.per),number,a.pages)
   if(a.cache.size>=2)a.cache.delete([...a.cache.keys()].find(k=>k!==0))
   a.cache.set(number,sheetCanvas)
  }
  a.texture.image=sheetCanvas
  a.texture.needsUpdate=true;onChange(a)
 }
 function setList(notes,focusId){
  if(!air)return
  if(!notes.length){restore();return}
  air.notes=notes.slice()
  air.pages=Math.ceil(air.notes.length/air.per)
  air.since=performance.now()
  const page=focusId?Math.max(0,Math.floor(notes.findIndex(n=>n.id===focusId)/air.per)):Math.min(air.page,air.pages-1)
  paint(page,true)
 }
 function move(step){
  if(!air)return
  paint(air.page+step)
  air.since=performance.now();requestDraw()
 }
 function pause(){
  if(!air)return
  air.play=!air.play;air.since=performance.now()
  onChange(air);requestDraw()
 }
 function live(now){
  if(air?.play&&air.pages>1&&now-air.since>=air.hold){
   const steps=Math.floor((now-air.since)/air.hold)
   air.since+=steps*air.hold
   paint(air.page+steps)
   return true
  }
  return false
 }
 function begin(){
  if(!air)return
  air.resume=air.page
  air.frameStart=air.page
 }
 function movie(seconds){
  if(air?.play)paint(air.frameStart+Math.floor(seconds*1000/air.hold))
 }
 function end(){
  if(air&&air.resume!=null){
   paint(air.resume);air.resume=null;air.since=performance.now()
  }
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
  air={id,notes,cache:new Map(),texture,per,mode,hold,play:true,page:0,original:id==='Donga'?mapping.source:m.map,fmt:mapping.mode,test:mapping.test}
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
 return {get active(){return air},updateWall,send,restore,move,pause,setList,live,begin,movie,end,dispose}
}
