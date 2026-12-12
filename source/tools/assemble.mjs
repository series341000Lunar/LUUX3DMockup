import {Document} from '@gltf-transform/core';
import './rig-asset.mjs';
import {mergeDocuments,unpartition,uninstance,dedup} from '@gltf-transform/functions';
import {io} from './model/write.mjs';
import {readFileSync,statSync,writeFileSync,mkdirSync} from 'node:fs';
const names=['Donga','Ilmin','Ground','Stream','City','Streets','Planting','Traffic','People'];
const site=JSON.parse(readFileSync('data/district.json','utf8'));
writeFileSync('src/perimeter.json',JSON.stringify(site.base[0][0]));
const stats=names.map(key=>JSON.parse(readFileSync('checks/'+key+'.json')));
const meta={name:'청계천로 1',units:'metres',east:'+X',north:'-Z',up:'+Y',latitude:site.origin.latitude,longitude:site.origin.longitude,radius:200,
 attribution:'© OpenStreetMap contributors • https://www.openstreetmap.org/copyright',
 geometry:'Architectural reconstruction, surrounding footprints from OpenStreetMap. Heights and street details partly estimated.'};
const doc=new Document(),scene=doc.createScene('Cheonggye 200m').setExtras(meta);
doc.getRoot().setDefaultScene(scene);
Object.assign(doc.getRoot().getAsset(),{generator:'Three.js • Cheonggye 200',copyright:meta.attribution});
for(const id of names){
 const source=await io.read('models/'+id+'.glb');
 if(id==='Traffic'||id==='Planting'||id==='People')await source.transform(uninstance());
 const map=mergeDocuments(doc,source);
 const src=map.get(source.getRoot().listScenes()[0]);
 const parent=doc.createNode(id).setExtras(src.getExtras());
 for(const n of src.listChildren())parent.addChild(n);
 scene.addChild(parent);src.dispose();
 if(id==='Ilmin'){
  await doc.transform(unpartition(),dedup({propertyTypes:['Texture']}));
  scene.setName('Dong-A Media Center + Ilmin Museum of Art');
  await io.write('models/Landmarks.glb',doc);
  scene.setName('Cheonggye 200m')
 }
}
await doc.transform(unpartition(),dedup({propertyTypes:['Texture']}));
const target='models/Cheonggye_200m.glb';
await io.write(target,doc);
const total=key=>stats.reduce((sum,b)=>sum+b[key],0);
const count={...meta,layers:names,uniqueTriangles:total('triangles'),placedTriangles:total('drawnTriangles'),webModelBytes:total('bytes'),editableSceneBytes:statSync(target).size,primaryTriangles:stats[0].triangles+stats[1].triangles,parts:stats};
console.log(JSON.stringify({...count,parts:undefined},null,2));
writeFileSync('checks/summary.json',JSON.stringify(count,null,2));
writeFileSync('src/stats.json',JSON.stringify(Object.fromEntries(stats.map(({id,drawnTriangles,triangles,bytes})=>[id,{drawnTriangles,triangles,bytes}]))));
