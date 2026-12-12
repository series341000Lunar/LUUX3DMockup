// Generate camera-native mattes including modeled occlusion. Subtract two
// otherwise identical native prints while time, signage image and water are fixed.
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
import {strict as assert} from 'node:assert';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-webgl','--enable-unsafe-swiftshader','--enable-gpu','--ignore-gpu-blocklist']});
const p=await browser.newPage({viewport:{width:1600,height:960},acceptDownloads:true});
const out='LUUX_Templates/';
mkdirSync(out,{recursive:true});
mkdirSync('public/assets/guides',{recursive:true});
const errors=[],report={};
p.on('pageerror',e=>errors.push(e.message));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,320))});
async function print(key,color){
 const download=p.waitForEvent('download',{timeout:90000});
 await p.evaluate(async({key,color})=>{
  const v=window.seoul200;
  const c=document.createElement('canvas');c.width=c.height=32;
  const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,32,32);
  const src=await new Promise(r=>c.toBlob(r,'image/png'));
  await v.setScreen('Donga',new File([src],'matte.png',{type:'image/png'}),key);
  v.view(key,false);
  const img=await v.png(3840);
  const link=document.createElement('a');link.download='matte.png';
  link.href=URL.createObjectURL(img);link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
 },{key,color});
 const dl=await download;
 const bytes=await sharp(await dl.path()).removeAlpha().greyscale().raw().toBuffer();
 await dl.delete();
 return bytes
}
try{
 await p.goto(pathToFileURL(resolve('Cheonggye_200m.html')).href+'?water=0&embed=1',{waitUntil:'domcontentloaded',timeout:60000});
 await p.waitForFunction(()=>window.seoul200,null,{timeout:90000});
 for(const [id,base,w] of [['front75f','Front75F',3000],['back75f','Back',2100]]){
  const h=3840;
  const black=await print(id,'#000000'),white=await print(id,'#ffffff');
  assert.equal(white.length,w*h);assert.equal(black.length,w*h);
  const visible=Buffer.alloc(w*h),rgba=Buffer.alloc(w*h*4);
  let sum=0,l=w,r=0,t=h,b=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=x+y*w;
   const m=white[i]-black[i];
   if(m<9)continue;
   visible[i]=m>244?255:m;
   sum+=m/255;l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);
  }
  assert.ok(sum/(w*h)>.18&&sum/(w*h)<.81);
  assert.ok(visible[w*1920+w/2]===255);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,o=4*i,a=visible[i];
   const inside=a>127,edge=inside&&[i-5,i+5,i-w*5,i+w*5].some(k=>!visible[k]);
   rgba[o]=edge?68:6;rgba[o+1]=edge?239:16;rgba[o+2]=edge?211:32;rgba[o+3]=edge?255:Math.round(173*(1-a/255));
  }
  const prefix=out+base+'_'+w+'x'+h;
  await sharp(visible,{raw:{width:w,height:h,channels:1}}).toColourspace('b-w').png().toFile(prefix+'_visible.png');
  await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png().toFile(prefix+'_overlay.png');
  for(const kind of ['overlay','visible'])copyFileSync(prefix+'_'+kind+'.png','public/assets/guides/'+base+'_'+w+'x'+h+'_'+kind+'.png');
  report[id]={width:w,height:h,fraction:sum/(w*h),bounds:[l,t,r,b]};
  console.log(id,report[id])
 }
 assert.deepEqual(errors,[]);
 writeFileSync('checks/masks.json',JSON.stringify(report,null,2))
}finally{await browser.close()}
