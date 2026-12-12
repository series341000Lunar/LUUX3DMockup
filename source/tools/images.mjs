import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import sharp from 'sharp'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
const folder='public/'
for(const d of ['photos','full','thumb','art','maps'])mkdirSync(folder+d,{recursive:true})
// Drop embedded JPEG camera metadata without recompressing source pixels.
// Retain quantisation, colour profile, scan order, entropy data and dimensions.
function jpegData(buf){
 if(buf.readUInt16BE(0)!==0xffd8)throw Error('Invalid photograph')
 const parts=[buf.subarray(0,2)]
 let j=2
 while(j+4<buf.length){
  const tag=buf.readUInt16BE(j)
  if(tag===0xffda){parts.push(buf.subarray(j));break}
  if((tag>>8)!==0xff)throw Error('Invalid JPEG header at '+j)
  const end=j+2+buf.readUInt16BE(j+2)
  if(![0xffe1,0xffec,0xffed,0xfffe].includes(tag))parts.push(buf.subarray(j,end))
  j=end
 }
 return Buffer.concat(parts)
}
const info={}
for(const key of ['front','sweet','sweetDusk','sweetNight','back','backNight']){
 const original='input/'+key+'.jpg'
 const data=readFileSync(existsSync(original)?original:folder+'full/'+key+'.jpg')
 const safe=jpegData(data)
 const {width,height,orientation}=await sharp(data).metadata()
 assert.ok(!orientation||orientation===1)
 assert.equal(width/height,1.5)
 const id=createHash('sha1').update('blob '+safe.length+'\0').update(safe).digest('hex')
 info[key]={width,height,source:id}
 const out=folder+'full/'+key+'.jpg'
 writeFileSync(out,safe)
 const thumb=sharp(safe)
 await thumb.clone().resize(2376,1584,{fit:'fill'}).webp({quality:92,smartSubsample:true,effort:5}).toFile(folder+'photos/'+key+'.webp')
 if(!existsSync(folder+'thumb/'+key+'.webp'))await thumb.clone().resize(390,260).webp({quality:87}).toFile(folder+'thumb/'+key+'.webp')
 if(key==='sweetNight'&&!existsSync(folder+'art/photo.webp'))await thumb.clone().resize(1368).webp({quality:94}).toFile(folder+'art/photo.webp')
 console.log(key,width,height,safe.length,id)
}
writeFileSync('src/dimensions.json',JSON.stringify(info,null,2))
await sharp('input/city.jpg').resize({width:1380,withoutEnlargement:true}).webp({quality:91}).toFile(folder+'art/city.webp')
for(const [name,w]of [['luux',1576],['ilmin',1860]]){
 await sharp('input/'+name+'.jpg').resize({width:w,withoutEnlargement:true}).webp({quality:94,smartSubsample:true}).toFile(folder+'art/'+name+'.webp')
}

