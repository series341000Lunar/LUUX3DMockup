import {chromium}from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {preview} from 'vite'
export async function stage(mode='web',W=1580,H=960,query='?view=lumi&water=0'){
 const sub=mode.includes('studio'),offline=mode.includes('offline'),m=mode.includes('mobile'),live=mode.includes('live')
 const folder='checks/visual/'+mode+'/'
 mkdirSync(folder,{recursive:true})
 const root='.'
 const server=offline||live?null:await preview({root:resolve(root||'.'),configFile:false,preview:{host:'127.0.0.1',port:5203,strictPort:false}})
 if(offline&&!sub)throw Error('Offline tests use studio-offline mode')
 const url=live?'https://series341000lunar.github.io/LUUX3DMockup/'+(process.env.LUUX_EDITION==='regular'?'regular/':''):offline?pathToFileURL(resolve('LUUX_Studio.html')).href:server.resolvedUrls.local[0]+(sub?'':'3d/index.html')
 const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(existsSync)
 const deviceScaleFactor=m?2:1
 const args=['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-angle=d3d11']
 // A file:// page with a blob: viewer can put the child frame in a different
 // process. Match its native scale to the emulated phone's CSS pixel ratio.
 if(m&&offline)args.push('--force-device-scale-factor='+deviceScaleFactor)
 const b=await chromium.launch({executablePath:exe,headless:true,args})
 const p=await b.newPage({viewport:m?{width:390,height:844}:{width:W,height:H},deviceScaleFactor,hasTouch:m,isMobile:m,acceptDownloads:true})
 const errors=[],outside=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,755));console.error(errors.at(-1))}})
 p.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:')&&!(live&&r.url().startsWith(url)))outside.push(r.url().slice(0,140))})
 const wait=ms=>p.waitForTimeout(ms)
 const shot=async k=>p.screenshot({path:folder+k+'.png',timeout:68000})
 const close=async()=>{await b.close();await server?.close()}
 try{
  await p.goto(url+(sub?(live?'?mode=3d&view=lumi':'#3d'):query),{timeout:120000,waitUntil:'domcontentloaded'})
  if(sub)await p.waitForFunction(()=>window.luuxStudio?.cityReady,null,{timeout:130000})
  const f=sub?p.frames()[1]:p.mainFrame()
  await f.waitForFunction(()=>window.seoul200||!document.getElementById('error').hidden,null,{timeout:94000})
  if(!await f.evaluate(()=>!!window.seoul200))throw Error(await f.locator('#error-message').innerText())
  await wait(685)
  if(m&&offline){
   const box=await (await f.frameElement()).boundingBox()
   const size=await f.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio}))
   if(!box||Math.abs(box.width-size.width)>1||Math.abs(box.height-size.height)>1||Math.abs(size.dpr-deviceScaleFactor)>.001){
    throw Error('Offline mobile viewport mismatch '+JSON.stringify({box,size}))
   }
  }
  const click=async s=>{await f.locator(s).first().click({timeout:12000});await wait(216)}
  const view=async(id,h)=>{await f.evaluate(([k,t])=>{const a=seoul200;a.view(k,false);if(t!=null)a.setTime(t)},[id,h]);await wait(337)}
  const run=fn=>f.evaluate(fn)
  const download=async(fn,name)=>{
   const d=p.waitForEvent('download',{timeout:70000});await fn()
   const link=await d;await link.saveAs(name);await link.delete()
  }
  return {p,f,folder,wait,shot,click,view,run,download,close,errors,outside}
 }catch(e){await shot('failure');await close();throw e}
}
