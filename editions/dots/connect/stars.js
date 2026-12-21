import * as T from 'three'
import {STAR_ORIGIN} from './routes.js'

// Local +Y up. The spiral terminates on (0,0), the surface emitter itself.
// Use arc length for an even density through the tightening inner turns.
function spiral(){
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

// All particles are evaluated on the GPU from the same absolute shot time.
// Position is the destination. The other attributes define an expanding tide,
// an inward drift and a small dispersed fraction that never joins the glyph.
function starGeometry(){
 const count=37500,curve=spiral(),g=new T.BufferGeometry()
 const pos=[],seed=[],dust=[],light=[]
 let rng=135218
 const r=()=>{rng=(Math.imul(1664525,rng)+1013904223)>>>0;return rng/4294967296}
 const bell=()=>r()+r()+r()-1.5
 const sample=curve.getSpacedPoints(2400)
 for(let i=0;i<count;i++){
  const u=r(),n=Math.floor(u*2399),p=sample[n]
  const a=sample[n+1].clone().sub(p).normalize()
  const bg=i>=16400
  const stripe=r()<.65?-.47:.47
  const f=bg?0:(stripe+bell()*(r()<.83?.158:.78))*(1-.69*u)*Math.min(1,(1-u)*14)
  const x=p.x+f*a.y,y=p.y-f*a.x
  pos.push(x,y,bell()*.57)
  seed.push(u,r(),r(),bg?1:0)
  dust.push((r()-.5)*(bg?108:34),bell(),(r()-.5)*(bg?46:18),r())
  const tint=r(),hot=tint>.76
  const color=hot?[1,.48,.18]:tint<.39?[.148,.45,1]:[.61,.785,1]
  light.push(...color,Math.pow(r(),6.7))
 }
 for(const [name,values,k] of [['position',pos,3],['seed',seed,4],['dust',dust,4],['flux',light,4]]){
  g.setAttribute(name,new T.Float32BufferAttribute(values,k))
 }
 return g
}

const vertex=`
 uniform float t, pixels, revised;
 attribute vec4 seed,dust,flux;
 varying vec3 tint;
 varying float spike,brilliance;
 void main(){
  float u=seed.x, phase=seed.y*6.2831853;
  float drift=t*.12+phase;
  float back=seed.w;
  // A shallow blue-white galactic disc flexes upward and curls into the 6.
  float x=dust.x;
  float y=2.24-.031*x*x+sin(.31*x+t*.68)*.49+1.93*dust.y+.7*cos(phase+.5*t);
  vec3 wave=vec3(x+.48*t-1.,y+.85*dust.w,dust.z-6.);
  float start=1.31+u*2.21+seed.z*1.15;
  float to=smoothstep(start,start+1.78,t);
  float turn=(1.-to)*(.99+seed.z*1.45);
  float running=sin(phase+2.4*t)*.035;
  vec3 orbit=position+vec3(running,.038*sin(drift+t*2.),.2*sin(t+phase));
  orbit.xy+=vec2(.07*cos(phase+t),.05*sin(phase+t));
  vec3 p=mix(wave,orbit,to);
  p.y+=to*(1.-to)*sin(phase)*15.;
  p.z+=to*(1.-to)*dust.w*14.;
  float coil=smoothstep(6.57+.7*u+.48*seed.z,8.83+.38*seed.z,t);
  float energy=1.;
  float sizeSeed=fract(seed.y*79.357+seed.z*5.42);
  float gainSeed=fract(seed.z*143.89+dust.w*9.21);
  if(revised>.5){
   // Frame 348 is the first emission. No arc of pre-arranged stars is
   // unmasked by the incoming light. Each mote starts near the impact.
   float birth=t+.4;
   float wait=seed.z*.34+seed.y*.28;
   float spread=1.-exp(-1.38*max(0.,birth-wait));
   float a=phase+spread*.67;
   vec3 cloud=vec3(cos(a),sin(a),dust.y*.65)*(1.4+13.*sqrt(dust.w))*spread;
   float scatter=step(.69,fract(seed.w+seed.z*23.771));
   vec3 extra=vec3(cos(phase),sin(phase),dust.y)*scatter*(.32+2.67*dust.w);
   float join=1.34+2.1*u+1.2*seed.z;
   to=smoothstep(join,join+1.48,birth);
   p=mix(cloud,orbit+extra,to);
   p.xy+=to*(1.-to)*vec2(sin(a),cos(a))*(3.+dust.w*13.);
   turn=(1.-to)*(.92+dust.w);
   coil=smoothstep(7.04+.69*u+.32*seed.z,8.63+.40*seed.y,t);
   float density=.064+.936*smoothstep(-.87,.35,sin(u*65.+.62)+.58*cos(u*123.));
   density*=.37+.63*smoothstep(-.8,.67,cos(u*189.+8.*seed.z*.09));
   energy=smoothstep(wait,wait+.18+.28*gainSeed,birth)*mix(.92,density,to);
   if(back>.5)energy=smoothstep(.19+wait*2.,.52+wait*2.+.51*seed.z,birth);
  }
  float angle=turn*to*1.6-coil*(3.45+seed.z*1.5);
  p.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xy;
  p.xy*=1.-coil;
  p.z*=1.-coil;
  if(back>.5){
    p=vec3(dust.x,46.*(seed.x-.5),dust.z-22.);
    p.xy+=vec2(.83*sin(drift),.47*cos(drift));
  }
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  float glint=sin(phase+t*(1.8+seed.z*3.7));
  float light=.54+.28*glint+.18*cos(2.6*t+dust.w*35.);
  float strength=flux.w;
  spike=smoothstep(.994,.9981,strength)*(.5+.5*light);
  float d=clamp(24./max(2.,-mv.z),.46,1.62);
  float scale=pixels*.00435*d;
  float size=(.66+strength*2.46)*scale;
  size*=1.+spike*6.;
  gl_PointSize=max(1.,size);
  tint=flux.rgb;
  brilliance=(.32+.96*light)*(.26+strength*.95)*min(1.,size*size);
  brilliance*=back>.5?.52:(mix(1.52,1.88,to)*(1.-smoothstep(.54,1.,coil)));
  if(revised>.5){
   float rare=pow(sizeSeed,14.);
   float shine=pow(gainSeed,7.5);
   spike=smoothstep(.995,.9995,sizeSeed)*(.57+.43*light)*smoothstep(.29,.84,gainSeed);
   float diameter=pixels*.00424*d*(.31+sizeSeed*.65+rare*4.23);
   gl_PointSize=max(1.,diameter*(1.+5.7*spike));
   brilliance=energy*(.48+.83*light)*(.081+3.97*shine+.67*rare)*min(1.,diameter*diameter);
   brilliance*=back>.5?.22:1.-smoothstep(.35,1.,coil);
   tint=mix(flux.rgb,vec3(.99,.88,.79),.12);
  }
 }
`

const fragment=`
 varying vec3 tint;
 varying float spike,brilliance;
 void main(){
  vec2 q=abs(gl_PointCoord-.5)*2.;
  float r=length(q);
  float p=r*(1.+spike*4.7);
  float core=1.92*exp(-p*p*8.);
  float haze=.18*exp(-p*p*2.6);
  float crossLight=exp(-min(q.x,q.y)*48.)*pow(1.-min(1.,r),2.2);
  vec3 c=mix(tint,vec3(1.),.28*core);
  gl_FragColor=vec4(brilliance*(c*(core+haze)+spike*(2.6*crossLight+.29*exp(-r*6.))*tint),1.);
 }
`

const backdrop=`
 uniform sampler2D particles;
 uniform vec2 star;
 uniform float aspect,t;
 uniform float pre,revised;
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
  vec3 s=texture2D(particles,uv).rgb;
  vec2 radius=vec2(.0027/aspect,.0027);
  vec3 haze=vec3(0.);
  for(int i=0;i<8;i++){
   float a=.78539816*float(i);
   vec2 r=radius*vec2(cos(a),sin(a));
   haze+=texture2D(particles,uv+r).rgb+texture2D(particles,uv+2.4*r).rgb;
  }
  s+=haze*vec3(.009,.021,.041);
  float gather=smoothstep(6.9,8.97,t);
  float launch=smoothstep(9.25,9.4,t)*(1.-smoothstep(9.97,10.81,t));
  float pulse=exp(-pow(abs(t-9.31)*6.,2.));
  float h=.003+.004*smoothstep(.2,2.5,t)+.013*gather+.01*launch+.024*pulse;
  h*=1.-.61*smoothstep(10.25,12.1,t);
  float r=d/h;
  vec2 a=abs(p)/h;
  float rays=exp(-min(a.x,a.y)*7.)*exp(-r*.235);
  float ray=exp(-a.y*18.-r*.068);
  vec3 sun=vec3(1.,.97,.91)*(4.7*exp(-r*r*3.)+1.5*rays+.32*ray);
  sun+=vec3(.235,.55,1.)*(1.3*exp(-r*.95)+.21*exp(-r*.23)+.038*exp(-r*.08));
  vec3 light=.53*sky+s+sun;
  if(revised>.5&&pre<1.6){
   float ignition=pre+.4;
   float wave=max(0.,ignition)*.79;
   float edge=exp(-abs(d-wave)*63.)*smoothstep(.0,.08,ignition)*(1.-smoothstep(.12,.83,ignition));
   float flare=exp(-pow(abs(ignition-.042)*7.6,2.))*smoothstep(-.03,.012,ignition);
   float fade=smoothstep(-.99,-.41,pre);
   light=sky*(.17+.36*smoothstep(.03,.7,ignition))+s+
      sun*(.22*fade+.78*smoothstep(.02,.62,ignition))+
      vec3(.48,.72,1.)*(flare*2.5*exp(-d*10.)+.25*edge);
  }else if(revised>.5){
   float head=smoothstep(2.6,5.1,t)*(1.-smoothstep(6.85,8.77,t));
   light+=vec3(1.,.85,.69)*head*(.92*exp(-d*136.)+.092*exp(-d*38.));
  }else if(pre<0.){
   float wave=1.42*(pre+1.08);
   float reveal=smoothstep(-.06,.12,wave-d);
   float arrival=exp(-abs(wave-d)*43.)*smoothstep(-1.1,-1.,pre)*(1.-smoothstep(-.65,-.1,pre));
   float wash=exp(-d*3.4)*exp(-pow((pre+1.08)*4.,2.));
   light=mix(sky*.3,light,max(reveal,smoothstep(-.37,0.,pre)));
   light+=vec3(.31,.65,1.)*(arrival+wash*1.25);
  }
  gl_FragColor=vec4(light,1.);
  #include <colorspace_fragment>
 }
`

export function makeStars(screen){
 const world=new T.Vector3(...STAR_ORIGIN)
 const cameraRay=new T.Vector3(),res=new T.Vector2()
 const space=new T.Scene()
 space.background=new T.Color(0)
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
 const uniforms={t:{value:0},pixels:{value:1},particles:{value:target.texture},aspect:{value:1},star:{value:new T.Vector2()}}
 uniforms.pre={value:0}
 uniforms.revised={value:0}
 const stars=new T.Points(starGeometry(),new T.ShaderMaterial({
  uniforms,vertexShader:vertex,fragmentShader:fragment,depthWrite:false,depthTest:false,
  blending:T.AdditiveBlending,transparent:true
 }))
 stars.rotation.y=-.68;stars.position.copy(world)
 stars.frustumCulled=false
 space.add(stars)
 const display=new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1.1,polygonOffsetUnits:-2,
  vertexShader:`varying vec4 clip;
   void main(){clip=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=clip;}`,
  fragmentShader:backdrop
 })
 function apply(seconds,renderer,camera,revision=false){
  camera.updateMatrixWorld(true)
  cameraRay.copy(world).project(camera)
  renderer.getDrawingBufferSize(res)
  target.setSize(res.x,res.y)
  uniforms.pre.value=seconds+9
  uniforms.revised.value=revision?1:0
  uniforms.t.value=Math.max(-1.1,seconds+9)
  uniforms.star.value.set(.5+.5*cameraRay.x,.5+.5*cameraRay.y)
  uniforms.aspect.value=res.x/res.y
  uniforms.pixels.value=res.y
  const previous=renderer.getRenderTarget()
  try{renderer.setRenderTarget(target);renderer.render(space,camera)}
  finally{renderer.setRenderTarget(previous)}
  screen.mesh.material=display
 }
 function restore(){screen.mesh.material=screen.material}
 return {apply,restore,dispose(){
  restore();display.dispose();stars.material.dispose();stars.geometry.dispose();target.dispose()
 }}
}
