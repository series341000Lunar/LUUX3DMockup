// Check an actual R3 film export. A second argument enables matched R2 tests.
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {hours,last,masterClock,launch} from './connect/r3/timing.js'

assert(process.argv[2],'Supply the R3 export directory')
const root=resolve(process.argv[2])
const read=(file,dir=root)=>JSON.parse(readFileSync(resolve(dir,file+'.json'),'utf8'))
const project=read('Connect-the-Dots'),film=read('film-check')
const {frames,actors,start,fps}=read('samples')
assert.deepEqual([fps,start,frames.length,actors.length,film.count],[30,0,1680,208,1680])
assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
assert.deepEqual(project.sun,hours);assert.equal(project.sunStep,true)
const first=[0,470,670,790,810,856,972,990,1035,1080,1134,1182,1187,1287,1326,1550]
assert.equal(project.takes.length,first.length)
const err=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
const pos=m=>m.slice(12,15),size=m=>Math.hypot(...m.slice(0,3))
const sub=(a,b)=>a.map((x,i)=>x-b[i]),distance=(a,b)=>Math.hypot(...sub(a,b))
const get=id=>actors.findIndex(a=>a.id===id),hero=get(45)
const flight=f=>pos(frames[f].matrices[hero])
const eye=f=>pos(frames[f].camera.matrix)
function pixel(f,p){
 const {matrix:m,fov}=frames[f].camera
 const v=sub(p,pos(m)),coord=j=>v.reduce((n,x,i)=>n+x*m[j+i],0)
 const scale=-540/Math.tan(fov*Math.PI/360)/coord(8)
 return [960+scale*coord(0),540-scale*coord(4)]
}
let n=0
for(const [i,take] of project.takes.entries()){
 assert.equal(n,first[i]);assert.equal(take.cue,'r3')
 assert.equal(Math.round(launch+30*take.connectOffset),n)
 for(let i=0;i<take.frames;i++,n++){
  const {master,revision}=masterClock(take.connectOffset+i/30)
  assert.equal(master,n)
  if(n<1187||n>=1287)assert.equal(revision,n-(n<1187?120:180))
  const f=frames[n]
  assert.equal(f.hour,hours.findLast(q=>q.frame<=n).hour,'Sun at M'+n)
  assert.equal(f.matrices.length,208);assert.equal(f.eyes.length,208)
  assert.equal(f.lights?.length,n>=1374&&n<1550?208:undefined)
 }
}
assert.equal(n,last+1)
const active=f=>frames[f].matrices.slice(0,192).flatMap((m,i)=>size(m)>.03*size(frames[1600].matrices[i])?[actors[i].id]:[])
for(let f=750;f<770;f++)assert.deepEqual(active(f),f<763?[]:[45])
assert.equal(active(800).length,192)
const jumps=[789,809].map(i=>distance(pixel(i,flight(i)),pixel(i+1,flight(i+1))))
assert(jumps[0]<150&&jumps[1]<1,'Check handoff '+jumps)
const points=frames.flatMap((f,i)=>f.toss?.visible?[i]:[])
assert(points.length>=80&&points[0]>=1187&&points.at(-1)<1287)
const catches=[1206,1226,1246,1268].map((f,i)=>{
 const star=pos(frames[f].toss.matrix)
 const centres=[1000,1001,1002,1003].map(id=>pos(frames[f].matrices[get(id)]))
 const gaps=centres.map(c=>distance(c,star))
 assert.equal(gaps.indexOf(Math.min(...gaps)),i,'Toss receiver at '+f)
 assert(star[1]>centres[i][1])
 const xy=pixel(f,star)
 assert(xy[0]>0&&xy[0]<1920&&xy[1]>0&&xy[1]<1080)
 return {frame:f,receiver:actors[get(i+1000)].name,xy}
})
const centre=[-4.596928175141285,54.13263188736158,2.929773122403157]
const angle=f=>Math.atan2(eye(f)[0]-centre[0],eye(f)[2]-centre[2])*180/Math.PI
const turn=angle(1505)-angle(1397)
assert(turn>40&&turn<56,'Rise angle '+turn)
const transition=distance(eye(1392),eye(1393))
assert(transition<6,'Reverse shot jump '+transition)
for(let i=1398;i<=1505;i++)assert(eye(i)[1]>=eye(i-1)[1]-.00001,'Descent at '+i)
for(const [start,end] of [[1505,1549],[1659,1679]]){
 for(let f=start+1;f<=end;f++)assert(err(frames[f].camera.matrix,frames[start].camera.matrix)<1e-7,'Camera hold '+f)
}
const targets=frames[1529].lights.filter(q=>q[6]>0)
assert.equal(new Set(targets.map(p=>p.slice(0,3).join(','))).size,208)
let reference=null
if(process.argv[3]){
 const old=read('samples',resolve(process.argv[3]))
 assert.deepEqual(old.actors,actors)
 let worst=0,count=0
 for(const [a,b] of [[0,349],[670,1066],[1107,1145],[1370,1499]]){
  for(let r=a;r<=b;r++){
   const cam=frames[r+(r<=1066?120:180)].camera,src=old.frames[r].camera
   worst=Math.max(worst,err(cam.matrix,src.matrix),Math.abs(cam.fov-src.fov))
   count++
  }
 }
 assert(worst<1e-6,'R2 camera drift '+worst)
 reference={matchedCameras:count,worst}
}
const report={fps,frames:n,takes:first.length,hours,activeSolo:[763,769],jumps,catches,turn,transition,
 starCount:targets.length,eyeFrom:eye(1397),eyeTo:eye(1505),reference}
writeFileSync(resolve(root,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS R3',report)
