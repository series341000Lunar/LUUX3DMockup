import demo from './Seoul-Dots.json' with {type:'json'}
import launch from './connect/Connect-the-Dots.json' with {type:'json'}
import birth from './connect/Ignition.json' with {type:'json'}
const joined={...birth,takes:birth.takes.concat(launch.takes)}
import first from './connect/First-Light.json' with {type:'json'}
const complete={...first,takes:first.takes.concat(joined.takes)}
import montage from './connect/Encounters.json' with {type:'json'}
const story={...complete,takes:complete.takes.concat(montage.takes)}
import landmarks from './connect/Landmarks.json' with {type:'json'}
const mainfilm={...story,takes:story.takes.concat(landmarks.takes),
 sun:story.sun.concat(landmarks.sun.map(k=>({...k,frame:1020+k.frame})))}
import climax from './connect/Constellation.json' with {type:'json'}
const film45={...mainfilm,takes:mainfilm.takes.concat(climax.takes),
 sun:mainfilm.sun.concat(climax.sun.map(k=>({...k,frame:1170+k.frame})))}
import finale from './connect/Finale.json' with {type:'json'}
const film50={...film45,takes:film45.takes.concat(finale.takes)}
import {revisionProgram,excerpt} from './connect/revision/program.js'
const revision=revisionProgram(film50)
const landing=excerpt(revision,1,4)
import {masterProgram} from './connect/r3/program.js'
const r3=masterProgram(revision)
import {fourthProgram} from './connect/r4/program.js'
const r4=fourthProgram(r3)
import {fifthProgram} from './connect/r5/program.js'
const r5=fifthProgram(r4)
import {sixthProgram} from './connect/r6/program.js'
const r6=sixthProgram(r5)
import {seventhProgram} from './connect/r7/program.js'
const r7=seventhProgram(r6)
import {eighthProgram} from './connect/r8/program.js'
const r8=eighthProgram(r7)
import {ninthProgram} from './connect/r9/program.js'
const r9=ninthProgram(r8)
import {ninthBProgram} from './connect/r9/retime.js'
const r9b=ninthBProgram(r9)
import {tenthProgram} from './connect/r10/program.js'
const r10=tenthProgram(r9b)
import {eleventhProgram} from './connect/r11/program.js'
const r11=eleventhProgram(r10)
import {twelfthProgram} from './connect/r12/program.js'
const r12=twelfthProgram(r11)
const programs={demo,r12,r11,r10,r9b,r9,r8,r7,r6,r5,r4,r3,revision,landing,connect:launch,birth,ignition:joined,first,complete,montage,story,landmarks,mainfilm,climax,film45,finale,film50}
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
 let saved=null,last='',lastPlay=null,show=demo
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
 function start(next){
  if(saved&&show===next){restart();return true}
  if(saved)finish()
  show=next;last='';lastPlay=null
  $('tourJoin').hidden=show!==demo
  const range=show===r12?'R12  ·  00–82.5':show===r11?'R11  ·  00–92.5':show===r10?'R10  ·  00–77.5':show===r9b?'R9B  ·  00–74.8':show===r9?'R9  ·  00–74.8':show===r8?'R8  ·  00–71':show===r7?'R7  ·  00–66':show===r6?'R6  ·  00–64':show===r5?'R5  ·  00–63':show===r4?'R4  ·  00–63':show===r3?'R3  ·  00–56':show===revision?'R2  ·  00–50':show===landing?'R2  ·  23–29':show===film50?'00–50':show===finale?'45–50':show===film45?'00–45':show===climax?'39–45':show===mainfilm?'00–39':show===landmarks?'34–39':show===story?'00–34':show===montage?'26–34':show===launch?'21–26':show===birth?'12–21':show===first?'00–12':show===complete?'00–26':'12–26'
  $('tourFinish').querySelector('strong').textContent=show!==demo?'CONNECT THE DOTS  ·  '+range+' s':'나의 다짐도 서울에 띄워 볼까요?'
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
  if(show!==demo){
   // Compile the morph targets and ribbon shader before starting playback.
   try{d.seek(0);api.shotControl.warmConnect()}
   catch(error){finish();throw error}
  }
  d.play();sync();return true
 }
 function visit(id){
  if(Object.hasOwn(programs,id))return start(programs[id])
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
  toast(show===demo?'서울 시연 10컷을 불러왔습니다. 컷과 전광판 연출을 편집할 수 있습니다.':'Connect the Dots · '+d.info().seconds+' s')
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
 choice.add(new Option('닷츠 비행','connect'))
 choice.add(new Option('닷츠 · R2','revision'))
 choice.add(new Option('닷츠 · R3','r3'))
 choice.add(new Option('닷츠 · R4','r4'))
 choice.add(new Option('닷츠 · R5','r5'))
 choice.add(new Option('닷츠 · R6','r6'))
 choice.add(new Option('닷츠 · R7','r7'))
 choice.add(new Option('닷츠 · R8','r8'))
 choice.add(new Option('닷츠 · R9','r9'))
 choice.add(new Option('닷츠 · R9B','r9b'))
 choice.add(new Option('닷츠 · R10','r10'))
 choice.add(new Option('닷츠 · R11','r11'))
 choice.add(new Option('닷츠 · R12','r12'))
 choice.onchange=()=>d.setCue(choice.value)
 $('ctEase').after(choice)
 const playLaunch=document.createElement('button')
 playLaunch.id='ctConnect'
 playLaunch.textContent='▶  Connect the Dots R12'
 playLaunch.title='Connect the Dots · 01:22:15'
 playLaunch.onclick=()=>visit('r12')
 const original=document.createElement('button')
 original.className='ct-original'
 original.id='ctOriginal'
 original.title='Connect the Dots · 첫 편집본 00–50 s'
 original.textContent='R1'
 original.onclick=()=>visit('film50')
 const second=original.cloneNode()
 second.id='ctSecond'
 second.title='Connect the Dots · R2 · 00–50 s'
 second.textContent='R2'
 second.onclick=()=>visit('revision')
 const third=original.cloneNode()
 third.id='ctThird'
 third.title='Connect the Dots · R3 · 00–56 s'
 third.textContent='R3'
 third.onclick=()=>visit('r3')
 const fourth=original.cloneNode()
 fourth.id='ctFourth'
 fourth.title='Connect the Dots · R4 · 01:03'
 fourth.textContent='R4'
 fourth.onclick=()=>visit('r4')
 const fifth=original.cloneNode()
 fifth.id='ctFifth'
 fifth.title='Connect the Dots · R5 · 01:03'
 fifth.textContent='R5'
 fifth.onclick=()=>visit('r5')
 const sixth=original.cloneNode()
 sixth.id='ctSixth'
 sixth.title='Connect the Dots · R6 · 01:04'
 sixth.textContent='R6'
 sixth.onclick=()=>visit('r6')
 const seventh=original.cloneNode()
 seventh.id='ctSeventh'
 seventh.title='Connect the Dots · R7 · 01:06'
 seventh.textContent='R7'
 seventh.onclick=()=>visit('r7')
 const eighth=original.cloneNode()
 eighth.id='ctEighth'
 eighth.title='Connect the Dots · R8 · 01:11'
 eighth.textContent='R8'
 eighth.onclick=()=>visit('r8')
 const ninth=original.cloneNode()
 ninth.id='ctNinth'
 ninth.title='Connect the Dots · R9 · 01:14:24'
 ninth.textContent='R9'
 ninth.onclick=()=>visit('r9')
 const ninthB=original.cloneNode()
 ninthB.id='ctNinthB'
 ninthB.title='Connect the Dots · R9B · 01:14:24'
 ninthB.textContent='R9B'
 ninthB.onclick=()=>visit('r9b')
 const tenth=original.cloneNode()
 tenth.id='ctTenth'
 tenth.title='Connect the Dots · R10 · 01:17:15'
 tenth.textContent='R10'
 tenth.onclick=()=>visit('r10')
 const eleventh=original.cloneNode()
 eleventh.id='ctEleventh'
 eleventh.title='Connect the Dots · R11 · 01:32:15'
 eleventh.textContent='R11'
 eleventh.onclick=()=>visit('r11')
 choice.after(playLaunch,eleventh,tenth,ninthB,ninth,eighth,seventh,sixth,fifth,fourth,third,second,original)
 const emptyLaunch=playLaunch.cloneNode(true)
 emptyLaunch.id='ctConnectEmpty'
 emptyLaunch.onclick=playLaunch.onclick
 $('ctDemo').after(emptyLaunch)
 return {sync,finish,active,visit,project:()=>structuredClone(saved?show:demo)}
}
