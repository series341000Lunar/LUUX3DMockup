import {sequence} from './sequence.js'
import {defaults,chooseMode} from './projection.js'
import {fromFile,sample,free} from './assets.js'
import {icon,applyIcons} from './icons.js'
const titles=['동아미디어센터','일민미술관']
const modes={flat:'일반 전개도',wide:'16:9 프리셋',cover:'가운데 맞춤',front75f:'Front 75F',back75f:'Back 아나몰픽'}
const two=x=>String(x).padStart(2,'0')
const clock=s=>Number.isFinite(s)?two(Math.floor(s/60))+':'+two(Math.floor(s%60)):'00:00'
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
const button=(role,text)=>'<button type="button" data-action="'+role+'">'+text+'</button>'
const number=(i,id,label,min,max)=>'<input aria-label="'+titles[i]+' '+label+'" data-field="'+id+'" type="number" min="'+min+'" max="'+max+'" step="0.01">'
export function setupSlots(host,draw,message,changed,memoControl){
 const slots=[0,1].map(i=>{
  const section=document.createElement('section')
  const code=i?'ILMIN':'LUUX'
  const dims=i?'3720 × 1152':'4728 × 5760'
  const options=['flat','wide','cover',...(i?[]:['front75f','back75f'])].map(key=>'<option value="'+key+'">'+modes[key]+'</option>').join('')
  section.id='slot-'+code
  section.className='panel'
  section.innerHTML=`<div class="headslot">
   <h3>${titles[i]} <small>${code}</small></h3>
   <button class="eye" aria-pressed="true" aria-label="${titles[i]} 전광판 표시" title="전광판 표시"></button>
   </div>
   <input hidden multiple type="file" aria-label="${titles[i]} 이미지 또는 영상 선택" accept=".jpg,.jpeg,.png,.webp,.avif,.mp4,.webm,.m4v,.mov">
   <button class="drop" aria-label="${titles[i]} 파일 선택"><span class="swatch ${i?'sampleB':''}"></span>
    <span><b>파일 선택</b><small>영상 · 이미지 · 연속 번호 여러 장</small></span><i data-i="upload"></i></button>
   <div class="media-controls" hidden>
    <button class="playBtn" aria-label="재생 또는 일시 정지"></button>
    <input type="range" class="seek" min="0" max="1000" step="1" aria-label="${titles[i]} 영상 탐색">
    <span class="timer"></span>
   </div>
   <div class="media-controls memo-controls" hidden>
    <button data-memo="back" aria-label="이전 메모">이전</button>
    <button data-memo="pause"></button>
    <button data-memo="next" aria-label="다음 메모">다음</button>
    <span></span>
   </div>
   <div class="slotactions"><span class="hint">${dims}</span>
    <span>
     <button class="textButton remove" hidden>해제</button>
     <button class="adjust" aria-expanded="false"><i data-i="edit"></i>세부 조정</button>
    </span>
   </div>
   <div class="settings" hidden>
    <label class="field">입력 형식<select data-field="mode" aria-label="${titles[i]} 입력 형식"><option value="auto">자동 인식</option>${options}</select></label>
    <label class="field">밝기<input data-field="exposure" type="range" min="0" max="3" value="1" step=".05"><output>1.00</output></label>
    <label class="field">색조<input data-field="tone" type="color" value="#ffffff"></label>
    <div class="field">위치 U / V<span class="pair">${number(i,'offsetU','U 위치',-2,2)}${number(i,'offsetV','V 위치',-2,2)}</span></div>
    <div class="field">배율 U / V<span class="pair">${number(i,'scaleU','U 배율',.01,10)}${number(i,'scaleV','V 배율',.01,10)}</span></div>
    <nav>${button('flipX','좌우 반전')}${button('flipY','상하 반전')}${button('quarter','회전 90°')}</nav>
    <div class="switches"><label class="check"><input data-field="repeat" type="checkbox">UV 반복</label><button data-action="reset" class="textButton">설정 초기화</button></div>
   </div>`
  host.appendChild(section)
  applyIcons(section)
  const q=s=>section.querySelector(s),settings=defaults()
  const slot={settings,media:null,memo:null,sourceKey:'default',code,i,request:0,section,resume:false}
  const fileInput=q('input[type=file]'),seek=q('.seek'),eye=q('.eye')
  function transport(){
   if(slot.memo)return
   const video=slot.media?.video
   if(!video)return
   const tick=video.currentTime,duration=video.duration
   const time=q('.timer')
   const read=clock(tick)+' / '+clock(duration)
   if(time.textContent!==read)time.textContent=read
   if(!video.seeking)seek.value=duration?1000*tick/duration:0
  }
  function sync(){
   const media=slot.media
   const mode=chooseMode(i,media,settings)
   section.classList.toggle('off',!settings.enabled)
   eye.innerHTML=icon(settings.enabled?'eye':'hidden')
   eye.setAttribute('aria-pressed',String(settings.enabled))
   q('.hint').textContent=slot.memo?'닷생본부 메모':(media?.sample||!media)&&settings.mode==='auto'?dims:modes[mode]
   q('output').textContent=settings.exposure.toFixed(2)
   for(const input of section.querySelectorAll('[data-field]')){
    if(input.type==='checkbox')input.checked=!!settings[input.dataset.field]
    else if(document.activeElement!==input||input.tagName==='SELECT')input.value=settings[input.dataset.field]
   }
   for(const k of ['flipX','flipY'])q('[data-action='+k+']').setAttribute('aria-pressed',String(settings[k]))
   q('[data-action=quarter]').textContent=settings.quarter?'회전 '+settings.quarter*90+'°':'회전 90°'
   q('[data-action=quarter]').setAttribute('aria-pressed',String(!!settings.quarter))
  }
  function syncMedia(){
   const s=slot.memo||slot.media,swatch=q('.swatch')
   swatch.replaceChildren()
   if(slot.memo){
    const c=document.createElement('canvas');c.width=100;c.height=100
    c.getContext('2d').drawImage(s.img,0,0,100,100);swatch.appendChild(c)
   }else if(s?.video){
    const c=document.createElement('canvas');c.width=128;c.height=128;c.getContext('2d').drawImage(s.video,0,0,128,128);swatch.appendChild(c)
   }else if(s?.img){
    const thumb=new Image();thumb.alt='';thumb.src=s.url;swatch.appendChild(thumb)
   }else swatch.innerHTML=icon('picture')
   q('.drop b').textContent=s?.file?s.name:'파일 선택'
   q('.drop small').textContent=s?.file?s.width+' × '+s.height+' · 교체':s?'기본 예시 · 파일 놓기':'이미지 또는 영상 놓기'
   q('.drop').title=s?.file?s.name:'클릭하거나 이곳에 파일을 놓으세요'
   q('.remove').hidden=!s
   q('.remove').textContent=slot.memo?'화면 복원':s?.sample?'원본':'초기화'
   q('.media-controls').hidden=!s?.video
   q('.memo-controls').hidden=!slot.memo
   q('.adjust').disabled=!!slot.memo
   if(slot.memo){
    q('.settings').hidden=true;q('.adjust').setAttribute('aria-expanded','false')
    q('.drop b').textContent='포스트잇 애니메이션'
    q('.drop small').textContent='3D와 공유 중 · 파일로 교체'
    q('.drop').title='메모를 다른 파일로 교체'
    q('.memo-controls span').textContent=(s.page+1)+' / '+s.pages
    for(const dir of ['back','next'])q('[data-memo='+dir+']').hidden=s.pages<2
    const toggle=q('[data-memo=pause]')
    toggle.innerHTML=icon(s.running?'pause':'play')
    toggle.setAttribute('aria-label',s.running?'메모 일시정지':'메모 재생')
   }
   if(s?.video){
    const v=s.video
    const show=()=>{if(v===slot.media?.video){q('.playBtn').innerHTML=icon(v.paused?'play':'pause');draw();transport()}}
    v.onplay=show;v.onpause=show;v.onseeked=show;v.onloadeddata=show;show()
   }
   sync()
  }
  function setMemo(packet){
   const old=slot.memo
   if(!packet&&!old)return
   const changed=!old||!packet||old.page!==packet.page||old.running!==packet.running
   old?.img.close()
   if(packet){
    const {bitmap:img,page,pages,running}=packet
    if(!old){slot.media?.video?.pause();settings.enabled=true}
    slot.memo=Object.assign(old||{},{img,width:img.width,height:img.height,page,pages,running})
    if(!changed){
     const thumb=q('.swatch canvas')
     thumb?.getContext('2d').drawImage(img,0,0,thumb.width,thumb.height)
    }
   }else slot.memo=null
   if(changed)syncMedia()
   draw()
  }
  for(const b of section.querySelectorAll('[data-memo]'))b.onclick=()=>memoControl(slot,b.dataset.memo)
  async function replace(file=null,kind='file',send=true,sourceKey=null){
   const serial=++slot.request
   q('.drop').disabled=true
   try{
    const frames=Array.isArray(file)?sequence(file):null
    if(Array.isArray(file))file=frames?.[0]||file[0]
    const media=kind==='sample'?await sample(i):file?await fromFile(file):null
    if(frames){media.frames=frames;media.name+=' · '+frames.length+'장 (첫 장 미리보기)'}
    if(serial!==slot.request){free(media);return}
    setMemo(null)
    free(slot.media);slot.media=media
    slot.sourceKey=sourceKey||(file?'legacy-'+i+'-'+serial:'default')
    if(!file)Object.assign(settings,defaults())
    else settings.enabled=true
    slot.resume=false;syncMedia()
    if(send&&media?.video)await media.video.play().catch(()=>{})
    if(send)changed(slot)
    draw()
   }catch(e){message(e.message)}
   finally{if(serial===slot.request)q('.drop').disabled=false}
  }
  q('.drop').onclick=()=>fileInput.click()
  fileInput.onchange=()=>{const f=fileInput.files?.[0];if(f)replace([...fileInput.files]);fileInput.value=''}
  q('.remove').onclick=()=>slot.memo?memoControl(slot,'restore'):replace(null,slot.media?.file?'sample':'file')
  q('.playBtn').onclick=()=>{const v=slot.media?.video;if(v)v.paused?v.play().catch(()=>message('영상을 재생할 수 없습니다.')):v.pause()}
  seek.oninput=()=>{const v=slot.media?.video;if(v&&Number.isFinite(v.duration)){v.pause();v.currentTime=v.duration*(+seek.value/1000)}}
  eye.onclick=()=>{settings.enabled=!settings.enabled;sync();draw()}
  q('.adjust').onclick=()=>{
   const details=q('.settings')
   details.hidden=!details.hidden
   q('.adjust').setAttribute('aria-expanded',String(!details.hidden))
   if(!details.hidden)details.scrollIntoView({block:'nearest',behavior:'smooth'})
  }
  for(const input of section.querySelectorAll('[data-field]')){
   input.oninput=()=>{
    if(input.value==='')return
    const id=input.dataset.field
    settings[id]=input.type==='checkbox'?input.checked:['number','range'].includes(input.type)?clamp(Number(input.value),+input.min,+input.max):input.value
    sync();draw()
    if(id==='mode')changed(slot)
   }
   input.onblur=sync
  }
  for(const control of section.querySelectorAll('[data-action]')){
   const key=control.dataset.action
   control.onclick=()=>{
    if(key==='reset')Object.assign(settings,defaults())
    else if(key==='quarter')settings.quarter=(settings.quarter+1)%4
    else settings[key]=!settings[key]
    sync();draw()
    if(key==='reset')changed(slot)
   }
  }
  section.ondragover=e=>{e.preventDefault();section.classList.add('over');e.dataTransfer.dropEffect='copy'}
  section.ondragleave=e=>{if(!section.contains(e.relatedTarget))section.classList.remove('over')}
  section.ondrop=e=>{e.preventDefault();section.classList.remove('over');const f=e.dataTransfer.files[0];if(f)replace([...e.dataTransfer.files])}
  Object.assign(slot,{replace,transport,sync,syncMedia,setMemo})
  sync()
  return slot
 })
 return slots
}
