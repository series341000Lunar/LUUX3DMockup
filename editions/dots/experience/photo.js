import {source,geometry,bytes} from './assets.js'
import {compose,defaults} from './projection.js'

const formats={'9:16':[1080,1920],'16:9':[1920,1080],'1:1':[1600,1600]}
const controls=(name,values)=>'<div class="dp-options" role="group" aria-label="'+name+'">'+
 values.map((v,i)=>'<button data-choice="'+i+'" aria-pressed="'+(i===0)+'">'+v+'</button>').join('')+'</div>'
const layer=img=>({media:{img,width:img.width,height:img.height},settings:{...defaults(),mode:'flat'}})

// The other sign gets simple event artwork, never the user's other media.
function companion(ilmin){
 const c=document.createElement('canvas')
 c.width=ilmin?788:930;c.height=ilmin?960:288
 const ctx=c.getContext('2d')
 ctx.fillStyle='#bddcff';ctx.fillRect(0,0,c.width,c.height)
 const dot=document.querySelector('#home .dh-blue')
 if(dot?.naturalWidth){
  const d=ilmin?620:330
  ctx.drawImage(dot,(c.width-d)/2,(c.height-d)/2,d,d)
 }
 return c
}
function framing(panel,ilmin,w,h){
 const [l,t,r,b]=panel.bbox
 const W=Math.max(w,h*1.5),H=W/1.5
 const zoom=ilmin?Math.min(w*(w<h?.84:w===h?.71:.54)/(W*(r-l)),h*.66/(H*(b-t))):
  Math.min(h*(w<h?.685:.69)/(H*(b-t)),w*.83/(W*(r-l)))
 return {zoom,panX:zoom*(.5-(l+r)/2),panY:zoom*(.5-(t+b)/2)+(ilmin?(w<h?-.04:w>h?.043:0):.051)*h/H}
}
async function background(key){
 // Bound the retained decode size. The lighter preview also works if the
 // full-resolution photo is unavailable on a mobile connection.
 try{
  const data=await bytes('full/'+key+'.jpg')
  return await createImageBitmap(new Blob([data],{type:'image/jpeg'}),{resizeWidth:4500,resizeHeight:3000,resizeQuality:'high'})
 }catch{return source('photos/'+key+'.webp')}
}
function asFile(canvas,name){
 return new Promise((resolve,reject)=>canvas.toBlob(blob=>{
  if(blob)resolve(new File([blob],name,{type:blob.type}))
  else reject(Error('사진을 저장할 수 없습니다.'))
 },'image/jpeg',.96))
}

export function openPhoto(packet,message){
 if(!packet?.bitmap){message('메모를 전광판에 띄운 뒤 다시 시도해 주세요.');return}
 const {id,page,pages,bitmap}=packet
 if(document.querySelector('dialog[open]')||!['Ilmin','Donga'].includes(id)){bitmap.close();return}
 const ilmin=id==='Ilmin'
 const dialog=document.createElement('dialog')
 dialog.id='dots-photo'
 dialog.setAttribute('aria-labelledby','dp-title')
 dialog.innerHTML=`
 <div class="dp-top"><div><h2 id="dp-title">전광판 기념사진</h2><p>${ilmin?'일민미술관':'동아미디어센터'} · 메모 ${page+1} / ${pages}</p></div>
 <button class="dp-close" aria-label="기념사진 닫기">×</button></div>
 <div class="dp-grid">
  <div class="dp-preview"><img hidden alt="메모가 전광판에 붙은 기념사진"><span>사진을 만들고 있어요…</span></div>
  <div class="dp-panel">
   <h3>시간대</h3>${controls('시간대',['낮','밤'])}
   <h3>사진 비율</h3>${controls('사진 비율',Object.keys(formats))}
   <p role="status"></p>
   <div class="dp-actions">
    <a download aria-disabled="true">사진 저장</a>
    <button class="dp-share" hidden>공유하기</button>
    <button class="dp-retry" hidden>다시 시도</button>
   </div>
   <small>서울 현장 사진에 합성한 이미지예요. 사진은 기기에서만 만들어집니다.</small>
  </div>
 </div>`
 document.body.append(dialog)
 const q=s=>dialog.querySelector(s)
 const [time,ratio]=dialog.querySelectorAll('.dp-options')
 const save=q('a'),share=q('.dp-share'),img=q('img'),info=q('[role=status]'),hint=q('.dp-preview span')
 const retry=q('.dp-retry')
 const other=companion(ilmin)
 const layers=(ilmin?[other,bitmap]:[bitmap,other]).map(layer)
 let file,revision=0,plate,plateKey,busy=false
 function invalidate(){
  file=null
  if(save.hasAttribute('href'))URL.revokeObjectURL(save.href)
  save.removeAttribute('href');save.setAttribute('aria-disabled','true')
  share.hidden=true;retry.hidden=true
  img.hidden=true;img.removeAttribute('src');hint.hidden=false
 }
 function select(group){return +group.querySelector('[aria-pressed=true]').dataset.choice}
 async function render(){
  const rev=++revision
  invalidate()
  info.textContent='';hint.textContent='사진을 만들고 있어요…'
  if(busy)return
  busy=true
  const night=select(time)===1
  const key=(ilmin?'back':'sweet')+(night?'Night':'')
  const [w,h]=Object.values(formats)[select(ratio)]
  const out=document.createElement('canvas')
  try{
   const map=await geometry(key)
   if(rev!==revision)return
   if(plateKey!==key){
    plate?.close?.();plate=null;plateKey=null
    const next=await background(key)
    if(!dialog.open){next.close?.();return}
    plate=next;plateKey=key
   }
   if(rev!==revision)return
   out.width=w;out.height=h
   compose(out,plate,map,layers,framing(map.panels[+ilmin],ilmin,w,h),{crop:true,grade:1,output:true})
   const photo=await asFile(out,'Dots_'+id+'_'+(page+1)+'_'+(night?'Night':'Day')+'_'+w+'x'+h+'.jpg')
   if(rev!==revision)return
   file=photo
   save.href=URL.createObjectURL(file);save.download=file.name;save.removeAttribute('aria-disabled')
   img.src=save.href;img.hidden=false;hint.hidden=true
   try{share.hidden=!(navigator.share&&navigator.canShare?.({files:[file]}))}catch{share.hidden=true}
   info.textContent='JPG · '+w+' × '+h+(share.hidden?' · 기기에 저장 후 공유하세요.':'')
  }catch{
   if(rev===revision){
    hint.textContent='사진을 만들지 못했습니다.'
    info.textContent='연결 상태를 확인하고 다시 시도해 주세요.'
    retry.hidden=false
   }
  }finally{
   out.width=0;busy=false
   if(rev!==revision&&dialog.open)render()
  }
 }
 for(const group of [time,ratio])group.onclick=e=>{
  const target=e.target.closest('button')
  if(!target||target.getAttribute('aria-pressed')==='true')return
  for(const b of group.children)b.setAttribute('aria-pressed',String(target===b))
  render()
 }
 share.onclick=async()=>{
  if(!file||share.disabled)return
  const selected=file
  share.disabled=true
  try{await navigator.share({files:[selected],title:'닷생본부 전광판 기념사진'})}
  catch(e){if(selected===file&&e.name!=='AbortError')info.textContent='공유할 수 없어요. 사진을 저장한 뒤 공유하세요.'}
  finally{share.disabled=false}
 }
 const dismiss=()=>dialog.close()
 retry.onclick=render
 q('.dp-close').onclick=dismiss
 window.addEventListener('hashchange',dismiss)
 dialog.onclose=()=>{
  window.removeEventListener('hashchange',dismiss)
  revision++;invalidate();bitmap.close();other.width=0;plate?.close?.();dialog.remove()
 }
 dialog.showModal()
 render()
}
