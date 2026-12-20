import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export function installAccess(dst){
 const src='source/src/',viewer='architecture/viewer/src/'
 const asset=name=>new URL(name,import.meta.url)
 function patch(name,edits){
  const file=join(dst,name)
  let s=fs.readFileSync(file,'utf8')
  for(const [a,b] of edits){
   assert.equal(s.split(a).length,2,'Review access hook '+name+' '+a)
   s=s.replace(a,()=>b)
  }
  fs.writeFileSync(file,s)
 }
 fs.copyFileSync(asset('access.js'),join(dst,src+'access.js'))
 fs.appendFileSync(join(dst,src+'studio.css'),'\n'+fs.readFileSync(asset('access.css'),'utf8'))
 patch('source/index.html',[
  ['<header class="mast">',`<div id="dots-boot" role="status">닷츠 광장을 준비하고 있어요…<button hidden onclick="location.reload()">다시 불러오기</button></div>
<script>setTimeout(()=>{const b=document.querySelector('#dots-boot button');if(b)b.hidden=false},12000)</script>
<header class="mast">`]
 ])
 patch(src+'main.js',[["const city=cityViewer(toast)","const city=cityViewer(toast)\ndocument.getElementById('dots-boot')?.remove()"]])
 patch(src+'city.js',[
  ['export function cityViewer(message){',`import {access,kiosk,guestNote} from './access.js'
export function cityViewer(message){`],
  ['const pending=new Map()',`const pending=new Map()
 let attempt=0,guestCounts=[0,0,0,0],currentSlots=[]
 const ui=access(()=>{
  if(!visible||ready)return
  discard()
  show(true,currentSlots)
 },lite=>{if(ready)port.postMessage({action:'dots:quality',lite})})`],
  ['function fail(text){',`function discard(){
  attempt++
  delete id('city').dataset.ready
  for(const call of calls.values())call.reject(Error('3D 연결이 종료되었습니다.'))
  calls.clear()
  for(const slot of currentSlots)if(slot.memo)slot.setMemo(null)`],
  ["status(true);id('cityProgress')",`}
 function fail(text){
  discard()
  ui.state('error')
  status(true);id('cityProgress')`],
  ['function connect(){',`function connect(event){
  if(event.target!==frame)return`],
  ['if(d.type===\'dots:note-request\'){',`if(wire.port1!==port)return
   if(d.type==='dots:activity'){ui.activity();return}
   if(d.type==='dots:note-request'){
    if(kiosk){guestNote(d.command).then(reply=>wire.port1.postMessage({action:'dots:note-reply',reply}));return}`],
  ['if(embedded&&Array.isArray(d.counts)', 'if((embedded||kiosk)&&Array.isArray(d.counts)'],
  ['try{localStorage.setItem(souvenir','if(kiosk)guestCounts=d.counts;else try{localStorage.setItem(souvenir'],
  ["if(embedded)try{port.postMessage({action:'dots:restore'",`if(kiosk)port.postMessage({action:'dots:restore',counts:guestCounts})
    else if(embedded)try{port.postMessage({action:'dots:restore'`],
  ['ready=true;status(false)',"ready=true;ui.state('ready');ui.quality();status(false)"],
  ['async function create(){',`async function create(){
  const token=++attempt
  ui.state('loading')
  for(const slot of currentSlots)if(slot.media?.file||slot.media?.frames)update(slot)`],
  ['objectURL=URL.createObjectURL','if(token!==attempt)return\n    objectURL=URL.createObjectURL'],
  ["frame.src=objectURL+(query.get('mode')==='3d'?'#'+query.toString():'')","frame.src=objectURL+'#'+ui.query()"],
  ["if(query.get('mode')==='3d')url.search=query.toString()","url.search=ui.query()"],
  ['catch(e){fail(e.message)}','catch(e){if(token===attempt)fail(e.message)}'],
  ['function show(on,slots){','function show(on,slots){\n  currentSlots=slots']
 ])
 patch('source/tools/bridge.js',[
  ['port=e.ports[0]',`port=e.ports[0]
  if(window.dotsLost){port.postMessage({type:'fail',reason:'3D 그래픽 연결이 끊겼습니다.'});return}
  window.addEventListener('dots:lost',()=>port.postMessage({type:'fail',reason:'3D 그래픽 연결이 끊겼습니다.'}))
  let lastInput=-1000
  if(new URLSearchParams(location.protocol==='blob:'?location.hash.slice(1):location.search).get('kiosk')==='1'){
   for(const name of ['pointerdown','pointermove','wheel','keydown','input'])window.addEventListener(name,()=>{
    if(performance.now()-lastInput>400){lastInput=performance.now();port.postMessage({type:'dots:activity'})}
   },{capture:true,passive:true})
  }`],
  ["if(data.action==='stopMoving')","if(data.action==='dots:quality')return viewer?.dotsQuality(data.lite)\n   if(data.action==='stopMoving')"]
 ])
 const flags=`const dotsParams=new URLSearchParams(location.protocol==='blob:'?location.hash.slice(1):location.search)
const guest=dotsParams.get('kiosk')==='1'
`
 patch(viewer+'memo-store.js',[["const database=",flags+"const database="],
  ["if(window.parent===window||location.protocol!=='blob:')","if(window.parent===window&&guest)return {ok:false}\n  if(window.parent===window||(!guest&&location.protocol!=='blob:'))"]])
 patch(viewer+'memo.js',[["import {noteClient}",flags+"import {noteClient}"],["'이 브라우저에만 저장됩니다.'","(guest?'공용 기기 · 임시 보관':'이 브라우저에만 저장됩니다.')"]])
 patch(viewer+'rewards.js',[['const storeKey=',flags+'const storeKey='],['const a=JSON.parse','if(guest)return counts\n  const a=JSON.parse'],['try{localStorage.setItem','if(!guest)try{localStorage.setItem']])
 patch(viewer+'director.js',[['const raw=localStorage.getItem(storageKey)',"const raw=guest?null:localStorage.getItem(storageKey)"],['function persist(){','function persist(){\n  if(guest){saved=false;return}'],['const storageKey=',flags+'const storageKey=']])
 patch(viewer+'seoul.js',[
  ['const renderer=new T.WebGLRenderer',`let lite=new URLSearchParams(location.protocol==='blob:'?location.hash.slice(1):location.search).get('dotsLite')==='1'
 canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault();window.dotsLost=true;window.dispatchEvent(new Event('dots:lost'))
 },{signal})
 const renderer=new T.WebGLRenderer`],
  ['const ratio=Math.min(2,Math.max(1.15','const ratio=lite?Math.min(1,Math.sqrt(1200000/(w*h))):Math.min(2,Math.max(1.15'],
  ['rig(renderer,scene,maxShadow)','rig(renderer,scene,lite?Math.min(1024,maxShadow):maxShadow)'],
  ['if(options.reflections===false)reflections(false);',`if(options.reflections===false)reflections(false);
 if(lite){lowTrees(true);reflections(false)}
 function dotsQuality(next){
  if(lite===next||session)return
  lite=next
  const shadow=lighting.sun.shadow,size=lite?Math.min(1024,maxShadow):maxShadow
  shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(size,size);shadow.needsUpdate=true
  resize();lowTrees(lite);reflections(!lite);requestDraw()
 }`],
  ['walkPresets,sourceFor:', 'dotsQuality,walkPresets,sourceFor:']
 ])
}
