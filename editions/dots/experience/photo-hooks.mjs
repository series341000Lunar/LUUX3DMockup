import fs from 'node:fs'

// The existing projector owns the layout and timeline. Read the settled
// frame at the button press without seeking, pausing or changing a page.
export function installPhoto({file,viewer,patch,asset,read}){
 fs.copyFileSync(asset('photo.js'),file('src/dots-photo.js'))
 fs.appendFileSync(file('src/studio.css'),'\n'+read('photo.css')+'\n')
 fs.appendFileSync(viewer('memo.css'),'\n'+read('camera.css')+'\n')
 patch(viewer('memo-project.js'),[
  ["if(op==='restore'){restore();return null}",`if(op==='keepsake'){
   const {id,page,pages,layout}=air
   const canvas=surface(...displays[id].size)
   try{
    drawFlight(canvas.getContext('2d'),layout,layout.end)
    return {id,page,pages,bitmap:await createImageBitmap(canvas)}
   }finally{canvas.width=0}
  }
  if(op==='restore'){restore();return null}`]
 ])
 patch(viewer('memo.js'),[
  ['<button data-do="restore">',`<button data-do="photo" aria-label="기념사진 저장 및 공유" title="기념사진 저장 및 공유" hidden>\${icon('M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0')}<span>기념사진</span></button><button data-do="restore">`],
  ["bar.querySelector('output').textContent=",`ctrl('photo').hidden=window.parent===window||!['Donga','Ilmin'].includes(air.id)
  bar.querySelector('output').textContent=`],
  ["ctrl('edit').onclick=",`ctrl('photo').onclick=async()=>{
  const button=ctrl('photo')
  button.disabled=true
  try{
   const detail=await source.legacy('keepsake')
   if(detail)window.dispatchEvent(new CustomEvent('dots:keepsake',{detail}))
  }catch{window.dispatchEvent(new CustomEvent('dots:keepsake'))}
  finally{button.disabled=false}
 }
 ctrl('edit').onclick=`]
 ])
 patch(file('tools/bridge.js'),[
  ["window.addEventListener('dots:save',",`window.addEventListener('dots:keepsake',({detail})=>{
   port.postMessage({type:'dots:keepsake',packet:detail},detail?[detail.bitmap]:[])
  })
  window.addEventListener('dots:save',`]
 ])
 patch(file('src/city.js'),[
  ["import {noteStorage}", "import {openPhoto} from './dots-photo.js'\nimport {noteStorage}"],
  ["if(d.type==='dots:save'){",`if(d.type==='dots:keepsake'){
    if(visible&&ready&&wire.port1===port)openPhoto(d.packet,message)
    else d.packet?.bitmap.close()
    return
   }
   if(d.type==='dots:save'){`]
 ])
 patch(file('src/slots.js'),[
  ['<button data-memo="next" aria-label="다음 메모">다음</button>',`<button data-memo="next" aria-label="다음 메모">다음</button>
    <button data-memo="keepsake">기념사진</button>`]
 ])
 patch(file('src/shared-signage.js'),[
  ['export function sharedSignage(', "import {openPhoto} from './dots-photo.js'\nexport function sharedSignage("],
  ["const packet=await city.film('memo',{op})",`if(op==='keepsake'){
    const packet=await city.film('memo',{op}).catch(()=>null)
    if(turn!==generation||request!==s.request||!s.memo||!isLive())packet?.bitmap.close()
    else openPhoto(packet,message)
    return
   }
   const packet=await city.film('memo',{op})`]
 ])
}
