import * as THREE from 'three';
import perimeter from './perimeter.json';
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
   vec3 sky=mix(vec3(.63,.832,1.21),vec3(.021,.143,.495),pow(h,.32));
   float high=smoothstep(73.,196.,altitude);
   float az=atan(d.x,d.z);
   float screenLuma=0.;
   if(d.y>0.){
    vec2 p=d.xz*3.2/(.14+d.y)+vec2(11.12,2.);
    float n=clouds(p*vec2(.8,1.35));
    float haze=smoothstep(.544,.84,n)*smoothstep(.021,.24,h);
    sky=mix(sky,vec3(1.87,1.945,2.12),haze*.95);
    sky+=vec3(1.4,1.26,1.08)*(.47*pow(s,18.)+1.6*pow(s,260.)+21.*pow(s,5400.));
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
     sky=mix(sky,vec3(.324,.405,.48)*(.75+chance*.411-panes-.083*f),.795*silhouette);
     screenLuma+=silhouette*panes*step(.71,hash(floor(grid)+floor(t)))*.12;
    }
   }
   sky=mix(sky,vec3(.793,.856,.971)*(.933+.23*d.z),high);
   sky=mix(sky,mix(vec3(.078,.113,.245),vec3(.002,.009,.04),pow(h,.27))+vec3(1.,.653,.256)*screenLuma,night);
   sky=mix(sky,mix(vec3(.88,.951,1.09)*(.928-.19*d.y),vec3(.025,.035,.079),night),studio);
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
 const uniforms={night:{value:0},sunDir:{value:sunDir},altitude:{value:0},studio:{value:0}};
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
 const env=new THREE.WebGLCubeRenderTarget(512,{type:hdr?THREE.HalfFloatType:THREE.UnsignedByteType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
 const capture=new THREE.CubeCamera(.26,760,env);
 function captureSky(world=false,position=[-30,34,9]){
  const previous=uniforms.altitude.value,wasStudio=uniforms.studio.value;
  uniforms.studio.value=0;
  uniforms.altitude.value=0;
  scene.environment=null;
  const hidden=[];
  for(const child of scene.children)if(child.isObject3D&&child.visible&&child!==sky&&!child.isLight&&(!world||!['City','Ground','Planting','Streets','Traffic','Stream'].includes(child.name))){
    hidden.push(child);child.visible=false;
  }
  capture.position.set(...position);
  capture.update(renderer,scene);
  env.texture.needsPMREMUpdate=true;
  scene.environment=env.texture;
  for(const child of hidden)child.visible=true;
  sun.shadow.needsUpdate=true;
  uniforms.altitude.value=previous;uniforms.studio.value=wasStudio;
  scene.environmentIntensity=uniforms.night.value?.24:.56;
 }
 function light(dark){
  uniforms.night.value=dark?1:0;
  sun.color.setHex(dark?0x9ab8f4:0xffecd1);sun.intensity=dark?.56:3.94;
  hemi.intensity=dark?.446:.91;
  hemi.color.setHex(dark?0x7397d3:0xd9ecff);
  hemi.groundColor.setHex(dark?0xaca0a6:0xf7dac8);
  scene.fog.color.setHex(dark?0x304875:0xbacddd);
  renderer.toneMappingExposure=dark?1.13:1.033;
  sun.shadow.needsUpdate=true;
 }
 function height(h){
   uniforms.altitude.value=h;
   scene.fog.density=.00117/(1+Math.max(h-40,0)*.0049);
   skirt.visible=h>85&&!uniforms.studio.value;
   skirt.material.opacity=Math.min(.31,Math.max(0,(h-85)*.003));
 }
 function studio(on){uniforms.studio.value=Number(on);plate.visible=!!on}
 return {sun,hemi,sky,captureSky,light,height,studio,night:uniforms.night,env:env.texture,dispose(){
  env.dispose();sun.shadow.dispose();sm.dispose();
  for(const mesh of [sky,skirt,plate]){mesh.geometry.dispose();mesh.material.dispose()}
 }};
}
