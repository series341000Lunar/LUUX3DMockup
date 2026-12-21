import * as T from 'three'
import {starMaterial} from '../star-quality.js'
import blossom from '../blossom.json' with {type:'json'}
import {ease} from '../routes.js'
import {diffraction} from '../r3/stars.js'

const rad=Math.PI/180
// The pivot is the end of the spiral. The small waves grow with distance
// from that pivot. All time is sampled from the pre-extension sky clock.
export function breathe(hub,east,up,normal){
 const local=new T.Vector3(),q=new T.Quaternion()
 let frame,weight
 return {
  begin(f){
   frame=f
   weight=ease(f,1593,1625)*(1-ease(f,1669,1704))
   q.setFromAxisAngle(normal,3.4*rad*ease(f,1620,1670)*weight)
  },
  point(p,i){
   if(weight<=0)return
   local.copy(p).sub(hub)
   const r=Math.min(1,local.length()/5),a=local.dot(east)*.17,b=local.dot(up)*.13
   const time=(frame-1625)/30
   const k=(.47+.38*Math.sin(i*326.81))*weight*r
   local.applyQuaternion(q)
   local.addScaledVector(east,k*(Math.sin(a+time*2.1)+.59*Math.sin(i*1.38+time*2.6)))
   local.addScaledVector(up,k*(Math.cos(b+time*1.87)+.55*Math.cos(i*2.14-time*2.5)))
   local.addScaledVector(normal,k*1.42*Math.sin(i*7+time*1.82))
   p.copy(hub).add(local)
  },
  gain(seed){
   const wave=.5+.5*Math.sin(seed*193+frame*.103)
   return 1+weight*(.48*wave-.49+1.28*Math.pow(seed,7))
  }
 }
}

// The path is only a sampling boundary. There is no visible path plane in
// the sky. The same normalized 3D point set continues inside the last LED.
let sample
function grains(){
 if(sample)return sample
 const surface=document.createElement('canvas')
 surface.width=surface.height=1024
 const c=surface.getContext('2d',{willReadFrequently:true})
 c.scale(1024/360,1024/360);c.translate(-178,-178)
 c.fill(new Path2D(blossom.path))
 const alpha=c.getImageData(0,0,1024,1024).data
 const pos=[],spec=[]
 let seed=72910
 const r=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 while(pos.length<3*10800){
  const x=r(),y=r()
  if(alpha[4*(Math.floor(y*1024)*1024+Math.floor(x*1024))+3]<128)continue
  const d=r()<.064?.038:.0014
  pos.push(x-.5+(r()-.5)*d,.5-y+(r()-.5)*d,(r()-.5)*.014)
  spec.push(r(),r(),r(),r())
 }
 sample={pos,spec}
 return sample
}
export function makeKnot(parent,led=false){
 const {pos,spec}=grains()
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('seeds',new T.Float32BufferAttribute(spec,4))
 const uniforms={phase:{value:0},gain:{value:0},pixels:{value:1080}}
 const material=new T.ShaderMaterial({
  uniforms,transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`
   attribute vec4 seeds;
   uniform float phase,gain,pixels;
   varying vec3 tint;
   varying float spike,brilliance;
   void main(){
    float u=smoothstep(.0,1.,gain);
    float a=seeds.x*6.2831853;
    vec3 pos=position;
    float flow=(1.-smoothstep(1697.,1719.,phase));
    pos.xy+=vec2(cos(a+phase*.043),sin(a+phase*.039))*(.00165+flow*flow*.17*seeds.w);
    vec4 mv=modelViewMatrix*vec4(pos,1.);
    gl_Position=projectionMatrix*mv;
    float footprint=.5*pixels*projectionMatrix[1][1]*length(modelViewMatrix[0].xyz)/max(.1,-mv.z);
    float rare=pow(seeds.z,12.);
    float light=.69+.31*sin(phase*(.055+.083*seeds.w)+a);
    spike=smoothstep(.985,1.,seeds.y)*(.28+.55*light);
    float size=footprint*(.0027+.0062*seeds.x+.012*rare)*(.74+.38*light);
    gl_PointSize=clamp(size*(1.+5.1*spike),1.,pixels*.081);
    tint=seeds.w>.88?vec3(1.,.66,.32):mix(vec3(.16,.52,1.),vec3(.79,.92,1.),seeds.z);
    brilliance=(.36+light)*(.27+1.61*pow(seeds.y,3.)+.84*rare)*u;
   }`,
  fragmentShader:`
   ${diffraction}
   varying vec3 tint;
   varying float spike,brilliance;
   void main(){
    vec3 c=radiance(abs(gl_PointCoord-.5)*2.,tint,spike,brilliance);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Points(geo,starMaterial(material))
 mesh.name='R7 · Particle knot'
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=led?3:326
 parent.add(mesh)
 const size=new T.Vector2()
 function apply(n,mark,renderer){
  const alpha=led?1-ease(n,1760,1774):ease(n,1697,1719)
  mesh.visible=alpha>0
  if(led)mark.material.opacity=1-alpha
  if(!mesh.visible)return
  mesh.position.copy(mark.position);mesh.quaternion.copy(mark.quaternion)
  mesh.scale.setScalar((led?1:89)*mark.scale.x)
  uniforms.phase.value=n;uniforms.gain.value=alpha
  uniforms.pixels.value=renderer.getDrawingBufferSize(size).y
 }
 return {apply,dispose(){mesh.removeFromParent();geo.dispose();material.dispose()}}
}
