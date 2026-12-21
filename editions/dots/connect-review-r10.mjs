// node editions/dots/connect-review-r10.mjs <render folder> <R9B render folder>
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {tenthClock,previous,duration} from './connect/r10/program.js'
import {origin} from './connect/r4/timing.js'
import {timeB} from './connect/r9/retime.js'
import {previous as source} from './connect/r9/program.js'

const [out,old]=process.argv.slice(2)
assert(out&&old,'Specify R10 and R9B render folders')
const read=(name,dir=out)=>JSON.parse(readFileSync(resolve(dir,name+'.json'),'utf8'))
const film=read('film-check'),track=read('Connect-the-Dots'),base=read('samples',old)
const {frames,actors,fps,start}=read('samples')
assert.deepEqual([start,fps,frames.length,film.count,actors.length,base.frames.length],[0,30,2325,2325,208,2244])
assert.deepEqual(actors,base.actors)
assert.deepEqual(film.errors,[]);assert.deepEqual(film.outside,[])
assert.deepEqual(track.takes.map(t=>t.frames),[635,140,165,90,116,18,108,45,132,48,5,100,99,344,280])
assert.deepEqual(track.sun.map(k=>k.frame),[0,1164,1272,1317,1449,1502,1602,1701])
assert(track.sunStep)
const err=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])))
let count=0,matched=0,cameraError=0,trafficError=0
for(const [j,take] of track.takes.entries()){
 assert.equal(take.cue,'r10')
 assert.equal(Math.round(origin+take.connectOffset*fps),count)
 for(let i=0;i<take.frames;i++,count++){
  const n=count,f=frames[n],clock=tenthClock(take.connectOffset+i/fps),r=previous(n)
  const s=source(timeB(r))
  assert.equal(clock.r10Frame,n)
  assert(Math.abs(clock.r8Frame-s)<1e-6,'clock '+n)
  assert.equal(f.hour,track.sun.findLast(k=>k.frame<=n).hour)
  const elapsed=n<840?Math.max(0,n-90):source(timeB(n+60))-60
  trafficError=Math.max(trafficError,Math.abs(f.trafficSeconds-(track.trafficOrigin+elapsed/fps)))
  assert.equal(!!f.burst,s>=831&&s<886,'breakout '+n)
  assert.equal(f.lights?.length,s>=1584&&s<1850?208:undefined)
  assert.equal(f.roofLight.visible,s>=1407&&s<=1505)
  assert.equal(f.returnLight.visible,s>=1907&&s<=1957)
  assert.equal(f.heart.visible,s>=1087&&s<=1108)
  assert.equal(f.face,n>=1030&&n<1502,'expression '+n)
  assert.equal(f.selfie,n>=1317&&n<1449,'selfie '+n)
  assert.equal(f.picture,n>=1380&&n<1449,'photo '+n)
  assert.equal(f.bronze,s>=1506&&s<=1554)
  if(s>=1407)assert.deepEqual(f.letters.map(x=>x>0),[1436,1444,1451,1459].map(x=>s>=x))
  if(s>=1805&&s<=1849)assert(f.knot)
  if(j===0||j===2||j===3||j>=11){
   const c=base.frames[r].camera
   cameraError=Math.max(cameraError,err(c.matrix,f.camera.matrix),err(c.offset,f.camera.offset),Math.abs(c.fov-f.camera.fov),Math.abs(c.near-f.camera.near))
   matched++
  }
  for(const id of [45,287,215]){
   const k=actors.findIndex(a=>a.id===id)
   if((id===45&&n>=355&&n<550)||(id===287&&n>=1164&&n<1272)||(id===215&&n>=1317&&n<1449)){
    for(const ch of ['matrices','eyes'])assert(Math.hypot(...f[ch][k].slice(0,3))>1e-6,'parked '+id+' '+ch+' '+n)
   }
  }
 }
}
assert.equal(count,duration)
assert(cameraError<1e-6&&trafficError<1e-6)
for(let n=869;n<929;n++)assert(Math.abs(source(timeB(n+61))-source(timeB(n+60))-.1)<1e-6)
const report={frames:count,fps,seconds:count/fps,takes:track.takes.length,actors:actors.length,matched,cameraError,trafficError,
 faceFrames:frames.filter(f=>f.face).length,photoFrames:frames.filter(f=>f.picture).length,slowFrames:60,pass:true}
writeFileSync(resolve(out,'R10-check.json'),JSON.stringify(report,null,2)+'\n')
console.log(report)
