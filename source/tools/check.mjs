import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import {validateBytes} from 'gltf-validator';
import {io} from './model/write.mjs';
import {gunzipSync} from 'node:zlib';
const summary=JSON.parse(readFileSync('checks/summary.json'));
const stats=[];
async function validate(file){
 const doc=await validateBytes(new Uint8Array(readFileSync(file)),{uri:file,format:'glb',maxIssues:250});
 const v=doc.issues;
 const a={file,errors:v.numErrors,warnings:v.numWarnings,infos:v.numInfos};
 stats.push(a);
 console.log(file,JSON.stringify(a),v.messages.filter(i=>i.severity<2).slice(0,2));
 return a;
}
for(const asset of summary.parts){
 const {id}=asset;
 await validate('models/'+id+'.glb');
 const path='public/models/'+id+'.glb';
 const doc=await io.read(path);
 const root=doc.getRoot();
 let tris=0,vertices=0,instanced=0,draws=0;
 for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
  const pos=prim.getAttribute('POSITION'),idx=prim.getIndices();
  tris+=idx.getCount()/3;vertices+=pos.getCount();draws++;
  assert.ok(pos.getArray().every(Number.isFinite),path+' position');
  assert.ok(prim.getAttribute('NORMAL').getArray().every(Number.isFinite));
  if(prim.getMaterial().getExtras().screen){
   const uv=prim.getAttribute('TEXCOORD_0');
   const min=uv.getMin([]),max=uv.getMax([]);
   assert.ok(Math.abs(min[0])+Math.abs(min[1])+Math.abs(1-max[0])+Math.abs(1-max[1])<1e-5);
  }
 }
 for(const node of root.listNodes())if(node.getMesh()){
  const ext=node.getExtension('EXT_mesh_gpu_instancing');
  const mult=ext?ext.getAttribute('TRANSLATION').getCount():1;
  for(const prim of node.getMesh().listPrimitives())instanced+=mult*prim.getIndices().getCount()/3;
 }
 assert.equal(tris,asset.triangles);
 assert.equal(instanced,asset.drawnTriangles);
 assert.equal(vertices,asset.vertices);
 const packed='dist/models/'+id+'.glb.gz';
 if(existsSync(packed))assert.ok(gunzipSync(readFileSync(packed)).equals(readFileSync(path)),'Stale archive '+packed);
 console.log(id,'verified',draws,'batches',tris,instanced);
}
await validate('models/Landmarks.glb');
const pair=await io.read('models/Landmarks.glb');
assert.deepEqual(pair.getRoot().listScenes()[0].listChildren().map(n=>n.getName()),['Donga','Ilmin']);
assert.equal(pair.getRoot().listMeshes().reduce((sum,m)=>sum+m.listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0),0),summary.primaryTriangles);
const rigfile='models/LUUX_Rig.glb';
await validate(rigfile);
const rigdoc=await io.read(rigfile);
const cams=JSON.parse(readFileSync('src/rigs.json'));
const cameraNodes=rigdoc.getRoot().listNodes().filter(o=>o.getCamera());
assert.equal(cameraNodes.length,6);
for(const node of cameraNodes){
 const source=cams[node.getCamera().getExtras().key];
 assert.ok(Math.abs(node.getCamera().getYFov()-source.fov*Math.PI/180)<1e-9);
 assert.deepEqual(node.getTranslation(),source.eye);
 assert.ok(node.getRotation().every((v,i)=>Math.abs(source.quaternion[i]-v)<1e-6));
 assert.ok(Math.abs(node.getCamera().getAspectRatio()-source.gate[0]/source.gate[1])<1e-9)
}
const full='models/Cheonggye_200m.glb';
await validate(full);
const d=await io.read(full);
assert.equal(d.getRoot().listScenes().length,1);
assert.deepEqual(d.getRoot().listScenes()[0].listChildren().map(n=>n.getName()),summary.layers);
assert.equal(d.getRoot().listExtensionsRequired().length,0);
let count=0;
for(const node of d.getRoot().listNodes())if(node.getMesh())for(const prim of node.getMesh().listPrimitives())count+=prim.getIndices().getCount()/3;
assert.equal(summary.placedTriangles,count);
const site=JSON.parse(readFileSync('data/district.json','utf8'));
const ids=new Set([...site.buildings.map(b=>b.id),...site.primary,...site.pavilionSubparts]);
assert.ok(site.footprintsInRange.every(i=>ids.has(i))&&ids.size===site.footprintsInRange.length);
assert.equal(site.origin.radius,200);
assert.equal(site.buildings.length,62);
assert.equal(site.trees.length,summary.parts.find(s=>s.id==='Planting').trees);
writeFileSync('checks/validation.json',JSON.stringify({placedTriangles:count,assets:stats},null,2));
assert.equal(stats.reduce((n,c)=>n+c.errors,0),0);
console.log('Validated all '+count+' triangles in the assembled scene.');
