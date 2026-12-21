// Use an isolated Chrome storage bucket. No chosen user directory or uploaded clip.
import {stage} from '../../source/tools/stage.mjs'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {Input,BufferSource,MP4,EncodedPacketSink}=createRequire(new URL('../../source/package.json',import.meta.url))('mediabunny')
const out=resolve('.work/a2/export')
mkdirSync(out,{recursive:true})
const master=readFileSync('editions/dots/connect/a2/score.m4a')
process.chdir(resolve(process.argv[2]))
const app=await stage('studio-web-export-a2',1280,800)
const {p,f,errors,outside}=app
async function inspect(bytes,video){
 const input=new Input({source:new BufferSource(bytes),formats:[MP4]})
 try{
  const audio=await input.getPrimaryAudioTrack()
  assert.equal(await audio.getSampleRate(),48000)
  assert(Math.abs(await audio.computeDuration()-90)<.00001)
  if(video){
   const track=await input.getPrimaryVideoTrack()
   assert.equal(await track.getDisplayWidth(),480)
   assert.equal(await track.getDisplayHeight(),270)
   let i=0
   for await(const packet of new EncodedPacketSink(track).packets()){
    assert(Math.abs(packet.timestamp-i/30)<.00002);i++
   }
   assert.equal(i,2700)
  }
  const hash=createHash('sha256')
  let count=0
  for await(const packet of new EncodedPacketSink(audio).packets()){
   hash.update(packet.data)
   assert(Math.abs(packet.timestamp-(count-1)*1024/48000)<.00001)
   count++
  }
  assert.equal(count,4220)
  return hash.digest('hex')
 }finally{input.dispose()}
}
try{
 await p.evaluate(()=>window.showDirectoryPicker=()=>navigator.storage.getDirectory())
 for(const preset of ['r12','a2']){
  assert(await p.evaluate(id=>luuxEvent.go(id),preset))
  await p.evaluate(()=>luuxStudio.camera('pause'))
  await p.click('#filmOpen')
  if(preset==='r12'){
   await p.selectOption('#filmTrack','timeline')
   assert.equal(await p.locator('#filmType option[value=mp4]').innerText(),'H.264 MP4 · Silent')
   await p.click('#filmClose')
   await f.click('#tourStop')
  }
 }
 assert.equal(await p.inputValue('#filmTrack'),'timeline')
 await p.selectOption('#filmSize','0')
 await p.fill('#filmW','480');await p.fill('#filmH','270')
 await p.selectOption('#filmType','mp4')
 assert.match(await p.locator('#filmType option[value=mp4]').innerText(),/A2/)
 console.log('Export',await p.locator('#filmStatus').innerText())
 await p.click('#filmStart')
 await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:500000})
 const status=await p.locator('#filmStatus').innerText()
 console.log(status)
 const folder=status.match(/LUUX_\d+_[a-f0-9]+/)?.[0];assert(folder,status)
 const n=await p.evaluate(async name=>{
  const d=await(await navigator.storage.getDirectory()).getDirectoryHandle(name)
  window.outputMovie=await(await d.getFileHandle('LUUX.mp4')).getFile()
  return outputMovie.size
 },folder)
 const chunks=[]
 for(let at=0;at<n;at+=4*1024**2){
  const bytes=await p.evaluate(at=>new Promise((ok,fail)=>{
   const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=fail
   r.readAsDataURL(outputMovie.slice(at,at+4*1024**2))
  }),at)
  chunks.push(Buffer.from(bytes,'base64'))
 }
 const movie=Buffer.concat(chunks)
 writeFileSync(join(out,'test.mp4'),movie)
 assert.equal(await inspect(movie,true),await inspect(master,false))
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 console.log('PASS studio MP4 export, 2700 frames with 4220 original AAC packets')
}finally{await app.close()}
