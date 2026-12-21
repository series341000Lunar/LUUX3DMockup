import * as T from 'three'
import {starMaterial} from '../star-quality.js'
import {ease} from '../routes.js'
import {escape} from '../r9/escape.js'
import {makeSignature} from './signature.js'

const V=()=>new T.Vector2()
const hash=(i,s)=>{const n=Math.sin(i*37.21+s*263.7)*14243.2121;return n-Math.floor(n)}
const bell=(x,c,w)=>Math.exp(-(((x-c)/w)**2))

// Work in screen heights, not NDC, so neither the iris nor a round spark
// changes shape in a narrow viewport. The emblem and eyelids remain in 3D.
export function makeIris(texture,carry=false){
 const view=new T.OrthographicCamera(0,1,1,0,.01,10)
 view.position.z=2
 const scene=new T.Scene(),size=V(),origin=V(),middle=V(),eye=V(),end=V(),tmp=new T.Vector3()
 const signature=makeSignature(carry)
 const uniforms={centre:{value:V()},ratio:{value:1},radius:{value:0},soft:{value:0}}
 const mask=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,depthTest:false,toneMapped:false,
  vertexShader:`varying vec2 p;uniform float ratio;
   void main(){p=uv*vec2(ratio,1.);gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 p;uniform vec2 centre;uniform float radius,soft;
   void main(){
    float alpha=radius<=0.?1.:smoothstep(radius-soft,radius+soft,length(p-centre));
    gl_FragColor=vec4(0.,0.,0.,alpha);
   }`
 }))
 mask.frustumCulled=false;mask.renderOrder=20;scene.add(mask)
 const sparks=Array.from({length:228},(_,i)=>{
  const o=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}))
  starMaterial(o.material);o.frustumCulled=false;o.renderOrder=10;scene.add(o)
  return {o,i,u:(i%149)/149,a:hash(i,1)*6.283185,seed:hash(i,3)}
 })
 const p=V(),tip=V()
 function path(f){
  if(carry&&f>=2010)return escape(p,f,eye,view.right)
  const u=ease(f,1983,2006)
  p.lerpVectors(origin,eye,u)
  // Depart along the edge of the lettering, then touch the outside
  // corner of the winking eye. Never cover the pupil on its approach.
  p.x-=.044*Math.sin(u*Math.PI)-.029*u
  p.y+=.024*Math.sin(u*Math.PI)+.012*u
  const v=ease(f,2010,2026)
  p.x+=.026*Math.sin(Math.PI*v)-.022*v
  p.y+=.019*Math.sin(Math.PI*v)+.008*v
  return p
 }
 function draw(renderer,n,camera,face,period){
  const {x:w,y:h}=renderer.getDrawingBufferSize(size),aspect=w/h
  if(n>=2040){
   signature.draw(renderer,n,w,h)
   if(!carry||n>=2076)return
  }
  const closed=n>=2027
  view.right=aspect;view.updateProjectionMatrix()
  uniforms.ratio.value=aspect
  uniforms.soft.value=Math.max(1.05/h,.0011)
  mask.visible=n<2040
  if(!closed||carry){
   const project=(out,world)=>{
    tmp.copy(world).project(camera)
    out.set((tmp.x+1)*.5*aspect,(tmp.y+1)*.5)
   }
   project(origin,period);project(middle,face.middle);project(eye,face.right)
   const pinch=ease(n,2018,2027)
   const reveal=ease(n,1980,2004)
   const aperture=carry?T.MathUtils.clamp(middle.distanceTo(eye)*3.84,.048,.09):T.MathUtils.clamp(middle.distanceTo(eye)*4.2,.09,.109)
   end.copy(middle);end.y-=aperture*.18
   tip.copy(path(carry?Math.min(n,2010):n))
   uniforms.centre.value.set(.5*aspect,.5).lerp(end,ease(n,1980,2001)).lerp(tip,pinch)
   uniforms.radius.value=T.MathUtils.lerp(.5*Math.hypot(1,aspect)+.012,aperture,reveal)*(1-pinch)
  }else uniforms.radius.value=0
  for(const {o,i,u,a,seed} of sparks){
   o.visible=false
   if(closed&&!carry)continue
   if(carry)o.renderOrder=n>=2010?30:10
   if(i>=149){
    const v=(n-2010-1.9*seed)/(8+5*hash(i,4))
    if(v<=0||v>=1)continue
    const d=(.02+.042*seed)*(1-(1-v)**2)
    const angle=(a-3.14)*.74
    p.copy(eye);p.x+=.026+d*Math.cos(angle);p.y+=.012+d*Math.sin(angle)-v*v*.016
    o.scale.setScalar(.003+.011*hash(i,6)**3)
    o.material.opacity=Math.sin(Math.PI*v)**.69
   }else{
    const f=n-u*(carry?10.4-3*ease(n,2011,2027):10.4)
    if(f<=1979)continue
    path(f)
    const r=u*seed*(.007+.004*bell(f,2009,3)+(carry?.01*ease(f,2013,2028):0))
    p.x+=Math.cos(a)*r;p.y+=Math.sin(a)*r
    o.scale.setScalar(i===0?.017+.042*bell(n,1984,3.2)+.048*bell(n,2011.5,1.65)+.025*bell(n,2021,4):.002+.007*seed**2)
    o.material.opacity=(i===0?1:.58*(1-u))*ease(f,1979,1983)
    if(carry){
     const fade=1-ease(n,2069,2076)
     if(i===0)o.scale.setScalar(o.scale.x+.034*ease(n,2013,2025))
     else o.scale.multiplyScalar(1+.47*ease(n,2014,2029))
     o.material.opacity*=fade
    }
   }
   o.visible=true;o.position.set(p.x,p.y,0)
  }
  const auto=renderer.autoClear
  try{renderer.autoClear=false;renderer.render(scene,view)}
  finally{renderer.autoClear=auto}
 }
 return {draw,dispose(){
  signature.dispose();mask.geometry.dispose();mask.material.dispose()
  for(const {o} of sparks)o.material.dispose()
 }}
}
