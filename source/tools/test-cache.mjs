import {chromium} from 'playwright-core'
import {createServer} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
import {resolve,sep,extname} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const live=process.argv.includes('--live')
const root=resolve('dist')
const prefix='/LUUX3DMockup/'+(live&&process.env.LUUX_EDITION==='regular'?'regular/':'')
const sha=data=>createHash('sha256').update(data).digest('hex')
const serverLog=[],workerLog=[],pageErrors=[]
let change=false,blocked=false
const server=createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname
 const key=name.slice(prefix.length)||'index.html'
 const file=resolve(root,key)
 if(blocked||!name.startsWith(prefix)||!file.startsWith(root+sep)||!existsSync(file)){
  res.writeHead(404);res.end();return
 }
 let data=readFileSync(file)
 serverLog.push(key)
 if(change){
  const old=readFileSync(resolve(root,'credits.txt'))
  const next=Buffer.concat([old,Buffer.from(' v2')])
  if(key==='sw.js')data=Buffer.from(data.toString().replace(sha(old),sha(next)).replace('"'+sha(next)+'",\n  '+old.length,'"'+sha(next)+'",\n  '+next.length))
  if(key==='credits.txt')data=next
 }
 const type={'.woff2':'font/woff2','.css':'text/css','.js':'text/javascript','.html':'text/html','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'}[extname(key)]||'application/octet-stream'
 res.writeHead(200,{'Content-Type':type,'Content-Length':data.length,'Cache-Control':'no-store'});res.end(data)
})
if(!live)await new Promise(done=>server.listen(0,'127.0.0.1',done))
const base=live?'https://series341000lunar.github.io'+prefix:'http://127.0.0.1:'+server.address().port+prefix
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']})
const ctx=await browser.newContext({viewport:{width:1440,height:900}})
ctx.on('request',r=>{if(r.serviceWorker())workerLog.push(r.url())})
let p
async function open(query=''){
 p=await ctx.newPage()
 p.on('pageerror',e=>pageErrors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log('console error',m.text().slice(0,150))})
 await p.goto(base+query,{waitUntil:'domcontentloaded',timeout:60000})
 await p.waitForFunction(()=>navigator.serviceWorker.controller&&(window.luuxStudio||location.pathname.includes('/3d/')),null,{timeout:25000})
}
const report=async()=>p.evaluate(async()=>{
 const reg=await navigator.serviceWorker.ready
 const keys=await (await caches.open('luux-studio:'+reg.scope)).keys()
 return {cached:keys.length,models:keys.filter(k=>k.url.includes('.glb.gz')).length}
})
async function credit(f){
 const badge=await f.evaluate(()=>{
  const el=document.querySelector('.luux-credit')
  const r=el.getBoundingClientRect()
  const conflict=[...document.querySelectorAll('button,a,input,select,.cameras')].find(node=>{
   const b=node.getBoundingClientRect()
   return b.width&&b.height&&b.left<r.right&&b.right>r.left&&b.bottom>r.top&&b.top<r.bottom
  })
  return [el.textContent,r.width>0&&r.left>=0&&r.right<=innerWidth&&innerHeight-r.bottom<37,conflict?.outerHTML.slice(0,100)||'']
 })
 assert.deepEqual(badge,['2027 / LEE JUNGHO / LUNARGRAPHICS',true,''])
}
async function city(){
 const start=Date.now()
 if(await p.evaluate(()=>luuxStudio.mode!=='city'))await p.click('button[data-go=city]:visible')
 await p.waitForFunction(()=>luuxStudio.cityReady,null,{timeout:120000})
 const f=p.frames()[1]
 assert.equal(await f.evaluate(()=>seoul200.count),process.env.LUUX_EDITION==='event'?18207120:17826572)
 await credit(f)
 await f.locator('[data-day=night]').click()
 assert.ok(await f.evaluate(()=>seoul200.settings.night))
 console.log('3D',Date.now()-start,'ms',await report())
}
try{
 await open()
 await credit(p)
 assert.equal((await report()).models,0)
 if(!process.argv.includes('--update-only')){
 await p.click('.choice[data-go=legacy]')
 await p.waitForFunction(()=>luuxStudio.scene==='front')
 await credit(p)
 await city()
 assert.equal((await report()).models,11)
 await p.close()
 const hits=workerLog.length
 await open('#3d')
 await city()
 const downloads=workerLog.slice(hits).filter(n=>n.includes('.glb.gz'))
 console.log('additional model requests',downloads.length)
 assert.equal(downloads.length,0)
 }
 await p.click('#help')
 await p.waitForFunction(()=>!document.querySelector('#saveOffline').disabled)
 console.log('to save',await p.locator('#saveOffline').textContent())
 await p.click('#saveOffline')
 await p.waitForFunction(()=>{
  const label=document.documentElement.lang==='en'?'All files saved ✓':'전체 저장 완료 ✓'
  return document.querySelector('#saveOffline').textContent===label
 },null,{timeout:150000})
 console.log('complete',await report())
 if(!process.argv.includes('--update-only')){
 await p.close()
 blocked=true;await ctx.setOffline(true)
 await open('?mode=legacy&view=sweetNight')
 await p.waitForFunction(()=>luuxStudio.scene==='sweetNight')
 for(const id of ['sweet','front','backNight','back','sweetDusk','sweetNight']){
  await p.click('[data-shot='+id+']')
  await p.waitForFunction(k=>luuxStudio.scene===k,id)
 }
 const print=await p.evaluate(async()=>{const {blob,w,h}=await luuxStudio.renderImage('sweetNight',{scale:'original'});return [w,h,blob.size]})
 console.log('offline 6 photos, original PNG',print)
 assert.deepEqual(print.slice(0,2),[6000,4000]);assert.ok(print[2]>1000000)
 await city()
 await p.close()
 await open('3d/index.html?view=front75f&guide=1')
 await p.waitForFunction(()=>window.seoul200?.current==='front75f',null,{timeout:90000})
 console.log('offline direct 3D',await report())
 }
 if(!live){
  blocked=false;await ctx.setOffline(false);serverLog.length=0;change=true
  const versions=await p.evaluate(async()=>{
   const r=await navigator.serviceWorker.ready
   await r.update()
   for(let i=0;i<300;i++){
    if(r.waiting?.state==='installed'){
     const keys=await (await caches.open('luux-studio:'+r.scope)).keys()
     return keys.filter(k=>k.url.startsWith(r.scope+'credits.txt?')).length
    }
    await new Promise(done=>setTimeout(done,50))
   }
   throw Error('Update did not reach installed state')
  })
  assert.equal(versions,2)
  assert.deepEqual(serverLog.filter(k=>k!=='sw.js'),['credits.txt'])
  console.log('update',serverLog)
  await p.close()
  await new Promise(r=>setTimeout(r,600))
  await open()
  assert.equal(await p.evaluate(async()=>(await (await fetch('./credits.txt')).text()).endsWith(' v2')),true)
  assert.equal((await report()).models,11)
 }
 assert.deepEqual(pageErrors,[])
 console.log('PASS',base)
} catch(e){
 console.error(e)
 if(p&&!p.isClosed())console.log((await p.locator('body').innerText()).slice(-480))
 process.exitCode=1
} finally{await browser.close();server.close()}
