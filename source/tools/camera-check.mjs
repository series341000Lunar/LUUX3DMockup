// Exercise the camera controls in the published shell and the local single-file app.
import {stage} from './stage.mjs'
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'
import sharp from 'sharp'
const mode=process.argv[2]||'studio-web-v5'
const mobile=mode.includes('mobile')
const a=await stage(mode,1440,900,'?view=front&water=0')
const {p,f,folder,click,wait,shot,run,view,errors,outside}=a
const log={mode,errors,outside}
const diff=(x,y)=>Math.hypot(...x.map((v,i)=>v-y[i]))
const near=(x,y,e=.0001)=>assert.ok(Math.abs(x-y)<e,`${x} differs from ${y}`)
async function camera(){
 return run(()=>{
   const v=seoul200,c=v.camera,o=v.controls,s=v.settings
   return {eye:c.position.toArray(),dir:c.getWorldDirection(c.position.clone()).toArray(),up:c.up.toArray(),
    aim:o.target.toArray(),distance:o.getDistance(),radius:s.orbitDistance,speed:s.rotationSpeed,rate:o.rotateSpeed,
    fov:c.fov,near:c.near,rig:!!v.activeRig,moved:v.moved,current:v.current,format:s.format,time:s.time}
 })
}
const match=(x,y)=>{near(diff(x.dir,y.dir),0);near(diff(x.eye,y.eye),0);near(x.fov,y.fov)}
const panel=async(show=true)=>{
 if(await f.locator('#cameraSettings').isVisible()!==show)await click('#cameraToggle')
 assert.equal(await f.locator('#cameraSettings').isVisible(),show)
}
const range=async(id,key)=>{
 const input=f.locator('#'+id)
 await input.press(key);await wait(180)
}
const point=async()=>{
 const r=await f.locator('#scene canvas').boundingBox()
 return [r.x+r.width*.5,r.y+r.height*.5]
}
async function drift(px=55){
 const [x,y]=await point()
 await p.mouse.move(x,y);await p.mouse.down()
 await p.mouse.move(x+px,y,{steps:5});await p.mouse.up()
 await wait(750)
}
try{
 await run(()=>seoul200.water(false))
 await view('front',14.5)
 const first=log.front=await camera()
 assert.equal(first.current,'front')
 near(first.distance,8);near(first.speed,1)
 await shot('start')
 await panel()
 await shot('camera')
 for(const id of ['orbitDistance','rotationSpeed','verticalFov','resetCamera','restoreView']){
  const ctrl=f.locator('#'+id)
  assert.ok(await ctrl.isVisible(),id+' not visible')
  const b=await ctrl.boundingBox()
  assert.ok(b.x>=-1&&b.x+b.width<=p.viewportSize().width+1,id+' overflows')
 }
 for(const [key,value] of [['End',250],['Home',2]]){
  await range('orbitDistance',key)
  const now=await camera()
  match(now,first);near(now.distance,value);near(now.radius,value)
 }
 await range('rotationSpeed','End')
 near((await camera()).rate,2*first.rate)
 await range('rotationSpeed','Home')
 near((await camera()).rate,.1*first.rate)
 await range('verticalFov','End');near((await camera()).fov,90)
 await range('verticalFov','Home');near((await camera()).fov,20)
 await shot('narrow')
 await click('#resetCamera');await wait(410)
 const reset=log.reset=await camera();match(reset,first);near(reset.distance,8);near(reset.speed,1)
 await panel(false)
 if(mobile){
  await f.locator('#cameraToggle').tap()
  await wait(330)
  if(first.fov>90){
   assert.ok(await f.locator('#verticalFovLimit').textContent())
   const box=await f.locator('#verticalFov').boundingBox()
   await f.locator('#verticalFov').tap({position:{x:box.width-5,y:box.height/2}})
   await wait(220);near((await camera()).fov,90)
  }
  await f.locator('#orbitDistance').tap()
  assert.ok((await camera()).distance>8)
  await f.locator('#resetCamera').tap()
  await panel(false)
  await view('front75f');await panel();await shot('locked')
  for(const [width,height] of [[320,690],[844,390],[768,1024],[1024,768]]){
   await p.setViewportSize({width,height});await wait(500)
   await shot('layout-'+width)
   const bounds=await f.locator('#cameraSettings').boundingBox()
   const toggle=await f.locator('#cameraToggle').boundingBox()
   assert.ok(bounds.x+bounds.width<toggle.x,'toolbar overlap')
   assert.ok(bounds&&bounds.x>=-1&&bounds.x+bounds.width<=width+1&&bounds.y>=-1&&bounds.y+bounds.height<=height+1,JSON.stringify(bounds))
   assert.ok(await run(()=>document.documentElement.scrollWidth<=innerWidth))
  }
 }else{
  await drift()
  const turned=log.turned=await camera()
  const movement=diff(turned.eye,first.eye)
  assert.ok(movement>.08&&movement<3,'drag travelled '+movement)
  near(diff(first.aim,turned.aim),0,.003)
  await view('front');await wait(180)
  const [x,y]=await point()
  await p.mouse.move(x,y);await p.mouse.wheel(0,-130);await wait(590)
  const z=log.wheel=await camera()
  assert.ok(diff(z.eye,first.eye)>.05)
  near(z.distance,8,.01)
  await view('front')
  await p.mouse.dblclick(x+35,y);await wait(1150)
  const picked=log.picked=await camera()
  assert.ok(picked.distance>70,'target distance '+picked.distance)
  near(diff(picked.eye,first.eye),0,.001)
  await shot('picked')
  await drift(25);near(diff((await camera()).aim,picked.aim),0,.03)
  await p.mouse.move(x,y);await p.mouse.wheel(0,-100);await wait(470)
  near((await camera()).distance,8,.02)
  await panel();await click('#resetCamera');await wait(460);near((await camera()).distance,8)
  await panel(false)
  for(const id of ['front75f','back75f']){
   await view(id);await wait(310)
   const locked=await camera()
   log[id]={locked}
   assert.equal(locked.rig,true);near(locked.near,49)
   await p.mouse.click(x,y);await wait(300)
   assert.equal((await camera()).rig,true)
   await panel();await shot(id+'-locked')
   assert.ok(await f.locator('#verticalFov').isDisabled())
   await click('#freeCamera');await wait(350)
   const free=log[id].free=await camera()
   assert.equal(free.rig,false);match(free,locked);near(free.near,locked.near)
   await shot(id+'-free')
   await range('verticalFov','End');near((await camera()).fov,90)
   await click('#restoreView');await wait(500)
   const back=log[id].restored=await camera()
   assert.ok(back.rig);match(back,locked)
   await panel(false)
   await drift(12)
   const drag=log[id].drag=await camera()
   assert.ok(!drag.rig&&diff(drag.eye,locked.eye)<1.4,'drag unexpectedly changed calibration')
   await p.keyboard.press('r');await wait(600)
   assert.ok((await camera()).rig);match(await camera(),locked)
  }
  await view('front');await panel();await range('verticalFov','Home');await panel(false)
  const file=folder+'custom-view.png'
  await a.download(()=>click('#save'),file)
  const meta=await sharp(file).metadata()
  assert.equal(Math.max(meta.width,meta.height),3840)
  log.png=[meta.width,meta.height];near((await camera()).fov,20)
  await view('front');await click('#views [data-view=lumi]');await wait(1220)
  const end=await camera()
  assert.equal(end.current,'lumi');near(end.distance,8);near(end.fov,45.9)
 }
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[]);log.success=true
 console.log('PASS',mode,log.front.distance,log.wheel?.distance,log.picked?.distance,log.png)
}catch(e){
 log.success=false;log.reason=e.stack;console.error(e)
 log.last=await camera().catch(()=>null);console.log(log.last)
 await shot('failure').catch(()=>{});process.exitCode=1
}finally{
 writeFileSync(folder+'camera-test.json',JSON.stringify(log,null,2));await a.close()
}
