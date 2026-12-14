// Local read-only feasibility probe. Synthetic input only, no website changes.
const fs=require('node:fs'),zlib=require('node:zlib'),{spawnSync}=require('node:child_process')
const {chromium}=require('../../../LUUX3DMockup/source/node_modules/playwright-core')
const root=require('node:path').resolve(__dirname,'../../../LUUX3DMockup')+'/'
const report={node:process.version,assets:{}}
for(const name of ['People','Traffic','Ground','City','Lumi','Donga']){
 const b=zlib.gunzipSync(fs.readFileSync(root+'3d/models/'+name+'.glb.gz'))
 const doc=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())
 const counts=doc.nodes.flatMap(o=>{const k=o.extensions?.EXT_mesh_gpu_instancing?.attributes?.TRANSLATION;return k===undefined?[]:[doc.accessors[k].count]})
 report.assets[name]={animations:doc.animations?.length||0,skins:doc.skins?.length||0,meshes:doc.meshes.length,instanceGroups:counts.length,instances:counts.reduce((a,b)=>a+b,0)}
}
const w=320,h=180,N=120,raw=Buffer.alloc(w*h*3*N)
for(let i=0;i<N;i++)for(let b=0;b<8;b++)if((i>>b)&1)
 for(let j=0;j<h;j++)raw.fill(255,(i*h*w+j*w+40*b)*3,(i*h*w+j*w+40*b+40)*3)
const bundled=require('node:path').resolve(__dirname,'../../../Seoul200/.pydeps/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v9.0.2.exe')
const ff=process.env.FFMPEG_PATH || (fs.existsSync(bundled)?bundled:'ffmpeg')
const enc=spawnSync(ff,['-v','error','-f','rawvideo','-s','320x180','-r','30','-pix_fmt','rgb24','-i','pipe:0','-an','-vcodec','libx264','-pix_fmt','yuv420p','-crf','12','-g','60','-bf','2','-movflags','+faststart','-f','mp4','-y','id-30.mp4'],{input:raw,windowsHide:true})
if(enc.status!==0)throw Error(String(enc.stderr))
const video=fs.readFileSync('id-30.mp4')
const http=require('node:http')
const server=http.createServer((req,res)=>{
 if(req.url==='/clip'){res.writeHead(200,{'Content-Type':'video/mp4'});res.end(video)}
 else {res.writeHead(200,{'Content-Type':'text/html'});res.end('<!doctype html><meta charset="utf-8"><title>Local feasibility probe</title>')}
})
;(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist']})
 try{
  report.chrome=b.version()
  const p=await b.newPage();await p.goto('http://127.0.0.1:'+server.address().port)
  report.browser=await p.evaluate(async()=>{
   const api=Object.fromEntries(['VideoDecoder','VideoEncoder','VideoFrame','showDirectoryPicker','showSaveFilePicker','MediaRecorder','WebSocket'].map(k=>[k,!!window[k]]))
   api.display=!!navigator.mediaDevices?.getDisplayMedia
   const test={}
   for(const [w,h,codec]of [[1920,1080,'avc1.64002a'],[3840,2160,'avc1.640034'],[2192,2976,'avc1.640034'],[2304,6784,'avc1.64003e'],[4728,5760,'avc1.64003e']]){
    const r=await VideoEncoder.isConfigSupported({codec,width:w,height:h,framerate:30,bitrate:18000000}).catch(()=>({supported:false}))
    test[w+'x'+h]={codec,supported:r.supported}
   }
   const v=document.createElement('video');v.muted=true;v.preload='auto'
   const c=document.createElement('canvas');c.width=320;c.height=180;const ctx=c.getContext('2d',{willReadFrequently:true})
   const blob=await (await fetch('/clip')).blob()
   await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=()=>j(Error('decoder failed'));v.src=URL.createObjectURL(blob)})
   const sample=()=>{ctx.drawImage(v,0,0);const a=ctx.getImageData(0,80,320,1).data;let num=0;for(let i=0;i<8;i++)num|=(a[(i*40+20)*4]>125?1:0)<<i;return num}
   const seek=async t=>{if(v.currentTime===t&&!v.seeking)return;await new Promise((r,j)=>{let timer=setTimeout(()=>j(Error('seek timeout')),2000);v.onseeked=()=>{clearTimeout(timer);r()};v.currentTime=t})}
   const out={}
   for(const kind of ['legacyClamp','midpoint']){
    const errors=[],seq=[]
    for(let i=0;i<120;i++){
     const t=kind==='legacyClamp'?Math.min(i/30,v.duration-.02):(i+.5)/30
     await seek(t)
     await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
     const actual=sample()
     seq.push(actual);if(i!==actual)errors.push({frame:i,t,actual})
    }
    out[kind]={errors,last:seq.slice(-5),total:seq.length}
   }
   return {api,test,duration:v.duration,out}
  })
  console.log(report.browser.test,report.browser.out.legacyClamp.errors.length,report.browser.out.midpoint.errors.length);fs.writeFileSync('compare30.json',JSON.stringify(report,null,2))
 }finally{await b.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1;server.close()})
