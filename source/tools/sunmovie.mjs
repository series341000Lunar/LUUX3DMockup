// Optional proof video. Capture the viewer's world at deterministic solar times,
// so a busy desktop does not affect the rate at which time passes in the clip.
import {chromium} from 'playwright-core';
import {spawn} from 'node:child_process';
import {existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {once} from 'node:events';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {clockAt,hhmm} from '../src/solar.js';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({headless:true,executablePath:exe,args:['--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--enable-gpu','--use-angle=d3d11']});
const page=await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
mkdirSync('previews',{recursive:true});
const fps=24,frames=360;
const ff=spawn(process.env.FFMPEG||'ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-an','-c:v','libx264','-pix_fmt','yuv420p','-preset','medium','-crf','16','-movflags','+faststart','-metadata','title=Seoul, 15 July 2026 | Day to night','previews/Seoul_July15.mp4'],{stdio:['pipe','ignore','pipe'],windowsHide:true});
const close=once(ff,'close');
ff.stderr.on('data',line=>console.error(line.toString()));
const failures=[];
page.on('pageerror',e=>failures.push(e.message));
page.on('console',e=>{if(e.type()==='error')failures.push(e.text().slice(0,320))});
try{
 await page.goto(pathToFileURL(resolve('Cheonggye_200m.html')).href+'?embed=1&water=0',{timeout:80000});
 await page.waitForFunction(()=>window.seoul200!==undefined,null,{timeout:90000});
 await page.evaluate(async()=>{await document.fonts.load('700 23px Seoul');const c=document.createElement('canvas');c.width=1920;c.height=1080;window.proofImage=c});
 for(let i=0;i<frames;i++){
  const progress=Math.min(1,Math.max(0,(i-9)/(frames-21)));
  const time=clockAt(progress);
  const jpeg=await page.evaluate(async({time,label,progress})=>{
   const v=window.seoul200;
   v.setTime(time);
   const png=await v.png(1920);
   const image=await createImageBitmap(png);
   const c=window.proofImage,ctx=c.getContext('2d',{alpha:false});
   ctx.drawImage(image,0,0);image.close();
   ctx.save();ctx.translate(42,933);
   ctx.fillStyle='rgba(7,17,33,.80)';ctx.beginPath();ctx.roundRect(0,0,318,92,14);ctx.fill();
   ctx.fillStyle='#ffffff';ctx.font='700 33px Seoul';ctx.fillText(label,18,47);
   ctx.font='600 13px Seoul';ctx.fillStyle='#c5d7f4';ctx.fillText('KST',117,45);
   ctx.font='600 14px Seoul';ctx.fillStyle='#f7faff';ctx.fillText('서울  ·  2026.07.15',174,30);
   ctx.font='500 12px Seoul';ctx.fillStyle='#c7d3e6';ctx.fillText('태양 고도  '+v.solar.altitude.toFixed(1)+'°',174,52);
   ctx.fillStyle='#526079';ctx.fillRect(18,70,281,3);
   const g=ctx.createLinearGradient(18,0,299,0);g.addColorStop(0,'#a9e1ff');g.addColorStop(.56,'#ffc678');g.addColorStop(1,'#8390fa');
   ctx.fillStyle=g;ctx.fillRect(18,70,progress*281,3);
   ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(18+progress*281,71.5,4,0,Math.PI*2);ctx.fill();
   ctx.restore();
   return c.toDataURL('image/jpeg',.973).split(',')[1]
  },{time,label:hhmm(time),progress});
  const frame=Buffer.from(jpeg,'base64');
  if(i%60===0||i===frames-1){console.log(i,hhmm(time),frame.length);writeFileSync('checks/sun-'+i+'.jpg',frame)}
  if(!ff.stdin.write(frame))await once(ff.stdin,'drain');
 }
 if(failures.length)throw Error(failures.join(';'));
}finally{ff.stdin.end();await browser.close()}
const [status]=await close;
if(status!==0)throw Error('Encoding failed '+status);
console.log('Encoded',frames,'frames at',fps,'fps');
