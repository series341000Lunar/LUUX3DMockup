import * as T from 'three'
import {STAR_ORIGIN,ease} from '../routes.js'
import {axis,distance} from './program.js'
import {burst,cut} from './timing.js'
import {travellingStars} from '../r7/sparks.js'
import {starMaterial} from '../r6/stardust.js'
import flight from '../r3/Flight.json' with {type:'json'}

const V=(...xyz)=>new T.Vector3(...xyz)
const origin=V(...STAR_ORIGIN)
const {right,up,back,q:face}=axis(flight.takes[1].keys[114])
const colors={Felipe:0x70ceff,Todd:0xc4ff75,Alfred:0xffcd60,Iggy:0xff77b9,Headphones:0xff94d9,Shades:0xffec86}
const random=(i,j)=>{
 const x=Math.sin(237.36*i+131.814*j+31.78)*24471.01
 return x-Math.floor(x)
}
const count=16,heroScale=2.46,late=22
// The transient cast has its own instance buffers. Only geometry and
// materials are shared. Nothing here knows about a street destination.
function emission(i){
 const a=i*2.399963+random(i,0)*.43
 const angle=(11+34*Math.sqrt(random(i,1)))*Math.PI/180
 const dir=back.clone().multiplyScalar(Math.cos(angle))
 dir.addScaledVector(right,Math.sin(angle)*Math.cos(a)).addScaledVector(up,Math.sin(angle)*Math.sin(a))
 // Stagger the release independently of speed. Each ray has a constant
 // world-space velocity. The open centre gives the beret a clear lane.
 const speed=.77+.57*random(i,2)
 return {dir,speed,start:.25+24.5*random(i,3)**1.38,scale:.34+.51*random(i,4),
  phase:random(i,5)*Math.PI*2,turn:(random(i,6)-.5)*1.28}
}
function sparks(group,rows,seventh){
 const n=rows.length*40,g=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
 const tint=new T.BufferAttribute(new Float32Array(n*3),3)
 const sizes=new T.BufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position);g.setAttribute('tint',tint);g.setAttribute('radius',sizes)
 const mat=new T.ShaderMaterial({
  uniforms:{height:{value:1080}},depthWrite:false,blending:T.AdditiveBlending,transparent:true,
  vertexShader:`
   attribute vec3 tint;
   attribute float radius;
   uniform float height;
   varying vec3 colorV;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=clamp(height*radius/max(.1,-p.z),1.,52.);
    colorV=tint*min(1.,radius*65.);
   }`,
  fragmentShader:`
   varying vec3 colorV;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float r=dot(q,q);
    gl_FragColor=vec4(colorV,exp(-r*32.)+.09*exp(-r*12.));
   }`
 })
 const mesh=new T.Points(g,mat)
 mesh.name='Connect R4 · star wakes';mesh.frustumCulled=false
 group.add(mesh)
 const dust=Array.from({length:n},(_,j)=>{
  const row=rows[Math.floor(j/40)],k=j%40,u=(k+.1)/40
  const col=new T.Color(colors[row.name.slice(4)]).lerp(new T.Color(0xffffff),random(j,11)*.42)
  tint.setXYZ(j,col.r,col.g,col.b)
  return {row,u,lag:1.55+u*5.3,offset:right.clone().multiplyScalar(random(j,7)-.5)
   .addScaledVector(up,random(j,8)-.5).multiplyScalar(.63*u),
   radius:(.085+.17*random(j,9)**4)*(1-u)**.83}
 })
 const size=new T.Vector2(),p=V()
 let stars,glint
 return {sample(f,renderer,fifth,sixth){
  if(sixth&&!stars){
   stars=seventh?travellingStars():starMaterial()
   glint=new T.BufferAttribute(new Float32Array(n*2),2).setUsage(T.DynamicDrawUsage)
   g.setAttribute('glint',glint)
  }
  mesh.material=sixth?stars:mat
  mesh.material.uniforms.height.value=renderer.getDrawingBufferSize(size).y
  for(let j=0;j<n;j++){
   const {row,u,lag,offset,radius}=dust[j]
   const age=f-row.start-lag*(fifth?1.26:1)
   p.copy(origin).addScaledVector(row.dir,row.speed*Math.max(0,age)).addScaledVector(offset,fifth?1.85:1)
   position.setXYZ(j,p.x,p.y,p.z)
   if(sixth){
    // One bright grain per loose cluster. Keep the small satellites
    // separate, and extinguish the entire wake before blue coverage.
    const rank=random(j,12),key=rank>.8
    const pulse=.5+.5*Math.cos(f*(.31+.12*rank)+u*52+row.phase)
    const gain=ease(age,0,1.5)*(1-ease(f,42,51))
    const scale=seventh?(key?2.18+.38*rank:1.22+1.05*rank):key?2+(rank-.8)*2.5:.85+.65*rank
    sizes.setX(j,radius*1.69*scale*(.72+.28*pulse))
    glint.setXY(j,gain*(key?.78+.22*pulse:.36+.46*pulse),key?1:0)
   }else{
    sizes.setX(j,age<=0?0:radius*(fifth?1.69:1)*ease(age,0,1.5)*(.69+.31*Math.cos(f*.44+u*52))*(1-ease(f,42,51)))
   }
  }
  if(sixth)glint.needsUpdate=true
  position.needsUpdate=sizes.needsUpdate=true
 },dispose(){g.dispose();mat.dispose();stars?.dispose()}}
}
// A camera-relative softbox follows the same cheek on both sides of the
// cut. Only the surface normals of Felipe receive this short reflection.
function macroLight(source){
 const material=source.clone(),strength={value:0},phase={value:0},wrap={value:0}
 const hook=source.onBeforeCompile
 material.customProgramCacheKey=()=>source.customProgramCacheKey()+'-felipe-close'
 material.onBeforeCompile=(shader,renderer)=>{
  hook.call(material,shader,renderer)
  shader.uniforms.closeMix=strength;shader.uniforms.sweep=phase;shader.uniforms.wrapMix=wrap
  shader.fragmentShader='uniform float closeMix,sweep,wrapMix;\n'+shader.fragmentShader.replace('#include <tonemapping_fragment>',`
    #include <tonemapping_fragment>
    vec3 keyDir=normalize(vec3(sweep,.34,1.));
    // During full coverage, wrap the softbox around both cheeks with
    // the same angular falloff. Keep hardware depth and blue geometry.
    vec3 dome=normalize(vec3(-.38*vViewPosition.xy/max(.01,vViewPosition.z),1.));
    vec3 cheek=mix(normal,dome,wrapMix);
    float diffuse=clamp(.45+.65*cheek.y,0.,1.);
    float gloss=pow(max(0.,dot(cheek,keyDir)),16.);
    vec3 blue=vec3(.0003,.052,.406)+vec3(.002,.081,.208)*diffuse+vec3(.032,.063,.076)*gloss;
    gl_FragColor.rgb=mix(gl_FragColor.rgb,blue,closeMix);
  `)
 }
 return {material,aim(n,fifth){
  wrap.value=fifth?ease(n,cut-8,cut-2)*(1-ease(n,cut+1,cut+8)):0
  strength.value=ease(n,cut-14,cut-2)*(1-ease(n,cut+2,cut+16))
  phase.value=-.32+.67*ease(n,cut-12,cut+10)
 }}
}
export function makeBurst(people,batches,seventh=false){
 const group=new T.Group(),extras=[],rows=[],saved=new Map()
 group.name='Connect R4 · Burst';group.visible=false;people.add(group)
 const cast=batches.filter(b=>b.kinds)
 for(const [j,b] of cast.entries()){
  const lead=b.body.name==='Dot_Felipe'
  const parts=b.parts.map(part=>{
   const mesh=new T.InstancedMesh(part.geometry,part.material,count+(lead?1:0))
   mesh.name='Burst_'+part.name;mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.renderOrder=part.renderOrder
   group.add(mesh);extras.push(mesh)
   return mesh
  })
  const put=(index,params)=>({name:b.body.name,index,parts,eyes:parts[b.parts.indexOf(b.eyes)],eyeY:b.eyeY,...params})
  for(let i=0;i<count;i++)rows.push(put(i,emission(i*cast.length+j)))
  if(lead)group.userData.lead=put(count,{hero:true,start:late})
 }
 const dust=sparks(group,rows,seventh)
 const body=cast.find(b=>b.body.name==='Dot_Felipe').body
 const light=macroLight(body.material)
 let subject,original
 function grade(output,fifth=false){
  if(output<cut-14||output>=cut+16)return
  subject=output<cut?group.userData.lead.parts[0]:body
  original=subject.material
  light.aim(output,fifth)
  subject.material=light.material
 }
 rows.push(group.userData.lead)
 group.userData.rows=rows
 const p=V(),q=new T.Quaternion(),s=V(),m=new T.Matrix4(),blinkM=m.clone(),rot=new T.Euler(0,0,0,'YXZ')
 function apply(output,renderer,fifth=false,sixth=false){
  const f=output-burst
  group.visible=true
  for(const b of cast)for(const part of b.parts){
   if(!saved.has(part))saved.set(part,part.visible)
   part.visible=false
  }
  for(const row of rows){
   const age=f-row.start
   let size,blink=0
   if(row.hero){
    // Let the crowd go first. The final few metres decelerate in camera
    // space, so real blue body geometry eclipses the complete gate.
    const u=T.MathUtils.clamp(age/(cut-burst-1-late),0,1)
    const gap=T.MathUtils.lerp(distance(late),1.52*heroScale,1-(1-u)**(fifth?1.91:1.72))
    p.copy(origin).addScaledVector(back,Math.max(0,distance(f)-gap))
    size=heroScale*ease(age,0,7)
    q.copy(face).multiply(new T.Quaternion().setFromEuler(rot.set(-.055*Math.sin(u*Math.PI),.125*Math.sin(u*Math.PI*2),.18*Math.sin(u*Math.PI))))
   }else{
    p.copy(origin).addScaledVector(row.dir,Math.max(0,age)*row.speed)
    size=row.scale*ease(age,0,5.7)
    const w=row.phase+age*.146
    q.copy(face).multiply(new T.Quaternion().setFromEuler(rot.set(.21*Math.cos(w),row.turn+.15*Math.sin(w),.35*Math.sin(w*.83))))
    blink=.94*Math.exp(-(((age-9-row.phase*4)/1.07)**2))
   }
   m.compose(p,q,s.setScalar(Math.max(.000001,size)))
   for(const part of row.parts){
    if(part===row.eyes&&blink>1e-5){
     const e=blinkM.copy(m).elements
     for(let k=0;k<3;k++){e[12+k]+=e[k+4]*row.eyeY*blink;e[k+4]*=1-blink}
     part.setMatrixAt(row.index,blinkM)
    }else part.setMatrixAt(row.index,m)
   }
  }
  for(const mesh of extras)mesh.instanceMatrix.needsUpdate=true
  dust.sample(f,renderer,fifth,sixth)
 }
 function restore(){
  if(subject){subject.material=original;subject=null}
  group.visible=false
  for(const [part,visible] of saved)part.visible=visible
  saved.clear()
 }
 return {apply,grade,restore,dispose(){restore();light.material.dispose();group.removeFromParent();dust.dispose();for(const mesh of extras)mesh.dispose()}}
}
