import * as THREE from 'three';
import {streetLighting} from './illumination.js';
// Surface additions for the online viewer. All of the physical geometry,
// vertex occlusion, UVs and a PBR fallback remain inside the GLBs.
const util=`
 varying vec3 geoPosition;
 uniform float late;
 uniform float clockSec;
 uniform samplerCube districtProbe;
 uniform float probeStrength;
 uniform sampler2D streetLux;
 uniform float hasLamps;
 float h21(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise2(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);
 }
 vec3 skyReflection(vec3 d,float blur){
  return textureLod(districtProbe,d,blur).rgb;
 }
`;
const glass=`
 vec3 gNormal=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 toEye=normalize(cameraPosition-geoPosition);
 vec2 plan=geoPosition.xz;
 // Project world position into the horizontal tangent direction on the facade.
 float facade=dot(plan,vec2(gNormal.z,-gNormal.x));
 vec2 windowUV=vec2(facade/1.64,(geoPosition.y-.78)/4.1);
 vec2 cell=floor(windowUV);
 float win=h21(cell),room=h21(floor(windowUV*vec2(.28,1.)));
 vec2 inCell=fract(windowUV);
 float side=pow(abs(dot(toEye,gNormal)),1.15);
 vec3 reflected=reflect(-toEye,gNormal);
 float warp=.014*sin(PI*inCell.x)*cos(PI*inCell.y);
 vec2 way=vec2(gNormal.z,-gNormal.x);
 reflected.xz+=way*((win-.5)*.016+warp*.386);
 reflected.y+=warp+.005*(win-.5);
 reflected+=vec3((geoPosition.x+30.)*.0014,(geoPosition.y-34.)*.007,(geoPosition.z-9.)*.0014);
 vec3 reflection=skyReflection(normalize(reflected),1.18+.812*room);
 float glassTransmission=mix(.096,.179,room)+.235*(1.-side);
 float louver=1.-smoothstep(.115,.184,abs(fract(windowUV.y*29.)-.5));
 float blinds=step(.54,room)*step(inCell.y,room-.16)*(.83+.149*louver);
 float soffit=smoothstep(.80,.84,inCell.y)*(1.-smoothstep(.85,.89,inCell.y));
 vec3 reflectTint=vec3(.705,.861,1.);
 vec3 through=outgoingLight*(.72+.30*win)+(.034*soffit+.029*blinds)*vec3(.802,.914,.954);
 vec3 warm=mix(vec3(.79,.88,1.),vec3(1.,.686,.365),h21(cell*.55));
 float on=step(.54,room)*step(.14,win);
 float lightInRoom=on*(.052+.408*pow(win,2.))*(.36+.44*inCell.y+.17*louver+.47*soffit);
 outgoingLight=through+max(vec3(0.),reflection)*glassTransmission*reflectTint*probeStrength;
 outgoingLight+=warm*late*lightInRoom;
`;
const river=`
 vec2 p=geoPosition.xz;
 vec2 q=vec2(dot(p,vec2(.998319,.05797)),dot(p,vec2(-.05797,.998319)));
 float u=clockSec*.235;
 float tide=noise2(vec2(q.x*2.19-u,q.y*1.13))*.58+noise2(vec2(q.x*.871+u*.68,q.y*1.32))*.42;
 float wave=noise2(vec2((q.x+u*.983)*8.3,q.y*4.)+tide*5.);
 float fresnel=1.-clamp(normalize(cameraPosition-geoPosition).y,0.,1.);
 vec3 n=normalize(vec3((wave-.5)*.388,1.,(tide-.51)*.39));
 vec3 ray=reflect(normalize(geoPosition-cameraPosition),n);
 vec3 ref=skyReflection(ray,1.21);
 float bank=1.-smoothstep(.0,5.2,abs(q.y-30.5));
 vec3 subsurface=mix(vec3(.037,.086,.071),vec3(.018,.158,.176),bank);
 vec3 caustic=vec3(.4,.69,.652)*pow(abs(.49-wave)*1.9,6.);
 vec3 body=outgoingLight*vec3(.23,.439,.437)+subsurface*(.251+tide)*(.858-.76*late);
 outgoingLight=body+caustic*(1.-late*.946)+(.138+.477*pow(fresnel,3.))*ref*probeStrength;
 outgoingLight+=late*(.62+.64*wave)*vec3(.004,.109,.179)*exp(-.093*abs(geoPosition.x-73.));
 outgoingLight+=late*vec3(.095,.067,.028)*smoothstep(.23,.48,wave)*pow(.5+.5*cos(q.x*1.61),7.);
 outgoingLight+=pow(max(0.,dot(ray,normalize(vec3(-.988,1.046,.68)))),68.)*vec3(2.83,2.37,1.94)*(1.-late);
`;
const falling=`
 vec2 sheet=vec2(geoPosition.z*12.,geoPosition.y*1.36+clockSec*1.77);
 float fl=noise2(sheet)+.32*noise2(sheet*3.46);
 outgoingLight*=vec3(.81,.901,.943)*(.614+.78*fl);
 outgoingLight+=vec3(.19,.19,.18)*smoothstep(.67,.892,fl)*(1.-late*.75);
 outgoingLight+=late*vec3(.079,.382,.509)*(.36+fl*.77);
`;
const exterior=`
 float grain=noise2(geoPosition.xz*1.11+geoPosition.y*.32)*.082+noise2(geoPosition.xz*.137)*.087;
 float fine=noise2(geoPosition.xz*28.4+geoPosition.y*.76);
 outgoingLight*=.883+grain+fine*.064;
`;
const groundLight=`
 vec2 p=geoPosition.xz;
 float pool=texture2D(streetLux,p/540.+.5).r*hasLamps;
 float studio=.31*exp(-.0068*dot(p-vec2(-13.,2.),p-vec2(-13.,2.)));
 outgoingLight+=late*(vec3(1.,.647,.312)*pool*.158+studio*vec3(.22,.26,.53));
 outgoingLight+=late*vec3(.066,.151,.165)*smoothstep(.25,.87,-geoPosition.y)*.425;
`;
const museum=`
 float h=geoPosition.y,z=geoPosition.z;
 float rhythm=pow(.5+.5*cos((z+58.79)*1.544),2.3);
 float cornice=exp(-.319*abs(h-21.88));
 float front=smoothstep(15.,27.,-geoPosition.x);
 float lift=.078+.156*cornice+.196*exp(-.311*abs(h-3.27))*(.21+.91*rhythm)+.089*front;
 outgoingLight+=late*diffuseColor.rgb*vec3(1.27,.836,.535)*lift;
`;
const riverWall=`
 float lamp=pow(.5+.5*cos((geoPosition.x-68.05)*1.293),3.)*exp(-.71*abs(geoPosition.y+.94));
 outgoingLight+=late*((.46+lamp)*vec3(.158,.206,.331)+vec3(.05,.21,.196)*smoothstep(.9,3.32,-geoPosition.y))*(.28+diffuseColor.rgb);
`;
const tower=`
 float h=geoPosition.y;
 float halo=.283*exp(-.42*abs(h-94.88))+.125*exp(-.48*abs(h-17.7))+.144*exp(-.31*abs(h-4.04));
 outgoingLight+=late*(halo*vec3(1.,.60,.23)*(.384+diffuseColor.rgb)+diffuseColor.rgb*vec3(.053,.074,.155));
`;
const foliage=`
 outgoingLight*=vec3(.885,.94,.832);
 float lum=smoothstep(.3,1.,dot(normalize((vec4(normal,0.)*viewMatrix).xyz),vec3(-.51,.76,.41)));
 outgoingLight+=diffuseColor.rgb*vec3(.041,.042,.019)*(1.-lum)*(1.-late*.941);
`;
function patch(material,key,block,shared){
 material.customProgramCacheKey=()=>key;
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,shared);
  shader.vertexShader='varying vec3 geoPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 geoP=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     geoP=instanceMatrix*geoP;
    #endif
    geoPosition=(modelMatrix*geoP).xyz;
  `);
  shader.fragmentShader=util+'\n'+shader.fragmentShader.replace('#include <opaque_fragment>',block+'\n#include <opaque_fragment>');
 };
 material.needsUpdate=true;
}
export function finish(renderer,lighting){
 const street=streetLighting();
 const time={value:0},active={value:1};
 const neutral=new THREE.CubeTexture();
 const uniforms={late:lighting.night,clockSec:time,districtProbe:{value:lighting.env},probeStrength:active,streetLux:{value:street.texture},hasLamps:{value:1}};
 const seen=new Set(),emitting=[],media=[];
 const maxAniso=Math.min(renderer.capabilities.getMaxAnisotropy(),12);
 function apply(root){
  root.traverse(o=>{
   if(!o.isMesh)return;
   const m=o.material,s=m.userData;
   o.castShadow=!m.transparent&&m.name!=='water'&&m.name!=='fountain';
   o.receiveShadow=!s.screen;
   if(seen.has(m))return;
   seen.add(m);
   if(m.map){m.map.anisotropy=maxAniso;m.map.needsUpdate=true}
   if(m.transparent){m.depthWrite=false;m.forceSinglePass=true}
   if(s.screen){
    m.polygonOffset=true;m.polygonOffsetFactor=-1.1;m.polygonOffsetUnits=-2;
    m.toneMapped=false;m.fog=false;
    media.push(m);return
   }
   if(!m.isMeshStandardMaterial)return;
   if(s.light&&m.emissive)emitting.push([m,m.emissiveIntensity]);
   if(root.name==='Ground'&&['trafficWhite','trafficYellow','trafficBlue','trafficPink','bicycle','plaza'].includes(m.name)){
    m.polygonOffset=true;m.polygonOffsetFactor=-1;m.polygonOffsetUnits=-2;
   }
   if(s.glass){
    m.envMapIntensity=.93;
    patch(m,'curtain',glass,uniforms);
   }else if(s.water){
    m.roughness=.19;m.metalness=.27;m.color.multiplyScalar(.76);
    patch(m,'ripples',river,uniforms);
   }else if(['rapids','foam','foamMist'].includes(m.name)){
    patch(m,'spray',falling,uniforms);
   }else if(s.leaf){
    patch(m,'canopy',foliage,uniforms);
   }else if(root.name==='Ilmin'){
    patch(m,'gallery',museum,uniforms);
   }else if(root.name==='Donga'){
    patch(m,'sills',tower,uniforms);
   }else if(root.name==='Stream'){
    patch(m,'banks',riverWall,uniforms);
   }else if(['pavement','pitch','plaza','concrete','granite','roof','grass'].includes(m.name)){
    patch(m,'paving',exterior+groundLight,uniforms);
   }
  });
 }
 function update(dark){
  street.lights.visible=dark&&uniforms.hasLamps.value>0;
  for(const [m,base]of emitting)m.emissiveIntensity=base*(dark?(m.name==='letter'?4.42:3.859):1);
  for(const m of media)m.color.setScalar(dark?.797:1);
 }
 function capture(world=true){
  // Never sample a render target while drawing to it.
  uniforms.districtProbe.value=neutral;
  active.value=0;
  lighting.captureSky(world);
  uniforms.districtProbe.value=lighting.env;
  active.value=1;
 }
 function lamps(on){uniforms.hasLamps.value=Number(on);street.lights.visible=on&&lighting.night.value>0}
 return {apply,update,time,capture,lamps,lights:street.lights,dispose(){neutral.dispose();street.dispose();seen.clear()}};
}
