import {language,chooseLanguage} from './dots-lang.js'
const star='<path d="M0-1 .225-.31 .95-.31 .36.12 .59.81 0 .38-.59.81-.36.12-.95-.31-.225-.31Z"/>'
const trigrams=['000','101','010','111'].map((bits,i)=>{
 const x=i%2?23: -23,y=i<2?-15:15
 return '<g transform="translate('+(30+x*.83)+' '+(20+y*.83)+') rotate('+(x*y>0?33.7:-33.7)+')">'+
 [...bits].map((b,j)=>'<path stroke="#111" stroke-width="1.66" transform="translate('+((j-1)*2.5)+' 0)" d="'+(b==='1'?'M0-5V-.45M0 .45V5':'M0-5V5')+'"/>').join('')+'</g>'
}).join('')
const flags={
 ko:'<rect width="60" height="40" fill="white"/>'+trigrams+'<g transform="rotate(33.7 30 20)"><circle cx="30" cy="20" r="10" fill="#0047a0"/><path fill="#cd2e3a" d="M20 20a10 10 0 0 1 20 0a5 5 0 0 0-10 0a5 5 0 0 1-10 0"/></g>',
 en:'<rect width="60" height="40" fill="#012169"/><path stroke="white" stroke-width="8" d="M0 0l60 40M60 0 0 40"/><path stroke="#c8102e" stroke-width="3" d="M0 1.8l30 20M30 18.2l30 20M60 1.8l-30 20M30 18.2l-30 20"/><path stroke="white" stroke-width="13" d="M0 20h60M30 0v40"/><path stroke="#c8102e" stroke-width="8" d="M0 20h60M30 0v40"/>',
 zh:'<rect width="60" height="40" fill="#de2910"/>'+[[10,10,6,0],[20,4,2,23],[24,8,2,46],[24,14,2,15],[20,18,2,38]].map(([x,y,s,r])=>'<g fill="#ffde00" transform="translate('+x+' '+y+') rotate('+r+') scale('+s+')">'+star+'</g>').join('')
}
const names={ko:'한국어',en:'English',zh:'简体中文'}
const flag=k=>'<svg viewBox="0 0 60 40" aria-hidden="true">'+flags[k]+'</svg>'+names[k]
export function mountLanguages(menu){
 const el=document.createElement('details')
 el.id='dots-language';el.translate=false
 el.innerHTML='<summary></summary><div>'+Object.keys(names).map(k=>'<button type="button" lang="'+k+'" data-lang="'+k+'">'+flag(k)+'</button>').join('')+'</div>'
 menu.querySelector('label').after(el)
 const title=el.querySelector('summary')
 function update(){
  const key=language()
  title.innerHTML=flag(key)
  title.setAttribute('aria-label',({ko:'언어',en:'Language',zh:'语言'})[key]+' · '+names[key])
  for(const b of el.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.lang===key))
 }
 update()
 el.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  el.open=false
  chooseLanguage(b.dataset.lang);update();title.focus({preventScroll:true})
 }
 el.onkeydown=e=>{if(e.key==='Escape'){el.open=false;title.focus()}}
 document.addEventListener('pointerdown',e=>{if(el.open&&!el.contains(e.target))el.open=false})
 document.addEventListener('keyup',e=>{if(e.key==='Tab'&&!el.contains(document.activeElement))el.open=false})
}
