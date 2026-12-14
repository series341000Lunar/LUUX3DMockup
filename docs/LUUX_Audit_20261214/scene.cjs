const fs=require('node:fs')
const {chromium}=require('../../../LUUX3DMockup/source/node_modules/playwright-core')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-webgl','--enable-gpu','--ignore-gpu-blocklist','--use-angle=d3d11']})
 try {
 const p=await b.newPage({viewport:{width:1280,height:720}})
 await p.goto(pathToFileURL(require('path').resolve(__dirname,'../../../Seoul200_v4/Cheonggye_200m.html')).href+'?water=0&ui=0',{waitUntil:'domcontentloaded',timeout:90000})
 await p.waitForFunction(()=>window.seoul200,null,{timeout:90000})
 const out=await p.evaluate(async()=>{
  const v=seoul200,c=v.camera,o=v.controls
  const sleep=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
  const log={},gl=v.renderer.getContext()
  for(const id of ['front','lumi','koreana','lumiPlaza','kPlaza','front75f','back75f']){
    v.view(id,false);await sleep()
    log[id]={d:c.position.distanceTo(o.target),fov:c.fov,near:c.near,gate:v.activeRig?.fov}
  }
  v.view('front',false);await sleep()
  const eye=c.position.clone(),dir=c.getWorldDirection(eye.clone()),fov=c.fov
  o.target.copy(eye).addScaledVector(dir,8);o.update();v.requestDraw();await sleep()
  const pivot={distance:c.position.distanceTo(o.target),eyeShift:eye.distanceTo(c.position),dirShift:dir.distanceTo(c.getWorldDirection(dir.clone()))}
  c.fov=42;c.updateProjectionMatrix();v.requestDraw();await sleep()
  pivot.fov=c.fov;pivot.eyeShift2=eye.distanceTo(c.position)
  v.view('front',false);await sleep()
  const cost=[]
  for(const n of [1920,1920,1920,3840,3840,3840]){
    v.setTime(15+cost.length/2);await sleep()
    const start=performance.now();const data=await v.png(n)
    cost.push({width:n,ms:Math.round(performance.now()-start),bytes:data.size})
  }
  return {scene:log,pivot,cost,maxTexture:gl.getParameter(gl.MAX_TEXTURE_SIZE),renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
 })
 console.log(JSON.stringify(out));fs.writeFileSync('scene.json',JSON.stringify(out,null,2))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
