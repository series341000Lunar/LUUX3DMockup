import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMaterialsUnlit, EXTMeshGPUInstancing } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { Color } from 'three';
import { mkdirSync, readFileSync,writeFileSync,existsSync,statSync } from 'node:fs';
import { ambient } from './occlusion.mjs';

await Promise.all([MeshoptEncoder.ready,MeshoptDecoder.ready]);
export const io=new NodeIO().registerExtensions([EXTMeshoptCompression,KHRMaterialsUnlit,EXTMeshGPUInstancing]).registerDependencies({'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder});
const rgb=hex=>new Color(hex).toArray();
export function compact(s){
 const n=s.p.length/3;
 if(!Number.isInteger(n)||s.n.length!==s.p.length||s.uv.length!==n*2||s.c.length!==n*3)throw Error('Array size error in '+s.name);
 for(const k of ['p','n','c','uv'])if(!s[k].every(Number.isFinite))throw Error('Non-finite '+k+': '+s.name+' '+s.m);
 const pos=new Float32Array(s.p);
 const normal=new Float32Array(s.n);
 const uv=new Float32Array(s.uv);
 const color=new Float32Array(s.c);
 const idx=s.t;
 let used=0;
 for(let j=0;j<idx.length;j+=3){
  const a=idx[j]*3,b=idx[j+1]*3,c=idx[j+2]*3;
  const u=pos[b]-pos[a],v=pos[b+1]-pos[a+1],w=pos[b+2]-pos[a+2],x=pos[c]-pos[a],y=pos[c+1]-pos[a+1],z=pos[c+2]-pos[a+2];
  if(!Number.isFinite(u+x))throw Error('Invalid index '+s.name);
  if(Math.abs(v*z-w*y)+Math.abs(w*x-u*z)+Math.abs(u*y-v*x)<1e-10)continue;
  idx[used++]=a/3;idx[used++]=b/3;idx[used++]=c/3;
 }
 for(let j=0;j<normal.length;j+=3){
  const mag=Math.hypot(normal[j],normal[j+1],normal[j+2]);
  if(mag<1e-5){normal[j+1]=1;continue}
  normal[j]/=mag;normal[j+1]/=mag;normal[j+2]/=mag;
 }
 idx.length=used;
 const t=n<65535?new Uint16Array(idx):new Uint32Array(idx);
 s.p=pos;s.n=normal;s.uv=uv;s.c=color;s.t=t;
}
export async function write(model,{occlusion=false,instances=null}={}){
 const d=new Document(),buffer=d.createBuffer(),scene=d.createScene(model.id);
 d.getRoot().setDefaultScene(scene);
 d.getRoot().getAsset().generator='Seoul 200 • Three.js procedural architecture';
 const materials=new Map(),textures=new Map(),nodes=new Map();
 const acc=(type,arr,norm=false)=>d.createAccessor().setBuffer(buffer).setType(type).setArray(arr).setNormalized(norm);
 let unlit=null,ext=null;
 function material(id){
  if(materials.has(id))return materials.get(id);
  const s=model.styles[id],mt=d.createMaterial(id).setBaseColorFactor([...rgb(s.c),s.alpha??1]).setMetallicFactor(s.metal).setRoughnessFactor(s.rough).setDoubleSided(Boolean(s.double));
  if(s.alpha)mt.setAlphaMode('BLEND');
  if(s.map){
   const png=existsSync('data/'+s.map+'.png');
   const file='data/'+s.map+(png?'.png':'.jpg');
   if(!textures.has(s.map)){
    const texture=d.createTexture(s.map).setImage(new Uint8Array(readFileSync(file))).setMimeType(png?'image/png':'image/jpeg');
    textures.set(s.map,texture);
   }
   mt.setBaseColorTexture(textures.get(s.map));
   if(!s.scale)mt.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
  }
  if(s.unlit){
   unlit??=d.createExtension(KHRMaterialsUnlit);
   mt.setExtension('KHR_materials_unlit',unlit.createUnlit());
  }
  if(s.emissive)mt.setEmissiveFactor(rgb(s.emissive).map(v=>v*s.light));
  const extras={};
  for(const key of ['glass','leaf','water','screen','brightness','light','scale'])if(s[key]!==undefined)extras[key]=s[key];
  mt.setExtras(extras);
  materials.set(id,mt);
  return mt
 }
 const parts=[...model.parts.values()].filter(s=>s.t.length);
 for(const s of parts)compact(s);
 if(occlusion&&process.env.AO!=='off')ambient(model,parts,occlusion);
 let vertices=0,triangles=0,drawnTriangles=0;
 const breakdown={};
 for(const s of parts){
  if(!s.t.length)continue;
  if(!nodes.has(s.name)){
   const mesh=d.createMesh(s.name);
   const node=d.createNode(s.name).setMesh(mesh);
   if(instances?.[s.name]){
    const group=instances[s.name];
    if(!group.length)continue;
    ext??=d.createExtension(EXTMeshGPUInstancing).setRequired(true);
    const opts=ext.createInstancedMesh();
    for(const [key,type]of [['TRANSLATION','VEC3'],['ROTATION','VEC4'],['SCALE','VEC3']]){
     opts.setAttribute(key,acc(type,new Float32Array(group.flatMap(q=>q[key]))));
    }
    node.setExtension('EXT_mesh_gpu_instancing',opts);
   }
   nodes.set(s.name,node);scene.addChild(node);
  }
  const v=s.p.length/3;
  const prim=d.createPrimitive().setMaterial(material(s.m))
   .setAttribute('POSITION',acc('VEC3',s.p))
   .setAttribute('NORMAL',acc('VEC3',s.n))
   .setIndices(acc('SCALAR',s.t));
  if(model.styles[s.m].map)prim.setAttribute('TEXCOORD_0',acc('VEC2',s.uv));
  if(s.calibration)for(const [i,uv]of s.calibration.entries()){
   if(uv.length!==v*2||!uv.every(Number.isFinite))throw Error('Invalid UV in '+s.name);
   prim.setAttribute('TEXCOORD_'+(i+1),acc('VEC2',new Float32Array(uv)));
  }
  if(s.c.some(c=>c<.998)){
   const c=new Uint8Array(v*4);
   for(let i=0;i<v;i++){
    for(let j=0;j<3;j++)c[4*i+j]=Math.min(255,Math.max(0,Math.round(s.c[3*i+j]*255)));
    c[4*i+3]=255;
   }
   prim.setAttribute('COLOR_0',acc('VEC4',c,true))
  }
  nodes.get(s.name).getMesh().addPrimitive(prim);
  vertices+=v;
  const tris=s.t.length/3;
  triangles+=tris;drawnTriangles+=tris*(instances?.[s.name]?.length??1);
  breakdown[s.name]=(breakdown[s.name]||0)+tris;
 }
 const id=model.id;
 const stats={id,vertices,triangles,drawnTriangles,groups:nodes.size,materials:materials.size,...model.counts};
 scene.setExtras(stats);
 mkdirSync('models',{recursive:true});mkdirSync('public/models',{recursive:true});mkdirSync('checks',{recursive:true});
 const raw='models/'+id+'.glb',web='public/models/'+id+'.glb';
 await io.write(raw,d);
 // Apply lossless stream compression. No polygon decimation or position quantization.
 d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});
 await io.write(web,d);
 stats.bytes=statSync(web).size;stats.rawBytes=statSync(raw).size;
 console.log(stats);
 writeFileSync('checks/'+id+'.json',JSON.stringify({...stats,breakdown},null,2));
 return stats;
}
