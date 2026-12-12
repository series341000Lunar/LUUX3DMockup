import {chromium} from 'playwright-core';
import {existsSync,writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import {preview} from 'vite';
import {solar,EVENTS} from '../src/solar.js';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const [mode='web',job='rigs']=process.argv.slice(2),offline=mode.startsWith('offline'),mobile=mode.includes('mobile');
const host=offline?null:await preview({configFile:false,preview:{port:5229,host:'127.0.0.1',strictPort:false}});
const b=await chromium.launch({executablePath:exe,headless:true,args:['--enable-webgl','--enable-unsafe-swiftshader','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']});
const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1560,height:960},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
const folder='checks/'+mode+'-'+job+'/';mkdirSync(folder,{recursive:true});
const info={errors:[],outside:[],job,mode},snap=async name=>p.screenshot({path:folder+name+'.png',timeout:90000});
const wait=ms=>p.waitForTimeout(ms),click=async(s)=>{await p.locator(s).first().click({timeout:10000});await wait(195)};
p.on('console',m=>{if(m.type()==='error')info.errors.push(m.text().slice(0,800));if(['error','warning'].includes(m.type()))console.log(m.type(),m.text().slice(0,450))});
p.on('request',r=>{if(/^http/.test(r.url())&&!r.url().startsWith('http://127.0.0.1:'))info.outside.push(r.url().slice(0,128))});
p.on('pageerror',e=>{info.errors.push(e.message);console.error(e.message)});
const run=fn=>p.evaluate(fn);
const view=async id=>{await p.evaluate(id=>seoul200.view(id,false),id);await wait(390)};
const time=async h=>{await p.evaluate(t=>seoul200.setTime(t),h);await wait(385)};
const all=job==='all';
async function frameCheck(id){
 await view(id);
 const values=await run(()=>{
  const v=seoul200,r=v.activeRig,c=v.camera;
  const q=r.quaternion,ratio=r.gate[0]/r.gate[1],gate=document.getElementById('film').getBoundingClientRect();
  const s=v.screens.Donga.mesh,attr=s.geometry.getAttribute('position');
  const uv=v.mapping.uvSet[r.mode];
  const p=c.position.clone(),out=[0,0];
  if(uv)for(let i=0;i<attr.count;i++){
   p.fromBufferAttribute(attr,i).applyMatrix4(s.matrixWorld).project(c);
   const x=.5+p.x*innerWidth/gate.width/2,y=.5-p.y*innerHeight/gate.height/2;
   out[0]=Math.max(out[0],Math.abs(x-uv.getX(i))*r.gate[0]);out[1]=Math.max(out[1],Math.abs(y-uv.getY(i))*r.gate[1]);
  }
  return {dot:Math.abs(q.reduce((sum,a,i)=>sum+c.quaternion.toArray()[i]*a,0)),gate:[gate.width,gate.height],diff:Math.abs(gate.width/ratio-gate.height),maxError:out};
 });
 console.log(id,values);
 assert.ok(values.dot>.999999&&values.diff<2.75);
 if(id==='front75f'||id==='back75f')assert.ok(Math.max(...values.maxError)<7);
 info[id]=values;await snap(id);
}
try{
 const begin=Date.now();
 await p.goto((offline?pathToFileURL(resolve('Cheonggye_200m.html')).href:host.resolvedUrls.local[0])+'?water=0',{timeout:60000,waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.seoul200||!document.getElementById('error').hidden,null,{timeout:90000});
 const err=await run(()=>document.querySelector('#error-message').textContent);
 assert.equal(err,'');await wait(835);
 info.start=await run(()=>({count:seoul200.count,trees:seoul200.context.nTrees,uv:Object.keys(seoul200.screens.Donga.mesh.geometry.attributes),settings:seoul200.settings}));
 console.log('Loaded',Date.now()-begin,info.start.trees,info.start.count,info.start.uv);
 await snap('initial');
 assert.equal(info.start.trees,JSON.parse(readFileSync('data/district.json')).trees.length);
 if(all||job==='rigs'){
  await click('[data-tab="rigs"]');await snap('rigMenu');await click('#rigs [data-dismiss]');
  await run(()=>seoul200.guide(true));
  for(const key of ['front75f','back75f']){
   await p.evaluate(key=>seoul200.format(key),key);await frameCheck(key);
  }
  for(const key of ['bakerFront','bakerBack']){
   await p.evaluate(key=>seoul200.format(key,true),key);await wait(489);await snap(key);
  }
  await run(()=>{seoul200.guide(false);seoul200.format('flat')});
  for(const key of ['mockFront','mockSweet','mockBack','mockNight'])await frameCheck(key);
  await time(14.5);
  for(const id of ['square','backWalk','squarePlan','hotel','forecourt','hotelPlan','supports','front']){await view(id);await snap(id)}
 }
 if(all||job==='clock'){
  await click('[data-day=dusk]');await snap('dusk');
  await click('[data-day=night]');await snap('night');
  await click('[data-day=day]');await snap('day');
  await click('[data-tab=layers]');await snap('layers');
  await click('#simple');await wait(1303);await snap('simplePanel');
  await click('#layers [data-dismiss]');await snap('simple');
  info.simple=await run(()=>({geo:seoul200.groups.City.visible,normalTrees:seoul200.groups.Planting.visible,low:seoul200.context.low.visible,neutral:seoul200.context.plain}));
  assert.ok(info.simple.geo&&info.simple.low&&info.simple.neutral&&!info.simple.normalTrees);
  await click('[data-tab=layers]');await click('#reflections');await click('#layers [data-dismiss]');await wait(673);await snap('simpleFlat');
  assert.ok(await run(()=>seoul200.scene.environment===null));
  await run(()=>seoul200.monochrome(false));await wait(984);await snap('normalFlat');
  await run(()=>seoul200.reflections(true));
  await click('[data-tab=media]');await snap('media');
  await click('#media [data-dismiss]');
  await p.locator('#duration').selectOption('3');
  await click('#restart');await wait(682);
  const t1=await run(()=>seoul200.settings.time);
  await p.locator('#hour').evaluate(e=>{e.value=1098;e.dispatchEvent(new Event('input',{bubbles:true}))});
  await wait(673);info.manual=await run(()=>[seoul200.settings.running,seoul200.settings.time]);
  assert.deepEqual(info.manual,[false,18.3]);
  await click('#restart');await wait(1192);
  info.mid=await run(()=>[seoul200.settings.running,seoul200.settings.time,seoul200.sun.position.toArray()]);
  assert.ok(info.mid[0]&&info.mid[1]>14.5&&info.mid[1]<21.5);
  await p.waitForFunction(()=>!seoul200.settings.running,null,{timeout:5500});
  assert.ok(await run(()=>seoul200.settings.time===21.5));
  await click('#sunRepeat');await click('#restart');await wait(3450);
  assert.ok(await run(()=>seoul200.settings.running&&seoul200.settings.time<21.5));await click('#playSun');
  info.solarChecks=[];
  for(const h of [5.5,EVENTS.noon,14.5,18.5,EVENTS.set,20.17,21.5]){
    await time(h);const xyz=await run(()=>seoul200.sun.position.clone().normalize().toArray());
    const target=solar(h);
    assert.ok(xyz.every((v,i)=>Math.abs(v-target.direction[i])<1e-6));
    info.solarChecks.push([h,target.altitude,target.azimuth])
  }
 }
 assert.deepEqual(info.outside,[]);assert.equal(info.errors.length,0);info.success=true;console.log('PASS',mode,job)
}catch(e){
 console.error('FAIL',e.message,e.stack);info.success=false;info.reason=e.message;await snap('failure').catch(()=>{});process.exitCode=1;
}finally{
 writeFileSync(folder+'report.json',JSON.stringify(info,null,2));
 await b.close();if(host)await host.close()
}
