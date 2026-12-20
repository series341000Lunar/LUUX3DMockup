import {atriumOptic,studioLight,plazaBounce} from './studio-light.js';
import * as THREE from 'three';
import {streetLighting} from './illumination.js';
import {headlights} from './traffic-lights.js';
// Surface additions for the online viewer. All of the physical geometry,
// vertex occlusion, UVs and a PBR fallback remain inside the GLBs.
const util=`
 varying vec3 geoPosition;
 uniform float late;
 uniform float exhibitOn;
 uniform float clockSec;
 uniform samplerCube districtProbe;
 uniform samplerCube eveningProbe;
 uniform samplerCube nightProbe;
 uniform float sunsetMix;
 uniform float streetOn;
 uniform vec3 solarVector;
 uniform float probeStrength;
 uniform sampler2D streetLux;
 uniform sampler2D vehicleLux;
 uniform float hasVehicles;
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
  if(probeStrength<.5)return vec3(0.);
  vec3 daylight=textureLod(districtProbe,d,blur).rgb;
  vec3 dusk=textureLod(eveningProbe,d,blur).rgb;
  vec3 cityNight=textureLod(nightProbe,d,blur).rgb;
  return mix(mix(daylight,dusk,sunsetMix),cityNight,late);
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
 float on=step(.668,room)*step(.14,win)*smoothstep(.036+.573*win,.41+.545*win,streetOn);
 float lightInRoom=on*(.07+.571*pow(win,2.))*(.40+.36*inCell.y+.15*louver+.66*soffit);
 outgoingLight=through+max(vec3(0.),reflection)*glassTransmission*reflectTint*probeStrength;
 outgoingLight+=mix(vec3(.084,.122,.168),vec3(.021,.034,.061),late)*(1.-probeStrength)*(.58+.74*(1.-side));
 #ifdef VEHICLE_GLASS
  outgoingLight+=streetOn*vec3(.046,.043,.034)*(.73+.18*win);
 #else
  outgoingLight+=warm*lightInRoom;
 #endif
`;
const hotelGlass=glass
 .replace('vec2(facade/1.64,(geoPosition.y-.78)/4.1)','vec2((facade+.232)/1.24483,(geoPosition.y-9.45)/3.389091)')
 .replace('vec2(.28,1.)','vec2(.33333,1.)')
 .replace('warm*lightInRoom','mix(warm,vec3(1.,.637,.326),.64)*lightInRoom*(.37+.61*smoothstep(.14,.3,inCell.y))')
 .replace('vec3(.705,.861,1.)','vec3(.61,.768,.96)')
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
 outgoingLight+=pow(max(0.,dot(ray,solarVector)),68.)*mix(vec3(2.83,2.37,1.94),vec3(2.55,1.31,.53),sunsetMix)*(1.-late)*probeStrength;
 outgoingLight+=mix(vec3(.038,.106,.116),vec3(.003,.031,.056),late)*(1.-probeStrength);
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
 outgoingLight+=streetOn*(vec3(1.,.674,.357)*pool*.191+studio*vec3(.27,.31,.54));
 if(geoPosition.y<.115){
  vec2 uv=p/540.+.5;
  vec3 lux=texture2D(vehicleLux,uv).rgb;
  vec3 toEye=normalize(cameraPosition-geoPosition);
  float shallow=1.-smoothstep(.042,.389,abs(toEye.y));
  vec2 reach=toEye.xz*.00337;
  vec3 glints=texture2D(vehicleLux,uv-reach).rgb*.29+
              texture2D(vehicleLux,uv+reach).rgb*.29+
              texture2D(vehicleLux,uv-reach*2.).rgb*.21+texture2D(vehicleLux,uv+reach*2.).rgb*.21;
  float grain=noise2(p*vec2(8.1,3.9));
  outgoingLight+=streetOn*hasVehicles*(lux*.358+glints*(.328+.489*grain)*shallow);
  outgoingLight+=streetOn*shallow*vec3(.016,.013,.009)*(.37+.65*grain);
 }
 outgoingLight+=late*vec3(.066,.151,.165)*smoothstep(.25,.87,-geoPosition.y)*.425;
`;
// Local floodlight response on the bronze and plinth only. Use the same
// street-light fade as nearby facades without an extra scene light or pass.
const admiral=`
 vec3 yiN=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 yiL=normalize(vec3(-78.,10.6,-160.)-geoPosition);
 vec3 yiR=normalize(vec3(-70.,15.,-168.)-geoPosition);
 float yiKey=max(0.,dot(yiN,yiL));
 float yiRim=max(0.,dot(yiN,yiR));
 float yiPool=1.-smoothstep(3.,6.,length(geoPosition.xz-vec2(-74.69,-165.41)));
 outgoingLight+=diffuseColor.rgb*streetOn*yiPool*(
  vec3(1.,.78,.54)*(.22+yiKey*1.28)+vec3(.52,.68,1.)*(.09+yiRim*.81));
`;
const museum=`
 float h=geoPosition.y,z=geoPosition.z;
 float rhythm=pow(.5+.5*cos((z+58.79)*1.544),2.3);
 float cornice=exp(-.319*abs(h-21.88));
 float front=smoothstep(15.,27.,-geoPosition.x);
 float lift=.078+.156*cornice+.196*exp(-.311*abs(h-3.27))*(.21+.91*rhythm)+.089*front;
 outgoingLight+=streetOn*diffuseColor.rgb*vec3(.426,.381,.506)*lift;
 outgoingLight+=streetOn*diffuseColor.rgb*vec3(.35,.286,.24)*exp(-abs(h-23.15)*.946)*front;
 float spot=pow(.5+.5*cos((geoPosition.x+26.03)*.955),17.)*exp(-.287*abs(h-19.21));
 outgoingLight+=streetOn*(.109+diffuseColor.rgb)*vec3(.61,.527,.357)*spot*(1.-smoothstep(-50.,-46.,z));
`;
const riverWall=`
 float lamp=pow(.5+.5*cos((geoPosition.x-68.05)*1.293),3.)*exp(-.71*abs(geoPosition.y+.94));
 outgoingLight+=late*((.46+lamp)*vec3(.158,.206,.331)+vec3(.05,.21,.196)*smoothstep(.9,3.32,-geoPosition.y))*(.28+diffuseColor.rgb);
`;
const tower=`
 float h=geoPosition.y;
 float halo=.13*exp(-.42*abs(h-94.88))+.125*exp(-.48*abs(h-17.7))+.144*exp(-.31*abs(h-4.04));
 outgoingLight+=streetOn*(halo*vec3(.78,.498,.262)*(.384+diffuseColor.rgb)+diffuseColor.rgb*vec3(.035,.051,.115));
 outgoingLight+=streetOn*vec3(.056,.127,.372)*exp(-.613*abs(h-89.45))*(.45+diffuseColor.rgb);
 outgoingLight+=streetOn*vec3(.933,.271,.021)*exp(-5.166*abs(h-94.64));
`;
const hospitality=`
 // Bronze reveals and up-lit pilasters around the two podiums.
 vec3 P=geoPosition;
 float H=P.y;
 float isHotel=step(0.,P.z);
 float EN=1.-smoothstep(8.68+isHotel,9.45+isHotel,H);
 float sideWindow=mix(smoothstep(-127.,-122.8,P.x),smoothstep(-95.,-91.4,P.x),isHotel);
 float spread=mix(4.135,7.587,isHotel);
 float run=mix(-P.z-116.385,-P.z+168.74,isHotel);
 float cone=pow(.5+.5*cos(6.2831853*(run+.091)/spread),5.);
 float ceiling=exp(-.315*abs(H-3.4));
 float shopWarm=EN*(.081+.365*streetOn)*(.412+.656*ceiling)*(.49+.77*sideWindow);
 float pool=.44+.56*pow(.5+.5*cos(3.31*run),3.);
 shopWarm*=.56+.57*pool;
 float wash=EN*streetOn*sideWindow*(.27+.56*cone);
 float grain=noise2(P.xz*15.71+P.y*10.96)*.041+noise2(P.xz*.44+P.y*.36)*.026;
 outgoingLight*=.964+grain;
 outgoingLight+=vec3(1.,.583,.261)*shopWarm*(diffuseColor.rgb+.032);
 outgoingLight+=vec3(.153,.217,.316)*wash*(.21+diffuseColor.rgb);
 outgoingLight+=streetOn*vec3(.011,.028,.064)*isHotel*exp(-.106*abs(H-24.));
`;
const lobby=`
 float entry=exp(-.062*(geoPosition.y-3.1)*(geoPosition.y-3.1));
 vec3 glow=mix(vec3(1.,.441,.092),vec3(1.,.589,.252),step(0.,geoPosition.z));
 outgoingLight+=glow*(.052+streetOn*.175)*(.46+.53*entry)*(.762+.24*noise2(geoPosition.xz*.975));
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
 const uniforms={exhibitOn:{value:1},late:lighting.night,clockSec:time,districtProbe:{value:lighting.env},eveningProbe:{value:lighting.probes[1]},nightProbe:{value:lighting.probes[2]},sunsetMix:lighting.evening,streetOn:lighting.lamps,solarVector:lighting.sunDir,probeStrength:active,streetLux:{value:street.texture},hasLamps:{value:1}};
 let detailed=true,contextWhite=false;
 let cars=null;
 uniforms.hasVehicles={value:0};
 uniforms.vehicleLux={value:street.texture};
 function vehicleLights(root,scene){
  cars=headlights(root);
  uniforms.vehicleLux.value=cars.lux;uniforms.hasVehicles.value=Number(!!root?.visible);
  scene.add(cars.lights);update(lighting.clock)
 }
 function traffic(on){uniforms.hasVehicles.value=Number(on);update(lighting.clock)}
 function moveLights(){if(cars?.lights.visible)cars.move()}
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
   if(m.name==='studioOptic'||m.name==='canopyOptic'||m.name==='returnOptic'){
    patch(m,'atriumOptic',atriumOptic,uniforms)
   }else if(/^floral|^trellisWhite|^trellisWire/.test(m.name)){
    patch(m,'flowerFinish',`
     vec3 fn=normalize((vec4(normal,0.)*viewMatrix).xyz);
     float lift=max(0.,dot(fn,normalize(vec3(-.35,.45,.80))));
     outgoingLight+=diffuseColor.rgb*(.091+.14*lift+streetOn*(.34+.49*lift)*vec3(1.,.86,.72));
    `,uniforms)
   }else if(/^smile|^impact|^broadcast_|^set[A-Z]|^camera[A-Z]|^opalCI/.test(m.name)){
    patch(m,'district_'+m.name,studioLight(m.name),uniforms)
   }else if(s.glass){
    m.envMapIntensity=.93;
    if(['Kentry','shopGlass','sShop'].includes(m.name)&&['Koreana','Lumi'].includes(root.name))
     patch(m,'hospitalityGlass','#define VEHICLE_GLASS 1\n'+glass+lobby,uniforms)
    else if(root.name==='Koreana')patch(m,'hotelGlass',hotelGlass,uniforms)
    else if(root.name==='Traffic'||root.name==='Streets')patch(m,'mobileGlass','#define VEHICLE_GLASS 1\n'+glass,uniforms);
    else patch(m,'curtain',glass,uniforms);
   }else if(s.water){
    m.roughness=.19;m.metalness=.27;m.color.multiplyScalar(.76);
    patch(m,'ripples',river,uniforms);
   }else if(['rapids','foam','foamMist'].includes(m.name)){
    patch(m,'spray',falling,uniforms);
   }else if(s.leaf){
    patch(m,'canopy',foliage,uniforms);
   }else if(root.name==='Streets'&&(m.name.startsWith('Yi_')||['statueTrim','pedestal','brass','darkStone'].includes(m.name))){
    patch(m,'yiMonument',admiral,uniforms);
   }else if(root.name==='Ilmin'){
    patch(m,'gallery',museum,uniforms);
   }else if(root.name==='Donga'){
    patch(m,'sills',tower+plazaBounce,uniforms);
   }else if(root.name==='Koreana'||root.name==='Lumi'){
    patch(m,'avenueMaterial',hospitality,uniforms)
   }else if(root.name==='Stream'){
    patch(m,'banks',riverWall,uniforms);
   }else if(['pavement','pitch','plaza','concrete','granite','roof','grass','granitePaver','slatePaver','basaltPaver','tactile','bicycle','trafficWhite','trafficYellow','trafficBlue','trafficPink'].includes(m.name)){
    patch(m,'paving',exterior+groundLight+plazaBounce,uniforms);
   }
  });
 }
 function update(clock){
  const s=typeof clock==='object'?clock:lighting.clock;
  street.power.value=s.lamps;
  if(cars){
   const was=cars.lights.visible&&cars.power.value>.001
   cars.power.value=s.lamps;cars.lights.visible=s.lamps>.001&&!!uniforms.hasVehicles.value&&!contextWhite
   if(!was)moveLights()
  }
  street.lights.visible=s.lamps>.001&&uniforms.hasLamps.value>0&&!contextWhite;
  for(const [m,base]of emitting)m.emissiveIntensity=base*(1+s.lamps*(m.name==='letter'?5.2:4.22));
  for(const m of media)m.color.setScalar(1+.147*s.lamps);
 }
 function exhibit(on){uniforms.exhibitOn.value=Number(on)}
 function capture(world=true){
  // Never sample a render target while drawing to it.
  const samplers=[uniforms.districtProbe,uniforms.eveningProbe,uniforms.nightProbe];
  for(const u of samplers)u.value=neutral;
  active.value=0;
  lighting.captureSky(world,undefined,update);
  samplers.forEach((u,i)=>u.value=lighting.probes[i]);
  active.value=Number(detailed);
 }
 function lamps(on){uniforms.hasLamps.value=Number(on);update(lighting.clock)}
 function reflections(on){detailed=!!on;active.value=Number(detailed);lighting.reflections(on)}
 function neutralize(on){contextWhite=!!on;update(lighting.clock)}
 return {apply,update,time,capture,exhibit,lamps,neutralize,reflections,lights:street.lights,vehicleLights,traffic,moveLights,signals:street.syncSignals,dispose(){neutral.dispose();street.dispose();cars?.dispose();seen.clear()}};
}
