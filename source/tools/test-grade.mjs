import {launch} from './harness.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import sharp from 'sharp'
import {strict as assert} from 'node:assert'
const t=await launch(process.argv[2]||'night',1512,964)
const {folder,page:p,shot,goto,wait,select,click,download,errors,outside}=t
const out={errors,outside}
const pixels=path=>sharp(path).ensureAlpha().raw().toBuffer()
const measure=(a,x,y,w,h)=>{
 let L=0
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++){
  const offset=(3000*j+i)*4
  L+=.2126*a[offset]+.7152*a[offset+1]+.0722*a[offset+2]
 }
 return Math.round(L/w/h*100)/100
}
const stats=b=>({
 trim:measure(b,1280,1255,65,15),facade:measure(b,1290,1280,260,32),
 side:measure(b,1100,1250,110,80),roadDisplay:measure(b,1600,1312,93,33)
})
const clickGrade=async v=>{
 await p.locator('#nightGrade').evaluate((slider,n)=>{slider.value=String(n);slider.dispatchEvent(new Event('input',{bubbles:true}))},v)
 await wait(208)
}
const snap=async dest=>{
 const file=folder+dest+'.png'
 await download('#save',file)
 const data=await pixels(file)
 assert.equal(data.length,3000*2000*4)
 return data
}
try{
 await goto('?mode=legacy&view=sweetNight')
 await p.waitForFunction(()=>window.luuxStudio?.scene==='sweetNight'&&!document.getElementById('save').disabled)
 await wait(350)
 await shot('night-editor')
 assert.ok(await p.locator('#gradeControls').isVisible())
 assert.equal(await p.evaluate(()=>luuxStudio.nightGrade),1)
 const corrected=await snap('corrected')
 await click('#gradeToggle')
 const original=await snap('without-compensation')
 assert.equal(await p.evaluate(()=>luuxStudio.nightGrade),0)
 await click('#gradeToggle')
 assert.equal(await p.evaluate(()=>luuxStudio.nightGrade),1)
 await clickGrade(150)
 const strong=await snap('strong')
 await clickGrade(100)
 await click('#transparent')
 assert.equal(await p.locator('#gradeControls').isVisible(),false)
 const overlay=await snap('only-LED')
 const before=stats(original),after=stats(corrected),max=stats(strong)
 Object.assign(out,{before,after,max})
 for(const k in before)assert.ok(before[k]>after[k]&&after[k]>max[k])
 let changed=0,inside=0,outsideROI=0,overlap=0,opaque=0,holes=0,previous=0
 for(let k=0;k<original.length;k+=4){
  const x=(k>>2)%3000,y=Math.floor(k/12000)
  if(overlay[k+3]===255)opaque++
  if(x>=1594&&x<=1697&&y>=1220&&y<=1280){
   overlap++
   if(overlay[k+3]!==255)holes++
  }
  if(x>=1587&&x<=1691&&y>=1217&&y<=1293&&y<1259+(x-1420)*.133&&overlay[k+3]!==255)previous++
  let mismatch=false
  for(let c=0;c<3;c++)if(corrected[k+c]!==original[k+c]||strong[k+c]!==original[k+c])mismatch=true
  if(!mismatch)continue
  changed++
  if(overlay[k+3]===255)inside++
  if(x<990||x>=1850||y<850||y>=1470)outsideROI++
 }
 assert.equal(inside,0)
 assert.equal(holes,0);assert.equal(previous,0);assert.equal(outsideROI,0)
 assert.ok(overlap>6000&&opaque>330000&&changed>50000)
 Object.assign(out,{changed,opaque,inside,outsideROI,overlap,holes,otherOverlapHoles:previous})
 await click('#transparent')
 await click('#slot-LUUX .eye')
 assert.equal(await p.locator('#gradeControls').isVisible(),false)
 await click('#slot-LUUX .eye')
 assert.ok(await p.locator('#gradeControls').isVisible())
 await p.locator('#plateFile').setInputFiles('public/full/sweetNight.jpg')
 await p.waitForFunction(()=>!document.getElementById('restorePlate').hidden)
 assert.equal(await p.locator('#gradeControls').isVisible(),false)
 const ungradedCustom=await snap('custom')
 assert.ok(original.equals(ungradedCustom))
 out.customUnchanged=true
 await click('#restorePlate')
 for(const k of ['backNight','sweet','back','front','sweetDusk']){
  await select(k);assert.equal(await p.locator('#gradeControls').isVisible(),false)
 }
 await select('sweetNight')
 assert.equal(await p.locator('#gradeControls').isVisible(),true)
 assert.equal(await p.evaluate(()=>luuxStudio.nightGrade),1)
 out.onlySweetNight=true
 const images=[]
 for(const [i,label]of ['0%','100%'].entries()){
  const src=i?'corrected':'without-compensation'
  const left=i*1010
  const base=await sharp(folder+src+'.png').extract({left:891,top:915,width:1006,height:634}).png().toBuffer()
  images.push({input:base,left,top:0})
  const tag='<svg xmlns="http://www.w3.org/2000/svg" width="119" height="49"><rect width="119" height="49" rx="11" fill="#0a1221" fill-opacity=".9"/><text x="60" y="34" text-anchor="middle" fill="#fff" font-family="Arial" font-size="26" font-weight="bold">'+label+'</text></svg>'
  images.push({input:Buffer.from(tag),left:left+22,top:560})
 }
 await sharp({create:{width:2016,height:634,channels:3,background:'#fff'}}).composite(images).jpeg({quality:97,chromaSubsampling:'4:4:4'}).toFile('previews/compare_night.jpg')
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 out.success=true;console.log('PASS',out)
}catch(e){console.error(e);out.reason=e.message;out.success=false;process.exitCode=1;await shot('failed')}
finally{writeFileSync(folder+'grade-test.json',JSON.stringify(out,null,2));await t.close()}
