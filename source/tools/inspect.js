import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { rig } from '../src/daylight.js';
import {finish} from '../src/surfaces.js';
const q=new URLSearchParams(location.search);
const r=new THREE.WebGLRenderer({antialias:!q.has('nomsa'),logarithmicDepthBuffer:q.has('log'),preserveDrawingBuffer:true,powerPreference:'high-performance'});
document.body.appendChild(r.domElement);
const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');
console.log('graphics',gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER));
const sc=new THREE.Scene(),c=new THREE.PerspectiveCamera(38,innerWidth/innerHeight,.17,2400);
r.setSize(innerWidth,innerHeight);
const sun=rig(r,sc,Number(q.get('size')||4096));
const treatment=finish(r,sun);
sc.add(treatment.lights);
const controls=new OrbitControls(c,r.domElement);
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const names=(q.get('layers')||'Donga').split(',');
const objects={};
for(const name of names){
 const root=(await loader.loadAsync('/models/'+name+'.glb')).scene;
 root.name=name;
 objects[name]=root;
 root.traverse(obj=>{
  if(!obj.isMesh)return;
  const m=obj.material;
  obj.castShadow=!m.transparent;obj.receiveShadow=true;
  if(m.map)m.map.anisotropy=8;
  if(m.userData.glass)m.envMapIntensity=1.25;
  if(m.userData.screen){m.toneMapped=false;obj.receiveShadow=false;}
 });
 sc.add(root);
 treatment.apply(root);
}
if(!objects.Ground){
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(1012,1012),new THREE.MeshStandardMaterial({color:'#b9b6ac',roughness:.83}));
 floor.rotation.x=-Math.PI/2;floor.position.y=.15;floor.receiveShadow=true;sc.add(floor);
}
if(q.has('night'))sun.light(true);
treatment.update(q.has('night'));
treatment.capture(!!objects.City);
if(!objects.City){
 sc.fog.density=.00067;
 const w=Number(q.get('width')||92);
 Object.assign(sun.sun.shadow.camera,{left:-w,right:w,top:w,bottom:-w});
 sun.sun.shadow.camera.updateProjectionMatrix();
}
window.look=(eye,aim,fov=38,shift=0)=>{
 c.position.fromArray(eye);controls.target.fromArray(aim);sun.height(eye[1]);
 c.near=THREE.MathUtils.clamp(c.position.distanceTo(controls.target)*.0078,.091,4.3);
 c.fov=fov;c.filmOffset=shift;c.updateProjectionMatrix();controls.update();
 r.render(sc,c);
 return {calls:r.info.render.calls,triangles:r.info.render.triangles}
};
window.changeLight=(a,b,d)=>{sun.sun.position.set(a,b,d).normalize().multiplyScalar(425);sun.sun.shadow.needsUpdate=true;r.render(sc,c)};
window.scene=sc;
window.probe=(mode)=>{
  for(const m of Object.values(objects)){
   m.traverse(o=>{
    if(o.isMesh&&o.material.userData.screen){
     o.material.map=null;o.material.color.setHex(0x00ff00);o.material.needsUpdate=true;
     o.renderOrder=mode==='late'?300:0;
     o.material.polygonOffset=mode==='offset'||mode==='only';
     o.material.polygonOffsetFactor=-1.1;
     o.material.polygonOffsetUnits=-2;
    }else if(o.isMesh)o.visible=mode!=='only'&&(!mode.startsWith('skip_')||!o.parent.name.includes(mode.slice(5)));
   })
  }
};
window.r=r;
window.look([-104,36,115],[3,46,-9],44);
controls.addEventListener('change',()=>r.render(sc,c));
window.ready=true;
