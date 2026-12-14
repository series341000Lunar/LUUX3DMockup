import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {MeshoptDecoder as mo} from '../../../LUUX3DMockup/source/node_modules/three/examples/jsm/libs/meshopt_decoder.module.js'
import sharp from '../../../LUUX3DMockup/source/node_modules/sharp/dist/index.mjs'
import {validateProjectManifest,prepareProjectLoad} from '../../../SignagePrevizMaster/desktop-app/src/project-persistence.js'
import {fileURLToPath} from 'node:url'
const base=fileURLToPath(new URL('../../../',import.meta.url))
await mo.ready
function read(file){
 let b=fs.readFileSync(file)
 if(file.endsWith('.gz'))b=gunzipSync(b)
 const end=20+b.readUInt32LE(12), doc=JSON.parse(b.subarray(20,end)),data=b.subarray(end+8)
 const p=doc.meshes.flatMap(m=>m.primitives).find(p=>doc.accessors[p.attributes.POSITION].count===27020)
 function attr(k){
  const a=doc.accessors[k],v=doc.bufferViews[a.bufferView],c=v.extensions?.EXT_meshopt_compression
  let t=data.subarray(v.byteOffset||0)
  if(c){
   t=Buffer.alloc(v.byteLength)
   mo.decodeGltfBuffer(t,c.count,c.byteStride,data.subarray(c.byteOffset,c.byteOffset+c.byteLength),c.mode,c.filter)
  }
  const type={5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
  return new type(t.buffer,t.byteOffset+(a.byteOffset||0),a.count*(a.type==='VEC2'?2:1))
 }
 return {uv:i=>attr(p.attributes['TEXCOORD_'+i]),index:attr(p.indices)}
}
function tris(idx){
 let s=[]
 for(let i=0;i<idx.length;i+=3)s.push(Array.from(idx.slice(i,i+3)).sort((x,y)=>x-y).join(','))
 return s.sort()
}
// Isolate differences due solely to the selected triangle diagonal on the same flattened grid.
function diagonals(index){
 const flat=city.uv(0),cells=new Map()
 for(let i=0;i<index.length;i+=3){
  let ids=Array.from(index.slice(i,i+3))
  for(let j=0;j<3;j++){
   let a=ids[j],b=ids[(j+1)%3]
   if(Math.abs(flat[a*2]-flat[b*2])<.001||Math.abs(flat[a*2+1]-flat[b*2+1])<.005)continue
   const col=Math.round((flat[a*2]+flat[b*2])*385/2-.5),row=Math.round((flat[a*2+1]+flat[b*2+1])*69/2-.5)
   cells.set(row*385+col,[Math.min(a,b),Math.max(a,b)])
  }
 }
 return cells
}
const out={uv:{},projects:{},diagonals:{}}
const city=read(base+'LUUX3DMockup/3d/models/Donga.glb.gz')
const current=diagonals(city.index)
const reference=tris(city.index),set=new Set(reference)
for(const [i,file]of ['Previz_3Dworld_Anamorphic_Baker_Front75F_v1','Previz_3Dworld_Anamorphic_Baker_Back_v1','Previz_3DWorld_Anamorphic_Front75F_v01','Previz_3DWorld_Anamorphic_Back_v01'].entries()){
 const input=read(base+'SignagePrevizMaster/3DAsset/Signage/'+file+'.glb')
 const u=city.uv(i+1),v=input.uv(0),t=tris(input.index)
 let delta=0
 for(let k=0;k<u.length;k++)delta=Math.max(delta,Math.abs(u[k]-v[k]))
 if(i<2){
  const other=diagonals(input.index),ds=[]
  for(const [cell,[a,b]]of current){
   if(!other.has(cell))continue
   const [c,d]=other.get(cell)
   const shift=k=>(v[2*a+k]+v[2*b+k]-v[2*c+k]-v[2*d+k])*.5
   ds.push(Math.hypot(shift(0)*(i===0?3000:2100),shift(1)*3840))
  }
  ds.sort((a,b)=>a-b)
  out.diagonals[file]={cells:ds.length,median:ds[Math.floor(ds.length/2)],p99:ds[Math.floor(ds.length*.99)],max:ds.at(-1)}
 }
 out.uv[file]={channel:i+1,count:v.length/2,maxDelta:delta,faces:t.length,onlyInOriginal:t.filter(x=>!set.has(x)).length,faceSetsEqual:t.length===reference.length&&t.every((s,i)=>s===reference[i])}
}
for(const folder of ['ProjectsSave','ProjecctSave_v2','ProjecctSave_v3']){
 const p=JSON.parse(fs.readFileSync(base+'SignagePrevizMaster/'+folder+'/project.json','utf8').replace(/^\uFEFF/,''))
 try{validateProjectManifest(p)
 const refs=[...new Set(Object.values(p.families).flatMap(f=>f.layers.map(x=>x.source.assetReference)))]
 const records=refs.map(assetReference=>({assetReference,bytes:fs.readFileSync(base+'SignagePrevizMaster/'+folder+'/'+assetReference)}))
 let layers=0
 await prepareProjectLoad(p,records,{decodeAsset:async({bytes})=>{
   const {hasAlpha}=await sharp(bytes).metadata()
   const {info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true})
   layers++;return {hasAlpha,width:info.width,height:info.height}
 }})
 out.projects[folder]={schema:p.schemaVersion,assets:refs.length,layers,ok:true}}
 catch(e){out.projects[folder]={schema:p.schemaVersion,ok:false,message:e.message}}
}
console.log(out);fs.writeFileSync('compatibility.json',JSON.stringify(out,null,2))
