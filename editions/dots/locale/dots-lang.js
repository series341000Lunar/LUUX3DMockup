import labels from './labels.json' with {type:'json'}

// Both the studio and viewer keep their own DOM and application state.
// The existing MessageChannel carries only a language code between them.
const prefs='luux.dots.language'
const valid=k=>['ko','en','zh'].includes(k)
const query=new URLSearchParams(location.protocol==='blob:'?location.hash.slice(1):location.search)
function initial(){
 const preferred=query.get('lang')
 if(valid(preferred))return preferred
 try{const k=localStorage.getItem(prefs);if(valid(k))return k}catch{}
 return 'ko'
}
let current=initial()
export const language=()=>current
const originals=new WeakMap()
const attributes=['aria-label','aria-valuetext','title','alt','placeholder']
const test=/[가-힣]/
const clean=s=>s.trim().replace(/\s+/g,' ')
const escape=s=>s.replace(/[.*+?^$()|[\]\\]/g,'\\$&')
const fragments=new RegExp('(?<![가-힣])(?:'+Object.keys(labels).filter(k=>test.test(k)&&k.length<135).sort((a,b)=>b.length-a.length).map(escape).join('|')+')(?![가-힣])','gu')
const word=k=>labels[k]?.[current==='en'?0:1]||k
function dynamic(s){
 const en=current==='en'
 const match=s.match(/^(\d+)번 메모( 열기| 수정 중|를 삭제할까요\?)$/)
 if(match){
  const n=match[1]
  if(s.endsWith('?'))return en?'Delete note '+n+'?':'删除第 '+n+' 张便签吗？'
  return (match[2]===' 열기'?(en?'Open note ':'打开便签 '):(en?'Editing note ':'正在编辑便签 '))+n
 }
 return s.replace(/^전체 ([\d.,]+ MB) 중 ([\d.,]+ MB) 저장됨$/,en?'Saved $2 of $1':'已保存 $2，共 $1')
 .replace(/메모 (\d+)장을 표시 중입니다\./g,en?'Showing $1 notes.':'正在显示 $1 张便签。')
 .replace(/^(\d+)번 메모 수정 중/,en?'Editing note $1':'编辑便签 $1')
 .replace(/^1장( →)?$/,en?'1 note$1':'1 张$1')
 .replace(/키 (\d+)개/g,en?'Keys $1':'关键帧 $1')
 .replace(/(\d+)퍼센트/g,'$1%')
 .replace(/벽에 붙였어요\. 총 (\d+)장입니다\./g,en?'Posted. Total: $1.':'已贴上，共 $1 张。')
 .replace(/^(\d+)장( →)?$/,en?'$1 notes$2':'$1 张$2')
 .replace(/(\d+)시 (\d+)분/g,'$1:$2')
 .replace(/(\d+)초 후 홈으로 돌아갑니다\./,en?'Returning home in $1s.':'$1 秒后返回主页。')
 .replace(/(\d+)장/g,en?'$1 frames':'$1 帧')
 .replace(/(\d+)개 보기/g,en?'× $1':'× $1')
 .replace(/(\d+)초/g,en?'$1s':'$1 秒')
 .replace(fragments,word)
}
export function translate(source){
 if(current==='ko'||!test.test(source))return source
 const key=clean(source)
 return source.replace(source.trim(),()=>labels[key]?word(key):dynamic(key))
}

// Keep the Korean source on the node, never in the user's project.
// Dynamic labels get a new source when their owner writes another value.
function update(node,key){
 const attr=key!=='text'
 const value=attr?node.getAttribute(key):node.data
 if(!value)return
 let state=originals.get(node)
 const before=state?.[key]
 if(!before&&!test.test(value))return
 const raw=before?.shown===value?before.raw:value
 const el=attr?node:node.parentElement
 if(!el||el.closest('style,script,textarea,[translate=no],[contenteditable=true]'))return
 // All file names remain verbatim, even when the file stem is a UI word.
 if(/\.(?:png|jpe?g|webp|gif|mp4|mov|webm|avif|json)(?=$|\s)/i.test(raw)&&!labels[clean(raw)])return
 let shown=translate(raw)
 if(!attr&&current==='en'&&el.closest('#manual')&&node.previousSibling?.matches?.('strong')&&!/^\s/.test(shown))shown=' '+shown
 // Editable take titles are user data. Only localize the generated suffix.
 const take=raw.match(/^(\d+\s{2}.+?\s{2}·\s+)(비행|보행)$/)
 if(take)shown=(document.body.classList.contains('touring')?translate(take[1]):take[1])+translate(take[2])
 if(el.matches('#ctHint')&&raw.includes('f →'))shown=raw
 if(attr&&el.closest('#ctTakes,#ctKeys')&&raw.includes(' · ')&&!document.body.classList.contains('touring')){
  const at=raw.search(/ · \d+f/)
  if(at<0)return
  shown=raw.slice(0,at)+translate(raw.slice(at))
 }
 if(!state){state={};originals.set(node,state)}
 state[key]={raw,shown}
 if(value===shown)return
 if(attr)node.setAttribute(key,shown)
 else{
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.value
  node.data=shown
 }
}
function scan(root){
 if(root.nodeType===3)return update(root,'text')
 if(root.nodeType!==1||root.matches('script,style,textarea,[translate=no]'))return
 for(const key of attributes)if(root.hasAttribute(key))update(root,key)
 for(let n=root.firstChild;n;n=n.nextSibling)scan(n)
}
const observer=new MutationObserver(records=>{
 for(const m of records){
  if(m.type==='attributes')update(m.target,m.attributeName)
  else if(m.type==='characterData')update(m.target,'text')
  else for(const n of m.addedNodes)if(n.isConnected)scan(n)
 }
})
function apply(k){
 if(!valid(k))return
 current=k
 document.documentElement.lang=k==='zh'?'zh-CN':k
 observer.disconnect()
 if(k!=='ko'||document.documentElement.hasAttribute('data-localized')){
  scan(document.body);scan(document.querySelector('title'))
 }
 if(k==='ko'){document.documentElement.removeAttribute('data-localized');return}
 document.documentElement.dataset.localized=k
 const options={subtree:true,childList:true,characterData:true,attributeFilter:attributes}
 observer.observe(document.body,options)
 observer.observe(document.querySelector('title'),options)
}
export function chooseLanguage(k){
 if(!valid(k))return
 try{localStorage.setItem(prefs,k)}catch{}
 apply(k)
 window.dispatchEvent(new CustomEvent('dots:language',{detail:k}))
}
window.addEventListener('dots:language',e=>{if(e.detail!==current)apply(e.detail)})
apply(current)
