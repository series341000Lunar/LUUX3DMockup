import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'

const vec=a=>new T.Vector3(...a)
const names=['X','Y','Z']
const colors=['#ff656e','#71ee9e','#60adff']
const axes=[[1,0,0],[0,1,0],[0,0,1]].map(vec)
const $=id=>document.getElementById(id)
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
export function createLayout(api,editor){
 const host=document.createElement('div')
 host.id='ctWorld'
 host.innerHTML=`<canvas id="ctOrbit" tabindex="0" aria-label="3D 카메라 경로와 위치 핸들"></canvas>
 <div id="ctMini"><div><b>촬영 화면</b><span id="ctMiniTime"></span></div><canvas></canvas></div>
 <div id="ctXYZ">
  <div class="ct-which"><button id="ctEye">카메라</button><button id="ctAim">타깃</button><b id="ctID"></b></div>
  <div class="ct-axes">${names.map((n,i)=>'<label style="color:'+colors[i]+'">'+n+'<input id="ctPos'+n+'" type="number" step="0.1" aria-label="선택한 위치 '+n+'"></label>').join('')}</div>
  <div class="ct-fit"><button id="ctFit">전체 경로</button><button id="ctCenter">선택 확대</button><button id="ctPick">표면 지정</button></div>
  <small id="ctWorldHint"></small>
 </div>`
 $('interface').append(host)
 const pad=$('ctOrbit'),pen=pad.getContext('2d'),preview=$('ctMini').querySelector('canvas'),mini=preview.getContext('2d',{alpha:false})
 const view=new T.PerspectiveCamera(44,1,.15,5000)
 const orbit=new OrbitControls(view,pad)
 orbit.enableDamping=false;orbit.minDistance=.7;orbit.maxDistance=1800
 orbit.zoomToCursor=true
 orbit.addEventListener('change',api.requestDraw)
 const helpers=new T.Scene(),mat=new T.MeshPhongMaterial({shininess:55,specular:0x938683})
 const sphere=new T.SphereGeometry(1,20,14),light=new T.DirectionalLight(0xffffff,2.4)
 light.position.set(-2,5,2)
 helpers.add(new T.AmbientLight(0xffffff,1.7),light)
 const icon=new T.Group()
 const solid=new T.MeshBasicMaterial({color:0xffd088,toneMapped:false})
 const ink=new T.MeshBasicMaterial({color:0x16263d,toneMapped:false})
 const mint=new T.MeshBasicMaterial({color:0x60eadd,toneMapped:false})
 function part(g,m,x,y,z,rot=0){
  const mesh=new T.Mesh(g,m)
  mesh.position.set(x,y,z);mesh.rotation.x=rot;icon.add(mesh)
 }
 part(new T.BoxGeometry(21,16,23),ink,0,0,18)
 part(new T.BoxGeometry(22,12,17),solid,0,0,18)
 part(new T.BoxGeometry(10,5,11),ink,0,10,19)
 part(new T.CylinderGeometry(7,10,10,24),ink,0,0,6,Math.PI/2)
 part(new T.CylinderGeometry(10,10,2,24),mint,0,0,.8,Math.PI/2)
 helpers.add(icon)
 let balls=null,selected='eye',index=-1,fitted=false,drag=null,pick=false,w=0,h=0
 let handles=[],points=[],aimPoint=null,origin=null,latest=null,route=[],needsFit=false
 const active=()=>!host.hidden&&!$('interface').hidden
 function cameraAt(center,direction,distance){
  orbit.target.copy(center);view.position.copy(center).addScaledVector(direction.normalize(),distance)
  orbit.update();api.requestDraw()
 }
 function bounds(){
  const compact=innerWidth<620
  const lo=compact?$('ctXYZ').getBoundingClientRect().bottom+12:70
  const hi=$('director').getBoundingClientRect().top-6
  return {lo,hi,mid:(lo+hi)/2}
 }
 function fit(close=false,all=false){
  const s=editor.state()
  if(!s.take)return
  const {take,p}=s
  const box=new T.Box3(),targets=[]
  for(const k of take.keys){
   targets.push(vec(k.eye))
   if(take.targeted&&!close&&(all||take.mode==='fly'))targets.push(vec(k.lookAt))
  }
  box.setFromPoints(targets)
  const center=close?vec(selected==='aim'&&take.targeted?p.lookAt:p.eye):box.getCenter(new T.Vector3())
  const dir=(close?view.position.clone().sub(orbit.target):vec([.82,1.12,1.21])).normalize()
  const right=vec([0,1,0]).cross(dir).normalize(),up=dir.clone().cross(right)
  const {lo,hi}=bounds()
  const available=Math.max(84,(hi-lo)*.5)
  const ry=Math.max(42,available-clamp(available*.32,44,98))
  const rx=innerWidth<620?innerWidth*.32:Math.max(innerWidth*.18,innerWidth*.5-Math.max(346,innerWidth*.28))
  const lens=innerHeight*.5/Math.tan(view.fov*Math.PI/360)
  let d=(take.mode==='walk'?(close?1.65:2.5):(close?6:12))*lens/ry
  if(!close)for(const pt of targets){
   const v=pt.clone().sub(center)
   d=Math.max(d,dir.dot(v)+lens*Math.max(Math.abs(right.dot(v))/rx,Math.abs(up.dot(v))/ry))
  }
  cameraAt(center,dir,Math.min(1900,d)*1.035);fitted=true
 }
 function project(v){
  const p=v.clone().project(view)
  return {x:(p.x+1)*w*.5,y:(1-p.y)*h*.5,visible:p.z>=-1&&p.z<=1}
 }
 function units(v){
  return Math.max(.00001,-v.clone().applyMatrix4(view.matrixWorldInverse).z)*2*Math.tan(view.fov*Math.PI/360)/h
 }
 function path(list,color,width=2,dash=[]){
  pen.beginPath();let start=true
  for(const p of list){
   if(p.visible===false){start=true;continue}
   if(start)pen.moveTo(p.x,p.y);else pen.lineTo(p.x,p.y)
   start=false
  }
  pen.lineWidth=width;pen.strokeStyle=color;pen.setLineDash(dash);pen.stroke();pen.setLineDash([])
 }
 function line(list,color,width,dash){
  path(list,'rgba(7,18,35,.86)',width+2.6,dash)
  path(list,color,width,dash)
 }
 function dot(p,r,fill,stroke,lineWidth=1.5){
  pen.beginPath();pen.arc(p.x,p.y,r,0,Math.PI*2)
  if(fill){pen.fillStyle=fill;pen.fill()}
  if(stroke){pen.strokeStyle=stroke;pen.lineWidth=lineWidth;pen.stroke()}
 }
 function label(p,text,color){
  pen.font='bold 11px Consolas, monospace';pen.textAlign='center';pen.textBaseline='middle'
  const len=pen.measureText(text).width+11
  pen.fillStyle='#09172eef';pen.beginPath();pen.roundRect(p.x-len/2,p.y-9,len,18,4);pen.fill()
  pen.fillStyle=color;pen.fillText(text,p.x,p.y+.5)
 }
 function showView(on){
  if(!on&&drag)finishDrag()
  host.hidden=!on;document.body.classList.toggle('ct-layout',on)
  $('ctLayout').setAttribute('aria-pressed',String(on))
  $('ctLayout').textContent=on?'촬영 보기':'경로 편집'
  if(on){
   if(document.pointerLockElement)document.exitPointerLock()
   api.stopMoving();pad.focus({preventScroll:true});needsFit=true
  }else{pick=false;index=-1;fitted=false;orbit.enabled=true}
  api.requestDraw()
 }
 function updateFields(s){
  const on=s.take.targeted
  if(!on)selected='eye'
  $('ctAim').disabled=$('ctPick').disabled=!on
  $('ctEye').setAttribute('aria-pressed',String(selected==='eye'))
  $('ctAim').setAttribute('aria-pressed',String(selected==='aim'))
  $('ctPick').setAttribute('aria-pressed',String(pick))
  $('ctID').textContent=(s.key?'◆ ':'+ ')+s.p.local+' f'
  const vs=selected==='aim'?s.p.lookAt:s.p.eye
  names.forEach((n,i)=>{
   const input=$('ctPos'+n)
   if(input!==document.activeElement)input.value=+vs[i].toFixed(3)
   input.title=selected==='eye'&&s.take.mode==='walk'&&i===1?'월드 Y · 지면 위 0.2~12m':n+' (m)'
  })
  $('ctMiniTime').textContent=$('ctClock').value
  $('ctWorldHint').textContent=pick?'도시에서 바라볼 표면을 클릭하세요. Esc 취소':!s.key?'좌표를 바꾸면 이 프레임에 키가 추가됩니다.':s.take.mode==='walk'&&selected==='eye'?'보행 · Y는 지면 위 눈높이로 반영됩니다.':'구 선택  ·  축 드래그  ·  빈 곳 회전  ·  우클릭 이동'
 }
 function sync(){
  if(!active())return
  const s=editor.state()
  if(!s.take){showView(false);return}
  if(index!==s.index){index=s.index;selected='eye';pick=false;needsFit=true}
  if(latest!==s.take){
   latest=s.take
   if(!balls||balls.instanceMatrix.count!==s.take.keys.length){
    if(balls){helpers.remove(balls);balls.dispose()}
    balls=new T.InstancedMesh(sphere,mat,s.take.keys.length)
    balls.frustumCulled=false;helpers.add(balls)
   }
   route=[]
   const keys=s.take.keys
   for(let i=0;i<keys.length;i++){
    const k=keys[i],next=keys[i+1]
    route.push(vec(k.eye))
    if(next&&s.take.mode==='walk'&&k.ease!=='hold'){
     const n=Math.min(160,Math.ceil(vec(k.eye).distanceTo(vec(next.eye))*3))
     for(let j=1;j<n;j++)route.push(vec(s.at(k.frame+(next.frame-k.frame)*j/n).eye))
    }
    if(k.ease==='hold')route.push(null)
   }
  }
  if(!s.take.targeted)pick=false
  updateFields(s)
 }
 function render(setHeight,aspect){
  if(!active())return
  const s=editor.state()
  if(!s.take)return
  if(latest!==s.take||index!==s.index)sync()
  const {p,take}=s
  const {renderer,scene}=api,source=renderer.domElement
  const size=source.getBoundingClientRect()
  w=size.width;h=size.height
  if(!w||!h)return
  const dpi=Math.min(2,devicePixelRatio)
  if(pad.width!==Math.round(w*dpi)||pad.height!==Math.round(h*dpi)){
   pad.width=Math.round(w*dpi);pad.height=Math.round(h*dpi)
  }
  pen.setTransform(dpi,0,0,dpi,0,0);pen.clearRect(0,0,w,h)
  pen.lineCap='round';pen.lineJoin='round'
  const ar=aspect||w/h
  const pw=Math.max(1,Math.round(560*Math.min(1,ar))),ph=Math.max(1,Math.round(pw/ar))
  if(preview.width!==pw||preview.height!==ph){
   preview.width=pw;preview.height=ph
   preview.style.aspectRatio=String(ar)
  }
  const cw=Math.min(source.width,source.height*ar),ch=cw/ar
  mini.drawImage(source,(source.width-cw)/2,(source.height-ch)/2,cw,ch,0,0,pw,ph)
  if(!fitted||needsFit){fit();needsFit=false}
  const {lo,hi,mid:centerY}=bounds()
  view.setViewOffset(w,h,0,h*.5-centerY,w,h)
  view.updateMatrixWorld(true)
  setHeight(view.position.y)
  // Street trees can envelop the close overhead observer. This only affects
  // the editor's second pass, after copying the actual camera to its monitor.
  const grove=take.mode==='walk'?[api.groups.Planting,api.context.low].filter(o=>o?.visible):[]
  try{
   for(const obj of grove)obj.visible=false
   renderer.render(scene,view)
  }finally{for(const obj of grove)obj.visible=true}
  const accent=take.mode==='fly'?'#68dfff':'#50f7c2'
  const m=new T.Matrix4(),color=new T.Color()
  points=take.keys.map((k,i)=>{
   const a=vec(k.eye),point=project(a),isKey=k.frame===p.local
   const r=(isKey?9:take.keys.length>80?4:7)*units(a)
   balls.setMatrixAt(i,m.makeScale(r,r,r).setPosition(a))
   balls.setColorAt(i,color.set(isKey?'#ff973b':accent))
   return {...point,frame:k.frame,isKey}
  })
  balls.instanceMatrix.needsUpdate=true;balls.instanceColor.needsUpdate=true
  icon.position.fromArray(p.eye);icon.quaternion.fromArray(p.q);icon.scale.setScalar(units(icon.position)*1.25)
  const prev=renderer.autoClear
  try{renderer.autoClear=false;renderer.clearDepth();renderer.render(helpers,view)}finally{renderer.autoClear=prev}
  const eye=project(icon.position)
  const linePoints=route.map(v=>v?project(v):{visible:false})
  line(linePoints,accent,3)
  for(const a of points)if(a.visible){
   dot(a,a.isKey?10:points.length>80?4:7,null,'#07192c',2)
   if(!a.isKey&&points.length<80)dot({x:a.x-2,y:a.y-2},2,'#eeffff')
   if(a.isKey)dot(a,12,null,'#ffba69',2)
   if((points.length<16||a.isKey)&&!drag)label({x:a.x,y:a.y+23},a.frame+'f',a.isKey?'#ffbf76':accent)
  }
  const length=41,half=Math.min(36,length*Math.tan(p.fov*Math.PI/360)*Math.min(1,w/h/ar))
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>project(icon.localToWorld(new T.Vector3(x*half*ar,y*half,-length))))
  if(eye.visible){
   for(const v of corners)line([eye,v],'#ffdd9b',1.1)
   line([...corners,corners[0]],'#ffdd9b',1.3)
   const cam={x:eye.x-44,y:eye.y-27}
   line([eye,cam],'#f6c16c',1.2)
   pen.save();pen.translate(cam.x,cam.y)
   pen.fillStyle='#0c192d';pen.strokeStyle='#ffd38c';pen.lineWidth=1.6
   pen.beginPath();pen.roundRect(-17,-12,34,24,6);pen.fill();pen.stroke()
   pen.fillStyle='#ffdb9e';pen.fillRect(-10,-5,12,10)
   pen.beginPath();pen.moveTo(4,-2);pen.lineTo(10,-6);pen.lineTo(10,6);pen.lineTo(4,2);pen.fill()
   pen.restore()
  }
  aimPoint=take.targeted?project(vec(p.lookAt)):null
  if(aimPoint&&(!aimPoint.visible||aimPoint.x<20||aimPoint.x>w-20||aimPoint.y<lo+20||aimPoint.y>hi-20)){
   const x=aimPoint.x-w/2,y=aimPoint.y-centerY
   const k=Math.min((w*.26)/Math.max(1,Math.abs(x)),(centerY-lo-34)/Math.max(1,Math.abs(y)))*(aimPoint.visible?1:-1)
   aimPoint={x:w/2+x*k,y:centerY+y*k,visible:true,edge:true}
  }
  if(aimPoint?.visible){
   line([eye,aimPoint],'#ffd65d',1.8,[6,5])
   const a=aimPoint
   dot(a,11,'#142039ab','#ffda62',2);dot(a,3,'#ffda62')
   for(const dir of [-1,1]){
    line([{x:a.x+dir*7,y:a.y},{x:a.x+dir*16,y:a.y}],'#ffda62',2)
    line([{x:a.x,y:a.y+dir*7},{x:a.x,y:a.y+dir*16}],'#ffda62',2)
   }
   if(!drag)label({x:a.x,y:a.y-24},a.edge?'TARGET ↗':'TARGET','#ffdb6b')
  }
  handles=[]
  const anchor=selected==='aim'?vec(p.lookAt):icon.position
  origin=project(anchor)
  if(origin.visible&&!s.playing){
   const extent=units(anchor)*clamp((hi-lo)*.18,42,93)
   handles=axes.map((axis,i)=>{
    let tip=project(anchor.clone().addScaledVector(axis,extent))
    if(points.some(k=>!k.isKey&&k.visible&&dist(k,tip)<22))tip=project(anchor.clone().addScaledVector(axis,-extent))
    const c=colors[i]
    if(!tip.visible||dist(origin,tip)<9)return null
    line([mix(origin,tip,.14),tip],c,3)
    dot(tip,10,c,'#132139',2)
    pen.font='bold 12px Arial';pen.fillStyle='#101725';pen.textAlign='center';pen.textBaseline='middle'
    pen.fillText(names[i],tip.x,tip.y+.3)
    return {tip,i}
   }).filter(Boolean)
  }
 }
 function coords(e){
  const r=pad.getBoundingClientRect()
  return {x:e.clientX-r.left,y:e.clientY-r.top}
 }
 function hit(p){
  const a=handles.find(({tip})=>dist(p,tip)<14)
  if(a)return {axis:a.i}
  if(aimPoint?.visible&&dist(p,aimPoint)<15)return {select:'aim'}
  const key=points.filter(q=>q.visible&&dist(p,q)<12).sort((a,b)=>dist(a,p)-dist(b,p))[0]
  if(key)return {key}
  if(origin?.visible&&dist(p,origin)<12)return {select:selected}
  for(const {tip,i} of handles){
   const len=dist(origin,tip),t=((tip.x-origin.x)*(p.x-origin.x)+(tip.y-origin.y)*(p.y-origin.y))/(len*len)
   if(t>.14&&t<=1&&dist(p,mix(origin,tip,t))<7)return {axis:i}
  }
 }
 const ray=new T.Raycaster()
 function cast(p){
  ray.setFromCamera(new T.Vector2(p.x/w*2-1,1-p.y/h*2),view)
  return ray.ray
 }
 function choose(which){
  selected=which;pick=false;sync();api.requestDraw()
  if(which==='aim'&&aimPoint?.edge)fit(true)
  if(which==='eye'&&points.every(p=>!p.visible||p.x<0||p.x>w||p.y<0||p.y>bounds().hi))fit()
 }
 function finishDrag(){
  if(!drag)return
  drag=null;orbit.enabled=true;editor.end()
  pad.style.cursor='grab'
 }
 pad.addEventListener('pointerdown',e=>{
  editor.pause()
  if(e.button!==0||drag)return
  const p=coords(e),h=hit(p)
  if(!pick&&!h)return
  e.stopImmediatePropagation();e.preventDefault();pad.focus({preventScroll:true})
  if(pick){
   cast(p)
   const meshes=[]
   for(const root of Object.values(api.groups))if(root!==api.groups.Planting||!api.settings.walking)root.traverseVisible(obj=>{
    if(obj.isMesh&&!obj.material.transparent)meshes.push(obj)
   })
   const point=ray.intersectObjects(meshes,false)[0]?.point
   if(point){choose('aim');editor.move('aim',point.toArray())}
   else editor.warn('표면을 찾지 못했습니다.')
   return
  }
  if(h.select){choose(h.select);return}
  if(h.key){selected='eye';editor.seek(h.key.frame);return}
  const axis=axes[h.axis],sample=editor.state().p
  const start=vec(selected==='aim'?sample.lookAt:sample.eye)
  const normal=view.position.clone().sub(start)
  normal.addScaledVector(axis,-normal.dot(axis)).normalize()
  const plane=new T.Plane().setFromNormalAndCoplanarPoint(normal,start)
  const grab=cast(p).intersectPlane(plane,new T.Vector3())
  if(!grab)return
  editor.begin();orbit.enabled=false
  pad.setPointerCapture(e.pointerId);drag={axis,start,grab,plane,id:e.pointerId}
  pad.style.cursor='grabbing'
 },true)
 pad.addEventListener('pointermove',e=>{
  if(!drag){pad.style.cursor=pick?'crosshair':hit(coords(e))?'pointer':'grab';return}
  if(drag.id!==e.pointerId)return
  const {plane,start,grab,axis}=drag
  const point=cast(coords(e)).intersectPlane(plane,new T.Vector3())
  if(point){
   let d=point.sub(grab).dot(axis)
   if(e.shiftKey)d=Math.round(d*10)/10
   editor.move(selected,start.clone().addScaledVector(axis,d).toArray())
  }
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(name,finishDrag)
 window.addEventListener('blur',finishDrag)
 $('ctEye').onclick=()=>choose('eye')
 $('ctAim').onclick=()=>choose('aim')
 $('ctFit').onclick=()=>{fit(false,true);api.requestDraw()}
 $('ctCenter').onclick=()=>{fit(true);api.requestDraw()}
 $('ctPick').onclick=()=>{pick=!pick;sync();api.requestDraw()}
 $('ctMini').onclick=()=>showView(false)
 $('ctMini').title='촬영 보기로 전환 (G)'
 pad.onkeydown=e=>{if(e.key==='Escape'){if(pick)choose(selected);else showView(false);e.stopPropagation()}}
 for(const [i,n] of names.entries()){
  const input=$('ctPos'+n)
  input.onfocus=()=>{editor.pause();editor.begin()}
  input.oninput=()=>{
   if(!Number.isFinite(input.valueAsNumber))return
   const pose=editor.state().p
   const a=(selected==='aim'?pose.lookAt:pose.eye).slice()
   a[i]=input.valueAsNumber
   editor.move(selected,a)
  }
  input.onblur=()=>{editor.end();sync()}
  input.onkeydown=e=>{if(e.key==='Enter')input.blur()}
 }
 showView(false)
 return {active,show:showView,sync,render,fit:()=>{needsFit=true;api.requestDraw()},
  geometry:()=>({selected,points,origin,aimPoint,handles}),
  dispose(){
   orbit.dispose();window.removeEventListener('blur',finishDrag)
   sphere.dispose();mat.dispose();balls?.dispose()
   icon.children.forEach(m=>m.geometry.dispose());ink.dispose();solid.dispose();mint.dispose();host.remove()
  }}
}
