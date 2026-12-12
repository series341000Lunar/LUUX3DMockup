// Only the exact static files from this deployed build may enter Cache Storage.
// The build prepends FILES: relative path -> [SHA-256, wire file size, optional inflated hash].
const scope = self.registration.scope
const store = 'luux-studio:' + scope
const paths = Object.keys(FILES)
const keys = new Map(paths.map(path => [path, new URL(path + '?luux=' + FILES[path][0], scope).href]))
const pinned = new URL('.luux-offline-all', scope).href
const active = new Map()
const shell = ['index.html','app.js','studio.css','art/icon.svg','art/Seoul.woff2','art/photo.webp','art/city.webp']
const total = paths.reduce((n,k)=>n+FILES[k][1],0)
const url = path => new URL(path,scope).href
function identify(request){
 if(request.method!=='GET'||request.headers.has('range'))return null
 const target=new URL(request.url)
 if(!target.href.startsWith(scope))return null
 let name=target.pathname.slice(new URL(scope).pathname.length)
 if(name===''||name==='3d/')name+='index.html'
 return keys.has(name)?name:null
}
const cached=(cache,k)=>cache.match(keys.get(k),{ignoreVary:true})
async function checked(response,k){
 if(response.status!==200||response.redirected||response.type==='opaque')return false
 const bytes=await response.clone().arrayBuffer()
 const digest=await crypto.subtle.digest('SHA-256',bytes)
 const token=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
 return token===FILES[k][0]||token===FILES[k][2]
}
async function populate(cache,k){
 const hit=await cached(cache,k)
 if(hit)return hit
 // Coalesce simultaneous saves and page loads, without sharing a consumed body.
 if(active.has(k)){
  await active.get(k)
  const saved=await cached(cache,k)
  if(saved)return saved
 }
 const task=(async()=>{
  // Reuse an exact copy from the HTTP cache if possible. On a stale CDN
  // response request the new digest explicitly. Never pin a mismatched file.
  let res=await fetch(url(k),{credentials:'omit',cache:'default'})
  if(!await checked(res,k)){
   res=await fetch(keys.get(k),{credentials:'omit',cache:'no-store'})
   if(!await checked(res,k))throw Error('배포 파일 확인 실패 · '+k)
  }
  try{await cache.put(keys.get(k),res.clone())}
  catch(error){if(error.name==='QuotaExceededError')return res;throw error}
  return res
 })()
 active.set(k,task)
 try{return await task}finally{if(active.get(k)===task)active.delete(k)}
}
async function ensure(cache,k){
 await populate(cache,k)
 if(!await cached(cache,k))throw Error('저장 공간을 확인한 뒤 다시 시도해 주세요.')
}
async function batch(list,fn){
 let cursor=0
 const jobs=Array.from({length:Math.min(3,list.length)},async()=>{
  while(cursor<list.length)await fn(list[cursor++])
 })
 await Promise.all(jobs)
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(store)
  const prev=await cache.keys()
  const prior=new Set(prev.map(req=>identify(req)))
  const all=await cache.match(pinned)
  // Keep the previous version usable while an update is downloading.
  const needed=all?paths:paths.filter(k=>shell.includes(k)||prior.has(k)||
   (prior.has('3d/index.html')&&/^3d\/assets\/index-.*\.(js|css)$/.test(k)))
  await batch(needed,k=>ensure(cache,k))
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  // No skipWaiting: an existing editor with unsaved media can finish first.
  const cache=await caches.open(store)
  const keep=new Set([...keys.values(),pinned])
  for(const req of await cache.keys())if(!keep.has(req.url))await cache.delete(req)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 const k=identify(event.request)
 if(!k)return
 event.respondWith(caches.open(store).then(cache=>populate(cache,k)).catch(()=>fetch(event.request)))
})
async function progress(cache,port,save){
 const saved=new Set((await cache.keys()).map(r=>r.url))
 const missing=paths.filter(k=>!saved.has(keys.get(k)))
 let remaining=missing.reduce((n,k)=>n+FILES[k][1],0)
 const report=done=>port.postMessage({done,total,remaining})
 if(!save){report(true);return}
 report(false)
 await batch(missing,async k=>{
  await ensure(cache,k)
  remaining-=FILES[k][1]
  report(false)
 })
 const all=new Set((await cache.keys()).map(r=>r.url))
 if(paths.some(k=>!all.has(keys.get(k))))throw Error('기기 저장 공간을 확인해 주세요.')
 await cache.put(pinned,new Response('ready'))
 report(true)
}
self.addEventListener('message',event=>{
 if(!event.source?.url.startsWith(scope))return
 const action=event.data?.action,port=event.ports[0]
 if(!port||!['status','save','city'].includes(action))return
 event.waitUntil((async()=>{
  try{
   const cache=await caches.open(store)
   if(action==='city'){
    await batch(paths.filter(k=>k==='3d/index.html'||/^3d\/assets\/[^/]+\.(css|woff2|svg|jpg)$/.test(k)),k=>ensure(cache,k))
    port.postMessage({done:true})
   }else await progress(cache,port,action==='save')
  }catch(err){port.postMessage({done:true,error:String(err.message).slice(0,120)})}
  finally{port.close()}
 })())
})
