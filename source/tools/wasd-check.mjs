import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {stage} from './stage.mjs'
const mode=process.argv[2]||'studio-web-wasd'
const app=await stage(mode,1366,816,'?view=front&water=0')
const {p,f,folder,run,view,click,shot,wait,errors,outside}=app
const studio=f!==p.mainFrame()
const result={mode,errors,outside,moves:{}}
const keyboard=p.keyboard
const state=()=>run(()=>{
 const v=seoul200,c=v.camera
 return {eye:c.position.toArray(),aim:v.controls.target.toArray(),dir:c.getWorldDirection(c.position.clone()).toArray(),fov:c.fov,time:v.settings.time,rig:!!v.activeRig}
})
const sub=(x,y)=>x.map((a,i)=>a-y[i])
const len=x=>Math.hypot(...x)
const approx=(a,b,eps=.00001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b)
const still=async()=>{
 await wait(110)
 const a=await state();await wait(210);approx(len(sub(a.eye,(await state()).eye)),0)
}
async function move(keys,axis,ms=260){
 const before=await state()
 const [x,y,z]=before.dir,[along,right,up=0]=axis
 const horizontal=Math.hypot(x,z)||1
 const vector=[x*along-z*right/horizontal,y*along+up,z*along+x*right/horizontal]
 for(const key of keys)await keyboard.down(key)
 await wait(ms)
 for(const key of [...keys].reverse())await keyboard.up(key)
 await wait(180)
 const after=await state(),delta=sub(after.eye,before.eye),distance=len(delta)
 assert.ok(distance>.04,keys+' did not move')
 const cosine=delta.reduce((s,v,i)=>s+v*vector[i],0)/(len(vector)*distance)
 assert.ok(cosine>.985,keys+' direction error '+cosine)
 if(!along&&!up)approx(delta[1],0)
 if(along&&!right&&!up)approx(delta[1]/distance,y*along)
 if(!along&&!right)approx(Math.hypot(delta[0],delta[2]),0)
 approx(len(sub(sub(after.aim,before.aim),delta)),0)
 approx(len(sub(after.dir,before.dir)),0)
 approx(before.fov,after.fov)
 approx(before.time,after.time)
 result.moves[keys.join('+')+'-'+ms]={distance,cosine,dy:delta[1],lookY:y}
 await still()
 return distance
}
try{
 await run(()=>seoul200.water(false))
 await view('front',14.5)
 const speed=await move(['w'],[1,0],420)
 const fast=await move(['Shift','w'],[1,0],420)
 assert.ok(fast>speed*1.7&&fast<speed*4.5,JSON.stringify({speed,fast}))
 if(studio)await p.locator('#modes [data-go=city]').focus()
 const rise=await move(['e'],[0,0,1],420)
 assert.ok(rise>speed*.65&&rise<speed*1.35,'rise speed')
 await move(['q'],[0,0,-1],160)
 await move(['d'],[0,1])
 await f.locator('#scene canvas').focus()
 await move(['e'],[0,0,1],0)
 const drop=await move(['Shift','q'],[0,0,-1],420)
 assert.ok(drop>speed*1.7&&drop<speed*4.5,'fast descent')
 await keyboard.down('q');await keyboard.down('e');await still()
 await keyboard.up('e');await keyboard.up('q')
 await move(['s'],[-1,0])
 await move(['a'],[0,-1])
 await move(['d'],[0,1],0)
 const diag=await move(['w','d'],[1,1],420)
 assert.ok(diag<speed*1.35&&diag>speed*.65,'diagonal speed')
 await keyboard.down('e');await wait(145)
 await f.evaluate(()=>window.dispatchEvent(new Event('blur')))
 await still();await keyboard.up('e')
 await click('[data-day=night]');assert.equal((await state()).time,21.5)
 await move(['d'],[0,1],140)
 await click('[data-day=day]')
 await f.locator('#hour').focus()
 const prev=await state();await keyboard.press('d');await keyboard.press('q');await wait(220)
 approx(len(sub(prev.eye,(await state()).eye)),0)
 await f.locator('#scene canvas').focus()
 await view('front75f')
 const rig=await state();assert.ok(rig.rig)
 await move(['e'],[0,0,1],145);assert.equal((await state()).rig,false)
 await keyboard.press('r');await wait(450)
 const back=await state();assert.ok(back.rig);approx(len(sub(back.eye,rig.eye)),0)
 await view('city')
 await move(['w'],[1,0],310)
 await move(['s'],[-1,0],310)
 await move(['d'],[0,1],180)
 await view('map');await move(['s'],[-1,0],215)
 await move(['w'],[1,0],215)
 await keyboard.down('w');await keyboard.down('e');await wait(160)
 const balance=await state();await wait(325)
 assert.ok(len(sub((await state()).eye,balance.eye))<.01,'opposing vertical input drift')
 await keyboard.up('e');await keyboard.up('w')
 await view('front')
 const mixed=await move(['w','e'],[1,0,1],500)
 assert.ok(mixed>2&&mixed<4,'combined movement speed')
 if(studio){
  await p.locator('#help').click()
  const frozen=await state()
  await keyboard.press('d');await keyboard.press('e');await wait(210)
  approx(len(sub(frozen.eye,(await state()).eye)),0)
  await keyboard.press('Escape')
  await keyboard.down('w');await wait(210)
  await p.locator('#modes [data-go=legacy]').click()
  await p.waitForFunction(()=>luuxStudio.mode==='legacy'&&luuxStudio.scene==='front')
  await keyboard.up('w');await still()
  await p.locator('#resolution').selectOption('1500')
  await p.locator('#modes [data-go=legacy]').focus()
  const download=p.waitForEvent('download',{timeout:15000})
  await keyboard.press('s')
  const file=await download;result.legacy=file.suggestedFilename();await file.delete()
  await p.locator('#modes [data-go=city]').click()
  await wait(450);await still()
  await move(['a'],[0,-1],160)
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 result.success=true;console.log('PASS',mode,JSON.stringify(result.moves),result.legacy)
}catch(err){
 console.error(err);result.reason=err.stack;result.success=false;process.exitCode=1
 await shot('failure').catch(()=>{})
}finally{writeFileSync(folder+'wasd.json',JSON.stringify(result,null,2));await app.close()}
