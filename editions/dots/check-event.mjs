// Run with node editions/dots/check-event.mjs [offline]. No live profiles,
// uploads or external shares. Exercise the built copy, not the user's storage.
import {stage} from '../../source/tools/stage.mjs'
import {buildDots} from '../../tools/build-dots.mjs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {mkdtempSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('../../',import.meta.url))
const scratch=join(root,'source/.work')
mkdirSync(scratch,{recursive:true})
const dir=mkdtempSync(join(scratch,'experience-'))
const built=buildDots(root,join(dir,'event'))
process.chdir(built)
const file=process.argv.includes('offline')
const app=await stage('studio-'+(file?'offline-mobile':'web')+'-tour',1440,880)
const {p,f,run,wait,errors,outside}=app
const call=(...args)=>p.evaluate(args=>luuxStudio.camera(...args),args)
const go=id=>p.evaluate(id=>luuxEvent.go(id),id)
const checklist={file,errors,outside,passed:[]}
const pass=name=>{checklist.passed.push(name);console.log('PASS',name)}
try{
 await call('demo');await call('layout',false);await call('seek',70)
 const state=async()=>run(()=>{
  const a=seoul200,d=luuxDirector
  let store=null
  try{store=localStorage.getItem('luux.camera.timeline.v1')}catch{}
  return {frame:d.info().frame,track:d.project(),store,pos:a.camera.position.toArray(),time:a.settings.time,lights:a.traffic.state().seconds,visible:a.groups.Lumi.visible}
 })
 await run(()=>seoul200.show('Lumi',false))
 const saved=await state()
 assert.ok(await go('demo'))
 await wait(550);await call('pause')
 const info=await call('info')
 assert.equal(info.total,1200);assert.equal(info.seconds,40);assert.ok(info.frame>0)
 const tour=await call('project')
 assert.equal(tour.takes.length,10)
 assert.equal(tour.takes[7].cue,'flight')
 const ids=[0,150,270,366,465,600,696,795,945,1065]
 for(const [i,n] of ids.entries()){
  await call('seek',n)
  const st=await call('info')
  assert.equal(st.take,i);assert.equal(st.frame,n)
  assert.equal(await run(()=>!!seoul200.settings.walking),i===5)
  const near=await run(()=>seoul200.camera.near)
  assert.equal(near,tour.takes[i].keys[0].near,`Preview near plane at frame ${n}`)
  // Preserve facade depth precision in long shots and foreground in close-ups.
  if([0,150,795,945].includes(n))assert.ok(near>=5,`Distant windows at frame ${n}`)
  if([366,600,696].includes(n))assert.ok(near<.6,`Close foreground at frame ${n}`)
 }
 for(const [n,min,max] of [[75,3,5],[149,.6,1.3],[1199,.2,.6]]){
  await call('seek',n)
  const near=await run(()=>seoul200.camera.near)
  assert.ok(near>=min&&near<=max,`Approach at frame ${n}, near=${near}`)
 }
 pass('tour near planes for distant windows and close approaches')
 pass('10 editable takes with walking, daylight and traffic')
 const before=await call('sample',840)
 await call('seek',80);await call('seek',840)
 assert.deepEqual(await call('sample',840),before)
 const seq=await run(()=>{
  const a=seoul200,w=480,h=270,mat=a.screens.Donga.material,map=mat.map,tex=[]
  a.film('guide',{aspect:16/9});a.film('begin',{w,h,animate:true})
  try{
   for(const index of [797,844,1082,797]){
    const img=a.film('frame',{w,h,images:[],time:index/30})
    const ctx=new OffscreenCanvas(w,h).getContext('2d');ctx.drawImage(img,0,0);img.close()
    const data=ctx.getImageData(0,0,w,h).data
    let total=0
    for(let i=0;i<data.length;i+=4)total+=data[i]+data[i+1]+data[i+2]
    tex.push(total)
    if(mat.map!==map)throw Error('Leaked LED texture')
   }
  }finally{a.film('end',{});a.film('guide',{aspect:0})}
  return tex
 })
 assert.ok(Math.abs(seq[0]-seq[1])>10000&&Math.abs(seq[0]-seq[3])<1500,JSON.stringify(seq))
 pass('nonlinear frame seeks and no LED texture leak')
 await f.click('#tourStop')
 assert.deepEqual(await state(),saved)
 assert.equal(await f.locator('#director').isVisible(),true)
 pass('existing project, local storage, frame, camera, layer and light restored')
 await run(()=>seoul200.show('Lumi',true))
 await go('demo')
 await call('seek',1199)
 await f.click('#tourJoin')
 await f.waitForFunction(()=>document.getElementById('memo-dialog').open)
 assert.equal(await run(()=>seoul200.memo.count),0)
 pass('end card opens memo without writing demo data')
 await f.click('.mn-type');await f.fill('.mn-type-row input','다시 시작!');await f.click('.mn-insert')
 await f.click('.mn-attach');await f.waitForFunction(()=>seoul200.memo.count===1)
 if(file)await f.click('.mn-to-box')
 await f.click('.mn-send');await wait(900)
 await f.click('#memo-air [data-do="photo"]')
 await p.waitForSelector('#dots-photo a[href]')
 await p.click('#dots-photo .dp-options button:has-text("밤")')
 await p.click('#dots-photo .dp-options button:has-text("1:1")')
 await p.waitForFunction(()=>document.querySelector('#dots-photo a[href]')?.download.includes('Night_1600x1600'))
 const dl=p.waitForEvent('download')
 await p.click('#dots-photo a[download]')
 const photo=await dl
 await photo.saveAs(join(dir,photo.suggestedFilename()))
 await p.click('#dots-photo .dp-close')
 assert.equal(await run(()=>seoul200.memo.count),1)
 pass('live memo to night keepsake JPG download')
 await p.evaluate(()=>luuxStudio.open('home'));await wait(400)
 await p.click('[data-event-go=demo]')
 await f.waitForFunction(()=>luuxDirector.info().playing)
 await call('seek',862);await f.click('#tourStop')
 assert.equal(await run(()=>seoul200.memo.board),'Donga')
 assert.equal(await run(()=>seoul200.memo.count),1)
 pass('return to active memo')
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 checklist.success=true
}catch(e){await p.screenshot({path:join(dir,'failure.png')});checklist.issue=e.stack;console.error(e);process.exitCode=1}
finally{console.log(dir);writeFileSync(join(dir,'report.json'),JSON.stringify(checklist,null,2));await app.close()}
