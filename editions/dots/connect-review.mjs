// Check the render, not just the authored keys. Usage: node editions/dots/connect-review.mjs <R2 directory>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {cuts,reference} from './connect/revision/timing.js'

assert(process.argv[2],'Supply the R2 export directory, including 23-29')
const folder=resolve(process.argv[2])
const data=name=>JSON.parse(readFileSync(resolve(folder,name+'.json'),'utf8'))
const show=data('Connect-the-Dots'),clip=data('23-29/Connect-the-Dots')
const {actors,frames,fps,start}=data('samples'),small=data('23-29/samples')
assert.deepEqual([show.fps,show.takes.length,frames.length,actors.length,fps,start],[30,18,1500,208,30,0])
assert.deepEqual([small.fps,small.start,small.frames.length,small.actors.length,clip.trafficOrigin],[30,690,180,192,23])
for(const [i,[a,b,x,y]] of cuts.entries()){
 const take=show.takes[i]
 assert.equal(a,i===0?0:cuts[i-1][1]+1)
 assert.equal(take.cue,'revision')
 assert.equal(take.frames,b-a+1)
 assert.equal(Math.round(630+30*take.connectOffset),a)
 assert.equal(reference(a),x)
 assert.equal(reference(b),y)
}
assert.equal(reference(997),945)
assert.deepEqual(small.actors,actors.slice(0,192))
for(const [i,f] of small.frames.entries()){
 const g=frames[690+i]
 assert.deepEqual(f.camera,g.camera)
 for(const tag of ['matrices','eyes'])assert.deepEqual(f[tag],g[tag].slice(0,192))
}
const id=actors.findIndex(o=>o.id===45)
assert(id>=0)
const scale=m=>Math.hypot(...m.slice(0,3))
const visible=f=>frames[f].matrices.slice(0,192).flatMap((m,i)=>scale(m)>.03*scale(frames[1400].matrices[i])?[actors[i].id]:[])
for(let f=630;f<650;f++)assert.deepEqual(visible(f),f<643?[]:[45])
assert.equal(visible(680).length,192)
function project(f){
 const {camera:c,matrices}=frames[f],m=c.matrix
 const p=matrices[id].slice(12,15).map((v,k)=>v-m[k+12])
 const axis=j=>p.reduce((sum,v,k)=>sum+v*m[j+k],0)
 const pixels=540/(-axis(8)*Math.tan(c.fov*Math.PI/360))
 return [960+pixels*axis(0),540-pixels*axis(4)]
}
const before=project(689),after=project(690)
const delta=Math.hypot(after[0]-before[0],after[1]-before[1])
assert(delta<96)
const gap=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])))
for(const [a,b] of [[348,583],[1479,1499]]){
 for(let f=a+1;f<=b;f++)assert(gap(frames[f].camera.matrix,frames[a].camera.matrix)<1e-8,'Camera hold '+f)
}
for(const [f,v] of frames.entries()){
 assert(v.matrices.length===208&&v.eyes.length===208)
 assert.equal(v.lights?.length,f<1194||f>=1370?undefined:208)
}
const targets=frames[1349].lights.filter(p=>p[6]>0)
assert.equal(new Set(targets.map(p=>p.slice(0,3).join(','))).size,208)
const admiral=actors.findIndex(x=>x.id===1020)
assert(frames[1146].matrices[admiral][13]>17)
for(const prefix of ['','23-29/']){
 const film=data(prefix+'film-check')
 assert.equal(film.count,prefix?180:1500)
 assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
}
const report={fps,frames:frames.length,takes:cuts.length,actorCount:actors.length,
 hero:{solo:[643,649],before,after,deltaPixels:delta},holds:[[348,583],[1479,1499]],
 landing:{start:690,frames:180,matchingTracks:192,matchingCameras:180,matchingEyeTracks:192},
 lights:{from:1194,through:1369,uniqueAt1349:targets.length}}
writeFileSync(resolve(folder,'join.json'),JSON.stringify(report,null,2)+'\n')
console.log('PASS',report)
