import * as T from 'three'
const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
const {clamp,smootherstep:ease}=T.MathUtils,{sin,cos,PI}=Math
const euler=(x,y,z=0)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const direction=(a,b)=>b.clone().sub(a).normalize()
const align=(a,b)=>Q().setFromUnitVectors(a,b)
const local=([x,y,z])=>V(-7.19+x*cos(.0875)-z*sin(.0875),y+.16,-5.62+x*sin(.0875)+z*cos(.0875))
const views={
 flower:[[.85,1.64,13.84],[.3,1.89,8.24],42],
 forecourt:[[-20.72,17.95,25.87],[-15.26,.97,3.1],41],
 crowd:[[-5.64,3.28,11.48],[-5.7,.52,5.69],50],
 reverse:[[-2.7,2.52,3.16],[-7.25,.053,6.78],60],
 phone:[[-8.2,1.66,5.72],[-7.25,1.47,4.65],39],
 entry:[[-16.44,1.7,-6.52],[-7.01,2.4,-1.6],52],
 crown:[[-6,94,49],[19,97,7.5],28],
 glass:[[-8.92,1.68,6.48],[-4.65,1.34,3.42],34],
 smile:[[-15.53,1.95,-5.76],[-8.76,1.61,-5.87],43.7],
 set:[[-5.71,2.71,.35],[1,2.01,.7],63],
 desk:[[-4.22,2.13,1.59],[1,1.92,.55],70],
 canopy:[[-12.06,1.74,1.54],[-7.32,3.44,.18],74],
 anchor:[[-5.31,1.81,4.19],[-4.59,1.73,3.41],58],
 south:[[19,15.27,39],[15.6,16.26,7.4],23],
 north:[[22,93,-44],[18,96,-9],33],
 joint:[[-1,13.6,27],[1.61,9.25,6.92],55]
}
export function openStudioView(api,key){
 if(!Object.hasOwn(views,key))return
 const [eye,target,fov]=views[key],c=api.camera
 api.freeCamera();c.up.set(0,1,0);c.position.copy(local(eye));api.controls.target.copy(local(target))
 c.lookAt(api.controls.target);c.fov=Math.min(98,360/PI*Math.atan(Math.tan(fov*PI/360)*Math.max(1,1.56/c.aspect)));c.updateProjectionMatrix();api.controls.update();api.requestDraw()
}
function puppet(cfg,rig,body,device){
 const {i,scale,id,side,phone,heading}=cfg,b=cfg.bind.map(p=>V(...p))
 const bones=body.skeleton.bones,anchor=!i,photo=phone!=null
 const seed=((Math.imul(i+13,0x9e3779b1)>>>0)/4294967296)
 const shift=[.31,.12,.68,1.04,.24,1.39,-.44,2.65,-.32][i]
 const period=(anchor?5.14:photo?6.1:5.64)+seed*1.13
 const eyes=anchor?bones[2].children.filter(o=>/broadcast_(eye|catch)$/.test(o.name)):[]
 const height=b[2].y
 const links=[-1,1].map(s=>{
  const k=s<0?3:6,S=b[k],E=b[k+1],W=b[k+2]
  const palm=cfg.hands[s]
  return {s,k,S,E,W,u:S.distanceTo(E),v:E.distanceTo(W),upper:direction(S,E),lower:direction(E,W),
   grip:palm.grip&&V(...palm.grip),frame:Q().fromArray(palm.frame).invert()}
 })
 // Absolute transforms in a common local frame. The GLB inverse bind matrices
 // retain the source skinning at shoulders, wrists, collar and hips.
 function update(t){
  const a=t+shift,p=((a%period)+period)%period,phase=seed*PI*2
  const rise=ease(p,0,.79+seed*.23),fall=ease(p,period*.667,period*.866)
  const lift=rise*(1-fall),beat=sin(PI*2*(1.17+.29*seed)*p+phase)
  const breath=sin(2.43*t+phase),look=sin(1.26*t+phase),follow=sin(1.61*t+phase)
  const bodyQ=euler(.022+.013*breath-.037*lift,side*.073*lift+.035*look,.017*follow)
  const torso=v=>v.clone().sub(b[1]).applyQuaternion(bodyQ).add(b[1])
  bones[1].quaternion.copy(bodyQ)
  const head=torso(b[2]),yaw=anchor?.408*look:photo?.041*look:.074*look
  let pitch=anchor?.049+.038*breath+.055*lift*beat:-.05+.023*follow
  if(photo){
   const shutter=ease(p,1.97,2.06)*(1-ease(p,2.08,2.23))+ease(p,3.06,3.15)*(1-ease(p,3.17,3.32))
   device.position.set(side*(.142-.088*lift)+.008*look,height-.387+lift*(.438+.019*seed)+.007*breath-.005*shutter,.233+.113*lift+.008*follow)
   device.quaternion.copy(euler(-.48*(1-lift)-.061*lift+.018*breath,.048*look+side*.06*(1-lift),side*(.18*(1-lift)+.016*follow+.026*shutter)))
   pitch=.435*(1-lift)-.013*lift+.019*follow
  }
  bones[2].position.copy(head);bones[2].quaternion.copy(euler(pitch,yaw,.039*follow))
  if(anchor){
   const blink=(t+1.207)%3.791
   for(const o of eyes)o.scale.y=.093+.907*ease(Math.abs(blink-.098),.012,.09)
  }
  let reachError=0
  for(const {s,k,S,E,W,u,v,upper,lower,grip,frame}of links){
   const shoulder=torso(S),engaged=side===s
   let elbow,wrist,qHand
   if(grip){
    // Wrist target is fixed to the phone edge. Solve the two-link chain
    // with an outward/downward pole so the elbow does not flip at eye level.
    wrist=grip.clone().applyQuaternion(device.quaternion).add(device.position)
    const ray=direction(shoulder,wrist),d=shoulder.distanceTo(wrist),len=clamp(d,Math.abs(u-v)+.002,u+v-.004)
    reachError=Math.abs(len-d)
    wrist.copy(shoulder).addScaledVector(ray,len)
    const pole=V(s*.542,-1,-.22).projectOnPlane(ray).normalize()
    const along=(u*u-v*v+len*len)/(2*len)
    elbow=shoulder.clone().addScaledVector(ray,along).addScaledVector(pole,Math.sqrt(Math.max(0,u*u-along*along)))
    qHand=device.quaternion.clone().multiply(frame)
   }else{
    const strength=engaged?lift:0
    const up=V(s*(.211+.024*follow),-.945,.176+.044*breath).normalize()
    const bent=V(s*(.76+.046*beat),-.174+seed*.162+.064*follow,.608).normalize()
    const axis=up.lerp(bent,strength).normalize()
    elbow=shoulder.clone().addScaledVector(axis,u)
    const wave=sin(PI*2*(1.17+.29*seed)*p+phase-.71)
    // Go forward at mid-lift, never linearly interpolate opposite unit vectors.
    const phi=.224+strength*(2.663+.067*look)+.054*breath
    const dir=V(s*(.074+strength*(.38*beat-.039)),-cos(phi),sin(phi)).normalize()
    if(anchor&&!engaged)dir.lerp(V(-s*.62,-.35,.68),.74).normalize()
    wrist=elbow.clone().addScaledVector(dir,v)
    const rest=align(lower,dir)
    const Z=V(s*(.525*wave+.053),1,.071+.107*beat).normalize()
    const X=V(.061*look,.018,-s).projectOnPlane(Z).normalize()
    const salute=Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X,Z.clone().cross(X),Z)).multiply(frame)
    qHand=rest.slerp(salute,ease(strength,.06,.91))
   }
   bones[k].position.copy(shoulder);bones[k].quaternion.copy(align(upper,direction(shoulder,elbow)))
   bones[k+1].position.copy(elbow);bones[k+1].quaternion.copy(align(lower,direction(elbow,wrist)))
   bones[k+2].position.copy(wrist);bones[k+2].quaternion.copy(qHand)
  }
  rig.userData.motion={time:t,lift,reachError,period}
 }
 // A bounding volume for the full range of the lifted hand and lens.
 body.boundingSphere=new T.Sphere(rig.position.clone().add(V(0,.97,0)),1.372)
 body.castShadow=false
 device?.traverse(o=>{o.castShadow=false})
 return {cfg,rig,body,device,update}
}
export function makeOnAir(root,options={}){
 const cast=[]
 if(!root)return {active:false,cast,live(){},movie(){},restore(){},setActive(){},show(){}}
 const subset=(id)=>root.getObjectByName(id)
 const {audience=true,exhibit=true,hangul=false}=options
 const group=subset('D26_OnAir')
 group?.traverse(node=>{
  const cfg=node.userData.onAir
  if(cfg)cast.push(puppet(cfg,node,subset(cfg.id+'_Body'),subset(cfg.id+'_Phone')))
 })
 if(group&&cast.length!==9)throw Error('Open studio cast mismatch')
 for(const name of ['D24_Smile','D25_Impact']){const o=subset(name);if(o)o.visible=exhibit}
 for(const key of ['Hangul','Fascia']){const o=subset('D16_South_'+key);if(o)o.visible=hangul===(key==='Hangul')}
 let epoch=null,elapsed=0,enabled=true,actors=true
 function apply(time){for(const a of cast)a.update(time)}
 function show(on){
  actors=audience&&on
  if(group)group.visible=actors
  const contact=subset('D27_Contacts');if(contact)contact.visible=actors
  for(const a of cast)a.body.visible=actors
 }
 show(true);apply(0)
 return {cast,show,get active(){return enabled&&actors&&root.visible&&cast.length>0},
  setActive(on){enabled=on},
  live(now){epoch??=now;elapsed=(now-epoch)/1000;apply(elapsed)},
  movie(time){apply(time)},restore(){epoch=performance.now()-1000*elapsed;apply(elapsed)}}
}

