import * as T from 'three';
// Low-polygon trees are generated once from the same placement matrices
// as the detailed meshes. Switching modes never rebuilds or moves the site.
export function contextStyle(scene,groups,finish){
 const low=new T.Group();low.name='Faceted grove';low.visible=false;
 const simpleMat=new T.MeshStandardMaterial({color:0xbabdbd,metalness:0,roughness:.925,side:T.DoubleSide});
 const oldMaterials=new Map(),families=new Map();
 for(const id of ['Ground','Streets','City','Traffic','Stream','People']){
  groups[id]?.traverse(o=>{
   if(!o.isMesh)return;
   oldMaterials.set(o,{m:o.material,cast:o.castShadow,receive:o.receiveShadow});
  })
 }
 const records=new Map();
 groups.Planting?.traverse(o=>{
  if(!o.isInstancedMesh)return;
  const name=[o.name,o.parent.name,o.geometry.name].find(s=>/^(plane|ginkgo|zelkova|pine|Shrub)_\d/.test(s));
  if(!name)return;
  const match=name.match(/^(plane|ginkgo|zelkova|pine|Shrub)_\d/);
  if(!match||records.has(match[0]))return;
  const key=match[0],type=match[1],t=new T.Matrix4();
  const arr=[];for(let i=0;i<o.count;i++){o.getMatrixAt(i,t);arr.push(t.clone())}
  records.set(key,arr);
  if(!families.has(type))families.set(type,[]);
  families.get(type).push(...arr);
 });
 let seed=284;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 const lightFoliage=new T.MeshStandardMaterial({color:0xffffff,roughness:.9,flatShading:true});
 const wood=new T.MeshStandardMaterial({color:0x807167,roughness:.94,flatShading:true});
 const crown=new T.IcosahedronGeometry(1,0), trunk=new T.CylinderGeometry(.68,1,1,6,1),pine=new T.ConeGeometry(1,1,7);
 const q=new T.Quaternion(),zero=new T.Quaternion(),yAxis=new T.Vector3(0,1,0),pt=(...p)=>new T.Vector3(...p);
 const matrix=(parent,p,scale,orient=zero)=>parent.clone().multiply(new T.Matrix4().compose(pt(...p),orient,pt(...scale)));
 const add=(geo,material,items,key)=>{
  if(!items.length)return;
  const o=new T.InstancedMesh(geo,material,items.length);
  items.forEach(([mat,color],i)=>{o.setMatrixAt(i,mat);if(color)o.setColorAt(i,color)});
  o.castShadow=true;o.receiveShadow=true;o.name=key;o.computeBoundingSphere();low.add(o)
 };
 const vegetation=[],needles=[],trunks=[];
 let nTrees=0;
 for(const [type,rows]of families){
  const tint=type==='pine'?0x547d65:type==='ginkgo'?0x9eaa6d:type==='zelkova'?0x86a174:type==='Shrub'?0x79945c:0x799a72;
  const color=()=>new T.Color(tint).multiplyScalar(.735+.314*rnd());
  for(const m of rows){
   if(type==='Shrub'){
    vegetation.push([matrix(m,[0,.291,0],[.79,.61,.755]),color()]);
    continue;
   }
   nTrees++;
   trunks.push([matrix(m,[0,2.451,0],[.218,5.124,.218])]);
   for(let k=0;k<3;k++){
    const a=2.094*k+.353,b=pt(Math.sin(a)*1.88,2.855,Math.cos(a)*1.88);
    q.setFromUnitVectors(yAxis,b.clone().normalize());
    trunks.push([matrix(m,[b.x*.5,4.091,b.z*.5],[.127,b.length(),.127],q)]);
   }
   if(type==='pine'){
    for(let j=0;j<4;j++){
     const r=2.78-j*.44;
     needles.push([matrix(m,[0,4.38+j*1.515,0],[r,2.78,r]),color()])
    }
   }else{
    const r=type==='ginkgo'?2.42:3.235;
    vegetation.push([matrix(m,[0,7,0],[r,3.218,r*.953]),color()]);
    for(let j=0;j<3;j++){
     const a=2.094*j+.353;
     vegetation.push([matrix(m,[Math.sin(a)*r*.545,5.562+rnd()*.8,Math.cos(a)*r*.545],[r*.72,2.13,r*.641]),color()])
    }
   }
  }
 }
 add(trunk,wood,trunks,'Trunks');
 add(crown,lightFoliage,vegetation,'Canopies');
 add(pine,lightFoliage,needles,'Pines');
 scene.add(low);
 let plain=false,faceted=false;
 function trees(on,visible){
  faceted=!!on;low.visible=faceted&&visible;
  if(groups.Planting)groups.Planting.visible=visible&&!faceted;
 }
 function monochrome(on){
  plain=!!on;
  for(const [o,s]of oldMaterials){
   o.material=on?simpleMat:s.m;
   o.castShadow=on?true:s.cast;o.receiveShadow=on?true:s.receive;
  }
  finish.neutralize(on)
 }
 function dispose(){
  monochrome(false);
  low.removeFromParent();
  for(const m of low.children)m.dispose();
  for(const x of [trunk,crown,pine,lightFoliage,wood,simpleMat])x.dispose();
  oldMaterials.clear();
 }
 return {monochrome,trees,dispose,low,nTrees,get faceted(){return faceted},get plain(){return plain}};
}
