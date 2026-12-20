import show from './Seoul-Dots.json' with {type:'json'}
import './tour-player.css'

const $=id=>document.getElementById(id)
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const button=(id,title,path)=>'<button id="'+id+'" title="'+title+'" aria-label="'+title+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg></button>'

// Playback, scrubbing, editing and export all use the existing director.
export function mountTour(api,d,toast){
 const panel=document.createElement('section')
 panel.id='luux-tour';panel.hidden=true;panel.setAttribute('aria-label','닷생본부 자동 시연')
 panel.innerHTML=`
 <div class="tour-caption"><small id="tourCounter"></small><strong id="tourTake"></strong></div>
 <div class="tour-controls">
  ${button('tourRestart','처음부터','M5 5v14M19 5 8 12l11 7Z')}
  ${button('tourPlay','일시정지','M8 5v14M16 5v14')}
  <output id="tourClock"></output>
  <div class="tour-rail"><div id="tourTicks"></div><input type="range" min="0" step="1" id="tourSeek" aria-label="시연 위치"></div>
  <button id="tourEdit">연출에서 열기</button>
  ${button('tourStop','시연 종료','M5 5l14 14M19 5 5 19')}
 </div>
 <div id="tourFinish" hidden><strong>나의 다짐도 서울에 띄워 볼까요?</strong>
 <div><button id="tourAgain">다시 보기</button><button id="tourJoin">메모 쓰러 가기 →</button></div></div>`
 document.body.append(panel)
 let saved=null,last='',lastPlay=null
 const active=()=>!!saved
 function sync(){
  if(!saved)return
  const {frame,total,fps,take,playing}=d.info()
  const title=show.takes[take].name
  const final=frame>=total-1&&!playing
  $('tourFinish').hidden=!final
  if(last!==title){
   last=title
   $('tourTake').textContent=title
   $('tourCounter').textContent='LUUX   /   '+String(take+1).padStart(2,'0')+'   ·   '+show.takes.length
  }
  const time=stamp(frame/fps)
  $('tourClock').textContent=(final?stamp(total/fps):time)+' / '+stamp(total/fps)
  $('tourSeek').value=frame
  $('tourSeek').setAttribute('aria-valuetext',time+' · '+title)
  $('tourSeek').style.setProperty('--played',(100*frame/(total-1))+'%')
  if(playing!==lastPlay){
   lastPlay=playing
   const btn=$('tourPlay')
   btn.title=playing?'일시정지':'재생'
   btn.setAttribute('aria-label',btn.title)
   btn.querySelector('path').setAttribute('d',playing?'M8 5v14M16 5v14':'M7 4l12 8-12 8Z')
  }
 }
 function finish(){
  if(!saved)return
  const prior=saved;saved=null
  panel.hidden=true;document.body.classList.remove('touring')
  prior.restore()
  if(!document.hidden)api.renderer.domElement.focus({preventScroll:true})
 }
 function start(){
  if(saved){restart();return true}
  if(d.info().recording)throw Error('동선 녹화를 먼저 종료하세요.')
  saved={restore:d.preview(show)}
  panel.hidden=false;document.body.classList.add('touring')
  const {total}=d.info()
  $('tourSeek').max=total-1
  let n=0
  $('tourTicks').replaceChildren(...show.takes.slice(0,-1).map(t=>{
   n+=t.frames
   const marker=document.createElement('i')
   marker.style.left=(100*n/total)+'%'
   return marker
  }))
  $('tourPlay').focus({preventScroll:true})
  d.play();sync();return true
 }
 function visit(id){
  if(id==='demo')return start()
  if(!['memo','keycaps','creator','entrance','studio'].includes(id))throw Error('잘못된 체험 위치입니다.')
  finish()
  d.close()
  if($('interface').hidden)$('showUI').click()
  if(!api.groups.People.visible)api.show('People',true)
  api.walking(true)
  const dest=id==='entrance'?'plaza':id
  if(api.walkTo(dest)===false)throw Error('이동할 위치를 찾을 수 없습니다.')
  if(id==='memo')$('memo-open')?.click()
  if(id==='keycaps')requestAnimationFrame(()=>{if(!$('dot-reward-call')?.hidden)$('dot-reward-call')?.click()})
  return true
 }
 function toggle(){if(d.info().playing)d.pause();else d.play();sync()}
 function restart(){d.seek(0);d.play();sync()}
 function scrub(n){d.seek(n);sync()}
 $('tourSeek').oninput=e=>scrub(+e.target.value)
 $('tourRestart').onclick=$('tourAgain').onclick=restart
 $('tourPlay').onclick=toggle
 $('tourStop').onclick=finish
 $('tourJoin').onclick=()=>visit('memo')
 $('tourEdit').onclick=()=>{
  d.pause();sync()
  if(saved&&d.hadProject()&&!confirm('시연을 연출 편집기로 가져올까요? 이전 작업은 실행 취소로 돌아갈 수 있습니다.'))return
  const at=d.info().frame
  finish()
  d.load(show);d.open();d.layout(false);d.seek(at)
  toast('서울 시연 10컷을 불러왔습니다. 컷과 전광판 연출을 편집할 수 있습니다.')
 }
 window.addEventListener('keydown',e=>{
  if(!active()||e.metaKey||e.altKey||e.ctrlKey)return
  e.stopImmediatePropagation()
  if(e.code==='Escape'){e.preventDefault();finish()}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
  if(['ArrowLeft','ArrowRight'].includes(e.code)){
   e.preventDefault()
   scrub(d.info().frame+(e.code==='ArrowLeft'?-1:1)*d.info().fps)
  }
 },true)
 // Keep a changed tab or a blocked export from continuing behind the dialog.
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active()){d.pause();sync()}})
 const choice=document.createElement('select')
 choice.id='ctSceneCue';choice.title='현재 테이크 전광판 연출';choice.setAttribute('aria-label',choice.title)
 for(const [value,name] of [['','내 전광판'],['city','기본 광고'],['wall','메모 벽'],['flight','메모 모아 붙이기'],['posted','메모 고정'],['finale','메모 한 장']]){
  choice.add(new Option(name,value))
 }
 choice.onchange=()=>d.setCue(choice.value)
 $('ctEase').after(choice)
 return {sync,finish,active,visit,project:()=>structuredClone(show)}
}
