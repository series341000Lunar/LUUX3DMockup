// Capture the actual matrices during Studio rendering, including eyelids.
// Run from repository root with a stage built by tools/build-dots.mjs.
import {stage} from '../../source/tools/stage.mjs'
import {createRequire} from 'node:module'
import {writeFileSync,readFileSync,mkdirSync,existsSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath,pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const req=createRequire(new URL('../../source/package.json',import.meta.url))
const sharp=req('sharp')
const {build}=await import(pathToFileURL(req.resolve('vite')).href)
const [folder,dst,mode='video',preset='connect',from='0',through]=process.argv.slice(2)
assert(folder&&dst,'node editions/dots/connect-film.mjs <stage-source> <out> [video|jpg] [first|complete|birth|connect|ignition|montage|story|landmarks|mainfilm|climax|film45|finale|film50|revision|landing|r3|r4|r5|r6|r7|r8|r9|r9b|r10|r11|r12]')
const [start,total,focus,picks]=({
 finale:[1350,150,112,[0,9,19,20,28,35,41,48,54,60,66,72,80,87,94,102,114,121,134,140,149]],
 r12:[0,2475,1580,[0,29,55,90,408,635,774,899,939,940,1145,1221,1256,1272,1278,1286,1294,1304,1312,1374,1425,1449,1455,1464,1472,1476,1487,1496,1501,1502,1516,1528,1545,1559,1578,1599,1619,1633,1642,1651,1652,1752,1851,2083,2200,2324,2354,2421,2474]],
 r11:[0,2775,1716,[0,29,55,89,90,285,408,635,720,774,899,939,940,1145,1206,1216,1228,1243,1253,1269,1272,1278,1284,1294,1304,1312,1374,1378,1390,1416,1425,1448,1477,1501,1502,1529,1606,1641,1677,1716,1751,1793,1853,1902,1944,1951,1952,2092,2151,2220,2383,2450,2495,2624,2654,2676,2721,2774]],
 r10:[0,2325,1374,[0,29,90,285,356,408,443,516,635,687,724,774,775,869,899,929,939,940,1030,1090,1145,1155,1164,1185,1207,1214,1220,1230,1250,1272,1293,1308,1317,1347,1374,1378,1394,1425,1448,1485,1502,1642,1701,1743,1933,2000,2045,2174,2204,2226,2271,2324]],
 r9b:[0,2244,956,[0,29,60,90,134,270,516,635,785,835,900,910,920,928,929,944,959,974,988,989,992,996,999,1000,1019,1159,1206,1308,1339,1512,1531,1546,1561,1576,1591,1606,1650,1829,1919,1964,2030,2093,2123,2136,2148,2172,2190,2243]],
 r9:[0,2244,2089,[0,29,37,60,89,91,224,516,835,945,947,952,962,972,977,980,1000,1090,1308,1513,1525,1530,1532,1540,1546,1552,1561,1568,1576,1584,1591,1598,1606,1612,1619,1650,1829,1919,1964,2010,2030,2054,2072,2093,2094,2106,2114,2118,2123,2125,2129,2132,2136,2141,2144,2148,2151,2154,2156,2161,2172,2183,2190,2243]],
 r8:[0,2130,1970,[0,68,134,251,545,695,745,842,885,925,981,1045,1092,1225,1407,1452,1506,1557,1738,1849,1857,1877,1894,1901,1908,1916,1923,1930,1938,1946,1950,1955,1959,1970,1979,1980,1984,1988,1992,1996,2000,2004,2007,2009,2011,2014,2018,2022,2025,2026,2027,2028,2037,2039,2040,2042,2048,2056,2064,2072,2076,2099,2129]],
 r7:[0,1980,1452,[0,68,134,251,545,695,745,842,855,870,884,886,899,913,943,975,981,991,1005,1024,1045,1067,1082,1092,1107,1194,1307,1399,1407,1413,1417,1420,1423,1428,1432,1437,1441,1447,1452,1462,1467,1473,1477,1482,1488,1492,1497,1502,1505,1506,1512,1517,1523,1527,1531,1536,1540,1545,1549,1553,1554,1555,1557,1584,1640,1685,1715,1759,1779,1796,1815,1835,1849,1851,1864,1909,1923,1950]],
 r6:[0,1920,1497,[0,44,68,104,134,141,153,170,180,195,208,225,251,264,300,426,475,543,545,575,628,678,695,703,722,740,744,745,780,831,842,855,865,880,885,886,899,913,925,943,975,976,981,991,1004,1027,1083,1087,1092,1099,1107,1155,1172,1194,1225,1238,1306,1307,1388,1396,1398,1399,1400,1407,1419,1423,1428,1445,1446,1454,1458,1464,1476,1487,1492,1497,1501,1517,1547,1575,1605,1625,1655,1677,1699,1700,1722,1745,1789,1790,1810,1840,1849,1856,1863,1872,1882,1890,1919]],
 r5:[0,1890,1397,[0,44,104,134,149,170,195,265,329,389,411,421,426,430,445,485,543,545,581,610,642,675,682,696,712,731,744,745,792,831,842,857,865,880,885,886,893,905,917,925,934,956,975,997,1062,1090,1140,1194,1213,1225,1237,1242,1306,1307,1326,1366,1388,1396,1401,1407,1410,1414,1418,1423,1432,1445,1469,1517,1549,1572,1597,1625,1646,1669,1690,1715,1742,1759,1760,1794,1819,1844,1860,1889]],
 r4:[0,1890,865,[0,44,68,93,104,134,154,195,280,410,530,543,545,583,693,744,745,804,831,839,849,856,865,875,882,885,886,890,899,915,934,989,1085,1168,1237,1326,1346,1366,1388,1468,1506,1557,1583,1608,1625,1650,1669,1685,1698,1715,1739,1760,1822,1860,1889]],
 r3:[0,1680,965,[0,18,28,42,61,69,88,119,120,210,301,353,455,468,470,485,505,535,610,650,669,670,699,724,756,765,779,789,790,809,810,855,882,922,942,960,966,977,989,990,1045,1117,1152,1186,1197,1206,1226,1246,1268,1284,1287,1309,1326,1350,1377,1392,1393,1397,1420,1440,1464,1486,1505,1529,1550,1606,1649,1650,1679]],
 revision:[0,1500,835,[0,70,165,255,308,335,348,364,450,538,584,632,644,652,680,689,690,721,736,750,777,803,822,837,856,873,895,945,997,1042,1066,1079,1107,1125,1146,1175,1193,1213,1234,1275,1302,1321,1349,1370,1417,1453,1469,1470,1479,1499]],
 landing:[690,180,145,[0,18,32,45,46,58,75,90,105,126,132,138,145,155,163,169,175,179]],
 film50:[0,1500,1453,[0,45,106,161,215,246,280,327,360,435,532,558,605,639,661,705,726,751,774,791,813,829,860,891,920,945,963,986,1008,1019,1025,1039,1059,1073,1088,1103,1118,1131,1140,1152,1169,1196,1218,1242,1268,1284,1307,1326,1349,1369,1398,1417,1429,1447,1479,1499]],
 climax:[1170,180,143,[0,10,20,30,39,48,57,66,75,84,93,102,111,120,129,138,147,156,165,179,86]],
 film45:[0,1350,1317,[0,45,106,161,215,246,280,327,360,435,532,558,605,639,661,705,726,751,774,791,813,829,860,891,920,945,963,986,1008,1019,1025,1039,1059,1073,1088,1103,1118,1131,1140,1152,1169,1196,1218,1242,1268,1284,1307,1326,1349]],
 landmarks:[1020,150,72,[0,5,14,24,34,44,50,56,64,71,80,89,98,111,120,129,137,149]],
 mainfilm:[0,1170,1138,[0,45,106,161,215,246,280,327,360,435,532,558,605,639,661,705,726,751,774,791,813,829,860,891,920,945,963,986,1008,1019,1025,1039,1059,1073,1088,1103,1118,1131,1140,1152,1161,1169]],
 montage:[780,240,93,[0,10,19,32,44,63,78,92,106,123,132,147,158,166,177,193,214,232]],
 story:[0,1020,879,[0,47,95,143,216,232,263,292,336,360,435,530,556,605,639,661,678,705,726,751,774,791,813,829,860,891,920,945,963,986,1008,1018]],
 first:[0,360,154,[0,34,62,86,106,142,172,215,231,243,257,278,301,327,355]],
 complete:[0,780,256,[0,44,67,90,121,149,171,216,232,248,263,287,305,327,347,360,435,530,556,605,639,661,678,705,726,751,774]],
 birth:[360,270,171,[0,17,35,54,76,95,129,146,173,197,230,260]],
 connect:[630,150,74,[0,17,29,41,53,60,73,86,99,115,124,148]],
 ignition:[360,420,171,[0,17,37,56,76,93,117,140,163,186,208,225,244,255,270,281,303,322,347,366,394]]
})[preset]
const src=resolve(folder),out=resolve(dst)
const pop=JSON.parse(readFileSync(new URL('./hover-population.json',import.meta.url)))
const actors=Object.entries(pop).flatMap(([name,kinds])=>kinds.map(([id],index)=>({name,index,id})))
assert.equal(new Set(actors.map(a=>a.id)).size,192)
if(['landmarks','mainfilm','climax','film45','finale','film50','revision','r3','r4','r5','r6','r7','r8','r9','r9b','r10','r11','r12'].includes(preset)){
 const sites=[
  ['OpenStudio','Todd','Felipe','Iggy','Headphones','Alfred','Shades'],
  ['Rooftop','Felipe','Todd','Iggy','Alfred','Headphones','Shades'],
  ['Admiral','Felipe','Todd','Alfred','Headphones']
 ]
 sites.forEach(([site,...names],level)=>names.forEach((name,i)=>actors.push({
  id:1000+level*10+i,name:'Dot_'+name,index:0,instance:site+'_'+name
 })))
 assert.equal(actors.length,208)
}
mkdirSync(out,{recursive:true})
const dest=name=>join(out,name)
process.chdir(src)
assert(existsSync('dist/3d/index.html'))
const app=await stage('studio-web-connect',1600,900)
const {p,f,wait,errors,outside}=app
try{
 assert.equal(await p.evaluate(id=>luuxEvent.go(id),preset),true)
 await p.evaluate(()=>luuxStudio.camera('pause'))
 await p.evaluate(frame=>luuxStudio.camera('seek',frame),focus)
 await f.click('#tourEdit');await wait(2600)
 const project=await p.evaluate(()=>luuxStudio.camera('project'))
 assert.equal(project.takes.reduce((n,t)=>n+t.frames,0),total)
 assert(project.takes.every(t=>t.cue===(preset==='r12'?'r12':preset==='r11'?'r11':preset==='r10'?'r10':preset==='r9b'?'r9b':preset==='r9'?'r9':preset==='r8'?'r8':preset==='r7'?'r7':preset==='r6'?'r6':preset==='r5'?'r5':preset==='r4'?'r4':preset==='r3'?'r3':preset==='revision'||preset==='landing'?'revision':'connect')))
 if(mode==='jpg'){
  const dir=dest('Fusion_4K')
  mkdirSync(dir,{recursive:true})
  await f.evaluate(()=>{seoul200.film('guide',{aspect:16/9});seoul200.film('begin',{w:3840,h:2160,animate:true})})
  const resume=Number(from)
  assert(Number.isInteger(resume)&&resume>=0&&resume<total,'Invalid resume frame')
  const stop=through===undefined?total-1:Number(through)
  assert(Number.isInteger(stop)&&resume<=stop&&stop<total,'Invalid final frame')
  for(let index=resume;index<=stop;index++){
   const data=await f.evaluate(index=>{
    const w=3840,h=2160,canvas=document.createElement('canvas')
    canvas.width=w;canvas.height=h
    const frame=seoul200.film('frame',{w,h,images:[],time:index/30})
    canvas.getContext('2d').drawImage(frame,0,0);frame.close()
    return canvas.toDataURL('image/jpeg',.97).split(',')[1]
   },index)
   const bytes=Buffer.from(data,'base64')
   assert.equal((await sharp(bytes).metadata()).width,3840)
   writeFileSync(join(dir,'CTD_'+String(start+index).padStart(4,'0')+'.jpg'),bytes)
   if(index%25===0)console.log('JPG',index)
  }
  await f.evaluate(()=>{seoul200.film('end',{});seoul200.film('guide',{aspect:0})})
 }else{
  await p.screenshot({path:dest('Studio.png')})
  writeFileSync(dest('Connect-the-Dots.json'),JSON.stringify(project,null,2))
  const code=(await build({configFile:false,publicDir:false,build:{write:false,lib:{entry:'tools/video-fixture.js',formats:['iife'],name:'videoTest'}}}))[0].output[0].code
  await p.evaluate(()=>{
   const iframe=document.createElement('iframe');iframe.hidden=true;iframe.name='validator';document.body.append(iframe)
   window.showDirectoryPicker=()=>navigator.storage.getDirectory()
  })
  const lab=p.frame({name:'validator'})
  await lab.addScriptTag({content:code})
  await f.evaluate(({actors,preset})=>{
   const a=seoul200,r=a.renderer,original=r.render
   const refs=actors.map(({name,index,instance})=>{
    const key=instance||name,body=a.groups.People.getObjectByName(key),eyes=a.groups.People.getObjectByName(key+'_eyes')
    if(!body||!eyes||index>=body.count||index>=eyes.count)throw Error('Missing actor '+key)
    return [body,eyes,index]
   })
   const twelfth=preset==='r12',eleventh=twelfth||preset==='r11',tenth=eleventh||preset==='r10',ninth=tenth||preset==='r9'||preset==='r9b'
   const seventh=ninth||preset==='r7'||preset==='r8',sixth=seventh||preset==='r6'
   const roof=sixth?refs.filter((_,i)=>actors[i].id>=1010&&actors[i].id<=1015):[]
   const sign=(sixth||preset==='r5')?a.scene.getObjectByName('D06_South_DongA')?.children.find(o=>o.material?.name==='opalCI'):null
   if((sixth||preset==='r5')&&!sign)throw Error('Missing R5 lettering')
   const mat=a.camera.matrix.clone()
   const hidden={matrix:mat.clone().identity().toArray(),visible:false}
   function capturePoint(name){
    const obj=typeof name==='string'?a.groups.People.getObjectByName(name):name
    if(!obj)return hidden
    for(let n=obj;n;n=n.parent)if(!n.visible)return hidden
    return {matrix:obj.matrixWorld.toArray(),visible:true}
   }
   const bronze=seventh?a.scene.getObjectByName('Admiral_Yi'):null
   const bronzeRest=bronze?.geometry
   function recordSeventh(n){
    const wave=a.groups.People.getObjectByName('R7 · Rooftop reactions')
    const show=wave?.visible
    // The sky and the LED host different knots with the same name.
    // Seeking to the end card first reverses their creation order.
    const glyph=a.groups.People.getObjectsByProperty('name','R7 · Particle knot')
     .find(o=>o.visible&&o.parent.visible)
    const pos=bronze.geometry.attributes.position
    const stamps=ninth?{trafficSeconds:a.traffic.state().seconds,...(show?{crowns:wave.userData.crowns}:{})}:{}
    return {...stamps,jump:show?wave.userData.action:-1,icons:show?wave.children.filter(o=>o.visible).length:0,
      bronze:bronze.geometry!==bronzeRest,arm:n>=(twelfth?1851:eleventh?2151:tenth?1701:ninth?1620:1506)&&n<(twelfth?1905:eleventh?2205:tenth?1755:ninth?1674:1560)?[pos.getX(13929),pos.getY(13929),pos.getZ(13929)]:undefined,
      knot:!!(glyph?.parent.visible&&glyph.visible),
      roofLight:show?capturePoint(a.groups.People.getObjectByName('Connect · Beacon').children[0]):hidden}
   }
   // A close-up parks the underlying instance for this draw only. Record
   // the active rigid transform, never a zero-scale placeholder.
   const doubles=new Map()
   function world(mesh,i){
    if(tenth){
     const id=doubles.get(mesh)?.get(i)
     if(id!=null){
      const replacement=a.groups.People.getObjectByName(id)
      if(replacement?.visible&&replacement.parent?.visible)return replacement.matrixWorld.toArray()
     }
    }
    mesh.getMatrixAt(i,mat)
    return mat.premultiply(mesh.matrixWorld).toArray()
   }
   if(tenth)for(const [j,{id}] of actors.entries()){
    const label=({45:'Ilmin · Felipe close-up',287:'R10 · Todd',215:'R10 · wink eyes'})[id]
    if(!label)continue
    const mesh=refs[j][id===215?1:0]
    if(!doubles.has(mesh))doubles.set(mesh,new Map())
    doubles.get(mesh).set(refs[j][2],label)
   }
   // R12 adds two animated people, a rigid biscuit and seven independent
   // pieces of artwork. Capture the evaluated meshes rather than the parked
   // instanced originals. The panels are rendered after the beauty pass.
   const panelMaps=new Set()
   function panels(scene,row){
    if(!row?.report||scene.children[0]?.name!=='R12 · line 0')return
    const cards={}
    for(const o of scene.children){
     if(!o.isMesh||!o.visible)continue
     const u=o.material.uniforms
     if(u.opacity.value<.001)continue
     const name=o.name.replace('R12 · ','').replace(' ','_')
     const {x:w,y:h}=u.extent.value
     const k=o.geometry.parameters.width/(w+u.margin.value*2)
     const item={matrix:o.matrixWorld.toArray(),size:[w*k,h*k],opacity:u.opacity.value}
     if(!panelMaps.has(name)){
      const art=u.art.value.image
      const canvas=document.createElement('canvas')
      canvas.width=art.width;canvas.height=art.height
      const ctx=canvas.getContext('2d')
      ctx.scale(art.width/w,art.height/h)
      ctx.fillStyle=name==='line_1'?'#fff0bd':'#ecf5ff'
      ctx.beginPath();ctx.roundRect(0,0,w,h,u.rad.value);ctx.fill()
      ctx.drawImage(art,0,0,w,h)
      item.png=canvas.toDataURL().split(',')[1]
      panelMaps.add(name)
     }
     cards[name]=item
    }
    row.report.panels=cards
   }
   function triangleMesh(mesh,base){
    const g=mesh.geometry,p=g.attributes.position
    const result={matrix:mesh.matrixWorld.toArray(),points:Array.from(p.array),normals:Array.from(g.attributes.normal.array)}
    if(base){
     result.indices=g.index?Array.from(g.index.array):Array.from({length:p.count},(_,i)=>i)
     const c=g.attributes.color
     if(c){
      result.rgb=[]
      for(let i=0;i<p.count;i++)result.rgb.push(c.getX(i),c.getY(i),c.getZ(i))
     }else result.rgb=mesh.material.color.toArray()
    }
    return result
   }
   function performanceShot(n){
    if(n<1272||n>=1502||n>=1317&&n<1449)return
    const beat=n<1317,first=n===(beat?1272:1449)
    const find=k=>a.groups.People.getObjectByName(k)
    const mesh=find(beat?'R11 · same beat':'R12 · Baker 143')
    if(!mesh?.visible)throw Error('Missing R12 performance '+n)
    const sample={label:beat?'Music':'Baker',...triangleMesh(mesh,first)}
    if(!beat){
     const prop=find('R12 · cookie')
     if(!prop?.visible)throw Error('Missing cookie '+n)
     sample.cookie=prop.matrixWorld.toArray()
     if(first)sample.details=prop.children.map(m=>triangleMesh(m,true))
    }
    return sample
   }
   window.frames3D=[]
   r.render=function(scene,c){
    const result=original.call(this,scene,c)
    if(twelfth&&scene!==a.scene)panels(scene,frames3D.at(-1))
    if(scene===a.scene&&c.isPerspectiveCamera&&c!==a.camera&&Math.abs(c.aspect-16/9)<.00001){
     const glow=a.groups.People.getObjectsByProperty('name','Connect · Constellation').find(o=>o.visible)
     const fan=a.groups.People.getObjectByName('Connect R4 · Burst')
     const rows=fan?.visible?fan.userData.rows:null
     let deform
     if(tenth){
      const key=frames3D.length
      const name=key>=1164&&key<1272?'R10 · Todd':key>=1317&&key<1449?'R10 · wink eyes':null
      if(name){
       const obj=a.groups.People.getObjectByName(name)
       if(!obj?.visible||!obj.parent?.visible)throw Error('Missing R10 close-up '+key)
       const {position,normal}=obj.geometry.attributes
       deform={id:key<1272?287:215,part:key<1272?'Body':'Eyes',points:Array.from(position.array),normals:Array.from(normal.array)}
      }
     }
     const expression=tenth?a.groups.People.getObjectByName('R10 · expressions'):null
     const phoneImage=tenth?a.groups.People.getObjectByName('R10 · wink photo'):null
     let report
     if(eleventh&&frames3D.length>=1502&&frames3D.length<(twelfth?1652:1952)){
      const at=key=>a.groups.People.getObjectByName(key)
      const spot=at(twelfth?'R12 · Cheonggye interview':'R11 · Cheonggye interview')
      if(!spot?.visible)throw Error('Interview set missing')
      const capture=key=>spot.getObjectByName(key).matrixWorld.toArray()
      report={body:capture('Press · Dot_Alfred'),eyes:capture('Press · Dot_Alfred_eyes'),
       gaze:capture('Reporter · gaze'),spark:capturePoint('Press · spark')}
     }
     window.frames3D.push({report,performance:twelfth?performanceShot(frames3D.length):undefined,...(tenth?{deform,face:!!expression?.visible,picture:!!(phoneImage?.visible&&phoneImage?.parent?.visible)}:{}),hour:a.settings.time,camera:{matrix:c.matrixWorld.toArray(),fov:c.fov,near:c.near,far:c.far,
        ...(sixth?{offset:c.projectionMatrix.elements.slice(8,10)}:{})},
      ...(seventh?recordSeventh(frames3D.length):{}),
      ...(sixth?{roof:roof.map(([o])=>o.visible),
        hand:frames3D.length>=(twelfth?1851:eleventh?2151:tenth?1701:ninth?1620:seventh?1506:1446)?capturePoint(a.groups.People.getObjectByName('Connect · Beacon')?.children[0]):hidden,
        returnLight:capturePoint(a.groups.People.getObjectByName('Ilmin → LUUX')?.emitter),
        heart:capturePoint('Connect R6 · cheek heart'),
        dust:!!a.groups.People.getObjectByName('Connect R6 · flight dust')?.visible}:{}),
      ...(glow?.visible?{lights:glow.userData.lights.map(x=>x.slice())}:{}),
      ...(rows?{burst:{
       cast:rows.map(r=>({name:r.name,index:r.index,hero:!!r.hero})),
       matrices:rows.map(r=>world(r.parts[0],r.index)),eyes:rows.map(r=>world(r.eyes,r.index))
      }}:{}),
      ...(sign?{letters:Array.isArray(sign.material)?sign.material.map(m=>m.emissiveIntensity):null,
       selfie:!!a.groups.People.getObjectByName(tenth?'R10 · selfie grandfather':'Selfie · two hands')?.visible}:{}),
      signal:capturePoint('Ilmin · Signal'),toss:capturePoint('Connect R3 · Toss'),
      matrices:refs.map(([b,_,i])=>world(b,i)),eyes:refs.map(([_,b,i])=>world(b,i))})
    }
    return result
   }
  },{actors,preset})
  await p.click('#filmOpen')
  await p.selectOption('#filmSize','0');await p.fill('#filmW','1920');await p.fill('#filmH','1080')
  await p.selectOption('#filmTrack','timeline');await p.selectOption('#filmType','mp4')
  await wait(300);await p.click('#filmStart')
  await p.waitForFunction(()=>!document.querySelector('#filmClose').disabled,null,{timeout:600000})
  const status=await p.textContent('#filmStatus')
  console.log(status);assert.match(status,/^완료/)
  const frames=[]
  const count=await f.evaluate(()=>frames3D.length)
  console.log('Film transforms',count)
  assert.equal(count,total)
  for(let j=0;j<total;j+=10)frames.push(...await f.evaluate(j=>frames3D.slice(j,j+10),j))
  const input=dest('samples.json')
  writeFileSync(input,JSON.stringify({fps:30,start,actors,frames}))
  execFileSync(process.execPath,[fileURLToPath(new URL('../../architecture/tools/connect-usd.mjs',import.meta.url)),input,out],{stdio:'inherit'})
  const data=await lab.evaluate(async({total,markers})=>{
   const name=parent.document.querySelector('#filmStatus').textContent.split(' · ').at(-1)
   const dir=await (await navigator.storage.getDirectory()).getDirectoryHandle(name)
   const file=await (await dir.getFileHandle('LUUX.mp4')).getFile()
   const picks=[]
   await videoTest.inspect(file,1920,1080,total,30,(c,i)=>{if(markers.includes(i))picks.push(c.toDataURL('image/jpeg',.98).split(',')[1])})
   return {picks,mp4:await new Promise(r=>{const a=new FileReader();a.onload=()=>r(a.result.split(',')[1]);a.readAsDataURL(file)})}
  },{total,markers:picks})
  writeFileSync(dest('Connect-the-Dots.mp4'),Buffer.from(data.mp4,'base64'))
  const thumbs=[]
  for(const [i,b] of data.picks.entries()){
   const input=await sharp(Buffer.from(b,'base64')).resize(640).png().toBuffer()
   thumbs.push({input,left:i%3*640,top:Math.floor(i/3)*360})
  }
  await sharp({create:{width:1920,height:360*Math.ceil(thumbs.length/3),channels:3,background:'#111'}}).composite(thumbs).png().toFile(dest('Frames.png'))
  writeFileSync(dest('film-check.json'),JSON.stringify({status,errors,outside,count,actors:actors.length},null,2))
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 console.log('PASS',mode)
}finally{await app.close()}
