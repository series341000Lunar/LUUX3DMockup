import {chromium} from 'playwright-core';
import {existsSync,writeFileSync} from 'node:fs';
import {preview} from 'vite';
import {strict as assert} from 'node:assert';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const server=await preview({configFile:false,preview:{port:5214,host:'127.0.0.1',strictPort:false}});
const b=await chromium.launch({headless:true,executablePath:exe,args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1536,height:960}});
const errors=[];
p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,360))});
p.on('pageerror',m=>errors.push(m.message));
const result={errors};
try{
 await p.goto(server.resolvedUrls.local[0]+'example.html');
 await p.waitForFunction(()=>window.exampleViewer!==undefined,null,{timeout:90000});
 await p.locator('[data-view=city]').click();await p.waitForTimeout(1370);
 await p.screenshot({path:'checks/module.png'});
 await p.locator('#night').click();await p.waitForTimeout(890);
 await p.locator('[data-view=museum]').click();await p.waitForTimeout(1350);
 await p.screenshot({path:'checks/moduleNight.png'});
 const state=await p.evaluate(()=>[window.exampleViewer.current,window.exampleViewer.settings.night,window.exampleViewer.count]);
 assert.equal(state[0],'museum');assert.equal(state[1],true);
 result.embedded=state;
 const subset=await p.evaluate(async()=>{
  const {loadDistrict,ORIGIN}=await import('./seoul200.js');
  window.exampleViewer.dispose();
  const result=await loadDistrict({layers:['Donga','Ilmin']});
  return {count:document.querySelectorAll('#city canvas').length,layers:Object.keys(result.groups),boards:Object.keys(result.screens),origin:ORIGIN};
 });
 result.subset=subset;
 assert.equal(subset.count,0);assert.equal(subset.layers.length,2);assert.equal(subset.boards.length,2);
 assert.equal(errors.length,0);
 result.success=true;console.log('PASS',result)
}catch(e){
 console.log('FAIL',e.message,errors);
 await p.screenshot({path:'checks/moduleError.png'});process.exitCode=1;
}finally{
 writeFileSync('checks/test-module.json',JSON.stringify(result,null,2));
 await b.close();await server.close()
}
