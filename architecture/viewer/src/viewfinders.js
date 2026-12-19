import * as T from 'three'

// Render only the studio and presenter. Preview screens are never on layer 6,
// preventing framebuffer feedback. Distant and back-facing displays cost no pass.
export function viewfinders(scene,root,company,renderer){
 const feeds=[],layer=6
 if(!root||!company.cast.length)return {update(){},dispose(){}}
 scene.traverse(obj=>{if(obj.isLight)obj.layers.enable(layer)})
 root.traverse(obj=>{
  if(/^(D2[0-3]_|D13_|D18_|Studio_0_)/.test(obj.name))
   obj.traverse(o=>{if(o.isMesh)o.layers.enable(layer)})
 })
 const camera=new T.PerspectiveCamera(31,.505,.05,28)
 camera.layers.set(layer)
 const position=new T.Vector3(),toEye=new T.Vector3(),direction=new T.Vector3(),orientation=new T.Quaternion()
 const flip=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI)
 for(const {cfg,device,rig} of company.cast)if(device){
  const display=root.getObjectByName(cfg.id+'_display')
  const feed=new T.WebGLRenderTarget(144,288,{depthBuffer:true})
  const material=new T.MeshBasicMaterial({map:feed.texture,fog:false})
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 screen=vMapUv;
     vec2 center=abs(screen-.5);
     vec2 edge=abs(center-vec2(.275,.167));
     float line=1.-smoothstep(.003,.009,min(edge.x,edge.y));
     float corners=step(.224,center.x)*step(.128,center.y)*step(center.x,.278)*step(center.y,.172);
     outgoingLight=mix(outgoingLight*1.14,vec3(1.,.78,.24),line*corners);
     outgoingLight*=1.-.81*step(.379,center.y);
     float r=length((screen-vec2(.5,.059))*vec2(.5,1.));
     outgoingLight=mix(outgoingLight,vec3(1.),1.-smoothstep(.033,.038,r));
     if(abs(r-.044)<.0027)outgoingLight=vec3(1.);
     if(abs(screen.y-.94)<.004&&center.x<.083)outgoingLight=vec3(.98);
     #include <opaque_fragment>
   `)
  }
  const original=display.material
  display.material=material
  feeds.push({device,rig,display,feed,original})
 }
 function update(eye){
  if(!company.active)return
  const old=renderer.getRenderTarget(),sh=renderer.shadowMap,auto=sh.autoUpdate,need=sh.needsUpdate
  sh.autoUpdate=false;sh.needsUpdate=false
  try{
   for(const {device,rig,feed}of feeds){
    if(rig.position.distanceToSquared(eye.position)>15**2)continue
    device.getWorldPosition(position);device.getWorldQuaternion(orientation)
    direction.set(0,0,-1).applyQuaternion(orientation)
    toEye.copy(eye.position).sub(position)
    if(toEye.dot(direction)<0)continue
    camera.position.copy(position);camera.quaternion.copy(orientation).multiply(flip)
    renderer.setRenderTarget(feed);renderer.render(scene,camera)
   }
  }finally{
   renderer.setRenderTarget(old);sh.autoUpdate=auto;sh.needsUpdate=need
  }
 }
 return {update,dispose(){for(const {feed,original}of feeds){feed.dispose();original.dispose()}}}
}
