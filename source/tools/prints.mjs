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
  ['13_Evening','front','normal',19+40/60],['14_Night','front','normal',21.5],
  ['15_BackNight','mockNight','normal',20.55],['16_Simple','front','simple'],['17_ReflectionOff','front','flat'],
  ['18_Gwanghwamun','square'],['19_Crossing','backWalk'],['20_Koreana','hotel'],['21_DropOff','forecourt'],
  ['22_Structure','supports'],['23_Front75F','front75f','guide'],['24_Back','back75f','guide'],
  ['25_SweetSpot','mockSweet'],['26_BackPhoto','mockBack'],['27_FrontPhoto','mockFront'],
  ['28_MuseumNight','museum','normal',20.42],['29_HotelNight','hotel','normal',20.62],
  ['30_PromenadeNight','square','normal',20.67],['31_CreekNight','creek','normal',20.75],
  ['32_CityNight','city','normal',20.66],['33_SimpleFlat','front','simpleFlat'],
  ['34_Landmarks','north','solo'],['35_WhiteStudy','front','white'],
  ['36_GwanghwamunPlan','squarePlan'],['37_KoreanaPlan','hotelPlan']
 ];
 const filter=process.argv.slice(2);
 for(const [name,id,mode='normal',hour=14.5]of series){
  if(filter.length&&!filter.some(p=>name.startsWith(p)))continue;
  await p.evaluate(({id,mode,hour})=>{
   const v=window.seoul200,other=['City','Traffic','Streets','Planting','Ground','Stream','People'];
   const solo=['solo','white'].includes(mode),simple=mode.startsWith('simple');
   const refl=!['flat','simpleFlat'].includes(mode);
   if(v.settings.visible.City===solo)v.show(other,!solo);
   if(v.settings.white!==(mode==='white')){v.boards(mode!=='white');v.white(mode==='white')}
   if(v.settings.outline!==(mode==='map'))v.radius(mode==='map');
   if(v.settings.contextWhite!==simple)v.monochrome(simple);
   if(v.settings.reflections!==refl)v.reflections(refl);
   if(mode==='guide'){v.format(id);v.guide(true)}
   else if(v.settings.guide){v.guide(false);v.format('flat')}
   v.view(id,false);v.setTime(hour)
  },{id,mode,hour});
  await p.waitForTimeout(865);
  const dl=p.waitForEvent('download',{timeout:60000});
  await p.evaluate(async()=>{
   const blob=await window.seoul200.png(3840);
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download='capture.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
  });
  const result=await dl,temp=await result.path();
  const crop=sharp(temp);
  await crop.jpeg({quality:95,chromaSubsampling:'4:4:4',mozjpeg:true}).toFile(path+name+'.jpg');
  await sharp(temp).resize({width:1440,height:1510,fit:'inside'}).jpeg({quality:93,chromaSubsampling:'4:4:4'}).toFile(path+name+'_web.jpg');
  console.log(name,'ok');await result.delete();
 }
 if(failed.length)throw Error(failed.join('\n'));
}finally{await browser.close()}
