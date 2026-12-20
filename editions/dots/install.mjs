// Applied to an isolated copy of the standard build. Match each hook exactly once.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
import {installLocale} from './locale/install.mjs'
import {installTour} from './tour/install.mjs'
import {installHome} from './experience/install.mjs'
import {installAccess} from './access/install.mjs'

export function installDots(dst){
 const assets=fileURLToPath(new URL('.',import.meta.url))
 const viewer=join(dst,'architecture/viewer/src')
 for(const file of ['hover-population.json','hover.js','popup.js','popup-craft.js','popup-cast.js','popup-cast.json','popup-print.json','popup-poses.json','popup-light.js','prizes.json','keycap.js','rewards.js','rewards.css','creator-board.js','creator-board.json','memo.js','memo-paint.js','memo-shapes.js','memo-project.js','memo-store.js','memo.css'])fs.copyFileSync(join(assets,file),join(viewer,file))
 fs.copyFileSync(join(assets,'memo-store.js'),join(dst,'source/src/memo-store.js'))
 const file=join(viewer,'stats.json')
 const stats=JSON.parse(fs.readFileSync(file))
 stats.People=JSON.parse(fs.readFileSync(join(assets,'stats.json')))
 const building=join(dst,'source/public/3d/models/Donga.glb.gz')
 const event=JSON.parse(fs.readFileSync(join(assets,'donga-stats.json')))
 assert.equal(createHash('sha256').update(fs.readFileSync(building)).digest('hex'),event.original,
  'Regular Donga changed. Rebuild the Dots frame with architecture/tools/event-frame.mjs.')
 const street=join(dst,'source/public/3d/models/Streets.glb.gz')
 const yi=JSON.parse(fs.readFileSync(join(assets,'yi-stats.json')))
 const variant=fs.readFileSync(join(assets,'Streets.glb.gz'))
 assert.equal(createHash('sha256').update(fs.readFileSync(street)).digest('hex'),yi.regular.sha256,'Rebuild Yi from current Streets')
 assert.equal(createHash('sha256').update(variant).digest('hex'),yi.event.sha256,'Stale event Streets')
 const {triangles,drawnTriangles,bytes}=yi.event
 stats.Streets={triangles,drawnTriangles,bytes}
 fs.writeFileSync(street,variant)
 stats.Donga=event.stats
 fs.copyFileSync(join(assets,'Donga.glb.gz'),building)
 fs.writeFileSync(file,JSON.stringify(stats))
 fs.copyFileSync(join(assets,'People.glb.gz'),join(dst,'source/public/3d/models/People.glb.gz'))
 fs.cpSync(join(assets,'walk-views'),join(dst,'source/public/3d/assets/views'),{recursive:true})
 function patch(file,edits){
  const path=join(dst,file)
  let s=fs.readFileSync(path,'utf8')
  for(const [a,b] of edits){
   assert.equal(s.split(a).length,2,'Review event hook in '+file+' '+a)
   s=s.replace(a,()=>b)
  }
  fs.writeFileSync(path,s)
 }
 patch('architecture/viewer/src/seoul.js',[
  ["import * as T from 'three';","import * as T from 'three';\nimport {makeHover} from './hover.js';\nimport {makePopup} from './popup.js';\nimport {rewardBooth} from './rewards.js';\nimport {makeNotes} from './memo.js';"],
  ['const context=contextStyle(', 'const popScene=await makePopup(groups.People,lighting.night);\n let memo=null;\n const prizes=rewardBooth({camera,canvas,signal,stopMoving});\n const hover=makeHover(groups.People,lighting.night);\n const context=contextStyle('],
  ['gallery:[-85,-51,-22,30,-44]','memo:[39.3428,33.8988,39.8728,2.47,27.7516],keycaps:[46.40,34.366,47.37,1.97,29.876],creator:[53.4725,33.8121,52.2964,.831,32.9017],gallery:[-85,-51,-22,30,-44]'],
  ['camera.fov=shot?.fov??64',"camera.fov=shot?.fov??(id==='creator'?49:id==='memo'?72:64)"],
  ['if(options.simple)monochrome(true);',`memo=makeNotes({groups,screens,settings,mapping,hotel,patterns,show,refreshFacades,requestDraw,notify,signal,canvas,camera,controls,manual,stopMoving,view,walking,walkTo,night:lighting.night});
 if(options.simple)monochrome(true);`],
  ["function format(key,frame=false){","function format(key,frame=false){memo?.restore('Donga');"],
  ["function guide(on){","function guide(on){memo?.restore('Donga');"],
  ["function kMedia(on){","function kMedia(on){memo?.restore('Koreana');"],
  ["function grid(id,img=null){","function grid(id,img=null){memo?.restore(id);"],
  ["function clearScreen(id){","function clearScreen(id){memo?.restore(id);"],
  ["async function toggleMovie(id){","async function toggleMovie(id){memo?.restore(id);"],
  ["session={eye,sequence,x,y","memo?.begin();session={eye,sequence,x,y"],
  ['walk(performance.now());','walk(performance.now());prizes.update(!!foot&&!!groups.People?.visible&&!session&&!ratio&&!memo?.open);memo?.update(!!foot,!!(session||prizes.open));if(memo?.live(now))dirty=true;'],
  ['if(session)return false;','if(session||prizes.open||memo?.open)return false;'],
  ["if(action==='begin'){","if(action==='begin'){prizes.update(false);"],
  ['const performing=onAir.active;', 'const performing=onAir.active||hover.active||memo?.playing;'],
  ['if(performing)onAir.live(now);','if(performing)onAir.live(now);if(hover.active){hover.live(now);popScene?.live(now)}'],
  ['onAir.movie(time);','onAir.movie(time);hover.movie(time);popScene?.movie(time);memo?.movie(time);'],
  ['onAir.restore();','onAir.restore();hover.restore();popScene?.restore();memo?.end();'],
  ['return {onAir,walking,walkTo,stick','return {memo,setHoverActive(on){hover.setActive(on);memo?.setVisible(on);if(on)requestDraw();else memo?.close()},onAir,walking,walkTo,stick']
 ])
 patch('architecture/viewer/index.html',[
  ['<option value="gallery">','<option hidden value="popup">닷생본부 팝업</option><option value="memo">작심삼일 반품센터</option><option value="keycaps">닷츠 키링 뽑기</option><option value="creator">제작자 입간판</option><option value="gallery">']
 ])
 patch('architecture/viewer/src/main.js',[
  ["openStudioView(api,params.get('studio'));",`openStudioView(api,params.get('studio'));
 if(['keycaps','creator','entrance','memo'].includes(params.get('studio'))){api.walking(true);api.walkTo(params.get('studio')==='entrance'?'popup':params.get('studio'))}\n if(params.get('studio')==='popup'){
  api.freeCamera();api.camera.up.set(0,1,0);api.camera.position.set(60.347,39.1,51.16)
  api.controls.target.set(33.58,1.11,29.95);api.camera.lookAt(api.controls.target)
  api.camera.fov=Math.min(85,360/Math.PI*Math.atan(Math.tan(22.8*Math.PI/180)*Math.max(1,1.25/api.camera.aspect)))
  api.camera.updateProjectionMatrix();api.controls.update();api.requestDraw()
 }`]
 ])
 patch('architecture/viewer/src/walk-map.js',[
  ['const exhibit=groups.Donga?',`const pop=groups.People?.getObjectByName('Dotsaeng Plaza')
 const popCos=Math.cos(.086),popSin=Math.sin(.086)
 function popupBlocked(x,z){
  if(!pop?.visible||!groups.People.visible||x<1||x>65||z<17||z>44)return false
  const u=x*popCos+(z-28.63)*popSin,v=(z-28.63)*popCos-x*popSin
  for(const [a,b,w,d,c,s,r] of pop.userData.walls){
   const dx=Math.max(0,Math.abs((u-a)*c-(v-b)*s)-w+r)
   const dz=Math.max(0,Math.abs((u-a)*s+(v-b)*c)-d+r)
   if(dx*dx+dz*dz<(r+.28)**2)return true
  }
  return false
 }
 const exhibit=groups.Donga?`],
  ['function sample(x,z,last=0){','function sample(x,z,last=0){\n  if(popupBlocked(x,z))return null']
 ])
 // The file:// viewer is a sandboxed Blob. Only persist the four virtual
 // souvenir counts through Studio's existing private MessageChannel.
 patch('source/tools/bridge.js',[
  ['active=next','active=next;viewer.setHoverActive(next)'],
  ['port.onmessage=({data})=>{',`window.addEventListener('dots:save',e=>port.postMessage({type:'dots:save',counts:e.detail}))
  window.addEventListener('dots:note-request',e=>port.postMessage({type:'dots:note-request',command:e.detail}))
  port.onmessage=({data})=>{
   if(data.action==='dots:note-reply'){
    window.dispatchEvent(new CustomEvent('dots:note-reply',{detail:data.reply}))
    return
   }
   if(data.action==='dots:restore'){
    window.dispatchEvent(new CustomEvent('dots:restore',{detail:data.counts}))
    return
   }`]
 ])
 patch('source/src/city.js',[
  ["export function cityViewer(message){","import {noteStorage} from './memo-store.js'\nexport function cityViewer(message){"],
  ['port.onmessage=({data:d})=>{',`const souvenir='luux.plaza.keycaps.1'
  port.onmessage=({data:d})=>{
   if(d.type==='dots:note-request'){
    if(embedded)noteStorage(d.command).then(reply=>wire.port1.postMessage({action:'dots:note-reply',reply}))
    return
   }
   if(d.type==='dots:save'){
    if(embedded&&Array.isArray(d.counts)&&d.counts.length===4&&d.counts.every(n=>Number.isSafeInteger(n)&&n>=0)){
     try{localStorage.setItem(souvenir,JSON.stringify(d.counts))}catch{}
    }
    return
   }`],
  ["if(d.type==='ready'){",`if(d.type==='ready'){
    if(embedded)try{port.postMessage({action:'dots:restore',counts:JSON.parse(localStorage.getItem(souvenir))})}catch{}`]
 ])
 installHome(dst)
 installAccess(dst)
 installTour(dst)
 installLocale(dst)
}
