import {SpotLight,Color,Vector4,DynamicDrawUsage,Matrix4,InstancedMesh,Vector3,Group,Euler,Quaternion} from 'three'
import rigs from './rigs.json' with {type:'json'}
import population from './hover-population.json' with {type:'json'}
import {connect} from './connect/swarm.js'

// Stateless samples let the movie renderer seek to arbitrary frames.
const TAU=2*Math.PI
function sample(id,channel){
 let h=Math.imul(id+1,0x9e3779b1)^Math.imul(channel+1,0x85ebca6b)^15201219
 h=Math.imul(h^(h>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
function profile([id,kind]){
 const rand=k=>sample(id,k)
 const amplitude=kind===1?.010+rand(0)*.005:.020+rand(0)*.015
 return {id,amplitude,bias:kind===2?amplitude:0,phase:TAU*rand(1),omega:TAU/(2.35+2.2*rand(2)),
  roll:(3+3*rand(3))*Math.PI/180,rollPhase:TAU*rand(4),rollSpeed:TAU/(3.2+3.6*rand(5)),
  blinkPeriod:4.4+2.2*rand(6),offset:rand(7),duration:.18+.055*rand(8)}
}
function eyelids(m,time){
 const u=time/m.blinkPeriod+m.offset,slot=Math.floor(u)
 const start=.22+.56*sample(m.id,100+slot)
 const t=(u-slot-start)*m.blinkPeriod/m.duration
 if(t<=0||t>=1)return 1
 const x=Math.min(1,t/.39,(1-t)/.51)
 return 1-.93*x*x*(3-2*x)
}
// Donga coordinates match the building's local frame in on-air.js.
// Studio rows are centre positions and silhouette widths in metres.
// Roof rows use the parapet contact height plus yaw/pitch offsets in degrees.
const studioSites=[
 ['Todd',-12.25,1.35,-5.63,.84],
 ['Felipe',-11.69,3.98,-3.57,.98],
 ['Iggy',-10.62,2.23,-2.04,.85],
 ['Headphones',-6.61,1.83,6.47,.72],
 ['Alfred',-3.94,1.09,9.66,.83],
 ['Shades',-2.91,2.23,10.68,.79]
]
const roofSites=[
 ['Felipe',-3.65,104.11,5.35,6.45,-6,3],
 ['Todd',3.52,104.11,5.76,6.3,4,-4],
 ['Iggy',10.91,101.29,7.5,7.3,-3,1],
 ['Alfred',20.25,101.29,7.65,8.85,6,-3],
 ['Headphones',31.76,101.29,7.61,9.35,-5,4],
 ['Shades',43.23,101.29,7.44,7.45,3,-2]
]
// Donga-local rooftop mounts (metres). One receiver-linked spot per guest.
// Keep the six spots out of the global city light loop. Their position,
// cone, distance and intensity feed Three's physical direct-light BRDF
// only on the matching body, eyes and optional glasses.
const mounts=[
 [-6.08,104.19,5.15],[-1.12,104.20,7.64],[5.18,101.37,7.69],
 [13.08,101.39,7.94],[24.19,101.39,7.94],[37.08,101.39,7.74]
]
function mountSpot(group,id,i,width,center,parts){
 const [x,y,z]=mounts[i],c=Math.cos(.0875),s=Math.sin(.0875)
 const spot=new SpotLight(i===0?0x7dbfff:0xfff7ed,width*width*(i===0?.19:.76),width*1.60,Math.PI*.34,.70,2)
 spot.name='Donga uplight '+id
 spot.position.set(-7.19+x*c-z*s,y+.16,-5.62+x*s+z*c)
 spot.target.name=spot.name+' target'
 spot.target.position.copy(center)
 spot.castShadow=false
 spot.layers.disableAll()
 group.add(spot,spot.target)
 for(const part of parts)part.material=part.material.clone()
 return spot
}
function linkSpot(parts,spot,night){
 const uniforms={
  roofPosition:{value:new Vector3()},roofAxis:{value:new Vector3()},
  roofPower:{value:new Color()},roofCone:{value:new Vector4()},roofNight:night
 }
 const pos=uniforms.roofPosition.value,axis=uniforms.roofAxis.value
 for(const part of parts){
  const m=part.material,compile=m.onBeforeCompile,key=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>key+'-roof-linked-spot-v1'
  m.onBeforeRender=()=>{
   pos.setFromMatrixPosition(spot.matrixWorld)
   axis.setFromMatrixPosition(spot.target.matrixWorld).sub(pos).normalize()
   uniforms.roofPower.value.copy(spot.color).multiplyScalar(spot.visible?spot.intensity:0)
   uniforms.roofCone.value.set(Math.cos(spot.angle),Math.cos(spot.angle*(1-spot.penumbra)),spot.distance,spot.decay)
  }
  m.onBeforeCompile=function(shader,renderer){
   compile.call(this,shader,renderer)
   Object.assign(shader.uniforms,uniforms)
   shader.fragmentShader=`
    uniform vec3 roofPosition,roofAxis,roofPower;
    uniform vec4 roofCone;
    uniform float roofNight;
   `+shader.fragmentShader.replace('#include <lights_fragment_begin>',`
    #include <lights_fragment_begin>
    #ifdef RE_Direct
     if(roofNight>0.53){
      vec3 toLamp=(viewMatrix*vec4(roofPosition,1.)).xyz-geometryPosition;
      vec3 axis=mat3(viewMatrix)*roofAxis;
      IncidentLight roofLight;
      roofLight.direction=normalize(toLamp);
      float cone=getSpotAttenuation(roofCone.x,roofCone.y,dot(-roofLight.direction,axis));
      float falloff=getDistanceAttenuation(length(toLamp),roofCone.z,roofCone.w);
      roofLight.color=roofPower*cone*falloff*smoothstep(.53,1.,roofNight);
      roofLight.visible=cone>0. && falloff>0.;
      RE_Direct(roofLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
     }
    #endif
   `)
  }
  m.needsUpdate=true
 }
}
// Metres from the plinth top, then width, yaw and pitch in degrees.
// Left hand, sword side, helmet and outer arm respectively.
const admiralSites=[
 ['Felipe',2.59,5.93,1.20,1.44,-54,11],
 ['Todd',-3.15,4.49,1.40,1.48,35,-9],
 ['Alfred',-1.36,6.36,.46,1.26,39,17],
 ['Headphones',3.62,3.67,1.05,1.34,-37,-15]
]
function landmarkDots(people,batches){
 const group=new Group()
 group.name='Donga guests'
 const plaza=new Group()
 plaza.name='Admiral guests'
 const streets=people.parent.getObjectByName('Streets')
 const monument=streets?.getObjectByName('Yi_Monument')
 const c=Math.cos(.0875),s=Math.sin(.0875),sweet=new Vector3(...rigs.mockSweet.eye)
 for(const [level,sites] of [studioSites,roofSites,admiralSites].entries()){
  const admiral=level===2,roof=level===1
  if(admiral&&!monument)continue
  for(const [i,[id,x,y,z,width,turn,dip]] of sites.entries()){
   const name='Dot_'+id,source=people.getObjectByName(name)
   if(!source)continue
   const prefix=(admiral?'Admiral_':roof?'Rooftop_':'OpenStudio_')+id
   function instance(suffix){
    const src=people.getObjectByName(name+suffix)
    if(!src)return null
    const mesh=new InstancedMesh(src.geometry,src.material,1)
    mesh.name=prefix+suffix
    mesh.receiveShadow=src.receiveShadow
    mesh.castShadow=false
    const parent=admiral?plaza:group
    parent.add(mesh)
    return mesh
   }
   const body=instance(''),eyes=instance('_eyes'),tint=instance('_tint')
   const parts=[body,eyes,tint].filter(Boolean)
   const pos=admiral?new Vector3(x,y,z).applyQuaternion(monument.quaternion).add(monument.position)
    :new Vector3(-7.19+x*c-z*s,y+.16,-5.62+x*s+z*c)
   // Local targets measured on D24_Smile and D28_ChannelA_Floral.
   const [tx,ty,tz]=i<3?[-10.53,2.40,-5.48]:[.30,2.08,8.01]
   const focus=new Vector3(-7.19+tx*c-tz*s,ty+.16,-5.62+tx*s+tz*c)
   const toward=(level?sweet:focus).clone().sub(pos)
   const yaw=admiral?turn*Math.PI/180+monument.rotation.y:Math.atan2(toward.x,toward.z)+(roof?turn*Math.PI/180:0)
   const pitch=admiral?dip*Math.PI/180:roof?Math.atan2(-toward.y,Math.hypot(toward.x,toward.z))+dip*Math.PI/180:-.06
   const q=new Quaternion().setFromEuler(new Euler(pitch,yaw,0,'YXZ'))
   const attr=body.geometry.attributes.position,v=new Vector3()
   let left=Infinity,right=-Infinity,low=Infinity
   for(let j=0;j<attr.count;j++){
    v.fromBufferAttribute(attr,j)
    left=Math.min(left,v.x);right=Math.max(right,v.x)
    low=Math.min(low,v.applyQuaternion(q).y)
   }
   const size=width/(right-left)
   if(roof)pos.y-=low*size
   const spot=roof?mountSpot(group,id,i,width,pos,parts):null
   const matrix=new Matrix4().compose(pos,q,new Vector3(size,size,size))
   for(const part of parts){
    part.setMatrixAt(0,matrix)
    part.instanceMatrix.setUsage(DynamicDrawUsage)
    part.computeBoundingSphere()
    part.boundingSphere.radius+=admiral?.24:.12
   }
   const bounds=eyes.geometry.boundingBox
   const m=profile([1000+level*10+i,3])
   if(!level){
    // Keep the eye midpoint (not the body pivot) sighted throughout the bob.
    const eye=bounds.getCenter(new Vector3()).multiplyScalar(size)
    const r=Math.hypot(toward.x,toward.z)
    const heading=yaw-Math.asin(eye.x/r)
    const run=Math.sqrt(r*r-eye.x*eye.x)
    const angles=new Euler(0,heading,0,'YXZ')
    const offset=new Vector3(),scale=new Vector3(size,size,size)
    m.aim=(out,dy)=>{
     const rise=toward.y-dy
     angles.x=Math.asin(eye.y/Math.hypot(run,rise))-Math.atan2(rise,run)
     offset.copy(pos);offset.y+=dy
     out.compose(offset,q.setFromEuler(angles),scale)
    }
   }
   if(!admiral)m.roll=0
   m.amplitude=roof?0:admiral?.085+.06*sample(m.id,12):.042+.022*sample(m.id,12)
   batches.push({spot,body,eyes,tint,parts,eyeY:(bounds.min.y+bounds.max.y)/2,
    rest:body.instanceMatrix.array.slice(),motion:[m],roof})
  }
 }
 people.add(group,plaza)
 return {group,plaza,streets}
}
// Base self-emission for all Dots, independent of the linked rooftop spots.
// Night strength in linear colour, gated by the scene night uniform.
const NIGHT_EMISSION=0.25
function nightFinish(material,night){
 if(!material?.isMeshStandardMaterial)return
 const previous=material.onBeforeCompile
 const key=material.customProgramCacheKey()
 material.customProgramCacheKey=()=>key+'-dots-night-v1'
 material.emissive.setRGB(1,1,1)
 material.emissiveIntensity=NIGHT_EMISSION
 material.onBeforeCompile=function(shader,renderer){
  previous.call(this,shader,renderer)
  shader.uniforms.dotsNight=night
  shader.fragmentShader='uniform float dotsNight;\n'+shader.fragmentShader.replace(
   '#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance *= diffuseColor.rgb * smoothstep(0.53,1.0,dotsNight);')
 }
 material.needsUpdate=true
}
export function makeHover(people,night={value:0}){
 const batches=[]
 let enabled=true,epoch=null,elapsed=0
 for(const [name,kinds] of Object.entries(population)){
  const body=people?.getObjectByName(name)
  if(!body)continue
  const eyes=people.getObjectByName(name+'_eyes'),tint=people.getObjectByName(name+'_tint')
  if(!eyes)throw Error('Missing eyes '+name)
  const parts=[body,eyes,tint].filter(Boolean)
  for(const o of parts){
   if(!o.isInstancedMesh||o.count!==kinds.length)throw Error('Unexpected Dot count '+o.name)
   o.instanceMatrix.setUsage(DynamicDrawUsage)
   o.computeBoundingSphere()
   o.boundingSphere.radius+=.15
  }
  eyes.geometry.computeBoundingBox()
  const bounds=eyes.geometry.boundingBox
  batches.push({body,eyes,tint,parts,eyeY:(bounds.min.y+bounds.max.y)/2,
    rest:body.instanceMatrix.array.slice(),kinds,motion:kinds.map(profile)})
 }
 const building=people?.parent?.getObjectByName('Donga')
 const guests=building&&landmarkDots(people,batches)
 for(const material of new Set(batches.map(b=>b.body.material)))nightFinish(material,night)
 for(const batch of batches)if(batch.spot)linkSpot(batch.parts,batch.spot,night)
 const current=new Matrix4(),roll=new Matrix4()
 function apply(time){
  if(guests){
   guests.group.visible=building.visible
   guests.plaza.visible=!!guests.streets?.visible
  }
  for(const {motion,parts,rest,body,eyes,tint,eyeY,roof} of batches){
   for(let i=0;i<motion.length;i++){
    const m=motion[i],dy=m.bias+m.amplitude*Math.sin(m.phase+time*m.omega)
    const a=m.rollPhase+time*m.rollSpeed
    const angle=m.roll*(.84*Math.sin(a)+.16*Math.sin(.61*a+m.phase))
    // The local Z axis points out of the face regardless of the crowd's yaw.
    if(m.aim)m.aim(current,dy)
    else{
     current.fromArray(rest,16*i).multiply(roll.makeRotationZ(angle))
     current.elements[13]+=dy
    }
    if(!roof)body.setMatrixAt(i,current)
    if(tint&&!roof)tint.setMatrixAt(i,current)
    const scale=eyelids(m,time)
    if(scale!==1){
     const e=current.elements
     for(let j=0;j<3;j++){
      e[12+j]+=e[4+j]*eyeY*(1-scale)
      e[4+j]*=scale
     }
    }
    eyes.setMatrixAt(i,current)
   }
   for(const o of parts)if(!roof||o===eyes)o.instanceMatrix.needsUpdate=true
  }
 }
 let flight
 apply(0)
 return {
  connect(t,screens,draw,renderer,camera,revision,real=t,master,output,fifth,r6Frame,r7Frame,r8Frame,r9Frame,r10Frame,r11Frame,r12Frame,a2){
   flight??=connect(batches,people,screens)
   try{flight.apply(t,renderer,camera,revision,master,output,fifth,r6Frame,r7Frame,r8Frame,r9Frame,r10Frame,r11Frame,r12Frame,a2)
    const result=draw()
    if(r8Frame>=1980)flight.outro(renderer,r9Frame)
    return result
   }
   finally{flight.restore();apply(real)}
  },
  dispose(){flight?.dispose()},
  get active(){return enabled&&batches.length>0&&people.visible},
  setActive(on){enabled=on},
  live(now){epoch??=now;elapsed=(now-epoch)/1000;apply(elapsed)},
  movie(time){apply(time)},
  restore(){epoch=performance.now()-1000*elapsed;apply(elapsed)}
 }
}
