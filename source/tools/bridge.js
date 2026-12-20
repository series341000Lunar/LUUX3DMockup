// Private channel to the studio tab that owns this viewer. Does not route
// files to URLs. Standalone V2 entry points continue working on their own.
(()=>{
 if(window.parent===window)return
 let port=null,viewer=null,active=true,run=false,water=true,prior=[],ready=false
 const get=id=>document.getElementById(id)
 const shared=['Donga','Ilmin']
 const keys=new WeakMap()
 let serial=0
 // Files are cloned through the existing private port only when changed.
 // The id also distinguishes different edits of a file with the same name.
 function sources(known){
  return shared.map((id,i)=>{
   const entry=viewer.sourceFor(id)
   if(entry&&!keys.has(entry))keys.set(entry,'city-'+(++serial))
   const key=entry?keys.get(entry):'default'
   const video=entry?.video
   const mapping=id==='Donga'?(viewer.memo?.originalFormat||viewer.mapping.mode):null
   return {id,key,mapping,memo:viewer.memo?.board===id,
    ...(entry&&key!==known[i]?{file:entry.file,frames:entry.frames}:{}),
    ...(video?{time:video.currentTime,playing:!video.paused||prior.includes(video)}:{})}
  })
 }
 async function playback(items){
  for(const {id,time,playing} of items){
   const video=viewer.sourceFor(id)?.video
   if(!video||!Number.isFinite(time))continue
   video.currentTime=time
   if(playing&&active)await video.play().catch(()=>{})
   else video.pause()
   const button=get('clip-'+id)?.querySelector('.play')
   if(button)button.textContent=video.paused?'재생':'일시정지'
  }
 }
 function activate(next){
  if(!viewer||active===next)return
  active=next;viewer.onAir.setActive(next)
  viewer.traffic?.visible(next)
  if(!next){
   viewer.director?.pause()
   viewer.stopMoving();viewer.walking(false)
   const s=viewer.settings
   run=s.running;water=s.water
   if(run)viewer.pause()
   if(water)viewer.water(false)
   prior=[]
   for(const [id,s] of Object.entries(viewer.screens)){
    const m=viewer.sourceFor(id)?.video||s.material.map?.image
    if(m instanceof HTMLVideoElement&&!m.paused){m.pause();prior.push(m)}
   }
  }else{
   viewer.water(water)
   if(run)viewer.play()
   for(const m of prior)if(m.src)m.play().catch(()=>{})
   viewer.requestDraw()
  }
 }
 let tail=Promise.resolve()
 async function request(packet){
  const v=viewer
  if(packet.action==='playback')return playback(packet.items)
  if(packet.action!=='file'||!shared.includes(packet.id))return
  const {id,file,mode}=packet
  const clip=get('clip-'+id)
  if(!file){clip?.querySelector('.restore')?.click();return}
  const format=id==='Donga'&&['front75f','back75f'].includes(mode)?mode:'flat'
  const info=await v.setScreen(id,file,format,packet.frames)
  keys.set(v.sourceFor(id),packet.key)
  if(!v.groups[id].visible)v.show(id,true)
  const t=v.screens[id].material.map
  if(mode==='wide'){
   if(id==='Donga'){t.repeat.set(.4617,1);t.offset.set(.2691,0)}
   else{t.repeat.set(1,.5506);t.offset.set(0,.2247)}
   t.needsUpdate=true;v.requestDraw()
  }
  if(id==='Donga')get('mapping').value='auto'
  if(clip){
   const label=clip.querySelector('.file-id')
   label.textContent=file.name+(packet.frames?' · '+packet.frames.length+'장 (첫 장 미리보기)':'')+' · '+info.width+' × '+info.height
   label.title=label.textContent
   const play=clip.querySelector('.play')
   play.hidden=!info.isMovie;play.textContent='일시정지'
  }
  if(!active&&info.isMovie){t.image.pause();prior.push(t.image)}
  port.postMessage({type:'synced',id})
 }
 window.addEventListener('message',e=>{
  if(port||e.source!==parent||e.data!=='luux-connect'||!e.ports[0])return
  port=e.ports[0]
  port.onmessage=({data})=>{
   // Releasing a key must never wait for a large image or video to load.
   if(data.action==='stopMoving')return viewer?.stopMoving()
   if(data.action==='moveKey'){
    if(active&&viewer&&!document.hidden)viewer.moveKey(data.event)
    return
   }
   if(data.action==='active')return activate(!!data.show)
   if(data.ticket){
    tail=tail.then(async()=>{
     const {ticket,action}=data
     try{
      const value=action==='sources'?sources(data.known):
       action==='memo'?await viewer.memo?.legacy(data.op,data.time):viewer.film(action,data)
      port.postMessage({ticket,value},action==='frame'?[value]:value?.bitmap?[value.bitmap]:[])
     }catch(e){port.postMessage({ticket,error:e.message})}
    })
    return
   }
   tail=tail.then(()=>request(data)).catch(err=>port.postMessage({type:'failed',reason:err.message}))
  }
  let last=''
  function wait(){
   if(!get('error')?.hidden){port.postMessage({type:'fail',reason:get('error-message')?.textContent});return}
   const p=get('percent')?.textContent
   if(p!==last){port.postMessage({type:'progress',label:p});last=p}
   if(!window.seoul200){setTimeout(wait,150);return}
   viewer=window.seoul200;ready=true
   port.postMessage({type:'ready',triangles:viewer.count})
  }
  wait()
 })
})();
