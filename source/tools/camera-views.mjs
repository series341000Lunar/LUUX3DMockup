// Compare every built-in camera against the saved V4 eye, angle and orientation.
import {stage} from './stage.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const mode='desktop-v5'
const app=await stage(mode,1440,900,'?view=front&water=0')
const {p,f,folder,run,shot,errors,outside}=app
try{
 const views=await run(()=>[...new Set([...document.querySelectorAll('[data-view]')].map(x=>x.dataset.view))])
 assert.equal(views.length,41)
 const data={}
 for(const id of views){
  data[id]=await f.evaluate(async id=>{
    const a=seoul200
    a.view(id,false)
    for(let n=0;n<2;n++) await new Promise(requestAnimationFrame)
    const c=a.camera
    return {eye:c.position.toArray(),quat:c.quaternion.toArray(),fov:c.fov,rig:!!a.activeRig,near:c.near,
      radius:c.position.distanceTo(a.controls.target),offset:c.projectionMatrix.elements.slice(8,10)}
  },id)
  if(['front','front75f','back75f','lumi','koreana'].includes(id))await shot(id)
 }
 writeFileSync(folder+'camera-views.json',JSON.stringify(data,null,2))
 assert.deepEqual(errors,[]);assert.deepEqual(outside,[])
 {
   const before=JSON.parse(readFileSync('checks/camera-reference.json'))
   assert.deepEqual(Object.keys(before).sort(),views.slice().sort())
   const mismatch=[]
   for(const [id,s] of Object.entries(data)){
     const ref=before[id]
     const eye=Math.hypot(...s.eye.map((v,i)=>v-ref.eye[i]))
     const qDelta=1-Math.abs(s.quat.reduce((sum,v,i)=>sum+v*ref.quat[i],0))
     if(![...s.eye,...s.quat,s.fov,s.radius,s.near,...s.offset].every(Number.isFinite)||Math.abs(s.radius-8)>1e-5||s.rig!==ref.rig||eye>1e-5||Math.abs(qDelta)>1e-7||Math.abs(s.fov-ref.fov)>1e-5||
      (ref.rig&&(Math.abs(ref.near-s.near)>1e-6||Math.hypot(...s.offset.map((v,i)=>v-ref.offset[i]))>1e-6)))mismatch.push({id,eye,qDelta,fov:s.fov-ref.fov})
   }
   assert.deepEqual(mismatch,[])
 }
 console.log(mode,views.length,'poses,',Object.values(data).filter(s=>s.rig).length,'calibrated. Front radius:',data.front.radius)
}finally{await app.close()}
