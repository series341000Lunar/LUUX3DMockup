import * as T from 'three'
import {ease} from '../routes.js'
import {snap} from '../revision/timing.js'

// T15 still starts at local frame 20 (R6 N1790). The old 4 s cue is N1890.
const launch=86,join=100,land=120

// Wrap a blue region of LUUX's own rotating galaxy around Ilmin's corner.
// The warm reflection stays on the glass as the seed leaves the surface.
export function ilminSky(image){
 return new T.ShaderMaterial({
  uniforms:{image:{value:image},clock:{value:0},angle:{value:0}},
  polygonOffset:true,polygonOffsetFactor:-1.2,polygonOffsetUnits:-3,
  vertexShader:`varying vec2 p;
   void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    p=vec2(w.z+42.6-(w.x+22.43),w.y-32.55);
    gl_Position=projectionMatrix*viewMatrix*w;
   }`,
  fragmentShader:`varying vec2 p;uniform sampler2D image;uniform float clock,angle;
   void main(){
    float c=cos(angle),s=sin(angle);
    vec2 uv=.5+mat2(c,-s,s,c)*(vec2(-.106,-.077)+p*vec2(.015,.017));
    vec3 sky=texture2D(image,uv).rgb;
    float f=clock*30.;
    float glow=smoothstep(76.,86.,f)*(1.-smoothstep(86.,93.,f));
    vec2 r=p*vec2(.52,1.);
    sky+=vec3(1.,.52,.16)*glow*(.38*exp(-dot(r,r)*.14)+.62*exp(-dot(r,r)));
    gl_FragColor=vec4(sky,1.);
    #include <colorspace_fragment>
   }`
 })
}

export function crossing(city,stage,inside,sparks,route){
 // Two identical coordinate systems, one in the depth-tested district and
 // one inside the LED pass. Each sprite belongs to only one pass at a time.
 const air=new T.Group()
 air.name='Ilmin → LUUX'
 air.emitter=sparks[0].o // keep one track across the district / LED handoff
 air.position.copy(stage.position)
 air.quaternion.copy(stage.quaternion)
 air.visible=false
 city.add(air)
 // Step forward along the launch sightline so the wings clear the glass.
 const from=stage.worldToLocal(new T.Vector3(-23.84,32.05,-38.2))
 const entry=.16,span=.25
 const gate=route.getPointAt(entry)
 // Match the derivative of the re-timed last sweep at the join.
 const speed=route.getLength()*(1-entry+span)/(land-join)
 const control=gate.clone().addScaledVector(route.getTangentAt(entry),-speed*(join-launch)/3)
 const arc=new T.CubicBezierCurve3(from,from.clone().add(new T.Vector3(0,1.7,3)),control,gate)
 function point(f,p){
  if(f<join)return arc.getPoint(Math.max(0,(f-launch)/(join-launch)),p)
  const u=Math.min(1,(f-join)/(land-join))
  return route.getPointAt(entry+u*(1-entry+span*(1-u)),p)
 }
 function hide(){air.visible=inside.visible=false}
 function sample(t){
  const f=snap(t*30)
  hide()
  if(f<=76||f>=land+8)return
  const fade=1-ease(f,land+1.05,land+8)
  for(const {o,k,seed,a} of sparks){
   const head=k===0,at=f-13*k
   o.visible=head||at>launch&&at<land
   if(!o.visible)continue
   const parent=at<join?air:inside
   if(o.parent!==parent)parent.add(o)
   parent.visible=true
   point(at,o.position)
   const radius=k*1.49*seed*ease(at,launch,launch+5)
   o.position.x+=Math.cos(a)*radius
   o.position.y+=Math.sin(a)*radius
   if(head){
    const rise=ease(f,76,launch)
    const hit=Math.exp(-(((t-4.01)/.12)**2))
    o.scale.setScalar(T.MathUtils.lerp(1.6+4.1*rise,3.5,ease(f,launch,join))+3.75*hit)
    o.material.opacity=rise*fade
   }else{
    o.scale.setScalar(.26+.57*seed)
    o.material.opacity=(1-k)*.61*fade*ease(at,launch,launch+2)
   }
  }
 }
 return {sample,hide,dispose(){hide();air.removeFromParent()}}
}
