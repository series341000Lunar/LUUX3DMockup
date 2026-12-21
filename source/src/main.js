import {movie} from './movie.js'
import {filmPanel} from './film-panel.js'
import {Zip,ZipPassThrough} from 'three/addons/libs/fflate.module.js'
import {applyIcons,icon} from './icons.js'
import {asset,embedded,source,geometry,fullPhoto,dropFull,fromFile,free} from './assets.js'
import {compose,newCache,release,defaultView} from './projection.js'
import sizes from './dimensions.json'
import {setupSlots} from './slots.js'
import {cityViewer} from './city.js'
import {sharedSignage} from './shared-signage.js'
const $=id=>document.getElementById(id)
const all=sel=>Array.from(document.querySelectorAll(sel))
const frame=$('viewport'),canvas=$('proof')
const params=new URLSearchParams(location.search)
const shots={
 front:['Front','낮','정면','Front'],
 sweet:['Sweet Spot','낮','스윗스팟 낮','Sweet_Day'],
 sweetDusk:['Sweet Spot','초저녁','스윗스팟 초저녁','Sweet_Dusk'],
 sweetNight:['Sweet Spot','밤','스윗스팟 밤','Sweet_Night'],
 back:['Back','낮','후면','Back'],
 backNight:['Back','밤','후면 밤','Back_Night']
}
const ids=Object.keys(shots)
const next=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const custom=new Map(),caches=newCache()
let toastId=0
function toast(message){
 clearTimeout(toastId)
 $('toast').textContent=message;$('toast').hidden=false
 toastId=setTimeout(()=>$('toast').hidden=true,3300)
}
const city=cityViewer(toast)
let route='',initialized=null,scene=null,serial=0,anim=0,view=defaultView()
let selected=Object.hasOwn(shots,params.get('view'))?params.get('view'):'front'
let original=false,saving=false,stop=false,lastURL=null,drag=null
let grade=1,priorGrade=1
const gradeFor=key=>key==='sweetNight'&&!custom.has(key)&&(slots[0].memo||slots[0].media)&&slots[0].settings.enabled?grade:0
function gradeControls(){
 $('gradeControls').hidden=selected!=='sweetNight'||custom.has(selected)||$('transparent').checked||!(slots[0].memo||slots[0].media)||!slots[0].settings.enabled
 $('nightGrade').value=Math.round(grade*100)
 $('gradeValue').textContent=Math.round(grade*100)+'%'
 $('gradeToggle').textContent=grade>0?'보정 전':'보정 켜기'
 $('gradeToggle').setAttribute('aria-pressed',String(grade===0))
 $('nightGrade').setAttribute('aria-valuetext',Math.round(grade*100)+'퍼센트')
}
const slots=setupSlots($('slots'),draw,toast,city.update,(s,op)=>shared.control(s,op))
let syncing=false
const shared=sharedSignage(city,slots,toast,()=>route==='legacy'&&!saving&&!syncing)
function showDetails(){
 gradeControls()
 const adjusted=custom.get(selected)
 const {width,height}=sizeOf(selected)
 $('photoLabel').textContent=shots[selected][0]
 $('photoTime').textContent=shots[selected][1]
 $('backgroundInfo').textContent=adjusted?.name||width+' × '+height+' · 3:2'
 $('backgroundInfo').title=adjusted?.name||''
 $('restorePlate').hidden=!adjusted
 $('native').textContent='사진 원본 · '+width+' × '+height
 const shot=Array.from($('shots').children)
 for(const el of shot)el.setAttribute('aria-current',String(el.dataset.shot===selected))
 const current=shot.find(el=>el.dataset.shot===selected),host=$('shots')
 if(current&&host.scrollWidth>host.clientWidth)host.scrollTo({left:current.offsetLeft-host.offsetLeft+(current.offsetWidth-host.clientWidth)/2,behavior:'smooth'})
}
function sizeOf(key){
 const p=custom.get(key)
 if(!p)return sizes[key]
 const unit=Math.max(1,Math.floor(Math.min(p.width/3,p.height/2)))
 return {width:unit*3,height:unit*2}
}
function getView(){
 const hash=location.hash.slice(1).toLowerCase()
 if(hash==='home')return 'home'
 const key=hash||params.get('mode')
 return key==='legacy'?'legacy':key==='3d'||key==='city'?'city':'home'
}
function navigate(key){
 if(saving)return
 const hash=key==='city'?'3d':key
 if(location.hash==='#'+hash)return display()
 location.hash=hash
}
async function display(){
 const page=getView()
 if(saving){return}
 const was=route
 route=page;document.body.dataset.page=page
 for(const key of ['home','legacy','city'])$(key).hidden=key!==page
 $('modes').hidden=$('goHome').hidden=page==='home'
 $('full').hidden=page==='home'||!document.fullscreenEnabled
 for(const el of all('#modes [data-go]'))el.setAttribute('aria-pressed',String(el.dataset.go===page))
 document.title=page==='home'?'Signage Studio':page==='legacy'?'Signage Studio · 레거시':'Signage Studio · 3D'
 if(page!=='legacy'&&was==='legacy'){
  shared.leave()
  cancelAnimationFrame(anim);anim=0
 }
 if(page!=='home')window.scrollTo(0,0)
 city.show(page==='city',slots)
 if(page!=='legacy')return
 if(!embedded&&location.protocol==='file:'){
  $('loading').textContent='오프라인용 LUUX_Studio.html을 열어 주세요.';return
 }
 syncing=true
 $('loading').hidden=false
 setEnabled(false)
 try{
  initialized??=Promise.all(slots.map(s=>s.replace(null,'sample',false)))
  await initialized
  if(route!=='legacy')return
  if(await shared.read())compare(false)
 }catch(e){toast(e.message)}
 finally{syncing=false}
 if(route!=='legacy')return
 if(!scene||scene.id!==selected)await select(selected)
 else{
  $('loading').hidden=true;setEnabled(true)
  fitCanvas();draw()
 }
}
async function select(id,keep=false){
 if(!Object.hasOwn(shots,id))return
 const token=++serial
 const previous=scene?.id||'front'
 selected=id
 $('loading').hidden=false
 if(!keep){view=defaultView();compare(false)}
 showDetails();setEnabled(false)
 try{
  const [photo,map]=await Promise.all([source('photos/'+id+'.webp'),geometry(id)])
  if(token!==serial)return
  scene={id,photo,map}
  release(caches)
  fitCanvas()
  paint()
  $('loading').hidden=true
  $('legacy').dataset.ready=id
 }catch(e){
  if(token!==serial)return
  toast(e.message)
  if(scene){selected=previous;showDetails();$('loading').hidden=true}
  else $('loading').textContent=e.message
 }finally{if(token===serial)setEnabled(!!scene)}
}
function setEnabled(enabled){
 for(const id of ['save','batch','photoPopup'])$(id).disabled=!enabled
}
function fitCanvas(){
 const stage=$('stage'),r=stage.getBoundingClientRect()
 if(!r.width||!r.height)return
 const size=Math.max(1,Math.floor(Math.min(r.width/3,r.height/2)))
 frame.style.width=size*3+'px';frame.style.height=size*2+'px'
 const real=Math.min(Math.max(1,Math.round(size*Math.max(1.3,devicePixelRatio))),1024)
 if(canvas.width!==real*3||canvas.height!==real*2){
  canvas.width=real*3;canvas.height=real*2;draw()
 }
}
function plate(key,fallback){return custom.get(key)?.img||fallback}
function paint(){
 if(route!=='legacy'||!scene||!canvas.width||syncing)return
 if(selected==='sweetNight')gradeControls()
 const pic=plate(scene.id,scene.photo)
 compose(canvas,pic,scene.map,shared.layers(),view,{cache:caches,original,transparent:!original&&$('transparent').checked,grade:gradeFor(scene.id)})
 if(!original)shared.tick()
 frame.classList.toggle('alpha',!original&&$('transparent').checked)
 canvas.classList.toggle('canpan',view.zoom>1.0001)
 $('zoomText').textContent=Math.round(100*view.zoom)+'%'
 $('smaller').disabled=view.zoom<=1.0001;$('larger').disabled=view.zoom>=9.999
 for(const s of slots)s.transport()
}
function draw(){
 if(anim||saving||route!=='legacy')return
 anim=requestAnimationFrame(()=>{
  anim=0
  try{paint()}catch(e){console.error(e);toast(e.message);return}
  if(!original&&slots.some(s=>s.settings.enabled&&s.media?.video&&!s.media.video.paused)&&!document.hidden)draw()
 })
}
function compare(on){
 original=!!on
 $('compare').setAttribute('aria-pressed',String(on));$('originalHint').hidden=!on;draw()
}
function captureView(z,x=.5,y=.5){
 const nextZoom=clamp(z,1,10),scale=nextZoom/view.zoom
 const limit=(nextZoom-1)*.5
 const changed=(a,b)=>clamp((a-.5)*(1-scale)+b*scale,-limit,limit)
 view={zoom:nextZoom,panX:changed(x,view.panX),panY:changed(y,view.panY)}
 draw()
}
function motion(){
 const pointers=new Map()
 const point=e=>{
  const r=canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height}
 }
 canvas.onwheel=e=>{
  e.preventDefault();if(saving)return
  const p=point(e)
  captureView(view.zoom*Math.exp(-e.deltaY*.0016),p.x,p.y)
 }
 const baseline=()=>{
  const [a,b]=[...pointers.values()]
  drag=a&&b?{dist:Math.hypot(a.x-b.x,(a.y-b.y)*2/3),x:(a.x+b.x)/2,y:(a.y+b.y)/2,view:{...view}}:a?{...a,view:{...view}}:null
 }
 canvas.onpointerdown=e=>{
  if(e.button!==0||saving)return
  canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,point(e));baseline()
 }
 canvas.onpointermove=e=>{
  if(!drag||!pointers.has(e.pointerId)||saving)return
  pointers.set(e.pointerId,point(e))
  const [a,b]=[...pointers.values()]
  const x=b?(a.x+b.x)/2:a.x,y=b?(a.y+b.y)/2:a.y
  view={...drag.view}
  if(b)captureView(drag.view.zoom*Math.hypot(a.x-b.x,(a.y-b.y)*2/3)/Math.max(.0001,drag.dist),drag.x,drag.y)
  const limit=(view.zoom-1)/2
  view.panX=clamp(view.panX+x-drag.x,-limit,limit)
  view.panY=clamp(view.panY+y-drag.y,-limit,limit)
  draw()
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{pointers.delete(e.pointerId);baseline()}
 canvas.ondblclick=()=>captureView(view.zoom>1?1:2)
 $('larger').onclick=()=>captureView(view.zoom*1.3)
 $('smaller').onclick=()=>captureView(view.zoom/1.3)
 $('zoomText').onclick=$('fit').onclick=()=>captureView(1)
 $('compare').onclick=()=>compare(!original)
 new ResizeObserver(fitCanvas).observe($('stage'))
}
function target(key,scale){
 const width=scale==='original'?sizeOf(key).width:+scale
 return {w:width,h:Math.round(width*2/3)}
}
async function renderImage(key,{scale='3000',format='png',transparent=false,framing=defaultView(),raw=false}={}){
 if(transparent)format='png'
 const {w,h}=target(key,scale)
 if(!Object.hasOwn(shots,key)||!(w>0&&h>0)||w*h>73500000)throw Error('출력 크기를 확인해 주세요.')
 const out=document.createElement('canvas')
 out.width=w;out.height=h
 const override=custom.get(key)
 const high=!override&&!transparent&&w*framing.zoom>2376
 let photo
 try{
  const [bg,map]=await Promise.all([
   transparent?null:override?.img||(high?fullPhoto(key):source('photos/'+key+'.webp')),
   geometry(key)
  ])
  photo=bg
  compose(out,photo,map,shared.layers(),framing,{transparent,original:raw,output:true,grade:gradeFor(key)})
  const mime=format==='jpg'?'image/jpeg':'image/png'
  const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('이미지 저장에 실패했습니다. 출력 크기를 줄여 주세요.')),mime,.97))
  const name='LUUX_'+shots[key][3]+(transparent?'_LED':'')+'_'+w+'x'+h+'.'+format
  return {blob,name,w,h}
 }finally{
  out.width=out.height=1
  if(high){if(photo)photo.removeAttribute('src');dropFull(key)}
 }
}
function saveFile(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
function see(blob,name){
 if(lastURL)URL.revokeObjectURL(lastURL)
 lastURL=URL.createObjectURL(blob)
 $('outputPreview').src=lastURL;$('saveFromPreview').href=lastURL;$('saveFromPreview').download=name
 $('mobilePreview').showModal()
}
async function exportFile(kind){
 if(saving||!scene||selected!==scene.id)return
 const many=kind==='batch',transparent=$('transparent').checked
 const format=transparent?'png':$('format').value,scale=$('resolution').value
 const ready=shared.layers().some(s=>s.settings.enabled&&s.media)
 if(transparent&&!ready){toast('표시할 전광판을 하나 이상 켜 주세요.');return}
 const active=slots.map(s=>s.media?.video).filter(v=>v&&!v.paused)
 for(const v of active)v.pause()
 stop=false;saving=true;document.body.classList.add('saving')
 $('busy').hidden=false;$('stopBatch').hidden=!many
 $('busyLabel').textContent=many?'사진 6장 준비 중':'이미지 만드는 중'
 $('legacy').inert=true;$('homeLink').disabled=true
 cancelAnimationFrame(anim);anim=0
 await next()
 const chunks=[]
 let zipError=null
 const archive=many?new Zip((err,data)=>{if(err)zipError=err;else chunks.push(new Blob([data]))}):null
 try{
  if(many){
   for(const [i,key]of ids.entries()){
    if(stop)break
    $('busyLabel').textContent=(i+1)+' / 6 · '+shots[key][2]+' 저장 중'
    await next()
    const res=await renderImage(key,{scale,format,transparent})
    if(stop)break
    const part=new ZipPassThrough(res.name)
    archive.add(part)
    const source=res.blob.stream().getReader()
    for(;;){
     const {done,value}=await source.read()
     if(done)break
     if(stop){await source.cancel();break}
     part.push(value,false)
    }
    part.push(new Uint8Array(0),true)
    if(zipError)throw zipError
    await delay(12)
   }
   if(stop){archive.terminate();toast('일괄 저장을 중단했습니다.');return}
   $('busyLabel').textContent='ZIP 파일 만드는 중';await next()
   archive.end()
   if(zipError)throw zipError
   saveFile(new Blob(chunks,{type:'application/zip'}),'LUUX_'+(transparent?'LED':'Photos')+'_6_'+scale+'.zip')
   toast('사진 6장을 ZIP 파일로 저장했습니다.')
  }else{
   const res=await renderImage(selected,{scale,format,transparent,framing:{...view}})
   if(kind==='preview')see(res.blob,res.name)
   else{saveFile(res.blob,res.name);toast(res.w+' × '+res.h+' '+format.toUpperCase()+' 저장을 시작했습니다.')}
  }
 }catch(e){toast(e.message||'내보내기에 실패했습니다.')}
 finally{
  saving=false;document.body.classList.remove('saving');$('legacy').inert=false;$('homeLink').disabled=false
  $('busy').hidden=true;$('stopBatch').hidden=true
  for(const v of active)if(route==='legacy')v.play().catch(()=>{})
  if(getView()!==route)display()
  draw()
 }
}
async function changePlate(file){
 const id=selected
 try{
  const item=file?await fromFile(file,false):null
  free(custom.get(id))
  if(item)custom.set(id,item);else custom.delete(id)
  if(id===selected){showDetails();release(caches);draw()}
  if(item&&Math.abs(item.width/item.height-1.5)>.005)toast('배경 사진을 3:2 가운데 구도로 맞췄습니다.')
  else toast(item?'배경 사진을 교체했습니다.':'현장 사진으로 복원했습니다.')
 }catch(e){toast(e.message)}
}
function bind(){
 if(embedded){
  $('credits').href=asset('licenses');$('credits').download='LUUX_credits.txt'
 }
 for(const el of all('[data-src]'))el.src=asset(el.dataset.src)
 for(const [id,[title,when,short]]of Object.entries(shots)){
  const b=document.createElement('button')
  b.className='shot';b.dataset.shot=id;b.title=title+' · '+when
  b.setAttribute('aria-label',title+' · '+when)
  b.innerHTML='<span class="pic"><img alt=""></span><small>'+short+'</small>'
  b.querySelector('img').src=asset('thumb/'+id+'.webp')
  b.onclick=()=>select(id)
  $('shots').appendChild(b)
 }
 applyIcons(document)
 for(const b of all('[data-go]'))b.onclick=()=>navigate(b.dataset.go)
 $('goHome').onclick=$('homeLink').onclick=()=>navigate('home')
 $('help').onclick=()=>$('manual').showModal()
 for(const b of all('[data-close]'))b.onclick=()=>b.closest('dialog').close()
 for(const d of all('dialog'))d.addEventListener('click',e=>{
  const r=d.getBoundingClientRect()
  if(d.id!=='movie'&&e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()
 })
 $('mobilePreview').onclose=()=>{
  $('outputPreview').removeAttribute('src')
  $('saveFromPreview').removeAttribute('href')
  if(lastURL)URL.revokeObjectURL(lastURL);lastURL=null
 }
 $('resetAll').onclick=async()=>{
  await Promise.all(slots.map(s=>s.replace(null,'sample')))
  grade=priorGrade=1;compare(false);captureView(1);setAlpha(false)
  toast('전광판 두 개를 기본 이미지로 복원했습니다.')
 }
 $('loadPlate').onclick=()=>$('plateFile').click()
 $('nightGrade').oninput=e=>{
  grade=Number(e.target.value)/100
  if(grade>0)priorGrade=grade
  gradeControls();compare(false)
 }
 $('gradeToggle').onclick=()=>{
  grade=grade>0?0:priorGrade||1
  gradeControls();compare(false)
 }
 $('quickOutput').onclick=()=>$('exportArea').scrollIntoView({behavior:'smooth',block:'end'})
 $('plateFile').onchange=e=>{const f=e.target.files?.[0];if(f)changePlate(f);e.target.value=''}
 $('restorePlate').onclick=()=>changePlate(null)
 $('transparent').onchange=e=>setAlpha(e.target.checked)
 $('save').onclick=()=>exportFile('save')
 $('batch').onclick=()=>exportFile('batch')
 $('stopBatch').onclick=()=>{stop=true;$('busyLabel').textContent='중단 중'}
 $('photoPopup').onclick=()=>exportFile('preview')
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{toast('현재 환경에서는 전체 화면을 사용할 수 없습니다.')}
 }
 document.addEventListener('fullscreenchange',()=>{
  $('full').innerHTML=icon(document.fullscreenElement?'exit':'full')
  $('full').setAttribute('aria-label',document.fullscreenElement?'전체 화면 종료':'전체 화면')
 })
 for(const event of ['dragover','drop'])window.addEventListener(event,e=>{
  if(!e.dataTransfer.types.includes('Files'))return
  e.preventDefault()
  if(route==='legacy'&&event==='drop'&&!e.target.closest('.panel')&&!saving){
   const f=e.dataTransfer.files[0];if(f)slots[0].replace([...e.dataTransfer.files])
  }
 })
 document.addEventListener('paste',e=>{
  if(route!=='legacy'||saving||document.querySelector('dialog[open]'))return
  const f=e.clipboardData?.files?.[0]
  if(f)slots[e.target.closest?.('#slot-ILMIN')?1:0].replace(f)
 })
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.target.matches('select,input,textarea')||e.altKey||e.ctrlKey||e.metaKey||saving)return
  const key=e.key.toLowerCase()
  if(key==='f'&&route!=='home')$('full').click()
  if(route!=='legacy')return
  if(key==='c')compare(!original)
  if(key==='0')captureView(1)
  if(key==='+'||key==='=')$('larger').click()
  if(key==='-')$('smaller').click()
  if(key==='s'&&!e.repeat)exportFile('save')
  if(/^[1-6]$/.test(key))select(ids[+key-1])
  if(key==='arrowleft'||key==='arrowright'){
   e.preventDefault();select(ids[(ids.indexOf(selected)+(key==='arrowleft'?5:1))%6])
  }
 })
 window.addEventListener('hashchange',display)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)draw()})
 motion()
}
function setAlpha(on){
 $('transparent').checked=on
 gradeControls()
 $('format').disabled=on
 if(on)$('format').value='png'
 $('saveLabel').textContent=on?'전광판 PNG 저장':'합성 이미지 저장'
 compare(false)
}
bind()
window.luuxStudio={
 camera:(command,...args)=>city.film('director',{command,args}),
 open:navigate,select,renderImage,slots,shots,
 get scene(){return scene?.id},get mode(){return route},get view(){return {...view}},
 get nightGrade(){return grade},get cityReady(){return city.ready},get saving(){return saving},get offline(){return embedded}
}
display().catch(e=>{console.error(e);toast(e.message)})



const panel=$('movie'),status=$('filmStatus'),mask=$('filmMask')
for(const id of ['filmRate','seqRate']){
 for(const n of [24,25,29.97,30,50,59.94,60])$(id).add(new Option(n,n))
 $(id).value=30
}
let job=null,guided=false,program=null,stillLength='5'
const dev=filmPanel(()=>panel.oninput(),trackControls)
function useTrack(){
 return route==='city'&&program&&$('filmTrack').value==='timeline'
}
function trackControls(){
 const on=!!useTrack()
 $('filmLength').disabled=on
 $('filmLength').value=on?String(program.seconds):stillLength
 if(on)$('filmRate').value=String(program.fps)
}
$('filmTrack').onchange=()=>{
 trackControls()
 if($('filmDev').checked)$('filmFrame').value=useTrack()?program.frame:0
 panel.oninput()
}
$('filmLength').addEventListener('input',()=>{if(!useTrack()&&!$('filmDev').checked)stillLength=$('filmLength').value})
function options(){
 const preset=+$('filmSize').value
 $('filmCustom').hidden=!!preset
 return {w:preset||+$('filmW').value,h:preset?preset*9/16:+$('filmH').value,
  fps:+$('filmRate').value,seq:+$('seqRate').value,seconds:+$('filmLength').value,
  loop:$('filmEnd').value==='loop',format:$('filmType').value}
}
function guide(){
 const {w,h}=options()
 const aspect=guided&&w>0&&h>0?w/h:0
 mask.hidden=!aspect
 mask.style.width=Math.min(100,100*aspect/1.5)+'%'
 mask.style.height=Math.min(100,150/aspect)+'%'
 if(city.ready&&route==='city')city.film('guide',{aspect})
}
new MutationObserver(guide).observe($('city'),{attributes:true,attributeFilter:['data-ready','hidden']})
$('filmOpen').onclick=async()=>{
 if(saving)return
 program=null
 if(city.ready&&route==='city'){
  try{
   const s=await window.luuxStudio.camera('pause')
   if(s?.total){
    program=s
    if(!$('filmStars').hidden&&(s.total===2244||s.total===2325||s.total===2775||s.total===2475)){
     const id=(await window.luuxStudio.camera('sample',0)).show?.effect
     if((id==='r9b'&&s.total===2244)||(id==='r10'&&s.total===2325)||(id==='r11'&&s.total===2775)||(id==='r12'&&s.total===2475))program.filmVersion=id
    }
   }
  }catch(e){toast(e.message)}
 }
 $('filmTrackRow').hidden=!program
 $('filmTrack').value='still'
 if(program)$('filmTrack').options[1].textContent='타임라인 전체 · '+program.total+'f'
 dev.open(city.ready&&route==='city',program)
 trackControls()
 guided=true;guide();panel.showModal()
 status.textContent=window.showDirectoryPicker?'선택한 폴더에 새 하위 폴더를 만듭니다. MP4는 짝수 크기만 지원합니다.':'폴더 쓰기 미지원 · Chrome/Edge의 HTTPS 또는 오프라인 HTML을 사용하세요.'
 $('filmStart').disabled=!window.showDirectoryPicker
}
panel.oninput=()=>{
 guide()
 const config=options()
 let count
 try{count=dev.configure(config)}catch(e){status.textContent=e.message;return}
 if(!window.showDirectoryPicker)return
 const {w,h,seconds,fps}=config
 status.textContent=w+' × '+h+' · '+(fps?(count??Math.ceil(seconds*(fps===29.97?30000/1001:fps===59.94?60000/1001:fps)-1e-8))+'장':'소스 분석 후 장수 표시')+' · 새 폴더에 저장'
}
panel.onclose=()=>{dev.restore();guided=$('filmGuide').checked;guide()}
panel.oncancel=e=>{if(job)e.preventDefault()}
$('filmClose').onclick=()=>panel.close()
$('filmCancel').onclick=()=>{job?.abort();status.textContent='현재 작업을 마치고 취소 중…'}
$('filmStart').onclick=()=>outputFilm(false)
$('filmCompare').onclick=()=>outputFilm(true)
async function outputFilm(preview){
 if(saving)return
 const config=options(),{w,h}=config,isCity=route==='city'
 try{dev.configure(config,preview)}catch(e){status.textContent=e.message;return}
 if(preview&&(!isCity||!config.quality))return
 const cache=newCache(),resume=[],key=scene?.id
 let started=false,memoStarted=false,high=false,photo
 job=new AbortController()
 saving=panel.querySelector('fieldset').disabled=$('filmClose').disabled=true
 $('filmCancel').hidden=false
 $('filmBar').value=0
 try{
  if(![w,h].every(x=>Number.isInteger(x)&&x>=16&&x<=8192)||w*h>16777216||!(config.seconds>0&&config.seconds<=3600))throw Error('크기 16~8192px, 최대 16MP · 길이 0초 초과~3600초')
  if(!preview&&config.format==='mp4'&&(w%2||h%2||!window.VideoEncoder))throw Error('H.264는 짝수 크기와 인코더가 필요합니다. JPG/PNG도 가능합니다.')
  const location=preview?null:window.showDirectoryPicker({mode:'readwrite'})
  location?.catch(()=>{})
  status.textContent='소스와 출력 환경 확인 중…'
  let inputs,paintFrame
  if(isCity){
   await city.film('guide',{aspect:w/h})
   inputs=await city.film('begin',{w,h,animate:!!useTrack(),quality:config.quality,compare:preview});started=true
   paintFrame=async(out,sources,time,reference=false)=>{
    const images=[]
    try{
     for(const [id,image] of sources)images.push([id,await createImageBitmap(image)])
    }catch(error){for(const [,image] of images)image.close();throw error}
    const result=await city.film('frame',{images,w,h,time,reference},images.map(pair=>pair[1]))
    try{out.getContext('2d').drawImage(result,0,0)}finally{result.close()}
   }
   if(preview){
    // Freeze traffic, decoder frames and camera together for both images.
    await movie({...config,preview:true},inputs,async(_,sources,time)=>{
     for(const [index,id] of ['filmBefore','filmAfter'].entries()){
      job.signal.throwIfAborted()
      status.textContent='비교 렌더링 중… '+(index+1)+' / 2'
      const destination=$(id)
      destination.width=w;destination.height=h
      await paintFrame(destination,sources,time,index===0)
      $('filmBar').value=(index+1)/2
     }
    },null,null,job.signal)
    await city.film('end');started=false
    job.signal.throwIfAborted()
    status.textContent='비교 완료 · N'+String(config.start).padStart(4,'0')
    dev.show(config)
    return
   }
  }else{
   if(!scene||!$('loading').hidden||document.querySelector('.drop:disabled'))throw Error('사진과 파일 준비 후 다시 시도하세요.')
   if(original||$('transparent').checked)throw Error('원본 비교와 투명 배경을 끄고 합성 화면에서 시작하세요.')
   const framing={...view},grade=gradeFor(key),map=scene.map
   const layers=shared.layers().map(({settings,media})=>({settings:{...settings},media}))
   const memoIndex=slots.findIndex(s=>s.memo&&s.settings.enabled)
   if(memoIndex!==-1){await city.film('memo',{op:'begin'});memoStarted=true}
   inputs=[]
   for(const [id,{settings,media}] of layers.entries()){
    if(media?.video&&!media.video.paused){resume.push(media.video);media.video.pause()}
    if(settings.enabled&&(media?.frames||media?.video))inputs.push({id,file:media.file,frames:media.frames})
   }
   high=!custom.has(key)&&Math.max(w,h*1.5)*framing.zoom>2376
   photo=high?await fullPhoto(key):plate(key,scene.photo)
   paintFrame=async(out,images,time)=>{
    for(const [id,img] of images)layers[id].media={img,width:img.width,height:img.height}
    let bitmap
    try{
     if(memoStarted){
      const frame=await city.film('memo',{op:'frame',time})
      if(!frame)throw Error('메모 송출이 종료되었습니다.')
      bitmap=frame.bitmap
      layers[memoIndex].media={img:bitmap,width:bitmap.width,height:bitmap.height}
     }
     compose(out,photo,map,layers,framing,{cache,crop:true,grade})
    }finally{bitmap?.close()}
   }
  }
  const result=await movie(config,inputs,paintFrame,await location,(i,total,fps)=>{
   $('filmBar').value=i/total
   status.textContent=i+' / '+total+' · '+fps.toFixed(3)+' fps'+(i===total?' · 파일 마무리 중':'')
  },job.signal)
  status.textContent='완료 · '+result.total+'장 · '+result.fps.toFixed(3)+' fps · '+result.folder
 }catch(e){
  if(preview){
   dev.release()
   status.textContent=e.name==='AbortError'?'취소됨':'오류 · '+e.message
   return
  }
  status.textContent=(e.name==='AbortError'?'취소됨':'오류 · '+e.message+(config.format==='mp4'?' · JPG/PNG 시퀀스도 시도해 보세요.':''))+' · 미완료 폴더가 남을 수 있습니다.'
 }finally{
  if(started)await city.film('end').catch(()=>toast('3D 복원 실패'))
  if(memoStarted)await city.film('memo',{op:'end'}).catch(()=>toast('메모 재생 위치 복원 실패'))
  release(cache)
  if(high){photo?.removeAttribute('src');dropFull(key)}
  for(const v of resume)v.play().catch(()=>{})
  job=null;saving=panel.querySelector('fieldset').disabled=$('filmClose').disabled=false
  $('filmCancel').hidden=true
  if(!isCity)draw()
 }
}
