import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {embedded,bytes} from './assets.js'
import {chooseMode} from './projection.js'
const id=n=>document.getElementById(n)
export function cityViewer(message){
 let frame=null,port=null,ready=false,visible=false,objectURL=null
 const pending=new Map()
 function flush(){
  if(!ready||!visible)return
  for(const [key,item]of pending){
   port.postMessage(item);pending.delete(key)
  }
 }
 function update(slot){
  const key=slot.i?'Ilmin':'Donga'
  pending.set(key,{action:'file',id:key,file:slot.media?.file||null,mode:chooseMode(slot.i,slot.media,slot.settings)})
  flush()
 }
 function status(show){id('cityLoading').hidden=!show}
 function fail(text){
  port?.close();port=null;frame?.remove();frame=null;ready=false
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
  status(true);id('cityProgress').textContent=text||'3D 모델을 불러오지 못했습니다.'
  message('3D를 다시 열거나 레거시를 선택하세요.')
 }
 function connect(){
  const wire=new MessageChannel()
  port=wire.port1
  port.onmessage=({data:d})=>{
   if(d.type==='progress')id('cityProgress').textContent='3D 모델 준비 중  '+(d.label||'')
   if(d.type==='fail')fail(d.reason)
   if(d.type==='failed')message(d.reason||'선택한 파일을 3D에서 열 수 없습니다.')
   if(d.type==='ready'){
    ready=true;status(false);id('city').dataset.ready='true'
    port.postMessage({action:'active',show:visible});flush()
   }
  }
  frame.contentWindow.postMessage('luux-connect','*',[wire.port2])
 }
 async function create(){
  status(true)
  id('cityProgress').textContent='3D 모델 준비 중'
  frame=document.createElement('iframe')
  frame.title='청계천로 1 · Three.js'
  frame.allowFullscreen=true
  frame.setAttribute('allow','fullscreen')
  frame.addEventListener('load',connect,{once:true})
  try{
   if(embedded){
    await new Promise(r=>setTimeout(r,35))
    const encoded=await bytes('city')
    // An object URL keeps 57 MB of scene text out of iframe attributes.
    // Streaming inflate avoids allocating another DOM-sized JS string.
    let payload
    if(window.DecompressionStream){
     const parts=new Blob([encoded]).stream().pipeThrough(new DecompressionStream('gzip'))
     payload=await new Response(parts).blob()
    }else payload=gunzipSync(encoded)
    objectURL=URL.createObjectURL(new Blob([payload],{type:'text/html;charset=utf-8'}))
    frame.src=objectURL
   }else{
    const url=new URL('./3d/index.html',location.href)
    const query=new URLSearchParams(location.search)
    if(query.get('mode')==='3d')url.search=query.toString()
    frame.src=url.href
   }
   id('cityFrame').replaceChildren(frame)
  }catch(e){fail(e.message)}
 }
 function show(on){
  visible=on
  if(visible&&!frame)return create()
  if(ready){port.postMessage({action:'active',show:visible});flush()}
 }
 return {show,update,get ready(){return ready},get visible(){return visible}}
}
