import {stage} from './stage.mjs'
import {build} from 'vite'
import sharp from 'sharp'
import {writeFileSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const example=process.argv[2].includes('Seoul-Crosswalk')?'Seoul-Crosswalk':'Seoul-Traffic'
const out=resolve(process.env.EVIDENCE||'checks',example==='Seoul-Crosswalk'?'crosswalk-web':'traffic-web')
mkdirSync(out,{recursive:true})
const project=JSON.parse(readFileSync(process.argv[2],'utf8'))
const code=(await build({configFile:false,publicDir:false,build:{write:false,lib:{entry:'tools/video-fixture.js',formats:['iife'],name:'videoTest'}}}))[0].output[0].code
const app=await stage('studio-web-traffic-film',1440,900)
const {p,wait,errors,outside}=app
try{
 await p.evaluate(data=>luuxStudio.camera('load',data),project)
 await p.evaluate(async()=>{
  const frame=document.createElement('iframe');frame.hidden=true;frame.name='validator';document.body.append(frame)
  const root=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>root
 })
 const lab=p.frame({name:'validator'})
 await lab.addScriptTag({content:code})
 await p.click('#filmOpen')
 await p.selectOption('#filmSize','0');await p.fill('#filmW','1280');await p.fill('#filmH','720')
 await p.selectOption('#filmTrack','timeline')
 await p.selectOption('#filmType','mp4')
 await wait(300);await p.click('#filmStart')
 await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:360000})
 const status=await p.textContent('#filmStatus')
 console.log(status);assert.match(status,/^완료/)
 const data=await lab.evaluate(async()=>{
  const name=parent.document.querySelector('#filmStatus').textContent.split(' · ').at(-1)
  const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle(name)
  const file=await (await dir.getFileHandle('LUUX.mp4')).getFile()
  const picks=[]
  await videoTest.inspect(file,1280,720,390,30,(c,i)=>{if([0,198,224,267,290,375].includes(i))picks.push(c.toDataURL().split(',')[1])})
  return {picks,mp4:await new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result.split(',')[1]);a.readAsDataURL(file)})}
 })
 const thumbs=[]
 for(const [i,b] of data.picks.entries()){
  const input=await sharp(Buffer.from(b,'base64')).resize(640).png().toBuffer()
  thumbs.push({input,left:(i%2)*640,top:Math.floor(i/2)*360})
 }
 await sharp({create:{width:1280,height:1080,channels:3,background:'#111'}}).composite(thumbs).png().toFile(out+'/film.png')
 writeFileSync(out+'/'+example+'.mp4',Buffer.from(data.mp4,'base64'))
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 writeFileSync(out+'/film.json',JSON.stringify({status,errors,outside,success:true}))
}finally{await app.close()}
