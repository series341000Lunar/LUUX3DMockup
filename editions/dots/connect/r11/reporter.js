import * as T from 'three'
import {reporterFace} from './reporter-face.js'
import {interview} from './reporter-props.js'

const V=(...p)=>new T.Vector3(...p)
const {smoothstep:step}=T.MathUtils
const down=V(0,-1,0)
const mm=(x,y,z)=>V(x,y,z).multiplyScalar(.001)

// This edition of People.glb keeps UV islands separate. Flood from known
// vertices so the original blouse, hair bun, nose, pumps and UVs stay intact.
function wardrobe(src,root,shirt,head,mesh){
 const g=src.geometry,idx=g.index.array,P=g.attributes.position
 const points=Array.from({length:P.count},(_,i)=>V().fromBufferAttribute(P,i))
 const links=points.map(()=>new Set()),island=[]
 for(let i=0;i<idx.length;i++){
  const a=idx[i],b=idx[i%3===2?i-2:i+1]
  links[a].add(b);links[b].add(a)
 }
 for(let i=0;i<points.length;i++){
  if(island[i]!=null)continue
  const group=new Set([i])
  for(const j of group){
   island[j]=i
   for(const k of links[j])group.add(k)
  }
 }
 function cut(parent,name,ids,transform){
  const geo=new T.BufferGeometry(),faces=[],verts=new Map()
  const p=[],c=[],uv=[],normal=[]
  for(const i of idx){
   if(!ids.includes(island[i]))continue
   if(!verts.has(i)){
    const v=points[i].clone(),n=V().fromBufferAttribute(g.attributes.normal,i)
    transform?.(v,n,i)
    verts.set(i,verts.size)
    p.push(...v.toArray());normal.push(...n.toArray())
    uv.push(g.attributes.uv.getX(i),g.attributes.uv.getY(i))
    c.push(...new T.Vector4().fromBufferAttribute(g.attributes.color,i).toArray())
   }
   faces.push(verts.get(i))
  }
  geo.setIndex(faces)
  for(const [key,arr,size] of [['position',p,3],['normal',normal,3],['uv',uv,2],['color',c,4]])
   geo.setAttribute(key,new T.Float32BufferAttribute(arr,size))
  const obj=mesh(parent,name,geo,src.material)
  obj.frustumCulled=false
  return {geo,verts}
 }
 const joint=mm(0,1420,-12)
 const nose=points[822]
 const yaw=Math.atan2(points[803].z-points[837].z,points[837].x-points[803].x)
 const undo=new T.Quaternion().setFromAxisAngle(V(0,1,0),-yaw)
 head.position.copy(joint)
 const skull=cut(head,'Reporter · City Woman',[370,391,448,489,516,772,789,977,1030],(v,n)=>{
  v.sub(joint).applyQuaternion(undo);n.applyQuaternion(undo)
 })
 const origin=nose.clone().sub(joint).applyQuaternion(undo)
 const skin=new Set([...skull.verts].filter(([i])=>[489,772].includes(island[i])).map(([,j])=>j))
 const {geo,verts}=cut(shirt,'Reporter · blouse',[4,114,132,444,477,702,828,1138])
 // The inner cuff shares its UV border with the standing model's bare
 // forearms. Give the turned-under fabric a clean sample from the blouse.
 const cloth=g.attributes.uv
 const inner=new Set([24,39,63,119,182,247,259,260,271,1224,1239,1258,1313,1369,1424,1450,1468])
 const neck=[],arms=[[],[]]
 for(const [i,j] of verts){
  const p=points[i],id=island[i]
  if((id===444||id===702)&&p.y>1.36)
   neck.push({j,p,local:p.clone().sub(joint).applyQuaternion(undo),w:step(p.y,1.365,1.412)})
  if(id===4||id===1138)geo.attributes.uv.setXY(j,cloth.getX(47),cloth.getY(47))
  if(i===131||i===1328){
   const near=i===131?114:1341
   geo.attributes.uv.setXY(j,T.MathUtils.lerp(cloth.getX(i),cloth.getX(near),.16),
    T.MathUtils.lerp(cloth.getY(i),cloth.getY(near),.16))
  }
  if((id===4||id===1138)&&p.y<1.17){
   const s=id===4?-1:1
   // Keep the armhole sewn to the shirt. Move the lower two rows
   // onto a short sleeve with the original cuff and a slight flare.
   const mid=p.y>1.07,inside=inner.has(i)
   const offset=V(p.x-s*(mid?.14:.158),0,p.z+(mid?.04:.027))
   offset.setLength(mid?.053:inside?.027:.049)
   offset.y=mid?-.101:inside?-.156:-.16

   arms[(s+1)/2].push({j,offset})
  }
 }
 const pos=geo.attributes.position.setUsage(T.DynamicDrawUsage)
 const tmp=V(),rot=new T.Quaternion()
 function fit(shoulders,elbows){
  for(const {j,p,local,w} of neck){
   tmp.copy(local).applyQuaternion(head.quaternion).add(joint).lerp(p,1-w)
   pos.setXYZ(j,tmp.x,tmp.y,tmp.z)
  }
  arms.forEach((list,k)=>{
   rot.setFromUnitVectors(down,tmp.subVectors(elbows[k],shoulders[k]).normalize())
   for(const {j,offset} of list){
    tmp.copy(offset).applyQuaternion(rot).add(shoulders[k])
    pos.setXYZ(j,tmp.x,tmp.y,tmp.z)
   }
  })
  pos.needsUpdate=true
  geo.computeVertexNormals()
 }
 for(const s of [-1,1]){
  const left=s<0,sole=left?180:857
  const floor=Math.min(...points.filter((_,i)=>island[i]===sole).map(p=>p.y))
  cut(root,'Reporter · shoes and shins',left?[176,180,235,256]:[841,856,857,919],v=>{
   const t=step(v.y,.105,.45)
   v.x+=s*(.006-.012*t)
   v.z+=(left?.486:.508)-t*(left?.079:.054)
   // Relax the shins in opposite depth directions. The pumps move as
   // rigid units on the floor, and the knee anchors stay under the skirt.
   const free=1-step(v.y,.105,.355)
   const turn=free*(left?-.085:-.125),c=Math.cos(turn),sn=Math.sin(turn)
   const dx=v.x-s*.086,dz=v.z-(left?.452:.424)
   v.x+=dx*(c-1)+dz*sn-free*(left?.034:.016)
   v.z+=dz*(c-1)-dx*sn+free*(left?.036:-.058)
   v.y=(v.y-floor)*(1+.18*t)
  }).geo.computeVertexNormals()
 }
 return {fit,origin,skin,geo:skull.geo}
}

// Horizontal cloth sections. Soft pleats deepen below the knees, with
// a flat underside on the seat and a free hanging hem in front of it.
function skirt(root,mesh,mat){
 const sections=[
  [625,116,-77,108,0],[601,143,-96,145,0],[589,151,-104,235,0],
  [579,155,-111,361,0],[570,159,-118,415,1],[545,165,-125,452,2],
  [517,168,-122,465,3],[476,166,-110,468,4],[460,160,-89,466,5],
  [460,156,245,464,6],[432,155,291,462,7],[384,157,312,462,9],
  [321,158,315,464,10],[281,162,312,473,11],[268,163,309,476,12]
 ]
 const geo=new T.BufferGeometry(),p=[],indices=[],N=56
 for(const [j,[y,w,back,front,fold]] of sections.entries()){
  for(let k=0;k<N;k++){
   const a=k*2*Math.PI/N,x=Math.sin(a),z=Math.cos(a)
   const wave=(.66*Math.cos(7*a+.55)+.34*Math.sin(11*a))*fold
   const round=q=>Math.sign(q)*Math.abs(q)**.59
   p.push(round(x)*(w+wave),y+(j>=13?wave*.24:0),(front+back)/2+round(z)*((front-back)/2+wave))
   if(j){
    const b=j*N+k,c=j*N+(k+1)%N
    indices.push(b,c,b-N,c,c-N,b-N)
   }
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(indices)
 geo.scale(.001,.001,.001);geo.computeVertexNormals()
 mesh(root,'Reporter · seated pleated skirt',geo,mat(0x30364a))
}

export function makeReporter({people}){
 const src=people.getObjectByName('City_Woman01_0')
 const root=new T.Group(),pivot=new T.Group(),shirt=new T.Group(),head=new T.Group()
 root.name='R11 · Reporter';root.visible=false
 root.add(pivot);pivot.position.y=.566
 pivot.add(shirt);shirt.position.y=-.955
 shirt.add(head);head.name='Reporter · gaze'
 const geometries=new Set(),materials=new Set()
 function mesh(parent,name,g,m){
  const obj=new T.Mesh(g,m)
  obj.name=name;obj.castShadow=src.castShadow;obj.receiveShadow=src.receiveShadow
  parent.add(obj);geometries.add(g)
  return obj
 }
 function mat(color,flat=false){
  const m=flat?new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide}):
   new T.MeshStandardMaterial({color,roughness:.79,side:T.DoubleSide})
  materials.add(m);return m
 }
 const suit=wardrobe(src,root,shirt,head,mesh)
 skirt(root,mesh,mat)
 const speak=reporterFace(head,suit,mesh,mat)
 const pose=interview(root,shirt,suit.fit,mesh,mat)
 function restore(){root.visible=false}
 function apply(f,cues){
  if(!(f>=0&&f<450))return restore()
  root.visible=true
  const ramp=(a,b)=>step(f,a,b),beat=(c,w)=>Math.exp(-(((f-c)/w)**2))
  const photo=cues?.photo??(ramp(133,165)-ramp(293,321)),listen=cues?.listen??(ramp(73,95)-ramp(130,147)+ramp(353,377))
  const ask=cues?.ask??(1-ramp(71,83)+ramp(315,326)-ramp(353,363))
  const nod=cues?.nod??(.68*beat(108,6)+.44*beat(123,4)+beat(387,6)+.68*beat(405,6)+.4*beat(438,7))
  const smile=cues?.smile??(.27+.21*listen+.37*beat(221,44)+.49*ramp(371,407))
  const syllable=ask*(.53+.31*Math.sin(.67*f)+.16*Math.sin(1.07*f))*(1-.91*beat(32,4)-.85*beat(340,3))
  const breath=Math.sin(f*.054)
  pivot.rotation.set(.06+.045*listen-.125*photo+.032*nod+.01*breath,
   .37+.065*listen-.22*photo+.024*Math.sin(.038*f),-.03+.033*photo,'YXZ')
  head.rotation.set(-.336-.145*photo-.073*listen+.14*nod+.034*Math.sin(.063*f)-.037*ask,
   .66-.376*photo+.042*Math.sin(f*.045)+.045*listen,.045+.08*listen-.135*photo+.025*breath,'YXZ')
  const blink=cues?.blink??Math.max(...[38,84,135,198,266,308,366,386,429].map(x=>beat(x,1.72)))
  const eyeCue=cues?.eyeCue??(ramp(126,147)-ramp(290,308))
  const target=V(.96,1.44,.16).sub(pivot.position)
   .applyQuaternion(pivot.quaternion.clone().invert()).sub(shirt.position).sub(head.position)
   .applyQuaternion(head.quaternion.clone().invert()).sub(suit.origin).normalize()
  const look=T.MathUtils.lerp(T.MathUtils.clamp(10*target.x,-4.4,4.4),-1.4+.68*breath,eyeCue)
  speak({smile,syllable,blink,look,
   up:T.MathUtils.lerp(7*target.y,1.75+.74*beat(141,11),eyeCue),brow:3*ask+4*beat(165,18)+3*beat(350,8)})
  pose({f,photo,listen,ask,nod,breath,beat})
  return root
 }
 function dispose(){
  restore();root.removeFromParent()
  for(const g of geometries)g.dispose()
  for(const m of materials)m.dispose()
 }
 return {root,apply,restore,dispose}
}
