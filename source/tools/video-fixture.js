import {movie} from '../src/movie.js'
import {sequence} from '../src/sequence.js'
import {Input,BlobSource,MP4,VideoSampleSink,Output,WebMOutputFormat,BufferTarget,CanvasSource} from 'mediabunny'
const ok=(v,msg)=>{if(!v)throw Error(msg)}
const get=async(dir,name)=> (await dir.getFileHandle(name)).getFile()
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const stamp=(c,i)=>{
 const ctx=c.getContext('2d')
 ctx.fillStyle='#111';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='white'
 for(let j=0;j<12;j++)if(i&(1<<j))ctx.fillRect(j*16,0,16,48)
}
function check(c,i,x=0){
 const data=c.getContext('2d').getImageData(x,18,192,1).data
 let id=0
 for(let j=0;j<12;j++)if(data[4*(j*16+8)]>128)id+=1<<j
 ok(id===i,'ID '+id+' expected '+i+' x='+x)
}
export async function inspect(file,w,h,count,fps,read){
 const input=new Input({source:new BlobSource(file),formats:[MP4]})
 try{
  const t=await input.getPrimaryVideoTrack()
  ok(await t.getCodec()==='avc'&&await t.getDisplayWidth()===w&&await t.getDisplayHeight()===h&&!await input.getPrimaryAudioTrack(),'MP4 metadata')
  let i=0
  const c=surface(w,h)
  for await(const s of new VideoSampleSink(t).samples()){
   ok(Math.abs(s.timestamp-i/fps)<.00006,'PTS '+i+' '+s.timestamp)
   s.draw(c.getContext('2d'),0,0);s.close()
   read?.(c,i++)
   if(!read)i++
  }
  ok(i===count,'count '+i+' expected '+count)
 }finally{input.dispose()}
}
export async function run(fps,format){
 const root=await navigator.storage.getDirectory()
 const config={w:192,h:96,fps,format:'mp4',seconds:20,seq:30,loop:true}
 const hz=fps===29.97?30000/1001:fps===59.94?60000/1001:fps
 const count=Math.ceil(20*hz)
 const render=async(opts,inputs,paint)=>{
  const r=await movie(opts,inputs,paint,root,()=>{},new AbortController().signal)
  ok(r.total===count,'total')
  return root.getDirectoryHandle(r.folder)
 }
 let frame=0
 const src=await get(await render(config,[],c=>stamp(c,frame++)),'LUUX.mp4')
 await inspect(src,192,96,count,hz,check)
 const inputs=[{file:src,id:0}]
 for(const kind of [format,'mp4']){
  const dir=await render({...config,format:kind},inputs,(c,[[,img]])=>c.getContext('2d').drawImage(img,0,0))
  if(kind==='mp4')await inspect(await get(dir,'LUUX.mp4'),192,96,count,hz,check)
  else{
   const names=[]
   for await(const name of dir.keys())names.push(name)
   ok(names.length===count,'file count')
   const c=surface(192,96)
   for(const [i,name] of names.sort().entries()){
    ok(name==='LUUX_'+String(i).padStart(6,'0')+'.'+kind,'filename')
    const img=await createImageBitmap(await get(dir,name))
    ok(img.width===192&&img.height===96,'image size')
    c.getContext('2d').drawImage(img,0,0);img.close();check(c,i)
   }
  }
 }
 return {fps,count,format,mp4:true}
}
export async function mixed(){
 const root=await navigator.storage.getDirectory()
 const c=surface(192,96),files=[]
 const target=new BufferTarget(),out=new Output({target,format:new WebMOutputFormat()})
 const enc=new CanvasSource(c,{codec:'vp9',bitrate:1000000})
 out.addVideoTrack(enc);await out.start()
 for(let i=0;i<13;i++){
  stamp(c,i)
  await enc.add(i/30,1/30)
  files.push(new File([await new Promise(r=>c.toBlob(r))],'test'+i+'.png',{type:'image/png'}))
 }
 await out.finalize()
 const file=new File([target.buffer],'test.webm',{type:'video/webm'})
 for(const pair of [[files[0],files[2]],[files[1],files[1]]]){
  let thrown=false;try{sequence(pair)}catch{thrown=true}
  ok(thrown,'sequence validation')
 }
 const frames=sequence(files.reverse())
 const cfg={w:384,h:96,seconds:1,seq:30,fps:30,loop:false,format:'mp4'}
 const r=await movie(cfg,[{id:0,file},{id:1,frames}],(c,images)=>{
  for(const [id,img] of images)c.getContext('2d').drawImage(img,id*192,0)
 },root,()=>{},new AbortController().signal)
 await inspect(await get(await root.getDirectoryHandle(r.folder),'LUUX.mp4'),384,96,30,30,(c,i)=>{
  for(const x of [0,192])check(c,Math.min(i,12),x)
 })
 window.mixedInput=[file,frames]
}
export async function install(){
 const root=await navigator.storage.getDirectory()
 parent.showDirectoryPicker=async()=>root
 const make=async(id)=>{
  let i=0
  const cfg={w:320,h:180,seconds:2,seq:30,fps:30,loop:true,format:'mp4'}
  const r=await movie(cfg,[],c=>{
   const ctx=c.getContext('2d')
   ctx.fillStyle=['#ff2244','#00cc88','#5577ff'][(Math.floor(i/10)+id)%3];ctx.fillRect(0,0,320,180)
   ctx.fillStyle='white';ctx.font='bold 56px Arial';ctx.textAlign='center';ctx.fillText(String(i++),160,110)
  },root,()=>{},new AbortController().signal)
  await parent.luuxStudio.slots[id].replace(new parent.File([await get(await root.getDirectoryHandle(r.folder),'LUUX.mp4')],'motion.mp4',{type:'video/mp4'}))
 }
 await make(0);await make(1)
}
export async function result({w,h,count}){
 const folder=parent.document.querySelector('#filmStatus').textContent.split(' · ').at(-1)
 const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle(folder)
 const file=await get(dir,'LUUX.mp4')
 const seen=new Set()
 await inspect(file,w,h,count,30,(c,i)=>{
  if(i%10===0)seen.add(c.toDataURL('image/jpeg'))
 })
 ok(seen.size>=2,'static output')
 return new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result.split(',')[1]);a.readAsDataURL(file)})
}
