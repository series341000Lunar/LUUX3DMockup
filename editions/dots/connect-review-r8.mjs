// node editions/dots/connect-review-r8.mjs <R8 folder> <R7 folder>
// Inspect the matrices that actually reached the renderer, not just key data.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {eighthClock,last} from './connect/r8/program.js'
import {last as end7} from './connect/r7/program.js'
import {origin,burst,cut,first,second} from './connect/r4/timing.js'

assert(process.argv[2]&&process.argv[3],'Specify R8 and R7 folders')
const hold=1715,morph=1760,blossom=1805
const root=resolve(process.argv[2])
const read=(file,dir=root)=>JSON.parse(readFileSync(resolve(dir,file+'.json'),'utf8'))
const project=read('Connect-the-Dots'),movie=read('film-check')
const {frames,actors,fps,start}=read('samples'),r7=read('samples',resolve(process.argv[3]))
assert.deepEqual([fps,start,frames.length,movie.count,actors.length,project.takes.length],[30,0,2130,2130,208,15])
assert.deepEqual(movie.errors,[]);assert.deepEqual(movie.outside,[])
assert.deepEqual(actors,r7.actors)
assert.equal(project.sunStep,true)
assert.equal(second-first,3*fps)
assert.equal(morph-hold,45)
let n=0
for(const t of project.takes){
 assert.equal(t.cue,'r8')
 assert.equal(Math.round(origin+t.connectOffset*30),n)
 for(let i=0;i<t.frames;i++,n++){
  const clock=eighthClock(t.connectOffset+i/30)
  assert.equal(clock.r8Frame,n)
  assert(Math.abs(clock.r7Frame-Math.min(n,end7))<1e-6)
  assert.equal(frames[n].hour,project.sun.findLast(k=>k.frame<=n).hour)
  assert.equal(!!frames[n].burst,n>=burst&&n<cut)
  assert.equal(frames[n].lights?.length,n>=1584&&n<1850?208:undefined)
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
 const f=frames[i],old=r7.frames[Math.min(i,end7)]
 assert.equal(f.hour,old.hour)
 assert.equal(f.roof.length,6)
 assert(f.roof.every(visible=>visible===(i>=1407)),'roof visibility '+i)
 assert.equal(f.heart.visible,i>=1087&&i<=1108,'heart '+i)
 assert.equal(f.returnLight.visible,i>=1907&&i<=1957,'closing spark '+i)
 assert.equal(f.selfie,i>=1200&&i<=1253)
 if(i>=1407)assert.deepEqual(f.letters.map(x=>x>0),[1436,1444,1451,1459].map(n=>i>=n))
 else assert.equal(f.letters,null)
 assert.equal(f.roofLight.visible,i>=1407&&i<=1505,'roof light '+i)
 assert.equal(f.bronze,i>=1506&&i<=1554,'casting '+i)
 if(i>=976&&i<=1085)assert(f.dust,'no particles '+i)
 if(i>=1805&&i<=1849)assert(f.knot,'missing particle knot '+i)
 if(i<=last){
  assert(cameraDelta(f.camera,old.camera)<1e-6,'camera '+i)
  matched++
 }
 if(i<=end7)for(const key of ['matrices','eyes']){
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
const projection=stage(morph-1)
let cross=0,inner=0
for(const [j,[x,y]] of six.entries()){
 const [u,v]=projection[j]
 cross+=(x-960)*(v-540)-(y-540)*(u-960)
 inner+=(x-960)*(u-960)+(y-540)*(v-540)
}
const spin=-Math.atan2(cross,inner)*180/Math.PI
assert(spin>2&&spin<5&&drift<75)
const reactions=[1417,1432,1447,1462,1477,1492].map((hit,i)=>{
 const wave=hops(hit,hit+13)
 assert(wave.filter(t=>frames[t].jump===i).length===10)
 const icons=Math.max(...wave.map(t=>frames[t].icons))
 assert(icons>=5&&icons<=8)
 return {hit,icons}
})
const armChange=Math.hypot(...sub(frames[1506].arm,frames[1554].arm))
assert(armChange>.2&&err(frames[1554].arm,frames[1555].arm)<.00001)
assert(hops(1522,1551).every(i=>Math.hypot(...sub(frames[i].arm,frames[i+1].arm))<.08))

assert.equal(mark.filter((p,i)=>err(p,six[i])>.001).length,208)
assert(hops(hold,1849).every(i=>eye(i)[1]>eye(i-1)[1]))
assert(maxBump(1609,1849)<5)
const tail=hops(1851,1979)
assert(tail.every(i=>yaw(i)>=yaw(i-1)-1e-8))
assert(Math.abs(yaw(last)-yaw(1850)-1.5)<1e-6)
assert(Math.abs(yaw(1850)-yaw(545))<1e-6)
assert(hops(1959,2129).every(i=>cameraDelta(frames[i].camera,frames[1979].camera)<1e-7))
assert(maxBump(1889,1940)<3)
const moved=hops(140,180).reduce((v,i)=>v+speed(i)/30,0)
assert(Math.abs(moved-.78)<.001)
const vertical=hops(1396,1405).map(i=>xy(i,frames[i].toss.matrix)[0])
const verticalDrift=Math.max(...vertical)-Math.min(...vertical)
assert(verticalDrift<.01,'Toss '+verticalDrift)
const extra=hops(hold,1849).map(i=>yaw(i)-yaw(1607))
assert(Math.abs(extra.at(-1)-111)<.001)
assert.equal(frames[1557].hand.visible,true)
assert(hops(1524,1547).every(i=>frames[i].hand.visible))
const handAt=i=>pos(frames[i].hand.matrix)
const hover=hops(1524,1547).map(i=>Math.hypot(...sub(handAt(i),handAt(i-1))))
assert(Math.min(...hover)>.0001)
const delivery=[frames[1916],frames[1950]].map(f=>pos(f.returnLight.matrix))
assert(Math.hypot(...sub(...delivery))>20)
assert(Math.abs(frames[1979].camera.offset[0]*960+34)<.0001)
assert.equal(project.takes.at(-1).frames,280)
assert.equal(frames[2027].returnLight.visible,false)
assert.equal(matched,2130)
const report={irisStart:1980,wink:2009,closed:[2027,2039],wordmark:[2040,2129],driftUntil180:moved,verticalDrift,orbitDegrees:extra.at(-1),spin,reactions,armChange,roofEntry:1407,
 hand:{reaction:1557,slow:[1524,1547],slowestMetresPerFrame:Math.min(...hover)},
 returnLight:{start:1916,end:1950,delivery},fps,frames:n,takes:project.takes.length,matched,first,second,
 orbit:{degrees:d*199,step:d,deviation},burst:{actors:cast.length,debut,ahead,angle,maxRayErrorMetres:lineError,coverageAnchors,cut},
 selfie:[1200,1253],letters:[1436,1444,1451,1459],sky:{hold,last:morph-1,seconds:(morph-hold)/fps,blossom,
 driftPixels:drift,riseY:[hold,morph-1,blossom,1849].map(i=>eye(i)[1]),largestSpeedStep:maxBump(1609,1849)},
 ending:{arc:yaw(last)-yaw(1850),sweetSpotYaw:yaw(545),lastYaw:yaw(last),largestTypeSpeedStep:maxBump(1889,1940),
 speeds:[1908,1909,1910,1919,1920,1921].map(i=>speed(i))}}
writeFileSync(resolve(root,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report)
