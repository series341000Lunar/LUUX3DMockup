import * as T from 'three'

// People.glb. Nose tip, nostrils, bridge and chin define a moving frame.
// Limit projection to skin triangles, excluding overlapping hair, ears and caps.
// All distances in this frame are in millimetres.
const shots=[
 {end:1164,id:45,name:'Disaster_Woman02__highFive',index:0,pose:'Welcome · grandmother',
  pins:[161,155,174,1044,166],eyes:27,spacing:29,mouth:-32,
  skin:[153,154,155,156,157,158,159,160,161,164,166,170,171,172,173,174,211,233,234,536,537,538,539,587,588,589,1044,1083,1085]},
 {end:1272,id:287,name:'Disaster_Woman03__greet',index:0,
  pins:[234,225,306,984,226],eyes:26,spacing:27,mouth:-31,
  skin:[213,214,216,217,218,219,222,223,224,225,226,227,228,230,231,232,233,234,235,236,299,300,301,302,306,310,311,312,568,569,571,615,616,617,941,942,945,980,983,984,1355,1356,1377]},
 {end:1317,id:173,name:'Disaster_Man03__cheer',index:1,pose:'T08 · cheering visitor',
  pins:[264,260,311,265,892],eyes:28,spacing:30,mouth:-34,
  skin:[256,258,259,260,261,263,264,265,285,286,306,307,308,309,310,311,597,599,600,892,1291,1292,1293]},
 {end:1449,id:215,name:'Disaster_Man04__selfie',index:1,pose:'Selfie · two hands',
  pins:[977,230,562,978,963],eyes:30,spacing:31,mouth:-36,
  skin:[227,228,230,231,232,238,272,273,274,560,561,562,563,564,566,584,585,586,963,964,965,976,977,978,979,980,985,1448,1449,1450,1451,1452,1464,1465,1466,1467,1468]},
 {end:1502,id:143,name:'Disaster_Man01__palm',index:0,
  pins:[257,243,277,259,214],eyes:25,spacing:28,mouth:-30,
  skin:[212,214,219,221,232,233,240,241,242,243,247,256,257,258,259,277,278,623,625,639,640,641,1043,1044,1055,1615]}
]
const V=()=>new T.Vector3()
const {smoothstep,clamp}=T.MathUtils

function surface(shot,geometry){
 const points=new Map(shot.skin.map(i=>[i,V()])),triangles=[],indices=geometry.index.array
 for(let i=0;i<indices.length;i+=3){
  const a=points.get(indices[i]),b=points.get(indices[i+1]),c=points.get(indices[i+2])
  if(a&&b&&c)triangles.push([a,b,c])
 }
 const [nose,left,right,bridge,chin]=shot.pins.map(i=>points.get(i))
 const x=V(),y=V(),z=V(),basis=new T.Matrix4(),inverse=new T.Matrix4()
 const input={geometry,morphTargetInfluences:null},mm=V().setScalar(.001)
 let weights=new Float32Array(0)
 function sample(mesh,matrix){
  input.geometry=mesh.geometry
  if(mesh.isInstancedMesh){
   mesh.getMatrixAt(shot.index,matrix)
   const count=mesh.geometry.morphAttributes.position?.length||0
   if(weights.length!==count)weights=new Float32Array(count)
   input.morphTargetInfluences=weights.fill(0)
   if(count&&mesh.morphTexture)mesh.getMorphAt(shot.index,input)
  }else{
   matrix.copy(mesh.matrix)
   input.morphTargetInfluences=mesh.morphTargetInfluences
  }
  for(const [i,p] of points)T.Mesh.prototype.getVertexPosition.call(input,i,p)
  x.subVectors(right,left).normalize()
  z.crossVectors(x,y.subVectors(bridge,chin)).normalize()
  y.crossVectors(z,x)
  basis.makeBasis(x,y,z).scale(mm).setPosition(nose)
  inverse.copy(basis).invert()
  for(const p of points.values())p.applyMatrix4(inverse)
  matrix.multiply(basis)
 }
 function depth(u,v){
  let front=-Infinity
  for(const [a,b,c] of triangles){
   const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y,d=bx*cy-by*cx
   if(Math.abs(d)<1e-6)continue
   const s=((u-a.x)*cy-(v-a.y)*cx)/d,t=((v-a.y)*bx-(u-a.x)*by)/d
   if(s>=-1e-6&&t>=-1e-6&&s+t<=1.000001)front=Math.max(front,a.z+s*(b.z-a.z)+t*(c.z-a.z))
  }
  return front
 }
 return {sample,depth}
}

// Aim at the evaluated props in People space. The small authored offsets
// lead the body's reaction and keep the pupil readable under the upper lid.
function gaze(people,actors,lead){
 const marks=new Map(),matrix=new T.Matrix4(),inverse=new T.Matrix4(),point=V()
 for(const shot of shots){
  const actor=shot.id===45?lead:actors.find(a=>a.path.id===shot.id)
  const eyes=actor?.batch?.eyes
  if(eyes?.geometry?.attributes.position){
   const center=new T.Box3().setFromBufferAttribute(eyes.geometry.attributes.position).getCenter(V())
   marks.set(shot.id,{eyes,center,index:actor.index})
  }
 }
 const phone=people.getObjectByName('Phone_Violet_shell')
 return (shot,n,head,state)=>{
  const mark=marks.get(shot.id)
  if(shot.id===215&&phone){
   phone.getMatrixAt(10,matrix)
   point.set(0,.066*(1-smoothstep(n,1381,1412)),-.0056)
  }else if(mark){
   mark.eyes.getMatrixAt(mark.index,matrix)
   point.copy(mark.center)
   if(shot.id===287){
    const pull=smoothstep(n,1194,1205)-smoothstep(n,1209,1213)
    point.set(.19+.37*pull,-.92,.735).lerp(mark.center,smoothstep(n,1210,1217))
   }
  }else return
  point.applyMatrix4(matrix).applyMatrix4(inverse.copy(head).invert())
  point.y-=shot.eyes
  point.z+=28
  if(point.z<45||point.lengthSq()>4500**2)return
  point.normalize()
  state.look=clamp(.37*state.look+8*point.x,-4.25,4.25)
  state.up=clamp(.65*state.up+5.5*point.y,-2.8,2.1)
 }
}

function expression(id,n){
 const ramp=(a,b)=>smoothstep(n,a,b)
 const beat=(a,w)=>Math.exp(-(((n-a)/w)**2))
 let smile=.25,open=1,brow=0,wink=0,side=0,look=0,up=0
 if(id===45){
  const catchUp=ramp(1041,1108)
  up=2.4-4.2*catchUp
  look=2.2*(1-catchUp)-1
  smile=.25+.41*ramp(1063,1124)+.34*ramp(1149,1159)
  open=1-.2*catchUp+.17*beat(1145,7)
  brow=2.5*(1-catchUp)
 }else if(id===287){
  const pull=ramp(1189,1208),laugh=ramp(1239,1254),pop=beat(1215,5)
  look=1.8+1.3*pull-1.6*ramp(1211,1216)
  up=-2.3+4.4*ramp(1211,1219)
  side=4*pull*(1-laugh)
  smile=.13+.29*pull-.2*pop+.58*laugh
  brow=4*pop+2*laugh
  open=1-.17*pull+.45*pop-.28*laugh-.55*beat(1248,4)
 }else if(id===173){
  const pulse=.5+.5*Math.sin(2*Math.PI*((n-1272)*53/44/13.5-.2))
  smile=.52+.32*ramp(1273,1287)+.16*pulse
  open=1-smoothstep(pulse,.44,.97)
  brow=3*pulse
  up=1.7
 }else if(id===215){
  const lower=ramp(1385,1412)
  wink=ramp(1364,1369)*(1-ramp(1378,1383))
  smile=.32+.5*ramp(1334,1366)-.23*ramp(1384,1405)+.41*ramp(1410,1431)
  side=3.5*wink
  look=1.2-2.7*lower
  up=1.4-4*lower
  open=1-.14*lower
 }else{
  const land=beat(1462,5),rise=ramp(1466,1486)
  up=-2.6+4.6*rise
  look=1.8
  open=1+.32*land-.23*rise
  brow=4*land
  smile=.16+.81*ramp(1465,1487)
 }
 return {smile,open,brow,wink,side,look,up}
}

// Rounded cross sections follow the skin on both edges of each stroke.
// The raised iris and pinpoint highlight flatten together as the eyelid folds.
function features(){
 const g=new T.BufferGeometry(),indices=[],steps=24,sides=10
 const count=9*(steps+1)*sides
 const pos=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage)
 const colors=new T.BufferAttribute(new Float32Array(count*3),3)
 const ink=new T.Color(0x271c24),iris=new T.Color(0x1c141d),glint=new T.Color(0xfff0d3),lip=new T.Color(0xad4c42)
 const palette=[ink,ink,iris,glint,ink,ink,iris,glint,lip]
 let k=0
 for(const color of palette)for(let i=0;i<=steps;i++)for(let j=0;j<sides;j++,k++){
  const a=2*Math.PI*j/sides,f=.81+.19*Math.cos(a)+.18*Math.sin(a)
  colors.setXYZ(k,f*color.r,f*color.g,f*color.b)
  if(i<steps){
   const b=j===sides-1?k+1-sides:k+1
   indices.push(k,b,k+sides,b,b+sides,k+sides)
  }
 }
 g.setAttribute('position',pos);g.setAttribute('color',colors);g.setIndex(indices)
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}))
 mesh.name='R10 · expressions'
 mesh.matrixAutoUpdate=false;mesh.frustumCulled=false;mesh.visible=false
 function draw(shot,depth,state){
  k=0
  const {open,brow,side,wink,smile,look,up}=state
  function stroke(cx,cy,w,h,d,offset,curve,round=false){
   for(let i=0;i<=steps;i++){
    const t=2*i/steps-1,u=cx+t*w,v=cy+curve(t)
    const r=round?Math.sqrt(Math.max(0,1-t*t)):Math.min(1,Math.sqrt(6*(1-Math.abs(t))))
    for(let j=0;j<sides;j++){
     const angle=j*2*Math.PI/sides,y=v+h*r*Math.cos(angle)
     const z=depth(u,y)
     if(!Number.isFinite(z))return false
     pos.setXYZ(k++,u,y,z+offset+d*r*Math.sin(angle))
    }
   }
   return true
  }
  for(const s of [-1,1]){
   const cx=s*shot.spacing,cy=shot.eyes,op=open*(s<0?1-wink:1),fold=1-op
   const lift=brow+s*side
   if(!stroke(cx,cy+20+lift,17,2.15,1.5,.78,t=>4*(1-t*t)-1.2*s*t-1.2*smile*s*t))return false
   if(!stroke(cx,cy+3*op,12.6,1.65+.47*fold,1.25,.85,t=>2.1-(3+2.3*fold)*t*t+.85*smile*s*t))return false
   const px=cx+look,py=cy+up*op,diameter=Math.min(1,op*1.48)
   if(!stroke(px,py,5.35*diameter,5.65*op,2.05*op,.94,()=>0,true))return false
   if(!stroke(px-1.45*op,py+1.9*op,1.19*op,1.16*op,.5*op,.98+1.95*op,()=>0,true))return false
  }
  if(!stroke(0,shot.mouth-1.6*smile,17+8*smile,1.95,1.45,.87,t=>(2+8*smile)*t*t+.95*t))return false
  pos.needsUpdate=true
  return true
 }
 return {mesh,draw}
}

export function makeFaces({people,actors=[],lead}){
 const {mesh,draw}=features(),surfaces=new Map(),aim=gaze(people,actors,lead)
 people.add(mesh)
 function restore(){mesh.visible=false}
 function apply(n,camera,renderer,posed){
  restore()
  if(!(n>=1030&&n<1502))return
  const shot=shots.find(s=>n<s.end)
  const current=shot.pose&&people.getObjectByName(shot.pose)
  const target=posed||(current?.visible?current:people.getObjectByName(shot.name))
  if(!target)return
  if(!surfaces.has(shot.id))surfaces.set(shot.id,surface(shot,target.geometry))
  const face=surfaces.get(shot.id)
  face.sample(target,mesh.matrix)
  mesh.matrixWorldNeedsUpdate=true
  const state=expression(shot.id,n)
  aim(shot,n,mesh.matrix,state)
  mesh.visible=draw(shot,face.depth,state)
 }
 function dispose(){
  restore();mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();surfaces.clear()
 }
 return {apply,restore,dispose}
}
