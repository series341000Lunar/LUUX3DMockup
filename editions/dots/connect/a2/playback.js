import {duration} from './program.js'

const asset='assets/score.m4a'
export function scoreURL(){
 return globalThis.__LOCAL_FILES__?.[asset]??new URL(asset,document.baseURI).href
}

// Let the decoded master, including its 7.5 s of silence, drive both
// real-time viewers. The export renderer uses the frame index instead.
export function makePlayback(onBlock){
 const audio=document.createElement('audio')
 audio.id='a2Score'
 audio.preload='auto'
 document.body.append(audio)
 let load,objectURL,token=0,blocked=false
 function preload(){
  if(!load){
   // A whole-file request also works from the offline service worker,
   // which intentionally does not handle media byte-range requests.
   load=fetch(scoreURL()).then(async response=>{
    if(!response.ok)throw Error('A2 audio '+response.status)
    const blob=await response.blob()
    objectURL=URL.createObjectURL(new Blob([blob],{type:'audio/mp4'}))
    audio.src=objectURL
   }).catch(error=>{load=null;throw error})
  }
  return load
 }
 function pause(){
  token++;audio.pause()
 }
 function play(base){
  const serial=++token
  let ready=false
  blocked=false
  function fail(error){
   if(serial!==token)return
   blocked=true
   onBlock(error.name==='NotAllowedError')
  }
  function begin(){
   if(serial!==token)return
   audio.currentTime=base/30
   audio.play().then(()=>{ready=true},fail)
  }
  // On a second attempt call play synchronously inside the user gesture.
  if(objectURL)begin()
  else preload().then(begin).catch(fail)
  return ()=>{
   if(audio.ended)return duration
   if(!ready||audio.seeking)return base
   return Math.max(base,Math.floor(audio.currentTime*30+1e-6))
  }
 }
 function seek(frame){
  if(objectURL)audio.currentTime=frame/30
 }
 function dispose(){
  pause()
  if(objectURL)URL.revokeObjectURL(objectURL)
  audio.removeAttribute('src');audio.load();audio.remove()
 }
 return {play,pause,seek,dispose,get blocked(){return blocked},
  get muted(){return audio.muted},set muted(value){audio.muted=!!value}}
}
