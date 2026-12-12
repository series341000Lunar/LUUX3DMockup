import {launch} from './harness.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {strict as assert} from 'node:assert'
const t=await launch(process.argv[2]||'production',1420,900)
const {folder,page:p,shot,goto,wait,legacy,select,click,download,errors,outside}=t
mkdirSync('previews/original',{recursive:true})
const info={native:[],errors,outside}
const ratio=async(name,w,h,color)=>{
 const path=folder+name+'.png'
 await sharp({create:{width:w,height:h,channels:3,background:color}}).png().toFile(path)
 await p.locator('#slot-LUUX input[type=file]').setInputFiles(path)
 await p.waitForFunction(name=>luuxStudio.slots[0].media.name===name,name+'.png')
 await wait(100)
}
try{
 await goto();await legacy()
 for(const [id,w,h]of [['sweetDusk',8256,5504],['sweetNight',6000,4000]]){
  await select(id);await p.selectOption('#resolution','original')
  const dest='previews/original/'+id+'.png'
  const start=Date.now(),name=await download('#save',dest)
  const f=sharp(dest),meta=await f.metadata()
  assert.deepEqual([meta.width,meta.height,meta.format],[w,h,'png'])
  const original='public/full/'+id+'.jpg'
  const color=async x=>await sharp(x).extract({left:20,top:36,width:80,height:100}).resize(1,1,{fit:'fill'}).removeAlpha().raw().toBuffer()
  const a=await color(original),b=await color(dest)
  const err=Math.max(...[0,1,2].map(i=>Math.abs(a[i]-b[i])))
  assert.ok(err<6)
  info.native.push({id,w,h,file:name,ms:Date.now()-start,backgroundMax:err})
  console.log(info.native.at(-1))
 }
 await select('front')
 await p.selectOption('#resolution','6000')
 await p.selectOption('#format','jpg')
 await download('#save',folder+'front-6k.jpg')
 const m=await sharp(folder+'front-6k.jpg').metadata()
 assert.deepEqual([m.width,m.height,m.format],[6000,4000,'jpeg'])
 info.jpg='6000 x 4000'
 await click('#slot-LUUX .adjust')
 for(const [name,w,h,expect]of [['project-A',1500,1920,'Front 75F'],['project-B',1050,1920,'Back 아나몰픽'],['tv',1600,900,'16:9 프리셋']]){
  await ratio(name,w,h,'#db3d5d')
  assert.equal(await p.locator('#slot-LUUX .hint').innerText(),expect)
 }
 info.formats=['front75f','back75f','wide']
 await click('#slot-LUUX .adjust');await click('#resetAll');await wait(370)
 const plate=folder+'tv.png'
 await p.locator('#plateFile').setInputFiles(plate)
 await p.waitForFunction(()=>!document.getElementById('restorePlate').hidden)
 await click('#compare')
 assert.equal(await p.evaluate(()=>[...document.getElementById('proof').getContext('2d').getImageData(60,60,1,1).data].join(',')),'219,61,93,255')
 await click('#restorePlate');await click('#compare')
 await p.waitForFunction(()=>document.getElementById('restorePlate').hidden)
 info.replacedBackground=true
 const a=await p.locator('#proof').boundingBox()
 await p.mouse.move(a.x+a.width*.41,a.y+a.height*.44)
 await p.mouse.wheel(0,-353);await wait(300)
 const before=await p.evaluate(()=>luuxStudio.view)
 await p.mouse.down();await p.mouse.move(a.x+a.width*.57,a.y+a.height*.31,{steps:8});await p.mouse.up()
 const after=await p.evaluate(()=>luuxStudio.view)
 assert.ok(before.zoom>1&&after.panX>before.panX&&after.panY<before.panY)
 await click('#fit')
 info.camera=true
 const samples=[['LUUX','mp4'],['ILMIN','webm']]
 for(const [i,[key,ext]]of samples.entries()){
  const file='checks/panel-test.'+ext
  await p.locator('#slot-'+key+' input[type=file]').setInputFiles(file)
  await p.waitForFunction(i=>luuxStudio.slots[i].media.video?.currentTime>.035,i)
  await click('#slot-'+key+' .playBtn')
  assert.ok(await p.evaluate(i=>luuxStudio.slots[i].media.video.paused,i))
  await p.locator('#slot-'+key+' .seek').evaluate(s=>{s.value='470';s.dispatchEvent(new Event('input',{bubbles:true}))})
  await wait(250)
  assert.ok(await p.evaluate(i=>{const v=luuxStudio.slots[i].media.video;return Math.abs(v.currentTime/v.duration-.47)<.003},i))
 }
 await p.selectOption('#resolution','1500')
 await download('#save',folder+'video-still.jpg')
 assert.equal((await sharp(folder+'video-still.jpg').metadata()).width,1500)
 info.video=true
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 info.success=true;console.log('PASS outputs')
}catch(e){console.error(e);info.reason=e.message;info.success=false;process.exitCode=1;await shot('failed-outputs')}
finally{writeFileSync(folder+'outputs.json',JSON.stringify(info,null,2));await t.close()}
