import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export function installLocale(dst){
 const studio='source/src/',viewer='architecture/viewer/src/'
 const asset=name=>new URL(name,import.meta.url)
 // The event copy gets the same Noto Sans KR glyph set on both sides of the iframe.
 for(const path of ['art/Seoul.woff2','3d/assets/site.woff2']){
  fs.copyFileSync(asset('DotsUI.woff2'),join(dst,'source/public',path))
 }
 function patch(name,changes){
  const path=join(dst,name)
  let text=fs.readFileSync(path,'utf8')
  for(const [key,value] of changes){
   assert.equal(text.split(key).length,2,'Check language hook '+name+' '+key)
   text=text.replace(key,()=>value)
  }
  fs.writeFileSync(path,text)
 }
 patch('source/index.html',[
  ['<html lang="ko">','<html lang="en">'],
  ['청계천로 1 동아미디어센터와 일민미술관의 사이니지를 현장 사진 또는 3D 모델에서 확인하고 저장합니다.','Explore Dots HQ in Seoul, watch Connect the Dots with the A2 soundtrack, and preview your artwork in Signage Studio.'],
  ['닷츠 광장을 준비하고 있어요…','Preparing Dots Plaza…'],
  ['>다시 불러오기</button>','>Reload</button>']
 ])
 patch('architecture/viewer/index.html',[['<html lang="ko">','<html lang="en">']])
 for(const dir of [studio,viewer]){
  for(const name of ['dots-lang.js','labels.json'])fs.copyFileSync(asset(name),join(dst,dir,name))
  fs.appendFileSync(join(dst,dir+(dir===studio?'studio.css':'style.css')),'\n'+fs.readFileSync(asset(dir===studio?'studio.css':'viewer.css'),'utf8')+'\n')
 }
 fs.copyFileSync(asset('flags.js'),join(dst,studio,'flags.js'))
 patch(studio+'access.js',[
  ['export const kiosk=',"import {mountLanguages} from './flags.js'\nimport {language} from './dots-lang.js'\nexport const kiosk="],
  ["const choice=menu.querySelector('select')","const choice=menu.querySelector('select')\n mountLanguages(menu)"],
  ["menu.querySelector('span').textContent","menu.querySelector(':scope > span').textContent"],
  ["q.set('dotsLite',","q.set('lang',language())\n  q.set('dotsLite',"]
 ])
 patch(studio+'city.js',[
  ['export function cityViewer(message){',`import {language} from './dots-lang.js'
export function cityViewer(message){`],
  ['const pending=new Map()',`const pending=new Map()
 const sendLanguage=()=>port?.postMessage({action:'dots:lang',lang:language()})
 window.addEventListener('dots:language',sendLanguage)`],
  ["frame.contentWindow.postMessage('luux-connect','*',[wire.port2])","frame.contentWindow.postMessage('luux-connect','*',[wire.port2])\n  sendLanguage()"]
 ])
 patch('source/tools/bridge.js',[
  ['port.onmessage=({data})=>{',`port.onmessage=({data})=>{
   if(data.action==='dots:lang'){
    window.dispatchEvent(new CustomEvent('dots:language',{detail:data.lang}))
    return
   }`]
 ])
 patch(viewer+'main.js',[
  ["import './style.css';","import './style.css';\nimport './dots-lang.js';"],
  ['label=b.textContent,mode=',"label='LUUX 전개도 저장 · PNG',mode="]
 ])
 patch(viewer+'memo.js',[
  ["import './memo.css'","import './memo.css'\nimport {translate} from './dots-lang.js'"],
  ["input.setCustomValidity('한 장에 다섯 줄까지 쓸 수 있어요.')","input.setCustomValidity(translate('한 장에 다섯 줄까지 쓸 수 있어요.'))"]
 ])
 // A retained crop guide is only an overlay. Capture sessions and hidden UI
 // still suppress the popup controls as before.
 patch(viewer+'memo.css',[['body:has(.framed) :is(#memo-open,#memo-air),','']])
 patch(viewer+'rewards.css',[['body:has(.framed) #dot-reward-call,','']])
 patch(viewer+'seoul.js',[['&&!session&&!ratio&&!memo?.open','&&!session&&!memo?.open']])
 patch(viewer+'memo-paint.js',[
  ['const txt=(c,t,x,y,size', "import {translate} from './dots-lang.js'\nconst txt=(c,t,x,y,size"],
  ['c.fillText(t,x,y)',`if(t==='청계광장'||t==='우리의 메모'||t==='우 리 의   메 모'){
  c.fillText(translate(t),x,y,t==='청계광장'?size*5.1:Math.min(x*1.8,size*8.1))
 }else c.fillText(t,x,y)`]
 ])
 patch(viewer+'memo.js',[
  ["ctrl('edit').onclick=",`window.addEventListener('dots:language',()=>{
  if(source.active)source.refreshLabels()
 },{signal})
 ctrl('edit').onclick=`]
 ])
 patch(viewer+'memo-project.js',[
  ['return {get active(){return air}',`function refreshLabels(){
  if(!air||air.resume!=null)return
  air.cache.clear()
  sample(air.elapsed,true)
  requestDraw()
 }
 return {refreshLabels,get active(){return air}`]
 ])
 patch(viewer+'keycap.js',[
  ["import {goods,logo}", "import {translate} from './dots-lang.js'\nimport {goods,logo}"],
  ["q.fillText(s,x,y)","q.fillText(s==='닷생본부'?s:translate(s),x,y,980)"]
 ])
 patch(viewer+'tour-player.js',[
  ['import demo from',"import {translate} from './dots-lang.js'\nimport demo from"],
  ["confirm('시연을 연출 편집기로 가져올까요? 이전 작업은 실행 취소로 돌아갈 수 있습니다.')","confirm(translate('시연을 연출 편집기로 가져올까요? 이전 작업은 실행 취소로 돌아갈 수 있습니다.'))"]
 ])
}
