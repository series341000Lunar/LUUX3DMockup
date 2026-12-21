import sharp from 'sharp'
import {launch} from './harness.mjs'
import {build} from 'vite'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const code=(await build({configFile:false,publicDir:false,build:{write:false,lib:{entry:'tools/video-fixture.js',formats:['iife'],name:'videoTest'}}}))[0].output[0].code
const t=await launch('video',1440,900),p=t.page
const report={browser:t.browser.version(),tests:[]}
const pass=x=>{console.log('PASS',x);report.tests.push(x)}
try{
 await t.goto();await t.legacy()
 const english=await p.locator('html').getAttribute('lang')==='en'
 const complete=english?/^Done ·/:/^완료 ·/
 await p.evaluate(()=>{const f=document.createElement('iframe');f.hidden=true;f.name='fixture';document.body.append(f)})
 const lab=p.frame({name:'fixture'})
 await lab.addScriptTag({content:code})
 if(!process.argv.includes('short')){
  for(const fps of [30,60,29.97,59.94])pass(await lab.evaluate(n=>videoTest.run(n,n===30||n===59.94?'jpg':'png'),fps))
  await lab.evaluate(()=>videoTest.mixed());pass('VP9 + sequence')
 }
 await lab.evaluate(()=>videoTest.install())
 const custom=async(w,h)=>{
  await p.selectOption('#filmSize','0')
  await p.fill('#filmW',String(w));await p.fill('#filmH',String(h))
 }
 const start=async()=>{
  await p.click('#filmStart')
  await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:180000})
  return p.textContent('#filmStatus')
 }
 for(const mode of ['legacy','city']){
  if(mode==='city'){
   await t.click('#modes [data-go=city]')
   await p.waitForFunction(()=>luuxStudio.cityReady,null,{timeout:120000})
   await t.wait(1800)
  }
  await t.click('#filmOpen')
  const frame=mode==='city'?p.frames().find(f=>f!==lab&&f!==p.mainFrame()):p
  const guide=frame.locator(mode==='city'?'#renderMask':'#filmMask')
  for(const [w,h] of [[1920,1080],[360,640],[500,310]]){
   if(w===1920)await p.selectOption('#filmSize','1920')
   else await custom(w,h)
   await t.wait(140)
   const box=await guide.boundingBox()
   assert(box&&Math.abs(box.width/box.height-w/h)<.001,JSON.stringify(box))
  }
  // Compare the actual preview pixels inside the guide with decoded still frames.
  await frame.evaluate(()=>{window.testClips=()=>window.seoul200?Object.values(seoul200.screens).map(s=>s.material.map?.image).filter(x=>x instanceof HTMLVideoElement):luuxStudio.slots.map(s=>s.media.video)})
  await frame.evaluate(async ()=>{
   const clips=testClips()
   if(clips.length!==2)throw Error('missing screens')
   await Promise.all(clips.map(v=>new Promise(r=>{v.pause();v.addEventListener('seeked',r,{once:true});v.currentTime=0})))
  })
  await p.fill('#filmLength','0.01')
  const presets=[[1920,1080,'jpg'],[360,640,'png'],[500,310,'png']]
  if(mode==='city')presets.push([600,320,'png','front75f'],[320,480,'png','back75f'])
  for(const [w,h,ext,rig] of presets){
   if(rig)await frame.evaluate(key=>seoul200.view(key,false),rig)
   if(w===1920)await p.selectOption('#filmSize','1920')
   else await custom(w,h)
   await p.selectOption('#filmType',ext)
   await t.wait(200)
   const ref=await frame.evaluate(()=>{
    const s=window.seoul200
    const c=s?s.renderer.domElement:document.querySelector('#proof')
    const a=c.getBoundingClientRect(),b=document.querySelector(s?'#renderMask':'#filmMask').getBoundingClientRect()
    const target=document.createElement('canvas');target.width=Math.round(b.width*c.width/a.width);target.height=Math.round(b.height*c.height/a.height)
    const ctx=target.getContext('2d')
    ctx.imageSmoothingQuality='high'
    if(s)s.renderer.render(s.scene,s.camera)
    ctx.drawImage(c,(b.x-a.x)*c.width/a.width,(b.y-a.y)*c.height/a.height,b.width*c.width/a.width,b.height*c.height/a.height,0,0,target.width,target.height)
    return target.toDataURL().split(',')[1]
   })
   assert.match(await start(),complete)
   const actual=await p.evaluate(async ext=>{
    const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
    const file=await (await dir.getFileHandle('LUUX_000000.'+ext)).getFile()
    return new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result.split(',')[1]);a.readAsDataURL(file)})
   },ext)
   const decode=data=>sharp(Buffer.from(data,'base64'))
   const meta=await decode(actual).metadata()
   assert.deepEqual([meta.width,meta.height],[w,h])
   const [a,b]=await Promise.all([ref,actual].map(data=>decode(data).removeAlpha().resize(64,48,{fit:'fill'}).extract({left:0,top:0,width:64,height:43}).raw().toBuffer()))
   const mae=a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/a.length
   assert(mae<12,mode+' guide pixel MAE '+mae)
   pass({mode,w,h,ext,rig,mae})
  }
  await frame.evaluate(()=>{
   if(window.seoul200)seoul200.view('front',false)
   return Promise.all(testClips().map(v=>v.play()))
  })
  await p.selectOption('#filmType','mp4')
  await custom(321,180)
  assert.match(await start(),/H.264/)
  await custom(640,360)
  await p.evaluate(()=>{
   window.goodPicker=window.showDirectoryPicker
   window.showDirectoryPicker=async()=>({async getDirectoryHandle(){throw Error('write-test')}})
  })
  assert.match(await start(),/write-test/)
  await p.evaluate(()=>{window.showDirectoryPicker=window.goodPicker})
  assert(await frame.evaluate(()=>testClips().every(v=>!v.paused)))
  await p.fill('#filmLength','20')
  await p.click('#filmStart')
  await p.waitForFunction(()=>document.querySelector('#filmBar').value>0||!document.querySelector('#filmClose').disabled)
  assert.equal(await p.isDisabled('#filmClose'),true,await p.textContent('#filmStatus'))
  if(mode==='city'){
   const frozen=await frame.evaluate(()=>[...seoul200.camera.matrixWorld.elements,seoul200.settings.time])
   await t.wait(250)
   assert.deepEqual(await frame.evaluate(()=>[...seoul200.camera.matrixWorld.elements,seoul200.settings.time]),frozen)
  }
  await p.click('#filmCancel')
  await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled)
  assert.match(await p.textContent('#filmStatus'),english?/^Canceled/:/^취소됨/)
  assert(await frame.evaluate(()=>testClips().every(v=>!v.paused)))
  await p.fill('#filmLength','2')
  assert.match(await start(),complete)
  const data=await lab.evaluate(()=>videoTest.result({w:640,h:360,count:60}))
  writeFileSync(t.folder+mode+'.mp4',Buffer.from(data,'base64'))
  assert(await frame.evaluate(()=>testClips().every(v=>!v.paused)))
  await t.click('#filmClose')
  pass(mode+' guide, invalid, cancel, MP4')
 }
 assert.deepEqual(t.errors,[]);assert.deepEqual(t.outside,[])
 writeFileSync(t.folder+'video.json',JSON.stringify(report,null,2))
}finally{await t.close()}
