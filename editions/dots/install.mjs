// Applied to an isolated copy of the standard build. Match each hook exactly once.
import fs from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'

export function installDots(dst){
 const assets=fileURLToPath(new URL('.',import.meta.url))
 const viewer=join(dst,'architecture/viewer/src')
 for(const file of ['hover-population.json','hover.js'])fs.copyFileSync(join(assets,file),join(viewer,file))
 const file=join(viewer,'stats.json')
 const stats=JSON.parse(fs.readFileSync(file))
 stats.People=JSON.parse(fs.readFileSync(join(assets,'stats.json')))
 fs.writeFileSync(file,JSON.stringify(stats))
 fs.copyFileSync(join(assets,'People.glb.gz'),join(dst,'source/public/3d/models/People.glb.gz'))
 function patch(file,edits){
  const path=join(dst,file)
  let s=fs.readFileSync(path,'utf8')
  for(const [a,b] of edits){
   assert.equal(s.split(a).length,2,'Review event hook in '+file+' '+a)
   s=s.replace(a,()=>b)
  }
  fs.writeFileSync(path,s)
 }
 patch('architecture/viewer/src/seoul.js',[
  ["import * as T from 'three';","import * as T from 'three';\nimport {makeHover} from './hover.js';"],
  ['const context=contextStyle(', 'const hover=makeHover(groups.People);\n const context=contextStyle('],
  ['if(dirty||changed||playing||(streamVisible&&now-lastStill>=37)){',
   'const floating=hover.active;\n  if(dirty||changed||playing||(floating&&now-lastStill>=32)||(streamVisible&&now-lastStill>=37)){\n   if(floating)hover.live(now);'],
  ['||playing||streamVisible)&&!frame','||playing||streamVisible||floating)&&!frame'],
  ['function film(action,{aspect,w,h,images})','function film(action,{aspect,w,h,images,time=0})'],
  ['renderer.render(scene,session.eye)','hover.movie(time);renderer.render(scene,session.eye)'],
  ['session=null;controls.enabled=!foot','hover.restore();session=null;controls.enabled=!foot'],
  ['return {walking,walkTo,stick','return {setHoverActive(on){hover.setActive(on);if(on)requestDraw()},walking,walkTo,stick']
 ])
 patch('source/tools/bridge.js',[['active=next','active=next;viewer.setHoverActive(next)']])
 patch('source/src/movie.js',[['await paint(canvas,images)','await paint(canvas,images,time)']])
 patch('source/src/main.js',[['paintFrame=async(out,sources)=>','paintFrame=async(out,sources,time)=>'],["city.film('frame',{images,w,h}","city.film('frame',{images,w,h,time}"]])
}
