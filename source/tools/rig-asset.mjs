/** Portable sign rig in the same Y-up metre frame as the two landmarks.
 * All six original camera matrices are retained here without the optional
 * raised-eye compensation used by the site for low mockup photographs.
 */
import {readFileSync,writeFileSync,statSync} from 'node:fs';
import {io} from './model/write.mjs';
import {prune} from '@gltf-transform/functions';
import {strict as assert} from 'node:assert';
const cams=JSON.parse(readFileSync('src/rigs.json'));
const d=await io.read('models/Donga.glb'),root=d.getRoot(),scene=root.getDefaultScene()||root.listScenes()[0];
const names=/^D1[01]_LUUX_/;
for(const n of scene.listChildren())if(!names.test(n.getName()))scene.removeChild(n);
await d.transform(prune({keepAttributes:true}));
const parts=scene.listChildren().map(n=>n.getName());
assert.equal(parts.length,5);assert.equal(root.listMeshes().length,5);
const faces=root.listMeshes().reduce((a,m)=>a+m.listPrimitives().reduce((n,p)=>n+p.getIndices().getCount()/3,0),0);
const uv=['flat','bakerFront','bakerBack','front75f','back75f'];
const main=scene.listChildren().find(n=>n.getName().startsWith('D10_'));
const p=main.getMesh().listPrimitives()[0];
for(let i=0;i<uv.length;i++)assert.equal(p.getAttribute('TEXCOORD_'+i).getCount(),27020);
main.setExtras({...main.getExtras(),uvMaps:uv,resolution:[4728,5760]});
scene.setName('LUUX').setExtras({units:'m',axes:'X east, Y up, Z south',origin:[37.569477583193,126.97779641524],
 description:'Calibrated LUUX surface with visual reconstruction of the frame. Camera coordinates are raw without photo eye height compensation.'});
for(const [key,rig]of Object.entries(cams)){
 const camera=d.createCamera(rig.label).setType('perspective').setYFov(rig.fov*Math.PI/180)
    .setZNear(rig.near).setZFar(2600).setAspectRatio(rig.gate[0]/rig.gate[1])
    .setExtras({key,gate:rig.gate,mode:rig.mode||'photo',target:rig.target});
 scene.addChild(d.createNode('CAM_'+key).setTranslation(rig.eye).setRotation(rig.quaternion).setCamera(camera));
}
const path='models/LUUX_Rig.glb';
await io.write(path,d);
const report={file:path,bytes:statSync(path).size,faces,parts,uv,cameras:Object.keys(cams)};
writeFileSync('checks/rig.json',JSON.stringify(report,null,2));
console.log('LUUX',report)
