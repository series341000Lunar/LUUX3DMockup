import {cuts,fitInk,lineBox,masks,paperNames,adapt} from './memo-shapes.js'
import {memoProjector} from './memo-project.js'
import {noteClient} from './memo-store.js'
import {surface,S,stroke,redraw,paint,papers,inks,displays} from './memo-paint.js'
import {goods} from './prizes.json' with {type:'json'}
import './memo.css'

const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+d+'"/></svg>'
const symbols={undo:'M8 4l-6 6 6 6M2 10h12a7 7 0 0 1 7 7v3',redo:'M16 4l6 6-6 6m6-6H10a7 7 0 0 0-7 7v3',clear:'M4 6h16M10 3h4m-8 3 1 15h10l1-15m-8 4v7m4-7v7',eraser:'M4 15l10-11a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3L11 21H8l-4-4a2 2 0 0 1 0-2ZM8 11l8 5M11 21h10',close:'M5 5l14 14M5 19 19 5',send:'M3 4h18v13H3zM8 21h8m-4-4v4',back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',play:'M7 4v16l13-8Z',pause:'M8 4v16m8-16v16',type:'M4 6V3h16v3M12 3v18M8 21h8'}
const make=(tag,id,html)=>{const el=document.createElement(tag);el.id=id;el.innerHTML=html;return el}
const button=(k,label)=>'<button class="mn-'+k+'" title="'+label+'" aria-label="'+label+'">'+icon(symbols[k])+'</button>'
const controls=(k,label)=>'<button data-do="'+k+'" title="'+label+'" aria-label="'+label+'">'+icon(symbols[k])+'</button>'

export function makeNotes(env){
 const {signal,canvas,stopMoving,camera,groups}=env
 const ui=document.getElementById('interface')
 if(!ui||document.body.classList.contains('embedded')||!groups.People?.getObjectByName('Dotsaeng Plaza'))return null
 const dialog=make('dialog','memo-dialog',`
  <div class="mn-head">
   <div><h2 id="mn-title">작심삼일 반품센터</h2><p>다시 시작할 일이나 응원의 한마디를 남겨 보세요.</p></div>
   <div class="mn-dots">${goods.map(g=>'<img alt="" src="'+g.url+'">').join('')}</div>
   ${button('close','메모장 닫기')}
  </div>
  <div class="mn-tabs"><button class="mn-to-draw">그리기</button><button class="mn-to-box">메모함 · 전광판</button></div>
  <div class="mn-choice" hidden><span></span><button class="mn-no">취소</button><button class="mn-ok">확인</button></div>
  <div class="mn-body">
   <section class="mn-draw">
    <div class="mn-top">
     <div class="mn-row mn-papers" role="group" aria-label="닷츠 메모지 모양"></div>
     <div class="mn-row mn-history">${button('undo','실행 취소')}${button('redo','다시 실행')}${button('clear','종이 비우기')}</div>
    </div>
    <div class="mn-surface"><canvas width="720" height="720" aria-label="그림과 손글씨를 쓰는 메모지"></canvas><span>여기에 그림을 그리거나 글씨를 쓰세요</span></div>
    <div class="mn-tools mn-row">
     <div class="mn-inks mn-row" aria-label="펜 색"></div>
     <div class="mn-row">${button('eraser','지우개')}
     <select class="mn-width" aria-label="펜 굵기"><option value="5">가늘게</option><option value="10" selected>보통</option><option value="20">굵게</option><option value="36">매우 굵게</option></select>
     ${button('type','키보드로 글자 넣기')}</div>
    </div>
    <div class="mn-type-row mn-textbox" hidden><input maxlength="36" placeholder="글자를 입력하세요" aria-label="메모 글자"><button class="mn-insert">넣기</button></div>
    <div class="mn-bottom mn-row"><button class="mn-new">새 메모</button><button class="mn-attach">벽에 붙이기</button></div>
   </section>
   <section class="mn-box">
    <div class="mn-row mn-between"><h3>메모함<span class="mn-total"></span></h3><button class="mn-delete">선택 삭제</button></div>
    <div class="mn-grid" role="group" aria-label="메모 선택"></div>
    <div class="mn-config">
     <label><span>전광판</span><select class="mn-screen" aria-label="표시할 전광판">${Object.entries(displays).filter(([k])=>env.screens[k]).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('')}</select></label>
     <label><span>표시</span><select class="mn-mode" aria-label="메모 표시 방식"><option value="single">한 장씩</option><option value="all">모아 보기</option></select><select class="mn-speed" aria-label="넘김 간격"><option value="3000">3초</option><option value="5000" selected>5초</option><option value="8000">8초</option></select></label>
     <button class="mn-send">${icon(symbols.send)} 전광판에 띄우기</button>
     <div class="mn-sub"><button class="mn-wall">반품센터로</button><button class="mn-restore">이전 화면 복원</button></div>
     <p class="mn-status" role="status"></p>
    </div>
   </section>
  </div>`)
 dialog.setAttribute('aria-labelledby','mn-title')
 const call=make('button','memo-open','<span>메모 그리기</span><kbd>N</kbd>')
 const library=make('button','memo-library','<span>닷생본부 메모함</span><span>열기 →</span>')
 const bar=make('div','memo-air',`<button data-do="edit">메모함</button>${controls('back','이전 메모')}<output></output>${controls('next','다음 메모')}${controls('pause','자동 넘김')}<button data-do="restore">화면 복원</button>`)
 call.hidden=bar.hidden=true
 document.body.append(call,dialog,bar)
 document.querySelector('#media .panelhead')?.after(library)
 const q=s=>dialog.querySelector('.mn-'+s),ctrl=s=>bar.querySelector('[data-do="'+s+'"]')
 const paper=q('surface'),board=paper.querySelector('canvas'),pen=board.getContext('2d',{willReadFrequently:true}),input=q('type-row').querySelector('input')
 const storage=noteClient(signal)
 const notes=[],thumbs=new WeakMap()
 let near=false,loaded=false,persistent=true,saving=false,index=0,colour=0,eraser=false,active=null,redo=[],ops=[],selected=null,editing=null,dirty=false,confirm=null
 let inWalk=false,pausedUI=false,hint=''
 function status(message=''){
  hint=message
  q('status').textContent=(message?message+' · ':'')+(persistent?'이 브라우저에만 저장됩니다.':'이 창에서만 보관됩니다.')
 }
 const source=memoProjector(env,air=>{
  bar.hidden=!air||pausedUI||inWalk
  q('restore').disabled=!air
  if(!air)return
  bar.querySelector('output').textContent=(air.page+1)+' / '+air.pages
  for(const id of ['back','next','pause'])ctrl(id).hidden=air.pages<2
  ctrl('pause').innerHTML=icon(air.play?symbols.pause:symbols.play)
  ctrl('pause').setAttribute('aria-label',air.play?'자동 넘김 멈추기':'자동 넘김 시작')
 })
 function updateButtons(){
  const possible=ops.some(s=>s.ink>=0)||!!input.value.trim()
  q('undo').disabled=!ops.length
  q('redo').disabled=!redo.length
  q('clear').disabled=!possible&&!ops.length
  q('attach').disabled=saving||!loaded||!possible||!dirty
  q('attach').textContent=editing?'수정해서 붙이기':'벽에 붙이기'
  q('send').disabled=saving||!loaded||(!notes.length&&!possible)
  q('delete').disabled=saving||!selected
  q('restore').disabled=!source.active
  q('new').disabled=saving
  paper.querySelector('span').hidden=!!ops.length||!!input.value
  q('eraser').setAttribute('aria-pressed',String(eraser))
  q('type').setAttribute('aria-pressed',String(!q('type-row').hidden))
  board.style.cursor=eraser?'cell':'crosshair'
  board.style.backgroundColor=papers[index]
  board.style.maskImage=masks[index]
  board.setAttribute('aria-label',paperNames[index]+' 메모지')
  paper.querySelector('span').textContent='여기에 그려 보세요'
  paper.querySelector('span').style.top=(index===2?'60%':'51%')
  for(const [i,b] of Array.from(q('papers').children).entries())b.setAttribute('aria-pressed',String(i===index))
  for(const [i,b]of Array.from(q('inks').children).entries())b.setAttribute('aria-pressed',String(!eraser&&i===colour))
 }
 function pane(v){
  dialog.dataset.pane=v
  q('to-box').setAttribute('aria-pressed',String(v==='box'))
  q('to-draw').setAttribute('aria-pressed',String(v==='draw'))
  dialog.scrollTop=0
 }
 function prompt(text,next){
  confirm=next
  q('choice').querySelector('span').textContent=text
  q('choice').hidden=false
  dialog.scrollTop=0
 }
 function cancel(){q('choice').hidden=true;confirm=null}
 q('no').onclick=cancel
 q('ok').onclick=()=>{const cb=confirm;cancel();cb?.()}
 function change(fn){
  if(saving)return
  if(dirty)prompt('작성 중인 내용을 버릴까요?',fn)
  else fn()
 }
 function draft(note=null){
  finishStroke()
  ops=note?structuredClone(note.ops):[]
  redo=[];input.value='';q('type-row').hidden=true;input.setCustomValidity('')
  editing=note?.id||null;index=note?.paper??notes.length%papers.length
  dirty=false;eraser=false;colour=0;active=null
  redraw(pen,ops);updateButtons()
 }
 function libraryView(){
  q('total').textContent=notes.length+'장'
  library.lastElementChild.textContent=notes.length+'장 →'
  q('to-box').textContent='메모함 '+notes.length+' · 전광판'
  const grid=q('grid')
  grid.replaceChildren()
  if(!notes.length){
   const empty=document.createElement('div');empty.className='mn-empty';empty.textContent='벽에 붙인 메모가 여기에 모입니다.';grid.append(empty)
  }
  for(let i=notes.length-1;i>=0;i--){
   const n=notes[i],b=document.createElement('button'),label=document.createElement('span')
   b.setAttribute('aria-label',(i+1)+'번 메모 열기')
   b.setAttribute('aria-current',String(selected===n.id))
   let c=thumbs.get(n)
   if(!c){c=surface(172);c.getContext('2d').drawImage(paint(n),0,0,172,172);thumbs.set(n,c)}
   label.textContent=i+1;b.append(c,label)
   b.onclick=()=>change(()=>{selected=n.id;draft(n);pane('draw');libraryView();status((i+1)+'번 메모 수정 중')})
   grid.append(b)
  }
  updateButtons()
 }
 function palette(key,colours,labels,select){
  colours.forEach((v,i)=>{
   const b=document.createElement('button')
   b.className='mn-colour';b.style.setProperty('--sample',v);b.title=labels[i];b.setAttribute('aria-label',b.title)
   if(key==='papers'){
    const die=document.createElement('span');die.style.maskImage=masks[i];b.append(die)
   }
   b.onclick=()=>{if(!saving){select(i);updateButtons()}}
   q(key).append(b)
  })
 }
 palette('papers',papers,paperNames,i=>{
  if(index===i)return
  if(ops.length){ops=fitInk(ops,i,redraw);dirty=true;redo=[]}
  index=i;redraw(pen,ops)
 })
 palette('inks',inks,['검정 펜','빨간 펜','파란 펜','초록 펜','보라 펜','흰 펜'],i=>{colour=i;eraser=false})
 function coords(e){
  const r=board.getBoundingClientRect(),map=v=>Math.round(Math.max(0,Math.min(S,v*S)))
  return [map((e.clientX-r.x)/r.width),map((e.clientY-r.y)/r.height)]
 }
 function finishStroke(){
  if(!active)return
  if(board.hasPointerCapture(active.id))board.releasePointerCapture(active.id)
  active=null;updateButtons()
 }
 function add(op){
  ops.push(op);stroke(pen,op);redo=[];dirty=true;updateButtons()
 }
 function insert(){
  const text=input.value.trim()
  if(!text||saving)return
  const count=ops.filter(o=>o.text).length
  if(count>=5){input.setCustomValidity('한 장에 다섯 줄까지 쓸 수 있어요.');input.reportValidity();return}
  const {y,max}=lineBox(index,count)
  input.value=''
  add({text,p:[S/2,y],w:Math.min(66,Math.max(24,max*1.2/Math.max(1,[...text].length))),max,ink:colour})
 }
 // Some mobile browsers suppress the first synthetic mouse click after
 // drawing. Commit a genuine button tap once on touchend instead.
 let tap=null
 dialog.addEventListener('touchstart',e=>{
  const b=e.target.closest('button'),t=e.touches[0]
  tap=e.touches.length===1&&b&&!b.disabled?{b,x:t.clientX,y:t.clientY}:null
 },{passive:true})
 dialog.addEventListener('touchcancel',()=>{tap=null})
 dialog.addEventListener('touchend',e=>{
  const start=tap,t=e.changedTouches[0];tap=null
  if(!start||e.touches.length||!e.cancelable||!t||Math.hypot(t.clientX-start.x,t.clientY-start.y)>11)return
  if(document.elementFromPoint(t.clientX,t.clientY)?.closest('button')!==start.b)return
  e.preventDefault()
  start.b.click()
 },{passive:false})
 board.onpointerdown=e=>{
  if(active||saving||e.button!==0||confirm)return
  e.preventDefault();input.blur()
  if(!pen.isPointInPath(cuts[index],...coords(e)))return
  board.setPointerCapture(e.pointerId)
  const op={ink:eraser?-1:colour,w:+q('width').value*(eraser?3.4:1),p:coords(e)}
  active={op,id:e.pointerId};add(op)
 }
 function draw(e){
  if(!active||active.id!==e.pointerId)return
  const {op}=active
  const events=e.getCoalescedEvents?.()
  for(const sample of events?.length?events:[e]){
   const [x,y]=coords(sample),p=op.p,k=p.length-2
   if(x===p[k]&&y===p[k+1])continue
   p.push(x,y);stroke(pen,op,k)
  }
 }
 board.onpointermove=draw
 board.onpointerup=e=>{if(active?.id===e.pointerId){draw(e);finishStroke()}}
 board.onpointercancel=board.onlostpointercapture=e=>{if(active?.id===e.pointerId)finishStroke()}
 q('eraser').onclick=()=>{eraser=!eraser;updateButtons()}
 q('type').onclick=()=>{const r=q('type-row');if(!r.hidden)insert();if(input.value.trim())return;r.hidden=!r.hidden;if(!r.hidden)input.focus();updateButtons()}
 input.oninput=()=>{input.setCustomValidity('');dirty=true;updateButtons()}
 q('insert').onclick=()=>{insert();input.focus()}
 function replay(){dirty=true;redraw(pen,ops);updateButtons()}
 q('undo').onclick=()=>{if(!saving&&ops.length){redo.push(ops.pop());replay()}}
 q('redo').onclick=()=>{if(!saving&&redo.length){ops.push(redo.pop());replay()}}
 q('clear').onclick=()=>{if(!saving){input.value='';redo=ops.slice().reverse();ops=[];replay()}}
 q('new').onclick=()=>change(()=>{draft();pane('draw');status()})
 q('to-box').onclick=()=>pane('box')
 q('to-draw').onclick=()=>pane('draw')
 function full(){
  const tmp=surface().getContext('2d')
  tmp.clip(cuts[index]);tmp.drawImage(board,0,0)
  const px=tmp.getImageData(0,0,S,S).data
  for(let k=3;k<px.length;k+=4)if(px[k]>40)return true
  return false
 }
 function changed(msg){
  source.updateWall(notes)
  if(source.active)source.setList(notes,selected)
  libraryView();status(msg)
 }
 async function attach(){
  if(!loaded||saving)return false
  finishStroke();insert()
  if(input.value.trim()){pane('draw');input.focus();return false}
  if(!full()){
   status('빈 메모에는 내용을 먼저 그려 주세요.')
   pane('draw')
   return false
  }
  const num=notes.findIndex(n=>n.id===editing)
  const id=editing||Array.from(crypto.getRandomValues(new Uint32Array(4)),n=>n.toString(16).padStart(8,'0')).join('')
  const note={id,shape:1,ops:structuredClone(ops),paper:index,when:num<0?Date.now():notes[num].when}
  saving=true;updateButtons()
  const result=await storage({op:'save',note})
  saving=false
  if(!result.ok)persistent=false
  if(num<0)notes.push(note);else notes[num]=note
  selected=id
  draft()
  changed(num<0?'벽에 붙였어요. 총 '+notes.length+'장입니다.':'메모를 수정했습니다.')
  q('grid').scrollTop=0
  return true
 }
 q('attach').onclick=async()=>{
  if(await attach()){
   q('to-box').classList.add('mn-saved')
   setTimeout(()=>q('to-box').classList.remove('mn-saved'),1050)
  }
 }
 q('delete').onclick=()=>{
  const pos=notes.findIndex(n=>n.id===selected)
  if(pos<0||saving)return
  const id=notes[pos].id
  prompt((pos+1)+'번 메모를 삭제할까요?',async()=>{
   saving=true;updateButtons()
   const result=await storage({op:'remove',id})
   saving=false
   if(!result.ok&&persistent){status('삭제하지 못했습니다. 다시 시도해 주세요.');updateButtons();return}
   notes.splice(pos,1);selected=notes.at(-1)?.id||null
   if(editing===id)draft()
   changed('메모를 삭제했습니다.')
  })
 }
 function close(){if(dialog.open)dialog.close()}
 function open(show='draw'){
  if(dialog.open||pausedUI||document.hidden)return
  stopMoving()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  pane(show);cancel();libraryView();status(hint)
  dialog.showModal();q('close').focus({preventScroll:true})
  call.hidden=bar.hidden=true
 }
 q('send').onclick=async()=>{
  if(!loaded||saving)return
  cancel()
  if(dirty&&(full()||input.value.trim())){
   if(!await attach())return
  }
  if(!notes.length||!dialog.open)return
  const id=q('screen').value
  close()
  source.send(id,notes.slice(),q('mode').value,+q('speed').value,selected)
  status('메모 '+notes.length+'장을 표시 중입니다.')
 }
 function restore(){
  source.restore();status('기존 전광판 화면을 복원했습니다.')
 }
 q('restore').onclick=restore
 q('wall').onclick=()=>{close();if(!groups.People.visible)env.show('People',true);env.walking(true);env.walkTo('memo')}
 q('close').onclick=close
 dialog.onclose=()=>{
  finishStroke();cancel()
  call.hidden=!near||pausedUI
  bar.hidden=!source.active||pausedUI||inWalk
  canvas.focus({preventScroll:true});env.requestDraw()
 }
 call.onclick=()=>open()
 library.onclick=()=>{
  document.querySelector('[data-tab="media"][aria-expanded=true]')?.click()
  open(notes.length?'box':'draw')
 }
 ctrl('edit').onclick=()=>open('box')
 ctrl('restore').onclick=restore
 ctrl('back').onclick=()=>source.move(-1)
 ctrl('next').onclick=()=>source.move(1)
 ctrl('pause').onclick=()=>source.pause()
 window.addEventListener('keydown',e=>{
  if(dialog.open){
   e.stopImmediatePropagation()
   if(e.key==='Enter'&&e.target===input&&!e.isComposing){e.preventDefault();insert();return}
   if(e.code==='Escape'&&!e.isComposing){e.preventDefault();if(confirm)cancel();else close()}
   if((e.ctrlKey||e.metaKey)&&e.code==='KeyZ'&&e.target!==input){e.preventDefault();q(e.shiftKey?'redo':'undo').click()}
   return
  }
  if(e.ctrlKey||e.metaKey||e.altKey||e.repeat||e.target.closest?.('input,select,textarea,[contenteditable]'))return
  if(e.code==='KeyN'&&!call.hidden&&near&&!pausedUI){
   e.preventDefault();e.stopImmediatePropagation();open()
  }
 },{capture:true,signal})
 function update(walk,blocked){
  const p=camera.position,x=p.x*.996304+(p.z-28.63)*.085894,z=(p.z-28.63)*.996304-p.x*.085894
  const distance=Math.hypot(x-Math.max(38.57,Math.min(41.34,x)),z+1.07)
  const visible=!!(walk&&groups.People.visible&&x<43.43&&z> -1.08&&distance<(near?4.38:4.03)&&p.y>.7&&p.y<3.6)
  if(visible!==near||pausedUI!==blocked||walk!==inWalk){
   inWalk=walk
   near=visible;pausedUI=blocked
   call.hidden=!near||blocked||dialog.open
   bar.hidden=!source.active||blocked||dialog.open||inWalk
   if(blocked)close()
  }
 }
 function end(){source.end();pausedUI=false;bar.hidden=!source.active||inWalk;near=false}
 function begin(){update(false,true);source.begin()}
 function dispose(){
  source.dispose()
  for(const el of [dialog,bar,call,library])el.remove()
 }
 signal.addEventListener('abort',dispose,{once:true})
 storage({op:'list'}).then(result=>{
  if(signal.aborted)return
  persistent=!!result.ok
  if(Array.isArray(result.items))notes.push(...result.items.filter(n=>n&&typeof n.id==='string'&&Array.isArray(n.ops)&&Number.isInteger(n.paper)&&n.paper>=0&&n.paper<5).map(n=>adapt(n,redraw)).sort((a,b)=>a.when-b.when))
  selected=notes.at(-1)?.id||null
  loaded=true
  if(notes.length)source.updateWall(notes)
  if(!dirty)draft()
  if(dialog.open)libraryView()
  library.lastElementChild.textContent=notes.length+'장 →'
  status()
 })
 let visible=true
 return {get open(){return dialog.open},get count(){return notes.length},get playing(){return visible&&source.running},
  get board(){return source.active?.id},get originalFormat(){return source.active?.id==='Donga'?source.active.fmt:null},
  legacy:source.legacy,setVisible(on){visible=on},
  update,begin,end,live:now=>visible&&source.live(now),movie:source.movie,restore:source.restore,close}
}
