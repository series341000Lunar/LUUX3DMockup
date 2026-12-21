import * as T from 'three'
import {starMaterial as emitter} from '../star-quality.js'
import {STAR_ORIGIN} from '../routes.js'

// Local +Y up. The spiral terminates on (0,0), the surface emitter itself.
// Use arc length for an even density through the tightening inner turns.
export function spiral(){
 const s=new T.CurvePath()
 const p=(x,y)=>new T.Vector2(x,y)
 let cursor=p(2.35,10.36)
 function cubic(x1,y1,x2,y2,x3,y3){
  const end=p(x3,y3)
  s.add(new T.CubicBezierCurve(cursor,p(x1,y1),p(x2,y2),end))
  cursor=end
 }
 cubic(-3.17,10.7,-6.35,5.8,-6.35,.28)
 cubic(-6.35,-3.86,-4.1,-6.56,.14,-6.56)
 cubic(3.6,-6.56,6,-4,6,-.7)
 cubic(6,2.73,3.66,4.48,.61,4.48)
 cubic(-2.2,4.48,-4.06,2.51,-4.06,-.04)
 cubic(-4.06,-1.91,-2.72,-3.72,-.13,-3.72)
 cubic(1.96,-3.72,3.16,-2.17,3.12,-.33)
 cubic(3.07,1.35,1.58,2.43,.01,2.37)
 cubic(-1.54,2.32,-2.12,.78,-1.65,-.28)
 cubic(-1.21,-1.26,.05,-1.16,0,0)
 return s
}

// Keep R2's seeded two strands, warm/cool distribution and arc-length tags.
// A second, unrelated set of points belongs to the stationary background.
const glyphCount=16400,total=37500
function starGeometry(){
 const curve=spiral(),g=new T.BufferGeometry()
 const pos=[],seed=[],dust=[],light=[]
 let rng=135218
 const r=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
 const bell=()=>r()+r()+r()-1.5
 const sample=curve.getSpacedPoints(2400),a=new T.Vector2()
 for(let i=0;i<total;i++){
  const u=r(),n=Math.floor(u*2399),p=sample[n]
  a.subVectors(sample[n+1],p).normalize()
  const bg=i>=glyphCount
  const stripe=r()<.65?-.47:.47
  const f=bg?0:(stripe+bell()*(r()<.83?.158:.78))*(1-.69*u)*Math.min(1,(1-u)*14)
  const x=p.x+f*a.y,y=p.y-f*a.x,z=bell()*.57
  const phase=r(),j=r(),dx=r()-.5,dy=bell(),dz=r()-.5,w=r()
  const tint=r()
  const color=tint>.76?[1,.48,.18]:tint<.39?[.148,.45,1]:[.61,.785,1]
  const grain=r()
  seed.push(u,phase,j,w)
  light.push(...color,bg?1:0)
  if(bg){
   pos.push(dx*108,(u-.5)*66,dz*46-22)
   dust.push(0,0,0)
  }else{
   // The scattered fraction also joins the spin and finishes at the gate.
   const phi=phase*2*Math.PI
   const loose=(j*23.771%1)>.69?(.24+1.65*w)*(1-.45*u):0
   pos.push(x+Math.cos(phi)*loose,y+Math.sin(phi)*loose,z+dy*loose)
   // Broad unequal fans with tapered tips. No shell at a common radius.
   const angle=phi+.116*Math.sin(5*phi+.7)+.056*Math.sin(9*phi-.25)+.28*dz
   const reach=(1.4+13*Math.sqrt(w))*(.56+.44*grain)*
     (1+.18*Math.sin(3*angle+.3)+.12*Math.cos(7*angle-.6))
   dust.push(2.05*reach*Math.cos(angle)+2*dx,1.87*reach*Math.sin(angle),1.6*reach*dy)
  }
 }
 for(const [name,values,k] of [['position',pos,3],['seed',seed,4],['dust',dust,3],['flux',light,4]]){
  g.setAttribute(name,new T.Float32BufferAttribute(values,k))
 }
 return g
}

// R is the original 30 fps edit. Nothing integrates from the preceding frame.
// The endpoints of every stage are shared by all 16,400 foreground points.
const vertex=`
 uniform float frame,pixels,glyphScale,optic,encore,fountainAge;
 attribute vec4 seed,flux;
 attribute vec3 dust;
 varying vec3 tint;
 varying float spike,brilliance;
 mat2 rotate2(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
 }
 #ifdef LED_FLOW
 // Same R5 launch law for the passing dust and the dust that joins the 6.
 // The fastest outer rays continue past the LUUX edge into the Ilmin crop.
 vec3 fountain(float clock,float age,float a,float z){
  float reach=age*(1.32-.32*age);
  if(age>1.)reach=1.+.68*(age-1.);
  reach*=14.+38.*seed.w;
  float phi=a+.134*sin(5.*a+clock*.012)+.07*sin(9.*a)+(.71*seed.z-.36)*age;
  reach*=1.+.23*sin(3.*a)+.16*sin(7.*a+1.);
  return vec3(cos(phi)*reach,sin(phi)*reach*.96,z*age*.86);
 }
 #endif
 void main(){
  float t=(frame-360.)/30.;
  float u=seed.x,phase=seed.y*6.2831853;
  float sizeSeed=fract(seed.y*79.357+seed.z*5.42);
  float gainSeed=fract(seed.z*143.89+seed.w*9.21);
  bool back=flux.w>.5;
  vec3 p=position;
  float energy;
  float spray=0.;
  #ifdef LED_FLOW
  float clock=fountainAge;
  float life=32.+48.*seed.z;
  if(back){
   energy=.21*smoothstep(350.,379.,frame)*(1.-.54*smoothstep(585.,636.,frame));
   if(seed.w<.965){
    // Stagger the handoff to the original static sky under the forming
    // strokes. Both sides of each wrap and handoff have zero intensity.
    float handoff=518.+24.*seed.y;
    if(frame<handoff){
     bool outer=seed.w>=.77;
     float period=outer?1.94:1.;
     float cycle=max(0.,clock/life-seed.x*seed.x*.91)/period;
     float age=fract(cycle)*period;
     float a=phase+floor(cycle)*2.399963;
     p=fountain(clock,age,a,outer?position.z*.24:position.z);
     spray=1.-smoothstep(handoff-17.,handoff,frame);
     float rise=outer?smoothstep(.31,.74,age):smoothstep(.01,.18,age);
     float fade=1.-smoothstep(outer?1.32:.56,period,age);
     energy=spray*(.76+.38*cos(a*4.))*rise*fade;
     if(outer)spray*=1.43;
    }else energy*=smoothstep(handoff,handoff+8.,frame);
   }
  }else{
   float density=.064+.936*smoothstep(-.87,.35,sin(u*65.+.62)+.58*cos(u*123.));
   density*=.37+.63*smoothstep(-.8,.67,cos(u*189.+seed.z*.72));
   // Stagger births around N678, independent of the along-stroke tag.
   // Deflect each ray gradually, keeping its radial motion through the
   // bend. No common hold or change of clock at the former N694 pause.
   float launch=460.+44.*fract(17.37*seed.w+23.13*seed.z);
   float age=max(0.,frame-launch)/life;
   float a=phase+4.799926;
   float z=46.*fract(seed.w*49.17+seed.y*11.45)-45.;
   vec3 jet=fountain(clock,age,a,z);
   float turn=smoothstep(launch+life*.32,550.,frame);
   turn+=turn*(1.-turn)*(.26+.67*seed.y);
   vec3 goal=position*glyphScale;
   goal.x*=mix(1.,clamp(abs(modelViewMatrix[1].y),.88,1.),smoothstep(1.,2.,glyphScale));
   float bend=turn*(1.-turn);
   jet.xy=rotate2(turn*(.64+1.1*seed.z))*jet.xy;
   p=mix(jet,goal,turn);
   p.xy+=bend*vec2(-goal.y,goal.x)*(.46+seed.w);
   spray=1.-turn;
   energy=mix(.58*(.76+.38*cos(a*4.))*smoothstep(.01,.18,age),density,turn);
  }
  #else
  if(back){
   energy=.21*smoothstep(350.,379.,frame)*(1.-.54*smoothstep(585.,636.,frame));
   // The R5 fountain uses independent seeds from the background. These
   // particles have no spiral destination. The next birth is invisible
   // at either end of a lifetime, including when seeking backwards.
   if(encore>.5 && seed.w<.77 && frame<508.){
    float clock=max(0.,frame-350.);
    float life=32.+48.*seed.z;
    float delay=seed.x*seed.x*life*.91;
    float cycle=max(0.,clock-delay)/life;
    float age=fract(cycle);
    float a=phase+floor(cycle)*2.399963;
    float reach=age*(1.32-.32*age)*(14.+38.*seed.w);
    float phi=a+.134*sin(5.*a+clock*.012)+.07*sin(9.*a)+(.71*seed.z-.36)*age;
    reach*=1.+.23*sin(3.*a)+.16*sin(7.*a+1.);
    vec3 jet=vec3(cos(phi)*reach,sin(phi)*reach*.96,position.z*age*.86);
    spray=1.-smoothstep(480.,507.,frame);
    p=jet;
    energy=spray*(.76+.38*cos(a*4.))*
      smoothstep(.01,.18,age)*(1.-smoothstep(.56,1.,age));
    if(frame>480.){
     // Return to the static sky under cover of the new burst.
     if(frame>=499.){p=position;energy=.21*smoothstep(499.,508.,frame);}
     else energy*=1.-smoothstep(489.,499.,frame);
    }
   }
  }else{
   float age=encore>.5?clamp((frame-483.)/16.,0.,1.):clamp((frame-350.)/29.,0.,1.);
   float spread=age*(2.-age);
   // R5 launches at N678. All points rest at N694–703, then
   // converge together by N745, at the exact original cut.
   float form=encore>.5?smoothstep(508.,550.,frame):.21*smoothstep(390.,424.,frame)+.79*smoothstep(390.,550.,frame);
   if(frame<550.){
    vec3 fan=dust*spread;
    fan.xy=rotate2((spread-1.)*(.24+.39*seed.z))*fan.xy;
    // Match the low camera's vertical foreshortening in X as well,
    // leaving room for the outside stroke at the curved LED edge.
    vec3 goal=position*glyphScale;
    goal.x*=mix(1.,clamp(abs(modelViewMatrix[1].y),.88,1.),smoothstep(1.,2.,glyphScale));
    p=mix(fan,goal,form);
    float bend=form*(1.-form);
    p+=bend*vec3(-dust.y*.43+sin(phase)*9.,dust.x*.43+cos(phase)*8.,(seed.z-.5)*22.);
   }
   float spin=-.05235987756*smoothstep(550.,584.,frame);
   // u=0 at the outside tip. Pull it in first, retaining thin branches
   // until the last beat, and arrive simultaneously at local (0,0,0).
   float q=clamp((frame-585.)/51.,0.,1.);
   q=mix(q*q*(1.5-.5*q),1.,smoothstep(628.,636.,frame));
   // Vary the rate along the spiral so its turns don't pile up in a ring.
   float branch=.5+.5*cos(25.132741*u+2.1+.25*seed.z);
   branch*=branch;
   float late=smoothstep(.17,.57,q);
   float coil=q+q*(1.-q)*mix(.65-.97*u,.94-.24*u-1.46*branch,late);
   p.xy=rotate2(spin-coil*(2.86+.84*u+.14*seed.z))*p.xy;
   p*=1.-coil;
   float density=.064+.936*smoothstep(-.87,.35,sin(u*65.+.62)+.58*cos(u*123.));
   density*=.37+.63*smoothstep(-.8,.67,cos(u*189.+seed.z*.72));
   energy=smoothstep(0.,.75,spread)*mix(.84,density,form)*(1.-smoothstep(.08,1.,coil));
   energy*=mix(1.,.22+.78*branch,late);
  }
  #endif
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float light=.54+.28*sin(phase+t*(1.8+seed.z*3.7))+.18*cos(2.6*t+seed.w*35.);
  float rare=pow(sizeSeed,14.),shine=pow(gainSeed,7.5);
  spike=smoothstep(.995,.9995,sizeSeed)*(.57+.43*light)*smoothstep(.29,.84,gainSeed);
  float d=clamp(24.*optic*(back?1.:glyphScale)/max(2.,-mv.z),.27,1.48);
  d=max(d,.46*spray);
  float diameter=pixels*.00424*d*(.31+sizeSeed*.65+rare*4.23);
  // Expand only the diffraction skirt of the large stars. The white
  // nucleus still occupies the same pixel radius as in the R2 shader.
  float glow=spike>0.?1.25:1.;
  gl_PointSize=max(1.,diameter*(1.+5.7*spike)*glow);
  brilliance=energy*(.48+.83*light)*(.081+3.97*shine+.67*rare)*min(1.,diameter*diameter);
  tint=mix(flux.rgb,vec3(.99,.88,.79),.12);
 }
`

// The same diffraction profile is used on the LED and the travelling dust.
export const diffraction=`
 vec3 radiance(vec2 q,vec3 tint,float spike,float brilliance){
  float r=length(q);
  float p=r*(1.+spike*4.7)*(spike>0.?1.25:1.);
  float core=1.92*exp(-p*p*8.);
  float haze=.18*exp(-p*p*2.6);
  float crossLight=exp(-min(q.x,q.y)*48.)*pow(1.-min(1.,r),2.2);
  vec3 c=mix(tint,vec3(1.),.28*core);
  #ifdef LUUX_STAR
   haze=.18*exp(-p*p*2.6/(starTune.w*starTune.w))*starTune.y;
   core*=starTune.x;
   spike*=starTune.z;
  #endif
  return brilliance*(c*(core+haze)+spike*(2.6*crossLight+.29*exp(-r*6.))*tint);
 }
`
const fragment=`
 ${diffraction}
 varying vec3 tint;
 varying float spike,brilliance;
 void main(){
  gl_FragColor=vec4(radiance(abs(gl_PointCoord-.5)*2.,tint,spike,brilliance),1.);
 }
`

const backdrop=`
 uniform sampler2D particles;
 uniform vec2 star;
 uniform float aspect,t;
 uniform float frame,footprint;
 varying vec4 clip;
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
 }
 float cloud(vec2 p){
  float sum=0.,a=.5;
  for(int i=0;i<6;i++){
   sum+=noise(p)*a;
   p=mat2(1.55,-1.32,1.32,1.55)*p+vec2(12.5,6.1);a*=.5;
  }
  return sum;
 }
 void main(){
  vec2 uv=clip.xy/clip.w*.5+.5;
  vec2 p=(uv-star)*vec2(aspect,1.);
  vec2 q=p+vec2(t*.009,.015*sin(t*.47));
  float d=length(p);
  float zone=cloud(q*3.5+4.37);
  float vein=cloud(12.*q+2.8*zone+1.7);
  float strand=1.-smoothstep(.015,.17,abs(zone-.46));
  float gas=pow(vein,3.)*strand;
  float band=exp(-abs(q.y-.11-.29*q.x+.16*zone)*4.3);
  vec3 sky=vec3(.0007,.0017,.0055)+vec3(.002,.006,.015)*band;
  sky+=mix(vec3(.025,.077,.165),vec3(.079,.081,.235),zone)*gas*(.26+.74*band);
  sky+=vec3(.09,.159,.35)*pow(vein,8.)*strand;
  // Before impact the LUUX panel carries only the low-level nebula.
  vec3 light=sky*(.17+.36*smoothstep(348.,372.,frame));
  if(frame>=350.){
   vec3 s=texture2D(particles,uv).rgb;
   vec2 radius=vec2(.0027/aspect,.0027)*footprint;
   vec3 haze=vec3(0.);
   for(int i=0;i<8;i++){
    float a=.78539816*float(i);
    vec2 r=radius*vec2(cos(a),sin(a));
    haze+=texture2D(particles,uv+r).rgb+texture2D(particles,uv+2.4*r).rgb;
   }
   #ifdef LUUX_STAR
    haze*=starTune.y;
   #endif
   light+=s+haze*vec3(.009,.021,.041);
  }
  if(frame>=348.){
   // One impact across the cut, with no expanding circular rim.
   float hit=exp(-pow(abs(frame-349.)*.26,2.));
   float gather=smoothstep(585.,636.,frame);
   float depart=smoothstep(643.,662.,frame);
   float h=(.003+.004*smoothstep(350.,379.,frame)+.013*gather)*footprint;
   h=h*(1.-.57*depart)+.011*hit;
   // Keep the core exposure and size separate from the 1.5x Starglow.
   float core=d/h;
   float r=d/(1.5*h);
   vec2 a=abs(p)/(1.5*h);
   float rays=exp(-min(a.x,a.y)*7.-r*.235);
   float ray=exp(-a.y*18.-r*.068);
   vec3 sun=vec3(1.,.97,.91)*(4.7*exp(-core*core*3.)+1.5*rays+.32*ray);
   sun+=vec3(.235,.55,1.)*(1.3*exp(-r*.95)+.21*exp(-r*.23)+.038*exp(-r*.08));
   #ifdef LUUX_STAR
    sun=vec3(1.,.97,.91)*(4.7*exp(-core*core*3.)*starTune.x+(1.5*rays+.32*ray)*starTune.z);
    float halo=r/starTune.w;
    sun+=vec3(.235,.55,1.)*(1.3*exp(-halo*.95)+.21*exp(-halo*.23)+.038*exp(-halo*.08))*starTune.y;
   #endif
   light+=sun*(1.-.52*depart)+vec3(.48,.72,1.)*(hit*1.92*exp(-d*13.));
  }
  // Compress highlights only. Keep the dark channels between turns.
  vec3 excess=max(light-.63,vec3(0.));
  light=min(light,vec3(.63))+.37*(1.-exp(-excess/.37));
  gl_FragColor=vec4(light,1.);
  #include <colorspace_fragment>
 }
`

// Use the actual LED as the only visible surface. The offscreen additive
// pass may overshoot its edges but never contributes to the surrounding city.
export function makeStars(screen){
 const world=new T.Vector3(...STAR_ORIGIN)
 const cameraRay=new T.Vector3(),res=new T.Vector2()
 const space=new T.Scene()
 space.background=new T.Color(0)
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const uniforms={
  frame:{value:0},t:{value:0},pixels:{value:1},particles:{value:target.texture},
  aspect:{value:1},star:{value:new T.Vector2()},glyphScale:{value:1},
  optic:{value:1},footprint:{value:1},encore:{value:0},fountainAge:{value:0}
 }
 const starMaterial=defines=>emitter(new T.ShaderMaterial({
  defines,
  uniforms,vertexShader:vertex,fragmentShader:fragment,depthWrite:false,depthTest:false,
  blending:T.AdditiveBlending,transparent:true
 }))
 const original=starMaterial({})
 let flow
 const stars=new T.Points(starGeometry(),original)
 stars.rotation.y=-.68;stars.position.copy(world)
 stars.frustumCulled=false
 space.add(stars)
 const display=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2,
  vertexShader:`varying vec4 clip;
   void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
  fragmentShader:backdrop
 })
 emitter(display)
 let shared=null,previous=null
 function releaseIlmin(){
  if(shared?.material===display)shared.material=previous
  shared=previous=null
 }
 function apply(seconds,renderer,camera,fifth=false,ilmin=null,age){
  releaseIlmin()
  if(!Number.isFinite(seconds))return restore()
  const f=630+seconds*30
  const frame=Math.abs(f-Math.round(f))<1e-6?Math.round(f):f
  camera.updateMatrixWorld(true)
  cameraRay.copy(world).applyMatrix4(camera.matrixWorldInverse)
  const depth=-cameraRay.z
  if(depth>.001)cameraRay.applyMatrix4(camera.projectionMatrix)
  else cameraRay.set(3,3,0)
  renderer.getDrawingBufferSize(res)
  // Front Sweet Spot is ~150 m away. Fit the 6 to the visible LED width
  // in that view. The close camera sees the native 16.9 m centreline.
  const scale=frame>=350&&frame<550?1+1.05*T.MathUtils.smoothstep(depth,60,122):1
  const optic=Math.tan(23*Math.PI/180)*camera.projectionMatrix.elements[5]
  uniforms.encore.value=fifth?1:0
  uniforms.fountainAge.value=age??Math.max(0,frame-350)
  uniforms.frame.value=frame
  uniforms.t.value=(frame-360-T.MathUtils.clamp(frame-379,0,11))/30
  uniforms.star.value.set(.5+.5*cameraRay.x,.5+.5*cameraRay.y)
  uniforms.aspect.value=res.x/res.y
  uniforms.pixels.value=res.y
  uniforms.glyphScale.value=scale
  uniforms.optic.value=optic
  uniforms.footprint.value=T.MathUtils.clamp(31*optic*scale/Math.max(1,depth),.34,1)
  if(frame>=350){
   // From N745 onward run the original shader, including during the cut.
   stars.material=ilmin&&frame<550?(flow??=starMaterial({LED_FLOW:1})):original
   target.setSize(res.x,res.y)
   stars.geometry.setDrawRange(frame>=636?glyphCount:0,frame>=636?total-glyphCount:total)
   const previous=renderer.getRenderTarget()
   try{renderer.setRenderTarget(target);renderer.render(space,camera)}
   finally{renderer.setRenderTarget(previous)}
  }
  screen.mesh.material=display
  // The same clip-space lookup and single additive pass span both LED
  // meshes. Never remap or repeat the LUUX image in Ilmin's local UVs.
  if(ilmin && frame>=350){
   shared=ilmin.mesh
   previous=shared.material
   shared.material=display
  }
 }
 function restore(){
  releaseIlmin()
  if(screen.mesh.material===display)screen.mesh.material=screen.material
 }
 return {apply,restore,dispose(){
  restore();display.dispose();original.dispose();flow?.dispose();stars.geometry.dispose();target.dispose()
 }}
}
