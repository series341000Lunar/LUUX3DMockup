const fs=require('node:fs'),{execFileSync}=require('node:child_process')
const {chromium}=require('../../../LUUX3DMockup/source/node_modules/playwright-core')
const bundled=require('node:path').resolve(__dirname,'../../../Seoul200/.pydeps/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe')
const ff=process.env.FFMPEG_PATH || (fs.existsSync(bundled)?bundled:'ffmpeg')
const video=fs.readFileSync('frame-id.mp4')
const map=execFileSync(ff,['-loglevel','error','-i','frame-id.mp4','-map','0:v:0','-c:v','copy','-f','framecrc','pipe:1'],{windowsHide:true,encoding:'utf8'})
const tb=Number(map.match(/#tb 0: 1\/(\d+)/)[1])
const desc=video.indexOf('avcC')
const config=video.subarray(desc+4,desc-4+video.readUInt32BE(desc-4))
let at=video.indexOf('mdat')+4
const packets=map.split(/\r?\n/).filter(x=>x.startsWith('0,')).map(line=>{
 const [s,dts,pts,dt,n]=line.split(',').map(Number)
 const piece=video.subarray(at,at+n);at+=n
 return {timestamp:Math.round(pts*1e6/tb),duration:Math.round(dt*1e6/tb),type:line.includes('F=0x0')?'delta':'key',data:[...piece]}
})
const srv=require('http').createServer((req,res)=>{res.end('<html><title>Frame check</title></html>')})
;(async()=>{
 await new Promise(r=>srv.listen(0,'127.0.0.1',r))
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
 try{
  const p=await browser.newPage()
  await p.goto('http://127.0.0.1:'+srv.address().port)
  const a=await p.evaluate(async({description,packets})=>{
   const desc=new Uint8Array(description)
   const codec='avc1.'+[...desc.subarray(1,4)].map(a=>a.toString(16).padStart(2,'0')).join('')
   const frames=[],errors=[]
   const canvas=document.createElement('canvas');canvas.width=320;canvas.height=180
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   const d=new VideoDecoder({output:f=>{
    ctx.drawImage(f,0,0);let id=0
    const row=ctx.getImageData(0,80,320,1).data
    for(let i=0;i<8;i++)id|=Number(row[(i*40+20)*4]>125)<<i
    frames.push([Math.round(f.timestamp*60/1e6),id])
    f.close()
   },error:e=>errors.push(e.message)})
   d.configure({codec,description:desc})
   for(const pkt of packets)d.decode(new EncodedVideoChunk({...pkt,data:new Uint8Array(pkt.data)}))
   await d.flush();d.close()
   return {codec,frames,errors,wrong:frames.filter(([pts,id],i)=>i!==id||id!==pts).length}
  },{description:[...config],packets})
  fs.writeFileSync('sequential.json',JSON.stringify(a))
  console.log(a.codec,'packets',packets.length,'decoded',a.frames.length,'mismatch',a.wrong,'last',a.frames.slice(-4),a.errors)
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close()})
