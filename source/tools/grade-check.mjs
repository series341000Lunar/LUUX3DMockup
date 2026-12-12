import {chromium} from 'playwright-core';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import sharp from 'sharp';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--ignore-gpu-blocklist','--enable-webgl','--enable-gpu','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:960,height:640}});
const folder='checks/grades/';
mkdirSync(folder,{recursive:true});
p.on('pageerror',e=>console.error(e.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,450))});
const log={};
try{
 await p.goto(pathToFileURL(resolve('Cheonggye_200m.html')).href+'?embed=1&water=0',{timeout:60000});
 await p.waitForFunction(()=>window.seoul200!==undefined,null,{timeout:90000});await p.waitForTimeout(780);
 for(const view of ['mockBack','mockSweet','mockFront']){
  log[view]={};
  for(const h of [14.5,18.5,19.67,19.97,20.22,20.45,20.77,21.5]){
   await p.evaluate(([key,h])=>{const v=window.seoul200;v.view(key,false);v.setTime(h)},[view,h]);await p.waitForTimeout(230);
   const img=await p.screenshot({path:folder+view+h.toFixed(2)+'.png',timeout:50000});
   const stats=await sharp(img).resize(640,420,{fit:'cover'}).removeAlpha().raw().toBuffer();
   function sample(x,y){const k=[0,0,0];for(let j=y;j<y+24;j++)for(let i=x;i<x+24;i++)for(let c=0;c<3;c++)k[c]+=stats[(640*j+i)*3+c]/576;return k.map(Math.round)}
   log[view][h]=[[12,10],[134,17],[502,8],[174,214],[262,324]].map(([x,y])=>sample(x,y));
  }
 }
 writeFileSync(folder+'measurements.json',JSON.stringify(log));console.log(JSON.stringify(log.mockBack));console.log(JSON.stringify(log.mockSweet));
}finally{await browser.close()}
