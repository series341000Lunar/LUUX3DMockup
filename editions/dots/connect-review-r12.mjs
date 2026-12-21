// node editions/dots/connect-review-r12.mjs <R12 render directory> <R11 render directory>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {duration,cut as end,interview,trim,twelfthClock} from './connect/r12/program.js'
import {insert} from './connect/r11/program.js'
import {origin} from './connect/r4/timing.js'

const [root,old]=process.argv.slice(2)
assert(root&&old)
const read=(p,d=root)=>JSON.parse(readFileSync(resolve(d,p+'.json'),'utf8'))
const film=read('film-check'),track=read('Connect-the-Dots')
const {frames,actors,fps,start}=read('samples'),base=read('samples',old)
assert.deepEqual([start,fps,frames.length,film.count,actors.length,base.frames.length],[0,30,2475,2475,208,2775])
assert.deepEqual(actors,base.actors)
assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
assert.deepEqual(track.takes.map(t=>t.frames),[635,140,165,90,116,18,108,45,132,48,5,150,100,99,344,280])
assert.deepEqual(track.sun.map(k=>k.frame),[0,1164,1272,1317,1449,1652,1752,1851])
assert(track.sunStep)
const err=(a,b)=>Math.max(...a.map((x,i)=>Math.abs(x-b[i])))
const loc=m=>m.slice(12,15)
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
let n=0,matched=0,cameraError=0,trafficError=0,reportFrames=0,maxStep=0
for(const t of track.takes){
 assert.equal(t.cue,'r12')
 assert.equal(Math.round(origin+t.connectOffset*fps),n)
 for(let i=0;i<t.frames;i++,n++){
  const f=frames[n],time=twelfthClock(t.connectOffset+i/fps)
  const active=n>=insert&&n<end
  const ref=n<end?n:n+trim
  assert.equal(time.r12Frame,n);assert.equal(time.r11Frame,ref)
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
  if(n<1449||n>=end){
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
const x=frames.slice(1449,1502).map(f=>f.performance)
assert(x.every(r=>r?.label==='Baker'&&err(r.cookie,x[0].cookie)<1e-8))
assert(frames.slice(1272,1317).every(f=>f.performance?.label==='Music'))
const panes=frames.slice(insert,end).map(f=>Object.keys(f.report.panels??{}))
const both=panes.filter(keys=>keys.length===7).length
assert(both>=60&&new Set(panes.flat()).size===7,'Two lines and five photos')
assert.equal(frames.slice(0,insert).filter(f=>f.report).length,0)
const result={completeDeckFrames:both,cookieFrames:x.length,armFrames:45,frames:n,fps,seconds:n/fps,takes:track.takes.length,matched,cameraError,trafficError,reportFrames,maxStep,
 endBounceTravelX:Math.max(...tail)-Math.min(...tail),pass:true}
writeFileSync(resolve(root,'R12-check.json'),JSON.stringify(result,null,2)+'\n')
console.log(result)
