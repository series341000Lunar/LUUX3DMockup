import assert from 'node:assert/strict'
import {writeFileSync} from 'node:fs'
import {stage} from './stage.mjs'

const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
async function verify(mode){
 const app=await stage(mode,1366,816)
 const {p,f,run,wait,click,view,folder,shot}=app
 const state=()=>run(()=>{
  const v=seoul200,c=v.camera
  return {eye:c.position.toArray(),q:c.quaternion.toArray(),rig:!!v.activeRig,walk:!!v.settings.walking,orbit:v.controls.enabled}
 })
 const out={mode}
 try{
  await view('front75f')
  const saved=await state()
  assert(saved.rig)
  await click('#walkToggle')
  const sweet=out.sweet=await state()
  assert(sweet.walk&&distance(sweet.eye,[-84.25,1.836,110])<.001)
  assert(await run(()=>{
   const c=seoul200.camera
   return c.fov===49.2&&c.getWorldDirection(c.position.clone()).dot(c.position.clone().set(6.667,47.251,7.631).sub(c.position).normalize())>.99999
  }))
  await shot('walk-sweet')
  await f.selectOption('#walkTo','plaza')
  await wait(210)
  const start=await state()
  assert(!start.orbit&&!start.rig)
  assert(Math.abs(start.eye[1]-1.821)<.002)
  if(mode.includes('mobile')){
   const client=await p.context().newCDPSession(p)
   const pad=await f.locator('#walkStick').boundingBox()
   const touch=(type,...touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   const joy={id:1,x:pad.x+48,y:pad.y+18}
   await touch('touchStart',joy)
   await touch('touchStart',joy,{id:2,x:280,y:410})
   await touch('touchMove',joy,{id:2,x:320,y:370})
   await wait(480);await touch('touchEnd');await wait(230)
   const after=await state()
   assert(distance(after.eye,start.eye)>.13&&distance(after.q,start.q)>.02)
   await wait(200);assert(distance(after.eye,(await state()).eye)<1e-5)
   await shot('walk-mobile');out.touch=after
  }else{
   await shot('walk-plaza')
   await p.mouse.move(620,460);await p.mouse.down();await p.mouse.move(677,348);await p.mouse.up()
   const turned=await state()
   assert(distance(start.q,turned.q)>.05&&distance(start.eye,turned.eye)<1e-6)
   async function keys(...names){
    const from=await state()
    for(const k of names)await p.keyboard.down(k)
    await wait(390)
    for(const k of names.reverse())await p.keyboard.up(k)
    await wait(110)
    const to=await state()
    assert(Math.abs(to.eye[1]-from.eye[1])<.025)
    return distance(from.eye,to.eye)
   }
   out.walk=await keys('w');out.fast=await keys('Shift','s')
   assert(out.walk>1.55&&out.walk<2.3&&out.fast>3.15&&out.fast<4.6&&out.fast>out.walk*1.4)
   out.diagonal=await keys('a','w')
   assert(out.diagonal>.2&&out.diagonal<out.walk*1.6)
   assert(await keys('d')>.2)
   assert.equal(await keys('q'),0);assert.equal(await keys('e'),0)
   await run(()=>document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW',key:'ㅈ',bubbles:true})))
   const before=await state();await wait(270)
   await run(()=>window.dispatchEvent(new Event('blur')))
   const frozen=await state();await wait(230)
   assert(distance(before.eye,frozen.eye)>.08&&distance(frozen.eye,(await state()).eye)<1e-6)
   await p.keyboard.press('l');await wait(160)
   out.lock=await run(()=>!!document.pointerLockElement)
   if(out.lock){
    await p.keyboard.down('w');await wait(120)
    await run(()=>document.exitPointerLock());await wait(180)
    const released=await state();await wait(180);await p.keyboard.up('w')
    assert(distance(released.eye,(await state()).eye)<1e-6)
   }
   await run(()=>seoul200.film('begin',{w:640,h:360}))
   assert.equal(await keys('w'),0)
   await run(()=>seoul200.film('end',{}))
   assert(!(await state()).orbit&&await keys('s')>.1)
   await p.keyboard.press('Escape');await wait(300)
   const back=await state()
   assert(back.rig&&back.orbit&&!back.walk&&distance(saved.eye,back.eye)<1e-6&&distance(saved.q,back.q)<1e-6)
   await view('city');await click('#walkToggle')
   assert(distance((await state()).eye,sweet.eye)<.001)
   out.routes=await run(()=>{
    const t=seoul200.terrain,c=Math.cos(.058),s=Math.sin(.058)
    const local=(u,v,h=0)=>{
     const x=66.68+u*c-v*s,z=34.52+u*s+v*c
     return {x,z,h:t.sample(x,z,h)}
    }
    const travel=(u,v,du,dv,h)=>{
     const p=local(u,v,h),start=p.h
     t.advance(p,du*c-dv*s,du*s+dv*c)
     return {start,h:p.h,u:(p.x-66.68)*c+(p.z-34.52)*s,v:(p.z-34.52)*c-(p.x-66.68)*s}
    }
    const wall={x:-30,z:-45,h:.159};t.advance(wall,30,0)
    return {wall,road:t.sample(-61,-90),square:t.sample(-90,-135),hotel:t.sample(-79,139),
     rail:travel(56,0,-12,0),water:travel(39,-7,0,7,-3.52),stairs:travel(5,-8.2,12,0),
     ramp:travel(-49,8,57,0),under:travel(48,-7,36,0,-3.52),deck:travel(56,-9,0,18),
     edge:t.sample(200,0),outside:t.sample(201,0)}
   })
   const r=out.routes;console.log(JSON.stringify(r))
   assert(r.wall.x< -26.87&&r.wall.x> -30&&r.edge===null&&r.outside===null)
   assert(r.road<0&&r.square>.15&&r.hotel>.15)
   assert(r.rail.u>52.8&&r.rail.u<53.2&&r.water.v< -4.5)
   assert(r.stairs.start>.15&&r.stairs.h===-3.52&&r.ramp.start>.13&&r.ramp.h===-3.52)
   assert(r.deck.v>8.95&&r.deck.h>.15&&r.under.u>83.9&&r.under.h===-3.52)
   for(const id of ['gallery','lumi','hotel','bridge','creek','stairs','ramp']){
    await f.selectOption('#walkTo',id);await wait(240);await shot('walk-'+id)
    out[id]=(await state()).eye
   }
   await view('hotel');assert(!(await state()).walk)
   await click('#walkToggle')
   await p.locator('#modes [data-go=legacy]').click();await wait(410)
   assert(!(await state()).walk)
  }
  assert.deepEqual(app.errors,[]);assert.deepEqual(app.outside,[])
  out.pass=true
 }catch(e){await shot('failure');throw e}
 finally{writeFileSync(folder+'walk.json',JSON.stringify(out,null,2));await app.close()}
}
for(const mode of ['studio-web-walk','studio-offline-walk','studio-offline-mobile-walk'])await verify(mode)
