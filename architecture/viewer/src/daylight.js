import * as THREE from 'three';
import perimeter from './perimeter.json';
import {daylight,TIME} from './solar.js';
// Sun and analytic sky are independent of camera orbit. No network or HDRI service.
const vertex=`
 varying vec3 ray;
 void main(){
   ray=position;
   gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
   gl_Position.z=gl_Position.w;
 }
`;
const fragment=`
 varying vec3 ray;
 uniform float night;
 uniform float evening;
 uniform float blueHour;
 uniform float sunPower;
 uniform float sunElevation;
 uniform float altitude;
 uniform float studio;
 uniform vec3 sunDir;
 float hash(vec2 p){
   vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
   p3+=dot(p3,p3.yzx+33.33);
   return fract((p3.x+p3.y)*p3.z);
 }
 float value(vec2 p) {
   vec2 i=floor(p), f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float clouds(vec2 p){
   mat2 r=mat2(.83,.56,-.56,.83);
   float res=0.,w=.53;
   for(int i=0;i<6;i++){
    res+=w*value(p);
    p=r*p*2.13+27.35;
    w*=.49;
   }
   return res;
 }
 void main(){
   vec3 d=normalize(ray);
   float h=max(.0,d.y);
   float s=max(.0,dot(d,normalize(sunDir)));
   vec3 sky=mix(vec3(.513,.764,1.23),vec3(.006,.086,.448),pow(h,.278));
   float facing=clamp(dot(normalize(d.xz+vec2(.0001)),normalize(sunDir.xz+vec2(.0001)))*.5+.5,0.,1.);
   float glow=pow(facing,3.)*exp(-h*4.4);
   vec3 twilight=mix(vec3(.387,.385,.448),vec3(.038,.113,.265),pow(h,.474));
   twilight+=glow*vec3(1.8,.433,.074)+vec3(.226,.064,.04)*pow(1.-h,5.);
   sky=mix(sky,twilight,evening);
   float high=max(smoothstep(73.,196.,altitude),smoothstep(24.,87.,altitude)*(1.-smoothstep(-.32,.06,d.y)));
   float az=atan(d.x,d.z);
   float screenLuma=0.;
   if(d.y>0.){
    vec2 p=d.xz*3.2/(.14+d.y)+vec2(11.12,2.);
    float n=clouds(p*vec2(.8,1.35));
    float haze=smoothstep(.558,.843,n)*smoothstep(.021,.24,h);
    vec3 cloudColor=mix(vec3(1.87,1.945,2.12),mix(vec3(.278,.259,.307),vec3(1.72,.603,.252),facing),evening);
    sky=mix(sky,cloudColor,haze*mix(.91,.514,evening));
    sky+=mix(vec3(1.4,1.26,1.08),vec3(2.5,.813,.264),evening)*sunPower*(.37*pow(s,18.)+1.28*pow(s,260.)+18.*pow(s,5400.));
   }else sky=mix(sky,vec3(.73,.809,.861),smoothstep(0.,.365,-d.y));
   if(d.y<.275){
    float farHill=.026+.139*clouds(d.xz*3.74)+.088*pow(max(-d.z,0.),4.)-.0009*altitude;
    float nearHill=.006+.117*clouds(d.zx*6.4)-.00136*altitude;
    sky=mix(sky,vec3(.31,.452,.612),.66*(1.-smoothstep(farHill-.003,farHill,d.y))*(1.-high));
    sky=mix(sky,vec3(.16,.271,.321),.636*(1.-smoothstep(nearHill-.003,nearHill,d.y))*(1.-high));
    // Pure atmospheric backdrop. These faded silhouettes beyond the relief
    // are omitted from the spatial model and from the overhead map.
    for(int i=0;i<3;i++){
     float f=float(i),t=az*(51.-f*8.)+31.*f;
     float chance=hash(vec2(floor(t),f));
     float height=.011+.076*chance*chance+.022*value(d.xz*5.)-.0011*altitude-.019*f;
     vec2 grid=vec2(fract(t)*9.,d.y*222.);
     float roof=step(.21,fract(t))*step(fract(t),.78)*.0048;
     float silhouette=(1.-smoothstep(height+roof-.0018,height+roof,d.y))*(1.-high);
     float panes=step(.33,fract(grid.x))*step(.48,fract(grid.y))*.11;
     silhouette*=smoothstep(-.338,-.071,d.y);
     sky=mix(sky,vec3(.324,.405,.48)*(.75+chance*.411-panes-.083*f),.795*silhouette);
     screenLuma+=silhouette*panes*step(.71,hash(floor(grid)+floor(t)))*.12;
    }
   }
   vec3 marine=mix(vec3(.032,.179,.394),vec3(.002,.044,.172),pow(h,.346))+glow*vec3(.301,.086,.069);
   vec3 navy=mix(vec3(.046,.063,.132),vec3(.0018,.005,.024),pow(h,.208));
   vec3 after=mix(navy,marine,blueHour);
   after+=blueHour*.047*vec3(.224,.72,1.)*pow(max(.0,d.x),3.83)*(1.-h);
   sky=mix(sky,after+vec3(1.,.642,.224)*screenLuma,max(night,1.-smoothstep(-6.8,1.3,sunElevation)));
   sky=mix(sky,mix(vec3(.773,.856,.971),vec3(.046,.062,.103),night)*(.933+.23*d.z),high);
   sky=mix(sky,mix(vec3(.444,.557,.697)*(.928-.19*d.y),vec3(.025,.035,.079),night),studio);
   gl_FragColor=vec4(sky,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`;
export function rig(renderer,scene,size=4096){
 const hemi=new THREE.HemisphereLight(0xd9ecff,0xf7dac8,.91);
 const sun=new THREE.DirectionalLight(0xffecd1,3.94);
 const sunDir=new THREE.Vector3(-.988,1.046,.68).normalize();
 sun.position.copy(sunDir).multiplyScalar(425);
 sun.castShadow=true;
 sun.shadow.mapSize.set(size,size);
 const cam=sun.shadow.camera;
 Object.assign(cam,{left:-217,right:217,bottom:-216,top:216,near:35,far:837});
 cam.updateProjectionMatrix();
 sun.shadow.normalBias=.039;
 sun.shadow.bias=-.000014;
 sun.shadow.radius=1.33;
 sun.shadow.autoUpdate=false;
 sun.shadow.needsUpdate=true;
 scene.add(hemi,sun,sun.target);
 const uniforms={night:{value:0},evening:{value:0},blueHour:{value:0},sunElevation:{value:45},sunPower:{value:1},sunDir:{value:sunDir},altitude:{value:0},studio:{value:0}};
 const lamps={value:0};
 const moonFill=new THREE.DirectionalLight(0x8ba7e2,0);
 moonFill.position.set(-120,248,97);scene.add(moonFill);
 const sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,22),new THREE.ShaderMaterial({
  vertexShader:vertex,fragmentShader:fragment,uniforms,side:THREE.BackSide,depthWrite:false,fog:false,
 }));
 sky.name='Seoul sky';sky.frustumCulled=false;sky.renderOrder=990;
 scene.add(sky);
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(650,650),new THREE.ShadowMaterial({opacity:.259,color:0x283b51,depthWrite:false}));
 plate.rotation.x=-Math.PI*.5;plate.position.y=.12;plate.receiveShadow=true;plate.visible=false;
 scene.add(plate);
 const ctx=document.createElement('canvas').getContext('2d');
 ctx.canvas.width=ctx.canvas.height=1024;
 ctx.beginPath();
 for(const [x,z] of perimeter)ctx.lineTo(512+x*1.6,512+z*1.6);
 ctx.closePath();
 ctx.fillStyle='#172a42';ctx.shadowColor='#162438';ctx.shadowBlur=30;ctx.shadowOffsetY=12;ctx.shadowOffsetX=10;
 ctx.fill();ctx.shadowColor='#10263f';ctx.shadowBlur=8;ctx.shadowOffsetY=2;ctx.shadowOffsetX=2;ctx.fill();
 const sm=new THREE.CanvasTexture(ctx.canvas);
 const skirt=new THREE.Mesh(new THREE.PlaneGeometry(640,640),new THREE.MeshBasicMaterial({map:sm,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
 skirt.position.y=-7.45;skirt.rotation.x=-Math.PI/2;skirt.visible=false;
 scene.add(skirt);
 scene.fog=new THREE.FogExp2(0xbacddd,.00116);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.04;
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const probes=[TIME.day,19.66,TIME.night].map(time=>{
  const map=new THREE.WebGLCubeRenderTarget(384,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  return {time,map,camera:new THREE.CubeCamera(.26,760,map)}
 });
 const env=probes[0].map;
 let current=daylight(TIME.day),detailed=true;
 function captureSky(world=false,position=[-30,34,9],onLight=()=>{}){
  const previous=uniforms.altitude.value,wasStudio=uniforms.studio.value,old=current;
  uniforms.studio.value=0;
  uniforms.altitude.value=0;
  scene.environment=null;
  const hidden=[];
  for(const child of scene.children)if(child.isObject3D&&child.visible&&child!==sky&&!child.isLight&&(!world||!['City','Ground','Planting','Streets','Traffic','Stream'].includes(child.name))){
    hidden.push(child);child.visible=false;
  }
  for(const {time,map,camera}of probes){
   onLight(light(time));
   camera.position.set(...position);
   camera.update(renderer,scene);
   map.texture.needsPMREMUpdate=true;
  }
  scene.environment=detailed?env.texture:null;
  for(const child of hidden)child.visible=true;
  sun.shadow.needsUpdate=true;
  uniforms.altitude.value=previous;uniforms.studio.value=wasStudio;
  onLight(light(old.time));
 }
 const tone=(out,day,dusk,night,s)=>out.setHex(day).lerp(new THREE.Color(dusk),s.evening).lerp(new THREE.Color(night),s.night);
 function reflections(on){
  detailed=!!on;scene.environment=detailed?env.texture:null;
  light(current.time)
 }
 function light(time){
  if(typeof time==='boolean')time=time?TIME.night:TIME.day;
  const s=daylight(time);
  current=s;lamps.value=s.lamps;
  uniforms.night.value=s.night;
  uniforms.evening.value=s.evening;
  uniforms.blueHour.value=s.blue;
  uniforms.sunElevation.value=s.altitude;
  uniforms.sunPower.value=Math.min(1,s.direct*2.5);
  sunDir.fromArray(s.direction);
  sun.position.copy(sunDir).multiplyScalar(425);
  sun.color.setHex(0xfff3e0).lerp(new THREE.Color(0xff9a54),1-s.day);
  sun.intensity=s.direct*4.46;
  moonFill.intensity=s.night*.382+s.evening*.082;
  hemi.intensity=(.885+.148*s.evening)*(1-s.night)+s.night*(.329+.194*s.blue)+(detailed?0:.328*(1-.79*s.night));
  tone(hemi.color,0xd9ecff,0xc2cff6,0x7c9eda,s);
  tone(hemi.groundColor,0xf7dac8,0xf5b198,0xc2a396,s);
  tone(scene.fog.color,0xbacddd,0xd1b5ad,0x243b64,s);
  renderer.toneMappingExposure=1.027+.066*s.evening+.064*s.night;
  scene.environmentIntensity=.55*(1-s.night)*(1-.43*s.evening)+.028*s.night;
  sun.shadow.needsUpdate=true;
  return s;
 }
 function height(h){
   uniforms.altitude.value=h;
   scene.fog.density=.00117/(1+Math.max(h-40,0)*.0049);
   skirt.visible=h>85&&!uniforms.studio.value;
   skirt.material.opacity=Math.min(.31,Math.max(0,(h-85)*.003));
 }
 function studio(on){uniforms.studio.value=Number(on);plate.visible=!!on}
 return {sun,hemi,sky,captureSky,light,height,studio,night:uniforms.night,lamps,reflections,evening:uniforms.evening,sunDir:uniforms.sunDir,env:env.texture,probes:probes.map(p=>p.map.texture),get clock(){return current},dispose(){
  for(const {map}of probes)map.dispose();sun.shadow.dispose();sm.dispose();
  moonFill.removeFromParent();sun.removeFromParent();sun.target.removeFromParent();
  for(const mesh of [sky,skirt,plate]){mesh.geometry.dispose();mesh.material.dispose()}
 }};
}
