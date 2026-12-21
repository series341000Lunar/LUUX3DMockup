import * as T from 'three'
import perimeter from '../../perimeter.json'

// R2 only. Metres in the same XZ frame as the Ground group. Keep the original
// cutout, the stream below grade and the entire foreground lighting rig intact.
const common = `
 uniform float dusk;
 uniform float blue;
 vec3 air(){
   return mix(vec3(.355,.36,.441),vec3(.018,.032,.074)+blue*vec3(.012,.051,.112),dusk);
 }
 vec3 atmosphere(vec3 c,vec3 wp){
   float dist=length(wp.xz-cameraPosition.xz);
   float range=length(wp.xz);
   float haze=.76*smoothstep(179.,780.,range)+.24*smoothstep(118.,829.,dist);
   float aerial=smoothstep(60.,355.,cameraPosition.y)*smoothstep(185.,630.,range);
   return mix(c,air(),max(haze,aerial*.72));
 }
 float hash(vec2 p){
   vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
   v+=dot(v,v.yzx+33.33);
   return fract((v.x+v.y)*v.z);
 }
`
const output = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`

function makeHorizon(uniforms){
 // A soft, angular transition covers the hard y=0 seam in the night sky.
 const mesh=new T.Mesh(new T.SphereGeometry(1,36,22),new T.ShaderMaterial({
  uniforms,side:T.BackSide,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position.z=gl_Position.w;
   }`,
  fragmentShader:common+`
   varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    float a=1.-smoothstep(.003,.092,d.y);
    vec3 c=air()*(1.-.28*smoothstep(.0,.085,d.y));
    gl_FragColor=vec4(c,a);
    `+output+`
   }`
 }))
 mesh.frustumCulled=false
 mesh.renderOrder=-1000
 return mesh
}

function makeBase(){
 const shape=new T.Shape()
 shape.moveTo(-1150,-1150)
 shape.lineTo(1150,-1150)
 shape.lineTo(1150,1150)
 shape.lineTo(-1150,1150)
 shape.closePath()
 shape.holes.push(new T.Path(perimeter.map(([x,z])=>new T.Vector2(x,-z))))
 const g=new T.ShapeGeometry(shape)
 g.rotateX(-Math.PI/2)
 g.translate(0,-.105,0)
 return g
}

function inside(x,z){
 let result=false
 for(let i=0,j=perimeter.length-1;i<perimeter.length;j=i++){
  const [a,b]=perimeter[i],[c,d]=perimeter[j]
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)result=!result
 }
 return result
}

// The frontage along the square is set back. Towers resume behind it.
const avenues=[
 [-126,-217,31,32,29],[-132,-255,42,33,46],[-124,-301,34,41,65],
 [-91,-324,24,31,28],[-87,-359,22,25,38],[-129,-348,43,36,28],
 [-118,-402,26,40,103],[-82,-417,29,31,62],[-90,-461,31,32,83],
 [-10,-251,32,30,23],[-6,-291,38,32,41],[-4,-331,31,25,57],
 [-20,-380,25,40,34],[15,-390,38,39,84],[-9,-453,49,29,110],
 [-94,292,31,34,47],[-108,345,51,39,88],[-87,394,24,41,40],
 [-10,303,32,46,61],[-4,358,42,49,74],[-15,421,33,40,37],
 [-37,-636,46,51,84],[-50,634,47,32,74],
 [278,-18,33,44,43],[319,-21,35,51,61],[359,-6,29,37,34],
 [254,108,34,38,31],[302,124,33,45,57]
]

function blocks(material){
 let seed=384739
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const boxes=[]
 for(let row=-20;row<=20;row++)for(let col=-20;col<=20;col++){
  const x=col*44+random()*7-3.5,z=row*44+random()*7-3.5
  const r=Math.hypot(x,z)
  if(r<155||r>860||random()<.09)continue
  const w=19+random()*19,d=19+random()*19
  // Leave clearance along Sejong-daero, Jong-ro and the stream.
  if(Math.abs(x+55)<24+w*.5||Math.abs(z+80)<16+d*.5||
    (x>0&&Math.abs(z-30-x*.08)<19+d*.5))continue
  if(r<335&&([-1,1].some(i=>[-1,1].some(j=>inside(x+i*w*.5,z+j*d*.5)))||
   perimeter.some(([px,pz])=>Math.abs(px-x)<w*.5+2&&Math.abs(pz-z)<d*.5+2)))continue
  const low=z<0&&Math.abs(x+55)<137&&z>-405
  const h=(low?12:14)+Math.pow(random(),1.7)*(low?26:77)
  const roof=random()<.73?[x,h-.3,z,w*(.37+.4*random()),2+random()*5,d*.57]:null
  if(avenues.some(([a,b,u,v])=>Math.abs(a-x)<(w+u)/2+1&&Math.abs(b-z)<(d+v)/2+1))continue
  boxes.push([x,-.22,z,w,h,d])
  if(roof)boxes.push(roof)
 }
 for(const [x,z,w,d,h] of avenues){
  boxes.push([x,-.22,z,w,h,d],[x,h-.32,z,w*.69,2+random()*5,d*.76],
   [x+w*.08,h+1.6,z,w*.36,4+random()*6,d*.36])
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),material,boxes.length)
 const m=new T.Matrix4()
 boxes.forEach(([x,y,z,w,h,d],i)=>mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y+h/2,z)))
 return mesh
}

// Projected lane centres from G04_PaintedLines. Distances along the road
// are positive away from the diorama, on both sides of the district.
const roadAxis=`
 float axis(float z){
  return z<0.?-53.42-.033*(z+191.4):-56.62+.021*(z-195.);
 }
`

const vertexShader=`
 varying vec3 wp;
 varying vec3 n;
 varying vec3 origin;
 void main(){
   n=normal;
   vec4 v=vec4(position,1.);
   origin=vec3(0.);
   #ifdef USE_INSTANCING
    v=instanceMatrix*v;
    origin=instanceMatrix[3].xyz;
   #endif
   wp=v.xyz;
   gl_Position=projectionMatrix*modelViewMatrix*v;
 }`
const fragmentShader=common+roadAxis+`
 varying vec3 wp;
 varying vec3 n;
 varying vec3 origin;
 vec3 street(){
   vec2 p=wp.xz;
   float x=p.x-axis(p.y);
   float width=p.y<0.?12.79:(x<0.?15.76:20.84);
   float stream=p.y-29.-.08*p.x;
   float road=min(abs(x)-width,abs(p.y+80.)-12.);
   if(p.x>184.)road=min(road,abs(abs(stream)-17.)-5.);
   float edge=1.-smoothstep(-.35,.35,road);
   vec3 pavement=mix(vec3(.279,.267,.267),vec3(.046,.044,.05),dusk);
   vec3 pitch=mix(vec3(.034,.031,.042),vec3(.014,.014,.024),dusk);
   vec3 c=mix(pavement,pitch,edge);
   float fw=clamp(fwidth(x),.08,1.2);
   float stripe=abs(mod(x+1.57,3.14)-1.57);
   float dash=(1.-smoothstep(.01,.09+fw*.7,stripe))*min(1.,.23/fw);
   float paint=max(.21,1.-dusk*.72);
   c+=vec3(.31)*dash*smoothstep(3.6,3.95,mod(p.y,7.1))*paint*(1.-step(-1.,abs(x)-width));
   c+=vec3(.32,.227,.068)*(1.-smoothstep(.12,.24+fw*.5,min(abs(x),abs(road+.42))))*paint;
   vec2 lamp=vec2(abs(x)-width+1.5,mod(abs(p.y)-197.,28.)-14.);
   c+=vec3(.092,.066,.044)*exp(-.029*dot(lamp,lamp));
   c*=1.-.43*smoothstep(4.,31.,road);
   c*=1.-.5*exp(-.028*(road-6.)*(road-6.));
   if(p.y< -170.&&p.x< -74.&&p.x> -119.){
    vec2 q=vec2(p.x+92.-.012*(p.y+193.),abs(p.y));
    vec2 joint=abs(mod(q,vec2(3.,4.))-vec2(1.5,2.));
    float lawn=1.-smoothstep(2.65,3.,abs(abs(q.x)-9.7));
    float beds=lawn*smoothstep(194.,198.,q.y)*(1.-smoothstep(283.,284.,q.y));
    c=mix(pavement*.96*(.89+.11*smoothstep(.0,.21,min(joint.x,joint.y))),
     vec3(.055,.073,.028)*(1.-.81*dusk),beds);
    c*=1.-.5*smoothstep(7.,10.,abs(q.x));
   }
   if(p.x>182.&&abs(stream)<12.)c=mix(vec3(.063,.135,.154),vec3(.005,.022,.041),dusk);
   c+=vec3(.014,.013,.012)*hash(floor(p/1.3))*(1.-.7*dusk);
   return c;
 }
 vec3 facade(){
   float id=hash(floor(origin.xz+.5)+floor(origin.y*3.+.25));
   float tint=.51+id*.57+.24*n.x-.23*n.z;
   vec3 c=mix(vec3(.063,.063,.082),vec3(.004,.007,.017),dusk)*tint;
   c*=mix(vec3(.79,.95,1.16),vec3(1.24,1.,.89),id);
   c*=.65+.43*smoothstep(0.,54.,wp.y);
   if(n.y>.5)return c*1.45;
   vec2 unit=vec2(abs(n.x)>.5?wp.z:wp.x,wp.y)/vec2(1.24+id*.77,3.34+.82*id);
   vec2 cell=floor(unit);
   vec2 size=clamp(fwidth(unit)*.52,vec2(.02),vec2(.48));
   vec2 opening=mix(vec2(.44,.218),vec2(.36,.364),id);
   vec2 panes=1.-smoothstep(opening-size,opening+size,abs(fract(unit)-.5));
   float strip=hash(vec2(cell.y,id*735.));
   float on=hash(vec2(floor(cell.x/2.),cell.y)+id*72.);
   float lit=smoothstep(.78,.91,on+.30*(strip-.5)+.16*(id-.5));
   float coverage=1.-smoothstep(.55,1.75,max(fwidth(unit.x),fwidth(unit.y)));
   vec3 glass=mix(vec3(.043,.051,.078),vec3(.003,.005,.013),dusk)*(.7+.5*strip);
   vec3 light=mix(vec3(.139,.182,.245),vec3(.32,.23,.142),hash(floor(cell/3.)+id));
   c+=mix(.4,panes.x*panes.y,coverage)*(glass+mix(.12,lit,coverage)*light*(.22+.72*strip));
   return c;
 }
 void main(){
   #ifdef FACADE
    vec3 c=facade();
   #else
    vec3 c=street();
   #endif
   gl_FragColor=vec4(atmosphere(c,wp),1.);
   `+output+`
 }`

// Slow traffic advances with the shot clock. Keep the first vehicles on the
// extension and let the distant lanes flow faster as spacing increases.
const motion=roadAxis+`
 uniform float seconds;
 vec3 queuePosition(vec3 center,float heading){
   float z=center.z;
   center.z+=heading*(.041+.004*max(abs(z)-219.,0.))*(seconds-25.);
   center.x+=axis(center.z)-axis(z);
   return center;
 }
`

function roadside(uniforms){
 // Reuse the same small set of geometry buffers for all frames. Animation is
 // evaluated from the film clock, so reverse and direct scrubbing agree.
 const material=new T.ShaderMaterial({uniforms,
  vertexShader:motion+`
   varying vec3 world,localPos,normalDir;
   varying vec3 data;
   void main(){
    data=instanceColor;
    localPos=position;
    normalDir=normal;
    vec3 p=position;
    if(data.x==1.){
     p.xz*=1.-vec2(.18,.33)*step(.49,p.y);
    }
    vec3 v=(instanceMatrix*vec4(p,1.)).xyz;
    if(data.x==1.){
     v+=queuePosition(instanceMatrix[3].xyz,data.y)-instanceMatrix[3].xyz;
    }
    world=v;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
   }`,
  fragmentShader:common+`
   varying vec3 world,localPos,normalDir;
   varying vec3 data;
   void main(){
    vec3 c=vec3(.012,.013,.016);
    if(data.x==1.){
     float id=data.z;
     c=mix(vec3(.012,.016,.027),vec3(.27,.264,.25),id*id);
     if(id<.14)c=vec3(.31,.078,.017);
     if(localPos.y>.07&&normalDir.y<.9)c=vec3(.054,.084,.121);
     c*=mix(.86,1.13,abs(normalDir.y))*(1.-.54*dusk);
     float low=1.-smoothstep(.075,.16,abs(localPos.y+.105));
     float pair=smoothstep(.12,.22,abs(localPos.x));
     float toward=sign(normalDir.z)*data.y;
     vec3 light=toward>0.?vec3(5.,5.6,7.1):vec3(3.7,.066,.012);
     c+=light*low*pair*abs(normalDir.z);
    }else if(data.x==2.){
     c=vec3(2.7,2.01,1.28);
    }else if(data.x==3.){
     c=mix(vec3(.054,.094,.019),vec3(.007,.013,.004),dusk);
     float top=.5+.38*normalDir.y+.16*normalDir.x;
     c*=(.51+.74*data.z)*(.48+top)*(.7+.45*hash(floor(world.xy*2.)+floor(world.z)));
    }
    gl_FragColor=vec4(atmosphere(c,world),1.);
    `+output+`
   }`
 })
 let seed=343
 const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296)
 const cars=[],posts=[],foliage=[]
 function tree(x,z,h){
  posts.push([x,h*.42,z,.39,h*.89,.39,0])
  for(let j=0;j<5;j++)foliage.push([x+rand()*3.8-1.9,h+rand()*3-1.5,z+rand()*4-2,
   3+rand()*2.6,4+rand()*2.3,3.6+rand()*2,3])
 }
 for(const side of [-1,1]){
  const axis=z=>side<0?-53.42-.033*(z+191.4):-56.62+.021*(z-195)
  for(const s of [-1,1]){
   const width=side<0?12.79:s<0?15.76:20.84
   for(let t=211;t<565;t+=28){
    const z=side*t,x=axis(z)+s*(width+.58)
    posts.push([x,4.14,z,.19,8.5,.19,0],[x-s*1.24,8.26,z,2.6,.18,.16,0],
     [x-s*2.36,8.1,z,1.35,.26,.73,2])
   }
   for(let t=209;t<555;t+=9+rand()*3){
    // The southern curb narrows against the original block at Z 203–232.
    const inset=side>0&&s<0&&t<238?1.48:4.62
    const z=side*t,x=axis(z)+s*(width+inset+rand()*.8),h=5.06+rand()*2.6
    tree(x,z,h)
   }
   for(let lane=0;lane<(side<0?4:5);lane++){
    const offset=s*(1.57+lane*3.14)
    for(let t=201+offset*(side<0?.28:.24)+rand()*11;t<553;t+=6.4+rand()*(t<248?6:22)){
     if(rand()<(t<256?.21:.32))continue
     const z=side*t,x=axis(z)+offset+rand()*.22-.11
     cars.push([x,.73,z,1.8+rand()*.21,1.42+rand()*.31,4.3+rand()*.6,1,-s])
    }
   }
  }
 }
 for(let z=-198;z> -287;z-=9){
  tree(-102+.012*(z+193),z,5.9+rand()*2)
  tree(-83+.012*(z+193),z-2,4.8+rand()*2)
 }
 for(let x=210;x<521;x+=10){
  tree(x,3+x*.08,5.5+rand()*3)
  tree(x,55+x*.08,6.5+rand()*2)
 }
 function batch(geometry,items){
  const mesh=new T.InstancedMesh(geometry,material,items.length)
  const m=new T.Matrix4(),color=new T.Color()
  items.forEach(([x,y,z,w,h,d,type,heading=0],i)=>{
   mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z))
   mesh.setColorAt(i,color.setRGB(type,heading,rand()))
  })
  return mesh
 }
 const traffic=batch(new T.BoxGeometry(1,1,1,1,3,1),cars)
 const poles=batch(new T.BoxGeometry(),posts),trees=batch(new T.DodecahedronGeometry(.5),foliage)
 const lights=batch(new T.PlaneGeometry(),[...cars,...posts.filter(p=>p[6]===2)])
 lights.material=new T.ShaderMaterial({uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:motion+`
   varying vec3 glow;
   varying vec2 xy;
   void main(){
    vec3 center=instanceMatrix[3].xyz;
    bool car=instanceColor.x<1.5;
    float approach=sign(cameraPosition.z-center.z);
    if(car){
     center=queuePosition(center,instanceColor.y);
     center.z+=approach*(instanceMatrix[2].z*.5+.19);
    }
    float fade=1.-smoothstep(239.,556.,length(center.xz));
    float gain=car?smoothstep(.42,.95,abs(normalize(cameraPosition-center).z)):.7;
    gain*=.67+.51*instanceColor.z;
    glow=fade*gain*(car?(approach==instanceColor.y?vec3(.61,.72,.91):vec3(.68,.088,.028)):vec3(.65,.45,.21));
    vec4 v=viewMatrix*vec4(center,1.);
    xy=position.xy*2.;
    v.xy+=xy*(car?vec2(3.32,1.93):vec2(2.95));
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec3 glow;
   varying vec2 xy;
   void main(){
    gl_FragColor=vec4(glow,.347*exp(-5.*dot(xy,xy)));
    `+output+`
   }`
 })
 return [traffic,poles,trees,lights]
}

export function makeExtension(people){
 const scene=people.parent
 const sky=scene.getObjectByName('Seoul sky')?.material?.uniforms
 const uniforms={dusk:{value:0},blue:{value:0},seconds:{value:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader})
 const facades=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{FACADE:1}})
 const group=new T.Group()
 group.name='Connect R2 · Seoul perimeter'
 const ground=new T.Mesh(makeBase(),material),city=blocks(facades),horizon=makeHorizon(uniforms)
 group.add(ground,city,horizon,...roadside(uniforms))
 let disposed=false
 function restore(){group.removeFromParent()}
 return {
  apply(frame){
   if(disposed||!(frame>=0&&frame<=1499)){restore();return}
   // Follow the actual time of day, including interpolated solar keys on export.
   uniforms.dusk.value=T.MathUtils.smoothstep(sky?.night?.value??T.MathUtils.smoothstep(frame,1067,1250),.21,1)
   uniforms.blue.value=sky?.blueHour?.value??0
   uniforms.seconds.value=frame/30
   if(!group.parent)scene.add(group)
  },
  restore,
  dispose(){
   if(disposed)return
   disposed=true
   restore()
   for(const mesh of group.children){
    mesh.geometry.dispose()
    if(mesh.isInstancedMesh)mesh.dispose()
   }
   for(const mat of new Set(group.children.map(o=>o.material)))mat.dispose()
  }
 }
}

