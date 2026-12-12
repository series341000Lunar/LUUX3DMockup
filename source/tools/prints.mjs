import {launch} from './harness.mjs'
import {mkdirSync} from 'node:fs'
import sharp from 'sharp'
import {strict as assert} from 'node:assert'
const app=await launch('proof',1512,960)
const {page:p,goto,click,legacy,select,shot,download}=app
const ids=['front','sweet','sweetDusk','sweetNight','back','backNight']
const list=process.argv.slice(2)
mkdirSync('previews',{recursive:true})
try{
 await goto()
 await shot('home')
 await legacy();await shot('front')
 for(const [i,id]of ids.entries()){
  if(list.length&&!list.includes(id))continue
  const stem='previews/'+String(i+1).padStart(2,'0')+'_'+id
  await select(id)
  const name=await download('#save',stem+'.png')
  const pic=sharp(stem+'.png')
  const meta=await pic.metadata()
  assert.equal(meta.width,3000);assert.equal(meta.height,2000)
  console.log(name,meta.width,meta.height)
  await pic.clone().resize(1350).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(stem+'_web.jpg')
  await pic.clone().resize(432,288).webp({quality:87,smartSubsample:true}).toFile('public/thumb/'+id+'.webp')
  if(id==='sweetNight')await pic.clone().resize(1458).webp({quality:94,smartSubsample:true}).toFile('public/art/photo.webp')
  if(id==='sweetDusk'||id==='sweetNight'||id==='backNight')await shot(id)
 }
 assert.equal(app.errors.length,0);assert.equal(app.outside.length,0)
} catch(e){console.error(e);process.exitCode=1;await shot('failed')}
finally{await app.close()}
