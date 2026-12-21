import * as T from 'three'
const V=(...p)=>new T.Vector3(...p)
const up=V(0,1,0)
const glyphs={
 P:['11110','10001','10001','11110','10000','10000','10000'],
 R:['11110','10001','10001','11110','10100','10010','10001'],
 E:['11111','10000','10000','11110','10000','10000','11111'],
 S:['01111','10000','10000','01110','00001','00001','11110']
}
function press(parent,mesh,white){
 const g=new T.BufferGeometry(),p=[]
 for(const [k,key] of [...'PRESS'].entries())glyphs[key].forEach((row,i)=>{
  for(let j=0;j<5;j++)if(row[j]==='1'){
   const x=(k*6+j-14.5)*.00265,y=(3.5-i)*.00265,d=.00277
   p.push(x,y,0,x,y-d,0,x+d,y,0,x+d,y,0,x,y-d,0,x+d,y-d,0)
  }
 })
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 const text=mesh(parent,'PRESS',g,white)
 text.position.set(0,-.003,.0036);text.castShadow=false
}

export function interview(root,shirt,fit,mesh,mat){
 const skin=mat(0xf7c28b),black=mat(0x212435),foam=mat(0x303344),navy=mat(0x1c3659)
 const white=mat(0xfff9e9,true),paper=mat(0xfff2d6),blue=mat(0x2a6fb1),gold=mat(0xf4ac48),steel=mat(0x92a1af)
 steel.metalness=.4
 const ball=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry()
 function group(parent,name,x=0,y=0,z=0){
  const o=new T.Group();o.name=name;parent.add(o);o.position.set(x,y,z);return o
 }
 function shape(parent,g,m,x,y,z,w,h,d,name){
  const o=mesh(parent,name,g,m);o.position.set(x,y,z);o.scale.set(w,h,d);return o
 }
 const box=(o,m,x,y,z,w,h,d)=>shape(o,cube,m,x,y,z,w,h,d,'Reporter · detail')
 const oval=(o,m,x,y,z,w,h,d)=>shape(o,ball,m,x,y,z,w,h,d,'Reporter · rounded detail')
 function rod(parent,m,a,b,r,s=r){
  const obj=mesh(parent,'Reporter · detail',new T.CylinderGeometry(s,r,1,14),m)
  span(obj,a,b)
  return obj
 }
 function span(obj,a,b){
  const d=V().subVectors(b,a)
  obj.position.lerpVectors(a,b,.5);obj.scale.y=d.length()
  obj.quaternion.setFromUnitVectors(up,d.normalize())
 }
 const badge=group(shirt,'Reporter · press pass',-.062,1.183,.111)
 badge.rotation.set(-.105,-.29,.024,'YXZ')
 box(badge,navy,0,0,0,.094,.046,.006)
 box(badge,gold,0,.015,.0032,.094,.005,.0005)
 box(badge,steel,0,.024,-.003,.022,.012,.009)
 press(badge,mesh,white)

 const book=group(root,'Reporter · field notes',-.023,.5965,.265)
 book.rotation.set(.103,-.18,0)
 box(book,navy,0,-.005,0,.201,.007,.234)
 box(book,paper,.003,.002,0,.187,.009,.225)
 box(book,blue,.003,.007,-.084,.149,.001,.009)
 for(let i=0;i<8;i++){
  const w=.07+.066*Math.abs(Math.cos(i*2.2))
  box(book,steel,-.071+w/2,.007,-.06+i*.018,w,.0007,.0014)
 }
 for(let i=0;i<10;i++){
  const ring=mesh(book,'Reporter · binding',new T.TorusGeometry(.008,.0014,6,10),steel)
  ring.position.set(-.09,.003,-.093+i*.021)
 }
 rod(book,black,V(.074,.012,-.072),V(.076,.012,.074),.0046)
 rod(book,gold,V(.076,.012,.074),V(.076,.012,.087),.0046,.0007)
 const mic=group(shirt,'Reporter · interview microphone')
 rod(mic,black,V(0,-.116,0),V(0,.132,0),.016,.022)
 rod(mic,steel,V(0,.109,0),V(0,.12,0),.024)
 box(mic,blue,0,.082,0,.064,.054,.061)
 box(mic,gold,0,.061,0,.065,.005,.062)
 for(const x of [-1,0,1])oval(mic,white,x*.015,.085,.031,.0055,.0055,.001)
 oval(mic,foam,0,.156,0,.041,.05,.041)
 // Wrap the four fingers around the barrel, with a crossing thumb.
 oval(mic,skin,.021,-.006,-.014,.029,.049,.029)
 for(let i=0;i<4;i++){
  const y=.025-i*.019
  const a=V(.029,y,-.004),b=V(.012,y,.023),c=V(-.014+.002*i,y,.018)
  rod(mic,skin,a,b,.0108,.0098);oval(mic,skin,...b.toArray(),.010,.010,.010)
  rod(mic,skin,b,c,.0098,.008);oval(mic,skin,...c.toArray(),.008,.008,.008)
 }
 rod(mic,skin,V(.028,-.004,-.016),V(-.019,.03,-.011),.015,.011)
 oval(mic,skin,-.019,.03,-.011,.011,.011,.011)
 const penHand=group(root,'Reporter · hand on notes')
 oval(penHand,skin,0,0,.031,.039,.019,.055)
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.017,l=[.116,.134,.139,.127][i]
  const b=V(x*1.13,-.012,l)
  rod(penHand,skin,V(x,.001,.053),b,.0105,.0076)
  oval(penHand,skin,...b.toArray(),.0076,.0076,.008)
 }
 rod(penHand,skin,V(.017,0,.025),V(.058,-.006,.069),.015,.010)
 oval(penHand,skin,.058,-.006,.069,.01,.01,.012)
 const shoulders=[V(-.139,1.308,-.032),V(.139,1.308,-.032)],elbows=[V(),V()]
 const arms=shoulders.map((a,i)=>{
  const b=elbows[i],upper=rod(shirt,skin,a,b,.036,.034),lower=rod(shirt,skin,b,a,.035,.023)
  const elbow=oval(shirt,skin,0,0,0,.035,.035,.035)
  const wrist=oval(shirt,skin,0,0,0,.023,.023,.023)
  return target=>{
   // Analytic elbow in the shoulder/wrist plane with an outward pole.
   const axis=V().subVectors(target,a),d=axis.length()
   axis.normalize()
   const pole=V(i?.53:-.62,-1,-.34)
   pole.addScaledVector(axis,-pole.dot(axis)).normalize()
   const along=(d*d+.277**2-.252**2)/(2*d)
   b.copy(a).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,.277**2-along**2)))
   elbow.position.copy(b);wrist.position.copy(target)
   // Only the exposed arm belongs in the skin mesh. Start 12 mm
   // inside the turned cuff, keeping the shoulder-to-elbow IK intact.
   const start=V().lerpVectors(a,b,.144/.277)
   span(upper,start,b);span(lower,b,target)
  }
 })
 return ({f,photo,listen,ask,nod,breath,beat})=>{
  const accent=beat(21,8)+beat(58,7)+beat(337,7)
  mic.position.set(.174+.176*listen+.022*photo+.026*accent,
   1.325+.019*ask-.03*listen-.136*photo+.013*accent+.006*breath,
   .264+.037*listen+.023*photo+.01*nod)
  mic.rotation.set(-.51*ask+.18*listen+.06*photo,.04,
   .43*ask-.76*listen-.32*photo-.072*accent,'YXZ')
  arms[1](V(.021,-.023,-.032).applyQuaternion(mic.quaternion).add(mic.position))
  const lift=beat(41,12)+beat(327,10)*.75
  penHand.position.set(-.136+.018*lift,.63+.091*lift,.192+.02*lift)
  penHand.rotation.set(.143-.54*lift,.57+.14*lift,-.13-.54*lift,'YXZ')
  // Both wrist constraints are solved in blouse space, independent of the
  // eventual transform chosen by the bench/camera rig.
  shirt.parent.updateMatrix()
  const target=penHand.position.clone().applyMatrix4(shirt.parent.matrix.clone().invert()).sub(shirt.position)
  arms[0](target)
  fit(shoulders,elbows)
 }
}
