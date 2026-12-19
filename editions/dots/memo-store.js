// The single-file viewer runs in a Blob frame. Use the Studio document's
// IndexedDB through its private MessageChannel. No uploads or file picker.
const database='luux-dotsaeng-notes-v1'
let connection
function open(){
 if(connection)return connection
 connection=new Promise((resolve,reject)=>{
  const r=indexedDB.open(database,1)
  r.onupgradeneeded=()=>r.result.createObjectStore('paper',{keyPath:'id'})
  r.onsuccess=()=>{
   const db=r.result
   db.onversionchange=()=>{db.close();connection=null}
   resolve(db)
  }
  r.onerror=()=>reject(r.error)
  r.onblocked=()=>reject(Error('Database busy'))
 })
 return connection
}
export async function noteStorage(command){
 const {op,token,note,id}=command
 try{
  const db=await open()
  const value=await new Promise((resolve,reject)=>{
   const tx=db.transaction('paper',op==='list'?'readonly':'readwrite')
   const store=tx.objectStore('paper')
   let req
   if(op==='list')req=store.getAll()
   else if(op==='save'&&note?.id&&Array.isArray(note.ops))req=store.put(note)
   else if(op==='remove'&&typeof id==='string')req=store.delete(id)
   else throw Error('Unknown note operation')
   tx.oncomplete=()=>resolve(req.result)
   tx.onerror=tx.onabort=()=>reject(tx.error)
  })
  return {token,ok:true,items:op==='list'?value:undefined}
 }catch{connection=null;return {token,ok:false}}
}
export function noteClient(signal){
 const pending=new Map()
 let next=1
 function receive({detail}){
  if(!pending.has(detail.token))return
  pending.get(detail.token)(detail)
 }
 window.addEventListener('dots:note-reply',receive,{signal})
 signal.addEventListener('abort',()=>{for(const done of pending.values())done({ok:false})},{once:true})
 return command=>{
  if(window.parent===window||location.protocol!=='blob:')return noteStorage(command)
  const token=next++
  return new Promise(resolve=>{
   const timer=setTimeout(()=>pending.get(token)?.({ok:false}),5000)
   pending.set(token,result=>{pending.delete(token);clearTimeout(timer);resolve(result)})
   window.dispatchEvent(new CustomEvent('dots:note-request',{detail:{...command,token}}))
  })
 }
}
