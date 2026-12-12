// Web build only. The single-file HTML already includes all assets.
window.luuxOfflineReady=(async()=>{
 if(!isSecureContext||!('serviceWorker' in navigator))return null
 const here=new URL('.',location.href)
 const city=here.pathname.endsWith('/3d/')
 const base=city?new URL('../',here):here
 const manager=navigator.serviceWorker
 const script=new URL('sw.js',base).href
 const own=()=>manager.controller?.scriptURL===script?manager.controller:null
 const current=own()
 const register=manager.register(script,{scope:base.href,updateViaCache:'none'}).catch(()=>null)
 if(current)return current
 // First visit: gate the costly requests on control, with an online fallback.
 const worker=await Promise.race([
  new Promise(resolve=>{
   const listen=()=>{if(own()){manager.removeEventListener('controllerchange',listen);resolve(own())}}
   manager.addEventListener('controllerchange',listen)
   listen()
   register.then(reg=>{if(!reg)resolve(null)})
  }),
  new Promise(resolve=>setTimeout(()=>resolve(null),5500))
 ])
 if(city&&worker)worker.postMessage({action:'city'},[new MessageChannel().port2])
 return worker
})().catch(()=>null)
document.addEventListener('DOMContentLoaded',()=>{
 const manual=document.querySelector('#manual .manual-body')
 if(!manual)return
 const section=document.createElement('section')
 section.style.cssText='padding:0 0 16px;border-bottom:1px solid #39404e;margin-bottom:18px'
 section.innerHTML='<h3>오프라인 사용</h3><p>열어 본 사진과 3D 모델을 이 브라우저에 자동 저장합니다. 원본 크기 출력까지 인터넷 없이 사용하려면 전체 저장을 선택하세요.</p><button id="saveOffline" class="primary" style="padding:0 16px;margin-top:10px;min-height:36px" disabled>전체 저장</button><p id="cacheInfo" role="status" style="color:#b8ccff">저장 상태 확인 중…</p>'
 manual.prepend(section)
 const button=section.querySelector('button'),info=section.querySelector('#cacheInfo')
 let busy=false
 async function request(save){
  if(busy)return
  busy=button.disabled=true
  const worker=await window.luuxOfflineReady||navigator.serviceWorker?.controller
  if(!worker){
   info.textContent='오프라인 저장을 사용할 수 없습니다. 인터넷 연결과 브라우저 설정을 확인하세요.'
   busy=false;return
  }
  const channel=new MessageChannel()
  const mb=n=>Math.max(.1,n/1e6).toFixed(1)+' MB'
  let timer
  const close=()=>{
   channel.port1.close()
   busy=false;clearTimeout(timer)
  }
  function renew(){
   clearTimeout(timer)
   timer=setTimeout(()=>{close();button.disabled=false;info.textContent='저장 상태를 확인하지 못했습니다. 다시 시도해 주세요.'},90000)
  }
  renew()
  channel.port1.onmessage=({data:d})=>{
   renew()
   if(d.error){
    close();button.disabled=false;button.textContent='다시 저장'
    info.textContent='일부 파일을 저장하지 못했습니다. 네트워크와 남은 공간을 확인하세요.'
    return
   }
   if(!d.done){
    button.textContent='저장 중 · '+Math.floor(100*(d.total-d.remaining)/d.total)+'%'
    info.textContent='완료될 때까지 이 탭을 열어 두세요.'
    return
   }
   close()
   button.disabled=!d.remaining
   button.textContent=d.remaining?'전체 저장 · '+mb(d.remaining):'전체 저장 완료 ✓'
   info.textContent=d.remaining?'전체 '+mb(d.total)+' 중 '+mb(d.total-d.remaining)+' 저장됨':'사진 6장과 원본 출력, 3D를 오프라인에서 사용할 수 있습니다.'
  }
  worker.postMessage({action:save?'save':'status'},[channel.port2])
 }
 button.addEventListener('click',()=>request(true))
 document.getElementById('help').addEventListener('click',()=>request(false))
})
