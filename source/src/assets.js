import {decodeMap} from './projection.js'
const nodes=new Map(),urls=new Map()
export const embedded=!!document.getElementById('bundle-city')
function decodeB64(node){
 const text=node.textContent
 const b=new Uint8Array(Math.floor(text.length*.75))
 let cursor=0
 for(let start=0;start<text.length;start+=1048576){
  const chunk=atob(text.slice(start,start+1048576))
  for(let j=0;j<chunk.length;j++)b[cursor++]=chunk.charCodeAt(j)
 }
 return b.subarray(0,cursor)
}
export async function bytes(name){
 const local=document.getElementById('bundle-'+name)
 if(local)return decodeB64(local)
 const result=await fetch('./'+name)
 if(!result.ok)throw Error('파일을 불러올 수 없습니다. '+name)
 return new Uint8Array(await result.arrayBuffer())
}
export function asset(name){
 if(urls.has(name))return urls.get(name)
 const local=document.getElementById('bundle-'+name)
 if(!local)return './'+name
 const mime=local.dataset.mime
 const url=URL.createObjectURL(new Blob([decodeB64(local)],{type:mime}))
 urls.set(name,url)
 return url
}
export async function picture(url){
 const img=new Image()
 img.decoding='async';img.src=url
 try{await img.decode()}catch{throw Error('이미지를 읽을 수 없습니다. JPG, PNG 또는 WebP 파일을 확인해 주세요.')}
 return img
}
export function source(name){
 if(!nodes.has(name))nodes.set(name,picture(asset(name)).catch(e=>{nodes.delete(name);throw e}))
 return nodes.get(name)
}
export const geometry=id=>{
 const key='maps/'+id+'.bin.gz'
 if(!nodes.has(key))nodes.set(key,bytes(key).then(b=>decodeMap(id,b)).catch(e=>{nodes.delete(key);throw e}))
 return nodes.get(key)
}
export async function fullPhoto(name){
 const path='full/'+name+'.jpg'
 return picture(asset(path))
}
export function dropFull(name){
 const path='full/'+name+'.jpg'
 if(urls.has(path)){URL.revokeObjectURL(urls.get(path));urls.delete(path)}
}
export async function sample(i){
 const url=asset(i?'art/ilmin.webp':'art/luux.webp')
 const img=await picture(url)
 return {width:img.naturalWidth,height:img.naturalHeight,img,url,sample:true,name:'기본 이미지'}
}
export function free(media){
 if(!media||media.sample)return
 if(media.video){
  media.video.pause();media.video.removeAttribute('src');media.video.load()
 }
 if(media.url)URL.revokeObjectURL(media.url)
}
export async function fromFile(file,allowVideo=true){
 const movie=file.type.startsWith('video/')||/\.(mp4|m4v|webm|mov)$/i.test(file.name)
 if(movie&&!allowVideo)throw Error('배경에는 이미지 파일을 선택해 주세요.')
 if(!movie&&!/\.(jpg|jpeg|png|webp|avif)$/i.test(file.name)&&!/^image\/(png|jpeg|webp|avif)$/.test(file.type))throw Error('JPG, PNG, WebP 또는 브라우저에서 재생할 수 있는 영상을 선택해 주세요.')
 const media={file,url:URL.createObjectURL(file),name:file.name}
 try{
  if(!movie){
   const img=await picture(media.url)
   return Object.assign(media,{img,width:img.naturalWidth,height:img.naturalHeight})
  }
  const video=document.createElement('video')
  media.video=video;video.playsInline=true;video.muted=true;video.loop=true;video.preload='auto'
  await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('영상 준비 시간이 초과됐습니다.')),25000)
   video.onloadeddata=()=>{clearTimeout(timer);resolve()}
   video.onerror=()=>{clearTimeout(timer);reject(Error('재생 가능한 MP4 또는 WebM 파일을 선택해 주세요.'))}
   video.src=media.url;video.load()
  })
  Object.assign(media,{width:video.videoWidth,height:video.videoHeight})
  return media
 }catch(e){free(media);throw e}
}
