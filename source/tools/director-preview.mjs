// Produce a contact sheet and normalized project from a hand-authored camera JSON file.
import {chromium} from 'playwright-core'
import sharp from 'sharp'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
const root=fileURLToPath(new URL('../../',import.meta.url))
const [input,output,version='event']=process.argv.slice(2)
if(!input||!output||!['event','regular'].includes(version))throw Error('node source/tools/director-preview.mjs input.json output-folder [event|regular]')
const project=JSON.parse(readFileSync(input,'utf8').replace(/^\uFEFF/,''))
const folder=resolve(output)
mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:875}})
 const draft=join(root,'LUUX_Camera_'+version+'.html')
 const file=existsSync(draft)?draft:join(root,version==='regular'?'source':'','LUUX_Studio.html')
 await page.goto(pathToFileURL(file).href+'#3d',{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.luuxStudio?.cityReady,null,{timeout:100000})
 const command=(...args)=>page.evaluate(a=>luuxStudio.camera(...a),args)
 console.log(await command('load',project))
 const normalized=await command('project')
 writeFileSync(join(folder,'timeline.json'),JSON.stringify(normalized,null,2))
 const child=page.frames()[1]
 await child.evaluate(()=>{document.getElementById('hideUI').click()})
 let start=0
 for(const [index,take] of normalized.takes.entries()){
  const frames=new Set([0,Math.floor(take.frames/2),take.frames-1])
  const strip=[]
  for(const n of frames){
   await command('seek',start+n)
   await child.evaluate(async()=>{for(let k=0;k<3;k++)await new Promise(requestAnimationFrame)})
   const image=await child.locator('#scene canvas').screenshot({timeout:45000})
   const thumb=await sharp(image).resize(480,270).png().toBuffer()
   strip.push({input:thumb,left:480*strip.length,top:0})
  }
  const name=join(folder,'take-'+String(index+1).padStart(2,'0')+'.jpg')
  await sharp({create:{width:strip.length*480,height:270,channels:3,background:'#000'}}).composite(strip).jpeg({quality:93}).toFile(name)
  console.log(name)
  start+=take.frames
 }
}finally{await browser.close()}
