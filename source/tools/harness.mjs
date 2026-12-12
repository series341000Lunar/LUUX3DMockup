import {chromium} from 'playwright-core'
import {existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {preview} from 'vite'
export async function launch(mode='web',w=1540,h=964){
 const offline=mode.includes('offline'),mobile=mode.includes('mobile')
 const host=offline?null:await preview({configFile:false,preview:{port:5282,host:'127.0.0.1',strictPort:false}})
 const url=offline?pathToFileURL(resolve('LUUX_Studio.html')).href:host.resolvedUrls.local[0]
 const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync)
 const browser=await chromium.launch({executablePath:exe,headless:true,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-gpu','--enable-unsafe-swiftshader','--use-angle=d3d11']})
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:w,height:h},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,acceptDownloads:true})
 page.setDefaultTimeout(28000)
 const errors=[],requests=[],outside=[],folder='checks/'+mode+'/'
 mkdirSync(folder,{recursive:true})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,350));console.error(errors.at(-1))}})
 page.on('pageerror',e=>{errors.push(e.message.slice(0,420));console.log('Page error',e.message.slice(0,420))})
 page.on('request',r=>{
  const req=r.url()
  if(/^https?:/.test(req)&&!req.startsWith('http://127.0.0.1:'))outside.push(req.slice(0,115))
  if(!req.startsWith('data:')&&!req.startsWith('blob:'))requests.push(req.slice(0,128))
 })
 const goto=async(query='')=>{
  await page.goto(url+query,{waitUntil:'domcontentloaded',timeout:120000})
  await page.waitForFunction(()=>window.luuxStudio,null,{timeout:25000})
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.src).map(i=>i.decode()))})
 }
 const close=async()=>{await browser.close();await host?.close()}
 const shot=async(name,fullPage=false)=>page.screenshot({path:folder+name+'.png',fullPage,timeout:60000})
 const wait=ms=>page.waitForTimeout(ms)
 const click=async match=>{await page.locator(match).first().click();await wait(124)}
 const select=async scene=>{
  await click('[data-shot="'+scene+'"]')
  await page.waitForFunction(id=>window.luuxStudio.scene===id&&!document.querySelector('#save').disabled,scene,{timeout:45000})
  await wait(155)
 }
 const legacy=async()=>{
  await click('.choice[data-go=legacy]')
  await page.waitForFunction(()=>window.luuxStudio.scene&&!document.querySelector('#save').disabled,null,{timeout:45000})
  await wait(210)
 }
 const download=async(button,dest)=>{
  const d=page.waitForEvent('download',{timeout:120000})
  await click(button)
  const link=await d
  await link.saveAs(dest);await link.delete()
  await wait(110)
  return link.suggestedFilename()
 }
 return {host,browser,folder,page,errors,requests,outside,goto,shot,legacy,download,wait,select,click,close}
}
