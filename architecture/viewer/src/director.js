import {compile,hz,rates,sampleProject,pointAhead} from './camera-track.js'
import {hhmm} from './solar.js'
import {createLayout} from './trajectory.js'
import {SPEEDS} from './traffic-flow.js'
import {Euler,Quaternion,MathUtils} from 'three'
import './director.css'

const $=id=>document.getElementById(id)
const clip=(v,a,b)=>Math.max(a,Math.min(b,v))
const copy=v=>structuredClone(v)
const svg=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>'
const playIcon=svg('<path d="M7 4l13 8-13 8Z" fill="currentColor"/>')
const pauseIcon=svg('<path d="M6 4h3v16H6zM15 4h3v16h-3z" fill="currentColor"/>')
const diamond=svg('<path d="M12 2l10 10-10 10L2 12Z" fill="currentColor"/>')
const board=svg('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M3 8l-1-4 18-3 1 4-18 3m5-5 3 3m3-4 3 3M4 12h16"/>')
const button=(id,label,content)=>'<button id="'+id+'" title="'+label+'" aria-label="'+label+'">'+content+'</button>'
const icon=(id,label,path)=>button(id,label,svg('<path d="'+path+'"/>'))
const modeName=mode=>mode==='fly'?'비행':'보행'
const storageKey='luux.camera.timeline.v1'
const blank=()=>({version:1,fps:30,takes:[]})
function panel(){
 const el=document.createElement('section')
 el.id='director';el.hidden=true;el.setAttribute('aria-label','카메라 타임라인')
 el.innerHTML=`
 <div class="ct-bar">
  <strong class="ct-title">${board}카메라 연출</strong>
  <div class="ct-transport">
   ${icon('ctFirst','처음으로','M5 5v14M19 5L8 12l11 7Z')}
   ${icon('ctPrev','이전 키','M7 5v14m11-13-8 6 8 6')}
   ${button('ctPlay','재생 / 일시정지 (Space)',playIcon)}
   ${icon('ctNext','다음 키','M17 5v14M6 6l8 6-8 6')}
   <output id="ctClock">00:00:00</output><span id="ctTotal"></span>
  </div>
  <div class="ct-actions">
   ${button('ctKey','현재 구도를 키로 저장 (K)',diamond+'<span>키 추가</span>')}
   ${button('ctRecord','현재 움직임을 새 테이크로 녹화','<b></b><span>동선 녹화</span>')}
   ${button('ctAdd','현재 구도로 새 테이크 추가','+ 테이크')}
   ${button('ctInspector','위치와 회전 수치 편집','좌표')}
   ${button('ctLayout','경로 편집과 촬영 화면 전환 (G)','경로 편집')}
   ${button('ctTarget','테이크의 카메라 방식 전환','자유 카메라')}
  </div>
  <div class="ct-files">
   ${icon('ctUndo','실행 취소','M8 4 3 9l5 5M3 9h10a7 7 0 0 1 7 7v3')}
   ${icon('ctRedo','다시 실행','M16 4l5 5-5 5m5-5h-10a7 7 0 0 0-7 7v3')}
   ${icon('ctOpen','JSON 불러오기','M2 19V5h8l2 3h8v3M2 19l3-8h17l-3 8H2')}
   ${icon('ctSave','타임라인 JSON 저장','M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6')}
   <input type="file" accept=".json,application/json" hidden id="ctFile">
   ${icon('ctFold','타임라인 접기','M5 9l7 7 7-7')}
   ${icon('ctClose','연출 닫기','M5 5l14 14M19 5 5 19')}
  </div>
 </div>
 <div class="ct-body">
  <div class="ct-sidebar">
   <select id="ctRate" aria-label="타임라인 fps">${rates.map(n=>'<option value="'+n+'">'+n+' fps</option>').join('')}</select>
   <div>카메라 컷</div><div>위치 · 회전 · 화각</div>
   <button id="ctLightEnabled" title="일조 트랙 켜기 또는 끄기">일조 · KST</button>
   <button id="ctRoadEnabled" title="차량과 신호 애니메이션 켜기 또는 정지">교통 · 배속</button>
  </div>
  <div class="ct-scroll" id="ctScroll">
   <div id="ctTrack">
    <div id="ctScale"></div><div id="ctTakes"></div><div id="ctKeys"></div><div id="ctSunKeys"></div><div id="ctRoadKeys"></div>
    <div id="ctHead"><i></i></div>
   </div>
  </div>
  <div id="ctEmpty"><span>현재 구도로 시작하거나 예제 동선을 확인하세요.</span>
   ${button('ctBegin','현재 카메라로 시작','현재 구도로 시작')}${button('ctDemo','비행과 보행 예제','예제 열기')}</div>
 </div>
 <div class="ct-sun">
  <label for="ctSunHour">서울 시각 <output id="ctSunValue"></output></label>
  <span>05:00</span><input aria-label="일조 키 시각" id="ctSunHour" min="300" max="1380" step="1" type="range"><span>23:00</span>
  ${button('ctSunAdd','현재 시각을 일조 키로 추가','일조 키 추가')}
  ${button('ctSunDelete','현재 일조 키 삭제','삭제')}
 </div>
 <div class="ct-road">
  <strong>교통 배속</strong>
  <div id="ctRates">${SPEEDS.map(s=>'<button data-rate="'+s+'">'+(s===1?'일반 1×':s+'×')+'</button>').join('')}</div>
  <output id="ctRoadTime"></output>
  <span id="ctPhase" title="광화문 사거리 차량·보행자 신호"></span>
  ${button('ctRoadDelete','현재 교통 키 삭제','키 삭제')}
 </div>
 <div class="ct-edit">
  <strong id="ctMode">비행</strong>
  <input id="ctName" type="text" maxlength="64" aria-label="테이크 이름" title="테이크 이름">
  ${icon('ctLeft','테이크 앞으로','M15 5l-7 7 7 7')}${icon('ctRight','테이크 뒤로','M9 5l7 7-7 7')}
  ${icon('ctCopy','테이크 복제','M8 8h12v12H8zM4 16V4h12')}
  ${icon('ctDelete','테이크 삭제','M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7m4-7v7')}
  <label>길이 <input type="number" min=".01" max="3600" step=".1" id="ctLength" aria-label="테이크 초">초</label>
  <label>프레임 <input type="number" min="0" step="1" id="ctFrame" aria-label="전체 프레임"></label>
  <select id="ctEase" aria-label="다음 키까지 보간" title="이 키부터 다음 키까지"><option value="smooth">부드럽게</option><option value="linear">선형</option><option value="hold">유지</option></select>
  ${button('ctRemove','현재 키 삭제','키 삭제')}
  <div class="ct-scale">${button('ctLess','시간 축 축소','−')}<span id="ctZoom">1×</span>${button('ctMore','시간 축 확대','+')}</div>
 </div>
  <div id="ctHint" role="status"></div>
  <form id="ctInspectorPanel" hidden>
   <div><strong>카메라 좌표</strong><button type="button" id="ctDismiss">닫기</button></div>
   <fieldset>${['X · 동서','Y · 높이','Z · 남북','좌우 회전 °','상하 회전 °','수직 화각 °'].map((label,i)=>'<label>'+label+'<input type="number" required step="any" id="ctN'+i+'"></label>').join('')}</fieldset>
   <div><button type="button" id="ctRead">현재 값 읽기</button><button id="ctWrite">이 프레임에 키 저장</button></div>
  </form>`
 $('interface').append(el)
 const toggle=document.createElement('button')
 toggle.id='ctToggle';toggle.innerHTML=board+'<span>연출</span>';toggle.title='카메라 연출 (T)'
 toggle.setAttribute('aria-label','카메라 연출');toggle.setAttribute('aria-expanded','false')
 $('walkBar').append(toggle)
 return el
}
export function mountDirector(api,toast){
 const el=panel(),ctl=api.shotControl
 let track=compile(blank(),ctl.getTerrain),frame=0,scale=1,playing=false,recording=null,raf=0
 let past=[],future=[],drag=null,style='smooth',lastIndex=-1,lastKey=-2
 let gesture=false,changedOnce=false
 function begin(){gesture=true;changedOnce=false}
 function end(){if(changedOnce)persist();gesture=false;changedOnce=false}
 let saved=true
 const current=()=>track.segments.findLastIndex(s=>s.start<=frame)
 const info=()=>({frame,total:track.total,seconds:track.seconds,fps:track.project.fps,take:current(),playing,recording:!!recording,layout:layout.active(),targeted:track.project.takes[current()]?.targeted,hour:track.hourAt(frame),traffic:track.trafficAt(frame)})
 const busy=()=>{if(ctl.busy)throw Error('출력이 끝난 뒤 편집하세요.')}
 function safe(fn){
  try{return fn()}catch(e){redraw();toast(e.message);$('ctHint').textContent=e.message}
 }
 const capture=()=>({mode:api.settings.walking?'walk':'fly',...ctl.read()})
 function pause(){
  if(recording){safe(finish);return}
  playing=false;cancelAnimationFrame(raf);raf=0;$('ctPlay').innerHTML=playIcon
 }
 function persist(){
  try{localStorage.setItem(storageKey,JSON.stringify(track.project));saved=true}catch{saved=false}
 }
 function history(){
  past.push({data:track.project,frame})
  if(past.length>30)past.shift()
  future=[]
 }
 function change(data,next=frame,apply=true,remember=true){
  busy()
  if(recording)throw Error('먼저 동선 녹화를 종료하세요.')
  const built=compile(data,ctl.getTerrain)
  pause()
  if(remember&&(!gesture||!changedOnce)){history();changedOnce=gesture}
  track=built;frame=clip(Math.round(next),0,Math.max(0,track.total-1))
  if(!gesture)persist()
  redraw()
  if(apply&&track.total)show(frame)
  else api.traffic.cue(track.total?track.trafficAt(frame):null)
  return info()
 }
 function rewind(from,to){
  busy()
  if(!from.length||recording)return
  const last=from.at(-1)
  to.push({data:track.project,frame})
  change(last.data,last.frame,true,false);from.pop();redraw()
 }
 function show(n){
  if(!track.total)return
  frame=clip(Math.round(n),0,track.total-1)
  ctl.pose(track.at(frame));update()
 }
 function seek(n){
  busy();if(!Number.isFinite(n))throw Error('프레임을 확인하세요.')
  pause();show(n);return info()
 }
 function add(){
  const {mode,...pose}=capture(),data=copy(track.project)
  data.takes.push({name:'Take '+String(data.takes.length+1).padStart(2,'0'),mode,frames:Math.round(hz(data.fps)*5),targeted:true,keys:[{frame:0,...pose,lookAt:pointAhead(pose),ease:style}]})
  return change(data,track.total,false)
 }
 function edit(fn,apply=true,index=current()){
  const data=copy(track.project),take=data.takes[index]
  if(!take)throw Error('먼저 테이크를 추가하세요.')
  const next=fn(take,data,frame-track.segments[index].start,index)
  const total=data.takes.reduce((n,t)=>n+t.frames,0)
  data.sun=data.sun.filter(k=>k.frame<total)
  data.traffic=data.traffic.filter(k=>k.frame<total)
  return change(data,next??frame,apply)
 }
 function keyframe(index=current(),at,pose){
  if(!track.total&&!pose)return add()
  const point=pose??capture()
  return edit((take,data,local)=>{
   if(point.mode&&point.mode!==take.mode)throw Error('다른 이동 모드입니다. + 테이크로 새 컷을 만드세요.')
   const f=at??local,old=take.keys.find(k=>k.frame===f)
   if(take.targeted&&!point.lookAt&&point.q){
    const prev=old??track.at(track.segments[index].start+f)
    if(prev.lookAt){
     const d=Math.hypot(...prev.lookAt.map((v,i)=>v-prev.eye[i]))
     point.lookAt=pointAhead(point,d)
    }
   }
   take.keys=take.keys.filter(k=>k.frame!==f)
   take.keys.push({...point,frame:f,ease:point.ease??old?.ease??style})
   return track.segments[index].start+f
  },!!pose,index)
 }
 function moveKey(index,from,to){
  return edit(t=>{
   const key=t.keys.find(k=>k.frame===from)
   if(!key)throw Error('키를 찾을 수 없습니다.')
   key.frame=to;return track.segments[index].start+to
  },true,index)
 }
 function removeKey(index=current(),at=frame-track.segments[index]?.start){
  return edit(t=>{
   if(t.keys.length<=1)throw Error('테이크에 키가 한 개 이상 필요합니다.')
   if(!t.keys.some(k=>k.frame===at))throw Error('삭제할 키를 선택하세요.')
   t.keys=t.keys.filter(k=>k.frame!==at)
  },true,index)
 }
 function play(){
  busy();pause()
  if(!track.total)throw Error('먼저 테이크를 추가하세요.')
  api.stopMoving()
  if(document.pointerLockElement===api.renderer.domElement)document.exitPointerLock()
  if(frame===track.total-1)frame=0
  playing=true;$('ctPlay').innerHTML=pauseIcon
  const t0=performance.now(),base=frame
  function tick(now){
   if(!playing)return
   const n=base+Math.floor((now-t0)*hz(track.project.fps)/1000)
   try{show(n)}catch(e){pause();toast(e.message);return}
   if(n>=track.total-1)pause()
   else raf=requestAnimationFrame(tick)
  }
  tick(t0);return info()
 }
 function start(){
  busy()
  if(recording)return finish()
  if(layout.active())layout.show(false)
  pause()
  const {mode,...p}=capture()
  recording={mode,keys:[{frame:0,...p,ease:'linear'}],start:performance.now()}
  el.classList.add('is-recording')
  $('ctRecord').querySelector('span').textContent='녹화 종료'
  const sample=()=>{
   const r=recording
   if(!r)return
   const n=Math.floor((performance.now()-r.start)*hz(track.project.fps)/1000)
   if(n>=Math.round(hz(track.project.fps)*120)||api.settings.walking!==(r.mode==='walk')){safe(finish);return}
   if(n>r.keys.at(-1).frame){
    try{r.keys.push({...ctl.read(),frame:n,ease:'linear'})}catch{safe(finish);return}
   }
   $('ctHint').textContent='● '+modeName(r.mode)+' 동선 녹화 중   '+clock(n)+'  ·  중지하면 새 테이크로 추가됩니다.'
   raf=requestAnimationFrame(sample)
  }
  api.renderer.domElement.focus({preventScroll:true});raf=requestAnimationFrame(sample)
  return info()
 }
 function finish(){
  if(!recording)return
  const r=recording;recording=null;cancelAnimationFrame(raf)
  el.classList.remove('is-recording')
  $('ctRecord').querySelector('span').textContent='동선 녹화'
  const data=copy(track.project),frames=Math.max(2,r.keys.at(-1).frame+1)
  data.takes.push({name:'REC '+String(data.takes.length+1).padStart(2,'0'),mode:r.mode,keys:r.keys,frames})
  return change(data,track.total,false)
 }
 function clock(n){
  const fps=hz(track.project.fps),s=Math.floor(n/fps+1e-8)
  return [Math.floor(s/60),s%60,Math.max(0,n-Math.ceil(s*fps-1e-8))].map(v=>String(v).padStart(2,'0')).join(':')
 }
 function fold(on){
  el.classList.toggle('folded',on)
  document.body.classList.toggle('ct-folded',on)
  const control=$('ctFold')
  control.setAttribute('aria-expanded',String(!on))
  control.title=on?'타임라인 펼치기':'타임라인 접기'
  control.setAttribute('aria-label',control.title)
  if(!on&&!el.hidden)redraw()
  api.requestDraw()
 }
 function toggle(open){
  fold(false)
  el.hidden=!open
  document.body.classList.toggle('directing',open)
  $('ctToggle').setAttribute('aria-expanded',String(open))
  if(open){
   redraw()
   if(track.total){seek(frame);layout.show(true);layout.sync()}
  }else{pause();layout.show(false);$('ctInspectorPanel').hidden=true;api.traffic.cue(null)}
  api.requestDraw()
 }
 const pct=n=>(n/Math.max(1,track.total)*100)+'%'
 function redraw(){
  lastIndex=-1;lastKey=-2
  const total=track.total
  $('ctRate').value=track.project.fps
  $('ctUndo').disabled=!past.length;$('ctRedo').disabled=!future.length
  $('ctSave').disabled=$('ctPlay').disabled=$('ctPrev').disabled=$('ctNext').disabled=$('ctFirst').disabled=!total
  $('ctEmpty').hidden=!!total
  $('ctLayout').disabled=$('ctTarget').disabled=$('ctLightEnabled').disabled=!total
  el.querySelector('.ct-sun').hidden=!total
  el.querySelector('.ct-road').hidden=!total
  $('ctRoadEnabled').disabled=!total
  if(!total&&layout.active())layout.show(false)
  el.querySelector('.ct-edit').hidden=!total
  $('ctZoom').textContent=scale+'×'
  const bar=$('ctTrack')
  bar.style.width=(scale*100)+'%'
  const ticks=$('ctScale'),cuts=$('ctTakes'),markers=$('ctKeys')
  ticks.replaceChildren();cuts.replaceChildren();markers.replaceChildren()
  const step=[1,2,5,10,15,30,60,120,300,600,1200,3600].find(s=>s*bar.clientWidth/Math.max(.1,track.seconds)>66)||3600
  for(let sec=0;sec<track.seconds;sec+=step){
   const tag=document.createElement('span');tag.textContent=sec+'s';tag.style.left=pct(sec*hz(track.project.fps));ticks.append(tag)
  }
  track.segments.forEach(({take:t,start},idx)=>{
   const b=document.createElement('button')
   b.textContent=(idx+1)+'  '+t.name+'  ·  '+modeName(t.mode)
   b.className=t.mode;b.style.left=pct(start);b.style.width=pct(t.frames)
   b.title=t.name+' · '+t.frames+'f (누르면 시작으로 이동)'
   b.onclick=()=>safe(()=>seek(start))
   cuts.append(b)
   for(const k of t.keys){
    const mark=document.createElement('button')
    mark.dataset.at=start+k.frame;mark.title=t.name+' · '+k.frame+'f · '+k.ease
    mark.setAttribute('aria-label',mark.title)
    mark.style.left=pct(start+k.frame);mark.className='ct-diamond '+t.mode
    mark.onpointerdown=e=>{
     e.preventDefault();e.stopPropagation()
     safe(()=>seek(start+k.frame))
     drag={idx,from:k.frame,to:k.frame,mark,start,max:t.frames-1,id:e.pointerId}
     mark.setPointerCapture(e.pointerId)
    }
    mark.onpointermove=e=>{
     if(drag?.mark!==mark)return
     drag.to=clip(pointer(e)-start,0,t.frames-1)
     mark.style.left=pct(start+drag.to)
     $('ctHint').textContent=t.name+' · '+k.frame+'f → '+drag.to+'f'
    }
    mark.onpointerup=()=>{
     if(drag?.mark!==mark)return
     const {from,to}=drag;drag=null
     if(from!==to)safe(()=>moveKey(idx,from,to))
     redraw()
    }
    mark.onpointercancel=()=>{drag=null;redraw()}
    mark.onclick=e=>{if(e.detail===0)safe(()=>seek(start+k.frame))}
    markers.append(mark)
   }
  })
  drawKeys('sun')
  drawKeys('traffic')
  update()
 }
 function update(){
  const index=current(),part=track.segments[index],t=part?.take
  $('ctClock').value=clock(frame)
  $('ctTotal').textContent=' / '+clock(track.total)
  $('ctHead').style.left=pct(frame)
  $('ctFrame').max=track.total-1
  if(!t){$('ctInspectorPanel').hidden=true;$('ctKey').querySelector('span').textContent='키 추가'}
  if(document.activeElement!==$('ctFrame'))$('ctFrame').value=frame
  if(!t){
   $('ctHint').textContent='비행 또는 1인칭 보행에서 구도를 잡은 뒤 키를 추가하세요.'
   return
  }
  const f=frame-part.start,k=t.keys.find(a=>a.frame===f)
  $('ctTarget').textContent=t.targeted?'타깃 카메라':'자유 카메라'
  $('ctTarget').setAttribute('aria-pressed',String(t.targeted))
  $('ctLightEnabled').setAttribute('aria-pressed',String(track.project.sunEnabled))
  $('ctLightEnabled').textContent=track.project.sunEnabled?'일조 · KST':'일조 꺼짐'
  const sun=track.hourAt(frame)??api.settings.time
  $('ctSunValue').value=hhmm(sun);$('ctSunHour').value=Math.round(sun*60)
  const sunKey=track.project.sun.some(k=>k.frame===frame)
  $('ctSunDelete').disabled=!sunKey
  $('ctSunAdd').textContent=sunKey?'일조 키 갱신':'일조 키 추가'
  $('ctSunKeys').querySelector('.selected')?.classList.remove('selected')
  $('ctSunKeys').querySelector('[data-sun="'+frame+'"]')?.classList.add('selected')
  const traffic=track.trafficAt(frame)
  $('ctRoadEnabled').setAttribute('aria-pressed',String(track.project.trafficEnabled))
  $('ctRoadEnabled').textContent=track.project.trafficEnabled?'교통 · 배속':'교통 정지'
  $('ctRoadTime').value=traffic.seconds.toFixed(1)+' s'
  for(const button of $('ctRates').children)button.setAttribute('aria-pressed',String(+button.dataset.rate===traffic.speed))
  $('ctRoadKeys').querySelector('.selected')?.classList.remove('selected')
  const roadKey=$('ctRoadKeys').querySelector('[data-traffic="'+frame+'"]')
  roadKey?.classList.add('selected')
  $('ctRoadDelete').disabled=!roadKey
  layout.sync()
  if(index!==lastIndex){
   Array.from($('ctTakes').children).forEach((b,i)=>b.classList.toggle('selected',index===i))
   $('ctName').value=t.name;$('ctLength').value=+(t.frames/hz(track.project.fps)).toFixed(3)
   $('ctMode').textContent=modeName(t.mode)
   $('ctMode').className=t.mode
   $('ctLeft').disabled=index===0;$('ctRight').disabled=index===track.segments.length-1
   lastIndex=index
  }
  if(lastKey!==frame){
   $('ctKeys').querySelector('.selected')?.classList.remove('selected')
   $('ctKeys').querySelector('[data-at="'+frame+'"]')?.classList.add('selected')
   $('ctKey').querySelector('span').textContent=k?'키 갱신':'키 추가'
   $('ctRemove').disabled=!k||t.keys.length<2
   $('ctEase').value=k?.ease??style
   $('ctHint').textContent='테이크 '+(index+1)+' / '+track.segments.length+'    ·    '+f+' / '+(t.frames-1)+' f    ·    키 '+t.keys.length+'개    ·    K 키 저장   /   Space 재생   /   ← → 한 프레임   /   H 화면 정리'+(saved?'':'    ·    JSON 저장 권장')
   lastKey=frame
  }
  if(!$('ctInspectorPanel').hidden&&!playing&&!recording&&!ctl.busy&&!$('ctInspectorPanel').contains(document.activeElement))readPosition()
  const box=$('ctScroll'),x=box.scrollWidth*frame/track.total
  if(!drag&&(x<box.scrollLeft||x>box.scrollLeft+box.clientWidth-1))box.scrollLeft=Math.max(0,x-box.clientWidth*.3)
 }
 function pointer(e){
  const rect=$('ctTrack').getBoundingClientRect()
  return clip(Math.round((e.clientX-rect.left)*track.total/rect.width),0,track.total-1)
 }
 function gotoKey(dir){
  const keys=track.segments.flatMap(s=>s.take.keys.map(k=>s.start+k.frame))
  seek(dir<0?keys.findLast(k=>k<frame)??0:keys.find(k=>k>frame)??track.total-1)
 }
 function reorder(d){
  edit((t,data,f,i)=>{
   data.takes.splice(i,1);data.takes.splice(i+d,0,t)
   return data.takes.slice(0,i+d).reduce((s,item)=>s+item.frames,0)+f
  })
 }
 function retime(t,frames){
  if(!Number.isInteger(frames)||frames<2)throw Error('최소 2프레임이 필요합니다.')
  const ratio=(frames-1)/(t.frames-1)
  t.keys.forEach(k=>k.frame=Math.round(k.frame*ratio));t.frames=frames
  return ratio
 }
 function pointEdit(which,values){
  const p=track.at(frame)
  if(!Array.isArray(values)||values.length!==3||!values.every(Number.isFinite))throw Error('XYZ 좌표를 확인하세요.')
  const key={eye:p.eye,q:p.q,near:p.near,offset:p.offset,fov:p.fov,height:p.height,lookAt:p.lookAt}
  if(which==='aim'){
   if(!p.targeted)throw Error('타깃 카메라를 켜세요.')
   key.lookAt=values
  }else if(which==='eye'){
   if(p.mode==='walk'){
    const ground=p.eye[1]-p.height
    key.height=p.height+(values[1]-p.eye[1])
    key.eye=[values[0],ground+key.height,values[2]]
   }else key.eye=values
  }else throw Error('eye 또는 aim을 선택하세요.')
  return keyframe(p.index,p.local,key)
 }
 function setTarget(enabled,index=current()){
  if(typeof enabled!=='boolean')throw Error('타깃 모드를 확인하세요.')
  return edit(t=>{
   t.targeted=enabled
   if(enabled)for(const k of t.keys)k.lookAt??=pointAhead(k)
  },true,index)
 }
 function sunEdit(at,hour){
  if(!track.total)throw Error('먼저 테이크를 추가하세요.')
  const data=copy(track.project)
  data.sun=data.sun.filter(k=>k.frame!==at)
  if(hour!=null){data.sun.push({frame:at,hour});data.sunEnabled=true}
  const res=change(data,frame,false)
  const sampled=track.hourAt(frame)
  if(sampled!=null)api.setTime(sampled)
  return res
 }
 function roadEdit(at,speed){
  if(!track.total)throw Error('테이크를 먼저 추가하세요.')
  const data=copy(track.project)
  data.traffic=data.traffic.filter(k=>k.frame!==at)
  if(speed!=null){data.traffic.push({frame:at,speed});data.trafficEnabled=true}
  return change(data,frame,false)
 }
 function drawKeys(kind){
  const isSun=kind==='sun'
  const row=$(isSun?'ctSunKeys':'ctRoadKeys')
  row.replaceChildren()
  row.classList.toggle('muted',!track.project[kind+'Enabled'])
  for(const k of track.project[kind]){
   const mark=document.createElement('button')
   mark.dataset[kind]=k.frame;mark.textContent=isSun?hhmm(k.hour):k.speed+'×'
   mark.title=k.frame+'f  ·  '+mark.textContent
   mark.style.left=pct(k.frame)
   if(k.frame>track.total*.86)mark.classList.add('flip')
   mark.onpointerdown=e=>{
    e.preventDefault();e.stopPropagation();safe(()=>seek(k.frame))
    drag={mark,to:k.frame};mark.setPointerCapture(e.pointerId)
   }
   mark.onpointermove=e=>{
    if(drag?.mark!==mark)return
    drag.to=pointer(e);mark.style.left=pct(drag.to)
    $('ctHint').textContent=(isSun?'일조 키 ':'교통 키 ')+k.frame+'f → '+drag.to+'f'
   }
   mark.onpointerup=()=>{
    if(drag?.mark!==mark)return
    const to=drag.to;drag=null
    if(k.frame!==to)safe(()=>{
     const data=copy(track.project)
     data[kind].find(v=>v.frame===k.frame).frame=to
     change(data,to)
    })
   }
   mark.onpointercancel=()=>{drag=null;redraw()}
   mark.onclick=e=>{if(!e.detail)safe(()=>seek(k.frame))}
   row.append(mark)
  }
 }
 const layout=createLayout(api,{
  state:()=>{
   const index=current(),part=track.segments[index],take=part?.take
   if(!take)return {}
   const p=track.at(frame)
   return {index,take,p,playing,key:take.keys.some(k=>k.frame===p.local),at:n=>track.at(n+part.start)}
  },begin,end,pause,warn:toast,
  seek:local=>safe(()=>seek(track.segments[current()].start+local)),
  move:(which,v)=>safe(()=>pointEdit(which,v))
 })
 function layoutMode(on){
  busy();pause()
  if(on&&!track.total)throw Error('테이크를 먼저 추가하세요.')
  if(on){
   if(el.hidden)toggle(true)
   $('ctInspectorPanel').hidden=true
   seek(frame)
  }
  layout.show(on);layout.sync();return info()
 }
 const commands={
  info,project:()=>copy(track.project),capture,
  load:data=>change(copy(data),0),sample:n=>copy(track.at(n)),seek,play,pause:()=>{pause();return info()},
  open:()=>toggle(true),close:()=>toggle(false),addTake:add,keyframe,moveKey,removeKey,
  startRecording:start,stopRecording:finish,undo:()=>rewind(past,future),redo:()=>rewind(future,past),
  layout:layoutMode,setTarget,setPoint:pointEdit,
  sunKey:sunEdit,removeSunKey:n=>sunEdit(n,null),
  trafficKey:roadEdit,removeTrafficKey:n=>roadEdit(n,null),
  trafficEnabled:on=>change({...track.project,trafficEnabled:!!on}),
  sunEnabled:on=>change({...track.project,sunEnabled:!!on}),
  demo:()=>{change(sampleProject(),0);return layoutMode(true)}
 }
 const director={...commands,layoutActive:layout.active,renderLayout:layout.render,disposeLayout:layout.dispose,
  handles:layout.geometry,stop:pause,command(name,args=[]){
  if(!Object.hasOwn(commands,name)||!Array.isArray(args))throw Error('지원하지 않는 카메라 명령입니다.')
  return commands[name](...args)
 },exportPlan(){
   if(!track.total)throw Error('카메라 테이크가 없습니다.')
   const frozen=track
   return seconds=>{
    const at=seconds*hz(frozen.project.fps)
    return frozen.at(Math.abs(at-Math.round(at))<1e-6?Math.round(at):at)
   }
 }}
 ctl.attach(director)
 api.director=director
 window.luuxDirector=director
 const inspector=$('ctInspectorPanel')
 const fields=Array.from({length:6},(_,i)=>$('ctN'+i))
 function readPosition(){
  const pose=capture(),rot=new Euler().setFromQuaternion(new Quaternion().fromArray(pose.q),'YXZ')
  const values=[...pose.eye,MathUtils.radToDeg(rot.y),MathUtils.radToDeg(rot.x),pose.fov]
  fields.forEach((input,i)=>input.defaultValue=input.value=+values[i].toFixed(5))
  fields[1].disabled=pose.mode==='walk'
  inspector.dataset.mode=pose.mode
  inspector.dataset.roll=rot.z
 }
 bind('ctInspector',()=>{
  if(!track.total)throw Error('현재 구도로 시작한 후 좌표를 편집하세요.')
  pause();readPosition();inspector.hidden=!inspector.hidden
 })
 bind('ctDismiss',()=>inspector.hidden=true)
 bind('ctRead',readPosition)
 inspector.onsubmit=e=>{
  e.preventDefault()
  safe(()=>{
   const [x,y,z,yaw,pitch,fov]=fields.map(input=>input.valueAsNumber)
   const key=capture()
   if(key.mode!==inspector.dataset.mode)throw Error('현재 값을 다시 읽어 주세요.')
   if(Math.abs(pitch)>90||fov<1||fov>=165)throw Error('회전과 화각을 확인하세요.')
   key.eye=[x,y,z];key.fov=fov
   key.q=new Quaternion().setFromEuler(new Euler(MathUtils.degToRad(pitch),MathUtils.degToRad(yaw),+inspector.dataset.roll,'YXZ')).toArray()
   const p=track.at(frame)
   if(p.targeted&&Math.abs(yaw-fields[3].defaultValue)<.00001&&Math.abs(pitch-fields[4].defaultValue)<.00001)key.lookAt=p.lookAt
   keyframe(current(),undefined,key);readPosition()
   toast('좌표를 키로 저장했습니다.')
  })
 }
 function bind(id,fn){$(id).onclick=()=>safe(fn)}
 bind('ctLayout',()=>layoutMode(!layout.active()))
 bind('ctTarget',()=>{setTarget(!track.project.takes[current()].targeted);layout.fit()})
 bind('ctLightEnabled',()=>commands.sunEnabled(!track.project.sunEnabled))
 bind('ctSunAdd',()=>sunEdit(frame,api.settings.time))
 bind('ctSunDelete',()=>sunEdit(frame,null))
 bind('ctRoadEnabled',()=>commands.trafficEnabled(!track.project.trafficEnabled))
 bind('ctRoadDelete',()=>roadEdit(frame,null))
 for(const b of $('ctRates').children)bindRate(b)
 function bindRate(b){b.onclick=()=>safe(()=>roadEdit(frame,+b.dataset.rate))}
 const light=$('ctSunHour')
 light.onpointerdown=()=>{pause();begin()}
 light.oninput=()=>safe(()=>sunEdit(frame,+light.value/60))
 light.onchange=light.onpointerup=light.onpointercancel=light.onblur=end
 bind('ctToggle',()=>toggle(el.hidden));bind('ctClose',()=>toggle(false))
 bind('ctFold',()=>fold(!el.classList.contains('folded')))
 bind('ctFirst',()=>seek(0));bind('ctPrev',()=>gotoKey(-1));bind('ctNext',()=>gotoKey(1))
 bind('ctPlay',()=>playing?pause():play());bind('ctAdd',add);bind('ctBegin',()=>{add();layoutMode(true)})
 bind('ctKey',()=>keyframe());bind('ctRemove',()=>removeKey())
 bind('ctDemo',commands.demo);bind('ctRecord',start)
 bind('ctLeft',()=>reorder(-1));bind('ctRight',()=>reorder(1))
 bind('ctUndo',commands.undo);bind('ctRedo',commands.redo)
 bind('ctCopy',()=>edit((t,d,f,i)=>{
  d.takes.splice(i+1,0,{...copy(t),name:(t.name.slice(0,60)+' 복사')});return track.segments[i].start+t.frames
 }))
 bind('ctDelete',()=>edit((t,d,f,i)=>{d.takes.splice(i,1);return track.segments[i].start}))
 $('ctEase').onchange=e=>safe(()=>{
  style=e.target.value
  const s=track.segments[current()]
  if(s?.take.keys.some(k=>k.frame===frame-s.start))edit((t,d,f)=>{t.keys.find(k=>k.frame===f).ease=style},false)
 })
 $('ctFrame').onchange=e=>safe(()=>{seek(+e.target.value);e.target.value=frame})
 $('ctName').onchange=e=>safe(()=>edit(t=>{t.name=e.target.value},false))
 $('ctLength').onchange=e=>safe(()=>edit((t,d,f,i)=>{
  const ratio=retime(t,Math.round(+e.target.value*hz(d.fps)))
  return track.segments[i].start+Math.round(f*ratio)
 }))
 $('ctRate').onchange=e=>safe(()=>{
  const data=copy(track.project),n=+e.target.value,r=hz(n)/hz(data.fps)
  data.takes.forEach(t=>retime(t,Math.round(t.frames*r)));data.fps=n
  const total=data.takes.reduce((n,t)=>n+t.frames,0)
  for(const k of data.sun)k.frame=Math.min(total-1,Math.round(k.frame*r))
  for(const k of data.traffic)k.frame=Math.min(total-1,Math.round(k.frame*r))
  change(data,Math.round(frame*r))
 })
 for(const [id,factor] of [['ctLess',.5],['ctMore',2]])bind(id,()=>{scale=clip(scale*factor,1,32);redraw()})
 const bar=$('ctTrack')
 bar.addEventListener('pointerdown',()=>{if(document.activeElement?.matches('input,select'))document.activeElement.blur()},true)
 bar.onpointerdown=e=>{
  if(!track.total||e.target.closest('button'))return
  e.preventDefault();bar.setPointerCapture(e.pointerId);safe(()=>seek(pointer(e)))
 }
 bar.onpointermove=e=>{if(bar.hasPointerCapture(e.pointerId))safe(()=>seek(pointer(e)))}
 bind('ctSave',()=>{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(track.project,null,2)],{type:'application/json'}))
  a.download='LUUX-Camera.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 })
 bind('ctOpen',()=>$('ctFile').click())
 $('ctFile').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
   if(file.size>8000000)throw Error('8MB 이내의 JSON을 선택하세요.')
   commands.load(JSON.parse(await file.text()));toast('카메라 타임라인을 불러왔습니다.')
  }catch(err){toast(err.message)}
 }
 document.addEventListener('keydown',e=>{
  if(e.target.closest?.('input,textarea,select,[contenteditable=true]'))return
  if(!el.hidden&&(e.ctrlKey||e.metaKey)&&e.code==='KeyZ'){
   e.preventDefault();safe(e.shiftKey?commands.redo:commands.undo);return
  }
  if(e.altKey||e.ctrlKey||e.metaKey)return
  if(e.code==='KeyT'&&!e.repeat&&!$('interface').hidden){e.preventDefault();safe(()=>toggle(el.hidden));return}
  if(el.hidden)return
  if(e.code==='KeyG'&&!e.repeat){e.preventDefault();safe(()=>layoutMode(!layout.active()));return}
  const shortcuts={KeyK:()=>keyframe(),Space:()=>playing?pause():play(),ArrowLeft:()=>seek(frame-1),ArrowRight:()=>seek(frame+1),Delete:()=>removeKey()}
  if(shortcuts[e.code]){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat||e.code.startsWith('Arrow'))safe(shortcuts[e.code]);return
  }
  if(e.code==='Escape'&&(recording||playing)){e.preventDefault();e.stopImmediatePropagation();safe(pause);return}
  if(playing&&/^Key[WASDQER]$/.test(e.code))pause()
 },true)
 document.addEventListener('wheel',e=>{if(playing&&e.target===api.renderer.domElement)pause()},{capture:true,passive:true})
 document.addEventListener('pointerdown',e=>{if(playing&&!el.contains(e.target))pause()},true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)safe(pause)})
 window.addEventListener('resize',()=>{if(!el.hidden){redraw();layout.fit()}})
 try{
  const raw=localStorage.getItem(storageKey)
  if(raw)track=compile(JSON.parse(raw),ctl.getTerrain)
 }catch{saved=false}
 redraw()
 return director
}
