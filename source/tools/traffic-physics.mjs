import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {buildFlow,phaseAt,compileTraffic,cycle} from '../../architecture/viewer/src/traffic-flow.js'
import assert from 'node:assert/strict'
import {crossings as walkers} from '../../architecture/viewer/src/crosswalk-motion.js'
const b=gunzipSync(readFileSync(new URL('../public/3d/models/Traffic.glb.gz',import.meta.url)))
const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
const list=[]
for(const g of scene.children){
 const o=g.children[0],a=o.instanceMatrix.array
 for(let j=0;j<a.length;j+=16)list.push({x:a[j+12],z:a[j+14],dx:a[j],dz:a[j+2],half:g.name.startsWith('bus')?5.65:2.55})
}
const flow=buildFlow(list)
for(const lane of flow.lanes.filter(l=>l.name==='sejong')){
 assert.deepEqual(lane.gates.map(g=>g.intersection),[0,2])
}
let bad=0,stops=0,exits=0,head=1e5,stuck=0,crossings=0,pedestrians=0
const ns=flow.lanes.filter(l=>l.axis==='ns'),ew=flow.lanes.filter(l=>l.axis==='ew')
let personGap=Infinity, conflicts=0
const walked=new Set(),overlap=new Set()
for(let i=0;i<10800;i++){
 const time=i*.1
 flow.seek(time)
 if(time<2*cycle){
  const crowd=walkers.map(r=>r.at(time))
  for(const [j,a] of crowd.entries()){
   const route=walkers[j]
   if(a.walking){
    const phase=phaseAt(time,route.signal)
    assert.equal(phase[route.axis],'go')
    assert.equal(phase[route.axis==='ns'?'pedNS':'pedEW'],'walk')
    assert.equal(phase[route.axis==='ns'?'pedEW':'pedNS'],'stop')
    walked.add(a.id+'-'+a.reverse)
   }
   for(let k=0;k<j;k++)personGap=Math.min(personGap,Math.hypot(a.x-crowd[k].x,a.z-crowd[k].z))
   for(const b of list){
    const x=a.x-b.x,z=a.z-b.z
    if(!b.fade||Math.abs(x)>7||Math.abs(z)>7)continue
    const u=Math.cos(b.angle),v=Math.sin(b.angle)
    if(Math.abs(x*u+z*v)<b.half+.25&&Math.abs(z*u-x*v)<(b.half>4?1.56:1.22)){
     conflicts++;overlap.add(a.id+' cw'+route.crosswalk+' '+(a.walking?'walk':'wait'))
    }
   }
  }
 }
 for(const row of ns)for(const line of ew)for(const p of row.list){
  const a=list[p.i]
  if(!a.fade)continue
  for(const q of line.list){
   const b=list[q.i]
   if(b.fade&&Math.abs(a.x-b.x)<q.half+1.1&&Math.abs(a.z-b.z)<p.half+1.1)crossings++
  }
 }
 for(const lane of flow.lanes){
  for(const c of lane.list){
   const p=list[c.i],q=list[c.leader]
   if(c.i!==c.leader)head=Math.min(head,(q.s-p.s+lane.loop)%lane.loop-c.length+1.5)
   if(c.prev>p.s){c.exit=(c.exit||0)+1;exits++;c.d=(c.d||[]).concat(time-c.hide)}
   if(p.fade===0&&c.fade>0)c.hide=time
   for(const gate of lane.gates){
    if(p.fade>0&&p.s+c.half>gate.at+.00001&&p.s-c.half<gate.exit&&phaseAt(time,gate.intersection)[lane.axis==='ns'?'pedEW':'pedNS']!=='stop')pedestrians++
    if(c.prev+c.half<=gate.at+.0001&&p.s+c.half>gate.at+.0001&&phaseAt((i-1)*.1,gate.intersection)[lane.axis]!=='go')bad++
   }
   if(p.speed<.001)stops++
   c.prev=p.s;c.fade=p.fade
  }
 }
}
for(const lane of flow.lanes){
 const ds=lane.list.flatMap(c=>c.d||[]).filter(Number.isFinite)
 assert.ok(ds.every(d=>Math.abs(d-1)<.001))
 console.log(lane.name,lane.sign,lane.id,lane.list.length,Math.min(...lane.list.map(c=>c.exit||0)),Math.min(...ds).toFixed(1),Math.max(...ds).toFixed(1))
 stuck+=lane.list.filter(c=>!c.exit).length
}
console.log({stuck,bad,head,stops,exits,crossings,pedestrians})
console.log({personGap,conflicts,overlap,walks:walked.size})
assert.equal(walked.size,114);assert.ok(personGap>.65);assert.equal(conflicts,0)
assert.equal(crossings,0);assert.equal(pedestrians,0)
assert.equal(list.length,258);assert.ok(!bad&&head>1.45&&!stuck&&stops>0&&exits>250)
flow.seek(135.85)
const signature=()=>JSON.stringify(list)
const pose=signature()
flow.seek(7);flow.seek(100);flow.seek(135.85)
assert.equal(pose,signature())
const speed=compileTraffic([{frame:30,speed:16},{frame:60,speed:2}],150,30)
assert.equal(speed.at(30).seconds,1)
assert.equal(speed.at(60).seconds,17)
assert.equal(speed.at(90).seconds,19)
console.log('PASS 1080s simulation and deterministic seeks')
