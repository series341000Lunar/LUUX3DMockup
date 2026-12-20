import {defaults} from './projection.js'

// The viewer owns the memo clock. Legacy asks for one transferable frame at
// a time, even in the offline Blob viewer. Never replace the underlying file.
export function sharedSignage(city,slots,message,isLive){
 let generation=0,pulling=false
 const layers=()=>slots.map(slot=>slot.memo?
  {media:slot.memo,settings:{...defaults(),enabled:slot.settings.enabled}}:slot)
 function leave(){
  generation++
  for(const s of slots){
   const v=s.media?.video
   if(!s.memo)s.resume=!!v&&!v.paused
   v?.pause()
  }
 }
 async function read(){
  const turn=++generation
  const requests=slots.map(s=>s.request)
  const data=await city.read(slots)
  if(turn!==generation)return false
  let changed=false
  await Promise.all(slots.map(async(s,i)=>{
   if(requests[i]!==s.request)return
   const row=data?.[i]
   if(row){
    const incoming=row.key!==s.sourceKey
    if(incoming){
     changed=true
     const pending=s.request+1
     await s.replace(row.frames||row.file||null,row.file?'file':'sample',false,row.key)
     if(turn!==generation||pending!==s.request)return
     if(s.sourceKey!==row.key)throw Error('공유 파일을 열 수 없습니다.')
     s.settings.mode='auto'
    }
    if(row.mapping&&s.media?.file){
     const mapped={bakerFront:'front75f',bakerBack:'back75f'}[row.mapping]||row.mapping
     if(incoming||mapped!=='flat'||['front75f','back75f'].includes(s.settings.mode))s.settings.mode=mapped
     s.sync()
    }
    if(s.media?.video){
     s.resume=row.playing
     if(Number.isFinite(row.time))s.media.video.currentTime=row.time
    }
    if(row.memo){
     const request=s.request
     const packet=await city.film('memo',{op:'preview'})
     if(turn!==generation||request!==s.request){packet?.bitmap.close();return}
     changed=true
     s.setMemo(packet)
    }else s.setMemo(null)
   }
   if(!s.memo&&s.resume&&s.media?.video)await s.media.video.play().catch(()=>{})
  }))
  return turn===generation&&changed
 }
 async function control(s,op){
  const turn=generation,request=s.request
  if(!s.memo||!isLive())return
  try{
   const packet=await city.film('memo',{op})
   if(turn!==generation||request!==s.request||!s.memo||!isLive()){packet?.bitmap.close();return}
   if(op==='restore'){
    s.setMemo(null)
    if(s.resume&&s.media?.video)await s.media.video.play().catch(()=>{})
   }else if(packet)s.setMemo(packet)
  }catch(e){
   if(s.memo)s.memo.running=false
   message(e.message)
  }
 }
 function tick(){
  const slot=slots.find(s=>s.memo?.running&&s.settings.enabled)
  if(!slot||pulling||!isLive()||document.hidden)return
  pulling=true
  control(slot,'tick').finally(()=>{
   pulling=false
   if(slot.memo?.running&&isLive())requestAnimationFrame(tick)
  })
 }
 return {layers,leave,read,control,tick}
}
