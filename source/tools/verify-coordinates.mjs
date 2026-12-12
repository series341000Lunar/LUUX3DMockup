// Independent Three.js reference projection for all vertices of the
// supplied GitHub geometry. Check the precomputed legacy screen coordinates.
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {strict as assert} from 'node:assert'
const data=readFileSync('input/Merged_Full_Format_v2.glb')
const gltf=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const meta=JSON.parse(readFileSync('src/mesh-data.json')),cameras=JSON.parse(readFileSync('input/cameras.json'))
const result={}
gltf.scene.updateMatrixWorld(true)
for(const [key,c]of Object.entries(cameras)){
 const camera=new T.PerspectiveCamera(c.fov,1.5,.1,10000)
 camera.position.fromArray(c.pos)
 camera.rotation.set(...c.rot.map(T.MathUtils.degToRad))
 camera.updateMatrixWorld(true)
 const frame=gunzipSync(readFileSync('public/maps/'+key+'.bin.gz'))
 let j=0
 for(const [i,board]of ['LUUX','ILMIN'].entries()){
  const mesh=gltf.scene.getObjectByName(board+'_'+c.suffix)
  if(!mesh)continue
  const {n,components:d,triangles:nt}=meta[key].panels[i]
  const coords=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv
  assert.equal(coords.count,n);assert.equal(uv.count,n)
  const t=new T.Vector3()
  let maxPx=0,maxUV=0
  for(let k=0;k<n;k++){
   t.fromBufferAttribute(coords,k).applyMatrix4(mesh.matrixWorld).project(camera)
   const p=j+k*d*4
   const x=frame.readFloatLE(p),y=frame.readFloatLE(p+4)
   maxPx=Math.max(maxPx,Math.abs(.5+t.x/2-x)*8256,Math.abs(.5-t.y/2-y)*5504)
   maxUV=Math.max(maxUV,Math.abs(uv.getX(k)-frame.readFloatLE(p+12)),Math.abs(uv.getY(k)-frame.readFloatLE(p+16)))
  }
  result[mesh.name]={n,maxPx,maxUV}
  assert.ok(maxPx<.001&&maxUV<1e-6)
  j+=(n*d*4+nt*6+3)&~3
 }
}
assert.equal(Object.keys(result).length,6)
assert.deepEqual(meta.sweetNight.occluders,{})
writeFileSync('checks/coordinates.json',JSON.stringify({result,success:true},null,2))
console.log(result)
