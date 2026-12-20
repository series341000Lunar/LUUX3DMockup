import {launch} from './harness.mjs'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {unzipSync} from 'three/addons/libs/fflate.module.js'
import sharp from 'sharp'
const mode=process.argv[2]||'web',suite=process.argv[3]||'all'
const t=await launch(mode,1500,954)
const {page:p,errors,requests,outside,folder,goto,shot,click,select,legacy,wait,download}=t
const m=mode.includes('mobile'),offline=mode.includes('offline')
const out={mode,suite,errors,outside,checks:[]}
const ensure=what=>{out.checks.push(what);console.log('PASS',what)}
const run=fn=>p.evaluate(fn)
const testPixels=['#f42657','#10cd83']
const dims=[[788,960],[1240,384]]
const labels=['front','sweet','sweetDusk','sweetNight','back','backNight']
const points=[[[1390,897],[927,1212]],[[1304,841],[857,1226]],[[1285,870],[674,1293]],[[1470,813],[1000,1185]],[[1828,780],[1336,1005]],[[1734,780],[1273,992]]]
const before=Date.now()
const path=(key)=>folder+key
const screen=id=>id?'#slot-ILMIN':'#slot-LUUX'
const plate=async(i,file)=>{
 const name=file.split('/').at(-1)
 await p.locator(screen(i)+' input[type=file]').setInputFiles(file)
 await p.waitForFunction(([i,n])=>window.luuxStudio.slots[i].media?.name===n,[i,name])
 await wait(150)
}
const locate=(data,width,channels,[x,y])=>[...data.subarray((y*width+x)*channels,(y*width+x+1)*channels)]
const color=(rgb,i,tol=10)=>{
 const src=[...Buffer.from(testPixels[i].slice(1),'hex')]
 assert.ok(src.every((x,k)=>Math.abs(x-rgb[k])<=tol),'channel '+i+' '+rgb+' instead of '+src)
}
async function pair(){
 for(const [i,[width,height]]of dims.entries()){
  const f=path('plate-'+i+'.png')
  await sharp({create:{width,height,channels:3,background:testPixels[i]}}).png().toFile(f)
  await plate(i,f)
 }
}
async function lookForOverflow(){
 return run(()=>({
  width:innerWidth,height:innerHeight,overhang:document.body.scrollWidth-innerWidth,
  clipped:[...document.querySelectorAll('button, .shot small, .headslot h3')].filter(b=>b.clientWidth>0&&b.scrollWidth>b.clientWidth+3).map(e=>e.id||e.textContent.trim().slice(0,32)).slice(0,12),
  area:document.getElementById('proof').getBoundingClientRect().toJSON()
 }))
}
async function groupCheck(){
 await p.selectOption('#format','png')
 await p.selectOption('#resolution','3000')
 const zip=path('batch.zip')
 await download('#batch',zip)
 const images=unzipSync(readFileSync(zip)),stats=[]
 assert.equal(Object.keys(images).length,6)
 for(const [i,[key,b]]of Object.entries(images).entries()){
  const {data,info}=await sharp(b).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  assert.deepEqual([info.width,info.height],[3000,2000])
  const px=point=>locate(data,info.width,4,point)
  const [A,B]=points[i]
  color(px(A),0);color(px(B),1)
  const tally=[0,0]
  for(let k=0;k<data.length;k+=4){
   if(data[k]===244&&data[k+1]===38&&data[k+2]===87)tally[0]++
   if(data[k]===16&&data[k+1]===205&&data[k+2]===131)tally[1]++
  }
  assert.ok(tally[0]>100000&&tally[1]>4500)
  if(i===1)assert.notDeepEqual(px([829,1278]),[16,205,131,255])
  if(i===3)for(const spot of [[1642,1260],[1668,1284],[1696,1291],[1596,1220]])assert.deepEqual(px(spot),[244,38,87,255])
  assert.notDeepEqual(px([112,140]),[244,38,87,255])
  stats.push({file:key,A:px(A),B:px(B),solidPixels:tally})
 }
 out.batch=stats
 ensure('six photos, per-board RGB, daytime bus and uninterrupted lower right night LEDs')
}
async function runCity(){
 const startCity=Date.now()
 await click('#modes [data-go=city]')
 await p.waitForFunction(()=>window.luuxStudio.cityReady,null,{timeout:120000})
 await wait(850)
 const vf=p.frames().find(f=>f!==p.mainFrame())
 assert.ok(vf)
 await vf.waitForFunction(()=>window.seoul200?.screens.Ilmin.material.map.image?.naturalWidth===1240&&window.seoul200?.screens.Donga.material.map.image?.naturalWidth===788,null,{timeout:45000})
 out.city=await vf.evaluate(()=>({count:seoul200.count,layers:Object.keys(seoul200.groups),views:new Set([...document.querySelectorAll('[data-view]')].map(b=>b.dataset.view)).size,frame:seoul200.current}))
 assert.equal(out.city.count,process.env.LUUX_EDITION==='event'?18207120:17826572);assert.equal(out.city.layers.length,11);assert.equal(out.city.views,41)
 out.startCityMs=Date.now()-startCity
 await shot('city-transfer')
 await vf.locator('#clip-Donga .restore').evaluate(e=>e.click())
 await vf.locator('#clip-Ilmin .restore').evaluate(e=>e.click())
 await vf.locator('[data-day=dusk]').click()
 await wait(420)
 await vf.locator('[data-tab=layers]').click();await vf.locator('#simple').click()
 await vf.locator('#reflections').click()
 await vf.locator('#layers [data-dismiss]').click()
 await wait(1150)
 assert.deepEqual(await vf.evaluate(()=>[seoul200.settings.contextWhite,seoul200.settings.lowTrees,seoul200.settings.reflections,Math.round(seoul200.settings.time*60)]),[true,true,false,1180])
 await shot('city-options')
 await vf.locator('[data-tab=layers]').click();await vf.locator('#showall').click();await vf.locator('#layers [data-dismiss]').click()
 await vf.locator('[data-day=day]').click();await wait(1300);await shot('city')
 await click('#modes [data-go=legacy]');await wait(420)
 assert.equal(await run(()=>luuxStudio.mode),'legacy')
 assert.deepEqual(await run(()=>luuxStudio.slots.map(s=>[s.media.sample,s.media.width])),[[true,1576],[true,1860]])
 await click('#homeLink');await wait(200)
 assert.equal(await run(()=>luuxStudio.mode),'home')
 await click('.choice[data-go=city]');await wait(680)
 assert.equal(p.frames().length,2)
 assert.equal(await vf.evaluate(()=>seoul200.current),'front')
 await click('#modes [data-go=legacy]');await wait(350)
 out.cityTestMs=Date.now()-startCity
 ensure('3D lazy load, media transfer, lights, layers, reflections, navigation')
}
try{
 await goto();await wait(330)
 out.homeMs=Date.now()-before
 await shot('home')
 assert.equal(await run(()=>window.luuxStudio.offline),offline)
 assert.equal(await run(()=>window.luuxStudio.mode),'home')
 assert.ok(!requests.some(u=>u.includes('/3d/')||u.includes('/maps/')||u.includes('/photos/')||u.includes('/full/')))
 assert.ok(await run(()=>!document.querySelector('iframe')))
 const home=await lookForOverflow()
 assert.ok(home.overhang<2)
 out.home=home;ensure('home no 3D downloads or scene requests')
 await legacy()
 out.legacyMs=Date.now()-before
 await shot('legacy')
 assert.equal(await run(()=>document.querySelectorAll('.shot').length),6)
 assert.ok(!requests.some(u=>u.includes('/3d/')||u.includes('/full/')))
 assert.equal(await run(()=>luuxStudio.scene),'front')
 if(!offline){
  out.preloadBytes=await run(()=>performance.getEntriesByType('resource').filter(o=>!o.name.startsWith('data:')).reduce((n,e)=>n+e.transferSize,0))
 }
 out.layout=await lookForOverflow()
 assert.ok(out.layout.overhang<2)
 assert.ok(Math.abs(out.layout.area.width/out.layout.area.height-1.5)<.005)
 await select('sweetDusk');await shot('dusk')
 await select('sweetNight');await shot('night')
 await click('#compare');await shot('original')
 assert.ok(await run(()=>!document.getElementById('originalHint').hidden))
 await click('#compare')
 await click('#larger')
 assert.ok(await run(()=>window.luuxStudio.view.zoom>1))
 await click('#fit')
 assert.equal(await run(()=>luuxStudio.view.zoom),1)
 await click('#slot-LUUX .adjust')
 await p.selectOption('#slot-LUUX [data-field=mode]','wide')
 await click('#slot-LUUX [data-action=flipX]')
 await shot('options')
 await click('#slot-LUUX [data-action=reset]');await click('#slot-LUUX .adjust')
 assert.equal(await run(()=>luuxStudio.slots[0].settings.mode),'auto')
 await pair()
 await shot('both')
 ensure('photo choices, drag/zoom controls, transforms, two local files')
 if(suite==='all'||suite==='photo'){
  await groupCheck()
  await select('sweetNight')
  await click('#transparent')
  const matte=path('sign-only.png')
  await download('#save',matte)
  const data=await sharp(matte).ensureAlpha().raw().toBuffer()
  const px=(x,y)=>locate(data,3000,4,[x,y])
  assert.equal(px(100,100)[3],0);assert.equal(px(1642,1260)[3],255)
  for(let y=1220;y<1290;y++)for(let x=1595;x<1698;x++){
   const at=(y*3000+x)*4
   if(y<1259+(x-1420)*.133)assert.ok(data[at+3]===255&&data[at]===244&&data[at+1]===38&&data[at+2]===87,'LUUX lower right continuity')
  }
  assert.equal(px(1661,1312)[3],0)
  color(px(...points[3][0]),0);color(px(...points[3][1]),1)
  assert.equal(px(...points[3][0])[3],255);assert.equal(px(...points[3][1])[3],255)
  await click('#transparent')
  await p.selectOption('#resolution','1500')
  await p.selectOption('#format','jpg')
  await click('#photoPopup')
  await p.waitForFunction(()=>document.getElementById('outputPreview').naturalWidth===1500)
  await shot('mobile-export')
  await click('#mobilePreview [data-close]')
  ensure('transparent output and long-press preview')
 }
 if(suite==='all'||suite==='city')await runCity()
 if(m||suite==='responsive'){
  out.otherLayouts=[]
  for(const [width,height]of [[360,740],[320,690],[768,1024],[844,390],[1024,768],[1366,768]]){
   await p.setViewportSize({width,height});await wait(385)
   const layout=await lookForOverflow()
   out.otherLayouts.push(layout)
   await shot('legacy-'+width)
   assert.ok(layout.overhang<2)
  }
  ensure('responsive sizes')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 out.success=true
 console.log('verified',out.mode,out.layout,out.homeMs,out.legacyMs,out.preloadBytes)
}catch(e){out.success=false;out.reason=e.stack;console.log(e);await shot('failure').catch(()=>{});process.exitCode=1}
finally{writeFileSync(folder+'test-'+suite+'.json',JSON.stringify(out,null,2));await t.close()}
