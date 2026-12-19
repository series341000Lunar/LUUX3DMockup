import {stage} from './stage.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const mode=process.argv.includes('offline')?'offline':'web'
const app=await stage('studio-'+mode+'-crosswalk',1440,900)
const {p,f,run,wait,errors,outside}=app
const dir=resolve(process.env.EVIDENCE||'checks','crosswalk-'+mode)
mkdirSync(dir,{recursive:true})
const call=(...args)=>p.evaluate(a=>luuxStudio.camera(...a),args)
const tests={errors,outside}
try{
 const info=tests.info=await run(()=>{
  const a=seoul200,t=a.traffic,people=a.groups.People,actors=t.pedestrians.actors
  const dots=people.children.filter(n=>n.name.startsWith('Dot_')&&!n.name.endsWith('_tint')&&!n.name.endsWith('_eyes')).reduce((t,n)=>t+n.count,0)
  const guests=people.getObjectByName('Donga guests')
  const countAt=prefix=>guests?.children.filter(n=>n.name.startsWith(prefix)&&!/_eyes$|_tint$/.test(n.name)).length??0
  const studio=a.groups.Donga.getObjectByName('D24_Smile'),flower=a.groups.Donga.getObjectByName('D25_Impact')
  const sig=()=>JSON.stringify(actors.map(o=>[o.state,o.mesh.skeleton.bones.map(b=>[...b.position.toArray(),...b.quaternion.toArray()])]))
  const act=n=>{t.cue({seconds:n});return actors.filter(o=>o.state.walking).length}
  act(0)
  const rest=actors.filter(a=>a.route.signal===0&&a.state.walking).length
  function activeAxis(n,axis){
   act(n)
   const moving=actors.filter(a=>a.route.signal===0&&a.state.walking)
   return moving.every(a=>a.route.axis===axis)?moving.length:-1
  }
  const north=activeAxis(12,'ns'),east=activeAxis(74,'ew'),pose=sig()
  act(74.26);const changed=pose!==sig()
  act(112);const reverse=actors.every(a=>a.state.reverse)
  act(74)
  return {dots,roof:countAt('Rooftop_'),plaza:countAt('OpenStudio_'),studio:!!studio,flower:!!flower,cast:a.onAir.cast.length,count:actors.length,north,east,rest,reverse,changed,restored:pose===sig(),
   distinct:new Set(actors.map(o=>o.route.id)).size,lanes:new Set(actors.map(o=>o.route.crosswalk)).size,
   protected:actors.every(o=>/_[12]$/.test(o.route.batch)&&!o.route.batch.includes('__')&&o.mesh.isSkinnedMesh)}
 })
 console.log(info)
 assert.ok(info.count===57&&info.distinct===57&&info.lanes===16&&info.cast===9&&info.studio&&info.flower)
 assert.ok(info.north>=9&&info.east===11&&info.rest===0&&info.changed&&info.restored&&info.reverse&&info.protected)
 assert.equal(info.roof,process.env.LUUX_EDITION==='regular'?0:6)
 assert.equal(info.plaza,info.roof)
 assert.equal(info.dots,process.env.LUUX_EDITION==='regular'?0:192)
 await run(()=>{seoul200.setTime(16);seoul200.freeCamera();document.getElementById('hideUI').click()})
 const shot=async(name,t,eye,target,fov=45)=>{
  await f.evaluate(({t,eye,target,fov})=>{
   const a=seoul200;a.traffic.cue({seconds:t});a.camera.position.fromArray(eye);a.controls.target.fromArray(target);a.camera.fov=fov;a.camera.updateProjectionMatrix();a.controls.update();a.requestDraw()
  },{t,eye,target,fov})
  await wait(300)
  await f.locator('#scene canvas').screenshot({path:dir+'/'+name+'.png'})
 }
 await shot('street',75,[-58,1.42,-58],[-58,1,-64],37)
 await shot('street2',75.3,[-58,1.42,-58],[-58,1,-64],37)
 await shot('wait',60,[-53,37,-55],[-56,0,-64],40)
 await shot('cross',75,[-53,37,-55],[-56,0,-64],40)
 await shot('face',74,[-62,1.6,-63],[-56,1,-64],42)
 await shot('studio',74,[-18,5,10],[-11,2,-2],44)
 await call('load',{version:1,fps:30,traffic:[{frame:0,speed:16},{frame:120,speed:1}],takes:[{frames:510,name:'Test',mode:'fly',keys:[{frame:0,eye:[-58,1.42,-58],lookAt:[-58,1,-64]}]}]})
 await call('seek',450)
 const film=tests.film=await run(()=>{
  const a=seoul200,t=a.traffic,actors=t.pedestrians.actors
  const sig=()=>JSON.stringify(actors.map(o=>[o.state,o.mesh.skeleton.bones.map(b=>b.quaternion.toArray())]))
  const initial=sig(),stamp=t.state().seconds
  const times=[],same=[]
  a.film('begin',{w:480,h:270,animate:true})
  try{for(const time of [0,15,4,15]){
   const frame=a.film('frame',{w:480,h:270,time,images:[]});frame.close()
   times.push(t.state().seconds);same.push(sig()===initial)
  }}finally{a.film('end',{})}
  return {times,same,stamp,restored:sig()===initial}
 })
 assert.deepEqual(film,{times:[0,75,64,75],same:[false,true,false,true],stamp:75,restored:true})
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 tests.success=true;console.log('PASS crosswalk')
}catch(e){console.error(e);tests.reason=e.stack;process.exitCode=1;await p.screenshot({path:dir+'/failure.png'})}
finally{writeFileSync(dir+'/report.json',JSON.stringify(tests,null,2));await app.close()}
