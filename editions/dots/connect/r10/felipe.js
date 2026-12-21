import * as T from 'three'

// Dot_Felipe has three closed, consistently wound shells. Follow indices,
// never spatial proximity: the beret intersects the drop and its stem.
function rings(count,faces){
 const next=Array.from({length:count},()=>new Map())
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],c=faces[i+2]
  next[a].set(b,c);next[b].set(c,a);next[c].set(a,b)
 }
 return next.map(map=>{
  const ring=[]
  let j=map.keys().next().value
  for(let i=0;i<map.size;i++){ring.push(j);j=map.get(j)}
  return ring
 })
}
function beta(n){
 return (5/8-(3/8+Math.cos(2*Math.PI/n)/4)**2)/n
}
function average(points,i,ring,w){
 const p=points[i].clone().multiplyScalar(1-ring.length*w)
 for(const j of ring)p.addScaledVector(points[j],w)
 return p
}
function refine(points,faces,shells,links){
 const out=links.map((ring,i)=>average(points,i,ring,beta(ring.length)))
 const triangles=[],edges=new Map()
 function edge(a,b,c){
  const key=Math.min(a,b)*points.length+Math.max(a,b)
  let k=edges.get(key)
  if(k===undefined){
   k=out.length
   edges.set(key,k)
   out.push(points[a].clone().add(points[b]).multiplyScalar(3/8))
   shells.push(shells[a])
  }
  // Both incident triangles contribute their opposite vertex.
  out[k].addScaledVector(points[c],1/8)
  return k
 }
 for(let i=0;i<faces.length;i+=3){
  const a=faces[i],b=faces[i+1],c=faces[i+2]
  const ab=edge(a,b,c),bc=edge(b,c,a),ca=edge(c,a,b)
  triangles.push(a,ab,ca, b,bc,ab, c,ca,bc, ab,bc,ca)
 }
 return [out,triangles]
}

function closeup(source){
 const {position,color}=source.attributes
 let points=Array.from({length:position.count},(_,i)=>new T.Vector3().fromBufferAttribute(position,i))
 let faces=source.index.array,links=rings(points.length,faces)
 const shells=[],parts=[]
 for(let i=0;i<points.length;i++){
  if(shells[i])continue
  const part={original:new T.Box3(),smooth:new T.Box3(),color:new T.Vector4().fromBufferAttribute(color,i)}
  parts.push(part)
  // Each shell has one uniform RGBA vertex colour in People.glb.
  const connected=new Set([i])
  for(const j of connected){
   shells[j]=part
   part.original.expandByPoint(points[j])
   for(const k of links[j])connected.add(k)
  }
 }
 for(let level=0;level<2;level++){
  ;[points,faces]=refine(points,faces,shells,links)
  links=rings(points.length,faces)
 }
 // Evaluate the Loop limit and its two tangent eigenvectors. This avoids
 // weighting the specular normals towards the larger triangles of each fan.
 const limit=links.map((ring,i)=>{
  const n=ring.length
  const v=average(points,i,ring,1/(n+3/(8*beta(n))))
  shells[i].smooth.expandByPoint(v)
  return v
 })
 for(const part of parts){
  // Undo shrinkage separately so the brim, stem and face stay registered.
  part.scale=part.original.getSize(new T.Vector3()).divide(part.smooth.getSize(new T.Vector3()))
 }
 const g=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array(points.length*3),3)
 const normal=new T.BufferAttribute(new Float32Array(points.length*3),3)
 const rgba=new T.BufferAttribute(new Uint8Array(points.length*4),4,true)
 const u=new T.Vector3(),v=new T.Vector3()
 links.forEach((ring,i)=>{
  const {original,smooth,scale,color:c}=shells[i]
  const p=limit[i].sub(smooth.min).multiply(scale).add(original.min)
  pos.setXYZ(i,p.x,p.y,p.z)
  rgba.setXYZW(i,c.x,c.y,c.z,c.w)
  u.setScalar(0);v.setScalar(0)
  ring.forEach((j,k)=>{
   const a=2*Math.PI*k/ring.length
   u.addScaledVector(points[j],Math.cos(a))
   v.addScaledVector(points[j],Math.sin(a))
  })
  u.cross(v).divide(scale).normalize()
  normal.setXYZ(i,u.x,u.y,u.z)
 })
 g.setIndex(faces)
 g.setAttribute('position',pos)
 g.setAttribute('normal',normal)
 g.setAttribute('color',rgba)
 g.computeBoundingBox()
 g.computeBoundingSphere()
 return g
}

export function makeFelipe({lead}){
 const {batch:{body},index}=lead
 const mesh=new T.Mesh(closeup(body.geometry),body.material)
 mesh.name='Ilmin · Felipe close-up'
 mesh.matrixAutoUpdate=false
 mesh.frustumCulled=false
 mesh.castShadow=body.castShadow
 mesh.receiveShadow=body.receiveShadow
 mesh.layers.mask=body.layers.mask
 mesh.renderOrder=body.renderOrder
 const park=new T.Matrix4().makeScale(0,0,0)
 function restore(){
  if(!mesh.parent)return
  body.setMatrixAt(index,mesh.matrix)
  body.instanceMatrix.needsUpdate=true
  mesh.removeFromParent()
 }
 function apply(n,camera,renderer){
  if(n<285||n>=635)return restore()
  if(mesh.parent)return
  // Inherit the source object's transform and visibility. Only the lead
  // body is parked. The original eyes keep the exact prologue blink.
  body.getMatrixAt(index,mesh.matrix)
  mesh.matrixWorldNeedsUpdate=true
  body.add(mesh)
  body.setMatrixAt(index,park.copyPosition(mesh.matrix))
  body.instanceMatrix.needsUpdate=true
 }
 function dispose(){restore();mesh.geometry.dispose()}
 return {apply,restore,dispose}
}
