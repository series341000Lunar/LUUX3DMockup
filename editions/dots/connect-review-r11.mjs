// node editions/dots/connect-review-r11.mjs <R11 render directory> <R10 render directory>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {duration,insert,end,interview,eleventhClock} from './connect/r11/program.js'
import {origin} from './connect/r4/timing.js'

const [root,old]=process.argv.slice(2)
assert(root&&old)
const read=(p,d=root)=>JSON.parse(readFileSync(resolve(d,p+'.json'),'utf8'))
const film=read('film-check'),track=read('Connect-the-Dots')
const {frames,actors,fps,start}=read('samples'),base=read('samples',old)
assert.deepEqual([start,fps,frames.length,film.count,actors.length,base.frames.length],[0,30,2775,2775,208,2325])
assert.deepEqual(actors,base.actors)
assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
assert.deepEqual(track.takes.map(t=>t.frames),[635,140,165,90,116,18,108,45,132,48,5,450,100,99,344,280])
assert.deepEqual(track.sun.map(k=>k.frame),[0,1164,1272,1317,1449,1952,2052,2151])
assert(track.sunStep)
const err=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
const loc=m=>m.slice(12,15)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
let n=0,matched=0,cameraError=0,trafficError=0,reportFrames=0,maxStep=0
for(const t of track.takes){
 assert.equal(t.cue,'r11')
 assert.equal(Math.round(origin+t.connectOffset*fps),n)
 for(let i=0;i<t.frames;i++,n++){
  const f=frames[n],time=eleventhClock(t.connectOffset+i/fps)
  const active=n>=insert&&n<end
  const ref=active?insert-1:n<insert?n:n-interview
  assert.equal(time.r11Frame,n);assert.equal(time.r10Frame,ref)
  assert.equal(f.hour,track.sun.findLast(k=>k.frame<=n).hour)
  assert.equal(!!f.report,active,'report '+n)
  const expected=base.frames[ref].trafficSeconds+(n-ref)/fps
  trafficError=Math.max(trafficError,Math.abs(f.trafficSeconds-expected))
  assert.equal(f.face,n>=1030&&n<1502)
  assert.equal(f.selfie,n>=1317&&n<1449)
  assert.equal(f.picture,n>=1380&&n<1449)
  if(active){
   reportFrames++
   for(const k of ['gaze','body','eyes'])assert(f.report[k].length===16&&f.report[k].every(Number.isFinite))
   assert(f.roof.every(v=>!v),'early rooftop '+n)
   if(n>insert)maxStep=Math.max(maxStep,dist(loc(f.camera.matrix),loc(frames[n-1].camera.matrix)))
   continue
  }
  const b=base.frames[ref]
  assert.equal(f.hour,b.hour)
  assert.equal(!!f.burst,!!b.burst)
  assert.equal(f.lights?.length,b.lights?.length)
  assert.deepEqual(f.roof,b.roof)
  assert.equal(f.bronze,b.bronze)
  assert.equal(f.toss.visible,b.toss.visible)
  assert.equal(f.heart.visible,b.heart.visible)
  if(n<1164||n>=1317){
   cameraError=Math.max(cameraError,err(f.camera.matrix,b.camera.matrix),err(f.camera.offset,b.camera.offset),Math.abs(f.camera.fov-b.camera.fov))
   matched++
  }
 }
}
assert(n===duration&&reportFrames===interview)
assert(cameraError<1e-6&&trafficError<1e-6&&maxStep<.02)
const todd=actors.findIndex(x=>x.id===287)
const xs=frames.slice(1216,1272).map(f=>f.matrices[todd][12])
const tail=xs.slice(-12)
assert(Math.max(...tail)-Math.min(...tail)>.017,'Todd must still be moving at the cut')
const result={frames:n,fps,seconds:n/fps,takes:track.takes.length,matched,cameraError,trafficError,reportFrames,maxStep,
 endBounceTravelX:Math.max(...tail)-Math.min(...tail),pass:true}
writeFileSync(resolve(root,'R11-check.json'),JSON.stringify(result,null,2)+'\n')
console.log(result)
