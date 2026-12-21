// node editions/dots/connect-review-r9.mjs <R9 or R9B render> <R8 render>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {last,lead,ninthClock,output,previous} from './connect/r9/program.js'
import {timeB,ninthBClock} from './connect/r9/retime.js'
import {origin} from './connect/r4/timing.js'

assert(process.argv[2]&&process.argv[3],'Specify R9 and R8 render folders')
const root=resolve(process.argv[2])
const read=(n,d=root)=>JSON.parse(readFileSync(resolve(d,n+'.json'),'utf8'))
const film=read('film-check'),project=read('Connect-the-Dots')
const {frames,actors,fps,start}=read('samples'),base=read('samples',process.argv[3])
const variant=project.takes[0].cue==='r9b'
const at=variant?timeB:n=>n
const sample=variant?ninthBClock:ninthClock
const slowIn=variant?929:947,slowOut=variant?989:977,rate=variant?.1:.2
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a)
const err=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
const pos=m=>m.slice(12,15)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const eye=i=>pos(frames[i].camera.matrix)
assert.deepEqual([fps,start,last,frames.length,film.count,project.takes.length,actors.length],[30,0,2243,2244,2244,15,208])
assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
assert.deepEqual(actors,base.actors);assert.equal(base.frames.length,2130)
assert.equal(project.sunStep,true)
let total=0,trafficError=0
for(const take of project.takes){
 assert.equal(take.cue,variant?'r9b':'r9')
 assert.equal(Math.round(origin+take.connectOffset*fps),total)
 for(let i=0;i<take.frames;i++,total++){
  const n=total,f=frames[n],s=previous(at(n)),clock=sample(take.connectOffset+i/fps)
  assert(Math.abs(clock.r9Frame-at(n))<1e-6)
  assert(Math.abs(clock.r8Frame-s)<1e-6,'clock '+n)
  const seconds=project.trafficOrigin+s/fps
  trafficError=Math.max(trafficError,Math.abs(f.trafficSeconds-seconds))
  assert(Math.abs(f.trafficSeconds-seconds)<1e-6,'traffic '+n+' '+f.trafficSeconds+' vs '+seconds)
  assert.equal(f.hour,project.sun.findLast(k=>k.frame<=n).hour)
  assert.equal(!!f.burst,s>=831&&s<886)
  assert.equal(f.lights?.length,s>=1584&&s<1850?208:undefined)
  assert.equal(f.roofLight.visible,s>=1407&&s<=1505)
  assert.equal(f.returnLight.visible,s>=1907&&s<=1957)
  assert.equal(f.heart.visible,s>=1087&&s<=1108)
  assert.equal(f.selfie,s>=1200&&s<=1253)
  assert.equal(f.bronze,s>=1506&&s<=1554)
  assert(f.roof.every(on=>on===(s>=1407)))
  if(s>=1407)assert.deepEqual(f.letters.map(x=>x>0),[1436,1444,1451,1459].map(x=>s>=x))
  if(s>=1805&&s<=1849)assert(f.knot,'particle knot '+n)
 }
}
assert.equal(total,last+1)
let maxActor=0,maxCamera=0,matched=0
for(const [old,b] of base.frames.entries()){
 // Non-integer samples in the ramps are compared by interpolation below.
 if(variant&&old>810&&old<885&&(old<857||old>863))continue
 const n=variant&&old>=857&&old<=863?slowIn+(old-857)*10:output(old)
 const f=frames[n]
 assert(Math.abs(previous(at(n))-old)<1e-6)
 matched++
 assert.equal(f.hour,b.hour)
 maxCamera=Math.max(maxCamera,err(f.camera.matrix,b.camera.matrix),err(f.camera.offset,b.camera.offset),
  Math.abs(f.camera.fov-b.camera.fov),Math.abs(f.camera.near-b.camera.near))
 for(const [j,a] of actors.entries()){
  if(a.id>=1010&&a.id<1016&&old>=1407&&old<=1505)continue
  for(const k of ['matrices','eyes'])maxActor=Math.max(maxActor,err(f[k][j],b[k][j]))
 }
 if(b.burst)for(const [j,m] of b.burst.matrices.entries())maxActor=Math.max(maxActor,err(f.burst.matrices[j],m))
}
assert(maxCamera<1e-6&&maxActor<1e-5,'source alignment '+maxCamera+' '+maxActor)
assert(range(0,lead).every(i=>dist(eye(lead),eye(i))<1e-6))
const hero=frames[slowIn].burst.cast.findIndex(a=>a.hero)
const gap=n=>dist(eye(n),pos(frames[n].burst.matrices[hero]))
assert.equal(slowOut-slowIn,(variant?2:1)*fps)
for(let i=slowIn+1;i<=slowOut;i++){
 assert(Math.abs(previous(at(i))-previous(at(i-1))-rate)<1e-6)
 assert(gap(i)<gap(i-1)&&dist(eye(i),eye(i-1))>0)
}
assert.equal(previous(at(slowOut+1))-previous(at(slowOut)),variant?2.5:1)
if(variant){
 assert.equal(matched,2063)
 for(let n=899;n<=1000;n++){
  assert(at(n+1)>at(n))
  if(n<=900||n>=999)assert.equal(at(n),n)
  const s=previous(at(n)),i=Math.floor(s),u=s-i
  const m=base.frames[i].camera.matrix,b=base.frames[i+1].camera.matrix
  assert(err(eye(n),pos(m).map((x,j)=>x+(b[j+12]-x)*u))<1e-6,'B camera '+n)
 }
}
const star=n=>pos(frames[n].roofLight.matrix)
const reactions=[1417,1432,1447,1462,1477,1492].map((x,i)=>{
 const hit=output(x),crown=frames[hit].crowns[i],contact=star(hit)
 const gap=dist(crown,contact)
 assert(Math.abs(gap-.245)<1e-4&&contact[1]>crown[1])
 const before=star(hit-1)[1]-contact[1],after=star(hit+1)[1]-contact[1]
 assert(before>.4&&after>.4,'missing bounce '+hit)
 const icons=Math.max(...range(hit,hit+13).map(n=>frames[n].icons))
 assert(icons>=5&&icons<=8)
 assert.equal(range(hit,hit+13).filter(n=>frames[n].jump===i).length,10)
 if(i<5)for(const n of range(hit+1,hit+14)){
  const g=star(n+1)[1]-2*star(n)[1]+star(n-1)[1]
  assert(Math.abs(g+8*4.06/225)<1e-5,'ballistic arc '+n)
 }
 return {hit,icons,gap,down:before,up:after}
})
assert(frames[1671].hand.visible)
assert(dist(frames[1620].arm,frames[1668].arm)>.2)
const report={fps,frames:total,seconds:total/fps,takes:project.takes.length,
 intro:{black:[0,29],fade:[30,89],originalStart:lead},slow:{slowIn,slowOut,rate,heroGap:[gap(slowIn),gap(slowOut)]},
 mapping:{matched,maxActor,maxCamera,trafficError},reactions,
 sky:{hold:output(1715),blossom:output(1805)},ending:{period:output(1950),wink:output(2009),
 irisClosed:output(2027),wordmarkStart:output(2040),wordmarkHold:output(2076)}}
writeFileSync(resolve(root,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report)
