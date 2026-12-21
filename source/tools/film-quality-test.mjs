// Run only on a temporary stage, e.g. node source/tools/film-quality-test.mjs <stage>/source dots [offline]
import {stage} from './stage.mjs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
const [, ,folder,edition,mode='web']=process.argv
const dots=edition==='dots',direct=process.argv.includes('direct')
assert(['dots','regular'].includes(edition))
process.chdir(resolve(folder))
const app=await stage('studio-'+mode+'-quality',1480,940)
const {p,f,wait,errors,outside}=app
const camera=(...args)=>p.evaluate(args=>luuxStudio.camera(...args),args)
try{
 if(dots){
  assert(await p.evaluate(()=>luuxEvent.go('r9b')))
  await camera('pause');await camera('seek',direct?1852:785)
  await f.click('#tourEdit');await wait(1700)
 }else await camera('demo')
 const original=await camera('project'),position=await camera('info')
 console.log('track',position.total,position.frame)
 await p.evaluate(async offline=>{
  if(!offline){
   const root=await navigator.storage.getDirectory()
   window.showDirectoryPicker=async()=>root
  }else{
   // file:// does not expose OPFS in all Chromium configurations.
   const files=new Map()
   window.qualityDirectory={getDirectoryHandle:async()=>({
    getFileHandle:async name=>{
     const entry={getFile:async()=>files.get(name)?.blob??new Blob(),
      createWritable:async()=>({write:async blob=>{entry.blob=blob;files.set(name,entry)},close:async()=>{}})}
     return entry
    },entries:()=>files.entries()
   })}
   window.showDirectoryPicker=async()=>window.qualityDirectory
  }
 },mode==='offline')
 await p.click('#filmOpen')
 assert(!await p.isChecked('#filmDev'))
 await p.check('#filmDev')
 assert.equal(await p.inputValue('#filmTrack'),'timeline')
 assert.equal(await p.inputValue('#filmRange'),'one')
 assert.equal(await p.inputValue('#filmType'),'png')
 if(dots){
  for(const k of ['en','zh','ko']){
   const labels=await p.evaluate(key=>{
    window.dispatchEvent(new CustomEvent('dots:language',{detail:key}))
    return document.querySelector('#filmDevRow').innerText
   },k)
   assert.equal(/[가-힣]/.test(labels),k==='ko',labels)
  }
 }
 assert.equal(await p.isVisible('#filmStars'),dots)
 if(dots){
  assert.equal(await p.locator('#filmShots button:visible').count(),8)
  await p.click('#filmSoft')
  assert.deepEqual(await p.evaluate(()=>['Core','Glow','Rays','Radius'].map(k=>document.getElementById('film'+k).valueAsNumber)),[.9,1.05,.95,1])
 }
 const idle=()=>p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:120000})
 if(!direct){
  await p.selectOption('#filmSize','0')
  await p.fill('#filmW','640');await p.fill('#filmH','360')
  await p.click('#filmCompare')
  await idle()
  console.log('compare',await p.textContent('#filmStatus'))
  assert(await p.isVisible('#filmAB'))
  await p.screenshot({path:'compare.png'})
  await p.click('#filmZoom');await p.click('#filmA');await p.click('#filmB')
  await p.click('#filmBack')
  const stats=await f.evaluate(({dots})=>{
   const api=seoul200,w=640,h=360,ctx=new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true})
   const shot=(index,quality)=>{
    api.film('begin',{w,h,animate:true,quality})
    try{
     const image=api.film('frame',{w,h,time:index/30,images:[]})
     ctx.drawImage(image,0,0);image.close()
     return ctx.getImageData(0,0,w,h).data
    }finally{api.film('end',{})}
   }
   const delta=(a,b)=>a.reduce((sum,x,i)=>sum+Math.abs(x-b[i]),0)
   const values={}
   for(const n of dots?[0,785,959,1308,1561,1852,2093,2145,2190]:[0]){
    const a=shot(n),baseline=shot(n),neutral=shot(n,{samples:1})
    const b=shot(n,{samples:1,core:.65,glow:2,rays:1.1,radius:1.1})
    const q={samples:4,core:.9,glow:1.05,rays:.95}
    const c=shot(n,q),d=shot(n,q),back=shot(n)
    const peak=(x,y)=>x.reduce((v,k,i)=>Math.max(v,Math.abs(k-y[i])),0)
    values[n]={baseline:delta(a,baseline),max:[peak(a,baseline),peak(a,neutral),peak(a,back),peak(c,d)],neutral:delta(a,neutral),stars:delta(a,b),combined:delta(a,c),repeat:delta(c,d),off:delta(a,back)}
   }
   return values
  },{dots})
  console.log('deltas',stats)
  writeFileSync('quality.json',JSON.stringify(stats,null,2))
  for(const [n,v] of Object.entries(stats)){
   // Allow sparse GPU rasterization noise, also measured on consecutive unmodified renders.
   for(const key of ['neutral','off','repeat'])assert(v[key]/(640*360*3)<.002,key+' '+n)
   assert(Math.max(...v.max)<=Math.max(3,v.max[0]+1),'peak '+n)
  }
  if(dots){
   for(const n of [785,959,1561,1852,2145])assert(stats[n].stars>0,'light '+n)
   for(const n of [0,2190])assert.equal(stats[n].combined,0,'black/hold '+n)
   for(const n of [1308,2093])assert.equal(stats[n].stars,0,'portrait / type '+n)
  }else assert.equal(stats[0].stars,0)
 }
 await p.click('#filmUHD')
 await p.fill('#filmFrame','0')
 await p.selectOption('#filmRange','one')
 if(dots)await p.click('#filmShots button:text("N1852")')
 await p.screenshot({path:'quality-controls.png'})
 await p.click('#filmCompare');await idle()
 assert(await p.isVisible('#filmAB'),await p.textContent('#filmStatus'))
 await p.evaluate(()=>{window.previewRGBA=document.querySelector('#filmAfter').getContext('2d').getImageData(0,0,3840,2160).data})
 await p.click('#filmZoom');await p.click('#filmA');await p.click('#filmB')
 await p.click('#filmBack')
 await wait(1300)
 await p.click('#filmStart');await idle()
 console.log('PNG',await p.textContent('#filmStatus'))
 const png=await p.evaluate(async()=>{
  const root=window.qualityDirectory||await navigator.storage.getDirectory()
  const dir=await root.getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
  const files=[]
  for await(const [name,h] of dir.entries()){
   const f=await h.getFile(),b=await createImageBitmap(f)
   files.push([name,f.type,b.width,b.height])
   const ctx=new OffscreenCanvas(b.width,b.height).getContext('2d')
   ctx.drawImage(b,0,0);b.close()
   const saved=ctx.getImageData(0,0,3840,2160).data
   let sum=0,max=0,bad=0
   for(let i=0;i<saved.length;i++){
    const d=Math.abs(saved[i]-window.previewRGBA[i])
    sum+=d;max=Math.max(max,d);bad+=Number(d>1)
   }
   window.pngCheck={max,bad,mae:sum/(3840*2160*3)}
   delete window.previewRGBA
  }
  return files
 })
 const check=await p.evaluate(()=>window.pngCheck)
 console.log(png,check)
 assert(check.mae<.002&&check.bad<200,'preview PNG mismatch')
 assert.deepEqual(png,[[dots?'LUUX_001852.png':'LUUX_000000.png','image/png',3840,2160]])
 if(mode==='web'){
  await p.selectOption('#filmSize','0')
  await p.fill('#filmW','320');await p.fill('#filmH','180')
  await p.selectOption('#filmRange','30')
  await p.fill('#filmFrame',dots?'944':'5')
  await p.evaluate(()=>{document.querySelector('#filmStart').click();document.querySelector('#filmCancel').click()})
  await idle()
  assert.match(await p.textContent('#filmStatus'),/취소됨/)
  await p.evaluate(()=>{window.showDirectoryPicker=async()=>{throw new DOMException('quality-test','NotAllowedError')}})
  await p.click('#filmStart');await idle()
  assert.match(await p.textContent('#filmStatus'),/quality-test/)
  await p.evaluate(()=>{window.showDirectoryPicker=()=>navigator.storage.getDirectory()})
  await p.selectOption('#filmSamples','1')
  await p.click('#filmStart');await idle()
  const keys=async()=>p.evaluate(async()=>{
   const root=await navigator.storage.getDirectory()
   const dir=await root.getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
   return (await Array.fromAsync(dir.keys())).sort()
  })
  const files=await keys()
  assert.equal(files.length,30)
  assert.equal(files[0],dots?'LUUX_000944.png':'LUUX_000005.png')
  await p.fill('#filmFrame',String(position.total-1))
  await p.click('#filmStart');await idle()
  assert.equal((await keys()).length,1)
  await p.fill('#filmFrame','7')
  await p.selectOption('#filmType','mp4')
  await p.click('#filmStart');await idle()
  assert.match(await p.textContent('#filmStatus'),/^완료/)
  const seconds=await p.evaluate(async()=>{
   const root=await navigator.storage.getDirectory()
   const dir=await root.getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
   const video=document.createElement('video')
   const file=await (await dir.getFileHandle('LUUX.mp4')).getFile()
   video.src=URL.createObjectURL(file)
   try{
    await new Promise((resolve,reject)=>{video.onloadeddata=resolve;video.onerror=reject})
    return video.duration
   }finally{URL.revokeObjectURL(video.src)}
  })
  console.log('ranges, cancel, picker error, AVC duration',seconds)
  assert(Math.abs(seconds-30/position.fps)<.002)
 }
 await p.uncheck('#filmDev')
 assert.equal(await p.inputValue('#filmTrack'),'still')
 assert.equal(await p.inputValue('#filmType'),'mp4')
 assert.equal(await p.inputValue('#filmSize'),'1920')
 assert(!await p.isDisabled('#filmRate'))
 await p.check('#filmDev')
 await p.click('#filmClose')
 await p.click('#filmOpen')
 assert(!await p.isChecked('#filmDev'))
 await p.click('#filmClose')
 assert.deepEqual(await camera('project'),original)
 assert.equal((await camera('info')).frame,position.frame)
 assert.deepEqual(errors,[])
 assert.deepEqual(outside,[])
 console.log('PASS',edition,mode)
}finally{await app.close()}
