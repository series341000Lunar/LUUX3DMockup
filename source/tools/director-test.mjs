import {stage} from './stage.mjs'
import {build} from 'vite'
import sharp from 'sharp'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
const offline=process.argv.includes('offline')
const base=resolve(process.env.EVIDENCE||'checks',(process.env.LUUX_EDITION||'regular')+(offline?'-file':'-web'))
mkdirSync(base,{recursive:true})
const code=(await build({configFile:false,publicDir:false,build:{write:false,lib:{entry:'tools/video-fixture.js',formats:['iife'],name:'videoTest'}}}))[0].output[0].code
const app=await stage('studio-'+(offline?'offline':'web')+'-director',1500,930)
const {p,f,view,wait,click,errors,outside,run}=app
const shot=async name=>p.screenshot({path:join(base,name+'.png')})
const call=(...args)=>p.evaluate(args=>luuxStudio.camera(...args),args)
const pose=()=>call('capture')
const info=()=>call('info')
const project=()=>call('project')
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const report={errors,outside,tests:[]}
function pass(s){report.tests.push(s);console.log('PASS',s)}
const act=async(id,n)=>{await f.fill('#'+id,String(n));await f.locator('#'+id).press('Tab');await wait(280)}
try{
 await view('front',14.5)
 await click('#ctToggle')
 await click('#ctBegin')
 await click('#ctLayout')
 assert.equal((await info()).total,150)
 await act('ctFrame',95)
 await f.locator('#scene canvas').focus()
 await p.keyboard.down('w');await wait(350);await p.keyboard.up('w');await wait(200)
 await p.keyboard.press('k')
 const t=(await project()).takes[0]
 assert.equal(t.keys.length,2)
 assert(distance(t.keys[0].eye,t.keys[1].eye)>1)
 const before=await call('sample',50)
 await call('seek',10)
 await call('seek',50)
 assert(distance((await pose()).eye,before.eye)<1e-6)
 pass('UI key capture, flight, seek')
 await click('#ctInspector');await act('ctN1',30);await click('#ctWrite')
 assert.equal((await pose()).eye[1],30)
 await shot('inspector');await click('#ctDismiss')
 const mark=f.locator('.ct-diamond[data-at="50"]')
 const r=await mark.boundingBox(),strip=await f.locator('#ctTrack').boundingBox()
 await p.mouse.move(r.x+r.width/2,r.y+r.height/2);await p.mouse.down()
 await p.mouse.move(strip.x+strip.width*.43,r.y+r.height/2,{steps:5});await p.mouse.up();await wait(350)
 const moved=(await project()).takes[0].keys[1].frame
 assert(moved>=63&&moved<=66,'marker '+moved)
 await click('#ctRemove');assert.equal((await project()).takes[0].keys.length,2)
 await click('#ctUndo');assert.equal((await project()).takes[0].keys.length,3)
 await click('#ctRedo')
 await click('#ctCopy');assert.equal((await project()).takes.length,2)
 await click('#ctLeft');assert.equal((await info()).take,0)
 await click('#ctDelete')
 await act('ctLength',3)
 assert.equal((await info()).total,90)
 pass('numeric inspector, drag, delete, undo/redo, copy, reorder, retime')
 await click('#walkToggle')
 await click('#ctRecord')
 await p.keyboard.down('w');await wait(510);await p.keyboard.up('w')
 await click('#ctRecord');await wait(250)
 let result=await project()
 assert.equal(result.takes.length,2)
 const rec=result.takes.at(-1)
 assert(rec.mode==='walk'&&rec.keys.length>3)
 assert(distance(rec.keys[0].eye,rec.keys.at(-1).eye)>.5)
 pass('recorded walk '+rec.keys.length+' keys')
 const bad=structuredClone(result)
 bad.takes[1].keys[1].eye=[0,1.65,0]
 await assert.rejects(()=>call('load',bad))
 assert.deepEqual(await project(),result)
 pass('rejected invalid ground without changing track')
 await call('demo')
 const demo=await project()
 writeFileSync(join(base,'camera.json'),JSON.stringify(demo,null,2))
 const dl=p.waitForEvent('download',{timeout:15000})
 await click('#ctSave')
 const file=await dl
 await file.saveAs(join(base,'saved.json'))
 assert.deepEqual(JSON.parse(readFileSync(join(base,'saved.json'))),demo)
 await click('#ctDelete')
 await f.locator('#ctFile').setInputFiles(join(base,'saved.json'));await wait(580)
 assert.equal((await info()).total,210)
 await call('keyframe',0,30,{eye:[-88,65,92],lookAt:[-6,40,-4],fov:44})
 assert.equal((await project()).takes[0].keys.length,3)
 await call('moveKey',0,30,45);await call('removeKey',0,45)
 assert.deepEqual(await project(),demo)
 pass('agent write, JSON import/export, round trip')
 for(const n of [0,60,119,120,150,209]){
  await call('seek',n);await wait(320)
  const state=await pose(),expected=await call('sample',n)
  assert.equal(state.mode,n<120?'fly':'walk')
  assert(distance(state.eye,expected.eye)<.0001)
  if(n>=120){
   const ground=await f.evaluate(([x,y,z])=>seoul200.terrain.sample(x,z,y-1.65),state.eye)
   assert.notEqual(ground,null)
   assert.ok(Math.abs(state.eye[1]-ground-1.65)<.035)
  }
  await shot('f'+n)
 }
 await call('seek',115);await click('#ctPlay');await wait(600);await call('pause')
 assert.equal((await info()).take,1)
 pass('hard cut at frame 120, ground height, playback')
 if(offline){
  await call('seek',60)
  await p.click('#filmOpen');await p.selectOption('#filmTrack','timeline')
  assert.equal(await p.locator('#filmLength').inputValue(),'7')
  await p.click('#filmClose');pass('offline export options')
 }else{
  await call('seek',68);await wait(350)
  const prior=await pose()
  await p.evaluate(()=>{const frame=document.createElement('iframe');frame.hidden=true;frame.name='validator';document.body.append(frame)})
  const lab=p.frame({name:'validator'})
  await lab.addScriptTag({content:code})
  await p.evaluate(async()=>{const root=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>root})
  await p.click('#filmOpen')
  await p.selectOption('#filmSize','0');await p.fill('#filmW','1280');await p.fill('#filmH','720')
  await p.selectOption('#filmTrack','timeline')
  await p.selectOption('#filmType','mp4')
  await wait(400);await shot('render-options')
  await p.click('#filmStart')
  await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:180000})
  const status=await p.textContent('#filmStatus');console.log(status)
  assert.match(status,/^완료/)
  const data=await lab.evaluate(async()=>{
   const name=parent.document.querySelector('#filmStatus').textContent.split(' · ').at(-1)
   const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle(name)
   const file=await (await dir.getFileHandle('LUUX.mp4')).getFile()
   const picks=[]
   await videoTest.inspect(file,1280,720,210,30,(c,i)=>{if([0,60,119,120,160,209].includes(i))picks.push(c.toDataURL().split(',')[1])})
   return {picks,mp4:await new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result.split(',')[1]);a.readAsDataURL(file)})}
  })
  const thumbs=[]
  for(const [i,b] of data.picks.entries()){
   const input=await sharp(Buffer.from(b,'base64')).resize(440).png().toBuffer()
   thumbs.push({input,left:(i%2)*440,top:Math.floor(i/2)*248})
  }
  await sharp({create:{width:880,height:744,channels:3,background:'#111'}}).composite(thumbs).png().toFile(join(base,'frames.png'))
  const raw=await Promise.all(thumbs.map(t=>sharp(t.input).removeAlpha().raw().toBuffer()))
  report.difference=raw.slice(1).map((b,i)=>b.reduce((acc,x,j)=>acc+Math.abs(x-raw[i][j]),0)/b.length)
  assert(report.difference.every(d=>d>1)&&report.difference[2]>15)
  writeFileSync(join(base,'LUUX-Timeline.mp4'),Buffer.from(data.mp4,'base64'))
  await p.click('#filmClose');await wait(410)
  const after=await pose()
  assert(distance(prior.eye,after.eye)<.00001)
  assert.equal((await info()).frame,68)
  pass('MP4 1280 x 720, 210 sequential PTS, moving frames, cut and camera restored')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 report.success=true
}catch(e){
 report.reason=e.stack;console.error(e);process.exitCode=1;await shot('failure')
}finally{writeFileSync(join(base,'report.json'),JSON.stringify(report,null,2));await app.close()}
