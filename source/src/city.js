import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {embedded,bytes} from './assets.js'
import {chooseMode} from './projection.js'
const id=n=>document.getElementById(n)
export function cityViewer(message){
 let frame=null,port=null,ready=false,visible=false,objectURL=null
 const pending=new Map()
 let resume=[],dirty=false
 // Key events in the studio header do not bubble into the viewer iframe.
 // Use the private channel, including for the blob in the offline edition.
 const held=new Set()
 function releaseKeys(){
  if(held.size)port?.postMessage({action:'stopMoving'})
  held.clear()
 }
 function movement(e){
  if(!visible||!ready)return
  const {type,code,key,repeat,shiftKey,altKey,ctrlKey,metaKey}=e
  const move=/^Key[WASDQE]$/.test(code)
  if(type==='keydown'&&(altKey||ctrlKey||metaKey||document.querySelector('dialog[open]')||
    e.target.isContentEditable||e.target.closest?.('input,select,textarea'))){
   releaseKeys();return
  }
  if(code!=='Escape'&&!move&&!(held.size&&/^Shift(Left|Right)$/.test(code)))return
  if(move){
   if(type==='keydown'){
    if(repeat||e.defaultPrevented)return
    held.add(code)
   }else if(!held.delete(code))return
   e.preventDefault()
  }
  port.postMessage({action:'moveKey',event:{type,code,key,repeat,shiftKey,altKey,ctrlKey,metaKey}})
 }
 document.addEventListener('keydown',movement)
 document.addEventListener('keyup',movement)
 window.addEventListener('blur',releaseKeys)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseKeys()})
 document.addEventListener('focusin',e=>{if(e.target.closest?.('dialog,input,textarea,select,[contenteditable]'))releaseKeys()})
 function flush(){
  if(!ready||!visible)return
  for(const [key,item]of pending){
   port.postMessage(item);pending.delete(key)
  }
  if(resume.length){port.postMessage({action:'playback',items:resume});resume=[]}
 }
 function update(slot){
  const key=slot.i?'Ilmin':'Donga'
  pending.set(key,{action:'file',id:key,key:slot.sourceKey,frames:slot.media?.frames,file:slot.media?.file||null,mode:chooseMode(slot.i,slot.media,slot.settings)})
  flush()
 }
 function status(show){id('cityLoading').hidden=!show}
 function focusViewer(){
  if(visible&&ready&&document.hasFocus()&&!document.querySelector('dialog[open]')){
   frame.contentWindow.focus()
  }
 }
 function fail(text){
  port?.close();port=null;frame?.remove();frame=null;ready=false
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
  status(true);id('cityProgress').textContent=text||'3D 모델을 불러오지 못했습니다.'
  message('3D를 다시 열거나 레거시를 선택하세요.')
 }
 let serial=0
 const calls=new Map()
 function film(action,args={},transfer=[]){
  if(!ready)return Promise.reject(Error('3D 준비 후 다시 시도하세요.'))
  return new Promise((resolve,reject)=>{
   const ticket=++serial
   calls.set(ticket,{resolve,reject})
   port.postMessage({ticket,action,...args},transfer)
  })
 }
 function connect(){
  const wire=new MessageChannel()
  port=wire.port1
  port.onmessage=({data:d})=>{
   if(d.ticket){
    const call=calls.get(d.ticket);calls.delete(d.ticket)
    if(d.error)call.reject(Error(d.error));else call.resolve(d.value)
    return
   }
   if(d.type==='progress')id('cityProgress').textContent='3D 모델 준비 중  '+(d.label||'')
   if(d.type==='fail')fail(d.reason)
   if(d.type==='failed')message(d.reason||'선택한 파일을 3D에서 열 수 없습니다.')
   if(d.type==='ready'){
    ready=true;status(false);id('city').dataset.ready='true'
    port.postMessage({action:'active',show:visible});flush();focusViewer()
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
    const query=new URLSearchParams(location.search)
    frame.src=objectURL+(query.get('mode')==='3d'?'#'+query.toString():'')
   }else{
    const url=new URL('./3d/index.html',location.href)
    const query=new URLSearchParams(location.search)
    if(query.get('mode')==='3d')url.search=query.toString()
    frame.src=url.href
   }
   id('cityFrame').replaceChildren(frame)
  }catch(e){fail(e.message)}
 }
 function show(on,slots){
  if(!on)releaseKeys()
  if(on){
   dirty=true
   resume=slots.flatMap(s=>s.media?.video?[{id:s.i?'Ilmin':'Donga',time:s.media.video.currentTime,playing:s.resume}]:[])
  }
  visible=on
  if(visible&&!frame)return create()
  if(ready){port.postMessage({action:'active',show:visible});flush();focusViewer()}
 }
 async function read(slots){
  if(!ready||!dirty)return
  const entries=await film('sources',{known:slots.map(s=>s.sourceKey)})
  if(!visible)dirty=false
  return entries
 }
 return {film,show,update,read,get ready(){return ready},get visible(){return visible}}
}
