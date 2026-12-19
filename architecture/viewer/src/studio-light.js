// Local light terms only, so a sign or a portrait never adds a district-wide
// shadow pass. The same day/night uniforms also drive live sun playback.
export const plazaBounce=`
 vec3 caDelta=geoPosition-vec3(-15.40352,1.635,-12.23307);
 float caRadius=length(caDelta);
 float caLight=exp(-1.27*max(0.,caRadius-1.92));
 outgoingLight+=diffuseColor.rgb*vec3(1.37,.635,.102)*caLight*streetOn*exhibitOn;
`
export const atriumOptic=`
 vec3 Nglass=normalize((vec4(normal,0.)*viewMatrix).xyz);
 vec3 Eglass=normalize(cameraPosition-geoPosition);
 vec3 mirrorDir=reflect(-Eglass,Nglass);
 float edgeGlass=pow(1.-abs(dot(Nglass,Eglass)),3.);
 vec3 envGlass=skyReflection(mirrorDir,1.32);
 outgoingLight=outgoingLight*.28+vec3(.022,.046,.069)+envGlass*(.5+.57*edgeGlass);
 diffuseColor.a=min(.91,diffuseColor.a*(1.28-.41*late)+.49*edgeGlass);
`
export function studioLight(name){
 if(name==='smileGold')return `
  float heightMask=1.-smoothstep(.411,1.334,geoPosition.y);
  vec2 p=geoPosition.xz+vec2(-.4,.8)*geoPosition.y;
  float grain=.735+.275*noise2(p*3.)+.131*noise2(p*13.)+.066*noise2(p*39.);
  vec3 resin=vec3(1.10,.301,.001)+heightMask*heightMask*heightMask*vec3(2.53,1.36,.136);
  outgoingLight=mix(outgoingLight*grain*vec3(.95,.87,.42),resin*grain,streetOn);
 `
 if(name==='smileBlue')return 'outgoingLight=mix(outgoingLight,vec3(.004,.017,.083),streetOn);'
 if(name==='smileEye')return 'outgoingLight=mix(outgoingLight,vec3(.642,.592,.396),streetOn);'
 if(name.startsWith('impact'))return plazaBounce+`
  vec3 rn=normalize((vec4(normal,0.)*viewMatrix).xyz);
  float gouge=.61+.45*noise2(geoPosition.xz*27.+geoPosition.y*6.);
  outgoingLight*=gouge*.56;
  outgoingLight+=vec3(.012,.017,.039)*streetOn;
  outgoingLight+=vec3(.265,.087,.012)*streetOn*max(0.,dot(rn,-normalize(caDelta)))*caLight;
 `
 if(name==='opalCI')return 'outgoingLight+=vec3(.93,.93,.91)*streetOn;'
 if(name.startsWith('broadcast_'))return `
  ${name==='broadcast_City_Man01'?`if(diffuseColor.b>diffuseColor.r*1.32){
   diffuseColor.rgb*=vec3(.416,.42,.329);
   outgoingLight*=vec3(.416,.42,.329);
  }`:''}
  vec3 rn=normalize((vec4(normal,0.)*viewMatrix).xyz);
  vec3 toKey=normalize(vec3(-.4,.72,.57));
  float fillLight=.216+max(0.,dot(rn,toKey))*.422;
  float interior=1.-smoothstep(6.52,7.15,distance(geoPosition.xz,vec2(-7.19,-5.62)));
  outgoingLight+=diffuseColor.rgb*(fillLight*(interior*1.06+(1.-interior)*streetOn*.765));
  outgoingLight+=vec3(.017,.026,.052)*(interior+.37*streetOn)*max(0.,dot(rn,-toKey));
 `
 return `
  vec3 rn=normalize((vec4(normal,0.)*viewMatrix).xyz);
  float weight=.29+.36*max(0.,rn.y)+.11*abs(rn.x);
  outgoingLight+=diffuseColor.rgb*vec3(.81,.9,1.)*weight;
 `
}
