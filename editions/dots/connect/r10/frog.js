import * as T from 'three'
import rig from './frog-rig.json' with {type:'json'}

const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4(),Q=()=>new T.Quaternion()
const rot=(x,y,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const unit=(a,b)=>b.clone().sub(a).normalize()
const pivot=(a,q,b=a)=>M().makeRotationFromQuaternion(q).setPosition(b.clone().sub(a.clone().applyQuaternion(q)))
// Disaster_Woman03, 1.721 m. Joint origins aligned to the skin's bind space
// (+32 mm in Z). Preserve all digit weights of the reaching hand and the UV splits.
const joints=Object.fromEntries(Object.entries(rig.joints).map(([k,p])=>[k,V(...p)]))
function skin(source){
 const g=new T.BufferGeometry(),n=rig.vertex.length
 const pos=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
 const norm=new T.BufferAttribute(new Float32Array(3*n),3).setUsage(T.DynamicDrawUsage)
 g.setIndex(source.geometry.index.clone())
 g.setAttribute('position',pos);g.setAttribute('normal',norm)
 g.setAttribute('uv',source.geometry.attributes.uv.clone())
 g.setAttribute('color',source.geometry.attributes.color.clone())
 const bind=rig.bind.map(p=>V(...p)),points=bind.map(()=>V()),normals=bind.map(()=>V())
 const sums=new Float64Array(bind.length),bones=Object.entries(rig.weights)
 for(const [,w] of bones)for(let i=0;i<w.length;i+=2)sums[w[i]]+=w[i+1]
 const a=V(),b=V(),idx=g.index.array.map(j=>rig.vertex[j])
 function pose(tf,inv,targets,frame){
  for(let i=0;i<points.length;i++){points[i].setScalar(0);normals[i].setScalar(0)}
  for(const [name,w] of bones)for(let k=0;k<w.length;k+=2){
   const i=w[k]
   points[i].addScaledVector(a.copy(bind[i]).applyMatrix4(tf[name]),w[k+1]/sums[i])
  }
  for(let i=0;i<points.length;i++)if(!sums[i])points[i].copy(bind[i])
  // The mitten shares vertices between fingers. Keep the neighbouring pads
  // on their respective sides of the cloth during contact.
  if(frame>=1178&&frame<1212){
   const [front,back]=targets.map(p=>p.clone().applyMatrix4(inv))
   const axis=unit(back,front)
   const pinch=E(frame,1181,1186)-E(frame,1209,1211)
   points[599].addScaledVector(axis,Math.min(0,a.subVectors(back,points[599]).dot(axis))*pinch)
   for(const i of [600,601,602,608,609,610,611,607,612,613,615,616]){
    const depth=a.subVectors(front,points[i]).dot(axis)+(i===610 ? .005 : 0)
    if(depth>0)points[i].addScaledVector(axis,depth*(E(frame,1178,1183)-E(frame,1209,1211)))
   }
  }
  for(let i=0;i<idx.length;i+=3){
   const u=idx[i],v=idx[i+1],w=idx[i+2]
   a.subVectors(points[v],points[u]).cross(b.subVectors(points[w],points[u]))
   normals[u].add(a);normals[v].add(a);normals[w].add(a)
  }
  for(const v of normals)v.normalize()
  for(let j=0;j<n;j++){
   const i=rig.vertex[j],p=points[i],v=normals[i]
   pos.setXYZ(j,p.x,p.y,p.z);norm.setXYZ(j,v.x,v.y,v.z)
  }
  pos.needsUpdate=norm.needsUpdate=true
 }
 return {g,pose}
}



const {smoothstep:E,lerp}=T.MathUtils
const pulse=(n,a,b,c)=>E(n,a,b)-E(n,b,c)
const Z=V(0,0,1)
const w=joints.LeftHand,z=unit(w,joints.LeftHandMiddle1)
const x=unit(joints.LeftHandPinky1,joints.LeftHandIndex1).cross(z).normalize()
const palm=M().makeBasis(x,z.clone().cross(x),z).setPosition(w).invert()

// Fold each digit in palm space. The two points are skin vertices on the
// facing pads, not the joint centres. Oppose them across the thickness of silk.
function grasp(close){
 const bones={LeftHand:palm}
 for(const finger of ['Thumb','Index','Middle','Ring','Pinky']){
  let parent=palm
  const thumb=finger==='Thumb',index=finger==='Index'
  const curl=thumb?[-.57,.14,-.18,.08,0,0]:index?[-.94,-.08,-.68,0,-.24,0]:[-.84,0,-.61,0,-.24,0]
  const bend=thumb?lerp(.38,1,close):index?lerp(.26,1,close):lerp(.52,1.31,close)
  for(let j=0;j<3;j++){
   const key='LeftHand'+finger+(j+1),p=joints[key].clone().applyMatrix4(parent)
   parent=bones[key]=pivot(p,rot(curl[2*j+1]*bend,curl[2*j]*bend)).multiply(parent)
  }
 }
 const a=V(...rig.bind[599]).applyMatrix4(bones.LeftHandThumb3)
 const b=V(...rig.bind[601]).applyMatrix4(bones.LeftHandIndex3)
 return {bones,a,b,mid:a.clone().lerp(b,.5)}
}
const closed=grasp(1)
const wing=[772,764],stretch=V(.085,-.008,.019)
const tensionAt=n=>E(n,1194,1205)-E(n,1209,1213)
function arm(tf,side,to,pole){
 const a=joints[side+'Arm'],b=joints[side+'ForeArm'],c=joints[side+'Hand']
 const start=a.clone().applyMatrix4(tf[side+'Shoulder']),l=a.distanceTo(b),r=b.distanceTo(c)
 const d=start.distanceTo(to),dir=unit(start,to)
 const along=(d*d+l*l-r*r)/(2*d)
 const elbow=start.clone().addScaledVector(dir,along).addScaledVector(
  pole.addScaledVector(dir,-pole.dot(dir)).normalize(),Math.sqrt(Math.max(0,l*l-along*along)))
 tf[side+'Arm']=pivot(a,Q().setFromUnitVectors(unit(a,b),unit(start,elbow)),start)
 tf[side+'ForeArm']=pivot(b,Q().setFromUnitVectors(unit(b,c),unit(elbow,to)),elbow)
}
function woman(n,inverse,front,back,screen){
 const reach=E(n,1165,1191),grab=E(n,1179,1192)-E(n,1209,1213)
 const away=E(n,1209,1216),lower=E(n,1216,1248),laugh=E(n,1231,1248)
 const surprise=pulse(n,1216,1223,1234),shrug=pulse(n,1243,1249,1256)
 const lean=.06*reach-.13*lower-.044*surprise
 const spine=pivot(joints.Hips,rot(lean,-.19+.14*laugh,.018*surprise))
 const tf={root:M(),spine}
 const head=joints.Head.clone().applyMatrix4(spine)
 head.y+=.007*shrug
 const pitch=.06+.18*E(n,1164,1176)-.37*E(n,1214,1224)+.08*laugh-.05*shrug
 const turn=.42+.39*laugh+.06*surprise
 const q=rot(pitch,turn).premultiply(Q().setFromAxisAngle(screen,.117*laugh))
 tf.Head=pivot(joints.Head,q,head)
 tf.Neck=spine.clone()
 for(let j=0;j<16;j++)tf.Neck.elements[j]=lerp(spine.elements[j],tf.Head.elements[j],.42)
 tf.RightShoulder=spine.clone().multiply(pivot(joints.RightShoulder,rot(0,0,-.21*shrug)))
 const right=joints.RightArm.clone().applyMatrix4(tf.RightShoulder).add(V(-.092,-.44,.074))
 arm(tf,'Right',right,V(-.4,0,-1))
 tf.RightHand=tf.RightForeArm
 tf.LeftShoulder=spine.clone().multiply(pivot(joints.LeftShoulder,rot(0,-.17,.08+.225*shrug)))
 const {bones,a,b,mid}=grasp(grab*(1-lower)+.37*lower)
 const axis=unit(back,front),along=V(-1,1.05+.32*lower,-.24)
 const up=along.cross(axis).normalize()
 const basis=M().makeBasis(axis,up,axis.clone().cross(up))
 const rotate=Q().setFromRotationMatrix(basis).multiply(Q().setFromUnitVectors(unit(closed.a,closed.b),V(1,0,0)))
 const center=front.clone().lerp(back,.5)
 center.add(V(.097,-.126,.092).multiplyScalar(1-reach))
 center.add(V(.038,.047,.032).multiplyScalar(away)).add(V(.029,-.319,.154).multiplyScalar(lower))
 const hand=inverse.clone().multiply(pivot(mid,rotate,center))
 const wrist=V().applyMatrix4(hand)
 arm(tf,'Left',wrist,V(1.12,-1,.19))
 for(const [name,m] of Object.entries(bones))tf[name]=hand.clone().multiply(m)
 // The small residual comes from the rounded edge and its taper.
 for(const [key,p,target] of [['LeftHandThumb3',a,back],['LeftHandIndex3',b,front]]){
  const correction=target.clone().applyMatrix4(inverse).sub(p.clone().applyMatrix4(hand)).multiplyScalar(grab*reach)
  const t=tf[key];t.setPosition(V().setFromMatrixPosition(t).add(correction))
 }
 return tf
}

function todd(n,rest,bouncy=false){
 const pull=tensionAt(n)
 const swirl=(n-1213)*Math.PI/11.6
 const bounce=bouncy&&n>1213
 const sway=bounce?-Math.sin(swirl)*(.316+.126*Math.exp(-(n-1213)/16))*E(n,1213,1216):
  -.44*pulse(n,1213,1219,1225)+.226*pulse(n,1225,1230,1235)-.072*pulse(n,1235,1238,1242)
 const pos=V().setFromMatrixPosition(rest),scale=V().setFromMatrixScale(rest)
 // Bring the selected wing within reach of the near arm in the T07 framing.
 pos.z+=.172;pos.x+=.012*pull+.106*sway
 pos.y+=.008*Math.sin((n-1164)*.079)+.018*Math.abs(sway)
 if(bounce)pos.y+=.053*(1-Math.cos(2*swirl))*E(n,1213,1220)
 const q=rot(-.075-.11*pulse(n,1210,1214,1220),.05+.29*E(n,1218,1242),sway)
 return M().compose(pos,q,scale)
}
function silk(n,mesh,source,m){
 const pull=tensionAt(n)
 const tension=pull-.15*pulse(n,1211,1213,1216)+.054*pulse(n,1216,1218,1222)
 const delta=stretch.clone().multiplyScalar(tension)
 const inv=m.clone().invert(),v=V(),p=mesh.geometry.attributes.position
 for(let i=720;i<806;i++){
  v.fromBufferAttribute(source,i)
  const weight=E(v.x,.08,.68)
  v.applyMatrix4(m).addScaledVector(delta,weight).applyMatrix4(inv)
  p.setXYZ(i,v.x,v.y,v.z)
 }
 p.needsUpdate=true;mesh.geometry.computeVertexNormals()
}
function replace(src,g,name){
 const o=new T.Mesh(g,src.material)
 o.name=name;o.matrixAutoUpdate=false;o.frustumCulled=false;o.visible=false
 o.receiveShadow=src.receiveShadow;o.castShadow=src.castShadow
 return o
}

export function makeFrog({people,actors}){
 const {batch,index}=actors.find(a=>a.path.id===287)
 const src=people.getObjectByName('Disaster_Woman03__greet')
 const rest=M().fromArray(batch.rest,index*16)
 const {g,pose}=skin(src)
 const human=replace(src,g,'R10 · 287')
 const frog=replace(batch.body,batch.body.geometry.clone(),'R10 · Todd')
 const saved=batch.parts.map(()=>M()),hidden=M().makeScale(0,0,0)
 const fx=effects(people,todd(1211,rest))
 people.add(human,frog)
 let active=false,visible
 function apply(n,camera,renderer,bouncy=false){
  if(n<1164||n>=1272){restore();return null}
  if(!active){
   visible=src.visible
   batch.parts.forEach((o,i)=>o.getMatrixAt(index,saved[i]))
   active=true
  }
  src.visible=false;human.visible=frog.visible=true
  src.getMatrixAt(0,human.matrix)
  const m=frog.matrix.copy(todd(n,rest,bouncy)),inv=human.matrix.clone().invert()
  frog.matrixWorldNeedsUpdate=human.matrixWorldNeedsUpdate=true
  const eyes=m.clone(),blink=.94*pulse(n,1234,1237,1240)
  for(let j=0;j<3;j++){
   eyes.elements[12+j]+=eyes.elements[4+j]*batch.eyeY*blink
   eyes.elements[4+j]*=1-blink
  }
  for(const part of batch.parts){
   part.setMatrixAt(index,part===batch.eyes?eyes:part===batch.body?hidden:m)
   part.instanceMatrix.needsUpdate=true
  }
  silk(n,frog,batch.body.geometry.attributes.position,m)
  const vertex=i=>V().fromBufferAttribute(frog.geometry.attributes.position,i).applyMatrix4(m)
  const screen=Z.clone().applyQuaternion(camera.quaternion).transformDirection(inv)
  // After the release the hand keeps travelling from the stretched tip.
  const targets=wing.map(vertex)
  if(n>1209){
   const hold=todd(1209,rest)
   for(const [j,i] of wing.entries())targets[j].fromBufferAttribute(batch.body.geometry.attributes.position,i).applyMatrix4(hold).add(stretch)
  }
  pose(woman(n,inv,...targets,screen),inv,targets,n)
  fx.apply(n,m,camera)
  return human
 }
 function restore(){
  if(!active)return
  src.visible=visible;frog.visible=human.visible=false;fx.hide()
  batch.parts.forEach((part,i)=>{part.setMatrixAt(index,saved[i]);part.instanceMatrix.needsUpdate=true})
  active=false
 }
 function dispose(){
  restore();human.removeFromParent();frog.removeFromParent()
  g.dispose();frog.geometry.dispose();fx.dispose()
 }
 return {apply,restore,dispose}
}
// The highest of five little frogs carries the incoming light onward.
function icon(star){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const ctx=c.getContext('2d')
 ctx.translate(64,64)
 function oval(x,y,w,h,color){
  ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill()
 }
 if(star){
  const g=ctx.createRadialGradient(0,0,0,0,0,64)
  for(const [t,col] of [[0,'#ffffff'],[.1,'#fff8da'],[.27,'#ffeab592'],[.58,'#fff6b631'],[1,'#fff0aa00']])g.addColorStop(t,col)
  oval(0,0,64,64,g)
  ctx.beginPath();ctx.moveTo(0,-40)
  for(let i=0;i<4;i++){ctx.quadraticCurveTo(3,-3,40,0);ctx.rotate(Math.PI/2)}
  ctx.fillStyle='#fffdec';ctx.fill()
 }else{
  for(const [r,color] of [[5,'#ffffd7'],[0,'#bff65a']]){
   oval(0,8,47+r,34+r,color)
   for(const s of [-1,1])oval(24*s,-19,19+r,20+r,color)
  }
  for(const s of [-1,1]){
   oval(24*s,-18,8,11,'#234322');oval(24*s-2,-22,3,3,'white')
   oval(32*s,6,8,5,'#ffb282')
  }
  ctx.lineWidth=4;ctx.strokeStyle='#284422';ctx.beginPath()
  ctx.moveTo(-16,7);ctx.quadraticCurveTo(0,25,16,7);ctx.stroke()
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
 return tex
}
function effects(people,launch){
 const knot=V(0,-.92,.80).applyMatrix4(launch)
 const root=new T.Group(),star=icon(true),face=icon(false)
 root.visible=false;root.name='R10 · knot spark';people.add(root)
 function sprite(map){
  const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  o.frustumCulled=false;root.add(o);return o
 }
 const dots=Array.from({length:5},()=>sprite(face)),light=sprite(star)
 const offsets=[[-.33,.19,.22],[-.23,-.06,.25],[-.13,.404,.285],[.204,.205,.28],[-.028,-.23,.22]]
 function apply(n,m,camera){
  root.visible=true
  const origin=V(0,-.92,.80).applyMatrix4(m)
  const enter=1-E(n,1164,1179),send=E(n,1251,1272)
  light.position.copy(origin)
  const burst=pulse(n,1209,1213,1221)
  for(const [i,dot] of dots.entries()){
   const u=Math.max(0,Math.min(1,(n-1211)/[24,20,39,27,22][i]))
   const grow=E(n,1211,1214),travel=1-(1-u)**2
   dot.visible=u>0&&u<1
   dot.position.copy(knot).addScaledVector(V(...offsets[i]),travel)
   dot.position.y+=.095*Math.sin(Math.PI*u)
   dot.material.rotation=(i%2?1:-1)*(.12+.38*u)
   dot.material.opacity=grow*(1-E(u,.62,1))
   dot.scale.setScalar((.066+.009*(i%3))*(.5+.5*grow)*(1-.36*u))
   if(i===2&&n>=1211)light.position.copy(dot.position)
  }
  // Enter at the outgoing hand glint and leave on the next raised wrist.
  // Use the projected anchor so the relay survives a reframe of T07.
  if(enter>0||send>0){
   camera.updateWorldMatrix(true,false)
   const p=light.position.applyMatrix4(people.matrixWorld).project(camera)
   if(enter>0){
    p.lerp(V(0,-.412,p.z),enter)
    p.x-=.11*Math.sin(Math.PI*enter)
   }else{
    p.lerp(V(-.012,-.01,p.z),send)
    p.x+=.13*Math.sin(Math.PI*send)
   }
   p.unproject(camera).applyMatrix4(people.matrixWorld.clone().invert())
  }
  light.material.depthTest=false
  light.material.opacity=.92-.52*E(n,1179,1187)+.5*burst-.31*E(n,1215,1221)+.86*E(n,1235,1249)
  light.scale.setScalar(.105+.048*enter+.128*burst+.078*send)
 }
 return {apply,hide(){root.visible=false},dispose(){
  root.removeFromParent();star.dispose();face.dispose()
  for(const o of root.children)o.material.dispose()
 }}
}
