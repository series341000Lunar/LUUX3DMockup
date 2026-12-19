import {stage} from './stage.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
const out=resolve(process.env.EVIDENCE||'checks','sequences')
mkdirSync(out,{recursive:true})
const app=await stage('studio-web-sequences',1440,900)
const {p,f,click,wait,errors,outside}=app
const call=(...args)=>p.evaluate(args=>luuxStudio.camera(...args),args)
const result={errors,outside}
try{
 await call('demo');await call('open');await call('seek',57)
 await wait(610)
 await p.screenshot({path:out+'/preview.png'})
 const data=await call('project')
 await call('load',{...data,fps:29.97,traffic:[{frame:0,speed:1},{frame:6,speed:8}],sun:[{frame:0,hour:12},{frame:11,hour:22}],takes:data.takes.map((t,i)=>({...t,frames:6,keys:t.keys.map((k,j)=>({...k,frame:j*5}))}))})
 const expected=await call('capture')
 await p.evaluate(async()=>{const root=await navigator.storage.getDirectory();window.showDirectoryPicker=async()=>root})
 await p.click('#filmOpen')
 await p.selectOption('#filmSize','0')
 await p.fill('#filmW','360')
 await p.fill('#filmH','640')
 await p.selectOption('#filmTrack','timeline')
 assert.equal(await p.locator('#filmRate').inputValue(),'29.97')
 for(const format of ['png','jpg']){
  await p.selectOption('#filmType',format);await p.click('#filmStart')
  await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:90000})
  assert.match(await p.textContent('#filmStatus'),/^완료/)
  result[format]=await p.evaluate(async ext=>{
   const root=await navigator.storage.getDirectory()
   const dir=await root.getDirectoryHandle(document.querySelector('#filmStatus').textContent.split(' · ').at(-1))
   const files=[]
   for await(const key of dir.keys())files.push(key)
   if(files.length!==12)throw Error('count '+files.length)
   const samples=[]
   for(const [i,key] of files.sort().entries()){
    if(key!=='LUUX_'+String(i).padStart(6,'0')+'.'+ext)throw Error('order '+key)
    const file=await (await dir.getFileHandle(key)).getFile()
    const b=await createImageBitmap(file)
    if(b.width!==360||b.height!==640)throw Error('size')
    const c=new OffscreenCanvas(40,72),ctx=c.getContext('2d')
    ctx.drawImage(b,0,0,40,72);b.close()
    samples.push(ctx.getImageData(0,0,40,72).data)
   }
   const delta=(i,j)=>samples[i].reduce((sum,x,k)=>sum+Math.abs(samples[j][k]-x),0)/samples[i].length
   return {count:files.length,cut:delta(5,6),first:delta(0,5),second:delta(6,11)}
  },format)
  assert(Object.values(result[format]).every(v=>v>3))
 }
 await p.click('#filmClose')
 assert.deepEqual(await call('capture'),expected)
 const persistent=await call('project')
 await p.reload({waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>window.luuxStudio?.cityReady,null,{timeout:100000})
 assert.deepEqual(await call('project'),persistent)
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 result.success=true;console.log(result)
}finally{
 writeFileSync(out+'/report.json',JSON.stringify(result,null,2));await app.close()
}
