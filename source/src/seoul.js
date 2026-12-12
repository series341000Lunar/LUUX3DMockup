import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {rig} from './daylight.js';
import {finish} from './surfaces.js';
import stats from './stats.json';

/** Public coordinate convention: metres, Y up, X east, negative Z north. */
export const ORIGIN={lat:37.569477583193,lon:126.97779641524};
export const RADIUS=200;
export const LAYERS=Object.keys(stats);
export const SCREENS={
 Donga:{material:'LUUX',size:[4728,5760],segments:[2304,2208,216]},
 Ilmin:{material:'ILMIN_LED',size:[3720,1152],segments:[768,264,2688]}
};
const V=(...a)=>new T.Vector3(...a);
const PI=Math.PI;
export const VIEWS={
 front:{label:'대표 전경',eye:[-101,23,93],target:[5,45,-8],fov:56.5,fit:1.12},
 tower:{label:'동아미디어센터',eye:[-55,46,97],target:[6,48,-2],fov:62,fit:.74},
 museum:{label:'일민미술관',eye:[-87,17,-85],target:[-17,16.7,-38],fov:40.5,fit:1.03},
 plaza:{label:'청계광장',eye:[-24,21,53],target:[30,4.4,28],fov:55,fit:1.12},
 creek:{label:'청계천',eye:[99.3,-1.29,36.95],target:[65,1.64,34.43],fov:48,fit:1.03},
 bridge:{label:'모전교',eye:[94,-1.47,36.12],target:[132.4,.43,38.43],fov:45.4,fit:1.02},
 city:{label:'200m 조감도',eye:[-207,431,346],target:[2,0,37],fov:61.8,fit:1.03},
 detail:{label:'커튼월 상세',eye:[-13,75.4,71.32],target:[14.9,81,.12],fov:38.4,fit:1.29},
 gallery:{label:'미술관 입구',eye:[-38,3.1,-45.85],target:[-26.73,3.46,-44.34],fov:48.9,fit:1.09},
 roof:{label:'옥상',eye:[-39,148,46],target:[10,93,-7],fov:52,fit:1.24},
 north:{label:'광화문 사거리',eye:[-85.3,16.3,-105.1],target:[1.1,41.8,-24],fov:56.3,fit:1},
 map:{label:'수직 조감도',eye:[0,861,40.5],target:[0,0,40.49],fov:43.4,fit:.98}
};
const next=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
const saturate=x=>Math.max(0,Math.min(1,x));
async function readGeometry(id,base,signal,progress){
 const embedded=document.getElementById('geo-'+id);
 let bytes;
 if(embedded){
  const encoded=embedded.textContent.trim();
  bytes=new Uint8Array(Math.floor(encoded.length*3/4));
  let size=0;
  for(let i=0;i<encoded.length;i+=2097152){
   const s=atob(encoded.slice(i,i+2097152));
   for(let j=0;j<s.length;j++)bytes[size++]=s.charCodeAt(j);
   progress(Math.min(1,(i+2097152)/encoded.length));
   if(i%4194304===0)await tick();
  }
  bytes=bytes.subarray(0,size);
 }else{
  const url=base+id+(import.meta.env.PROD?'.glb.gz':'.glb');
  const response=await fetch(url,{signal});
  if(!response.ok)throw Error(id+' HTTP '+response.status);
  if(response.body){
   const total=Number(response.headers.get('Content-Length'))||stats[id].bytes;
   const parts=[],reader=response.body.getReader();
   let have=0;
   while(true){
    const {value,done}=await reader.read();if(done)break;
    parts.push(value);have+=value.byteLength;
    progress(saturate(have/total));
   }
   bytes=new Uint8Array(have);let cursor=0;
   for(const a of parts){bytes.set(a,cursor);cursor+=a.length}
  }else bytes=new Uint8Array(await response.arrayBuffer());
 }
 if(bytes[0]===31&&bytes[1]===139){
  if(window.DecompressionStream){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
   bytes=new Uint8Array(await new Response(stream).arrayBuffer());
  }else bytes=gunzipSync(bytes)
 }
 if(bytes.length!==stats[id].bytes||bytes[0]!==103||bytes[1]!==108||bytes[2]!==84||bytes[3]!==70)
   throw Error(id+' 파일의 크기 또는 헤더가 올바르지 않습니다.');
 return bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:bytes.slice().buffer;
}
/**
 * Use this directly to insert the original layers into an existing Three.js scene.
 * The provided directory should end with a slash. Disjoint layers have common coordinates.
 */
export async function loadDistrict({base='./models/',layers=LAYERS,onLayer=()=>{},progress=()=>{},signal}={}){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const groups={},screens={};
 const all=layers.reduce((sum,id)=>sum+stats[id].bytes,0);
 const amounts=new Map(layers.map(id=>[id,0]));
 const update=(id,f)=>{
  amounts.set(id,f);
  progress(layers.reduce((v,key)=>v+amounts.get(key)*stats[key].bytes,0)/all,id);
 };
 let slot=0;
 async function read(){
  while(slot<layers.length){
   const id=layers[slot++];
   const buffer=await readGeometry(id,base,signal,f=>update(id,.8*f));
   const gltf=await loader.parseAsync(buffer,'');
   const root=gltf.scene;root.name=id;root.userData.layer=id;
   root.traverse(obj=>{
    if(!obj.isMesh)return;
    const mat=obj.material;
    if(mat.userData.screen)screens[id]={mesh:obj,material:mat,original:mat.map};
   });
   groups[id]=root;
   onLayer(root,id);
   update(id,1);
   await tick()
  }
 }
 await Promise.all([read(),read()]);
 return {groups,screens};
}
function radiusIndicator(){
 const ring=new T.Group();ring.name='200m';
 const mat=new T.MeshBasicMaterial({color:0xffbc52,transparent:true,opacity:.92,depthWrite:false,depthTest:false,side:T.DoubleSide,toneMapped:false});
 const geo=new T.RingGeometry(199.31,200.69,480);
 const disc=new T.Mesh(geo,mat);disc.rotation.x=-Math.PI/2;disc.position.y=.369;disc.renderOrder=1025;
 ring.add(disc);
 const pts=[];
 for(let i=0;i<120;i++){
  const a=Math.PI*2*i/120;
  for(const r of [200.63,i%10===0?207:203.22])pts.push(r*Math.cos(a),.375,r*Math.sin(a))
 }
 const ticks=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.LineBasicMaterial({color:0xffcf71,depthTest:false,depthWrite:false,transparent:true,opacity:.94}));
 ticks.renderOrder=1032;ring.add(ticks);
 ring.visible=false;return ring;
}
function freeTextures(layer){
 const geo=new Set(),mat=new Set(),maps=new Set();
 layer.traverse(o=>{
  if(o.geometry)geo.add(o.geometry);
  if(o.material)mat.add(o.material);
  if(o.isInstancedMesh)o.dispose()
 });
 for(const g of geo)g.dispose();
 for(const m of mat){if(m.map)maps.add(m.map);m.dispose()}
 for(const t of maps){t.image?.close?.();t.dispose()}
}
function initialSettings(){
 return {night:false,outline:false,water:true,white:false,boards:true,visible:Object.fromEntries(LAYERS.map(id=>[id,true]))}
}

/** Mount one viewer. All event listeners and GPU resources are released by dispose(). */
export async function mount(container,options={}){
 const abort=new AbortController(),signal=abort.signal;
 const canvas=document.createElement('canvas');
 Object.assign(canvas.style,{display:'block',touchAction:'none',width:'100%',height:'100%'});
 canvas.tabIndex=0;canvas.setAttribute('aria-label','청계천로 1 주변 3차원 모형');
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
 container.appendChild(canvas);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.117,2600);
 const resize=()=>{
  const w=container.clientWidth||innerWidth,h=container.clientHeight||innerHeight;
  const ratio=Math.min(2,Math.max(1.15,devicePixelRatio),Math.sqrt(10500000/(w*h)));
  renderer.setPixelRatio(ratio);
  renderer.setSize(w,h,false);
  camera.aspect=w/h;camera.updateProjectionMatrix();
 };
 resize();
 const maxShadow=Math.min(4096,renderer.capabilities.maxTextureSize);
 const lighting=rig(renderer,scene,maxShadow),materials=finish(renderer,lighting);
 const settings=initialSettings();
 settings.night=!!options.night;
 lighting.light(settings.night);
 const controls=new OrbitControls(camera,canvas);
 controls.enableDamping=true;controls.dampingFactor=.139;controls.rotateSpeed=.528;
 controls.minDistance=1.21;controls.maxDistance=1150;controls.minPolarAngle=.00001;controls.maxPolarAngle=PI*.951;
 controls.screenSpacePanning=true;controls.zoomToCursor=true;controls.zoomSpeed=1.087;
 const ring=radiusIndicator();
 scene.add(ring,materials.lights);
 let current=VIEWS[options.view]?options.view:'front',motion=null,moved=false,online=false;
 const state=key=>{
  const v=VIEWS[key],adjust=Math.min(1.93,Math.max(1,v.fit/camera.aspect));
  const fov=2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(v.fov/2))*adjust));
  const wide=camera.aspect>2.27;
  const eye=V(...v.eye),target=V(...v.target);
  if(!wide&&camera.aspect<.77){
   // A portrait presentation can keep both landmarks without pulling the
   // camera out of the block and through another building.
   if(key==='front'){eye.set(-91,23,81);target.set(-.5,44,-10)}
   if(key==='tower'){eye.set(-42,42,82);target.set(8,47,1.3)}
  }
  return {eye,target,fov:Math.min(98,fov)}
 };
 const setPose=p=>{
  camera.position.copy(p.eye);controls.target.copy(p.target);camera.fov=p.fov;camera.updateProjectionMatrix();
  controls.update();
 };
 const setStart=()=>setPose(state(current));
 setStart();
 const {groups,screens}=await loadDistrict({
   base:options.base,layers:options.layers||LAYERS,signal,
   onLayer:layer=>{materials.apply(layer);scene.add(layer)},
   progress:(f,id)=>options.progress?.(f*.85,id)
 });
 options.progress?.(.88,'Reflection');
 materials.update(settings.night);
 await next();
 materials.capture(!!groups.City);
 options.progress?.(.953,'Light');
 const display={};
 const signs=[],facadeMaterials=new Map(),whites=new Map();
 for(const id of ['Donga','Ilmin'])groups[id]?.traverse(o=>{
  if(/^(D1[01]_LUUX|I1[01]_LED)/.test(o.name))signs.push(o);
  if(!o.isMesh)return;
  facadeMaterials.set(o,o.material)
 });
 function refreshFacades(){
  for(const o of signs)o.visible=settings.boards;
  for(const [obj,m] of facadeMaterials){
   if(!settings.white){obj.material=m;continue}
   const key=[m.side,m.transparent,m.userData.glass,!!obj.geometry.getAttribute('color')].join('.');
   if(!whites.has(key)){
    whites.set(key,new T.MeshStandardMaterial({
     color:m.userData.glass?0xc8d2d4:0xeeeae1,roughness:.78,metalness:0,side:m.side,
     transparent:m.transparent,opacity:m.transparent?.59:1,depthWrite:!m.transparent,
     vertexColors:!!obj.geometry.getAttribute('color')
    }))
   }
   obj.material=whites.get(key);
  }
  lighting.sun.shadow.needsUpdate=true;requestDraw();notify()
 }
 function boards(on){settings.boards=!!on;refreshFacades()}
 function white(on){settings.white=!!on;refreshFacades()}
 const listeners=new Set();
 function notify(){
  const status={...settings,current,visible:{...settings.visible},moved};
  options.change?.(status);
  for(const fn of listeners)fn(status)
 }
 let frame=0,dirty=true,ended=false,playing=false,lastStill=0;
 const requestDraw=()=>{
  dirty=true;
  if(!frame&&!ended)frame=requestAnimationFrame(draw);
 };
 function render(){
  // Move the near plane out for map-scale views. Standard Z preserves
  // multisampled edges on the tiled LED modules at street level.
  const near=T.MathUtils.clamp(camera.position.distanceTo(controls.target)*.0078,.091,4.3);
  if(camera.near!==near){camera.near=near;camera.updateProjectionMatrix()}
  lighting.height(camera.position.y);
  renderer.render(scene,camera);
  options.camera?.(camera,controls.target);
 }
 function draw(now){
  frame=0;
  if(ended||document.hidden)return;
  if(motion){
   const t=saturate((now-motion.at)/motion.duration),q=t*t*(3-2*t);
   const {begin,end,lift}=motion;
   const eye=begin.eye.clone().lerp(end.eye,q);
   eye.y+=Math.sin(Math.PI*q)*lift;
   const target=begin.target.clone().lerp(end.target,q);
   setPose({eye,target,fov:T.MathUtils.lerp(begin.fov,end.fov,q)});
   if(t>=1){motion=null;notify()}
   dirty=true
  }
  const changed=controls.update();
  const streamVisible=settings.water&&settings.visible.Stream&&
    (current==='creek'||current==='bridge'||(camera.position.x>10&&camera.position.y<36&&Math.abs(camera.position.z-34)<54));
  if(dirty||changed||playing||(streamVisible&&now-lastStill>=37)){
   materials.time.value=now*.001;
   render();dirty=false;lastStill=now
  }
  if((motion||changed||playing||streamVisible)&&!frame)frame=requestAnimationFrame(draw)
 }
 function go(p,duration=910){
  if(!online||duration===0||window.matchMedia('(prefers-reduced-motion: reduce)').matches){
   motion=null;setPose(p);requestDraw();return
  }
  const begin={eye:camera.position.clone(),target:controls.target.clone(),fov:camera.fov};
  const distance=begin.eye.distanceTo(p.eye);
  const lift=distance>90&&p.eye.y<135&&begin.eye.y<145?Math.min(88,distance*.367):0;
  motion={begin,end:p,at:performance.now(),duration,lift};
  requestDraw()
 }
 function view(key,animate=true){
  if(!VIEWS[key])return;
  current=key;moved=false;
  controls.enableDamping=false;controls.update();controls.enableDamping=true;
  go(state(key),animate?882:0);notify()
 }
 function manual(){
  motion=null;
  if(!moved)moved=true;
  notify();requestDraw()
 }
 function zoom(factor){
  const target=controls.target.clone();
  const eye=camera.position.clone().sub(target).multiplyScalar(factor).add(target);
  manual();go({eye,target,fov:camera.fov},275)
 }
 function north(){
  const target=controls.target.clone(),dist=camera.position.distanceTo(target);
  const eye=target.clone().add(V(0,dist*.856,dist*.517));
  manual();go({eye,target,fov:camera.fov},635)
 }
 let queued=0;
 function recapture(){
  lighting.sun.shadow.needsUpdate=true;
  requestDraw();
  clearTimeout(queued);
  queued=setTimeout(()=>{
   if(ended)return;
   materials.capture(!!groups.City?.visible);requestDraw();
  },105)
 }
 function setNight(n){
  settings.night=n;
  lighting.light(n);materials.update(n);
  recapture();notify()
 }
 function show(keys,on){
  for(const id of (Array.isArray(keys)?keys:[keys])){
   if(!groups[id])continue;
   groups[id].visible=!!on;
   settings.visible[id]=!!on;
   if(id==='Streets')materials.lamps(on)
  }
  lighting.studio(!['Ground','City','Streets','Planting','Stream','Traffic'].some(key=>groups[key]?.visible));
  recapture();notify()
 }
 function radius(on){
  settings.outline=ring.visible=!!on;
  if(on&&!groups.Ground?.visible)show(['Ground','Stream'],true);
  if(on&&current!=='city'&&current!=='map')view('city');
  requestDraw();notify();
 }
 function water(on){settings.water=!!on;notify();requestDraw()}
 // Re-centre the orbit on the double-clicked surface, keeping the viewing direction.
 const pickable=[];
 for(const id of ['Donga','Ilmin','Ground','City','Stream']){
  groups[id]?.traverse(o=>{if(o.isMesh&&!o.material.transparent)pickable.push(o)});
 }
 const ray=new T.Raycaster();
 function focus(event){
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((event.clientX-b.left)/b.width*2-1,1-(event.clientY-b.top)/b.height*2),camera);
  const hit=ray.intersectObjects(pickable.filter(obj=>{
    for(let p=obj;p;p=p.parent)if(!p.visible)return false;
    return true;
  }),false)[0];
  if(!hit)return;
  manual();
  go({target:hit.point.clone(),eye:camera.position.clone().lerp(hit.point,.29),fov:camera.fov},481);
 }
 canvas.addEventListener('dblclick',focus,{signal});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();options.error?.('그래픽 연결이 끊겼습니다. 화면을 다시 불러와 주세요.')},{signal});
 controls.addEventListener('start',manual);
 controls.addEventListener('change',requestDraw);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestDraw()},{signal});
 const observer=new ResizeObserver(()=>{
  resize();
  if(!motion&&!moved)setStart();
  requestDraw();
 });
 observer.observe(container);

 function mediaState(){
  playing=Object.values(display).some(entry=>entry?.video&&!entry.video.paused);
  requestDraw()
 }
 function clearScreen(id){
  if(!screens[id])return;
  const old=display[id];
  if(old){
   if(old.video){old.video.pause();old.video.removeAttribute('src');old.video.load()}
   old.texture.dispose();URL.revokeObjectURL(old.url);
   delete display[id];
  }
  const m=screens[id].material;
  m.map=screens[id].original;m.needsUpdate=true;mediaState()
 }
 async function setScreen(id,file){
  if(!screens[id])throw Error('전광판이 없습니다.');
  if(!file)return clearScreen(id);
  const isMovie=file.type.startsWith('video/')||/\.(webm|mp4|m4v|mov)$/i.test(file.name);
  if(!isMovie&&!/\.(png|jpe?g|webp|avif)$/i.test(file.name))throw Error('JPG, PNG, WebP 또는 브라우저에서 재생할 수 있는 영상을 선택해 주세요.');
  const url=URL.createObjectURL(file),entry={url};
  try{
   let width,height;
   if(isMovie){
    const movie=document.createElement('video');
    entry.video=movie;movie.muted=true;movie.playsInline=true;movie.loop=true;movie.preload='auto';
    await new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(Error('영상 로딩 시간이 초과되었습니다.')),25000);
     movie.onloadeddata=()=>{clearTimeout(timeout);resolve()};
     movie.onerror=()=>{clearTimeout(timeout);reject(Error('이 영상 형식은 재생되지 않습니다. H.264 MP4 또는 WebM을 사용해 주세요.'))};
     movie.src=url;movie.load();
    });
    width=movie.videoWidth;height=movie.videoHeight;
    await movie.play();
    entry.texture=new T.VideoTexture(movie);
    movie.onplay=movie.onpause=mediaState;
   }else{
    const img=new Image();
    img.src=url;await img.decode();
    width=img.naturalWidth;height=img.naturalHeight;
    entry.texture=new T.Texture(img);entry.texture.needsUpdate=true;
    entry.texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),8);
   }
   if(Math.max(width,height)>renderer.capabilities.maxTextureSize)throw Error('이 기기의 최대 텍스처 크기는 '+renderer.capabilities.maxTextureSize+'px입니다.');
   entry.texture.flipY=false;
   entry.texture.colorSpace=T.SRGBColorSpace;
   clearScreen(id);display[id]=entry;
   if(settings.white||!settings.boards){settings.white=false;settings.boards=true;refreshFacades()}
   const material=screens[id].material;
   material.map=entry.texture;material.needsUpdate=true;
   mediaState();
   return {width,height,isMovie}
  }catch(error){
   entry.video?.pause();entry.texture?.dispose();URL.revokeObjectURL(url);throw error;
  }
 }
 async function toggleMovie(id){
  if(!display[id]?.video)return false;
  const m=display[id].video;
  if(m.paused)await m.play();else m.pause();
  mediaState();return !m.paused
 }
 async function png(width=3840){
  const aspect=camera.aspect;
  const long=Math.min(width,renderer.capabilities.maxTextureSize);
  const w=aspect>=1?long:Math.round(long*aspect),h=aspect>=1?Math.round(long/aspect):long;
  const saved=renderer.getSize(new T.Vector2()),pixel=renderer.getPixelRatio();
  try{
   renderer.setPixelRatio(1);renderer.setSize(w,h,false);
   render();
   // Read pixels synchronously before WebGL discards its drawing buffer.
   const target=document.createElement('canvas');target.width=w;target.height=h;
   const ctx=target.getContext('2d',{alpha:false});
   ctx.drawImage(canvas,0,0,w,h);
   const size=Math.max(13,Math.round(Math.min(w,h)*.011));
   ctx.font=size+'px Arial, sans-serif';ctx.textAlign='right';ctx.textBaseline='bottom';
   ctx.fillStyle='#fff';ctx.shadowColor='#031125';ctx.shadowBlur=4;
   ctx.fillText('© OpenStreetMap contributors · openstreetmap.org/copyright',w-size,h-size*.866);
   return await new Promise((resolve,reject)=>target.toBlob(b=>b?resolve(b):reject(Error('PNG 저장에 실패했습니다.')),'image/png'));
  }finally{
   renderer.setPixelRatio(pixel);renderer.setSize(saved.x,saved.y,false);requestDraw()
  }
 }
 function dispose(){
  ended=true;abort.abort();clearTimeout(queued);cancelAnimationFrame(frame);observer.disconnect();
  controls.dispose();for(const id of Object.keys(display))clearScreen(id);
  for(const [obj,m]of facadeMaterials)obj.material=m;
  for(const m of whites.values())m.dispose();
  freeTextures(ring);for(const root of Object.values(groups))freeTextures(root);
  lighting.dispose();materials.dispose();renderer.dispose();canvas.remove();listeners.clear()
 }
 render();await next();
 online=true;options.progress?.(1,'Ready');notify();requestDraw();
 return {renderer,scene,camera,controls,groups,screens,settings,view,zoom,north,show,radius,water,white,boards,setNight,setScreen,clearScreen,toggleMovie,png,dispose,requestDraw,
  onChange(fn){listeners.add(fn);notify();return ()=>listeners.delete(fn)},
  get current(){return current},get moved(){return moved},get count(){return Object.keys(groups).reduce((n,k)=>n+stats[k].drawnTriangles,0)}
 };
}


