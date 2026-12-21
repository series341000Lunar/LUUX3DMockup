import * as T from 'three'

const ease=T.MathUtils.smoothstep
const mix=T.MathUtils.lerp
const pulse=(n,start,peak,end)=>ease(n,start,peak)*(1-ease(n,peak,end))

// Stage coordinates. Let the shoulders overlap in depth, keeping the very
// bottom clear until the spark has crossed from Ilmin.
const cast=[
 // name            x      y     z   width   roll    yaw  enter land
 ['Todd',        -10.8, -6.0, -1.5, 13.3, -.22,  .17, 1894,1914],
 ['Shades',       12.3, -7.9, -1.0, 11.8,  .26, -.23, 1902,1926],
 ['Headphones',   12.9,-20.6, 11.0, 10.9,  .38, -.22, 1936,1950],
 ['Iggy',         -8.0,-27.0,  6.0, 17.5, -.33,  .20, 1929,1945],
 ['Alfred',        7.6,-28.5,  7.0, 18.3,  .20, -.14, 1935,1950],
 ['Felipe',         .9,-17.1,  9.1, 16.0,  .08,    0, 1895,1922]
]

// The foreground portrait holds its final size from the start of the
// family pose. Back-row eyes sit in the gaps under the line of type.
const closeCast=[
 ['Todd',       -10.8, -6.35,-1.8, 16.0, .20,  .19,1894,1915],
 ['Shades',      12.3, -7.7, -1.0, 14.4, .29,-.25,1902,1926],
 ['Headphones',  13.6,-19.3, 12.5, 13.7, .38,-.20,1936,1950],
 ['Iggy',        -9.0,-25.3, 13.4, 20.8,-.38, .20,1929,1945],
 ['Alfred',       7.4,-26.9, 13.0, 21.3, .20,-.14,1935,1950],
 ['Felipe',        .3,-17.7, 10.9, 21.4, .14,   0,1895,1922]
]
function finish(source){
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.31,metalness:.06,
  transparent:source.transparent,opacity:source.opacity,side:source.side})
 mat.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(max(0.,1.-max(0.,dot(normal,normalize(vViewPosition)))),3.);
    outgoingLight+=vec3(.14,.29,.45)*rim+.07*diffuseColor.rgb;
    #include <opaque_fragment>`)
 }
 return mat
}

// Both eyes share a single indexed GLB primitive. Keep the left eye exactly
// as authored and bend only the right, around its own unchanging centre.
function felipeEyes(part){
 const geo=part.geometry.clone(),pos=geo.attributes.position
 const bounds=[new T.Box3(),new T.Box3()],indices=[],p=new T.Vector3()
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i)
  bounds[Number(p.x>0)].expandByPoint(p)
  if(p.x>0)indices.push(i)
 }
 const [left,right]=bounds.map(b=>b.getCenter(new T.Vector3()))
 const rest=pos.clone(),radius=bounds[1].max.x-right.x
 let previous=0
 pos.setUsage(T.DynamicDrawUsage)
 geo.computeBoundingSphere()
 geo.boundingSphere.radius+=.15
 return {geo,left,right,wink(amount){
  if(amount===previous)return
  previous=amount
  for(const i of indices){
   const x=rest.getX(i)-right.x,y=rest.getY(i)-right.y,z=rest.getZ(i)-right.z
   // A curved, thick lash stays readable at the final LED pixel pitch.
   pos.setXYZ(i,right.x+x*(1+.28*amount),
    right.y+mix(y,.12*y+.042*(.45-(x/radius)**2),amount),
    right.z+z*(1-.62*amount)+.037*amount)
  }
  pos.needsUpdate=true
 }}
}

export function makeCrowd(batches,stage,close=false){
 const viewer=new T.Vector3()
 let eyes
 const actors=(close?closeCast:cast).map(([id,x,y,z,width,roll,yaw,enter,land])=>{
  const batch=batches.find(b=>b.body.name==='Dot_'+id)
  const rig=new T.Group(),hero=id==='Felipe'
  rig.name='LED · '+id
  rig.visible=false
  for(const part of batch.parts){
   let geometry=part.geometry
   if(hero&&part===batch.eyes){
    eyes=felipeEyes(part)
    geometry=eyes.geo
   }
   const mesh=new T.Mesh(geometry,finish(part.material))
   mesh.name=part.name
   rig.add(mesh)
  }
  stage.add(rig)
  const body=new T.Box3().setFromBufferAttribute(batch.body.geometry.attributes.position)
  const size=width/(body.max.x-body.min.x)
  const side=id==='Headphones',drop=side?6:close?45+y:id==='Todd'?13.9:41+y
  function pose(n,advance){
   rig.visible=n>=enter
   const rise=1-ease(n,enter,land)
   const bounce=pulse(n,land-7,land-2,land+6)
   const lean=hero?advance:0
   const look=hero?ease(n,1936,1950)*(1-ease(n,1954,1971)):0
   // Follow the spark around the outside of the glasses before turning back.
   const dodge=id==='Shades'?ease(n,1927,1939)*(1-ease(n,1946,1961)):0
   rig.position.set(x+(side?13:2)*Math.sign(x)*rise+.25*lean-3.4*dodge,
    y-drop*rise+.72*bounce+.98*dodge+1.2*look-5.3*lean,z+10.8*lean)
   // As the iris closes, the neighbours duck behind the portrait;
   // Felipe remains at the same distance and magnification.
   if(close&&!hero){
    const tuck=ease(n,1991,2003)
    rig.position.x+=Math.sign(x)*tuck*(z>0?4.5:1.9)
    if(z>0)rig.position.y-=6.6*tuck
   }
   const dx=viewer.x-rig.position.x,dy=viewer.y-rig.position.y,dz=viewer.z-rig.position.z
   rig.rotation.set(Math.atan2(-dy,Math.hypot(dx,dz))-.41*look-.16*dodge,
    Math.atan2(dx,dz)+yaw+.37*look+.39*dodge-.23*rise*Math.sign(x),
    roll*(1-.64*lean)+.26*rise*Math.sign(x)-.1*bounce-.12*look-.1*dodge,'YXZ')
   const s=size*(1-.19*rise+.51*lean-.108*dodge)
   rig.scale.set(s,s*(1+.043*bounce),s)
  }
  return {rig,pose,hero}
 })
 const felipe=actors.find(a=>a.hero).rig
 function apply(n,camera){
  stage.worldToLocal(viewer.setFromMatrixPosition(camera.matrixWorld))
  const advance=close?0:ease(n,1980,2004)
  for(const actor of actors)actor.pose(n,advance)
  // A quick release off the four-frame hold, easing into full height.
  const release=T.MathUtils.clamp((2018-n)/7,0,1)
  eyes.wink(ease(n,2004,2008)*release*release)
  if(!felipe.visible)return {middle:null,left:null,right:null}
  felipe.updateWorldMatrix(false,false)
  const left=eyes.left.clone().applyMatrix4(felipe.matrixWorld)
  const right=eyes.right.clone().applyMatrix4(felipe.matrixWorld)
  return {middle:left.clone().lerp(right,.5),left,right}
 }
 return {apply,dispose(){
  eyes.geo.dispose()
  for(const {rig} of actors){
   rig.removeFromParent()
   for(const part of rig.children)part.material.dispose()
  }
 }}
}
