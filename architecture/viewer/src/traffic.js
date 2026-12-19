import * as T from 'three'
import signals from './signals.json' with {type:'json'}
import {phaseAt,junction,buildFlow,SPEEDS} from './traffic-flow.js'

// The original heads were baked with a single illuminated lens. Replace the
// lenses, not the street geometry. Each lens faces its actual inbound lane.
function signalHeads(streets){
 const root=streets?.getObjectByName('S01_Intersection_Signals')
 if(!root)return {update(){},count:0}
 root.traverse(o=>{
  if(['redGlass','greenGlass2','greenLight','redLight'].includes(o.material?.name))o.visible=false
 })
 const off=0x182226,red=0xff3529,amber=0xffbc27,green=0x23fba4
 const glass=new T.InstancedMesh(new T.CircleGeometry(1,22),new T.MeshBasicMaterial({toneMapped:false}),signals.length*3)
 const m=new T.Matrix4(),color=new T.Color()
 const bodies=[],pedals=[]
 let index=0
 function disk(x,y,z,u,v,r){
  m.makeRotationY(Math.atan2(u,v)).scale(new T.Vector3(r,r,r)).setPosition(x,y,z)
  glass.setMatrixAt(index,m);glass.setColorAt(index,color.set(off))
  return index++
 }
 function symbol(stop){
  const c=document.createElement('canvas');c.width=c.height=96
  const p=c.getContext('2d')
  p.fillStyle=p.strokeStyle=stop?'#ff3426':'#26ff91'
  p.beginPath();p.arc(stop?48:55,16,9,0,Math.PI*2);p.fill()
  p.lineWidth=9;p.lineCap=p.lineJoin='round'
  const stroke=(...pts)=>{p.beginPath();p.moveTo(...pts[0]);for(const pt of pts.slice(1))p.lineTo(...pt);p.stroke()}
  if(stop){stroke([34,51],[34,34],[48,30],[62,34],[62,51]);stroke([41,84],[41,54],[55,54],[55,84]);p.fillRect(40,30,16,25)}
  else{stroke([24,48],[30,36],[49,30],[61,46],[72,47]);stroke([50,32],[43,54],[60,64],[66,82]);stroke([43,53],[35,71],[19,82])}
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({transparent:true,map:tex,toneMapped:false,depthWrite:false})
 }
 const symbols=[symbol(true),symbol(false)],shape=new T.PlaneGeometry(.26,.26)
 const lamps=signals.map(([x,y,z,u,v,lit])=>{
  const id=junction(x,z),axis=Math.abs(v)>.6?'ns':'ew'
  if(y>4){
   const lenses=[0,.45,1.35].map(offset=>{
    const r=offset-(lit?1.35:0)
    return disk(x+v*r,y,z-u*r,u,v,.157)
   })
   bodies.push({id,axis,lenses})
   return {id,axis}
  }
  const person=symbols.map((material,k)=>{
   const h=k?2.719:3.109
   disk(x,h,z,u,v,.138)
   const plane=new T.Mesh(shape,material)
   plane.position.set(x+u*.008,h,z+v*.008);plane.rotation.y=Math.atan2(u,v)
   plane.name='Crosswalk '+(k?'walk':'wait');plane.renderOrder=2
   root.add(plane);return plane
  })
  // A zebra crossing runs perpendicular to the inbound lane at this pole.
  const walkAxis=axis==='ns'?'pedEW':'pedNS'
  pedals.push({id,person,walkAxis});return {id,axis:walkAxis}
 })
 glass.count=index;glass.name='Traffic light lenses';root.add(glass)
 let last=''
 return {count:lamps.length,vehicles:bodies.length,pedestrians:pedals.length,
  update(phases,materials){
   const code=phases.map(f=>f.ns+f.ew+f.pedNS+f.pedEW).join('/')
   if(last===code)return
   last=code
   for(const {id,axis,lenses} of bodies){
    const state=phases[id][axis]
    lenses.forEach((n,i)=>glass.setColorAt(n,color.set(state===['stop','amber','go'][i]?[red,amber,green][i]:off)))
   }
   glass.instanceColor.needsUpdate=true
   for(const {id,person,walkAxis} of pedals){
    person[0].visible=phases[id][walkAxis]==='stop';person[1].visible=phases[id][walkAxis]==='walk'
   }
   materials.signals(lamps.map(({id,axis})=>phases[id][axis]))
  }
 }
}

// Per-instance screen-door fade keeps opaque paint and transparent glass in
// register. Identical noise is used for all parts in each screen pixel.
function installFades(parts){
 const patched=new Set()
 for(const o of parts){
  const m=o.material
  if(patched.has(m))continue
  patched.add(m)
  const old=m.onBeforeCompile,cache=m.customProgramCacheKey()
  m.customProgramCacheKey=()=>cache+'-traffic-v1'
  m.onBeforeCompile=function(shader,renderer){
   old.call(this,shader,renderer)
   shader.vertexShader='attribute float roadOpacity; varying float travelFade;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n travelFade=roadOpacity;')
   shader.fragmentShader='varying float travelFade;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
    if(travelFade<1.0 && travelFade<=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;`)
  }
  m.needsUpdate=true
 }
}

export function trafficSystem(groups,materials,lighting,requestDraw,pedestrians){
 const vehicles=[],parts=[],batches=[]
 const signals=signalHeads(groups.Streets)
 for(const g of groups.Traffic?.children||[]){
  if(!/^(auto\d+|busBlue|busRed|busGreen)$/.test(g.name))continue
  const meshes=g.children.filter(o=>o.isInstancedMesh),first=meshes[0]
  if(!first)continue
  const a=first.instanceMatrix.array,bus=g.name.startsWith('bus')
  const fade=new T.InstancedBufferAttribute(new Float32Array(first.count).fill(1),1)
  for(const o of meshes){
   if(o.count!==first.count)throw Error('차량 파트 수 불일치 '+g.name)
   o.instanceMatrix=first.instanceMatrix
   o.geometry.setAttribute('roadOpacity',fade)
   o.frustumCulled=false
   // These batches now travel well beyond their initial picking bounds.
   o.boundingSphere=new T.Sphere(new T.Vector3(),300)
   parts.push(o)
  }
  first.instanceMatrix.setUsage(T.DynamicDrawUsage);fade.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<first.count;i++){
   const j=i*16
   vehicles.push({id:g.name+'-'+i,x:a[j+12],z:a[j+14],dx:a[j],dz:a[j+2],half:bus?5.65:2.55,
    y:a[j+13],sx:Math.hypot(a[j],a[j+2]),sz:Math.hypot(a[j+8],a[j+10]),i,a,fadeAttr:fade})
  }
  batches.push(first)
 }
 installFades(parts)
 const flow=buildFlow(vehicles)
 let seconds=0,speed=1,running=true,visible=true,cued=false,last=null,phase=null
 let drawn=-1
 const state=()=>({seconds,speed,running,cued,phase:phase?.[0],vehicles:vehicles.length,heads:signals.count,pedestrianHeads:signals.pedestrians})
 function sample(time,force=false){
  if(!Number.isFinite(time)||time<0)throw Error('교통 시각 오류')
  seconds=time
  if(drawn===time&&!force)return
  drawn=time
  flow.seek(time)
  pedestrians.sample(time)
  for(const {i,a,fadeAttr,sx,sz,y,x,z,angle,fade} of vehicles){
   const c=Math.cos(angle),s=Math.sin(angle),j=i*16
   a[j]=sx*c;a[j+2]=sx*s;a[j+8]=-sz*s;a[j+10]=sz*c
   a[j+12]=x;a[j+13]=fade>0?y:-5000;a[j+14]=z
   fadeAttr.array[i]=fade
  }
  for(const o of batches){
   o.instanceMatrix.needsUpdate=true;o.geometry.attributes.roadOpacity.needsUpdate=true
  }
  phase=Array.from({length:5},(_,i)=>phaseAt(time,i))
  signals.update(phase,materials)
  materials.moveLights()
  lighting.sun.shadow.needsUpdate=true
 }
 function tick(now){
  const live=running&&visible&&!cued
  if(!live){last=null;return false}
  if(last==null)last=now
  if(now<=last)return false
  sample(seconds+(now-last)*.001*speed)
  last=now
  return true
 }
 sample(0,true)
 return {state,flow,signals,pedestrians,sample,tick,
  get live(){return running&&visible&&!cued},
  enabled(value){running=!!value;last=null;requestDraw()},
  rate(value){
   if(!SPEEDS.includes(value))throw Error('교통 배속 오류')
   speed=value;last=null;requestDraw()
  },
  visible(value){visible=!!value;last=null;if(value)requestDraw()},
  cue(at){
   cued=!!at;last=null
   if(at)sample(at.seconds,true)
   requestDraw()
  },
  resume(){last=null;requestDraw()},
  snapshot(){return vehicles.map(({id,x,z,angle,speed,fade})=>({id,x,z,angle,speed,fade}))}
 }
}
