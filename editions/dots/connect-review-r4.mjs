// node editions/dots/connect-review-r4.mjs <R4 folder> <R3 folder>
// Inspect the matrices that actually reached the renderer, not just key data.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {origin,burst,cut,resume,hold,morph,blossom,last,first,second,outputClock,shifted} from './connect/r4/timing.js'

assert(process.argv[2]&&process.argv[3],'Specify R4 and R3 folders')
const root=resolve(process.argv[2])
const read=(file,dir=root)=>JSON.parse(readFileSync(resolve(dir,file+'.json'),'utf8'))
const project=read('Connect-the-Dots'),movie=read('film-check')
const {frames,actors,fps,start}=read('samples'),r3=read('samples',resolve(process.argv[3]))
assert.deepEqual([fps,start,frames.length,movie.count,actors.length,project.takes.length],[30,0,1890,1890,208,15])
assert.deepEqual(movie.errors,[]);assert.deepEqual(movie.outside,[])
assert.deepEqual(actors,r3.actors)
assert.equal(project.sunStep,true)
assert.equal(second-first,3*fps)
assert.equal(morph-hold,45)
let n=0
for(const t of project.takes){
 assert.equal(t.cue,'r4')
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
assert(cameraDelta(frames[545].camera,r3.frames[510].camera)<1e-6)
assert(cameraDelta(frames[744].camera,r3.frames[584].camera)<1e-6)
const yaw=i=>{const [x,,z]=sub(eye(i),led);return Math.atan2(x,z)*180/Math.PI}
const d=(yaw(744)-yaw(545))/199
let deviation=0
for(let i=546;i<=744;i++)deviation=Math.max(deviation,Math.abs(yaw(i)-yaw(i-1)-d))
assert(deviation<1e-7)
const ref=r3.frames[584].camera
const axis=ref.matrix.slice(8,11)
for(let i=745;i<cut;i++){
 assert(err(frames[i].camera.matrix.slice(0,12),ref.matrix.slice(0,12))<1e-7)
 assert.equal(frames[i].camera.fov,ref.fov)
 if(i>burst)assert(dot(unit(sub(eye(i),eye(i-1))),axis)>.999999)
}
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
const covered=[xy(cut-1,frames[cut-1].burst.matrices[hero]),xy(cut,frames[cut].matrices[real])]
assert(covered.every(p=>Math.hypot(p[0]-960,p[1]-540)<.1))
let maxCamera=0,maxActor=0,matched=0
for(let i=814;i<1680;i++){
 const f=frames[shifted(i)],g=r3.frames[i]
 maxCamera=Math.max(maxCamera,cameraDelta(f.camera,g.camera))
 for(const tag of ['matrices','eyes']){
  for(let j=0;j<actors.length;j++)maxActor=Math.max(maxActor,err(f[tag][j],g[tag][j]))
 }
 matched++
}
assert(maxCamera<1e-7&&maxActor<1e-5,'R3 alignment '+maxCamera+' '+maxActor)
const points=f=>frames[f].lights.map(p=>p.slice(0,3))
const six=points(hold)
assert.equal(new Set(six.map(p=>p.join())).size,208)
for(let i=hold;i<morph;i++){
 assert.deepEqual(points(i),six)
 assert(frames[i].lights.every(p=>p[6]>0))
}
const destinations=points(blossom)
const changed=destinations.filter((p,i)=>err(p,six[i])>.001).length
assert.equal(changed,208)
assert.equal(new Set(destinations.map(p=>p.join())).size,208)
for(let i=0;i<208;i++)assert(err(destinations[i],r3.frames[1505].lights[i].slice(0,3))<1e-6)
const report={fps,frames:n,takes:project.takes.length,first,second,orbit:{degrees:d*199,step:d,deviation},
 burst:{actors:cast.length,debut,ahead,angle,maxRayErrorMetres:lineError,covered,cut},
 follow:{resume,matched,maxCamera,maxActor},sky:{hold,last: morph-1,seconds:(morph-hold)/fps,blossom,changed}}
writeFileSync(resolve(root,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report)
