import {Input,BlobSource,MP4,WEBM,VideoSampleSink,Output,Mp4OutputFormat,StreamTarget,CanvasSource,canEncodeVideo} from 'mediabunny'

// Output timestamps come from the frame index, never from accumulated playback time.
function rate(n){
 if(n===29.97||Math.abs(n-30000/1001)<.002)return [30000,1001]
 if(n===59.94||Math.abs(n-60000/1001)<.002)return [60000,1001]
 if(n===23.976||Math.abs(n-24000/1001)<.002)return [24000,1001]
 return [n,1]
}
async function reader({file,frames},seq,cleanup){
 if(frames){
  const [n,d]=rate(seq)
  let last=-1,img
  cleanup.push(()=>img?.close())
  return {fps:n/d,duration:frames.length*d/n,async at(t){
   const i=Math.min(frames.length-1,Math.floor(t*n/d+1e-7))
   if(i!==last){
    const next=await createImageBitmap(frames[i])
    if(img&&(img.width!==next.width||img.height!==next.height)){
     next.close();throw Error('시퀀스 크기 불일치 · '+frames[i].name)
    }
    img?.close();img=next;last=i
   }
   return img
  }}
 }
 const input=new Input({source:new BlobSource(file),formats:[MP4,WEBM]})
 let iter,current,next
 async function reset(){
  current?.close();next?.close();current=next=null
  await iter?.return()
 }
 cleanup.push(async()=>{try{await reset()}finally{input.dispose()}})
 const track=await input.getPrimaryVideoTrack()
 if(!track||!await track.canDecode())throw Error('디코딩 불가 · '+file.name+' 대신 JPG/PNG 시퀀스를 선택하세요.')
 const start=await track.getFirstTimestamp(),duration=await track.computeDuration()-start
 if(!(duration>0&&Number.isFinite(duration)))throw Error('영상 길이 오류 · '+file.name)
 const stats=await track.computePacketStats(240)
 const fps=stats.averagePacketRate
 const surface=new OffscreenCanvas(await track.getDisplayWidth(),await track.getDisplayHeight())
 const ctx=surface.getContext('2d'),sink=new VideoSampleSink(track)
 // Container timestamps (notably WebM) can be rounded to a coarse timebase.
 // Keep one presentation sample of lookahead and restart only on wrap.
 const epsilon=.50001/await track.getTimeResolution()+.000001
 let previous=-1
 return {duration,fps,async at(t){
  if(!iter||t<previous){
   await reset()
   iter=sink.samples()
   next=(await iter.next()).value
  }
  previous=t
  let changed=false
  while(next&&next.timestamp-start<=t+epsilon){
   current?.close();current=next;next=null
   next=(await iter.next()).value;changed=true
  }
  if(!current)throw Error('표시 시각 오류 · '+file.name)
  if(changed){
   ctx.clearRect(0,0,surface.width,surface.height)
   current.draw(ctx,0,0,surface.width,surface.height)
  }
  return surface
 }}
}
async function writable(dir,name){
 const handle=await dir.getFileHandle(name,{create:true})
 if((await handle.getFile()).size)throw Error('기존 파일이 있습니다. 새 폴더에서 다시 시도하세요.')
 return handle.createWritable()
}
export async function movie({w,h,seconds,seq,fps,format,loop,start=0,count,preview=false},inputs,paint,root,progress,signal){
 const cleanup=[]
 let output,stream,done=false
 try{
  if(![w,h].every(x=>Number.isInteger(x)&&x>=16&&x<=8192)||w*h>16777216||!(seconds>0&&seconds<=3600))throw Error('크기 16~8192px, 최대 16MP · 길이 0초 초과~3600초')
  const sources=[]
  for(const source of inputs){
   signal.throwIfAborted()
   sources.push({...await reader(source,seq,cleanup),id:source.id})
  }
  const original=sources[0]?.fps
  const [n,d]=rate(fps||(Number.isFinite(original)&&original>0?original:30))
  const length=Math.ceil(seconds*n/d-1e-8)
  if(!Number.isInteger(start)||start<0||start>=length||count!=null&&(!Number.isInteger(count)||count<1))throw Error('프레임을 확인하세요.')
  const total=Math.min(count??length,length-start)
  const canvas=preview?null:document.createElement('canvas')
  if(canvas){canvas.width=w;canvas.height=h}
  const avc=!preview&&format==='mp4',bitrate=Math.round(Math.max(1000000,Math.min(100000000,w*h*n/d*.21)))
  if(avc&&(w%2||h%2||!window.VideoEncoder||!await canEncodeVideo('avc',{width:w,height:h,frameRate:n/d,bitrate})))
   throw Error('H.264 지원 불가 · 짝수 가로·세로, 낮은 해상도 또는 JPG/PNG를 선택하세요.')
  const folder=preview?null:'LUUX_'+new Date().toISOString().replace(/\D/g,'')+'_'+crypto.randomUUID().slice(0,8)
  signal.throwIfAborted()
  const dir=preview?null:await root.getDirectoryHandle(folder,{create:true})
  let encoder
  if(avc){
   stream=await writable(dir,'LUUX.mp4')
   const target=new StreamTarget(new WritableStream({write:chunk=>stream.write(chunk)}),{chunked:true,chunkSize:1048576})
   output=new Output({format:new Mp4OutputFormat({fastStart:false}),target})
   encoder=new CanvasSource(canvas,{codec:'avc',bitrate,keyFrameInterval:2})
   output.addVideoTrack(encoder,{frameRate:n/d})
   await output.start()
  }
  for(let i=0;i<total;i++){
   signal.throwIfAborted()
   const images=[],time=(start+i)*d/n
   for(const src of sources){
    const t=loop?time-Math.floor(time/src.duration+1e-9)*src.duration:Math.min(time,src.duration)
    images.push([src.id,await src.at(Math.max(0,t))])
   }
   await paint(canvas,images,time)
   signal.throwIfAborted()
   if(preview){done=true;return}
   if(avc)await encoder.add(i*d/n,d/n)
   else{
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,format==='jpg'?'image/jpeg':'image/png',.97))
    if(!blob)throw Error('이미지 생성 실패')
    stream=await writable(dir,'LUUX_'+String(start+i).padStart(6,'0')+'.'+format)
    await stream.write(blob);await stream.close();stream=null
   }
   progress(i+1,total,n/d)
  }
  signal.throwIfAborted()
  if(avc){await output.finalize();signal.throwIfAborted();await stream.close()}
  done=true
  return {folder,total,fps:n/d}
 }finally{
  if(!done){
   try{await output?.cancel()}catch{}
   try{await stream?.abort()}catch{}
  }
  for(const close of cleanup)await close()
 }
}
