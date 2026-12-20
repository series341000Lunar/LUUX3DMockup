export const kiosk=new URLSearchParams(location.search).get('kiosk')==='1'
const id=s=>document.getElementById(s)
const notes=new Map()
export function guestNote({op,token,note,id}){
 if(op==='save')notes.set(note.id,note)
 else if(op==='remove')notes.delete(id)
 return Promise.resolve({token,ok:true,items:op==='list'?[...notes.values()]:undefined})
}
export function access(retry,send){
 let menu=id('event-access')
 if(!menu){
  menu=document.createElement('div')
  menu.id='event-access'
  id('home').append(menu)
 }
 menu.innerHTML='<label>3D 화질 <select aria-label="3D 화질"><option value="auto">자동</option><option value="lite">간편</option><option value="full">기본</option></select></label><span></span>'
 const choice=menu.querySelector('select')
 const mobile=matchMedia('(pointer: coarse), (max-width: 760px)')
 const lite=()=>choice.value==='lite'||(choice.value==='auto'&&(mobile.matches||navigator.connection?.saveData===true))
 function quality(){
  choice.options[0].textContent='자동 · '+((mobile.matches||navigator.connection?.saveData===true)?'간편':'기본')
  menu.querySelector('span').textContent=kiosk?'공용 기기 · 임시 보관':lite()?'간편 모드는 반사와 그림자를 줄여요':'개인용 · 이 브라우저에 저장'
  send(lite())
 }
 choice.onchange=quality
 mobile.addEventListener('change',quality)
 quality()
 const panel=id('cityLoading')
 const info=document.createElement('span'),actions=document.createElement('div')
 info.setAttribute('role','status')
 actions.innerHTML='<button>다시 시도</button><button>레거시로 보기</button><button>홈</button>'
 panel.append(info,actions)
 actions.children[0].onclick=retry
 actions.children[1].onclick=()=>window.luuxStudio.open('legacy')
 actions.children[2].onclick=()=>window.luuxStudio.open('home')
 let timer
 function state(value){
  clearTimeout(timer)
  if(value==='ready')return
  panel.classList.toggle('broken',value==='error')
  actions.firstChild.hidden=value!=='error'
  info.textContent=value==='error'?'3D를 다시 열거나 사진으로 볼 수 있어요.':'건물과 광장을 불러오고 있어요. 처음에는 시간이 걸릴 수 있어요.'
  if(value==='loading')timer=setTimeout(()=>{
   info.textContent='예상보다 오래 걸리고 있어요. 계속 기다리거나 다시 시도해 주세요.'
   actions.firstChild.hidden=false
  },15000)
 }
 function query(){
  const src=new URLSearchParams(location.search)
  const q=src.get('mode')==='3d'?src:new URLSearchParams()
  if(kiosk)q.set('kiosk','1')
  q.set('dotsLite',lite()?'1':'0')
  return q.toString()
 }
 return {state,query,quality,activity:kiosk?visitors(menu):()=>{}}
}
function visitors(menu){
 const next=document.createElement('button')
 next.textContent='다음 방문객'
 menu.append(next)
 const dialog=document.createElement('dialog')
 dialog.id='dots-idle'
 dialog.innerHTML='<strong>공용 기기 이용을 마칠까요?</strong><p>다음 방문객을 위해 이번 메모와 키링을 지웁니다.</p><p></p><button autofocus>계속 이용</button> <button>다음 방문객</button>'
 document.body.append(dialog)
 let last=Date.now(),manual=false
 function reset(){
  // A fresh document drops the private channel, files, drafts and all guest memory.
  const url=new URL(location.href)
  url.search='?kiosk=1'
  url.hash='home'
  if(location.search!==url.search){location.replace(url);return}
  location.replace('#home')
  location.reload()
 }
 function activity(){if(!dialog.open)last=Date.now()}
 function tick(){
  if(window.luuxStudio?.saving){last=Date.now();return}
  const left=Math.ceil((last+120000-Date.now())/1000)
  if(left<=0){reset();return}
  if(left<=20&&!dialog.open){manual=false;dialog.showModal()}
  if(dialog.open)dialog.querySelector('p+p').textContent=manual&&left>20?'':left+'초 후 홈으로 돌아갑니다.'
 }
 next.onclick=()=>{manual=true;dialog.showModal();tick()}
 dialog.oncancel=e=>{e.preventDefault();dialog.querySelector('button').click()}
 dialog.querySelector('button').onclick=()=>{dialog.close();activity()}
 dialog.lastChild.onclick=reset
 for(const name of ['pointerdown','pointermove','keydown','input','wheel'])window.addEventListener(name,activity,{capture:true,passive:true})
 document.addEventListener('visibilitychange',tick)
 window.addEventListener('pageshow',e=>{if(e.persisted)reset()})
 setInterval(tick,500)
 return activity
}
