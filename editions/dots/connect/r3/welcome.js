import * as T from 'three'
import rig from '../revision/welcome-rig.json' with {type:'json'}

const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),M=()=>new T.Matrix4()
const {smoothstep:ease,clamp,lerp}=T.MathUtils
const rot=(x,y,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const unit=(a,b)=>b.clone().sub(a).normalize()
const pivot=(a,q,b=a)=>M().makeRotationFromQuaternion(q).setPosition(b.clone().sub(a.clone().applyQuaternion(q)))
const basis=(dir,palm)=>{
 const z=dir.clone().normalize(),x=palm.clone().cross(z).normalize()
 return Q().setFromRotationMatrix(M().makeBasis(x,z.clone().cross(x),z))
}
const joints=Object.fromEntries(Object.entries(rig.joints).map(([k,p])=>[k,V(...p)]))

// Bind-space weights from the original Disaster_Woman02. Preserve normals
// across UV seams by accumulating on the unsplit vertices before scattering.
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
 function pose(tf){
  for(let i=0;i<points.length;i++){points[i].setScalar(0);normals[i].setScalar(0)}
  for(const [name,w] of bones)for(let k=0;k<w.length;k+=2){
   const i=w[k]
   points[i].addScaledVector(a.copy(bind[i]).applyMatrix4(tf[name]),w[k+1]/sums[i])
  }
  for(let i=0;i<points.length;i++)if(!sums[i])points[i].copy(bind[i])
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

// The same measured joint lengths are used throughout the reach.
function arm(tf,s,wrist,forward,palm,lift,hug,raise=0){
 const side=s===1?'Left':'Right',name=side+'Hand',a=joints[side+'Arm'],b=joints[side+'ForeArm'],c=joints[name]
 const clavicle=pivot(joints[side+'Shoulder'],rot(0,-s*(.08*lift+.115*hug),s*(.072*lift-.052*hug)))
 tf[side+'Shoulder']=tf.spine.clone().multiply(clavicle)
 const shoulder=a.clone().applyMatrix4(tf[side+'Shoulder']),ray=unit(shoulder,wrist)
 const l=a.distanceTo(b),r=b.distanceTo(c),d=clamp(shoulder.distanceTo(wrist),Math.abs(l-r)+.001,l+r-.001)
 const along=(d*d+l*l-r*r)/(2*d)
 const pole=V((.71+.19*raise)*s,-1+.18*raise,-.48)
 pole.addScaledVector(ray,-pole.dot(ray)).normalize()
 const elbow=shoulder.clone().addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,l*l-along*along)))
 const end=shoulder.clone().addScaledVector(ray,d)
 tf[side+'Arm']=pivot(a,Q().setFromUnitVectors(unit(a,b),unit(shoulder,elbow)),shoulder)
 tf[side+'ForeArm']=pivot(b,Q().setFromUnitVectors(unit(b,c),unit(elbow,end)),elbow)
 const orig=unit(c,joints[name+'Middle1'])
 const back=orig.clone().cross(unit(joints[name+'Pinky1'],joints[name+'Index1'])).multiplyScalar(s)
 const hand=basis(forward,palm).multiply(basis(orig,back).invert())
 tf[name]=pivot(c,hand,end)
 // The thumb opens as the palm turns up, then folds in toward the index.
 const thumb=joints[name+'Thumb1'],axis=unit(thumb,joints[name+'Thumb4'])
 const fold=Q().setFromUnitVectors(axis,unit(thumb,joints[name+'Index3']))
 tf[side+'Thumb']=tf[name].clone().multiply(pivot(thumb,Q().slerp(fold,.17-.22*lift+.42*hug)))
}

// Lateral wrist travel in mm along the measured 68 mm stroke. The point
// of support rolls from the pinky to the ring finger halfway down.
const cheek=[0,-1.02,-2.08,-3.20,-4.38,-5.6,-6.70,-7.32,-7.64,-7.53,-7.28,-7.84,-8.58,-9.02,-8.90,-8.68,-8.36]
function welcomePose(f,follow,portrait=false){
 const open=ease(f,744,773),gather=ease(f,775,822),touch=ease(f,822,842)
 const brush=ease(f,842,850),nod=ease(f,850,859)-ease(f,859,869)
 const lean=-.036*open+.143*gather+.024*nod+.021*touch
 const spine=pivot(joints.Hips,rot(lean,-.12+.105*gather,-.024*open))
 const h=joints.Head.clone().applyMatrix4(spine)
 const pitch=.132+.593*ease(f,736,747)-.975*ease(f,756,810)+.044*ease(f,820,850)
 const glance=portrait?-.16*ease(f,783,843):0
 const head=pivot(joints.Head,rot(-pitch+.093*nod,.118+.145*open-.145*gather+glance,-.13*ease(f,849,865)),h)
 const tf={root:M(),spine,Head:head,Neck:spine.clone()}
 for(let i=0;i<16;i++)tf.Neck.elements[i]=lerp(spine.elements[i],head.elements[i],.42)
 let point
 for(const s of [-1,1]){
  const near=s<0,up=ease(f,near?745:744,near?777:774)
  const hand=V(s*.25,.844,.038).lerp(V(s*.449,1.22,.274),up)
  const front=V(s*.15,-1,.32).lerp(V(-s*.18,.5,1),up)
  const palm=V(-s,-.14,0).lerp(V(-s*.7,1,-.16),up)
  if(near){
   // The elbow leads the approach. Slide down the cheek once, then take
   // the wrist and its orientation along with Felipe's answering nod.
   const t=brush*(cheek.length-1),i=Math.min(Math.floor(t),cheek.length-2)
   const x=-.15092+.001*lerp(cheek[i],cheek[i+1],t-i)
   hand.lerp(V(-.302,1.134,.313),gather).lerp(V(x,1.275-.068*brush,.467+.002*brush),touch)
   front.lerp(V(-.02,.33,1),gather).lerp(V(.26,.78,1.18),touch)
   palm.lerp(V(1,.08,-.7),touch)
   if(follow){
    hand.applyMatrix4(follow)
    front.transformDirection(follow);palm.transformDirection(follow)
   }
   arm(tf,s,hand,front,palm,up,touch,ease(f,822,832)-touch)
   // Pinky to ring finger, from the weighted contact vertices on the hand.
   point=V(...rig.bind[71]).lerp(V(...rig.bind[13]),ease(brush,.32,.90)).applyMatrix4(tf.RightHand)
  }else{
   hand.lerp(V(.175,1.0313,.352),gather)
   hand.y-=.131*Math.sin(gather*Math.PI)
   hand.y+=.00021*gather+.005*brush-.00735*ease(f,854,860)+.01025*ease(f,860,868)
   front.lerp(V(-.55,.07,1),gather);palm.lerp(V(-.18,1,0),gather)
   arm(tf,s,hand,front,palm,up,gather)
  }
 }
 return {point,tf}
}

// Incoming world transform, sampled at F735 before the 1.2 tracking correction.
const incoming=M().fromArray([
 -.1918125898,-.0529659763,.4517373443,0, -.0293183476,.4906852245,.0450837053,0,
 -.4538859427,-.0093118977,-.1938167214,0, -82.8395614624,12.4949007034,-114.1413421631,1
])
function landing(f,base){
 const p=V(),q=Q(),s=V()
 incoming.decompose(p,q,s)
 const enter=clamp((f-736)/7,0,1),u=clamp((f-743)/79,0,1)
 const down=1-(1-u)**2.16,settle=ease(f,744,816)
 const cuddle=ease(f,842,850)-ease(f,850,863),nod=ease(f,854,860)-ease(f,860,868)
 const local=V(.38-.29*down+.064*6.75*u*(1-u)**2,2.646-1.362*down-.009*cuddle+.008*ease(f,850,865)-.009*nod,.73-.26*down)
 const dest=local.clone().applyMatrix4(base)
 const e=1-(1-enter)**2.3
 p.lerp(dest,e)
 const facing=rot(.52-.55*settle+.12*nod+.06*cuddle,-1.6-.517*settle+.042*nod+.082*ease(f,851,861),.12-.18*settle+.16*cuddle)
 const actor=Q().setFromRotationMatrix(M().extractRotation(base))
 q.slerp(actor.multiply(facing),ease(f,736,745))
 const size=lerp(s.x*1.2,.176-.033*settle,e)
 return M().compose(p,q,V().setScalar(size))
}

function glint(){
 const n=96,data=new Uint8Array(4*n*n)
 for(let i=0;i<n*n;i++){
  const x=Math.abs((i%n+.5)/n*2-1),y=Math.abs((Math.floor(i/n)+.5)/n*2-1)
  const d=Math.hypot(x,y),a=Math.exp(-7*d*d),b=Math.exp(-124*x*y-2*d)
  const core=ease(b,.07,.62)
  data.set([130+125*core,206-8*core,255-158*core,255*Math.min(1,.48*a+1.68*b)*(1-ease(d,.79,1))],4*i)
 }
 const map=new T.DataTexture(data,n,n)
 map.magFilter=T.LinearFilter;map.needsUpdate=true
 const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 s.name='Welcome · fingertip';s.visible=false
 return s
}

export function makeWelcome(people,lead,fill){
 const src=people.getObjectByName('Disaster_Woman02__highFive')
 const {batch,index}=lead
 const base=M()
 src.getMatrixAt(0,base)
 const inverse=base.clone().invert(),contact=landing(850,base).invert().multiply(base)
 const {g,pose}=skin(src),mesh=new T.Mesh(g,src.material)
 mesh.name='Welcome · grandmother';mesh.frustumCulled=false;mesh.visible=false
 mesh.matrixAutoUpdate=false;mesh.matrix.copy(base)
 mesh.receiveShadow=src.receiveShadow;mesh.castShadow=src.castShadow
 const star=glint()
 people.add(mesh,star)
 const saved=batch.parts.map(()=>M()),color=fill.color.clone(),position=V()
 let visible,lightVisible,intensity,active=false
 function apply(frame,portrait=false){
  if(!active){
   visible=src.visible;lightVisible=fill.visible;intensity=fill.intensity
   position.copy(fill.position);color.copy(fill.color)
   batch.parts.forEach((part,i)=>part.getMatrixAt(index,saved[i]))
   active=true
  }
  src.visible=false;mesh.visible=true
  const matrix=landing(frame,base)
  const follow=frame>850?inverse.clone().multiply(matrix).multiply(contact):null
  const {point,tf}=welcomePose(frame,follow,portrait)
  pose(tf)
  point.applyMatrix4(base)
  const blink=1-.945*(ease(frame,842,847)-ease(frame,851,858))
  for(const part of batch.parts){
   const m=matrix.clone()
   if(part===batch.eyes){
    const e=m.elements
    for(let j=0;j<3;j++){e[12+j]+=e[4+j]*batch.eyeY*(1-blink);e[4+j]*=blink}
   }
   part.setMatrixAt(index,m);part.instanceMatrix.needsUpdate=true
  }
  const light=frame<842?0:ease(frame,841,845)*(1-ease(frame,849,854))
  star.visible=light>0
  star.position.copy(point).add(V(.012,.003,-.008))
  star.scale.setScalar(.112+.036*light+.051*Math.exp(-(((frame-845)/3.1)**2)));star.material.opacity=light
  fill.visible=true;fill.intensity=.16+light*.10
  fill.position.copy(point).add(V(.235,.31,-.2))
  fill.color.setHex(0xffe4c1)
  return point.applyMatrix4(people.matrixWorld)
 }
 function restore(){
  if(!active)return
  src.visible=visible;mesh.visible=star.visible=false
  batch.parts.forEach((part,i)=>{part.setMatrixAt(index,saved[i]);part.instanceMatrix.needsUpdate=true})
  fill.color.copy(color);fill.position.copy(position);fill.intensity=intensity;fill.visible=lightVisible
  active=false
 }
 function dispose(){
  restore();mesh.removeFromParent();star.removeFromParent()
  g.dispose();star.material.map.dispose();star.material.dispose()
 }
 return {apply,restore,dispose}
}
