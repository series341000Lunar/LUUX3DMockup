import {chromium} from 'playwright-core';
import {existsSync} from 'node:fs';
import {createServer} from 'vite';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const browser=await chromium.launch({executablePath:exe,headless:true,args:[
 '--disable-background-timer-throttling','--enable-webgl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-dev-shm-usage',
 ...(process.env.SOFTWARE?['--use-angle=swiftshader']:['--use-angle=d3d11','--enable-gpu'])
]});
const [query='layers=Donga',views='front,street,high',w=1344,h=980,port=5193]=process.argv.slice(2);
const server=await createServer({server:{host:'127.0.0.1',port:+port,strictPort:false,hmr:false},logLevel:'error'});
await server.listen();
const shots={
 front:[[-80,22,120],[8,49,-4],45], 
 street:[[-77,7,94],[5,45,-5],50],
 high:[[-102,138,94],[10,47,-10],43],
 rear:[[-60,38,-131],[8,55,-5],48],
 crown:[[-24,94,79],[7,92,-4],26],
 atrium:[[-31,6.2,19],[-6.5,9.4,-5.3],42],
 entry:[[24,2,21],[22,5,1],48],
 ilmin:[[-87,16,-79],[-18,15,-37],36],
 museum:[[-73,10,-40],[-18,15,-39],46],
 annex:[[-55,9,14],[-17,12,-29],45],
 bay:[[-44,6,-45],[-26.5,8,-44],43],
 bird:[[-86,121,110],[0,30,-12],59],
 air:[[-235,318,283],[0,0,-3],55],
 water:[[113,2,37],[60,.3,35],49],
 spring:[[-29,3.5,21],[2,7,29],48],
 bridge:[[97,-1,38],[132,0,38],39]
};
const p=await browser.newPage({viewport:{width:+w,height:+h},deviceScaleFactor:1});
let errors=[];
p.on('console',m=>{if(m.type()==='error'){errors.push(m.text())}console.log(m.type(),m.text().slice(0,1024))});
p.on('pageerror',m=>{console.log('ERROR',m);errors.push(m.message)});
p.on('requestfailed',m=>console.log('requestfailed',m.url()));
try{
 await p.goto(server.resolvedUrls.local[0]+'inspect.html?'+query,{waitUntil:'domcontentloaded',timeout:40000});
 await p.waitForFunction(()=>window.ready===true,null,{timeout:120000});
 let list=views.startsWith('{')?JSON.parse(views):Object.fromEntries(views.split(',').map(n=>[n,shots[n]]));
 for(const [key,shot] of Object.entries(list)){
  const begin=Date.now();
  if(key.includes('_test_'))await p.evaluate(mode=>window.probe(mode),key.split('_test_')[1]);
  console.log(key,await p.evaluate(shot=>window.look(...shot),shot));
  await p.screenshot({path:'checks/'+key+'.png',timeout:90000});
  console.log(Date.now()-begin+'ms');
 }
}finally{await browser.close();await server.close()}
if(errors.length)process.exitCode=1;
