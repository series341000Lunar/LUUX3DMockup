// node editions/dots/check-home.mjs <event source> [offline]
import {resolve,join} from 'node:path'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
const modules=createRequire(new URL('../../source/package.json',import.meta.url))
const {chromium}=modules('playwright-core')
const offline=process.argv.includes('offline')
const output=resolve('.work/dots-home',offline?'offline':'web')
const root=resolve(process.argv[2])
mkdirSync(output,{recursive:true})
const server=offline?null:await modules('vite').preview({root,configFile:false,preview:{host:'127.0.0.1',port:5383,strictPort:false}})
const url=offline?pathToFileURL(join(root,'LUUX_Studio.html')).href:server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const p=await browser.newPage({viewport:{width:1440,height:870},locale:'ko-KR'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(url))errors.push(r.url())})
 const css=await p.context().newCDPSession(p)
 await css.send('DOM.enable');await css.send('CSS.enable')
 const wait=async lang=>{
  await p.waitForFunction(k=>window.luuxStudio&&document.documentElement.lang===k&&!document.querySelector('#dots-boot'),lang)
  await p.evaluate(()=>document.fonts.ready)
 }
 const shot=name=>p.screenshot({path:join(output,name+'.png'),fullPage:true})
 async function check(lang){
  await wait(lang)
  const text=await p.locator('#home').innerText()
  if(lang==='en')assert(!/[가-힣]/.test(text),text)
  assert(text.includes('Connect the Dots')&&text.includes('A2 · 1:30'))
  assert.equal(await p.locator('#dh-title').innerText(),lang==='ko'?'닷생본부':lang==='en'?'Dots HQ':'Dots 总部')
  assert.equal(await p.locator('#dots-language [aria-pressed=true]').getAttribute('data-lang'),lang.slice(0,2))
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await shot(lang)
 }
 const switchTo=async key=>{
  await p.click('#dots-language summary')
  await p.click('#dots-language [data-lang='+key+']')
  await check(key==='zh'?'zh-CN':key)
 }
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
 await check('en')
 console.log('Default',await p.locator('#home').innerText())
 await p.setViewportSize({width:390,height:850});await check('en');await shot('mobile-en')
 await p.setViewportSize({width:1440,height:870});await check('en')
 await switchTo('ko')
 const {root:doc}=await css.send('DOM.getDocument')
 for(const selector of ['#dh-title','.dh-copy p','[data-event-go=entrance]','[data-event-go=demo]','.dh-trips button:first-child span','.dh-trips button:last-child span','.dh-desk h2']){
  const {nodeId}=await css.send('DOM.querySelector',{nodeId:doc.nodeId,selector})
  const {fonts}=await css.send('CSS.getPlatformFontsForNode',{nodeId})
  console.log(selector,fonts.map(x=>[x.postScriptName,x.glyphCount,x.isCustomFont]))
  assert(fonts.length&&fonts.every(x=>x.isCustomFont&&x.postScriptName.startsWith('NotoSansKR-')),selector+' '+JSON.stringify(fonts))
 }
 await p.reload({waitUntil:'domcontentloaded',timeout:90000});await check('ko')
 await switchTo('zh');await switchTo('en')
 await p.goto(url+'?lang=ko',{waitUntil:'domcontentloaded',timeout:90000});await check('ko')
 assert.deepEqual(errors,[])
 console.log('PASS home, font coverage, choice, saved locale, explicit override',offline?'file':'web')
}finally{await browser.close();await server?.close()}
