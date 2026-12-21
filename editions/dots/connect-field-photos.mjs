// node editions/dots/connect-field-photos.mjs <R11 event stage> <new output directory>
// Render the four eyewitness photos from the actual R11 actors; the fifth
// image comes from the violet phone camera. No network or live social data.
import {stage} from '../../source/tools/stage.mjs'
import {photo} from './connect/r10/selfie-photo.js'
import {resolve,join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [, ,root,destination]=process.argv
assert(root&&destination,'Specify the stage and an empty directory')
const dest=resolve(destination)
process.chdir(resolve(root))
const app=await stage('studio-web-press',1440,856)
try{
 const {p,f,errors,outside}=app
 assert(await p.evaluate(()=>luuxStudio.camera('visit','r11')))
 await p.evaluate(()=>luuxStudio.camera('pause'))
 const captures=await f.evaluate(()=>{
  const api=seoul200,w=1120,h=630
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const ctx=sheet.getContext('2d',{alpha:false,willReadFrequently:true})
  function paint(n){
   const snap=api.film('frame',{w,h,time:n/30,images:[]})
   try{ctx.drawImage(snap,0,0)}finally{snap.close()}
  }
  function expose(n,count=1,shutter=0){
   if(count===1)paint(n)
   else{
    const sum=new Float32Array(w*h*4)
    for(let sample=0;sample<count;sample++){
     paint(n+shutter*((sample+.5)/count-.5))
     const rgb=ctx.getImageData(0,0,w,h).data
     for(let i=0;i<sum.length;i++)sum[i]+=rgb[i]*rgb[i]/count
    }
    const out=ctx.createImageData(w,h)
    for(let i=0;i<sum.length;i++)out.data[i]=Math.sqrt(sum[i])
    ctx.putImageData(out,0,0)
   }
   return sheet.toDataURL('image/jpeg',.957)
  }
  api.camera.userData.luuxReportPhoto=true
  api.film('guide',{aspect:w/h})
  api.film('begin',{w,h,animate:true})
  try{
   return [expose(1225,13,2.2),expose(1294),expose(1465),expose(1157)]
  }finally{
   api.film('end',{});delete api.camera.userData.luuxReportPhoto
  }
 })
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 mkdirSync(dest,{recursive:true})
 const names=['01-Selfie','02-Bounce','03-Same-beat','04-Cookies','05-Hug']
 for(const [i,src] of [photo,...captures].entries()){
  const jpg=Buffer.from(src.split(',')[1],'base64')
  writeFileSync(join(dest,names[i]+'.jpg'),jpg,{flag:'wx'})
 }
 const file="import {photo} from '../r10/selfie-photo.js'\n// R11 in-world camera stills. See editions/dots/connect-field-photos.mjs.\nexport const stills=[photo,\n"+captures.map(x=>"'"+x+"'").join(',\n')+"\n]\n"
 writeFileSync(join(dest,'snapshots.js'),file,{flag:'wx'})
 console.log('Five photographs and an offline module saved to',dest)
}finally{await app.close()}
