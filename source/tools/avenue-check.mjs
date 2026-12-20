import {stage} from './stage.mjs'
import {strict as assert}from 'node:assert'
import {readFileSync,writeFileSync}from 'node:fs'
import sharp from 'sharp'
const mode=process.argv[2]||'studio-web-avenue'
const mobile=mode.includes('mobile')
const app=await stage(mode)
const {p,f,shot,folder,click,view,wait,run,download,outside,errors}=app
const info={mode,errors,outside,files:{}}
const useMedia=async id=>{await click('[data-tab="media"]');if(id)await click('[data-board="'+id+'"]')}
const closeTab=async tab=>click('#'+tab+' [data-dismiss]')
const upload=async(key,w,h,c)=>{
 const file=folder+key+'_'+w+'x'+h+'.png'
 await sharp({create:{width:w,height:h,channels:3,background:c}}).png().toFile(file)
 await f.locator('#clip-'+key+' input').setInputFiles(file)
 await f.waitForFunction(([k,h])=>seoul200.screens[k].material.map.image?.naturalHeight===h,[key,h],{timeout:30000})
 await wait(460)
 const result=await f.evaluate(k=>{
  const v=seoul200,s=v.screens[k],m=s.material.map
  return {key:k,size:[m.image.naturalWidth,m.image.naturalHeight],layer:s.layer,view:v.current,zone:v.settings.kMedia,flipY:m.flipY}
 },key)
 info.files[key+h]=result;assert.deepEqual(result.size,[w,h]);assert.equal(result.flipY,false)
 return result
}
async function sampleAt(key,u,v){
 const at=await f.evaluate(([key,u,v])=>{
  const a=seoul200,obj=a.screens[key].mesh,uv=obj.geometry.attributes.uv,pos=obj.geometry.attributes.position
  let k=0,d=Infinity
  for(let i=0;i<uv.count;i++){
   const f=(uv.getX(i)-u)**2+(uv.getY(i)-v)**2
   if(f<d){k=i;d=f}
  }
  const q=a.camera.position.clone().fromBufferAttribute(pos,k).applyMatrix4(obj.matrixWorld).project(a.camera)
  return [(q.x+1)*.5,(1-q.y)*.5]
 },[key,u,v])
 const b=await p.screenshot({type:'png'})
 const {data,info:m}=await sharp(b).removeAlpha().raw().toBuffer({resolveWithObject:true})
 const frame=await f.locator('#scene canvas').boundingBox()
 const pixel=m.width/p.viewportSize().width
 const i=(Math.floor((frame.x+frame.width*at[0])*pixel)+Math.floor((frame.y+frame.height*at[1])*pixel)*m.width)*3
 return [data[i],data[i+1],data[i+2]]
}
try{
 info.start=await run(()=>({layers:Object.keys(seoul200.groups),views:new Set([...document.querySelectorAll('[data-view]')].map(b=>b.dataset.view)).size,slots:Object.keys(seoul200.screens).sort(),n:seoul200.count,marks:document.querySelector('.luux-credit')?.textContent}))
 assert.equal(info.start.layers.length,11)
 assert.equal(info.start.n,process.env.LUUX_EDITION==='event'?18207120:17826572);assert.equal(info.start.views,41)
 info.crowd=await run(async()=>{
  const a=seoul200,group=a.groups.People,meshes=group.children.filter(n=>n.isInstancedMesh)
  const actors=meshes.filter(m=>!m.name.startsWith('Dot_')&&!m.name.startsWith('Phone_'))
  const phones=meshes.filter(m=>/^Phone_.+_shell$/.test(m.name))
  const bodies=meshes.filter(m=>/^Dot_[^_]+$/.test(m.name))
  const count=items=>items.reduce((total,m)=>total+m.count,0)
  const poses={}
  for(const m of actors){
   const action=m.name.split('__')[1]||'regular'
   poses[action]=(poses[action]||0)+m.count
  }
  // The original instance counts include the slots replaced by skinned walkers.
  const guests=group.getObjectByName('Donga guests')?.children??[]
  const extras=guests.filter(n=>n.isInstancedMesh&&!/_eyes$|_tint$/.test(n.name))
  const report={people:count(actors),phones:count(phones),dots:count(bodies),poses,extraDots:count(extras)}
  if(!bodies.length)return report
  const sample=()=>bodies.flatMap(body=>{
   const eyes=group.getObjectByName(body.name+'_eyes'),lens=group.getObjectByName(body.name+'_tint')
   const M=body.instanceMatrix.array,E=eyes.instanceMatrix.array,L=lens?.instanceMatrix.array
   if(L&&M.some((x,i)=>x!==L[i]))throw Error('Detached lenses: '+body.name)
   return Array.from({length:body.count},(_,j)=>{
    const i=j*16
    return [M[i+13],M[i+1],E[i+5]/M[i+5]]
   })
  })
  const start=sample()
  await new Promise(resolve=>setTimeout(resolve,650))
  report.floating=sample().filter((v,i)=>v[0]!==start[i][0]).length
  a.film('begin',{w:320,h:180})
  try{
   const frames=[0,.75,1.5,2.25,3,3.75,4.5,.75].map(time=>{
    a.film('frame',{w:320,h:180,images:[],time}).close()
    return sample()
   })
   report.repeat=JSON.stringify(frames[1])===JSON.stringify(frames.at(-1))
   report.rolling=frames[1].filter((v,i)=>v[1]!==frames[3][i][1]).length
   report.blinking=start.filter((_,i)=>frames.some(frame=>frame[i][2]<.7)).length
  }finally{a.film('end',{})}
  report.types=bodies.map(m=>m.count)
  report.designs=phones.map(m=>m.count)
  return report
 })
 const crowd=info.crowd,event=process.env.LUUX_EDITION==='event'
 assert.equal(crowd.people,288)
 assert.equal(crowd.dots,event?192:0)
 assert.equal(crowd.extraDots,event?12:0)
 assert.equal(crowd.phones,event?96:0)
 assert.equal(crowd.poses.regular,event?96:288)
 if(event){
  assert.equal(Object.keys(crowd.poses).length,19)
  assert.deepEqual(crowd.types,Array(6).fill(32))
  assert.deepEqual(crowd.designs,Array(4).fill(24))
  assert.ok(crowd.floating>=190&&crowd.rolling===192&&crowd.blinking>0&&crowd.repeat,JSON.stringify(crowd))
 }
 console.log('Crowd',crowd)
 assert.deepEqual(info.start.slots,['Donga','Ilmin','Koreana','KoreanaSide','Lumi'])
 if(mode.includes('live'))assert.equal(await run(()=>seoul200.current),'lumi')
 await click('#views [data-view=lumi]');await wait(980);await shot('first')
 await click('[data-tab=rigs]');await shot('rigs')
 assert.equal(await f.locator('#siteShots [data-station=Lumi] button[data-view]').count(),7)
 await click('#siteShots [data-view=lumiFace]');await wait(940)
 await useMedia();await shot('mediaL')
 assert.ok(await f.locator('#clip-Lumi').isVisible())
 await click('#clip-Lumi .pattern');await wait(1080)
 assert.ok(await run(()=>seoul200.hasGrid('Lumi')))
 await shot('lumiPattern')
 await useMedia()
 const png=folder+'lumi-template.png'
 await download(()=>click('#clip-Lumi a[download]'),png)
 assert.deepEqual(readFileSync(png),readFileSync('public/3d/assets/guides/lumi-grid.png'))
 await click('#clip-Lumi .pattern')
 assert.ok(await run(()=>!seoul200.hasGrid('Lumi')))
 assert.equal((await upload('Lumi',2192,2976,'#f23547')).view,'lumiFace')
 await closeTab('media');await shot('lumiRed')
 const red=await sampleAt('Lumi',.65,.5)
 assert.ok(red[0]>200&&red[1]<100)
 await click('#views [data-view=koreana]');await wait(980)
 await useMedia();await shot('mediaK')
 assert.ok(await f.locator('#clip-KoreanaSide').isVisible())
 assert.equal((await upload('Koreana',2304,6784,'#19c18b')).zone,false)
 assert.equal((await upload('KoreanaSide',160,6784,'#edb324')).view,'kSide')
 await closeTab('media');await shot('bothFaces')
 info.samples={red,front:await sampleAt('Koreana',.16,.5),side:await sampleAt('KoreanaSide',.5,.5)}
 const {front,side}=info.samples
 assert.ok(front[1]>132&&front[0]<85)
 assert.ok(side[0]>160&&side[1]>110&&side[2]<75)
 await useMedia()
 assert.equal((await upload('Koreana',2304,6254,'#3f47dd')).zone,true)
 await closeTab('media');await shot('zone')
 const blue=await sampleAt('Koreana',.5,.32)
 assert.ok(blue[2]>152&&blue[0]<120)
 await useMedia()
 await click('#clip-Koreana .pattern');await wait(980);await shot('kGrid')
 await useMedia();await click('#clip-Koreana .pattern')
 assert.ok(await run(()=>seoul200.settings.kMedia&&seoul200.screens.Koreana.material.map.image.naturalHeight===6254))
 for(const id of ['Koreana','KoreanaSide'])await click('#clip-'+id+' .restore')
 await click('[data-board=Lumi]');await click('#clip-Lumi .restore')
 assert.ok(await run(()=>Object.values(seoul200.screens).every(s=>s.original===s.material.map)))
 await closeTab('media')
 await click('[data-tab=layers]');await click('#isolateNew');await wait(1390)
 assert.deepEqual(await run(()=>Object.keys(seoul200.groups).filter(k=>seoul200.groups[k].visible).sort()),['Koreana','Lumi'])
 await click('#housing');await closeTab('layers');await shot('caseOnly')
 assert.ok(await run(()=>!seoul200.groups.Koreana.getObjectByName('K50_LED').visible&&seoul200.groups.Koreana.getObjectByName('K52_Casing').visible))
 await click('[data-tab=layers]');await click('#showall');await closeTab('layers');await wait(1380)
 await click('[data-day=night]');await view('lumi');await shot('lumiNight')
 await view('koreana');await shot('hotelNight')
 assert.equal(await run(()=>seoul200.settings.time),21.5)
 await run(()=>{seoul200.monochrome(true);seoul200.reflections(false)})
 await wait(1401);await view('lumi',14.5);await shot('simple')
 assert.ok(await run(()=>seoul200.groups.Lumi.getObjectByName('L50_LED').visible&&seoul200.context.low.visible&&!seoul200.scene.environment))
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);info.success=true
 console.log('PASS',mode,info.samples,info.start)
}catch(e){info.success=false;info.reason=e.stack;console.error(e);process.exitCode=1;await shot('failed')}
finally{writeFileSync(folder+'avenue-test.json',JSON.stringify(info,null,2));await app.close()}
