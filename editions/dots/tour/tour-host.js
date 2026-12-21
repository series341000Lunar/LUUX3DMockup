// All entry buttons use the same private Studio bridge, including file://.
export function installTourHost(app,toast){
 const destinations=new Set(['demo','connect','birth','ignition','first','complete','story','montage','landmarks','mainfilm','climax','film45','finale','film50','revision','landing','r3','r4','r5','r6','r7','r8','r9','r9b','r10','r11','r12','a2','entrance','memo','keycaps','creator','studio'])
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
 const preset=location.hash.slice(1)||params.get('studio')||
  ({'Connect-01-30-A2.html':'a2','Connect-01-22-15-R12.html':'r12','Connect-01-32-15-R11.html':'r11','Connect-01-17-15-R10.html':'r10','Connect-01-14-24-R9B.html':'r9b','Connect-01-14-24-R9.html':'r9','Connect-01-11-R8.html':'r8','Connect-01-06-R7.html':'r7','Connect-01-04-R6.html':'r6','Connect-01-03-R5.html':'r5','Connect-01-03-R4.html':'r4','Connect-00-56-R3.html':'r3','Connect-00-50-R2.html':'revision','Connect-23-29-R2.html':'landing','Connect-00-50.html':'film50','Connect-45-50.html':'finale','Connect-00-45.html':'film45','Connect-39-45.html':'climax','Connect-00-39.html':'mainfilm','Connect-34-39.html':'landmarks','Connect-00-34.html':'story',
   'Connect-26-34.html':'montage','Connect-00-26.html':'complete','Connect-12-26.html':'ignition',
   'Connect-the-Dots.html':'connect'})[location.pathname.split('/').at(-1)]
 if(['demo','connect','birth','ignition','first','complete','story','montage','landmarks','mainfilm','climax','film45','finale','film50','revision','landing','r3','r4','r5','r6','r7','r8','r9','r9b','r10','r11','r12','a2'].includes(preset))go(preset)
}
