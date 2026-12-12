// End-to-end shortcuts from the user's viewport / media workflow.
import {chromium} from 'playwright-core';
import {existsSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const b=await chromium.launch({headless:true,executablePath:exe,args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1440,height:920},acceptDownloads:true});
const log={errors:[],network:[],views:[]};
p.on('console',m=>{if(m.type()==='error')log.errors.push(m.text().slice(0,420))});
p.on('pageerror',e=>log.errors.push(e.message));
p.on('request',r=>{if(/^https?:/.test(r.url()))log.network.push(r.url().slice(0,92))});
const click=q=>p.locator(q).first().click({timeout:12500});
const run=f=>p.evaluate(f);
const pick=async id=>{
 await click('[data-tab=rigs]');await click('[data-view='+id+']');
 await p.waitForTimeout(1110);
 assert.equal(await run(()=>seoul200.current),id);log.views.push(id)
};
try{
 await p.goto(pathToFileURL(resolve('Cheonggye_200m.html')).href+'?view=mockNight&eye=raw&simple=1&reflect=0&water=0',{timeout:60000});
 await p.waitForFunction(()=>window.seoul200!==undefined,null,{timeout:90000});await p.waitForTimeout(911);
 const first=await run(()=>{const a=seoul200,s=a.settings;return [a.current,s.time,s.eyeLevel,s.contextWhite,s.lowTrees,s.reflections,a.camera.position.y,a.activeRig.eye[1]]});
 assert.deepEqual(first.slice(0,6),['mockNight',20.55,false,true,true,false]);assert.ok(Math.abs(first[6]-first[7])<.001);
 log.raw=first;
 await click('[data-tab=rigs]');await click('#eyeLevel');await click('#rigs [data-dismiss]');
 await p.waitForTimeout(415);assert.ok(await run(()=>Math.abs(seoul200.camera.position.y-1.78)<.0001));
 await click('[data-tab=layers]');await click('#lowTrees');
 assert.deepEqual(await run(()=>[seoul200.settings.contextWhite,seoul200.groups.Planting.visible,seoul200.context.low.visible]),[true,true,false]);
 await click('#showall');await click('#layers [data-dismiss]');await p.waitForTimeout(1200);
 await click('[data-day=day]');
 await pick('front75f');
 await click('[data-tab=media]');await click('#guide');await click('#media [data-dismiss]');
 assert.deepEqual(await run(()=>[seoul200.current,seoul200.mapping.mode,seoul200.mapping.test]),['front75f','front75f',true]);
 await pick('back75f');
 assert.deepEqual(await run(()=>[seoul200.mapping.mode,seoul200.mapping.test]),['back75f',true]);
 await click('[data-tab=media]');await click('#guide');await click('#media [data-dismiss]');
 assert.deepEqual(await run(()=>[seoul200.mapping.mode,seoul200.mapping.test]),['flat',false]);
 await pick('supports');
 assert.ok(await run(()=>seoul200.groups.Donga.getObjectByName('D11_LUUX_Bracing').visible&&!seoul200.groups.Donga.getObjectByName('D11_LUUX_Cabinets').visible));
 await pick('squarePlan');
 assert.equal(await run(()=>seoul200.settings.panel),true);
 await pick('hotelPlan');
 await click('#minimize');
 assert.equal(await p.locator('#hour').isVisible(),false);await click('#minimize');
 await p.locator('#duration').selectOption('10');await click('#restart');await p.waitForTimeout(430);
 await p.locator('#duration').selectOption('5');await p.waitForTimeout(430);
 assert.ok(await run(()=>seoul200.settings.running&&seoul200.settings.seconds===5));
 await click('#playSun');const held=await run(()=>seoul200.settings.time);
 await p.waitForTimeout(550);assert.equal(await run(()=>seoul200.settings.time),held);
 await click('#playSun');await p.waitForTimeout(590);
 assert.ok((await run(()=>seoul200.settings.time))>held);
 const slider=await p.locator('#hour').boundingBox();
 await p.mouse.click(slider.x+slider.width*.658,slider.y+3);
 assert.ok(await run(()=>!seoul200.settings.running&&Math.abs(seoul200.settings.time-16.84)<.49));
 log.manual=await run(()=>seoul200.settings.time);
 assert.deepEqual(log.network,[]);assert.deepEqual(log.errors,[]);
 log.success=true;console.log('PASS',log)
}catch(e){console.log(e);log.fail=e.message;log.success=false;process.exitCode=1;await p.screenshot({path:'checks/failed-workflow.png'})}
finally{writeFileSync('checks/test-workflow.json',JSON.stringify(log,null,2));await b.close()}
