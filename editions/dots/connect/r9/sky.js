import * as T from 'three'
import {exposure} from './program.js'

// The Milky Way is evaluated in the existing sky's world ray space. A
// moving camera changes the view of the band, not the stars' positions.
const stars=`
 uniform float stellarTime;
 vec3 grains(vec2 p,float density,float layer,float chance){
  vec2 grid=p*density+vec2(layer*16.22,layer*11.2);
  vec2 cell=floor(grid),q=fract(grid)-.5;
  float a=hash(cell+43.3),k=hash(cell+21.);
  vec2 offset=vec2(hash(cell),hash(cell-7.32))-.5;
  q-=offset*.65;
  vec3 hue=k<.17?vec3(1.,.63,.31):mix(vec3(.28,.56,1.),vec3(.99,.94,1.),k);
  float rare=pow(a,18.);
  float width=.00031+rare*.00048;
  float s=max(width,.44*length(fwidth(p)));
  float light=step(hash(cell+87.21),chance)*(.32+.68*a)*(.24+1.8*rare);
  light*=.91+.09*sin(stellarTime*.074+6.283*k);
  float d2=dot(q,q)/(density*density*s*s);
  float ray=exp(-min(abs(q.x),abs(q.y))*142./layer)*exp(-length(q)*21.);
  return hue*light*((exp(-1.64*d2)+.083*exp(-.15*d2))*width/s+.28*rare*ray);
 }
 vec3 galaxy(vec3 d){
  vec2 p=vec2(atan(.815*d.x+.58*d.z,.58*d.x-.815*d.z),asin(clamp(d.y,-1.,1.)));
  float horizon=smoothstep(.085,.32,d.y);
  float lane=p.y-.467-.40*p.x+.14*p.x*p.x;
  vec2 q=vec2(p.x,lane);
  float swirls=clouds(q*vec2(6.,11.)+3.78);
  float filaments=clouds(q*vec2(24.,47.)+2.4*swirls);
  float ridge=lane+.105*(swirls-.5)+.05*(filaments-.5);
  float dust=1.-.89*exp(-abs(ridge+.03)*67.)*smoothstep(.15,.6,swirls);
  float mist=exp(-abs(ridge)*9.)*dust;
  float matter=pow(max(.0,.57*swirls+.43*filaments),3.4)*mist;
  vec3 gas=mix(vec3(.049,.21,.57),vec3(.37,.19,.52),smoothstep(.26,.73,swirls))*matter;
  gas+=vec3(.51,.36,.26)*pow(filaments,5.)*exp(-abs(ridge-.02)*25.);
  gas+=vec3(.004,.018,.043)*mist;
  vec3 fine=grains(p,319.,3.,.022+.44*mist);
  vec3 mid=grains(p,95.,2.,.15+.44*mist);
  vec3 bright=grains(p,28.,1.,.25+.40*mist);
  return horizon*(gas+fine*.22+mid*.70+bright*1.82);
 }
`

export function makeSky(people){
 let root=people
 while(root.parent)root=root.parent
 const shell=root.getObjectByName('Seoul sky')
 if(!shell)throw Error('Missing Seoul sky')
 const source=shell.material,material=source.clone()
 const anchor='gl_FragColor=vec4(sky,1.);'
 if(!source.fragmentShader.includes(anchor))throw Error('Missing sky output')
 material.uniforms={...source.uniforms,stellarTime:{value:0}}
 material.fragmentShader=source.fragmentShader
  .replace('void main(){',stars+'\n void main(){')
  .replace(anchor,'sky+=galaxy(d);\n   '+anchor)
 function restore(){if(shell.material===material)shell.material=source}
 return {apply(n){material.uniforms.stellarTime.value=n-1850;shell.material=material},
  restore,dispose(){restore();material.dispose()}}
}

export function makeOpening(){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,2)
 camera.position.z=1
 const geometry=new T.PlaneGeometry(2,2)
 const mat=new T.MeshBasicMaterial({transparent:true,color:0,depthWrite:false,depthTest:false,toneMapped:false})
 scene.add(new T.Mesh(geometry,mat))
 return {draw(renderer,n){
  mat.opacity=1-exposure(n)
  const clear=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,camera)}
  finally{renderer.autoClear=clear}
 },dispose(){geometry.dispose();mat.dispose()}}
}
