import {chromium} from 'playwright-core';
import {resolve,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {existsSync,readFileSync,writeFileSync,createReadStream,statSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import http from 'node:http';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({executablePath:exe,headless:true,args:[
 '--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
 ...(process.env.SOFTWARE?['--use-angle=swiftshader']:['--use-angle=d3d11','--enable-gpu'])
]});
const mode=process.argv[2]||'web',offline=mode.startsWith('offline'),full=mode.includes('full'),mobile=mode.includes('mobile'),embed=mode.includes('embed');
const base='/seoul/site/',dir=resolve('dist');
const httpTypes={js:'text/javascript',css:'text/css',html:'text/html',woff2:'font/woff2',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg+xml',txt:'text/plain',gz:'application/octet-stream',json:'application/json'};
const requests=[],consoleErrors=[],failures=[],state={mode};
const server=http.createServer((req,res)=>{
 if(!req.url.startsWith(base)){res.writeHead(404);res.end();return}
 const slug=req.url.split('?')[0].slice(base.length)||'index.html';
 const file=resolve(dir,slug);
 if(!file.startsWith(dir+sep)||!existsSync(file)||!statSync(file).isFile()){res.writeHead(404);res.end();return}
 const attrs={'Content-Type':httpTypes[slug.split('.').at(-1)]||'application/octet-stream','Content-Length':statSync(file).size};
 if(mode.includes('gzip')&&slug.endsWith('.gz'))attrs['Content-Encoding']='gzip';
 res.writeHead(200,attrs);
 createReadStream(file).pipe(res);
});
if(!offline)await new Promise(done=>server.listen(0,'127.0.0.1',done));
const url=(offline?pathToFileURL(resolve('Cheonggye_200m.html')).href:'http://127.0.0.1:'+server.address().port+base)+(embed?'?embed=1&view=museum&night=1':'');
const w=mobile?390:1600,h=mobile?844:960;
const p=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:mobile?2:1,acceptDownloads:true,hasTouch:mobile,isMobile:mobile});
p.setDefaultTimeout(15000);
p.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text().slice(0,1600));if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,530))});
p.on('pageerror',e=>{console.log(e.message);consoleErrors.push(e.message)});
p.on('request',req=>{if(!req.url().startsWith('data:'))requests.push(req.url().slice(0,130))});
p.on('requestfailed',req=>failures.push(req.url().slice(0,130)));
const shot=async name=>p.screenshot({path:'checks/'+mode+'-'+name+'.png',timeout:80000});
const evaluate=fn=>p.evaluate(fn);
const wait=ms=>p.waitForTimeout(ms);
const click=s=>p.locator(s).first().click({timeout:18000});
try{
 const start=Date.now();
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:50000});
 await p.waitForFunction(()=>window.seoul200||document.getElementById('error').hidden===false,null,{timeout:120000});
 state.loadMs=Date.now()-start;
 const error=await evaluate(()=>document.querySelector('#error-message').textContent);
 assert.equal(error,'');
 await p.waitForFunction(()=>document.getElementById('load').hidden,null,{timeout:10000});
 // In embedded mode all Seoul text can be hidden before the first paint.
 // fonts.ready only waits on faces already used, so also check on-demand use.
 state.fontProbe=await evaluate(async()=>{
  await document.fonts.ready;
  const spec='14px Seoul',label='청계천로 1 · 일민미술관';
  const before=[...document.fonts].map(f=>[f.family,f.status]);
  const used=await document.fonts.load(spec,label);
  await document.fonts.ready;
  return {before,loaded:used.map(f=>[f.family,f.status]),check:document.fonts.check(spec,label)}
 });
 assert.ok(state.fontProbe.check&&state.fontProbe.loaded.some(([family,status])=>family==='Seoul'&&status==='loaded'));
 state.scene=await evaluate(()=>{
   const v=window.seoul200,gl=v.renderer.getContext();
   return {layers:Object.keys(v.groups),displayCount:v.count,views:document.querySelectorAll('[data-view]').length,screenIds:Object.keys(v.screens),thumbs:[...document.images].map(x=>x.naturalWidth),gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),font:document.fonts.check('14px Seoul'),ui:getComputedStyle(document.querySelector('#interface')).display,view:v.current,night:v.settings.night}
 });
 console.log(JSON.stringify(state));
 assert.equal(state.scene.layers.length,9);assert.equal(state.scene.views,25);
 assert.equal(state.scene.displayCount,JSON.parse(readFileSync('checks/summary.json')).placedTriangles);
 assert.equal(state.scene.screenIds.length,2);
 assert.ok(state.scene.thumbs.every(n=>n>0));assert.ok(state.scene.font);
 if(embed){assert.equal(state.scene.ui,'none');assert.equal(state.scene.view,'museum');assert.ok(state.scene.night)}
 await shot('start');
 if(!embed&&!mode.includes('video')){
  await click('[data-tab="layers"]');await wait(340);await shot('layers');
  await click('#isolate');await wait(1390);
  assert.equal(await evaluate(()=>window.seoul200.groups.Planting.visible),false);
  assert.equal(await evaluate(()=>window.seoul200.groups.Donga.visible),true);
  assert.deepEqual(await evaluate(()=>Object.entries(window.seoul200.groups).filter(([k,v])=>v.visible).map(([k])=>k).sort()),['Donga','Ilmin']);
  await click('#boards');await click('#white');await wait(550);await click('#layers [data-dismiss]');
  await shot('white');
  assert.ok(await evaluate(()=>Object.values(window.seoul200.screens).every(({mesh})=>{for(let m=mesh;m;m=m.parent)if(!m.visible)return true;return false})));
  await click('[data-tab="layers"]');
  await click('#showall');await wait(600);await click('#ring');await wait(1270);
  assert.equal(await evaluate(()=>window.seoul200.current),'city');
  await click('#layers [data-dismiss]');await shot('radius');
  await click('[data-view="museum"]');await wait(1250);
  assert.equal(await evaluate(()=>window.seoul200.settings.outline),false);
  await shot('museum');
  await click('[data-day="night"]');await wait(1060);
  await shot('night');
  await click('[data-tab="media"]');await wait(340);await shot('media');
  await p.locator('#clip-Ilmin input').setInputFiles('data/ilmin.jpg');
  await p.waitForFunction(()=>document.querySelector('#clip-Ilmin .file-id').textContent.includes('ilmin.jpg'));
  assert.equal(await evaluate(()=>window.seoul200.screens.Ilmin.material.map.image.naturalWidth),1860);
  await click('#clip-Ilmin .restore');
  assert.ok(await evaluate(()=>window.seoul200.screens.Ilmin.original===window.seoul200.screens.Ilmin.material.map));
  await click('#media [data-dismiss]');
  await click('#moreViews');await wait(340);await shot('more');
  await click('[data-view="gallery"]');await wait(1390);await shot('gallery');
  await click('[data-day="day"]');await wait(751);
  await click('[data-tab="about"]');await wait(340);await shot('about');
  await click('#about [data-dismiss]');
  await click('#hideUI');assert.equal(await p.locator('#interface').isVisible(),false);
  await click('#showUI');await click('[data-view="front"]');await wait(1480);
  await shot('main');
  state.interaction='passed';
 }
 if(full){
  const before=await evaluate(()=>window.seoul200.camera.position.toArray());
  await p.mouse.move(587,481);await p.mouse.down();await p.mouse.move(666,594,{steps:6});await p.mouse.up();await wait(730);
  assert.notDeepEqual(await evaluate(()=>window.seoul200.camera.position.toArray()),before);
  const d0=await evaluate(()=>window.seoul200.controls.getDistance());
  await click('#zoomin');await wait(650);
  assert.ok(await evaluate(()=>window.seoul200.controls.getDistance())<d0);
  await click('#home');await wait(1261);
  await p.mouse.dblclick(773,436);await wait(921);
  assert.ok(await evaluate(()=>window.seoul200.moved));
  await click('#home');await wait(1252);
  await click('#north');await wait(946);
  assert.ok(await evaluate(()=>Math.abs(window.seoul200.camera.position.x-window.seoul200.controls.target.x)<.024));
  for(const key of ['front','tower','museum','plaza','creek','bridge','city','detail','gallery','roof','north','map']){
   await p.evaluate(id=>window.seoul200.view(id,false),key);await wait(315);
   const k=await evaluate(()=>window.seoul200.current);assert.equal(k,key);
   await shot('scene-'+k)
  }
  await click('#fullscreen');await wait(650);assert.ok(await evaluate(()=>!!document.fullscreenElement));
  await click('#fullscreen');await wait(385);assert.ok(await evaluate(()=>!document.fullscreenElement));
  await p.keyboard.press('1');await wait(1213);
  const download=p.waitForEvent('download',{timeout:60000});
  await click('#save');const dl=await download;
  await dl.saveAs('checks/'+mode+'-export.png');
  const b=readFileSync('checks/'+mode+'-export.png');
  assert.equal(b.readUInt32BE(16),3840);
  state.export=[b.readUInt32BE(16),b.readUInt32BE(20)];
 }
 if(full||mode.includes('video')){
  await click('[data-tab="media"]');
  await evaluate(()=>{window.__messages=[];new MutationObserver(()=>window.__messages.push(document.querySelector('#toast').textContent)).observe(document.querySelector('#toast'),{childList:true})});
  state.video={};
  for(const [screen,format] of [['Donga','mp4'],['Ilmin','webm']]){
   const id='#clip-'+screen;
   await p.locator(id+' input').setInputFiles('checks/panel-test.'+format);
   await p.waitForFunction(id=>document.querySelector(id+' .file-id').textContent.includes('panel-test.')||!document.querySelector(id+' .fileAction').disabled,id,{timeout:30000});
   const videoStatus=await p.evaluate(id=>[document.querySelector(id+' .file-id').textContent,window.__messages],id);
   console.log(screen,format,videoStatus);
   assert.ok(videoStatus[0].includes('panel-test.'+format));
   await wait(1270);
   await click(id+' .play');
   const status=()=>p.evaluate(screen=>{const v=window.seoul200.screens[screen].material.map.image;return {width:v.videoWidth,height:v.videoHeight,time:v.currentTime,paused:v.paused}},screen);
   const paused=await status();assert.ok(paused.paused);
   await shot(screen+'-'+format);
   await click(id+' .play');await wait(522);
   const started=await status();assert.equal(started.paused,false);assert.notEqual(paused.time,started.time);
   await click(id+' .restore');assert.ok(await p.evaluate(k=>window.seoul200.screens[k].material.map===window.seoul200.screens[k].original,screen));
   state.video[format]={paused,started,restored:true}
  }
 }
 state.outsideRequests=requests.filter(s=>/^https?:/.test(s)&&!s.startsWith('http://127.0.0.1:'));
 assert.equal(state.outsideRequests.length,0);
 if(!offline)assert.ok(requests.some(url=>url.endsWith('/assets/site.woff2')),'Missing local web font request');
 state.consoleErrors=consoleErrors;state.requestFailures=failures;
 assert.equal(consoleErrors.length,0);assert.equal(failures.length,0);
 state.success=true;console.log('PASS',JSON.stringify(state))
}catch(e){
 state.success=false;state.reason=e.message;state.consoleErrors=consoleErrors;state.failures=failures;
 console.error('TEST FAILED',e.message);
 await shot('error').catch(()=>{});process.exitCode=1;
}finally{
 writeFileSync('checks/test-'+mode+'.json',JSON.stringify(state,null,2));
 await browser.close();if(server.listening)server.close();
}
