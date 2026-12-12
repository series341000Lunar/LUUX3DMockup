/** Render presentation plates from the finished offline viewer. */
import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-gpu','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1728,height:1080},deviceScaleFactor:1,acceptDownloads:true});
const path='previews/';
const failed=[];
p.on('pageerror',e=>failed.push(e.message));
p.on('console',m=>{if(m.type()==='error')failed.push(m.text().slice(0,400))});
mkdirSync(path,{recursive:true});
try{
 await p.goto(pathToFileURL(resolve('Cheonggye_200m.html')).href+'?water=0&ui=0',{waitUntil:'domcontentloaded',timeout:60000});
 await p.waitForFunction(()=>window.seoul200!==undefined,null,{timeout:90000});
 await p.waitForTimeout(820);
 const series=[
  ['01_Front','front'],['02_Ilmin','museum'],['03_Donga','tower'],
  ['04_UpperFacade','detail'],['05_IlminEntry','gallery'],['06_Plaza','plaza'],
  ['07_Cheonggyecheon','creek'],['08_Mojeongyo','bridge'],['09_Overview','city'],
  ['10_Radius','map','map'],['11_North','north'],['12_Roof','roof'],
  ['13_Evening','front','night'],['14_MuseumNight','museum','night'],['15_Landmarks','north','solo'],['16_Structure','front','white']
 ];
 for(const [name,id,mode='normal']of series){
  await p.evaluate(({id,mode})=>{
   const v=window.seoul200,other=['City','Traffic','Streets','Planting','Ground','Stream'];
   if(mode==='solo')v.show(other,false);
   if(mode==='white'){v.boards(false);v.white(true)}
   if(v.settings.night!==(mode==='night'))v.setNight(mode==='night');
   if(v.settings.outline!==(mode==='map'))v.radius(mode==='map');
   v.view(id,false)
  },{id,mode});
  await p.waitForTimeout(604);
  const dl=p.waitForEvent('download',{timeout:60000});
  await p.evaluate(async()=>{
   const blob=await window.seoul200.png(3840);
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download='capture.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  const result=await dl,temp=await result.path();
  const crop=sharp(temp);
  await crop.jpeg({quality:95,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(path+name+'.jpg');
  if(['01_Front','02_Ilmin','09_Overview','13_Evening','16_Structure'].includes(name)){
   await sharp(temp).resize(1400).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile(path+name+'_web.jpg');
  }
  console.log(name,'ok');await result.delete();
 }
 if(failed.length)throw Error(failed.join('\n'));
}finally{await browser.close()}
