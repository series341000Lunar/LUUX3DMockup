import {filmQuality} from './film-quality.js'
import {studioResolve} from './studio-resolve.js';
import {viewfinders} from './viewfinders.js';
import {makeOnAir} from './on-air.js';
import {buildWalkMap} from './walk-map.js';
import {walkingShots} from './walk-presets.js'
import {trafficSystem} from './traffic.js';
import {makePedestrians} from './pedestrians.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {gunzipSync} from 'three/addons/libs/fflate.module.js';
import {rig} from './daylight.js';
import {finish} from './surfaces.js';
import stats from './stats.json';
import rigs from './rigs.json';
import {clockAt,progressAt,TIME,clamp} from './solar.js';
import {mediaMapping,FORMATS,inferMapping} from './signage.js';
import {contextStyle} from './context.js';
import {bakeMaster} from './bake.js';
import {COMMERCIAL_SCREENS,hotelHeader} from './public-screens.js';
import AVENUE from './boulevard-views.json';
export {AVENUE,COMMERCIAL_SCREENS};
export {FORMATS,TIME,rigs};

/** Public coordinate convention: metres, Y up, X east, negative Z north. */
export const ORIGIN={lat:37.569477583193,lon:126.97779641524};
export const RADIUS=200;
export const LAYERS=Object.keys(stats);
export const SCREENS={
 Donga:{material:'LUUX',size:[4728,5760],segments:[2304,2208,216]},
 Ilmin:{material:'ILMIN_LED',size:[3720,1152],segments:[768,264,2688],view:'museum'},
 ...COMMERCIAL_SCREENS
};
const V=(...a)=>new T.Vector3(...a);
const PI=Math.PI;
export const VIEWS={
 ...rigs,...AVENUE,
 squarePlan:{label:'사거리 보행로 조감',eye:[-61,176,-90],target:[-61,0,-90.017],fov:45.5,fit:.96},
 hotelPlan:{label:'호텔 앞 보도 조감',eye:[-78.9,155,132.8],target:[-78.9,0,132.783],fov:39.8,fit:.9},
 square:{label:'광화문광장 남단',eye:[-90,3.85,-135],target:[-25,4,-76],fov:58,fit:1.24},
 backWalk:{label:'사거리 북서 모퉁이',eye:[-86.4,2.3,-110.17],target:[-11,27,-13],fov:56,fit:1.08},
 hotel:{label:'코리아나호텔 앞',eye:[-79.378,1.842,139.1],target:[-4,39,-5],fov:48.1,fit:1.05},
 forecourt:{label:'호텔 승하차 구간',eye:[-88.982,3.22,163.6],target:[-84.702,3.16,114],fov:54.9,fit:1.17},
 supports:{label:'전광판 지지 구조',eye:[-38,69,24],target:[-7.46,66,-4.61],fov:32.7,fit:1.05},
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
    if(mat.userData.screen){
     const slot=Object.keys(SCREENS).find(k=>SCREENS[k].material===mat.name)||id;
     screens[slot]={mesh:obj,material:mat,original:mat.map,layer:id}
    }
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
  if(o.isSkinnedMesh)o.skeleton.dispose();
  if(o.isInstancedMesh)o.dispose()
 });
 for(const g of geo)g.dispose();
 for(const m of mat){if(m.map)maps.add(m.map);m.dispose()}
 for(const t of maps){t.image?.close?.();t.dispose()}
}
function initialSettings(){
 return {night:false,time:TIME.day,seconds:30,running:false,repeat:false,contextWhite:false,lowTrees:false,eyeLevel:true,reflections:true,outline:false,water:true,white:false,boards:true,panel:true,format:'flat',guide:false,visible:Object.fromEntries(LAYERS.map(id=>[id,true]))}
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
 settings.time=Number.isFinite(options.time)?clamp(options.time,TIME.min,TIME.max):options.night?TIME.night:options.view==='mockNight'?20.55:TIME.day;
 settings.seconds=clamp(Number(options.seconds)||30,1,3600);
 settings.repeat=!!options.repeat;
 settings.eyeLevel=options.eyeLevel!==false;
 lighting.light(settings.time);
 settings.night=lighting.clock.night>.53;
 const controls=new OrbitControls(camera,canvas);
 const defaultRadius=8,baseSpeed=.528;
 settings.orbitDistance=defaultRadius;settings.rotationSpeed=1;
 controls.enableDamping=true;controls.dampingFactor=.139;controls.rotateSpeed=baseSpeed;
 controls.minDistance=.01;controls.maxDistance=2600;controls.minPolarAngle=.00001;controls.maxPolarAngle=PI*.951;
 controls.screenSpacePanning=true;controls.zoomToCursor=true;controls.zoomSpeed=1.087;
 const ring=radiusIndicator();
 scene.add(ring,materials.lights);
 let current=Object.hasOwn(VIEWS,options.view)?options.view:'front',motion=null,moved=false,online=false;
 const activeRig=()=>!moved&&!motion&&Object.hasOwn(rigs,current)?rigs[current]:null;
 let nativePrint=false,clipOrigin=null,settingPose=false;
 const ahead=(eye,dir)=>dir.clone().setLength(settings.orbitDistance).add(eye);
 function retarget(){
  controls.target.copy(ahead(camera.position,camera.getWorldDirection(V())));
 }
 // Flush damping without consuming the remaining drag as a jump.
 function stopInertia(){
  const eye=camera.position.clone(),aim=controls.target.clone(),q=camera.quaternion.clone();
  controls.enableDamping=false;controls.update();controls.enableDamping=true;
  camera.position.copy(eye);controls.target.copy(aim);camera.quaternion.copy(q);
 }
 function gateProjection(v){
  const aspect=v.gate[0]/v.gate[1],fov=v.fov;
  const w=container.clientWidth||innerWidth,h=container.clientHeight||innerHeight;
  const inset=options.framing?.()??0;
  const scale=nativePrint?1:Math.min(1,Math.max(.26,1-inset/h),w/aspect/h);
  const deg=2*T.MathUtils.radToDeg(Math.atan(Math.tan(fov*PI/360)/scale));
  return {width:scale*h*aspect,height:scale*h,fov:deg,aspect}
 }
 const state=key=>{
  if(Object.hasOwn(rigs,key)){
   const v=rigs[key],frustum=gateProjection(v);
   const eye=V(...v.eye),dir=V(0,0,-1).applyQuaternion(new T.Quaternion(...v.quaternion));
   return {eye,target:ahead(eye,dir),fov:frustum.fov}
  }
  const v=VIEWS[key],adjust=Math.min(1.93,Math.max(1,v.fit/camera.aspect));
  const fov=2*T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(v.fov/2))*adjust));
  const wide=camera.aspect>2.27;
  const eye=V(...v.eye),target=V(...v.target);
  if(!wide&&camera.aspect<.77){
   // A portrait presentation can keep both landmarks without pulling the
   // camera out of the block and through another building.
   if(key==='front'){eye.set(-91,23,81);target.set(-.5,44,-10)}
   // Leave space for the collapsible clock on narrow, portrait displays.
   if(key==='lumi'||key==='lumiFace')target.y+=2.2
   if(key==='kFront'||key==='koreana'||key==='kPlaza')target.y+=5.7
   if(key==='tower'){eye.set(-42,42,82);target.set(8,47,1.3)}
  }
  const near=clamp(eye.distanceTo(target)*.0078,.091,4.3);
  return {eye,target:ahead(eye,target.sub(eye)),fov:Math.min(98,fov),near}
 };
 const setPose=p=>{
  camera.position.copy(p.eye);controls.target.copy(p.target);camera.fov=p.fov;camera.updateProjectionMatrix();
  if(p.near)clipOrigin={eye:p.eye.clone(),near:p.near};
  settingPose=true;
  try{controls.update()}finally{settingPose=false}
 };
 const setStart=()=>setPose(state(current));
 setStart();
 const {groups,screens}=await loadDistrict({
   base:options.base,layers:options.layers||LAYERS,signal,
   onLayer:layer=>{materials.apply(layer);scene.add(layer)},
   progress:(f,id)=>options.progress?.(f*.85,id)
 });
 materials.exhibit(options.openStudio?.exhibit!==false);
 const onAir=makeOnAir(groups.Donga,options.openStudio);
 const previews=viewfinders(scene,groups.Donga,onAir,renderer);
 const pedestrians=makePedestrians(groups.People)
 const context=contextStyle(scene,groups,materials);
 materials.vehicleLights(groups.Traffic,scene);
 const mapping=mediaMapping(screens.Donga);
 const hotel=hotelHeader(screens.Koreana);
 settings.kMedia=false;settings.shell=false;
 if(groups.Planting&&context.nTrees===0)throw Error('가로수 배치 자료를 읽지 못했습니다.');
 for(const id of LAYERS)settings.visible[id]=!!groups[id];
 options.progress?.(.88,'Reflection');
 materials.update(settings.night);
 await next();
 materials.capture(!!groups.City);
 options.progress?.(.953,'Light');
 const display={},patterns=new Map();
 const signs=[],facadeMaterials=new Map(),whites=new Map();
 for(const id of ['Donga','Ilmin','Lumi','Koreana'])groups[id]?.traverse(o=>{
  if(/^(D1[01]_LUUX|I1[01]_LED|(?:L|KS?)5\d_)/.test(o.name))signs.push(o);
  if(!o.isMesh||o.name.startsWith('Studio_'))return;
  facadeMaterials.set(o,o.material)
 });
 function refreshFacades(){
  for(const o of signs)o.visible=settings.boards&&(settings.panel||!(/^(D10_|D11_LUUX_Cabinets)/.test(o.name)))&&(!settings.shell||!(/^(?:L|KS?)5[01]_/.test(o.name)));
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
 function housing(on){settings.shell=!!on;if(on)settings.boards=true;refreshFacades()}
 function boards(on){settings.boards=!!on;refreshFacades()}
 function face(on){settings.panel=!!on;if(on)settings.boards=true;refreshFacades()}
 function white(on){settings.white=!!on;refreshFacades()}
 const listeners=new Set();
 function notify(){
  const status={...settings,current,visible:{...settings.visible},moved,clock:lighting.clock,rig:activeRig()};
  options.change?.(status);
  for(const fn of listeners)fn(status)
 }
 let frame=0,dirty=true,ended=false,playing=false,lastStill=0;
 let session=null,ratio=0,tracked=null,director=null;
 let timeline=null,pausedAt=0,selectedHour=settings.time;
 const requestDraw=()=>{
  dirty=true;
  if(!frame&&!ended)frame=requestAnimationFrame(draw);
 };
 const traffic=trafficSystem(groups,materials,lighting,requestDraw,pedestrians)
 function render(clean=false){
  // Move the near plane out for map-scale views. Standard Z preserves
  // multisampled edges on the tiled LED modules at street level.
  const r=activeRig(),frustum=r?gateProjection(r):null;
  const portrait=r&&r.gate[0]>100;
  const adjustEye=r&&!portrait&&settings.eyeLevel&&r.eye[1]<1;
  // Preserve the calibrated foreground cut on release, then ease it back
  // as the eye moves away from the original station.
  const freeNear=Math.max(.091,Math.min(4.3,camera.position.y*.0078),
   clipOrigin?clipOrigin.near-camera.position.distanceTo(clipOrigin.eye)*(clipOrigin.rig?1:.0078):0);
  let near=tracked?tracked.near:adjustEye?(current==='mockSweet'?10.66:11.85):r?r.near:freeNear;
  if(foot&&!tracked&&clipOrigin?.walkDirection){
   const facing=camera.getWorldDirection(V()).dot(clipOrigin.walkDirection)
   const weight=saturate((facing-.86)/.13)*saturate(1-camera.position.distanceTo(clipOrigin.eye)/3)
   near=.091+(near-.091)*weight
  }
  if(camera.near!==near||r){
   camera.near=near;
   if(r){
    camera.quaternion.fromArray(r.quaternion);camera.position.fromArray(r.eye);
    camera.fov=frustum.fov;camera.aspect=nativePrint?frustum.aspect:container.clientWidth/container.clientHeight;
   }
   camera.updateProjectionMatrix()
   if(adjustEye){
    // The 3:2 still-photo mockups use a pre-cut alpha background. Their
    // original pivots may be below the reconstructed paving. Preserve the
    // calibrated central ray at the LED by a principal-point shift when
    // raising the eye. The two native anamorphic rigs never use this path.
    camera.updateMatrixWorld(true);
    const anchor=V(-6,54,1),before=anchor.clone().project(camera);
    camera.position.y=1.78;
    camera.updateMatrixWorld(true);
    const after=anchor.clone().project(camera);
    camera.projectionMatrix.elements[8]+=after.x-before.x;
    camera.projectionMatrix.elements[9]+=after.y-before.y;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
   }
  }
  if(r){
   // Match the optical axis and roll before the first OrbitControls delta.
   retarget();
   const right=V(1,0,0).applyQuaternion(camera.quaternion);
   camera.up.set(0,1,0).projectOnPlane(right).normalize();
   clipOrigin={eye:camera.position.clone(),near,rig:true};
  }
  if(tracked)projectShot(camera,tracked)
  guideFrame();if(!nativePrint)options.gate?.(frustum,r);
  lighting.height(camera.position.y);
  previews.update(camera);
  renderer.render(scene,camera);
  if(!clean&&!session&&director?.layoutActive()){
   director.renderLayout(lighting.height,ratio)
   lighting.height(camera.position.y)
  }
  options.camera?.(camera,controls.target);
 }
 // Integrate at frame and key boundaries. Even a tap entirely between two
 // frames moves the camera, without relying on the keyboard repeat rate.
 const held=new Set();
 let lastMove=0,startMove=0,fast=false;
 let terrain,foot=null,backup,drag=null,locked=false,stickX=0,stickY=0;
 const getTerrain=()=>terrain??=buildWalkMap(groups)
 function projectShot(c,pose){
  c.fov=pose.fov;c.near=pose.near;c.updateProjectionMatrix()
  c.projectionMatrix.elements[8]=pose.offset[0];c.projectionMatrix.elements[9]=pose.offset[1]
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
 }
 function releaseShot(){
  if(!tracked)return
  tracked=null;camera.updateProjectionMatrix()
 }
 const shotControl={
  attach(d){director=d},getTerrain,
  get busy(){return !!session},
  read(){
   if(session||motion)throw Error('시점 이동이나 영상 출력이 끝난 뒤 키를 추가하세요.')
   if(activeRig())render()
   return {eye:camera.position.toArray(),q:camera.quaternion.toArray(),fov:camera.fov,near:camera.near,
    ...(foot?{height:camera.position.y-foot.h}:{}),
    offset:camera.projectionMatrix.elements.slice(8,10)}
  },
  pose(p){
   if(session)throw Error('영상 출력 중입니다.')
   const on=p.mode==='walk'
   if(!tracked){stopMoving();stopInertia()}
   if(!!foot!==on)walking(on)
   motion=null
   const refresh=!moved
   moved=true;tracked=p
   camera.position.fromArray(p.eye);camera.quaternion.fromArray(p.q)
   camera.up.set(0,1,0)
   if(on){
    if(!foot)throw Error('보행 시작점을 찾을 수 없습니다.')
    Object.assign(foot,{x:p.eye[0],h:p.eye[1]-(p.height??1.65),z:p.eye[2]})
   }
   if(p.hour!=null){
    if(timeline)pause()
    pausedAt=0;selectedHour=p.hour
    if(Math.abs(p.hour-settings.time)>1e-8)setHour(p.hour)
   }
   if(p.traffic)traffic.cue(p.traffic)
   clipOrigin={eye:camera.position.clone(),near:p.near,rig:p.near>4.3}
   projectShot(camera,p);retarget()
   if(refresh)notify()
   requestDraw()
  }
 }
 const walkPresets=walkingShots(rigs,AVENUE,!!groups.People?.getObjectByName('Dotsaeng Plaza'))
 const startShot=walkPresets.find(s=>s.id==='start')
 let beforeNight=null
 function leaveNight(){
  const hour=beforeNight
  beforeNight=null
  if(hour!=null&&!timeline&&settings.time===20.55)setTime(hour)
 }
 function walking(on){
  if(session||!!foot===on)return;
  releaseShot()
  stopMoving();
  if(on){
   terrain??=buildWalkMap(groups);
   // Start on the red cycle lane just past the lamp, keeping the Sweet Spot target.
   const sweet=startShot;
   foot=terrain.spawn({x:sweet.at[0],y:0,z:sweet.at[1]});
   if(!foot)return;
   const dir=V(...sweet.target);
   backup={eye:camera.position.clone(),q:camera.quaternion.clone(),up:camera.up.clone(),target:controls.target.clone(),
    fov:camera.fov,moved:moved||!!motion,clipOrigin,hidden:['Ground','Stream'].filter(id=>groups[id]&&!settings.visible[id])};
   stopInertia();motion=null;moved=true;clipOrigin=null;controls.enabled=false;
   camera.up.set(0,1,0);camera.fov=sweet.fov;camera.updateProjectionMatrix();
   camera.position.set(foot.x,foot.h+1.65,foot.z);
   dir.sub(camera.position).normalize();
   camera.rotation.set(Math.asin(clamp(dir.y,-.65,.65)),Math.atan2(-dir.x,-dir.z),0,'YXZ');retarget();
   if(backup.hidden.length)show(backup.hidden,true);
   settings.walkPreset='start'
   canvas.focus()
  }else{
   leaveNight()
   settings.walkPreset=null
   if(document.pointerLockElement===canvas)document.exitPointerLock();
   foot=null;controls.enabled=true;
   camera.up.copy(backup.up);camera.position.copy(backup.eye);camera.quaternion.copy(backup.q);
   controls.target.copy(backup.target);camera.fov=backup.fov;camera.updateProjectionMatrix();
   moved=backup.moved;clipOrigin=backup.clipOrigin;
   if(backup.hidden.length)show(backup.hidden,false)
  }
  settings.walking=!!foot;requestDraw();notify()
 }
 function walkTo(id){
  if(!foot||session)return;
  const shot=walkPresets.find(s=>s.id===(id==='popup'?'plaza':id))
  const points={
   gallery:[-85,-51,-22,30,-44],hotel:[-39,72,-98,40,110],
   creek:[108,29.9,128,-1,31,-2],
   ramp:[15.8,39.58,66,-2,42.5],stairs:[72.54,26.62,86,-3,27.43]
  };
  if(!shot&&!Object.hasOwn(points,id))return;
  const [x,z,tx,ty,tz,y=2]=shot?[...shot.at,...shot.target]:points[id]
  const next=shot?{x,z,h:terrain.sample(x,z,0)}:terrain.spawn({x,y,z})
  if(next?.h==null)return false
  releaseShot();stopMoving();foot=next;clipOrigin=null
  settings.walkPreset=shot?.id||id
  if(shot?.hour!=null){
   if(beforeNight==null)beforeNight=settings.time
   setTime(shot.hour)
  }else leaveNight()
  camera.position.set(foot.x,foot.h+1.65,foot.z);
  camera.fov=shot?.fov??64
  camera.lookAt(tx,ty,tz)
  // Back Night uses the photo rig's eye-level foreground cut at the station.
  if(id==='backNight')clipOrigin={eye:camera.position.clone(),near:11.85,rig:true,walkDirection:camera.getWorldDirection(V())}
  camera.near=clipOrigin?.near??.091
  camera.updateProjectionMatrix();retarget();canvas.focus();requestDraw();notify()
  return true
 }
 function stick(x,y){
  if(!foot||session)return;
  const now=performance.now();
  walk(now);lastMove=now;stickX=x;stickY=y;requestDraw()
 }
 canvas.addEventListener('pointerdown',e=>{
  if(!foot||session||drag)return;
  canvas.focus();canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 },{signal});
 canvas.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null},{signal});
 document.addEventListener('pointerlockchange',()=>{
  const was=locked;locked=document.pointerLockElement===canvas;
  if(locked&&(!foot||session))document.exitPointerLock();
  if(was&&!locked)stopMoving()
 },{signal});
 canvas.addEventListener('pointermove',e=>{
  if(!foot||session||(!locked&&drag?.id!==e.pointerId))return;
  const dx=locked?e.movementX:e.clientX-drag.x,dy=locked?e.movementY:e.clientY-drag.y;
  if(drag){drag.x=e.clientX;drag.y=e.clientY}
  const k=settings.rotationSpeed*(e.pointerType==='touch'?.005:.003);
  releaseShot()
  camera.rotation.y-=dx*k;camera.rotation.x=clamp(camera.rotation.x-dy*k,-1.48,1.48);
  retarget();requestDraw()
 },{signal});
 function stopMoving(){
  drag=null;stickX=stickY=0;
  held.clear();fast=false
 }
 function walk(now){
  if(session||(!held.size&&!stickX&&!stickY))return;
  const dt=clamp((now-lastMove)/1000,0,.25);
  lastMove=now;
  const forward=Number(held.has('KeyW'))-Number(held.has('KeyS'))+stickY;
  const right=Number(held.has('KeyD'))-Number(held.has('KeyA'))+stickX;
  const up=Number(held.has('KeyE'))-Number(held.has('KeyQ'));
  if(!dt||(!forward&&!right&&!up))return;
  releaseShot()
  const dir=camera.getWorldDirection(V());
  if(foot){
   dir.y=0;dir.normalize();
   const delta=V(dir.x*forward-dir.z*right,0,dir.z*forward+dir.x*right).clampLength(0,1).multiplyScalar(dt*(fast?9.6:4.8));
   const eyeHeight=camera.position.y-foot.h
   terrain.advance(foot,delta.x,delta.z);
   camera.position.set(foot.x,foot.h+eyeHeight,foot.z);retarget();dirty=true;return
  }
  const lateral=V(-dir.z,0,dir.x);
  if(lateral.lengthSq()<1e-16)lateral.set(1,0,0);
  const offset=dir.multiplyScalar(forward).addScaledVector(lateral.normalize(),right);
  offset.y+=up;
  // Limit diagonal speed without amplifying nearly opposite sightline and Y inputs.
  if(offset.lengthSq()<1e-12)return;
  offset.clampLength(0,1).multiplyScalar((fast?18:6)*dt);
  camera.position.add(offset);controls.target.add(offset);
  dirty=true
 }
 function moveKey(event){
  const {code,type,target}=event;
  if(session)return false;
  if(director?.layoutActive()&&/^Key[WASDQEL]$/.test(code))return false
  if(foot&&code==='Escape'&&type==='keydown'){walking(false);return true}
  if(foot&&(code==='KeyQ'||code==='KeyE'))return true;
  if(ended||!online||document.hidden||event.metaKey||event.altKey||event.ctrlKey||
    target?.isContentEditable||target?.closest?.('input,select,textarea,[role="textbox"]')){
   stopMoving();return false
  }
  const now=performance.now();
  if(foot&&code==='KeyL'&&type==='keydown'&&!event.repeat){
   try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
   return true
  }
  if(code==='ShiftLeft'||code==='ShiftRight'){
   walk(now);fast=event.shiftKey;return false
  }
  if(!/^Key[WASDQE]$/.test(code))return false;
  if(type==='keyup'){
   if(!held.has(code))return false;
   walk(held.size===1?Math.max(now,startMove+1000/60):now);
   held.delete(code);requestDraw();return true
  }
  if(type!=='keydown'||event.defaultPrevented)return false;
  if(event.repeat||held.has(code))return held.has(code);
  if(director?.info().playing)director.pause()
  if(!held.size){
   if(!foot){stopInertia();manual()}
   lastMove=startMove=now
  }else walk(now);
  fast=event.shiftKey;
  held.add(code);requestDraw();return true
 }
 function draw(now){
  frame=0;
  if(ended||document.hidden||session)return;
  if(timeline){
   const {from,to}=timeline
   const dt=Math.max(0,now-timeline.start)/1000;
   let t=timeline.offset+dt/settings.seconds;
   if(settings.repeat){t%=2;timeline.phase=t;if(t>1)t=2-t}
   else if(t>=1){t=1;timeline=null;settings.running=false;pausedAt=0}
   else timeline.phase=t;
   setHour(clockAt(from+(to-from)*t));dirty=true;
   if(!timeline)notify()
  }
  if(motion){
   const t=saturate((now-motion.at)/motion.duration),q=t*t*(3-2*t);
   const {begin,end,lift}=motion;
   const eye=begin.eye.clone().lerp(end.eye,q);
   eye.y+=Math.sin(Math.PI*q)*lift;
   // Interpolate angles separately so the flight arc does not point
   // the lens straight down when the pivot is nearby.
   const from=new T.Spherical().setFromVector3(begin.target.clone().sub(begin.eye));
   const to=new T.Spherical().setFromVector3(end.target.clone().sub(end.eye));
   const delta=to.theta-from.theta;
   const target=V().setFromSphericalCoords(T.MathUtils.lerp(from.radius,to.radius,q),
    T.MathUtils.lerp(from.phi,to.phi,q),from.theta+Math.atan2(Math.sin(delta),Math.cos(delta))*q).add(eye);
   setPose({eye,target,near:t>=1?end.near:null,fov:T.MathUtils.lerp(begin.fov,end.fov,q)});
   if(t>=1){motion=null;notify()}
   dirty=true
  }
  walk(performance.now());
  if(traffic.tick(now))dirty=true
  if(traffic.live&&!frame)frame=requestAnimationFrame(draw)
  options.traffic?.(traffic.state())
  const changed=tracked||foot||activeRig()?false:controls.update();
  const streamVisible=settings.water&&settings.visible.Stream&&
    (current==='creek'||current==='bridge'||(camera.position.x>10&&camera.position.y<36&&Math.abs(camera.position.z-34)<54));
  const performing=onAir.active;
  if(dirty||changed||playing||(performing&&now-lastStill>=32)||(streamVisible&&now-lastStill>=37)){
   if(performing)onAir.live(now);
   if(settings.water)materials.time.value=now*.001;
   render();dirty=false;lastStill=now
  }
  if((held.size||stickX||stickY||timeline||motion||changed||playing||streamVisible||performing)&&!frame)frame=requestAnimationFrame(draw)
 }
 function go(p,duration=910){
  stopMoving();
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
  if(!Object.hasOwn(VIEWS,key))return;
  if(session)return;
  if(director?.layoutActive())director.layout(false)
  releaseShot()
  if(foot)walking(false);
  const site=VIEWS[key].site;
  if(site&&!settings.visible[site]&&groups[site])show(site,true);
  const wasRig=!!activeRig();
  if(key==='supports'){settings.boards=true;settings.panel=false;refreshFacades()}
  else if(current==='supports'){settings.panel=true;refreshFacades()}
  stopInertia();camera.up.set(0,1,0);clipOrigin=null;
  current=key;moved=false;
  if(key==='mockNight')setTime(20.55);
  go(state(key),animate&&!wasRig&&!rigs[key]?882:0);notify()
 }
 function manual(){
  releaseShot()
  motion=null;
  if(!moved){moved=true;notify()}
  requestDraw()
 }
 function orbitDistance(value){
  if(!Number.isFinite(value))return;
  settings.orbitDistance=clamp(value,2,250);
  if(motion)manual();
  stopInertia();retarget();requestDraw()
 }
 function rotationSpeed(value){
  if(!Number.isFinite(value))return;
  settings.rotationSpeed=clamp(value,.1,2);
  controls.rotateSpeed=baseSpeed*settings.rotationSpeed
 }
 function verticalFov(value){
  if(activeRig()||!Number.isFinite(value))return;
  manual();camera.fov=clamp(value,20,90);camera.updateProjectionMatrix()
 }
 function resetCamera(){
  releaseShot()
  rotationSpeed(1);orbitDistance(defaultRadius);
  if(!activeRig()){
   camera.fov=state(current).fov;camera.updateProjectionMatrix()
  }
 }
 function zoom(factor){
  if(foot||session)return;
  manual();stopInertia();
  retarget();
  const shift=controls.target.clone().sub(camera.position).multiplyScalar(1-factor);
  const eye=camera.position.clone().add(shift),target=controls.target.clone().add(shift);
  go({eye,target,fov:camera.fov},275)
 }
 function north(){
  if(foot||session)return;
  stopInertia();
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
   if(ended||session)return;
   materials.capture(!!groups.City?.visible);requestDraw();
  },105)
 }
 function setHour(hour){
  settings.time=clamp(Number(hour),TIME.min,TIME.max);
  const s=lighting.light(settings.time);materials.update(s);hotel.time(settings.time);
  const was=settings.night;
  settings.night=s.night>.53;
  options.sun?.(s,settings);
  if(was!==settings.night)notify()
 }
 function setTime(hour){
  if(!Number.isFinite(Number(hour)))throw Error('Invalid time');
  timeline=null;pausedAt=0;settings.running=false;
  setHour(hour);selectedHour=settings.time;requestDraw();notify()
 }
 function setNight(n){setTime(n?TIME.night:TIME.day)}
 function pause(){
  if(timeline)pausedAt={phase:timeline.phase,from:timeline.from,to:timeline.to};
  timeline=null;settings.running=false;notify()
 }
 function play(seconds=settings.seconds,restart=false){
  settings.seconds=clamp(Number(seconds)||30,1,3600);
  const resume=!restart&&pausedAt
  const start=restart?selectedHour:settings.time
  if(!resume)selectedHour=start
  const finish=start<TIME.night?TIME.night:start<TIME.max?TIME.max:TIME.min
  const from=resume?resume.from:progressAt(start),to=resume?resume.to:progressAt(finish)
  let t=resume?resume.phase:0
  if(!settings.repeat&&t>1)t=2-t;
  pausedAt=0;
  timeline={start:performance.now(),offset:t,phase:t,from,to};
  settings.running=true;setHour(clockAt(from+(to-from)*(t>1?2-t:t)));
  notify();requestDraw()
 }
 function duration(seconds){
  const was=!!timeline;
  if(was)pause();
  settings.seconds=clamp(Number(seconds)||30,1,3600);
  if(was)play();else notify()
 }
 function repeat(on){
  const was=!!timeline;
  if(was)pause();
  settings.repeat=!!on;
  if(was)play();else notify()
 }
 function reflections(on){
  settings.reflections=!!on;materials.reflections(on);notify();requestDraw()
 }
 function eyeLevel(on){settings.eyeLevel=!!on;requestDraw();notify()}
 function lowTrees(on){
  settings.lowTrees=!!on;
  context.trees(on,settings.visible.Planting);
  recapture();notify()
 }
 function monochrome(on,alsoTrees=true){
  settings.contextWhite=!!on;context.monochrome(on);
  if(alsoTrees){settings.lowTrees=!!on;context.trees(on,settings.visible.Planting)}
  recapture();notify()
 }
 function format(key,frame=false){
  mapping.set(key);settings.format=mapping.mode;
  if(frame)view(FORMATS[key].camera,false);
  requestDraw();notify()
 }
 function guide(on){
  mapping.grid(on);settings.guide=!!mapping.test;
  if(on){settings.white=false;settings.panel=true;settings.boards=true;refreshFacades();show('Donga',true)}
  requestDraw();notify()
 }
 function show(keys,on){
  if(foot&&!on&&[keys].flat().some(id=>id==='Ground'||id==='Stream'))walking(false);
  for(const id of (Array.isArray(keys)?keys:[keys])){
   if(!groups[id])continue;
   groups[id].visible=!!on;
   settings.visible[id]=!!on;
   if(id==='Streets')materials.lamps(on)
   if(id==='Traffic')materials.traffic(on)
   if(id==='People')onAir.show(!!on)
   if(id==='Planting')context.trees(settings.lowTrees,!!on)
  }
  lighting.studio(!['Ground','City','Streets','Planting','Stream','Traffic','People'].some(key=>settings.visible[key]));
  recapture();notify()
 }
 function radius(on){
  settings.outline=ring.visible=!!on;
  if(on&&!groups.Ground?.visible)show(['Ground','Stream'],true);
  if(on&&current!=='city'&&current!=='map')view('city');
  requestDraw();notify();
 }
 function water(on){settings.water=!!on;notify();requestDraw()}
 // Turn toward a picked surface without moving the eye.
 const pickable=[];
 for(const id of ['Donga','Ilmin','Lumi','Koreana','Ground','City','Stream','Streets','Traffic','People','Planting']){
  groups[id]?.traverse(o=>{if(o.isMesh&&!o.material.transparent)pickable.push(o)});
 }
 const ray=new T.Raycaster();
 function focus(event){
  if(foot||session)return;
  const b=canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((event.clientX-b.left)/b.width*2-1,1-(event.clientY-b.top)/b.height*2),camera);
  ray.near=camera.near/ray.ray.direction.dot(camera.getWorldDirection(V()));
  const hit=ray.intersectObjects(pickable.filter(obj=>{
    for(let p=obj;p;p=p.parent)if(!p.visible)return false;
    return true;
  }),false)[0];
  if(!hit)return;
  manual();stopInertia();
  go({target:hit.point.clone(),eye:camera.position.clone(),fov:camera.fov},360);
  options.focus?.(hit.distance);
 }
 canvas.addEventListener('dblclick',focus,{signal});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();options.error?.('그래픽 연결이 끊겼습니다. 화면을 다시 불러와 주세요.')},{signal});
 let interacting=false,previousDistance=controls.getDistance();
 controls.addEventListener('start',()=>{releaseShot();interacting=true;previousDistance=controls.getDistance()});
 controls.addEventListener('end',()=>{interacting=false});
 controls.addEventListener('change',()=>{
  if(interacting&&!settingPose){
   if(!moved||motion)manual();
   // Dolly past the short pivot instead of getting stuck there.
   if(Math.abs(controls.getDistance()-previousDistance)>1e-5)retarget();
   previousDistance=controls.getDistance();
  }
  requestDraw()
 });
 window.addEventListener('blur',stopMoving,{signal});
 window.addEventListener('pagehide',stopMoving,{signal});
 document.addEventListener('focusin',e=>{if(e.target!==canvas)stopMoving()},{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopMoving();else traffic.resume()},{signal});
 const observer=new ResizeObserver(()=>{
  if(session)return;
  resize();
  if(!motion&&!moved)setStart();
  requestDraw();
 });
 observer.observe(container);

 function mediaState(){
  playing=Object.values(display).some(entry=>entry?.video&&!entry.video.paused);
  requestDraw()
 }
 function grid(id,img=null){
  const screen=screens[id]
  if(!screen||!COMMERCIAL_SCREENS[id])return
  const prior=patterns.get(id)
  if(prior){
   screen.material.map=prior.source;prior.test.dispose();patterns.delete(id)
  }
  if(img){
   const test=new T.Texture(img);test.colorSpace=T.SRGBColorSpace;test.flipY=false;test.anisotropy=8;test.needsUpdate=true
   patterns.set(id,{test,source:screen.material.map});screen.material.map=test
   settings.white=false;settings.boards=true;settings.shell=false;refreshFacades()
   if(!settings.visible[screen.layer])show(screen.layer,true)
  }
  if(id==='Koreana')hotel.mode(!img&&settings.kMedia,settings.time)
  screen.material.needsUpdate=true
  requestDraw();notify()
 }
 function clearScreen(id){
  if(!screens[id])return;
  if(patterns.has(id))grid(id)
  const old=display[id];
  if(old){
   if(old.video){old.video.pause();old.video.removeAttribute('src');old.video.load()}
   old.texture.dispose();URL.revokeObjectURL(old.url);
   delete display[id];
  }
  const m=screens[id].material;
  if(id==='Donga'){
   mapping.restore();settings.guide=false;settings.format='flat';notify()
  }
  if(id==='Koreana'){settings.kMedia=false;hotel.mode(false,settings.time)}
  m.map=screens[id].original;m.needsUpdate=true;mediaState();notify()
 }
 async function setScreen(id,file,mode='auto',frames=null){
  if(!screens[id])throw Error('전광판이 없습니다.');
  if(mode!=='auto'&&!(id==='Koreana'&&mode==='media')&&!Object.hasOwn(FORMATS,mode))throw Error('Unknown source format');
  if(!file)return clearScreen(id);
  const isMovie=file.type.startsWith('video/')||/\.(webm|mp4|m4v|mov)$/i.test(file.name);
  if(!isMovie&&!/\.(png|jpe?g|webp|avif)$/i.test(file.name))throw Error('JPG, PNG, WebP 또는 브라우저에서 재생할 수 있는 영상을 선택해 주세요.');
  const url=URL.createObjectURL(file),entry={url,file,frames};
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
    movie.onseeked=requestDraw;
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
   if(settings.white||!settings.boards||!settings.panel){settings.white=false;settings.panel=true;settings.boards=true;refreshFacades()}
   const layer=screens[id].layer;
   if(layer&&!settings.visible[layer])show(layer,true);
   if(settings.shell&&COMMERCIAL_SCREENS[id])housing(false);
   const material=screens[id].material;
   material.map=entry.texture;material.needsUpdate=true;
   if(id==='Donga'){
    mapping.content(entry.texture);
    format(mode==='auto'?inferMapping(width,height):mode);
   }
   if(id==='Koreana')kMedia(mode==='media'||(mode==='auto'&&Math.abs(width/height*6254/2304-1)<.007));
   mediaState();
   return {width,height,isMovie,format:id==='Donga'?mapping.mode:id==='Koreana'&&settings.kMedia?'media':'flat'}
  }catch(error){
   entry.video?.pause();entry.texture?.dispose();URL.revokeObjectURL(url);throw error;
  }
 }
 function kMedia(on){
  settings.kMedia=!!on;hotel.mode(!patterns.has('Koreana')&&!!on,settings.time);notify();requestDraw()
 }
 async function toggleMovie(id){
  if(!display[id]?.video)return false;
  const m=display[id].video;
  if(m.paused)await m.play();else m.pause();
  mediaState();return !m.paused
 }
 let exporting=false;
 const mask=document.createElement('div')
 mask.id='renderMask';mask.hidden=true;container.appendChild(mask)
 function crop(free=false){
  const w=container.clientWidth,h=container.clientHeight
  const rig=free?null:activeRig(),gate=rig?gateProjection(rig):{width:w,height:h}
  const height=Math.min(gate.height,gate.width/ratio),width=height*ratio
  return {width,height,x:w/width,y:h/height}
 }
 function guideFrame(){
  mask.hidden=!ratio
  container.classList.toggle('framed',!!ratio)
  if(ratio){
   const {width,height}=crop()
   mask.style.width=width+'px';mask.style.height=height+'px'
  }
 }
 function film(action,{aspect,w,h,images,time=0,animate=false,quality,reference=false,compare=false,command,args}){
  if(action==='director'){
   if(!director)throw Error('카메라 편집기 준비 중')
   return director.command(command,args)
  }
  if(action==='guide'){ratio=aspect;guideFrame();return}
  if(action==='begin'){
   if(session||exporting||motion||document.querySelector('.fileAction:disabled'))throw Error('시점 이동이나 파일 준비가 끝난 뒤 시작하세요.')
   if(renderer.getContext().isContextLost()||Math.max(w,h)>renderer.capabilities.maxTextureSize)throw Error('3D 출력 크기를 줄여 주세요.')
   director?.pause()
   const sequence=animate?director?.exportPlan():null
   if(animate&&!sequence)throw Error('카메라 테이크를 먼저 추가하세요.')
   stopMoving();if(document.pointerLockElement===canvas)document.exitPointerLock();render()
   const eye=camera.clone(),{x,y}=crop(animate)
   eye.projectionMatrix.premultiply(new T.Matrix4().makeScale(x,y,1))
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
   const closeUp=!sequence&&!activeRig()&&groups.Donga?.visible&&eye.position.distanceTo(V(-12,1.8,-3))<18
   const profile=filmQuality(renderer,w,h,quality)
   session={eye,sequence,x,y,quality:profile,hour:settings.time,traffic:traffic.state(),playing:[],maps:new Map(),start:performance.now(),waterTime:materials.time.value,
    resolve:closeUp&&(!profile?.paint||compare)?studioResolve(renderer,w,h):null}
   try{
    controls.enabled=false
    const inputs=[]
    for(const [id,e] of Object.entries(display)){
     if(e.video&&!e.video.paused){e.video.pause();session.playing.push(e.video)}
     if(!(e.video||e.frames)||screens[id].material.map!==e.texture)continue
     inputs.push({id,file:e.file,frames:e.frames})
     session.maps.set(id,e.texture)
    }
    renderer.setPixelRatio(1);renderer.setSize(w,h,false)
    return inputs
   }catch(error){film('end',{});throw error}
  }
  if(action==='end'&&session){
   session.quality?.dispose?.()
   for(const [id,map] of session.maps){
    const m=screens[id].material
    if(m.map!==map)m.map.dispose()
    m.map=map;m.needsUpdate=true
   }
   if(timeline)timeline.start+=performance.now()-session.start
   if(settings.time!==session.hour)setHour(session.hour)
   traffic.sample(session.traffic.seconds,true);traffic.resume()
   for(const v of session.playing)v.play().catch(()=>{})
   lighting.height(camera.position.y)
   session.resolve?.dispose();materials.time.value=session.waterTime;
   // Export does not change the district. Rebuilding reflection probes after
   // a comparison changes which scene state appears in the next export.
   const keepProbes=!!session.quality
   onAir.restore();session=null;controls.enabled=!foot;resize()
   if(keepProbes){lighting.sun.shadow.needsUpdate=true;requestDraw()}
   else recapture()
   return
  }
  if(action==='frame'&&session){
   try{
    for(const [id,img] of images){
     const m=screens[id].material,old=session.maps.get(id)
     if(m.map===old){
      const t=new T.Texture()
      t.repeat.copy(old.repeat);t.offset.copy(old.offset);t.flipY=false;t.colorSpace=T.SRGBColorSpace
      m.map=t;m.needsUpdate=true
     }
     m.map.image=img;m.map.needsUpdate=true
    }
    if(session.sequence){
     const pose=session.sequence(time),eye=session.eye
     if(pose.hour!=null&&pose.hour!==settings.time)setHour(pose.hour)
     traffic.sample(pose.traffic.seconds,true)
     eye.position.fromArray(pose.eye);eye.quaternion.fromArray(pose.q)
     projectShot(eye,pose)
     eye.projectionMatrix.premultiply(new T.Matrix4().makeScale(session.x,session.y,1))
     eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
     lighting.height(eye.position.y)
    }
    if(!session.sequence)traffic.sample(session.traffic.seconds+(session.traffic.running?time*session.traffic.speed:0),true)
    onAir.movie(time);if(settings.water)materials.time.value=time;
    const drawSample=()=>{
     previews.update(session.eye)
     if(session.resolve&&(reference||!session.quality?.paint))session.resolve.paint(scene,session.eye)
     else renderer.render(scene,session.eye)
    }
    if(!reference&&session.quality?.paint)session.quality.paint(session.eye,drawSample)
    else drawSample()
    const gl=renderer.getContext()
    if(gl.isContextLost()||gl.drawingBufferWidth!==w||gl.drawingBufferHeight!==h)throw Error('GPU 출력 실패 · 크기를 줄여 주세요.')
    const surface=new OffscreenCanvas(w,h),ctx=surface.getContext('2d')
    ctx.drawImage(canvas,0,0)
    const size=Math.max(8,Math.min(w/32,Math.round(Math.min(w,h)*.018)))
    ctx.font=size+'px Arial';ctx.textAlign='right';ctx.fillStyle='white';ctx.shadowColor='#031125';ctx.shadowBlur=4
    ctx.fillText('© OpenStreetMap contributors · openstreetmap.org/copyright',w-size,h-size,w-size*2)
    return surface.transferToImageBitmap()
   }finally{for(const [,img] of images)img.close()}
  }
 }
 async function masterPNG(){
  if(exporting)throw Error('전개도를 저장하는 중입니다.');
  exporting=true;
  try{return await bakeMaster(renderer,screens.Donga,mapping)}
  finally{exporting=false;requestDraw()}
 }
 async function png(width=3840){
  const rig=activeRig();
  const aspect=rig?rig.gate[0]/rig.gate[1]:camera.aspect;
  const long=Math.min(width,renderer.capabilities.maxTextureSize);
  const w=aspect>=1?long:Math.round(long*aspect),h=aspect>=1?Math.round(long/aspect):long;
  const saved=renderer.getSize(new T.Vector2()),pixel=renderer.getPixelRatio();
  const oldFov=camera.fov,oldAspect=camera.aspect;
  try{
   nativePrint=!!rig;
   renderer.setPixelRatio(1);renderer.setSize(w,h,false);
   render(true);
   // Read pixels synchronously before WebGL discards its drawing buffer.
   const target=document.createElement('canvas');target.width=w;target.height=h;
   const ctx=target.getContext('2d',{alpha:false});
   ctx.drawImage(canvas,0,0,w,h);
   const size=Math.max(13,Math.round(Math.min(w,h)*.011));
   ctx.font=size+'px Arial, sans-serif';ctx.textAlign='right';ctx.textBaseline='bottom';
   ctx.fillStyle='#fff';ctx.shadowColor='#031125';ctx.shadowBlur=4;
   ctx.fillText('© OpenStreetMap contributors · openstreetmap.org/copyright',w-size,h-size*.866);
   return new Promise((resolve,reject)=>target.toBlob(b=>b?resolve(b):reject(Error('PNG 저장에 실패했습니다.')),'image/png'));
  }finally{
   nativePrint=false;camera.fov=oldFov;camera.aspect=oldAspect;camera.updateProjectionMatrix();
   renderer.setPixelRatio(pixel);renderer.setSize(saved.x,saved.y,false);requestDraw()
  }
 }
 function dispose(){
  director?.pause()
  director?.disposeLayout()
  stopMoving();ended=true;abort.abort();clearTimeout(queued);cancelAnimationFrame(frame);observer.disconnect();
  controls.dispose();for(const id of [...patterns.keys()])grid(id);for(const id of Object.keys(display))clearScreen(id);
  pedestrians.dispose();previews.dispose();context.dispose();mapping.dispose();hotel.dispose();
  for(const [obj,m]of facadeMaterials)obj.material=m;
  for(const m of whites.values())m.dispose();
  freeTextures(ring);for(const root of Object.values(groups))freeTextures(root);
  lighting.dispose();materials.dispose();renderer.dispose();canvas.remove();listeners.clear()
 }
 if(options.simple)monochrome(true);
 if(typeof options.lowTrees==='boolean')lowTrees(options.lowTrees);
 if(options.reflections===false)reflections(false);
 if(Object.hasOwn(FORMATS,options.format))format(options.format);
 else if(options.guide&&rigs[current]?.mode)format(rigs[current].mode);
 if(current==='supports')face(false);
 if(options.guide)guide(true);
 options.sun?.(lighting.clock,settings);
 render();await next();
 online=true;options.progress?.(1,'Ready');notify();requestDraw();
 if(options.autoplay)play();
 return {onAir,walking,walkTo,stick,get terrain(){return terrain},film,renderer,scene,camera,controls,groups,screens,settings,view,moveKey,stopMoving,zoom,north,orbitDistance,rotationSpeed,verticalFov,resetCamera,freeCamera:manual,show,radius,water,white,boards,setNight,setScreen,clearScreen,toggleMovie,png,dispose,requestDraw,
  walkPresets,sourceFor:id=>display[id],traffic,shotControl,setTime,play,pause,repeat,duration,monochrome,lowTrees,reflections,eyeLevel,face,format,guide,masterPNG,context,mapping,kMedia,housing,grid,hasGrid:id=>patterns.has(id),
  get solar(){return lighting.clock},get activeRig(){return activeRig()},get sun(){return lighting.sun},
  onChange(fn){listeners.add(fn);notify();return ()=>listeners.delete(fn)},
  get current(){return current},get moved(){return moved},get count(){return Object.keys(groups).reduce((n,k)=>n+stats[k].drawnTriangles,0)}
 };
}


