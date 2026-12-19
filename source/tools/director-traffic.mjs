import {stage} from './stage.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const mode=process.argv.includes('offline')?'offline':'web'
const app=await stage('studio-'+mode+'-traffic',1540,964)
const {p,f,run,wait,click,errors,outside}=app
const dir=resolve(process.env.EVIDENCE||'checks','traffic-'+mode)
mkdirSync(dir,{recursive:true})
const call=(...args)=>p.evaluate(a=>luuxStudio.camera(...a),args)
const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
const near=(v,w,e=.00001)=>assert.ok(Math.abs(v-w)<=e,v+' vs '+w)
const tests={errors,outside,passed:[]}
const pass=label=>{console.log('PASS',label);tests.passed.push(label)}
const state=()=>run(()=>seoul200.traffic.state())
try{
 const times=await run(()=>{
  const a=seoul200,b=document.getElementById('playSun'),s=document.getElementById('hour')
  return [300,322,480,758,870,943,1180,1193,1290,1349,1380].map(m=>{
   s.value=m;s.dispatchEvent(new Event('input'));b.click()
   const result=[m,a.settings.time*60,a.settings.running];b.click()
   document.getElementById('restart').click();result.push(a.settings.time*60);b.click();return result
  })
 })
 tests.times=times
 for(const [m,v,running,restart] of times){near(v,m);near(restart,m);assert.ok(running)}
 await click('#noon');await click('#playSun');await click('#playSun')
 const paused=await run(()=>seoul200.settings.time)
 assert.ok(paused>12.6&&paused<14.49)
 near(await run(()=>{document.getElementById('playSun').click();return seoul200.settings.time}),paused)
 await click('#playSun')
 pass('selected KST including outside 14:30–21:30, play, pause, resume')
 const t=tests.initial=await state()
 console.log(t)
 assert.equal(t.vehicles,258);assert.ok(t.heads>20&&t.pedestrianHeads>=8)
 await click('#trafficPlay')
 const stopped=await state()
 assert.equal(stopped.running,false)
 await f.selectOption('#trafficSpeed','16');await wait(200)
 near((await state()).seconds,stopped.seconds)
 await click('#trafficPlay');await wait(400)
 const live=await state()
 assert.ok(live.seconds>stopped.seconds+1&&live.speed===16)
 await shot('live');pass('live pause and 16x resume')
 tests.shadows=await run(async()=>{
  const a=seoul200,t=a.traffic
  a.setTime(14.5)
  const mesh=a.groups.Traffic.children.find(o=>o.name==='auto0').children.find(m=>m.isInstancedMesh&&m.castShadow)
  const old=mesh.onBeforeShadow,frames=[]
  let version=-1
  mesh.onBeforeShadow=function(...args){version=mesh.instanceMatrix.version;old.apply(this,args)}
  try{
   for(const speed of [1,2,4,8,16]){
    t.rate(speed)
    await new Promise(requestAnimationFrame)
    for(let i=0;i<5;i++){
     const before=mesh.instanceMatrix.version
     await new Promise(requestAnimationFrame)
     const after=mesh.instanceMatrix.version
     frames.push({speed,before,after,shadow:version})
    }
   }
  }finally{mesh.onBeforeShadow=old}
  return frames
 })
 assert.ok(tests.shadows.every(r=>r.after>r.before&&r.shadow===r.after),JSON.stringify(tests.shadows))
 pass('same-frame shadow render for every live rate')
 await run(()=>{
  const a=seoul200;a.setTime(17);a.freeCamera()
  a.camera.position.set(-44.3,3.4,-47)
  a.controls.target.set(-44.3,4.2,-57);a.controls.update();a.requestDraw()
 })
 for(const [t,ns,ew,pedNS,pedEW] of [[0,'go','stop','walk','stop'],[50.8,'go','stop','blink','stop'],[54,'amber','stop','stop','stop'],[60,'stop','stop','stop','stop'],[65,'stop','go','stop','walk'],[98.8,'stop','go','stop','blink']]){
  await f.evaluate(t=>seoul200.traffic.cue({seconds:t}),t);await wait(300)
  const phase=(await state()).phase
  assert.deepEqual([phase.ns,phase.ew,phase.pedNS,phase.pedEW],[ns,ew,pedNS,pedEW])
  const lights=await run(()=>{
   const root=seoul200.groups.Streets.getObjectByName('S01_Intersection_Signals')
   return [root.getObjectByName('Crosswalk walk').visible,root.getObjectByName('Crosswalk wait').visible,
    Array.from(root.getObjectByName('Traffic light lenses').instanceColor.array.slice(0,9)),
    root.children.filter(o=>o.name==='Crosswalk walk')[2].visible,
    root.children.filter(o=>o.name==='Crosswalk wait')[2].visible]
  })
  assert.equal(lights[0],pedEW==='walk');assert.equal(lights[1],pedEW==='stop')
  assert.equal(lights[3],pedNS==='walk');assert.equal(lights[4],pedNS==='stop')
  assert.ok(lights[2][{go:7,amber:3,stop:0}[ns]]>.85)
  if(t===65||t===0||t===54)await shot('light-'+t)
 }
 pass('synchronized mesh lenses, amber and blinking pedestrian figures')
 await click('#ctToggle');await click('#ctDemo');await call('seek',60)
 for(const n of [1,2,4,8,16,8]){
  await click('[data-rate="'+n+'"]')
  near((await state()).seconds,3.5)
  assert.equal((await call('info')).traffic.speed,n)
 }
 await call('seek',75);near((await state()).seconds,7.5)
 await call('seek',60);await wait(300);await shot('track')
 const marker=await f.locator('[data-traffic="60"]').boundingBox()
 const strip=await f.locator('#ctTrack').boundingBox()
 await p.mouse.move(marker.x+6,marker.y+9);await p.mouse.down()
 await p.mouse.move(strip.x+strip.width*72/210,marker.y+9,{steps:5});await p.mouse.up();await wait(380)
 assert.ok((await call('project')).traffic.some(k=>k.frame===72))
 await click('#ctRoadDelete');assert.equal((await call('project')).traffic.length,4)
 await click('#ctRoadEnabled');near((await state()).seconds,0)
 await click('#ctRoadEnabled');await call('seek',195)
 near((await state()).seconds,63.5)
 assert.equal((await state()).phase.pedEW,'walk')
 await call('trafficKey',72,8);await call('removeTrafficKey',72)
 await assert.rejects(()=>call('trafficKey',30,3))
 pass('all five rates, continuous integrated time, drag, delete, mute, API')
 const result=await run(()=>{
  const a=seoul200,t=a.traffic
  const snap=()=>[t.state().seconds,t.state().phase,JSON.stringify(t.snapshot())]
  const initial=snap(),samples=[]
  a.film('begin',{w:320,h:180,animate:true})
  try{
   for(const n of [0,195,120,0]){
    const b=a.film('frame',{w:320,h:180,time:n/30,images:[]});b.close();samples.push(snap())
   }
  }finally{a.film('end',{})}
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
  return [same(initial,snap()),same(initial,samples[1]),same(samples[0],samples[3]),samples[0][2]!==samples[2][2]]
 })
 assert.ok(result.every(Boolean),JSON.stringify(result))
 pass('all 258 poses and signals deterministic across cuts, film seek and restore')
 await call('seek',12)
 const projectBefore=await call('project'),beforeFold=await call('info')
 await click('#ctFold')
 assert.equal(await f.locator('#ctTrack').isVisible(),false)
 assert.equal(await f.locator('#ctClose').isVisible(),true)
 assert.equal((await call('info')).layout,beforeFold.layout)
 assert.ok((await state()).cued)
 await click('#ctPlay');await wait(260)
 assert.ok((await call('info')).frame>12)
 await click('#ctFold')
 assert.ok((await call('info')).playing)
 await call('pause')
 assert.equal(await f.locator('#ctTrack').isVisible(),true)
 assert.deepEqual(await call('project'),projectBefore)
 await click('#ctFold');await shot('folded')
 await click('#ctClose');assert.ok(!(await state()).cued)
 assert.equal(await f.locator('#director').isVisible(),false)
 await click('#ctToggle');assert.equal(await f.locator('#ctTrack').isVisible(),true)
 assert.deepEqual(await call('project'),projectBefore)
 pass('collapse, play, expand, close and reopen without losing the project')
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 tests.success=true
}catch(e){console.error(e);tests.reason=e.stack;process.exitCode=1;await shot('failure')}
finally{writeFileSync(dir+'/report.json',JSON.stringify(tests,null,2));await app.close()}
