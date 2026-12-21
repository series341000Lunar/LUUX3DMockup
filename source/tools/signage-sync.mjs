import {stage} from './stage.mjs'
import {writeFileSync, mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {build} from 'vite'
const offline=process.argv.includes('offline')
const edition=process.env.LUUX_EDITION||'event'
const app=await stage('studio-'+(offline?'offline':'web')+'-signage',1500,940)
const {p,f,wait,errors,outside}=app
const dir=(process.env.RESULTS||'checks')+'/'+edition+(offline?'-file':'-web')
mkdirSync(dir,{recursive:true})
const shot=name=>p.screenshot({path:dir+'/'+name+'.png'})
const report={errors,outside,passed:[]}
const pass=label=>{report.passed.push(label);console.log('PASS',label)}
const legacy=async()=>{
 await p.click('#modes [data-go=legacy]')
 await p.waitForFunction(()=>luuxStudio.mode==='legacy'&&luuxStudio.scene&&document.getElementById('loading').hidden)
 await wait(200)
}
const city=async()=>{await p.click('#modes [data-go=city]');await wait(400)}
const file=async(name,width,height,background)=>({name,mimeType:'image/png',buffer:await sharp({create:{width,height,channels:3,background}}).png().toBuffer()})
const show=(selector)=>f.locator(selector).evaluate(e=>e.click())
const hash=({idx,id})=>{
 const image=window.seoul200?seoul200.screens[id].material.map.image:luuxStudio.slots[idx].memo.img
 const c=document.createElement('canvas');c.width=image.width;c.height=image.height
 const ctx=c.getContext('2d');ctx.drawImage(image,0,0)
 const bytes=new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer)
 let n=1;for(const b of bytes)n=Math.imul(n^b,16777619)
 return n
}
try{
 await f.locator('#clip-Donga input').setInputFiles(await file('front.png',500,640,'#ffd21d'))
 await f.locator('#clip-Ilmin input').setInputFiles([await file('bar-002.png',600,190,'#efbb16'),await file('bar-001.png',600,190,'#ef156a')])
 await f.waitForFunction(()=>seoul200.sourceFor('Ilmin')?.frames?.length===2&&seoul200.sourceFor('Donga')?.file)
 await legacy()
 assert.deepEqual(await p.evaluate(()=>luuxStudio.slots.map(s=>[s.media.file?.name,s.settings.mode,s.media.frames?.length||0])),[['front.png','front75f',0],['bar-001.png','auto',2]])
 pass('3D first, file, 75F mapping and sorted sequence in Legacy')
 await p.locator('#slot-ILMIN input[type=file]').setInputFiles(await file('replace.png',740,229,'#42edb6'))
 await p.waitForFunction(()=>luuxStudio.slots[1].media.file?.name==='replace.png')
 await city()
 await f.waitForFunction(()=>seoul200.sourceFor('Ilmin')?.file.name==='replace.png')
 pass('reverse file update')
 if(edition==='event'){
  await show('#memo-library')
  await f.locator('#memo-dialog').waitFor()
  for(let i=0;i<3;i++){
   if(await f.locator('.mn-type-row').isHidden())await f.click('.mn-type')
   await f.fill('.mn-type-row input','LUUX '+(i+1))
   await f.click('.mn-insert');await f.click('.mn-attach')
   await f.waitForFunction(n=>{
    const count=document.documentElement.lang==='en'?n+(n===1?' note':' notes'):n+'장'
    return document.querySelector('.mn-total').textContent===count
   },i+1)
  }
  await f.selectOption('.mn-speed','3000')
  for(const [idx,id] of ['Donga','Ilmin'].entries()){
   if(idx)await show('#memo-library')
   await f.selectOption('.mn-screen',id)
   await f.click('.mn-send');await wait(110)
   await legacy()
   const sel=idx?'#slot-ILMIN':'#slot-LUUX'
   await p.waitForFunction(i=>!!luuxStudio.slots[i].memo,idx,{timeout:6000})
   await shot(id+'-legacy')
   const next=sel+' [data-memo=next]',pause=sel+' [data-memo=pause]'
   await p.click(next)
   await p.waitForFunction(i=>luuxStudio.slots[i].memo.running,idx)
   const preview=()=>p.evaluate(({idx,id})=>{
    const c=document.createElement('canvas');c.width=320;c.height=220
    const ctx=c.getContext('2d')
    ctx.drawImage(document.getElementById('proof'),0,0,320,220)
    return c.toDataURL()
   },{idx,id})
   const a=await preview()
   await wait(650)
   assert.notEqual((await preview())===a,true,'animated preview is frozen')
   await p.click(pause)
   await p.waitForFunction(i=>!luuxStudio.slots[i].memo.running,idx)
   const still=await p.evaluate(hash,{idx,id})
   assert.equal(still,await f.evaluate(hash,{idx,id}))
   await city()
   assert.equal(still,await f.evaluate(hash,{idx,id}))
   await shot(id+'-city')
   await legacy()
   assert.equal(still,await p.evaluate(hash,{idx,id}))
   const photo=await p.evaluate(async()=>{const x=await luuxStudio.renderImage('sweet',{scale:'1500',format:'png'});return x.blob.size})
   assert.ok(photo>50000)
   pass(id+' memo in photo, animation, paused pixels identical across modes')
   if(idx===0){
    await p.click(pause)
    await p.evaluate(async offline=>{
     if(offline){
      // file:// lacks origin-private storage. Capture actual encoded blobs in memory.
      window.savedFrames=[]
      window.showDirectoryPicker=async()=>({getDirectoryHandle:async()=>({
       getFileHandle:async()=>({getFile:async()=>new Blob(),createWritable:async()=>({
        write:async blob=>window.savedFrames.push(blob.size),close:async()=>{}
       })})
      })})
     }else{
      const root=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>root
     }
    },offline)
    await p.click('#filmOpen');await p.selectOption('#filmType','png')
    await p.selectOption('#filmSize','0');await p.fill('#filmW','768');await p.fill('#filmH','432')
    await p.selectOption('#filmRate','24');await p.fill('#filmLength','.75')
    await p.click('#filmStart')
    await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:90000})
    const result=await p.textContent('#filmStatus')
    assert.match(result,await p.locator('html').getAttribute('lang')==='en'?/^Done ·/:/^완료 ·/)
    const frames=await p.evaluate(async()=>{
     if(window.savedFrames)return window.savedFrames
     const folder=await (await navigator.storage.getDirectory()).getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
     const sizes=[]
     for await(const file of folder.values())sizes.push((await file.getFile()).size)
     return sizes
    })
    assert.equal(frames.length,18);assert.ok(new Set(frames).size>=5)
    await p.click('#filmClose')
    pass('18-frame Legacy PNG export with flight motion')
   }
   await p.click(sel+' .remove')
   await p.waitForFunction(i=>!luuxStudio.slots[i].memo,idx)
   await city()
   assert.ok(await f.evaluate(k=>seoul200.screens[k].material.map===seoul200.sourceFor(k).texture,id))
   pass(id+' previous file restored')
  }
 }
 await show('#clip-Donga .restore')
 await legacy()
 assert.equal(await p.evaluate(()=>luuxStudio.slots[0].media.sample),true)
 if(!offline){
  // Use the same encoded fixture as the video exporter tests.
  const code=(await build({configFile:false,publicDir:false,build:{write:false,lib:{entry:'tools/video-fixture.js',formats:['iife'],name:'videoTest'}}}))[0].output[0].code
  await p.evaluate(()=>{
   const fixture=document.createElement('iframe')
   fixture.hidden=true;fixture.name='signage-fixture';document.body.append(fixture)
  })
  const lab=p.frame({name:'signage-fixture'})
  await lab.addScriptTag({content:code})
  await lab.evaluate(()=>videoTest.install())
  await p.evaluate(()=>{
   for(const s of luuxStudio.slots){s.media.video.pause();s.media.video.currentTime=.6}
  })
  await city()
  await f.waitForFunction(()=>['Donga','Ilmin'].every(id=>{
   const v=seoul200.sourceFor(id)?.video
   return v?.paused&&Math.abs(v.currentTime-.6)<.025
  }))
  await f.evaluate(async()=>{
   const a=seoul200
   const clip=new File([a.sourceFor('Ilmin').file],'new-from-city.mp4',{type:'video/mp4'})
   await a.setScreen('Donga',clip)
   const video=a.sourceFor('Donga').video
   video.pause();video.currentTime=1.2
  })
  await legacy()
  await p.waitForFunction(()=>{
   const m=luuxStudio.slots[0].media
   return m.name==='new-from-city.mp4'&&m.video.paused&&Math.abs(m.video.currentTime-1.2)<.025
  })
  pass('video replacement, pause and seek in both directions')
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 pass('reset and no browser errors')
 report.success=true
}catch(e){report.reason=e.stack;console.error(e);await shot('failure');process.exitCode=1}
finally{writeFileSync(dir+'/sync.json',JSON.stringify(report,null,2));await app.close()}
