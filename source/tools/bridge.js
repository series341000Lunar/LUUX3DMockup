// Private channel to the studio tab that owns this viewer. Does not route
// files to URLs. Standalone V2 entry points continue working on their own.
(()=>{
 if(window.parent===window)return
 let port=null,viewer=null,active=true,run=false,water=true,prior=[],ready=false
 const get=id=>document.getElementById(id)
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
   for(const s of Object.values(viewer.screens)){
    const m=s.material.map?.image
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
  if(packet.action!=='file'||!['Donga','Ilmin'].includes(packet.id))return
  const {id,file,mode}=packet
  const clip=get('clip-'+id)
  if(!file){clip?.querySelector('.restore')?.click();return}
  const format=id==='Donga'&&['front75f','back75f'].includes(mode)?mode:'flat'
  const info=await v.setScreen(id,file,format,packet.frames)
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
      const value=viewer.film(action,data)
      port.postMessage({ticket,value},action==='frame'?[value]:[])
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
