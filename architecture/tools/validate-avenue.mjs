import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
import {io}from './model/write.mjs'
import {validateBytes}from 'gltf-validator'
const report={}
const expected={
 LUMI_LED:['lumi',2192,2976,21.92,29.76,8.44],
 K_VISION:['k-front',2304,6784,20,60,23.7],
 K_VISION_SIDE:['k-side',160,6784,1.5,60,23.7],
}
const threshold=.002
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const files=['Lumi','Koreana','Lumi_LED','KVision_LED','Sejong_159_135']
for(const name of files){
 const fn='models/'+name+'.glb',b=new Uint8Array(readFileSync(fn))
 const v=await validateBytes(b,{uri:fn,format:'glb',maxIssues:32})
 const doc=await io.read(fn),root=doc.getRoot()
 const screens={}
 const src=root.listMeshes().flatMap(m=>m.listPrimitives())
 const tris=src.reduce((s,p)=>s+p.getIndices().getCount()/3,0)
 for(const p of src){
  const m=p.getMaterial(),id=m.getName()
  if(!m.getExtras().screen)continue
  const [art,w,h,W,H,y]=expected[id]
  const image=m.getBaseColorTexture()
  assert.equal(sha(image.getImage()),sha(readFileSync('data/art/'+art+'.jpg')))
  assert.deepEqual(image.getSize(),[w,h])
  const pos=p.getAttribute('POSITION'),uv=p.getAttribute('TEXCOORD_0'),normal=p.getAttribute('NORMAL')
  const rows=[]
  let maxHeightError=0
  for(let i=0;i<uv.getCount();i++){
   const [u,t]=uv.getElement(i,[]),p=pos.getElement(i,[])
   assert.ok(u>=0&&u<=1&&t>=0&&t<=1)
   maxHeightError=Math.max(maxHeightError,Math.abs(y+H*(1-t)-p[1]))
   if(t===0)rows.push([u,p])
   const norm=normal.getElement(i,[])
   assert.ok(Math.abs(Math.hypot(...norm)-1)<.00001)
  }
  assert.ok(maxHeightError<threshold)
  let width=0
  for(let i=1;i<rows.length;i++){
   const [u,p]=rows[i-1],[r,q]=rows[i]
   assert.ok(u<r)
   const d=Math.hypot(q[0]-p[0],q[2]-p[2])
   assert.ok(Math.abs(d-W*(r-u))<threshold)
   width+=d
  }
  assert.ok(Math.abs(width-W)<threshold)
  if(id==='LUMI_LED')for(const c of [0,192,464,2192])assert.ok(rows.some(([u])=>Math.abs(u*w-c)<.0001))
  screens[id]={texture:[w,h],sha256:sha(image.getImage()),width,height:H,positionErrorY:maxHeightError,vertices:uv.getCount(),triangles:p.getIndices().getCount()/3}
 }
 const count={Lumi:1,Koreana:2,Lumi_LED:1,KVision_LED:2,Sejong_159_135:3}[name]
 assert.equal(root.listTextures().length,count)
 assert.equal(Object.keys(screens).length,count)
 const result={file:name,errors:v.issues.numErrors,warnings:v.issues.numWarnings,triangles:tris,cameras:root.listCameras().length,screens}
 report[name]=result;console.log(name,tris,result.errors,result.warnings,Object.keys(screens))
 assert.equal(result.errors+result.warnings,0)
}
if(existsSync('models/City.glb')){
 const city=await io.read('models/City.glb')
 assert.ok(!city.getRoot().listNodes().some(n=>/377289798|551917142/.test(n.getName())))
}
report.pass=true
writeFileSync('checks/avenue-validation.json',JSON.stringify(report,null,2))
