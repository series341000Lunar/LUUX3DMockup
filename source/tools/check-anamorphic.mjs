import {chromium} from 'playwright-core';
import {readFileSync,writeFileSync,existsSync,mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {strict as assert} from 'node:assert';
import sharp from 'sharp';
import {preview} from 'vite';
const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/google-chrome','/usr/bin/chromium'].find(existsSync);
const server=process.argv[2]==='offline'?null:await preview({configFile:false,preview:{port:5237,host:'127.0.0.1',strictPort:false}});
const b=await chromium.launch({headless:true,executablePath:exe,args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
const page=await b.newPage({viewport:{width:1600,height:960},acceptDownloads:true});
const folder='checks/uv-'+(server?'web':'offline')+'/';
mkdirSync(folder,{recursive:true});
const result={errors:[]};
page.on('pageerror',e=>result.errors.push(e.message));page.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,270))});
try{
 await page.goto(server?server.resolvedUrls.local[0]:pathToFileURL(resolve('Cheonggye_200m.html')).href,{timeout:70000,waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.seoul200!==undefined,null,{timeout:90000});
 await page.waitForTimeout(801);await page.click('[data-tab=media]');
 result.guides=[];
 const matte=page.locator('#matteLinks a');
 assert.equal(await matte.count(),4);
 for(let i=0;i<4;i++){
  const take=page.waitForEvent('download',{timeout:45000});await matte.nth(i).click();
  const link=await take,name=link.suggestedFilename();
  assert.deepEqual(readFileSync(await link.path()),readFileSync('public/assets/guides/'+name));
  result.guides.push(name);await link.delete()
 }
 for(const [key,w]of [['front75f',3000],['back75f',2100]]){
  const h=3840;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'"><defs><pattern id="grid" width="128" height="128" patternUnits="userSpaceOnUse"><path d="M0 0H128V128H0Z" stroke="#fff" stroke-width="4" fill="none"/></pattern></defs><rect width="100%" height="100%" fill="#0845ba"/><rect width="'+w+'" height="1250" fill="#e34a29"/><rect y="2510" width="'+w+'" height="1330" fill="#19b88a"/><rect width="100%" height="100%" fill="url(#grid)"/><circle cx="'+(w/2)+'" cy="1920" r="220" fill="#ffff00"/></svg>';
  await sharp(Buffer.from(svg)).png().toFile(folder+key+'-input.png');
  await page.selectOption('#mapping','auto');
  await page.locator('#clip-Donga input').setInputFiles(folder+key+'-input.png');
  await page.waitForFunction(k=>window.seoul200.current===k&&!window.seoul200.settings.guide,key,{timeout:15000});
  const check=await page.evaluate(key=>{
   const s=seoul200,v=s.screens.Donga,attr=v.mesh.geometry.getAttribute('uv');
   return {mode:s.settings.format,uvMatches:attr===s.mapping.uvSet[key],count:attr.count,width:v.material.map.image.naturalWidth,height:v.material.map.image.naturalHeight}
  },key);
  assert.deepEqual(check,{mode:key,uvMatches:true,count:27020,width:w,height:h});
  const d=page.waitForEvent('download',{timeout:50000});
  await page.click('#save');
  const dl=await d;
  await dl.saveAs(folder+key+'-output.png');
  const img=sharp(folder+key+'-output.png');
  const meta=await img.metadata();
  assert.equal(meta.width,w);assert.equal(meta.height,h);
  const data=await img.removeAlpha().raw().toBuffer();
  // Sample inside the illuminated area, away from the bottom-left museum
  // silhouette. The red / yellow / green order also tests vertical polarity.
  const sample=(u,v)=>{
   const x=Math.floor(u*w),y=Math.floor(v*h),sum=[0,0,0];
   for(let j=y;j<y+30;j++)for(let i=x;i<x+30;i++)for(let c=0;c<3;c++)sum[c]+=data[(j*w+i)*3+c]/900;
   return sum.map(Math.round)
  };
  check.colors=[sample(.531,.235),sample(.5,.5),sample(.551,.772)];
  const [red,yellow,green]=check.colors;
  assert.ok(red[0]>red[2]*1.5&&yellow[0]>210&&yellow[1]>210&&yellow[2]<55&&green[1]>green[0]*1.6);
  // Check unlit UV unwrap, repeat via the regular 4728 x 5760 input, and
  // compare a central crop of the chart at the original native camera.
  const saved=page.waitForEvent('download',{timeout:60000});
  await page.click('#unfold');
  const unfolded=await saved,masterFile=folder+key+'-master.png';
  await unfolded.saveAs(masterFile);
  const master=await sharp(masterFile).metadata();
  assert.deepEqual([master.width,master.height],[4728,5760]);
  const raw=await sharp(masterFile).ensureAlpha().raw().toBuffer();
  check.alphaHoles=0;
  for(let i=3;i<raw.length;i+=4)if(raw[i]!==255)check.alphaHoles++;
  assert.ok(check.alphaHoles<100,'Baked UV gaps '+check.alphaHoles);
  const swatch=await page.evaluate(()=>{
   const u=seoul200.mapping.uvSet,source=u[seoul200.settings.format],a=[];
   for(const [x,y]of [[.522,.22],[.503,.5],[.554,.777]]){
    let best=1,at=null;
    for(let i=0;i<u.flat.count;i++){
     const s=source.getX(i),t=source.getY(i);
     const d=(s-x)**2+(t-y)**2;
     if(d<best){best=d;at=[u.flat.getX(i),u.flat.getY(i),s,t]}
    }
    a.push(at)
   }
   return a
  });
  let error=0,count=0;
  const test=await sharp(folder+key+'-input.png').removeAlpha().raw().toBuffer();
  for(const [x,y,s,t]of swatch){
   const from=(Math.min(h-1,Math.floor(t*h))*w+Math.min(w-1,Math.floor(s*w)))*3;
   const to=(Math.min(5759,Math.floor(y*5760))*4728+Math.min(4727,Math.floor(x*4728)))*4;
   for(let c=0;c<3;c++){error+=Math.abs(raw[to+c]-test[from+c]);count++}
  }
  check.mappedMAE=error/count;
  assert.ok(check.mappedMAE<12,'Unwrap error '+check.mappedMAE);
  await page.locator('#clip-Donga input').setInputFiles(masterFile);
  await page.waitForFunction(()=>seoul200.settings.format==='flat'&&seoul200.screens.Donga.material.map.image?.naturalWidth===4728,null,{timeout:30000});
  await page.evaluate(k=>seoul200.view(k,false),key);
  await page.waitForTimeout(550);
  const compare=page.waitForEvent('download',{timeout:60000});
  await page.click('#save');
  await (await compare).saveAs(folder+key+'-recheck.png');
  const flatOut=await sharp(folder+key+'-recheck.png').removeAlpha().raw().toBuffer();
  error=0;count=0;
  for(let y=640;y<3136;y+=3)for(let x=Math.floor(.406*w);x<w*.676;x+=3)for(let c=0;c<3;c++){
   const i=(y*w+x)*3+c;
   error+=Math.abs(flatOut[i]-data[i]);count++;
  }
  check.reprojectionMAE=error/count;
  assert.ok(check.reprojectionMAE<12,'Reprojection error '+check.reprojectionMAE);
  await page.selectOption('#mapping',key==='front75f'?'bakerFront':'bakerBack');
  check.baker=await page.evaluate(()=>seoul200.screens.Donga.mesh.geometry.getAttribute('uv')===seoul200.mapping.uvSet[seoul200.settings.format]);
  assert.ok(check.baker);
  await page.click('#clip-Donga .restore');
  assert.ok(await page.evaluate(()=>seoul200.mapping.mode==='flat'&&seoul200.screens.Donga.material.map===seoul200.screens.Donga.original));
  console.log(key,check);result[key]=check;
 }
 assert.equal(result.errors.length,0);result.success=true;
} catch(e){console.log(e.message);result.reason=e.message;result.success=false;process.exitCode=1;await page.screenshot({path:folder+'failure.png'})}
finally{writeFileSync(folder+'report.json',JSON.stringify(result,null,2));await b.close();await server?.close()}
