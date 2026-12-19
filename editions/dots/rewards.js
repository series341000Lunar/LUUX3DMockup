import {goods,logo} from './prizes.json' with {type:'json'}
import {renderKey,souvenir} from './keycap.js'
import './rewards.css'

const icon=path=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2" aria-hidden="true"><path d="'+path+'"/></svg>'
const storeKey='luux.plaza.keycaps.1'
function collection(){
 const counts=[0,0,0,0]
 // file:// hosts and private windows may only support an in-memory collection.
 try{
  const a=JSON.parse(localStorage.getItem(storeKey))
  if(Array.isArray(a)&&a.length===4&&a.every(n=>Number.isSafeInteger(n)&&n>=0))return a
 }catch{}
 return counts
}
const artCache=new Map()
async function image(id,lit){
 const k=id+':'+lit
 if(!artCache.has(k))artCache.set(k,(await renderKey(id,lit)).toDataURL('image/png'))
 return artCache.get(k)
}
export function rewardBooth({camera,canvas,signal,stopMoving}){
 const ui=document.getElementById('interface')
 const empty={update(){},dismiss(){},get open(){return false}}
 if(!ui||document.body.classList.contains('embedded'))return empty
 const call=document.createElement('button')
 call.id='dot-reward-call';call.hidden=true
 call.setAttribute('aria-haspopup','dialog')
 call.innerHTML='<span class="dc-orb"><img alt="" src="'+goods[3].url+'"></span><span>닷츠 키링 뽑기</span><kbd>B</kbd>'
 const dialog=document.createElement('dialog')
 dialog.id='dot-reward'
 dialog.setAttribute('aria-labelledby','dc-title')
 dialog.innerHTML=`
 <div class="dc-view">
  <div class="dc-mark">닷생본부 <i>KEYCAP</i></div>
  <button class="dc-close" aria-label="닫고 보행 계속하기">${icon('M5 5L19 19M19 5L5 19')}</button>
  <div class="dc-pieces" aria-hidden="true"></div>
  <div class="dc-drop" aria-hidden="true"><b></b><b></b><img alt="" src="${logo}"></div>
  <button class="dc-key" aria-label="키캡 조명" aria-pressed="false"><img alt=""></button>
 </div>
 <div class="dc-info">
  <h2 id="dc-title" aria-live="polite"></h2>
  <p class="dc-tip"></p>
  <div class="dc-collection">
   <div class="dc-label">내 키링<span class="dc-count"></span></div>
   <div class="dc-list" role="group" aria-label="수집한 키링"></div>
  </div>
  <div class="dc-actions">
   <button class="dc-save">${icon('M12 3V15m-4-4 4 4 4-4M4 16v4h16v-4')} 이미지 저장</button>
   <button class="dc-next">${icon('M4 5v5h5m-5 0a8 8 0 1 1 1 7')} 다시 뽑기</button>
  </div>
  <p class="dc-note">가상 기념품 · 실물 교환 불가</p>
 </div>`
 document.body.append(call,dialog)
 const q=s=>dialog.querySelector('.dc-'+s),title=dialog.querySelector('h2')
 const key=q('key'),art=key.querySelector('img'),next=q('next'),save=q('save'),tip=q('tip')
 const counts=collection()
 window.addEventListener('dots:restore',({detail})=>{
  if(Array.isArray(detail)&&detail.length===4&&detail.every(n=>Number.isSafeInteger(n)&&n>=0)){
   detail.forEach((v,i)=>{counts[i]=Math.max(v,counts[i])})
   if(dialog.open)updateCollection()
  }
 },{signal})
 let inside=false,busy=false,claim=0,id=0,lit=false,timer=0
 const badges=goods.map((g,index)=>{
  const button=document.createElement('button')
  button.style.setProperty('--tile',g.soft)
  button.innerHTML='<img alt="" src="'+g.url+'"><span hidden></span>'
  button.onclick=()=>{if(!busy&&counts[index])select(index)}
  q('list').append(button)
  return button
 })
 for(let i=0;i<22;i++){
  const el=document.createElement('i'),angle=i*2.4
  el.style.cssText='--c:'+goods[i%4].colour+';--dx:'+Math.round(202*Math.cos(angle))+'px;--dy:'+Math.round(159*Math.sin(angle))+'px;--delay:'+(i%4)*.038+'s;--turn:'+(i*37+107)+'deg'
  q('pieces').append(el)
 }
 function updateCollection(){
  q('count').textContent=counts.filter(Boolean).length+' / 4'
  badges.forEach((b,i)=>{
   b.disabled=!counts[i]||busy
   b.setAttribute('aria-current',String(!busy&&i===id))
   b.setAttribute('aria-label',counts[i]?goods[i].name+' 키링 '+counts[i]+'개 보기':'미수집 키링 '+(i+1))
   b.title=counts[i]?goods[i].name:'아직 만나지 못한 닷'
   const label=b.querySelector('span')
   label.hidden=counts[i]<2
   label.textContent=counts[i]>99?'99+':String(counts[i])
  })
 }
 function colours(g){
  dialog.style.setProperty('--theme',g.colour)
  dialog.style.setProperty('--paperKey',g.soft)
 }
 function info(){
  key.setAttribute('aria-pressed',String(lit))
  tip.textContent=lit?'불이 켜졌어요. 한 번 더 누르면 꺼져요.':'키캡을 눌러 불을 켜 보세요.'
 }
 async function select(index,roll=false){
  const current=++claim
  busy=true;id=index;lit=false
  key.disabled=next.disabled=save.disabled=true
  dialog.classList.remove('drawing','reveal')
  updateCollection()
  if(roll){
   colours({soft:'#e4edff',colour:'#407bfe'})
   title.textContent='어떤 닷이 나올까요?';tip.textContent='캡슐을 열고 있어요.'
   dialog.classList.add('drawing')
  }
  try{
   const [url]=await Promise.all([image(id,false),image(id,true),new Promise(r=>{timer=setTimeout(r,roll&&!matchMedia('(prefers-reduced-motion: reduce)').matches?970:0)})])
   if(current!==claim||!dialog.open)return
   if(roll){
    counts[id]++
    window.dispatchEvent(new CustomEvent('dots:save',{detail:counts.slice()}))
    try{localStorage.setItem(storeKey,JSON.stringify(counts))}catch{}
   }
   colours(goods[id])
   art.src=url;art.alt=goods[id].shape+' 모양의 '+goods[id].name+' 키캡 키링'
   title.textContent=goods[id].name+' 키캡 키링'
   info()
   key.disabled=save.disabled=false
   if(roll)dialog.classList.add('reveal')
  }catch{
   title.textContent='키링을 불러오지 못했어요'
   tip.textContent='다시 뽑기를 눌러 주세요.'
  }finally{
   if(current===claim){
    dialog.classList.remove('drawing');busy=false;next.disabled=false
    updateCollection()
   }
  }
 }
 function draw(){
  if(busy||!inside||ui.hidden)return
  stopMoving()
  if(document.pointerLockElement===canvas)document.exitPointerLock()
  if(!dialog.open){dialog.showModal();q('close').focus({preventScroll:true})}
  call.hidden=true
  // Virtual draw only. Each variant has one of four equally likely slots.
  select(crypto.getRandomValues(new Uint8Array(1))[0]%4,true)
 }
 key.onclick=async()=>{
  if(busy)return
  lit=!lit;info()
  art.src=await image(id,lit)
 }
 save.onclick=async()=>{
  if(busy)return
  const item=id
  const c=await souvenir(item,lit)
  const a=document.createElement('a')
  a.download='Dots_'+goods[item].id+'_Keycap.png';a.href=c.toDataURL('image/png')
  dialog.append(a);a.click();a.remove()
 }
 function dismiss(){
  if(dialog.open)dialog.close()
 }
 dialog.addEventListener('close',()=>{
  claim++;busy=false;dialog.classList.remove('drawing','reveal')
  call.hidden=!inside
  if(inside)canvas.focus({preventScroll:true})
 })
 q('close').onclick=dismiss
 call.onclick=draw;next.onclick=draw
 dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss()
 })
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(dialog.open){
   e.stopImmediatePropagation()
   if(e.code==='Escape'){e.preventDefault();dismiss()}
   return
  }
  if(e.code!=='KeyB'||e.repeat||call.hidden||ui.hidden||!inside||e.target.closest?.('input,select,textarea,[contenteditable]'))return
  e.preventDefault();e.stopImmediatePropagation();draw()
 },{capture:true,signal})
 signal.addEventListener('abort',()=>{claim++;clearTimeout(timer);dialog.remove();call.remove()},{once:true})
 function update(walking){
  let valid=false,board=false
  if(walking&&!ui.hidden&&!document.hidden){
   const p=camera.position,dx=p.x,dz=p.z-28.63
   const x=dx*.996304+dz*.085894,z=dz*.996304-dx*.085894
   const distance=Math.hypot(x-Math.max(45.19,Math.min(51.29,x)),z+1.88)
   board=Math.hypot(x-52.47,z+.236)<2.42
   valid=x>=43.43&&z> -2.28&&distance<(inside?4.28:3.98)&&p.y>.6&&p.y<3.4
  }
  if(valid)call.classList.toggle('dc-at-board',board)
  if(valid===inside)return
  inside=valid
  call.hidden=!valid||dialog.open
  if(!valid)dismiss()
 }
 return {update,dismiss,get open(){return dialog.open}}
}
