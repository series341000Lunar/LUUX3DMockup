import {installPhoto} from './photo-hooks.mjs'
// Install only on the Dots staging tree, after installDots has copied the viewer.
import fs from 'node:fs'
import {join} from 'node:path'
import assert from 'node:assert/strict'

const asset=name=>new URL(name,import.meta.url)
const read=name=>fs.readFileSync(asset(name),'utf8')
const webp=name=>'data:image/webp;base64,'+fs.readFileSync(asset(name+'.webp')).toString('base64')

export function installHome(dst){
 const file=name=>join(dst,'source',name)
 const viewer=name=>join(dst,'architecture/viewer/src',name)
 const patch=(path,changes)=>{
  let text=fs.readFileSync(path,'utf8')
  for(const [mark,replacement] of changes){
   assert.equal(text.split(mark).length,2,'Check Dots experience hook '+path+': '+mark.slice(0,64))
   text=text.replace(mark,()=>replacement)
  }
  fs.writeFileSync(path,text)
 }
 const {goods}=JSON.parse(fs.readFileSync(viewer('prizes.json'),'utf8'))
 const images={gate:webp('gate'),key:webp('key'),...Object.fromEntries(goods.map(g=>[g.id,g.url]))}
 const html=fs.readFileSync(file('index.html'),'utf8')
 const home=html.match(/<main id="home">[\s\S]*?<\/main>/)?.[0]
 assert.ok(home?.includes('class="choices"'),'Expected the original studio home')
 patch(file('index.html'),[[home,read('home.html').replace(/@(\w+)@/g,(_,key)=>{
  assert.ok(images[key],key);return images[key]
 })]])
 fs.appendFileSync(file('src/studio.css'),'\n'+read('home.css')+'\n')
 fs.appendFileSync(file('src/main.js'),`
for(const button of document.querySelectorAll('#home [data-event-go]')){
 button.addEventListener('click',()=>window.luuxEvent.go(button.dataset.eventGo))
}
`)
 installPhoto({file,viewer,patch,asset,read})
}
