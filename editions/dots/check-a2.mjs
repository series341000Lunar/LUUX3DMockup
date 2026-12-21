// node editions/dots/check-a2.mjs <event source folder> [offline] [full]
import {stage} from '../../source/tools/stage.mjs'
import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import assert from 'node:assert/strict'
const offline=process.argv.includes('offline'),full=process.argv.includes('full')
const out=resolve('.work/a2',offline?'offline':'web')
mkdirSync(out,{recursive:true})
process.chdir(resolve(process.argv[2]))
const app=await stage(offline?'studio-offline-a2':'studio-web-a2',1440,856)
const {p,f,wait,errors,outside}=app
const cam=(op,...args)=>p.evaluate(([op,args])=>luuxStudio.camera(op,...args),[op,args])
const image=name=>p.screenshot({path:join(out,name+'.png')})
const status=()=>f.evaluate(()=>{
 const a=document.querySelector('#a2Score')
 const {frame,total,playing}=luuxDirector.info()
 return {frame,total,playing,time:a.currentTime,paused:a.paused,ended:a.ended,muted:a.muted,duration:a.duration,
  ready:a.readyState,blocked:!document.getElementById('tourListen').hidden}
})
const ready=async()=>{
 await f.waitForFunction(()=>!document.querySelector('#tourListen').hidden||document.querySelector('#a2Score').currentTime>.25,null,{timeout:20000})
 const info=await status()
 if(info.blocked)await f.click('#tourListen')
 await f.waitForFunction(()=>!document.querySelector('#a2Score').paused&&document.querySelector('#a2Score').currentTime>.25)
}
try{
 await p.evaluate(()=>luuxStudio.open('home'))
 await p.waitForSelector('[data-event-go=a2]')
 await image('home')
 await p.click('[data-event-go=a2]')
 await f.waitForSelector('#luux-tour:not([hidden])',{timeout:35000})
 await ready()
 console.log('start',await status())
 assert.equal((await status()).total,2700)
 assert.equal((await status()).duration,90)
 assert(await f.evaluate(()=>Math.abs(document.querySelector('#scene').clientWidth/document.querySelector('#scene').clientHeight-16/9)<.005))
 if(full){
  const stats=await f.evaluate(async()=>{
   const a=document.querySelector('#a2Score'),start=performance.now(),checks=[]
   let previous=-1
   while(luuxDirector.info().playing&&performance.now()-start<110000){
    await new Promise(resolve=>setTimeout(resolve,200))
    const n=luuxDirector.info().frame
    if(n<previous)throw Error('Non-monotonic playback')
    previous=n;checks.push(Math.abs(a.currentTime-n/30))
   }
   checks.sort((a,b)=>a-b)
   return {samples:checks.length,p95:checks[Math.floor(checks.length*.95)],max:checks.at(-1),seconds:(performance.now()-start)/1000}
  })
  console.log('continuous',stats,await status())
  assert.equal((await status()).frame,2699)
  assert((await status()).paused&&stats.p95<.20)
  await f.click('#tourAgain');await ready()
 }
 await f.click('#tourSound')
 assert((await status()).muted)
 await f.click('#tourSound');await f.click('#tourPlay')
 const frozen=await status()
 await wait(340);assert.deepEqual(await status(),frozen);assert(frozen.paused&&!frozen.muted)
 const project=await cam('project')
 assert.deepEqual(project.takes.map(t=>t.cue),Array(17).fill('a2'))
 assert.equal(project.takes.length,17)
 assert.equal(project.takes.at(-1).frames,225)
 for(const n of [408,856,1582,2356,2474,2490,2505,2528,2550,2639,2655,2670,2699,660]){
  await cam('seek',n);await wait(180)
  const s=await status();assert.equal(s.frame,n);assert(s.paused);assert(Math.abs(s.time-n/30)<.04)
  const sample=await cam('sample',n)
  assert.equal(sample.show.a2Frame,n)
  if(n===2550){
   await p.setViewportSize({width:390,height:844});await wait(450)
   await image('mobile')
   assert(await f.evaluate(()=>Math.abs(document.querySelector('#scene').clientWidth/document.querySelector('#scene').clientHeight-16/9)<.01))
   await p.setViewportSize({width:1440,height:856});await wait(350)
  }
  if([408,1582,2474,2490,2505,2528,2550,2670].includes(n))await image('N'+n)
 }
 await f.click('#tourPlay');await wait(660)
 const playing=await status()
 console.log('after seek',playing)
 assert(playing.frame>660&&Math.abs(playing.frame-playing.time*30)<6)
 await f.click('#tourEdit')
 const info=await cam('info');assert(info.a2Score&&!info.playing)
 await cam('seek',853);await f.click('#ctPlay');await wait(600)
 assert(!(await status()).paused)
 await cam('pause');assert((await status()).paused)
 await image('editor')
 await f.click('#ctConnect')
 await wait(180)
 assert.equal((await cam('info')).total,2475)
 assert((await status()).paused)
 assert(!await f.isVisible('#tourSound'))
 await cam('seek',408);await wait(250);await image('r12')
 await f.click('#tourStop')
 assert.equal((await cam('info')).total,2700)
 await cam('seek',2660);await cam('play')
 await f.waitForFunction(()=>!luuxDirector.info().playing,null,{timeout:6000})
 assert.equal((await status()).frame,2699)
 await cam('play');await wait(550)
 assert((await status()).time<2&&!(await status()).paused)
 await p.evaluate(()=>luuxStudio.open('home'))
 await wait(650);assert((await status()).paused)
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 console.log('PASS',offline?'standalone':'web','A2, editor and R12')
} catch(error){
 console.error('failed',await status().catch(()=>null),errors,outside)
 await image('failure').catch(()=>{})
 throw error
}finally{await app.close()}
