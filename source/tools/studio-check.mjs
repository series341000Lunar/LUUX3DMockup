import {launch} from './harness.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
const sha=data=>createHash('sha256').update(data).digest('hex')
for(const variant of ['web','offline']){
 const t=await launch('studio-check-'+variant,1440,900),p=t.page
 const report={variant,browser:t.browser.version(),edition:process.env.LUUX_EDITION}
 try{
  await t.goto('?mode=3d&studio=crowd&time=21&water=0')
  await p.waitForFunction(()=>window.luuxStudio.cityReady,null,{timeout:115000})
  const f=p.frames().find(x=>x!==p.mainFrame())
  await t.wait(470)
  const scene=report.scene=await f.evaluate(()=>{
   const v=seoul200,d=v.groups.Donga,air=v.onAir
   const geo={}
   for(const key of ['D06_North_Channel','D06_North_DongA','D06_South_DongA','D16_South_Fascia','D17_Return_South','D17_Return_North','D18_Studio_SlidingEntry','D20_Set','D21_Desk','D22_LightGrid','D23_Cameras','D24_Smile','D25_Impact']){
    const g=d.getObjectByName(key)
    const mats={},bounds={}
    g.traverse(o=>{
     if(!o.isMesh)return
     const m=o.material.name
     mats[m]=(mats[m]||0)+o.geometry.index.count/3
     o.geometry.computeBoundingBox()
     bounds[m]=o.geometry.boundingBox.getSize(v.camera.position.clone()).toArray()
    })
    geo[key]={visible:g.visible,mats,bounds}
   }
   return {geo,time:v.settings.time,moved:v.moved,eye:v.camera.position.toArray(),active:air.active,
    actors:air.cast.map(a=>[a.cfg.role,a.cfg.action,a.device?.userData.device,a.body.isSkinnedMesh,a.body.skeleton.bones.length]),
    hangul:d.getObjectByName('D16_South_Hangul').visible}
  })
  assert(scene.moved&&scene.active&&scene.time===21&&Math.abs(scene.eye[1]-3.44)<.02)
  assert.equal(scene.actors.length,9)
  assert.equal(scene.actors.filter(a=>a[0]==='anchor'&&a[1]==='wave').length,1)
  for(const action of ['wave','photo'])assert.equal(scene.actors.filter(a=>a[0]==='visitor'&&a[1]===action).length,4)
  assert.deepEqual(scene.actors.map(a=>a[2]).filter(Boolean).sort(),['Coral','Mint','Slate','Violet'])
  assert(scene.actors.every(a=>a[3]&&a[4]===9)&&!scene.hangul)
  for(const [name,{visible,mats}]of Object.entries(scene.geo)){
   assert(visible&&Object.keys(mats).length>0,name)
   if(/^D06|^D16/.test(name))assert(mats.opalCI>100&&mats.ciReturn>100)
   if(name.startsWith('D17'))assert(mats.returnOptic>=2&&mats.studioOptic>=2&&mats.alu>0)
  }
  const smile=scene.geo.D24_Smile
  assert(smile.mats.smileBlue>1000&&smile.mats.smileEye>500)
  assert(smile.bounds.smileGold.every(a=>Math.abs(a-4)<.002))
  report.walk=await f.evaluate(()=>{
   const v=seoul200,c=Math.cos(.0875),s=Math.sin(.0875)
   v.walking(true);v.walkTo('studio')
   const eye=v.camera.position.toArray()
   const height=(x,z)=>v.terrain.sample(-7.19+x*c-z*s,-5.62+x*s+z*c)
   const clear=[]
   for(let x=-10.18;x< -7.11;x+=.1)for(let z=-.63;z<=.63;z+=.21)clear.push(height(x,z))
   const checks={eye,approach:clear.length,open:clear.every(y=>y!=null),smile:height(-8.76,-5.87),wall:height(-4.6,3.43),
    crowd:v.onAir.cast.slice(1).map(a=>height(a.cfg.x,a.cfg.z))}
   v.walking(false)
   return checks
  })
  assert(report.walk.open&&report.walk.smile===null&&report.walk.wall===null&&report.walk.crowd.every(y=>y===null),JSON.stringify(report.walk))
  assert(Math.hypot(report.walk.eye[0]+16.197547,report.walk.eye[2]-.937934)<.001&&Math.abs(report.walk.eye[1]-1.809)<.001,JSON.stringify(report.walk))
  const snap=()=>f.evaluate(()=>seoul200.onAir.cast.map(({body})=>body.skeleton.bones.map(b=>[...b.position.toArray(),...b.quaternion.toArray()])))
  const a=await snap();await t.wait(539)
  const b=await snap()
  assert(b.every((bones,i)=>JSON.stringify(bones)!==JSON.stringify(a[i])))
  report.liveChanged=b.length
  report.playback=await f.evaluate(()=>{
   const v=seoul200,air=v.onAir
   const deltas=air.cast.map(()=>({min:1,max:0,reach:0,arm:0,elbow:0,wrist:0,gaze:0,trunk:0,phone:0}))
   v.film('guide',{aspect:16/9});v.film('begin',{w:640,h:360})
   const initial=[]
   try{
    for(let j=0;j<=420;j++){
     air.movie(j/30)
     for(const [i,a]of air.cast.entries()){
      const data=deltas[i],k=a.cfg.side===1?6:3
      const {lift,reachError}=a.rig.userData.motion
      data.max=Math.max(data.max,lift);data.min=Math.min(data.min,lift);data.reach=Math.max(data.reach,reachError)
      const q=a.body.skeleton.bones
      if(!j)initial[i]=q.map(b=>b.quaternion.clone())
      for(const [label,idx] of [['arm',k],['elbow',k+1],['wrist',k+2],['gaze',2],['trunk',1]])
       data[label]=Math.max(data[label],initial[i][idx].angleTo(q[idx].quaternion))
      if(a.device)data.phone=Math.max(data.phone,Math.abs(a.device.position.y-a.cfg.bind[2][1]))
     }
    }
   }finally{v.film('end',{})}
   return deltas
  })
  for(const [i,d]of report.playback.entries()){
   assert(d.max>.99&&d.min<.01&&d.reach<.001&&d.arm>.16&&d.elbow>.46&&d.wrist>.24&&d.gaze>.034&&d.trunk>.03,JSON.stringify([i,d]))
   if(scene.actors[i][1]==='photo')assert(d.phone>.35)
  }
  const samples=await f.evaluate(()=>{
   const v=seoul200,frames=[],w=768,h=432,c=document.createElement('canvas')
   c.width=w;c.height=h
   v.film('guide',{aspect:w/h});v.film('begin',{w,h})
   try{
    for(const time of [.21,1.6,4.55,.21,.21,1.6,.21,.21]){
     const bitmap=v.film('frame',{images:[],w,h,time})
     c.getContext('2d').drawImage(bitmap,0,0);bitmap.close()
     frames.push(c.toDataURL().split(',')[1])
    }
   }finally{v.film('end',{});v.film('guide',{aspect:0})}
   return frames
  })
  samples.forEach((data,i)=>writeFileSync(t.folder+'proof'+i+'.png',Buffer.from(data,'base64')))
  report.frameSHA=samples.map(sha)
  for(const i of [3,4,6,7])assert.equal(report.frameSHA[0],report.frameSHA[i])
  assert.equal(report.frameSHA[1],report.frameSHA[5])
  assert.equal(new Set(report.frameSHA).size,3)
  writeFileSync(t.folder+'on-air.png',Buffer.from(samples[1],'base64'))
  if(variant==='web'){
   await f.evaluate(()=>{
    const air=seoul200.onAir,original=air.movie
    window.stamps=[]
    air.movie=time=>{original(time);stamps.push([time,...air.cast.map(a=>a.rig.userData.motion.time)])}
   })
   await p.evaluate(()=>{window.showDirectoryPicker=()=>navigator.storage.getDirectory()})
   await t.click('#filmOpen')
   await p.selectOption('#filmSize','0')
   await p.fill('#filmW','640');await p.fill('#filmH','360')
   await p.selectOption('#filmRate','30');await p.fill('#filmLength','.5')
   await p.click('#filmStart')
   await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:60000})
   report.output=await p.textContent('#filmStatus')
   const english=await p.locator('html').getAttribute('lang')==='en'
   assert.match(report.output,english?/^Done · 15 frames ·/:/^완료 · 15장 ·/)
   const stamps=await f.evaluate(()=>window.stamps)
   assert.equal(stamps.length,15)
   assert(stamps.every((row,i)=>row.length===10&&row.every(t=>Math.abs(t-i/30)<1e-8)))
   report.exportTimes=stamps.map(row=>row[0])
  }
  assert.deepEqual(t.errors,[]);assert.deepEqual(t.outside,[])
  console.log('PASS open studio',variant,report.frameSHA[0])
  writeFileSync(t.folder+'studio.json',JSON.stringify(report,null,2))
 }catch(e){await t.shot('failure');throw e}finally{await t.close()}
}
