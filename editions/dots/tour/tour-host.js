// All entry buttons use the same private Studio bridge, including file://.
export function installTourHost(app,toast){
 const destinations=new Set(['demo','entrance','memo','keycaps','creator','studio'])
 let serial=0
 async function go(id){
  if(!destinations.has(id)||app.saving)return false
  const turn=++serial
  app.open('city')
  const deadline=performance.now()+125000
  while(!app.cityReady||app.mode!=='city'){
   if(turn!==serial||location.hash&&location.hash!=='#3d')return false
   if(performance.now()>deadline){toast('3D 화면을 준비하지 못했습니다. 다시 시도해 주세요.');return false}
   await new Promise(r=>setTimeout(r,60))
  }
  if(turn!==serial)return false
  try{await app.camera('visit',id);return true}
  catch(e){toast(e.message);return false}
 }
 window.luuxEvent={...window.luuxEvent,go}
 window.addEventListener('hashchange',()=>{
  if(!['#3d','#city'].includes(location.hash))serial++
 })
 const params=new URLSearchParams(location.search)
 if((params.get('studio')==='demo'&&!location.hash)||location.hash==='#demo')go('demo')
}
