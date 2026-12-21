// node editions/dots/connect-review-r5.mjs <R5 folder> <R4 folder>
// Inspect the matrices that actually reached the renderer, not just key data.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {origin,burst,cut,hold,morph,blossom,last,first,second,outputClock} from './connect/r4/timing.js'

assert(process.argv[2]&&process.argv[3],'Specify R5 and R4 folders')
const root=resolve(process.argv[2])
const read=(file,dir=root)=>JSON.parse(readFileSync(resolve(dir,file+'.json'),'utf8'))
const project=read('Connect-the-Dots'),movie=read('film-check')
const {frames,actors,fps,start}=read('samples'),r4=read('samples',resolve(process.argv[3]))
assert.deepEqual([fps,start,frames.length,movie.count,actors.length,project.takes.length],[30,0,1890,1890,208,15])
assert.deepEqual(movie.errors,[]);assert.deepEqual(movie.outside,[])
assert.deepEqual(actors,r4.actors)
assert.equal(project.sunStep,true)
assert.equal(second-first,3*fps)
assert.equal(morph-hold,45)
let n=0
for(const t of project.takes){
 assert.equal(t.cue,'r5')
 assert.equal(Math.round(origin+t.connectOffset*30),n)
 for(let i=0;i<t.frames;i++,n++){
  const clock=outputClock(t.connectOffset+i/30)
  assert.equal(clock.output,n)
  assert.equal(frames[n].hour,project.sun.findLast(k=>k.frame<=n).hour)
  assert.equal(!!frames[n].burst,n>=burst&&n<cut)
  assert.equal(frames[n].lights?.length,n>=1494&&n<1760?208:undefined)
 }
}
assert.equal(n,last+1)
const err=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
const pos=m=>m.slice(12,15)
const eye=i=>pos(frames[i].camera.matrix)
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const unit=a=>a.map(x=>x/Math.hypot(...a))
const dot=(a,b)=>a.reduce((v,q,i)=>v+q*b[i],0)
const mag=m=>Math.hypot(...m.slice(0,3))
const led=[-4.596928175141285,54.13263188736158,2.929773122403157]
const cameraDelta=(a,b)=>Math.max(err(a.matrix,b.matrix),Math.abs(a.fov-b.fov),Math.abs(a.near-b.near))
let matched=0
for(let i=0;i<=last;i++){
 const f=frames[i],old=r4.frames[i]
 assert.equal(f.hour,old.hour)
 assert.equal(f.selfie,i>=1200&&i<=1253)
 if(i>=1407)assert.deepEqual(f.letters.map(x=>x>0),[1419,1422,1425,1428].map(n=>i>=n))
 else assert.equal(f.letters,null)
 if(i<=139||(i>=251&&i<=371)||(i>=463&&i<=885)||(i>=976&&i<=1181)||(i>=1254&&i<=1517)){
  assert(cameraDelta(f.camera,old.camera)<1e-6,'camera '+i)
  matched++
 }
 if(i>=976&&i<1110)for(const key of ['matrices','eyes']){
  for(let j=0;j<actors.length;j++)assert(err(f[key][j],old[key][j])<1e-5,'greeting '+i)
 }
}
const yaw=i=>{const [x,,z]=sub(eye(i),led);return Math.atan2(x,z)*180/Math.PI}
const d=(yaw(744)-yaw(545))/199
let deviation=0
for(let i=546;i<=744;i++)deviation=Math.max(deviation,Math.abs(yaw(i)-yaw(i-1)-d))
assert(deviation<1e-7)
const axis=frames[745].camera.matrix.slice(8,11)
const cast=frames[burst].burst.cast
assert.equal(cast.length,97)
const hero=cast.findIndex(a=>a.hero),real=actors.findIndex(o=>o.id===45)
assert.equal(cast[hero].name,'Dot_Felipe')
const live=i=>frames[i].burst.matrices.flatMap((m,j)=>mag(m)>.01?[j]:[])
const debut=frames.findIndex((f,i)=>f.burst&&live(i).includes(hero))
const ahead=live(debut-1).length
assert(ahead>60)
let angle=0,lineError=0
for(let j=0;j<cast.length;j++){
 const ray=i=>sub(pos(frames[i].burst.matrices[j]),led)
 const direction=unit(ray(cut-1))
 angle=Math.max(angle,Math.acos(Math.min(1,dot(direction,axis)))*180/Math.PI)
 for(let i=burst;i<cut;i++){
  const delta=ray(i),dist=dot(delta,direction)
  if(Math.hypot(...delta)<.001)continue
  lineError=Math.max(lineError,Math.hypot(...sub(delta,direction.map(x=>x*dist))))
 }
}
assert(angle<=45.01&&lineError<.0001)
function xy(i,m){
 const {matrix,fov}=frames[i].camera,p=sub(pos(m),eye(i))
 const a=k=>dot(p,matrix.slice(k,k+3)),s=-540/Math.tan(fov*Math.PI/360)/a(8)
 return [960+s*a(0),540-s*a(4)]
}
const coverageAnchors=[xy(cut-1,frames[cut-1].burst.matrices[hero]),xy(cut,frames[cut].matrices[real])]
const hops=(a,b)=>Array.from({length:b-a+1},(_,j)=>a+j)
const speed=i=>30*Math.hypot(...sub(eye(i),eye(i-1)))
const maxBump=(a,b)=>Math.max(...hops(a,b).map(i=>Math.abs(speed(i)-speed(i-1))))
const stage=i=>frames[i].lights.map(p=>xy(i,Array(12).fill(0).concat(p.slice(0,3))))
const six=stage(hold),mark=stage(blossom)
let drift=0
for(const i of hops(hold,morph-1)){
 const pts=stage(i)
 assert(frames[i].lights.every(p=>p[6]>0))
 for(let j=0;j<208;j++)drift=Math.max(drift,err(pts[j],six[j]))
}
assert(drift<.01)
assert.equal(mark.filter((p,i)=>err(p,six[i])>.001).length,208)
assert(hops(hold,1759).every(i=>eye(i)[1]>eye(i-1)[1]))
assert(maxBump(1519,1759)<3.5)
const tail=hops(1761,1889)
assert(tail.every(i=>yaw(i)>=yaw(i-1)-1e-8))
assert(Math.abs(yaw(last)-yaw(1760)-1.5)<1e-6)
assert(Math.abs(yaw(1760)-yaw(545))<1e-6)
assert(hops(1869,1889).every(i=>cameraDelta(frames[i].camera,frames[1889].camera)<1e-7))
assert(maxBump(1799,1850)<3)
const report={fps,frames:n,takes:project.takes.length,matched,first,second,
 orbit:{degrees:d*199,step:d,deviation},burst:{actors:cast.length,debut,ahead,angle,maxRayErrorMetres:lineError,coverageAnchors,cut},
 selfie:[1200,1253],letters:[1419,1422,1425,1428],sky:{hold,last:morph-1,seconds:(morph-hold)/fps,blossom,
 driftPixels:drift,riseY:[hold,morph-1,blossom,1759].map(i=>eye(i)[1]),largestSpeedStep:maxBump(1519,1759)},
 ending:{arc:yaw(last)-yaw(1760),sweetSpotYaw:yaw(545),lastYaw:yaw(last),largestTypeSpeedStep:maxBump(1799,1850),
 speeds:[1818,1819,1820,1829,1830,1831].map(i=>speed(i))}}
writeFileSync(resolve(root,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report)
