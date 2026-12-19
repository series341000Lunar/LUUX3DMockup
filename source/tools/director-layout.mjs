import {stage} from './stage.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const offline=process.argv.includes('offline')
const app=await stage('studio-'+(offline?'offline':'web')+'-path',1540,964)
const {p,f,run,wait,click,errors,outside}=app
const dir=resolve(process.env.EVIDENCE||'checks','layout-'+(offline?'offline':'web'))
mkdirSync(dir,{recursive:true})
const call=(...args)=>p.evaluate(a=>luuxStudio.camera(...a),args)
const state=()=>call('info')
const frame=async n=>{await call('seek',n);await wait(300)}
const g=()=>run(()=>luuxDirector.handles())
const project=()=>call('project')
const capture=()=>call('capture')
const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
const near=(v,w,e=.0001)=>assert.ok(Math.abs(v-w)<=e,v+' vs '+w)
const tests={errors,outside,passed:[]}
const pass=label=>{console.log('PASS',label);tests.passed.push(label)}
try{
 await click('#ctToggle');await click('#ctDemo');await wait(500)
 assert.ok((await state()).layout)
 const box=await f.locator('#ctOrbit').boundingBox()
 const mouseAt=q=>[q.x+box.x,q.y+box.y]
 const start=await g()
 console.log('handles',JSON.stringify(start))
 await shot('route')
 await p.mouse.click(...mouseAt(start.points[1]));await wait(300)
 assert.equal((await state()).frame,119)
 const face=async()=>{
  const dot=await run(()=>{
   const a=seoul200,k=luuxDirector.sample(luuxDirector.info().frame)
   const v=a.camera.position.clone()
   return a.camera.getWorldDirection(v).dot(a.camera.position.clone().fromArray(k.lookAt).sub(a.camera.position).normalize())
  })
  near(dot,1)
 }
 await face()
 pass('picked an actual world key sphere')
 for(const axis of [0,1,2]){
  const before=await capture(),{origin,handles}=await g()
  const tip=handles.find(h=>h.i===axis).tip
  await p.mouse.move(...mouseAt(tip));await p.mouse.down()
  await p.mouse.move(...mouseAt({x:tip.x+(tip.x-origin.x)*.22,y:tip.y+(tip.y-origin.y)*.22}),{steps:4})
  await wait(200)
  const live=await capture()
  console.log('axis',axis,before.eye,live.eye)
  assert.ok(Math.abs(live.eye[axis]-before.eye[axis])>.2)
  for(let i=0;i<3;i++)if(i!==axis)near(before.eye[i],live.eye[i])
  await p.mouse.up();await wait(250);await face()
  await call('undo');await wait(230)
  near((await capture()).eye[axis],before.eye[axis])
 }
 pass('XYZ drag before mouseup, target stays locked, single undo per drag')
 const coords=await g()
 await p.mouse.click(...mouseAt(coords.aimPoint));await wait(350)
 assert.equal((await g()).selected,'aim')
 const beforeAim=await capture()
 await f.fill('#ctPosY','68.5');await wait(240)
 near((await call('sample',119)).lookAt[1],68.5)
 assert.notDeepEqual((await capture()).q,beforeAim.q)
 await face();await shot('target')
 await click('#ctTarget')
 assert.equal((await state()).targeted,false);assert.equal((await g()).aimPoint,null)
 const free=await capture()
 await f.fill('#ctPosX','-64');await wait(250)
 const shifted=await capture()
 near(shifted.eye[0],-64);near(shifted.q[0],free.q[0])
 await click('#ctTarget');await face()
 pass('target selected, live numeric entry, free rotation, target re-enable')
 await click('#ctPick')
 await p.mouse.click(box.x+box.width*.51,box.y+box.height*.4)
 await wait(480)
 const picked=(await call('sample',119)).lookAt
 assert.ok(Math.abs(picked[1]-68.5)>.01)
 await face();pass('surface picked')
 await call('demo');await frame(60)
 await call('setPoint','eye',[-78,66,82])
 assert.equal((await project()).takes[0].keys.length,3)
 await frame(30);await face()
 await frame(60)
 const preview=await g()
 assert.equal(preview.points.length,3)
 await shot('middle')
 await frame(0);near(await run(()=>seoul200.settings.time),14.5)
 await frame(55);near(await run(()=>seoul200.settings.time),17)
 const slider=f.locator('#ctSunHour')
 await slider.press('End');await wait(310)
 near(await run(()=>seoul200.settings.time),23)
 assert.equal((await project()).sun.length,4)
 await shot('night')
 const marker=await f.locator('[data-sun="55"]').boundingBox()
 const strip=await f.locator('#ctTrack').boundingBox()
 await p.mouse.move(marker.x+6,marker.y+9);await p.mouse.down()
 await p.mouse.move(strip.x+strip.width*72/210,marker.y+9,{steps:5});await p.mouse.up();await wait(420)
 assert.ok((await project()).sun.some(k=>k.frame===72))
 await click('#ctSunDelete');assert.equal((await project()).sun.length,3)
 await click('#ctLightEnabled');assert.equal((await state()).hour,null)
 const off=await run(()=>seoul200.settings.time)
 await frame(119);near(await run(()=>seoul200.settings.time),off)
 await click('#ctLightEnabled');await frame(209)
 near(await run(()=>seoul200.settings.time),21.5)
 pass('KST interpolation, insert, retime, delete, mute and restore')
 await frame(120);await shot('walk')
 const walk=await capture()
 await call('setPoint','eye',[walk.eye[0],walk.eye[1]+.3,walk.eye[2]])
 near((await capture()).eye[1],walk.eye[1]+.3)
 await assert.rejects(()=>call('setPoint','eye',[0,1.72,0]))
 near((await capture()).eye[1],walk.eye[1]+.3)
 pass('walk eye height and obstacle guard')
 await call('demo');await frame(0)
 const daylight=await run(async()=>{
   const v=seoul200,buf=[]
   v.film('guide',{aspect:16/9});v.film('begin',{w:320,h:180,animate:true})
   try{
    for(const t of [0,209/30,0]){
     const a=v.film('frame',{w:320,h:180,time:t,images:[]})
     const c=document.createElement('canvas');c.width=320;c.height=180
     const ctx=c.getContext('2d');ctx.drawImage(a,0,0);a.close()
     const data=ctx.getImageData(0,0,320,165).data
     let y=0;for(let i=0;i<data.length;i+=4)y+=.21*data[i]+.72*data[i+1]+.07*data[i+2]
     buf.push([v.settings.time,y/(320*165)])
    }
   }finally{v.film('end',{})}
   return {samples:buf,restored:v.settings.time}
 })
 console.log('illumination',daylight);tests.light=daylight
 near(daylight.samples[0][0],14.5);near(daylight.samples[1][0],21.5);near(daylight.restored,14.5)
 assert.ok(daylight.samples[0][1]>daylight.samples[1][1]*1.3)
 near(daylight.samples[0][1],daylight.samples[2][1],.1)
 pass('day/night film frame seeks and state restoration')
 await frame(0)
 const snap=async label=>{
  const file=dir+'/'+label+'.png'
  await app.download(()=>click('#save'),file)
  return sharp(file).resize(128,72).removeAlpha().raw().toBuffer()
 }
 const overlay=await snap('still-3D')
 await click('#ctLayout');assert.equal((await state()).layout,false)
 const normal=await snap('still-camera')
 const mae=normal.reduce((sum,v,i)=>sum+Math.abs(v-overlay[i]),0)/normal.length
 tests.stillError=mae;assert.ok(mae<1,'overlay leaked: '+mae)
 pass('clean camera PNG from both views')
 const old={version:1,fps:30,takes:[{mode:'fly',frames:30,name:'Old',keys:[{frame:0,eye:[-12,48,50],q:[0,0,0,1]}]}]}
 await call('load',old);assert.equal((await state()).targeted,false)
 assert.equal((await state()).hour,null)
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);pass('original format and no browser errors')
 tests.success=true
}catch(e){
 console.error(e)
 tests.reason=e.stack;process.exitCode=1;await shot('failure')
}finally{writeFileSync(dir+'/report.json',JSON.stringify(tests,null,2));await app.close()}
